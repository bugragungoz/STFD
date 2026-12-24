//! The files STFD keeps: `apps.json` and `settings.json` in the config folder, `history.json`
//! in the data folder. Writes go to a temporary file first and replace the old one, so a crash
//! never leaves half a file; a file that cannot be read is set aside, not lost.

use crate::model::{App, HistoryEntry, Settings};
use crate::place::Place;
use serde::de::DeserializeOwned;
use serde::Serialize;
use std::fs;
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::sync::Mutex;

/// How many sessions the history keeps.
pub const HISTORY_MAX: usize = 300;

pub struct Store {
    config: PathBuf,
    data: PathBuf,
    /// Held while the history changes: two apps may finish closing at the same time.
    history: Mutex<()>,
}

impl Store {
    pub fn new(config: impl Into<PathBuf>, data: impl Into<PathBuf>) -> Self {
        Self {
            config: config.into(),
            data: data.into(),
            history: Mutex::new(()),
        }
    }

    pub fn config_dir(&self) -> &Path {
        &self.config
    }

    pub fn data_dir(&self) -> &Path {
        &self.data
    }

    pub fn apps(&self) -> Vec<App> {
        read(&self.config.join("apps.json"))
    }

    pub fn save_apps(&self, apps: &[App]) -> io::Result<()> {
        write(&self.config.join("apps.json"), &apps)
    }

    pub fn settings(&self) -> Settings {
        read::<Settings>(&self.config.join("settings.json")).sanitized()
    }

    pub fn save_settings(&self, settings: &Settings) -> io::Result<()> {
        write(&self.config.join("settings.json"), settings)
    }

    /// Newest first.
    pub fn history(&self) -> Vec<HistoryEntry> {
        read(&self.data.join("history.json"))
    }

    pub fn add_history(&self, entry: HistoryEntry) -> io::Result<Vec<HistoryEntry>> {
        let _one_at_a_time = self.history.lock().unwrap_or_else(|e| e.into_inner());
        let mut all = self.history();
        all.insert(0, entry);
        all.truncate(HISTORY_MAX);
        write(&self.data.join("history.json"), &all)?;
        Ok(all)
    }

    /// Empties the history. The old one is kept aside for `restore_history` until STFD starts again.
    pub fn clear_history(&self) -> io::Result<()> {
        let _one_at_a_time = self.history.lock().unwrap_or_else(|e| e.into_inner());
        write(&self.data.join(CLEARED), &self.history())?;
        write(&self.data.join("history.json"), &Vec::<HistoryEntry>::new())
    }

    /// Brings back what `clear_history` took away, below what was added since.
    pub fn restore_history(&self) -> io::Result<()> {
        let _one_at_a_time = self.history.lock().unwrap_or_else(|e| e.into_inner());
        let mut all = self.history();
        all.extend(read::<Vec<HistoryEntry>>(&self.data.join(CLEARED)));
        all.truncate(HISTORY_MAX);
        write(&self.data.join("history.json"), &all)?;
        let _ = fs::remove_file(self.data.join(CLEARED));
        Ok(())
    }

    /// A cleared history cannot be brought back after a new start.
    pub fn forget_cleared_history(&self) {
        let _ = fs::remove_file(self.data.join(CLEARED));
    }

    /// The size and place the window had last, when it did not fill the screen.
    pub fn window(&self) -> Option<Place> {
        read(&self.data.join("window.json"))
    }

    pub fn save_window(&self, place: &Place) -> io::Result<()> {
        write(&self.data.join("window.json"), place)
    }

    /// Where a new version is downloaded to.
    pub fn updates_dir(&self) -> PathBuf {
        self.data.join("updates")
    }
}

const CLEARED: &str = "history.cleared.json";

/// Reads a JSON file; a missing file gives the default, an unreadable one is renamed to `.bad`
/// (kept for a look) and gives the default.
pub fn read<T: DeserializeOwned + Default>(path: &Path) -> T {
    let Ok(bytes) = fs::read(path) else {
        return T::default();
    };
    match serde_json::from_slice(&bytes) {
        Ok(v) => v,
        Err(_) => {
            let _ = fs::rename(path, path.with_extension("json.bad"));
            T::default()
        }
    }
}

/// Moves a file, to another drive too (a desktop may be on one), where Windows cannot rename it.
pub fn move_file(from: &Path, to: &Path) -> io::Result<()> {
    if fs::rename(from, to).is_ok() {
        return Ok(());
    }
    fs::copy(from, to)?;
    fs::remove_file(from).inspect_err(|_| {
        // Still in its old place: do not leave a second one.
        let _ = fs::remove_file(to);
    })
}

