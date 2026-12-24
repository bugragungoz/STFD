# Contributing

## Setup

Node.js 22 or newer, Rust stable, and Windows 10 or 11 to run the app itself.

```bash
npm ci                    # the interface's packages
npm run dev               # the app, with the window reloading as you edit
npm run dev:web           # the interface alone in a browser, against a simulated Windows (src/api/mock.ts)
npm run verify            # versions, translations, lint, colors, types and the interface's unit tests
cargo test --workspace    # the Rust core and the app's shell
npm run test:ui           # the built interface in Chromium (CHROMIUM_PATH picks another browser)
npm run shots             # the README screenshots
npm run build             # the installers (on Windows)
```

Run `npm run verify` and the Rust tests before every commit, and `npm run test:ui` when the interface
changed.

`cargo test --workspace -- --include-ignored` also tests against the real system: it creates a test
service, changes the Run key and uses this account's STFD folder (saved and put back), so it needs
administrator rights. CI runs it on a Windows runner.

| Part | What |
|---|---|
| `crates/stfd-core` | What to start and close, the files STFD keeps, and (in `windows/`) the calls to Windows. |
| `src-tauri` | The Tauri shell: the watcher, the window, the tray and the commands. |
| `src` | The interface: TypeScript and Preact on the Bugra design system. |
| `tests/ui` | The interface tests and the screenshots. |

## Rules every change keeps

- **Never close what is not the app's.** What to close is decided in `plan.rs`, without touching the
  system, and has tests. If Windows cannot be read, nothing is closed.
- **Everything STFD changes can be put back.** A change to a service is recorded with the app and
  undone when the app is removed.
- **Administrator rights only in the elevated step** (`elevated.rs`), with a checked request.
- **Design system.** Colors only from `src/styles/tokens.css`, borders rather than shadows, no
  all-caps labels, no emoji, and text wraps instead of ending in "...". What STFD adds to Bugra is
  listed in [docs/design/ADDED.md](docs/design/ADDED.md).
- **Every visible string** is in both `src/locales/en.json` and `tr.json` (tray and notifications:
  `src-tauri/src/lang.rs`).
- **Made-up names** for programs and vendors in examples, tests and screenshots.
- **Commits.** One topic each, an imperative subject, a body that says why.

## Releasing

Raise the version in `package.json`, `Cargo.toml` and `src-tauri/tauri.conf.json`
(`npm run check:versions` says what is out of step) and add its section to `CHANGELOG.md`. A push to
`main` whose version has no release yet publishes one, with both installers, after every test passes.
