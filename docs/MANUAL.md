# STFD user manual

**English** | [Türkçe](MANUAL.tr.md)

- [Adding an app](#adding-an-app)
- [Opening and closing it](#opening-and-closing-it)
- [An app's page](#an-apps-page)
- [Settings](#settings)
- [Updating](#updating)
- [Keys](#keys)
- [What it changes on your computer](#what-it-changes-on-your-computer)
- [When something does not work](#when-something-does-not-work)

## Adding an app

1. **Add app** > **Choose folder**: the program's own folder, usually its vendor's folder in `C:\Program Files`. Folders that hold unrelated programs are refused.
2. Pick the program to open; the likely one is first.
3. Check the services that come and go with it. **Start ... only when needed** stops them from starting with Windows.
4. Choose where the shortcut goes and how long to wait, then **Save app**. Windows asks once for permission if the app has services.

Nothing changes on your computer before the last step.

![Adding a circuit simulator, step 3: the services found in its folder](screenshot-add.png)

## Opening and closing it

Open the program from the new shortcut, or with **Open** in STFD, and close it as usual. STFD waits (30
seconds unless you change it), asks each leftover program to close, ends the ones that do not, and stops
the services. Opening the program again during the wait keeps everything running.

A file, the Start menu or a taskbar pin opens a program without STFD. To cover those too, turn on
**Settings** > **Watching** > **Watch apps opened another way**. STFD then starts with Windows and stays
in the tray.

Closing STFD's window does not stop it while it follows an app: it goes on in the tray. **Quit STFD**, in
the menu on the logo, ends it.

## An app's page

Click an app in the list.

| Part | What it is for |
|---|---|
| Now | What STFD does for this app at the moment. During the wait: **Close now** or **Leave running**. |
| Services | Which services start before the app and stop after it. |
| Timing | The wait after closing, and a pause after the services start for programs that need it. |
| Programs | The programs seen with the app. Clear the check of one to leave it running. |
| Folders | More folders whose programs and services belong to the app. |
| Shortcuts | Makes the shortcuts again. |

**Close leftovers now** shows what would be closed before it closes anything. **Remove** takes the app out
of STFD; the program itself stays installed. Changes are saved at once, and Ctrl+Z takes them back.

## Settings

**Ctrl+,** or the button left of the window buttons.

- **Appearance:** theme, interface size, STFD's own title bar or the one of Windows, whether the window fills the screen at the start, language.
- **Closing:** the wait, how long a program gets to close on its own, the notification.
- **Watching:** apps opened another way.
- **About:** version, updates, links.

## Updating

STFD asks github.com for a new version when its window opens; **About** has a switch for that. When there
is one, the status bar says so. **Download the update** fetches the file and compares it with the checksum
GitHub gives. **Close and update** ends STFD, installs the new version and opens it. While STFD follows an
app, this waits until you close the app.

The portable exe is replaced where it is; the old file stays beside it.

Version 1.0.1 and older do not look for updates: install the new version over them.

## Keys

| Key | What |
|---|---|
| Ctrl+K | Find a command or a setting |
| Ctrl+N | Add an app |
| Ctrl+1, Ctrl+2 | Apps, History |
| Ctrl+Z | Take back the last change |
| Ctrl+, | Settings |
| Ctrl++, Ctrl+-, Ctrl+0 | Interface size: larger, smaller, 100 % |
| F11 | Full screen |
| F1 | All keys |
| Esc | Close the window on top |

## What it changes on your computer

When an app is saved, STFD adds one entry to the permissions of each of its services that needs it. The
entry lets **your account** query, start and stop that service, and nothing else. Removing the app
takes the entry out again and restores how the service started, unless another app still uses it; then
that happens when the other app is removed.

| What | Where |
|---|---|
| Apps and settings | `%APPDATA%\com.bugragungoz.stfd\` |
| History (the last 300 sessions) | `%LOCALAPPDATA%\com.bugragungoz.stfd\history.json` |
| The window's last size and place | `%LOCALAPPDATA%\com.bugragungoz.stfd\window.json` |
| Downloaded updates, until they are installed | `%LOCALAPPDATA%\com.bugragungoz.stfd\updates\` |
| A program's own shortcuts put aside | `%LOCALAPPDATA%\com.bugragungoz.stfd\shortcuts\` (back in place when the app is removed) |
| Starting with Windows, only while watching | `HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Run`, value `STFD` |

STFD has no account and no telemetry. It goes online only to ask github.com for a new version.

Remove your apps in STFD before you uninstall it: that is what puts permissions, start types and shortcuts
back.

## When something does not work

- **A service does not start or stop:** the app's page says when it needs permission; **Give permission** asks Windows again.
- **A program stays open:** History > **Details** says why. Programs that run as administrator cannot be closed by STFD.
- **Something is closed that you need:** clear its check under **Programs** on the app's page.
- **Anything else:** [open an issue](https://github.com/bugragungoz/STFD/issues) with what History says.
