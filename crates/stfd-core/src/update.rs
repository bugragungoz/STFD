//! New versions of STFD: which there are, fetching one and putting it in place.
//!
//! The project's releases on GitHub are asked over HTTPS with the `curl` that is part of Windows 10
//! and 11. Nothing is sent but the question itself. A file is used only when its SHA-256 is the one
//! GitHub gives for it. That catches a damaged or half download; it does not help when the GitHub
//! account itself is taken over.
//!
//! An installed copy is updated by the new installer, a portable one by the new exe. Neither can
//! happen while STFD runs: see [`install`] and [`apply`]. The flow is the one of the owner's HUSBB.

use serde::Serialize;
use sha2::{Digest, Sha256};
use std::ffi::OsStr;
use std::fmt;
use std::io::{self, Read};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

const LATEST: &str = "https://api.github.com/repos/bugragungoz/STFD/releases/latest";
/// All files of the releases are under this.
const FILES: &str = "https://github.com/bugragungoz/STFD/releases/download/";
/// All releases, for the browser.
pub const PAGE: &str = "https://github.com/bugragungoz/STFD/releases";
/// No file of a release is larger.
const MOST_BYTES: u64 = 200 << 20;

/// The argument with which a copy of STFD finishes an update.
pub const APPLY: &str = "--apply-update";
/// The new version was started by the update; the process id after it may be about to end.
pub const AFTER: &str = "--after-update";
/// The update did not happen; what went wrong follows.
pub const FAILED: &str = "--update-failed";

/// What went wrong, as a stable code the window translates, with a detail for some.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Trouble {
    pub code: &'static str,
    pub detail: String,
}

fn trouble(code: &'static str, detail: impl ToString) -> Trouble {
    Trouble {
        code,
        detail: detail.to_string(),
    }
}

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Debug)]
pub struct Version([u32; 3]);

impl Version {
    /// `1.0.2` or `v1.0.2`; `None` for anything else, such as a trial version.
    pub fn parse(text: &str) -> Option<Self> {
        let mut parts = text.trim().trim_start_matches('v').split('.');
        let v = [
            parts.next()?.parse().ok()?,
            parts.next()?.parse().ok()?,
            parts.next()?.parse().ok()?,
        ];
        parts.next().is_none().then_some(Version(v))
    }

    /// The version of this program.
    pub fn own() -> Self {
        Self::parse(env!("CARGO_PKG_VERSION")).unwrap_or(Version([0; 3]))
    }
}

impl fmt::Display for Version {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}.{}.{}", self.0[0], self.0[1], self.0[2])
    }
}

/// How this copy got here, and so how it is updated.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Kind {
    /// By the setup exe, for one account.
    Setup,
    /// By the MSI, for every account.
    Msi,
    Portable,
}

impl Kind {
    /// Both installers put the license beside the program, the setup exe its uninstaller too.
    pub fn of(exe: &Path) -> Self {
        if !exe.with_file_name("LICENSE.txt").is_file() {
            Kind::Portable
        } else if exe.with_file_name("uninstall.exe").is_file() {
            Kind::Setup
        } else {
            Kind::Msi
        }
    }

    pub fn word(self) -> &'static str {
        match self {
            Kind::Setup => "setup",
            Kind::Msi => "msi",
            Kind::Portable => "portable",
        }
    }

    fn from_word(word: &str) -> Option<Self> {
        [Kind::Setup, Kind::Msi, Kind::Portable]
            .into_iter()
            .find(|k| k.word() == word)
    }

    /// The name of a release's file for this kind of copy. The workflow that publishes a release
    /// (`.github/workflows/build.yml`) gives the files these names.
    pub fn file_name(self, version: Version) -> String {
        match self {
            Kind::Setup => format!("STFD-{version}-setup.exe"),
            Kind::Msi => format!("STFD-{version}-x64.msi"),
            Kind::Portable => format!("STFD-{version}.exe"),
        }
    }
}

