# STFD

Windows app (Rust core, Tauri v2 shell, Preact interface) that opens a program with the services it
needs and closes what it leaves behind. Read `CONTRIBUTING.md` (the rules) and `docs/DEVELOPMENT.md`
(commands, the map of the code, releasing) first.

- Talk to the owner in Turkish. Code, comments, commits and docs are in English.
- The owner keeps three standards as Claude artifacts. Where this repository says otherwise, they win.
  If one does not open, say so; do not guess what it says.
  - README, layout and pictures: https://claude.ai/artifact/4NJqwpSnwdNz5Pf5Hq9wx2
  - desktopUI, the window and its checklist: https://claude.ai/artifact/QHcvChv3zk65FE6fM1e6cm
  - Themes: https://claude.ai/artifact/CF8qX7wRk36GWxW6NxfwnT
- `README.md` and `README.tr.md` have the same sections and say the same things, and so do
  `docs/MANUAL.md` and `docs/MANUAL.tr.md`: change both. Build notes belong in `docs/DEVELOPMENT.md`.
- Keep apart what was run and seen, what only unit tests cover, and what was not checked.
- Merging to `main` with a raised version publishes a release: only with the owner's go-ahead.
