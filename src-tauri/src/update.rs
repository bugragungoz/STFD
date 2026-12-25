//! The commands behind "Look for a new version" in Settings > About. The page asks when it opens
//! (if the settings say so); fetching and installing happen only when the person clicks.

use crate::commands::{CmdError, Res};
use crate::state::{lock, Shared};
use serde::Serialize;
use std::sync::atomic::Ordering;
use std::sync::Arc;
use stfd_core::now_ms;
use stfd_core::update::{self, Kind, Note, Release, Trouble, Version};
use tauri::{AppHandle, Emitter, State};

/// The window asks each time it opens; within this time GitHub's last answer is good enough.
const FRESH_MS: u64 = 60 * 60 * 1000;
/// What the page listens to while a file comes down: the bytes so far.
const PROGRESS: &str = "update-progress";

impl From<Trouble> for CmdError {
    fn from(t: Trouble) -> Self {
        CmdError::new(t.code, t.detail)
    }
}

/// A version newer than this one.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NewVersion {
    version: String,
    date: String,
    page: String,
    notes: Vec<Note>,
    /// Bytes to download; none when the release has no file for this kind of copy.
    size: Option<u64>,
    /// "setup", "msi" or "portable": what will happen differs.
    kind: &'static str,
    /// The file is here and checked.
    ready: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Checked {
    /// When GitHub was asked.
    at: u64,
    /// None when this is the newest version.
    newer: Option<NewVersion>,
}

fn kind(shared: &Shared) -> Kind {
    Kind::of(std::path::Path::new(&shared.own_exe))
}

fn describe(shared: &Shared, at: u64, release: &Release) -> Checked {
    let kind = kind(shared);
    Checked {
        at,
        newer: (release.version > Version::own()).then(|| NewVersion {
            version: release.version.to_string(),
            date: release.date.clone(),
            page: release.page.clone(),
            notes: release.notes.clone(),
            size: release.asset(kind).map(|a| a.size),
            kind: kind.word(),
            ready: lock(&shared.update.file).is_some(),
        }),
    }
}

/// Runs what waits for the network off the window's thread.
async fn wait_for<T: Send + 'static>(f: impl FnOnce() -> Res<T> + Send + 'static) -> Res<T> {
    tauri::async_runtime::spawn_blocking(f)
        .await
        .unwrap_or_else(|e| Err(CmdError::new("internal", e)))
}

/// Asks GitHub; `fresh` even when it was asked a moment ago.
#[tauri::command]
pub async fn check_update(shared: State<'_, Arc<Shared>>, fresh: bool) -> Res<Checked> {
    let shared = Arc::clone(&shared);
    wait_for(move || {
        if !fresh {
            if let Some((at, release)) = &*lock(&shared.update.found) {
                if now_ms().saturating_sub(*at) < FRESH_MS {
                    return Ok(describe(&shared, *at, release));
                }
            }
        }
        let release = update::latest()?;
        let at = now_ms();
        let mut found = lock(&shared.update.found);
        if found.as_ref().is_some_and(|(_, old)| old.version != release.version) {
            *lock(&shared.update.file) = None;
        }
        let checked = describe(&shared, at, &release);
        *found = Some((at, release));
        Ok(checked)
    })
    .await
}

/// Fetches and checks the file; false when it was cancelled.
#[tauri::command]
pub async fn download_update(app: AppHandle, shared: State<'_, Arc<Shared>>) -> Res<bool> {
    let shared = Arc::clone(&shared);
    wait_for(move || {
        let asset = lock(&shared.update.found)
            .as_ref()
            .filter(|(_, r)| r.version > Version::own())
            .and_then(|(_, r)| r.asset(kind(&shared)).cloned())
            .ok_or_else(|| CmdError::new("update_missing", ""))?;
        if shared.update.downloading.swap(true, Ordering::SeqCst) {
            return Ok(false);
        }
        shared.update.cancel.store(false, Ordering::SeqCst);
        let got = update::download(&asset, &shared.store.updates_dir(), &shared.update.cancel, |bytes| {
            let _ = app.emit(PROGRESS, bytes);
        });
        shared.update.downloading.store(false, Ordering::SeqCst);
        let file = got?;
        let done = file.is_some();
        *lock(&shared.update.file) = file;
        Ok(done)
    })
    .await
}

#[tauri::command]
pub fn cancel_update(shared: State<'_, Arc<Shared>>) {
    shared.update.cancel.store(true, Ordering::SeqCst);
}

/// Ends STFD, puts the new version in its place and starts it. Not while an app is followed: what
/// it leaves behind would stay.
#[tauri::command]
pub async fn install_update(app: AppHandle, shared: State<'_, Arc<Shared>>) -> Res<()> {
    let shared = Arc::clone(&shared);
    wait_for(move || {
        if shared.following() {
            return Err(CmdError::new("update_waits", ""));
        }
        let file = lock(&shared.update.file)
            .clone()
            .ok_or_else(|| CmdError::new("update_missing", ""))?;
        update::install(kind(&shared), &file, std::path::Path::new(&shared.own_exe))?;
        crate::window::quit(&app);
        Ok(())
    })
    .await
}

#[derive(Serialize)]
pub struct Failure {
    code: String,
    detail: String,
}

/// Why the update that started this STFD did not happen; told once.
#[tauri::command]
pub fn update_failure(shared: State<'_, Arc<Shared>>) -> Option<Failure> {
    lock(&shared.update.failed)
        .take()
        .map(|(code, detail)| Failure { code, detail })
}