#[derive(Clone, PartialEq, Debug)]
pub struct Asset {
    pub name: String,
    pub url: String,
    pub size: u64,
    /// In lower case hex.
    pub sha256: String,
}

/// A line of what is new.
#[derive(Clone, PartialEq, Debug, Serialize)]
#[serde(tag = "kind", content = "text", rename_all = "camelCase")]
pub enum Note {
    Heading(String),
    Item(String),
    Text(String),
}

#[derive(Clone, PartialEq, Debug)]
pub struct Release {
    pub version: Version,
    /// `2026-12-24`
    pub date: String,
    pub page: String,
    pub assets: Vec<Asset>,
    /// What is new since this version.
    pub notes: Vec<Note>,
}

impl Release {
    /// The answer of GitHub to the question for the latest release. Files from elsewhere, or
    /// without a SHA-256, are left out.
    pub fn parse(json: &str) -> Result<Self, Trouble> {
        let v: serde_json::Value = serde_json::from_str(json).map_err(|e| trouble("update_answer", e))?;
        let text = |v: &serde_json::Value, k: &str| v[k].as_str().unwrap_or_default().to_string();
        let tag = text(&v, "tag_name");
        let version = Version::parse(&tag).ok_or_else(|| trouble("update_answer", &tag))?;
        let assets = v["assets"].as_array().into_iter().flatten().filter_map(|a| {
            let sha256 = text(a, "digest").strip_prefix("sha256:")?.to_ascii_lowercase();
            let asset = Asset {
                name: text(a, "name"),
                url: text(a, "browser_download_url"),
                size: a["size"].as_u64()?,
                sha256,
            };
            let ours = asset.url == format!("{FILES}{tag}/{}", asset.name) && !asset.name.contains(['/', '\\']);
            let whole = asset.sha256.len() == 64 && asset.sha256.bytes().all(|b| b.is_ascii_hexdigit());
            (ours && whole && (1..=MOST_BYTES).contains(&asset.size)).then_some(asset)
        });
        Ok(Release {
            version,
            date: text(&v, "published_at").chars().take(10).collect(),
            page: format!("{PAGE}/tag/v{version}"),
            assets: assets.collect(),
            notes: notes(&text(&v, "body")),
        })
    }

    /// The file that updates a copy of this kind.
    pub fn asset(&self, kind: Kind) -> Option<&Asset> {
        let name = kind.file_name(self.version);
        self.assets.iter().find(|a| a.name == name)
    }
}

/// Markdown as lines without marks, a paragraph on one line.
fn notes(md: &str) -> Vec<Note> {
    let mut out: Vec<Note> = Vec::new();
    // The last line goes on with the next one.
    let mut open = false;
    for line in md.lines() {
        let item = line
            .trim_start()
            .strip_prefix("- ")
            .or_else(|| line.trim_start().strip_prefix("* "));
        let heading = line.starts_with('#');
        let text = item
            .unwrap_or(line)
            .trim_start_matches('#')
            .trim()
            .replace("**", "")
            .replace(['*', '`'], "");
        if text.is_empty() {
            open = false;
        } else if heading {
            out.push(Note::Heading(text));
            open = false;
        } else if item.is_some() {
            out.push(Note::Item(text));
            open = true;
        } else if let (true, Some(Note::Item(last) | Note::Text(last))) = (open, out.last_mut()) {
            last.push(' ');
            last.push_str(&text);
        } else {
            out.push(Note::Text(text));
            open = true;
        }
    }
    out
}