/// Writes JSON to `path.tmp`, then replaces `path` with it once it is on the disk.
pub fn write<T: Serialize + ?Sized>(path: &Path, value: &T) -> io::Result<()> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension("json.tmp");
    let text = serde_json::to_string_pretty(value).map_err(io::Error::other)?;
    let mut file = fs::File::create(&tmp)?;
    file.write_all(text.as_bytes())?;
    file.sync_all()?;
    drop(file);
    fs::rename(&tmp, path)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{Outcome, Trigger};

    fn temp() -> PathBuf {
        let dir = std::env::temp_dir().join(format!("stfd-store-{}", crate::new_id()));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn entry(id: &str) -> HistoryEntry {
        HistoryEntry {
            id: id.into(),
            app_id: "a".into(),
            app_name: "A".into(),
            trigger: Trigger::Shortcut,
            outcome: Outcome::Cleaned,
            opened_at: Some(1),
            ended_at: 2,
            started: vec![],
            stopped: vec!["S".into()],
            closed: vec![],
            ended: vec![],
            problems: vec![],
        }
    }

    #[test]
    fn missing_files_give_defaults_and_saved_ones_come_back() {
        let dir = temp();
        let store = Store::new(dir.join("config"), dir.join("data"));
        assert!(store.apps().is_empty());
        assert_eq!(store.settings(), Settings::default());

        let settings = Settings {
            wait_seconds: 5,
            ..Settings::default()
        };
        store.save_settings(&settings).unwrap();
        assert_eq!(store.settings(), settings);
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn history_is_newest_first_and_capped() {
        let dir = temp();
        let store = Store::new(dir.join("config"), dir.join("data"));
        for i in 0..HISTORY_MAX + 5 {
            store.add_history(entry(&i.to_string())).unwrap();
        }
        let all = store.history();
        assert_eq!(all.len(), HISTORY_MAX);
        assert_eq!(all[0].id, (HISTORY_MAX + 4).to_string());
        store.clear_history().unwrap();
        assert!(store.history().is_empty());
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn apps_that_finish_together_all_reach_the_history() {
        let dir = temp();
        let store = Store::new(&dir, &dir);
        std::thread::scope(|s| {
            for t in 0..8 {
                let store = &store;
                s.spawn(move || {
                    for i in 0..10 {
                        store.add_history(entry(&format!("{t}-{i}"))).unwrap();
                    }
                });
            }
        });
        assert_eq!(store.history().len(), 80);
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn a_file_moves() {
        let dir = temp();
        let (from, to) = (dir.join("a.lnk"), dir.join("b.lnk"));
        fs::write(&from, "x").unwrap();
        move_file(&from, &to).unwrap();
        assert!(!from.exists());
        assert_eq!(fs::read_to_string(&to).unwrap(), "x");
        assert!(move_file(&from, &to).is_err(), "nothing to move");
        assert_eq!(fs::read_to_string(&to).unwrap(), "x", "what is there stays");
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn an_unreadable_file_is_set_aside() {
        let dir = temp();
        let store = Store::new(&dir, &dir);
        fs::write(dir.join("apps.json"), "{ not json").unwrap();
        assert!(store.apps().is_empty());
        assert!(dir.join("apps.json.bad").exists());
        assert!(!dir.join("apps.json").exists());

        // Not even text: set aside as well, so the next save does not write over it.
        fs::write(dir.join("settings.json"), [0xff, 0xfe, 0x00]).unwrap();
        assert_eq!(store.settings(), Settings::default());
        assert!(dir.join("settings.json.bad").exists());
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn a_cleared_history_comes_back_below_what_came_after() {
        let dir = temp();
        let store = Store::new(dir.join("c"), dir.join("d"));
        store.add_history(entry("old")).unwrap();
        store.clear_history().unwrap();
        assert!(store.history().is_empty());
        store.add_history(entry("new")).unwrap();
        store.restore_history().unwrap();
        let ids = |s: &Store| s.history().iter().map(|h| h.id.clone()).collect::<Vec<_>>();
        assert_eq!(ids(&store), ["new", "old"]);
        // A second time changes nothing, and nothing comes back after a new start.
        store.restore_history().unwrap();
        assert_eq!(ids(&store), ["new", "old"]);
        store.clear_history().unwrap();
        store.forget_cleared_history();
        store.restore_history().unwrap();
        assert!(store.history().is_empty());
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn the_window_place_is_kept() {
        let dir = temp();
        let store = Store::new(dir.join("c"), dir.join("d"));
        assert_eq!(store.window(), None);
        let place = Place {
            x: -5,
            y: 7,
            width: 900,
            height: 600,
        };
        store.save_window(&place).unwrap();
        assert_eq!(store.window(), Some(place));
        let _ = fs::remove_dir_all(dir);
    }
}
