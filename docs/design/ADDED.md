# What STFD adds to desktopUI

The interface follows desktopUI, the standard of the owner's desktop programs, and wears the themes of
the owner's theme page. This page lists what a launcher needed beyond that, and what was left out. Added
pieces are marked "(added)" in the code. They use the colors of the themes and the sizes of
`src/styles/tokens.css`, nothing else.

## Added

| Piece | Where | Notes |
|---|---|---|
| Button `danger` | `components/Button.tsx` | `warn` outline and text, for removing an app and for quitting while one is open. |
| Checkbox | `components/Switch.tsx` | For choices saved with a form, and marks in a row. A setting that acts at once is a switch. |
| Badge and phase badge | `components/PhaseBadge.tsx` | A small outlined pill with a word, often an icon, never color alone: Not open, Starting, Open, Closing the rest in 0:25. |
| App icon | `components/AppIcon.tsx` | The program's own icon; until it arrives, its first letter. |
| App card | `pages/Apps.tsx` | Icon, name, a quiet summary, the phase badge and Open. The button's room stays when the button goes. |
| Steps | `pages/AddApp.tsx` | Four numbered steps with a check on done ones. |
| Pick list | `styles/layout.css` | Rows in one bordered box; programs are radios, services checkboxes. |
| Note | `components/Misc.tsx` | A bordered box in a page that says what needs attention. |
| File path | `components/Misc.tsx` | Shown whole; it breaks after a backslash. |
| Steady | `components/Misc.tsx` | Keeps the largest height a part had, so what is below does not jump. |

## Different or left out

- **No "name and link" section in Settings:** STFD makes no pictures or files that could carry one.
- **Removing an app still asks:** it may need the permission of Windows, so it cannot be undone quietly.
- **Quitting asks while an app is open:** nobody would close what that app leaves behind.
- **English names for the themes:** `themes.json` is unchanged; the English names are in `src/lib/themes.ts`.

## Icons (`components/icons.ts`)

Line icons on a 24 px grid, 1.6 px stroke with round caps, drawn at 17 px; those of the title bar come from
desktopUI. STFD adds the ones for programs, services and shortcuts, its mark (a program with the two things
that come and go with it) and the GitHub mark from Primer Octicons (MIT).

The app icon (`docs/design/icon.svg`, rendered into `src-tauri/icons` with `npm run icons`) is the mark in
the green of the Bugra theme.