/// The parts of the CHANGELOG about versions after `have`, up to `new`. With more than one, each
/// has its version as a heading.
pub fn notes_between(changelog: &str, have: Version, new: Version) -> Vec<Note> {
    let mut parts: Vec<(Version, String)> = Vec::new();
    let mut on = false;
    for line in changelog.lines() {
        if let Some(rest) = line.strip_prefix("## ") {
            let version = rest
                .trim_start_matches('[')
                .split([']', ' '])
                .next()
                .and_then(Version::parse);
            on = version.is_some_and(|v| v > have && v <= new);
            if let (true, Some(v)) = (on, version) {
                parts.push((v, String::new()));
            }
        } else if let (true, Some((_, text))) = (on, parts.last_mut()) {
            text.push_str(line);
            text.push('\n');
        }
    }
    let many = parts.len() > 1;
    parts
        .into_iter()
        .flat_map(|(v, text)| {
            many.then(|| Note::Heading(v.to_string()))
                .into_iter()
                .chain(notes(&text))
        })
        .collect()
}

fn system_file(name: &str) -> PathBuf {
    if cfg!(windows) {
        let root = std::env::var_os("SystemRoot").map_or_else(|| PathBuf::from(r"C:\Windows"), PathBuf::from);
        root.join("System32").join(name).with_extension("exe")
    } else {
        PathBuf::from(name)
    }
}

/// `curl` that talks to `protocol` only, says nothing but errors, and opens no console window.
fn curl(protocol: &str) -> Command {
    let mut c = Command::new(system_file("curl"));
    c.args(["-q", "--silent", "--show-error", "--fail", "--location"]);
    c.args(["--max-redirs", "5", "--connect-timeout", "15"]);
    c.args([
        "--proto",
        &format!("={protocol}"),
        "--proto-redir",
        &format!("={protocol}"),
    ]);
    c.args(["--user-agent", "STFD"]);
    c.stdin(Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        c.creation_flags(CREATE_NO_WINDOW);
    }
    c
}

/// What the end of a `curl` means for the person waiting.
fn curl_trouble(code: Option<i32>, stderr: &[u8]) -> Trouble {
    let said = String::from_utf8_lossy(stderr);
    let said = said.trim();
    match code {
        Some(5..=7) => trouble("update_offline", ""),
        Some(22) if said.contains("403") || said.contains("429") => trouble("update_busy", ""),
        Some(22) if said.contains("404") => trouble("update_missing", ""),
        Some(28) => trouble("update_slow", ""),
        Some(23) => trouble("update_disk", ""),
        Some(35 | 51 | 58 | 60 | 77 | 80) => trouble("update_insecure", ""),
        _ => trouble("update_failed", said),
    }
}

fn get(url: &str, protocol: &str) -> Result<String, Trouble> {
    let out = curl(protocol)
        .args(["--max-time", "25", "--max-filesize", "4000000"])
        .args(["--header", "Accept: application/vnd.github+json, */*", url])
        .output()
        .map_err(|e| trouble("update_no_curl", e))?;
    if !out.status.success() {
        return Err(curl_trouble(out.status.code(), &out.stderr));
    }
    String::from_utf8(out.stdout).map_err(|e| trouble("update_answer", e))
}

/// Asks GitHub for the latest release; takes a second or so.
pub fn latest() -> Result<Release, Trouble> {
    let mut release = Release::parse(&get(LATEST, "https")?)?;
    let own = Version::own();
    if release.version > own {
        let url = format!(
            "https://raw.githubusercontent.com/bugragungoz/STFD/v{}/CHANGELOG.md",
            release.version
        );
        // Without it, what the release itself says stays.
        let new = get(&url, "https")
            .map(|log| notes_between(&log, own, release.version))
            .unwrap_or_default();
        if !new.is_empty() {
            release.notes = new;
        }
    }
    Ok(release)
}

fn sha256(path: &Path) -> io::Result<String> {
    let mut file = std::fs::File::open(path)?;
    let mut hash = Sha256::new();
    let mut buf = vec![0; 1 << 16];
    loop {
        let n = file.read(&mut buf)?;
        if n == 0 {
            break;
        }
        hash.update(&buf[..n]);
    }
    Ok(hash.finalize().iter().map(|b| format!("{b:02x}")).collect())
}

