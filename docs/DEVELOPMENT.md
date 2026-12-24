# Building, testing and releasing

Node.js 22 or newer, Rust stable, and Windows 10 or 11 to run the app itself.

```bash
npm ci                    # the interface's packages
npm run dev               # the app, with the window reloading as you edit
npm run dev:web           # the interface alone in a browser, against a simulated Windows (src/api/mock.ts)
npm run verify            # versions, translations, lint, colors, types and the interface's unit tests
cargo test --workspace    # the Rust core and the app's shell
npm run test:ui           # the built interface in Chromium (CHROMIUM_PATH picks another browser)
npm run shots             # the README's pictures and GIF (needs ffmpeg)
npm run build             # the installers (on Windows)
```

## The code

| Part | What |
|---|---|
| `crates/stfd-core` | What to start and close, the files STFD keeps, updates, and (in `windows/`) the calls to Windows. |
| `src-tauri` | The Tauri shell: the watcher, the window, the tray and the commands. |
| `src` | The interface: TypeScript and Preact. |
| `src/styles` | `themes.css` and `themes.json` (colors, as published on the owner's theme page), `tokens.css` (sizes). |
| `tests/ui` | The interface tests and the pictures. |
| `tests/windows` | The built program's window and its update, on a real desktop. |

## Tests that change the computer

These are for a CI runner or a virtual machine. The workflow runs all of them on Windows.

- `cargo test --workspace -- --include-ignored` creates a test service, changes the Run key and uses this
  account's STFD folder (saved and put back). It needs administrator rights.
- `tests/windows/window.ps1` moves the mouse, ends every running STFD and writes its settings.
- `tests/windows/update.ps1` installs the last published version, updates it and removes it.

## Releasing

1. Raise the version in `package.json`, `Cargo.toml` and `src-tauri/tauri.conf.json`
   (`npm run check:versions` says what is out of step).
2. Add its section to `CHANGELOG.md`, headed `## [1.2.3] - 2026-12-31`: it becomes the release's notes
   and what the app shows under a new version.
3. Merge to `main`. If that version has no release yet and every test passes, the workflow publishes
   `STFD-1.2.3-setup.exe`, `STFD-1.2.3-x64.msi` and `STFD-1.2.3.exe`. The app looks for these names
   (`Kind::file_name` in `crates/stfd-core/src/update.rs`).
4. Update an older installed copy from inside the app, and a portable one.
