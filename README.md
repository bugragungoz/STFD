> [!WARNING]
> **Not used day to day yet.** STFD passes its automated tests, on a real Windows too: programs closed or ended, a service started and stopped, and the built app opened the way its shortcut opens it. It has not been tried with many real programs, and updating from inside the app has not been tried through GitHub. If something does not work, please open an issue.

<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="96" alt="STFD logo: a program with the two things that come and go with it, in green">
</p>

<h1 align="center">STFD</h1>
<p align="center"><b>Shut The Fluff Down</b> - opens a program with the services it needs, and closes what it leaves behind.</p>

<p align="center">
  <b>English</b> |
  <a href="README.tr.md">Türkçe</a>
</p>

<p align="center"><a href="https://github.com/bugragungoz/STFD/releases"><b>Download</b></a> · <a href="docs/MANUAL.md">User manual</a> · <a href="CHANGELOG.md">Changes</a></p>

![The Apps view: a circuit simulator about to have its leftovers closed, and a field solver with one program still running](docs/screenshot-main.png)

STFD is a Windows app for programs that bring company: license servers, update services and helpers
that start with Windows and keep running long after the program is closed. Its shortcut starts the
services and opens the program. Once the program closes, STFD stops the services and closes the helpers.

## Features

- **Works from a folder:** the programs and services in the folder you choose belong to the app; services of the same publisher are suggested too.
- **Starts what is needed:** the chosen services run before the program opens, and need not start with Windows any more.
- **Closes what is left:** after a wait, each leftover program is asked to close and ended only if it does not; then the services stop.
- **Asks once:** Windows wants administrator rights when an app is saved, not each time it opens.
- **Leaves the rest alone:** programs of Windows, of other people, and anything another open app uses.
- **History:** what started, stopped, closed or did not work, each time.
- **Undo:** changes and a cleared history come back with Ctrl+Z.
- **33 themes:** dark and light, in English and Turkish.
- **Updates:** STFD looks for a new version and installs it only when you say so.

![Opening the circuit simulator: STFD starts its services, follows it, counts down after it closes, closes the rest, and History lists what was started, stopped and closed](docs/demo-open-close.gif)

| An app's page | Settings |
|---|---|
| ![An app's page: what happens now, its services and the programs seen with it](docs/screenshot-app.png) | ![Settings, Appearance: the theme picker with small pictures of the window in each theme](docs/screenshot-settings.png) |

The pictures show made-up programs.

## Installation

1. Download **one** file from [Releases](https://github.com/bugragungoz/STFD/releases), for 64-bit Windows 10 or 11:
   - `STFD-<version>-setup.exe`: for your account only, no administrator rights (recommended).
   - `STFD-<version>-x64.msi`: for every account.
   - `STFD-<version>.exe`: one file, no installation.

   Version 1.0.1 and older have only the first two, under slightly different names.
2. STFD is not code-signed. If SmartScreen asks: **More info** > **Run anyway**.
3. Open STFD, choose **Add your first app** and follow the four steps. The [manual](docs/MANUAL.md) has the rest.

## How it was made

Rust, [Tauri](https://tauri.app) and [Preact](https://preactjs.com), built with the help of Claude, an AI
model. It replaces two batch scripts that did this for one program each; they are in this repository's
history.

## License

[MIT](LICENSE)