/// Fetches `asset` into `dir` and compares its SHA-256; `None` when it was cancelled. `progress`
/// gets the bytes so far. A file that is there already, whole, is used again.
pub fn download(
    asset: &Asset,
    dir: &Path,
    cancel: &AtomicBool,
    progress: impl Fn(u64),
) -> Result<Option<PathBuf>, Trouble> {
    download_over("https", asset, dir, cancel, progress)
}

fn download_over(
    protocol: &str,
    asset: &Asset,
    dir: &Path,
    cancel: &AtomicBool,
    progress: impl Fn(u64),
) -> Result<Option<PathBuf>, Trouble> {
    let file = dir.join(&asset.name);
    if sha256(&file).is_ok_and(|s| s == asset.sha256) {
        return Ok(Some(file));
    }
    let cannot = |e: io::Error| trouble("update_disk", e);
    std::fs::create_dir_all(dir).map_err(cannot)?;
    let part = dir.join(format!("{}.part", asset.name));
    let mut child = curl(protocol)
        // Given up when next to nothing comes for half a minute.
        .args(["--speed-limit", "1000", "--speed-time", "30"])
        .args(["--max-filesize", &asset.size.to_string(), "--output"])
        .arg(&part)
        .arg(&asset.url)
        .stdout(Stdio::null())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| trouble("update_no_curl", e))?;
    let status = loop {
        if cancel.load(Ordering::Relaxed) {
            let _ = child.kill();
            let _ = child.wait();
            let _ = std::fs::remove_file(&part);
            return Ok(None);
        }
        if let Some(s) = child.try_wait().map_err(cannot)? {
            break s;
        }
        progress(std::fs::metadata(&part).map_or(0, |m| m.len()));
        std::thread::sleep(Duration::from_millis(100));
    };
    if !status.success() {
        let mut said = Vec::new();
        if let Some(mut e) = child.stderr.take() {
            let _ = e.read_to_end(&mut said);
        }
        return Err(curl_trouble(status.code(), &said));
    }
    if sha256(&part).map_err(cannot)? != asset.sha256 {
        let _ = std::fs::remove_file(&part);
        return Err(trouble("update_damaged", ""));
    }
    std::fs::rename(&part, &file).map_err(cannot)?;
    Ok(Some(file))
}

/// Puts the new portable exe `file` where `exe`, version `old`, is. The name stays, because the
/// shortcuts STFD made point at it; the old one is kept beside it as `STFD-1.0.2.exe`. (Windows lets
/// a running program be renamed, though not written over.)
fn replace_portable(file: &Path, exe: &Path, old: Version) -> io::Result<()> {
    let kept = (1..100)
        .map(|n| {
            exe.with_file_name(if n == 1 {
                format!("STFD-{old}.exe")
            } else {
                format!("STFD-{old} ({n}).exe")
            })
        })
        .find(|p| !p.exists())
        .ok_or_else(|| io::Error::other("there are too many old copies beside it"))?;
    std::fs::rename(exe, &kept)?;
    if let Err(e) = std::fs::copy(file, exe) {
        // As it was.
        let _ = std::fs::remove_file(exe);
        let _ = std::fs::rename(&kept, exe);
        return Err(e);
    }
    Ok(())
}

const HELPER: &str = "STFD-update.exe";

/// Starts what finishes the update once this STFD has ended, which it should then do. `file` is what
/// [`download`] returned, `exe` this program.
pub fn install(kind: Kind, file: &Path, exe: &Path) -> Result<(), Trouble> {
    let pid = std::process::id().to_string();
    match kind {
        Kind::Portable => {
            replace_portable(file, exe, Version::own()).map_err(|e| trouble("update_replace", e))?;
            Command::new(exe)
                .args([AFTER, &pid])
                .spawn()
                .map(drop)
                .map_err(|e| trouble("update_start", e))
        }
        // The installer replaces STFD's file: a copy of it, elsewhere, looks after that.
        Kind::Setup | Kind::Msi => {
            let helper = file.with_file_name(HELPER);
            std::fs::copy(exe, &helper)
                .and_then(|_| {
                    Command::new(&helper)
                        .args([OsStr::new(APPLY), OsStr::new(kind.word())])
                        .args([file, exe])
                        .arg(&pid)
                        .spawn()
                })
                .map(drop)
                .map_err(|e| trouble("update_start", e))
        }
    }
}

