> [!WARNING]
> **Not used day to day yet.** STFD passes its automated tests, on a real Windows too: programs closed or ended, a service started and stopped, and the built app opened the way its shortcut opens it. It has not been tried with many real programs. If something does not work, please open an issue.

<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="96" alt="STFD logo: a program with the two things that come and go with it, in green">
</p>

<h1 align="center">STFD</h1>
<p align="center"><b>Shut The Fluff Down</b> - opens a program with the services it needs, and closes what it leaves behind.</p>

<p align="center">
  <b>English</b> |
  <a href="README.tr.md">Türkçe</a>
</p>

<p align="center"><a href="https://github.com/bugragungoz/STFD/releases/latest"><b>Download</b></a> · <a href="CHANGELOG.md">Changes</a> · <a href="CONTRIBUTING.md">Contributing</a></p>

![The Apps page: a circuit simulator about to have its leftovers closed, and a field solver with its license server still running](docs/images/apps.png)

STFD is a Windows app for programs that bring company: license servers, update services and helpers
that start with Windows and keep running long after the program is closed. Its shortcut starts the
services, opens the program and, once the program closes, stops the services and closes the helpers.

## Features

- **Works from a folder:** choose where a program is installed; the programs and services in that folder belong to the app. Services of the same publisher elsewhere are suggested too.
- **Starts what is needed:** the chosen services run before the program opens. Services that start with Windows can be set to start only when needed.
- **Closes what is left:** after a wait (30 seconds by default) each leftover program is asked to close and ended only if it does not; then the services stop. Opening the program again during the wait keeps everything running.
- **Asks for administrator rights once:** when an app is saved, not on every launch.
- **Leaves the rest alone:** programs of Windows, of other people, of other services, and anything another open app uses.
- **History:** what started, stopped, closed or did not work, each time.
- English and Turkish, light and dark theme.

| An app's page | Adding an app |
|---|---|
| ![An app's page: its services, the programs seen with it and what happens now](docs/images/app.png) | ![Adding a circuit simulator: the services found in its vendor's folders](docs/images/add.png) |

![History: what STFD started, stopped, closed and ended each time](docs/images/history.png)

## Installation

1. Download **one** of these from [Releases](https://github.com/bugragungoz/STFD/releases/latest), for 64-bit Windows 10 or 11:
   - `STFD_<version>_x64-setup.exe`: for your account only, no administrator rights (recommended).
   - `STFD_<version>_x64_en-US.msi`: for every account.
2. STFD is not code-signed. If SmartScreen asks: **More info** > **Run anyway**.

## Use

1. **Add app** > **Choose folder**: the program's own folder, usually its vendor's folder in `C:\Program Files`. Folders that hold unrelated programs are refused.
2. Pick the program to open; the likely one is first.
3. Check the services that come and go with it.
4. Choose where the shortcut goes and how long to wait, then **Add app**.
5. Open the program from the new shortcut, and close it as usual.

A file, the Start menu or a taskbar pin opens a program without STFD. To cover those too, turn on
**Settings** > **Also watch apps opened another way**; STFD then starts with Windows and stays in the tray.

## What it changes on your computer

When an app is saved, STFD adds one entry to the permissions of each of its services that needs it. The
entry lets **your account** query, start and stop that service, and nothing else. Removing the app
takes the entry out again and restores how the service started, unless another app still uses it; then
that happens when the other app is removed.

| What | Where |
|---|---|
| Apps and settings | `%APPDATA%\com.bugragungoz.stfd\` |
| History (the last 300 sessions) | `%LOCALAPPDATA%\com.bugragungoz.stfd\history.json` |
| A program's own shortcuts put aside | `%LOCALAPPDATA%\com.bugragungoz.stfd\shortcuts\` (back in place when the app is removed) |
| Starting with Windows, only while watching | `HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Run`, value `STFD` |

STFD has no account and no telemetry.

## How it was made

Rust, [Tauri](https://tauri.app) and [Preact](https://preactjs.com), built with the help of Claude, an AI
model. It replaces two batch scripts that did this for one program each; they are in this repository's
history. To build it yourself, see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
