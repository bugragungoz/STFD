# Changelog

## 1.0.2

- A program opened again while STFD is still closing its leftovers is left open and no longer ended.
- If Windows does not say which services run, STFD closes nothing and says so in History. Before, it
  could take the process of a service for a program left running.
- Permissions and start types are put back in two cases that were missed: a service shared by two
  apps, once both are removed, and a service taken off an app, once the app is removed.
- Clicking the shortcut twice and cancelling the second time no longer records the app as "Did not
  open". A program that shows up late is recorded as opened.
- Two apps that finish closing together both reach the History, and a damaged settings file is
  set aside instead of written over.
- A program's own shortcut can be put aside when the desktop is on another drive.
- A program that ended by itself just before STFD closed it is no longer listed as a problem.
- Long names and paths wrap instead of ending in "...".
- A Turkish README.

## 1.0.1

- The examples in the app, the screenshots and the tests use made-up programs and vendors instead
  of real products.
- The app's GitHub button and the download link point at the renamed repository.

## 1.0.0

STFD replaces the two batch scripts this repository held with one app for any program.

- Choose a program's folder and the program to open; its services are found in the folder and
  from the same publisher.
- STFD's shortcut starts the services, waits until they run, then opens the program.
- After the program closes and a wait (30 seconds by default, set per app), the programs left
  running from its folders are asked to close and ended if they do not, and its services stop.
  Opening the program again during the wait keeps everything running.
- One administrator prompt when an app is saved lets your account start and stop its services;
  services that start with Windows can be set to start by hand. Removing the app undoes both.
- Never closed: Windows' own programs, other people's, a service's process whose service the app
  does not stop, and what another open app uses.
- Optionally also watches apps opened another way, from the tray.
- A history of every session; English and Turkish, light and dark theme.