/// The part of the helper, with the arguments after [`APPLY`]: once the STFD that started it has
/// ended (`ended` waits for that), installs the file over it and starts it again, whichever version
/// it is now. When the installation failed or was cancelled, the old version is told why.
pub fn apply(args: &[String], ended: impl Fn(u32) -> bool) -> Result<(), Trouble> {
    let [kind, file, exe, pid] = args else {
        return Err(trouble("update_start", "arguments"));
    };
    let kind = Kind::from_word(kind).ok_or_else(|| trouble("update_start", kind))?;
    let done = if ended(pid.parse().unwrap_or(0)) {
        run_installer(kind, Path::new(file))
    } else {
        // It still has work: leave it alone.
        return Err(trouble("update_still_open", ""));
    };
    let mut start = Command::new(exe);
    start.arg(AFTER);
    if let Err(t) = &done {
        start.args([FAILED, t.code, &t.detail]);
    }
    start.spawn().map_err(|e| trouble("update_start", e))?;
    done
}

fn run_installer(kind: Kind, file: &Path) -> Result<(), Trouble> {
    let status = match kind {
        // /P: with a progress window and no questions; /UPDATE: keeps shortcuts and settings.
        Kind::Setup => Command::new(file).args(["/P", "/UPDATE"]).status(),
        _ => Command::new(system_file("msiexec"))
            .arg("/i")
            .arg(file)
            .args(["/passive", "/norestart"])
            .status(),
    };
    let code = status.map_err(|e| trouble("update_start", e))?.code().unwrap_or(-1);
    match (kind, code) {
        // 3010 and 1641: done, Windows wants to be restarted some time.
        (_, 0) | (Kind::Msi, 3010 | 1641) => Ok(()),
        (Kind::Msi, 1602) | (Kind::Setup, 1) => Err(trouble("update_cancelled", "")),
        _ => Err(trouble("update_not_installed", code)),
    }
}

