# Security

Please report a weakness in private, not as a detailed issue. If the **Security** tab of this
repository offers **Report a vulnerability**, use it; otherwise open an issue that only asks for a
private way to reach the owner. Say what an attacker needs, what they reach and how to repeat it.

Only the newest release gets fixes.

What STFD may do, and what it must not:

- It runs as you. Administrator rights are used in one step only (`stfd.exe --elevated`), which
  Windows asks about each time. That step takes a checked list of services and can only let one
  person's account query, start and stop them, or change when they start.
- It never closes programs of Windows, of another person, or of a service the app does not stop.
  A way around any of this is a weakness.
- It has no server and no telemetry. When its window opens it asks github.com for the newest version,
  unless that is turned off. An update is fetched and installed only after a click, and only if its
  SHA-256 is the one GitHub names. That does not protect against a taken over GitHub account: STFD is
  not code-signed.
