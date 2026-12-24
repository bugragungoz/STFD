# Contributing

Commands, the map of the code and how to release are in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

Run `npm run verify` and `cargo test --workspace` before every commit, and `npm run test:ui` when the
interface changed.

## Rules every change keeps

- **Never close what is not the app's.** What to close is decided in `plan.rs`, without touching the
  system, and has tests. If Windows cannot be read, nothing is closed.
- **Everything STFD changes can be put back.** A change to a service is recorded with the app and
  undone when the app is removed.
- **Administrator rights only in the elevated step** (`elevated.rs`), with a checked request.
- **The interface follows desktopUI,** the standard of the owner's desktop programs: title bar, window,
  Settings, updates, undo. [docs/design/ADDED.md](docs/design/ADDED.md) lists where STFD adds to it or
  leaves something out.
- **Colors only from the themes.** `src/styles/themes.css` and `themes.json` are copies of the owner's
  theme page; the names of the colors do not change. `npm run check:colors` finds any other color.
- **Text** wraps instead of ending in "...", has no all-caps labels and no emoji. Every visible string
  is in both `src/locales/en.json` and `tr.json` (tray and notifications: `src-tauri/src/lang.rs`).
- **Made-up names** for programs and vendors in examples, tests and pictures.
- **Commits.** One topic each, an imperative subject, a body that says why.