/// Removes the helper and the files of versions this one is not older than.
pub fn tidy(dir: &Path) {
    let Ok(files) = std::fs::read_dir(dir) else { return };
    for file in files.flatten() {
        let name = file.file_name().to_string_lossy().to_string();
        let version = name
            .strip_prefix("STFD-")
            .and_then(|n| Version::parse(n.trim_end_matches(".exe").split('-').next()?));
        if name == HELPER || name.ends_with(".part") || version.is_some_and(|v| v <= Version::own()) {
            let _ = std::fs::remove_file(file.path());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn folder(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("stfd update {name} {}", crate::new_id()));
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn v(s: &str) -> Version {
        Version::parse(s).unwrap()
    }

    #[test]
    fn versions_compare_as_numbers() {
        assert!(v("v0.4.10") > v("0.4.9") && v("1.0.0") > v("0.99.99") && v("0.4.1") == v("v0.4.1"));
        for bad in ["", "v1", "0.4", "0.4.1.2", "0.5.0-rc1", "latest"] {
            assert_eq!(Version::parse(bad), None, "{bad}");
        }
        assert_eq!(Version::own().to_string(), env!("CARGO_PKG_VERSION"));
    }

    fn answer(url: &str, digest: &str) -> String {
        format!(
            r#"{{"tag_name":"v9.8.7","published_at":"2026-12-24T19:07:21Z","body":"**New** things",
            "assets":[{{"name":"STFD-9.8.7.exe","size":5,"digest":{digest},"browser_download_url":"{url}"}},
            {{"name":"STFD-9.8.7-x64.msi","size":7,"digest":"sha256:{}","browser_download_url":"{FILES}v9.8.7/STFD-9.8.7-x64.msi"}}]}}"#,
            "ab".repeat(32)
        )
    }

    #[test]
    fn a_release_is_read_and_strange_files_left_out() {
        let sha = format!("\"sha256:{}\"", "0F".repeat(32));
        let good = format!("{FILES}v9.8.7/STFD-9.8.7.exe");
        let r = Release::parse(&answer(&good, &sha)).unwrap();
        assert_eq!((r.version, r.date.as_str()), (v("9.8.7"), "2026-12-24"));
        assert_eq!(r.notes, [Note::Text("New things".into())]);
        assert_eq!(r.asset(Kind::Portable).unwrap().sha256, "0f".repeat(32));
        assert!(r.asset(Kind::Msi).unwrap().name.ends_with(".msi"));
        assert_eq!(r.asset(Kind::Setup), None);
        // From elsewhere, of another version, without a sum, with half of one.
        for (url, sha) in [
            ("https://example.com/STFD-9.8.7.exe", sha.as_str()),
            (
                "https://github.com/bugragungoz/STFD/releases/download/v9.8.6/STFD-9.8.7.exe",
                sha.as_str(),
            ),
            (good.as_str(), "null"),
            (good.as_str(), "\"sha256:0f0f\""),
        ] {
            let r = Release::parse(&answer(url, sha)).unwrap();
            assert_eq!(r.asset(Kind::Portable), None, "{url} {sha}");
            assert!(r.asset(Kind::Msi).is_some());
        }
        assert!(Release::parse("<html>").is_err() && Release::parse("{}").is_err());
    }

    #[test]
    fn the_notes_are_those_of_the_versions_between() {
        let log = "# Changelog\n\n## [1.6.0] - x\n\nLater\n\n## [1.5.0] - x\n\n### Added\n- **One** thing\n  over two lines.\n- `two`\n\n## [1.4.2] - x\n- Three\n\n## [1.4.1] - x\n- Old\n";
        let item = |s: &str| Note::Item(s.into());
        let head = |s: &str| Note::Heading(s.into());
        assert_eq!(
            notes_between(log, v("1.4.1"), v("1.5.0")),
            [
                head("1.5.0"),
                head("Added"),
                item("One thing over two lines."),
                item("two"),
                head("1.4.2"),
                item("Three")
            ]
        );
        // One version needs no heading of its own: the window names it.
        assert_eq!(notes_between(log, v("1.4.1"), v("1.4.2")), [item("Three")]);
        assert!(notes_between(log, v("1.6.0"), v("1.6.0")).is_empty());
        // The project's own has a section for this version, in the form the app looks for.
        let own = include_str!("../../../CHANGELOG.md");
        assert!(!notes_between(own, v("1.0.1"), Version::own()).is_empty());
        assert!(own.contains(&format!("\n## [{}] - 20", Version::own())));
    }

    /// With the real curl of the system, from a file in place of the network.
    #[test]
    fn a_file_is_fetched_and_compared() {
        let dir = folder("fetch");
        let from = dir.join("source.bin");
        std::fs::write(&from, b"hello").unwrap();
        let path = from.display().to_string().replace('\\', "/").replace(' ', "%20");
        let url = format!("file://{}{path}", if path.starts_with('/') { "" } else { "/" });
        let good = "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824";
        let asset = |name: &str, sha: &str| Asset {
            name: name.into(),
            url: url.clone(),
            size: 5,
            sha256: sha.into(),
        };
        let go = AtomicBool::new(false);
        let new = dir.join("new");
        let got = download_over("file", &asset("a.bin", good), &new, &go, |_| {})
            .unwrap()
            .unwrap();
        assert_eq!(std::fs::read(&got).unwrap(), b"hello");
        // There already: no download (this address would fail).
        let again = Asset {
            url: "file:///nowhere".into(),
            ..asset("a.bin", good)
        };
        assert_eq!(download_over("file", &again, &new, &go, |_| {}), Ok(Some(got)));
        // Not what it should be: refused, and nothing of it stays.
        let e = download_over("file", &asset("b.bin", &"00".repeat(32)), &new, &go, |_| {}).unwrap_err();
        assert_eq!(e.code, "update_damaged");
        assert!(!new.join("b.bin").exists() && !new.join("b.bin.part").exists());
        // Only over the protocol asked for.
        assert!(download_over("https", &asset("c.bin", good), &new, &go, |_| {}).is_err());
        let stop = AtomicBool::new(true);
        assert_eq!(
            download_over("file", &asset("d.bin", good), &new, &stop, |_| {}),
            Ok(None)
        );
        assert_eq!(get(&url, "file").as_deref(), Ok("hello"));
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn no_connection_has_a_code_of_its_own() {
        // Nothing listens on port 9 of this computer.
        let e = get("https://127.0.0.1:9/", "https").unwrap_err();
        assert_eq!(e.code, "update_offline");
    }

    #[test]
    fn a_portable_copy_is_replaced_under_its_name_and_the_old_one_kept() {
        let dir = folder("portable");
        let (new, exe) = (dir.join("new.bin"), dir.join("STFD.exe"));
        std::fs::write(&new, "new").unwrap();
        std::fs::write(&exe, "old").unwrap();
        let read = |name: &str| std::fs::read_to_string(dir.join(name)).unwrap();
        replace_portable(&new, &exe, v("1.0.2")).unwrap();
        assert_eq!((read("STFD.exe"), read("STFD-1.0.2.exe")), ("new".into(), "old".into()));
        // Under the name it was downloaded with, too.
        replace_portable(&new, &dir.join("STFD-1.0.2.exe"), v("1.0.2")).unwrap();
        assert_eq!(
            (read("STFD-1.0.2.exe"), read("STFD-1.0.2 (2).exe")),
            ("new".into(), "old".into())
        );
        // A new file that is not there leaves everything as it was.
        assert!(replace_portable(&dir.join("none"), &exe, v("1.0.3")).is_err());
        assert_eq!(read("STFD.exe"), "new");
        assert!(!dir.join("STFD-1.0.3.exe").exists());
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn the_files_beside_the_program_tell_how_it_was_installed() {
        let dir = folder("kind");
        let exe = dir.join("stfd.exe");
        assert_eq!(Kind::of(&exe), Kind::Portable);
        std::fs::write(dir.join("LICENSE.txt"), "MIT").unwrap();
        assert_eq!(Kind::of(&exe), Kind::Msi);
        std::fs::write(dir.join("uninstall.exe"), "").unwrap();
        assert_eq!(Kind::of(&exe), Kind::Setup);
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn old_downloads_go_and_a_newer_one_stays() {
        let dir = folder("tidy");
        let own = Version::own();
        let names = [
            HELPER.to_string(),
            format!("STFD-{own}-setup.exe"),
            "STFD-0.9.0.exe".into(),
            "STFD-99.0.0-x64.msi.part".into(),
            "STFD-99.0.0-x64.msi".into(),
        ];
        for n in &names {
            std::fs::write(dir.join(n), "x").unwrap();
        }
        tidy(&dir);
        let left: Vec<bool> = names.iter().map(|n| dir.join(n).exists()).collect();
        assert_eq!(left, [false, false, false, false, true]);
        let _ = std::fs::remove_dir_all(dir);
    }

    #[test]
    fn the_helper_leaves_an_stfd_that_did_not_end_alone() {
        let args: Vec<String> = ["setup", "nothing.exe", "nothing.exe", "1"]
            .iter()
            .map(|s| s.to_string())
            .collect();
        assert_eq!(apply(&args, |_| false).unwrap_err().code, "update_still_open");
        assert_eq!(apply(&args[..2], |_| true).unwrap_err().code, "update_start");
    }
}
