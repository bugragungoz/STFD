# The built program's window on a real Windows desktop: where it opens, its title bar under a real
# mouse, full screen, a second start and a start after it was killed (desktopUI, checklist "Pencere").
#   pwsh tests/windows/window.ps1 -Exe target\release\stfd.exe
# It ends every running STFD and writes STFD's settings of this account: for a CI runner, not for a
# computer STFD is used on.
param([Parameter(Mandatory)][string]$Exe)
. "$PSScriptRoot\common.ps1"
$Exe = (Resolve-Path $Exe).Path
$config = Join-Path $env:APPDATA 'com.bugragungoz.stfd'
$data = Join-Path $env:LOCALAPPDATA 'com.bugragungoz.stfd'
$screen = [System.Windows.Forms.Screen]::PrimaryScreen
$work = $screen.WorkingArea
$all = $screen.Bounds
Write-Host "screen $($all.Width)x$($all.Height), without the taskbar $($work.Width)x$($work.Height)"

Stop-Stfd
Remove-Item "$config\settings.json", "$data\window.json" -ErrorAction SilentlyContinue

# ---- The first start
Start-Process $Exe
Check 'the window shows its page' (Wait-Page)
$w = Get-Window
(Save-Screen '1-first-start').Dispose()
$r = [Win]::Frame($w)
Check 'the first start fills the screen' ([Win]::IsZoomed($w)) (Text-Of $r)
Check 'and leaves the taskbar' ($r.Right -eq $work.Right -and $r.Bottom -eq $work.Bottom) (Text-Of $r)

# ---- Full screen from maximized
Press-Keys 0x7A
$r = [Win]::Frame($w)
$shot = Save-Screen '2-full-screen'
Check 'F11 covers the whole screen' ($r.Left -eq 0 -and $r.Top -eq 0 -and $r.Right -eq $all.Width -and $r.Bottom -eq $all.Height) (Text-Of $r)
# The status bar's ground is #131110: a strip that nothing draws would be black.
$c = $shot.GetPixel([int]($all.Width / 2), $all.Height - 3)
Check 'without a black strip at the bottom' ($c.R -eq 0x13 -and $c.G -eq 0x11 -and $c.B -eq 0x10) "$c"
$shot.Dispose()
Press-Keys 0x7A
Check 'F11 again: maximized as before' ([Win]::IsZoomed($w)) (Text-Of ([Win]::Frame($w)))

# ---- Restored
$r = [Win]::Frame($w)
Press-Mouse ($r.Right - 63) ($r.Top + 23)
$r = [Win]::Frame($w)
(Save-Screen '3-restored').Dispose()
$width = $r.Right - $r.Left; $height = $r.Bottom - $r.Top
Check 'the middle button restores' (-not [Win]::IsZoomed($w)) (Text-Of $r)
Check 'to a sensible size inside the screen' ($width -ge 850 -and $width -lt $work.Width -and $height -ge 560 -and $height -le $work.Height -and $r.Left -ge -8 -and $r.Top -ge -8) (Text-Of $r)

# ---- Moving and sizing with the mouse
$free = [int]($r.Left + $width * 0.6)
Drag-Mouse $free ($r.Top + 23) 30 20
$m = [Win]::Frame($w)
Check 'the empty part of the title bar moves it' ([Math]::Abs($m.Left - $r.Left - 30) -le 3 -and [Math]::Abs($m.Top - $r.Top - 20) -le 3) "$(Text-Of $r) to $(Text-Of $m)"
Drag-Mouse ($m.Left + 45) ($m.Top + 23) 60 40
$n = [Win]::Frame($w)
Check 'a button in it does not' ($n.Left -eq $m.Left -and $n.Top -eq $m.Top) "$(Text-Of $m) to $(Text-Of $n)"
Press-Keys 0x1B
# Windows keeps the sizing border just outside of the window, as for every program; at the top, where
# there is none, STFD has its own inside.
Drag-Mouse ($n.Left - 3) ([int]($n.Top + $height / 2)) -40 0
$e = [Win]::Frame($w)
Check 'the left edge sizes it' ($e.Left -lt $n.Left - 25 -and [Math]::Abs($e.Right - $n.Right) -le 2) "$(Text-Of $n) to $(Text-Of $e)"
$n = $e
Drag-Mouse ([int]($n.Left + ($n.Right - $n.Left) * 0.6)) ($n.Top + 2) 0 -30
$e = [Win]::Frame($w)
Check 'the top edge sizes it' ($e.Top -lt $n.Top - 15 -and [Math]::Abs($e.Bottom - $n.Bottom) -le 2) "$(Text-Of $n) to $(Text-Of $e)"
Press-Mouse ([int]($e.Left + ($e.Right - $e.Left) * 0.6)) ($e.Top + 23) 2
Check 'a double click maximizes' ([Win]::IsZoomed($w)) (Text-Of ([Win]::Frame($w)))
Press-Mouse $free 23 2
Check 'and restores' (-not [Win]::IsZoomed($w)) (Text-Of ([Win]::Frame($w)))

# ---- Snapping: Win+Left, and dragging to the top edge
Press-Keys 0x5B, 0x25
$s = [Win]::Frame($w)
(Save-Screen '4-snapped').Dispose()
# The window is at least 900 wide, so on a small screen it covers more than the half.
Check 'Win+Left snaps it to the left edge' ($s.Left -le 1 -and $s.Top -le 1 -and $s.Bottom -ge $work.Bottom - 1) (Text-Of $s)
Press-Keys 0x1B
if ([Win]::GetForegroundWindow() -ne $w) { Press-Mouse ($s.Left + 300) ($s.Top + 300) }
Press-Mouse ([int]($s.Left + 450)) ($s.Top + 23) 2
if ([Win]::IsZoomed($w)) { Press-Mouse 450 23 2 }
$b = [Win]::Frame($w)
Drag-Mouse ([int]($b.Left + 450)) ($b.Top + 23) 0 (-$b.Top - 23)
Check 'dragged to the top edge it maximizes' ([Win]::IsZoomed($w)) (Text-Of ([Win]::Frame($w)))

# ---- A second start
[void][Win]::ShowWindow($w, 6)
Start-Sleep -Milliseconds 800
Check 'minimized' ([Win]::IsIconic($w))
$second = Start-Process $Exe -PassThru
Check 'a second start ends by itself' ($second.WaitForExit(10000))
Check 'with exit code 0' ($second.ExitCode -eq 0) "$($second.ExitCode)"
Check 'and brings the first one back' (Wait-Until { -not [Win]::IsIconic($w) } 5)
Check 'in front' (Wait-Until { [Win]::GetForegroundWindow() -eq $w } 5)
Check 'there is one STFD' ((Get-Stfd).Count -eq 1) "$((Get-Stfd).Count)"
$other = Start-Process $Exe -ArgumentList '--run', 'no-such-app' -PassThru
Check 'a second start hands over what it was asked' ($other.WaitForExit(10000) -and $other.ExitCode -eq 0)
Start-Sleep -Milliseconds 1500
(Save-Screen '5-handed-over').Dispose()

# ---- Killed, then started again
Stop-Stfd
Start-Process $Exe
Check 'it opens after it was killed' (Wait-Page)

# ---- The corner of the screen closes
$w = Get-Window
Check 'maximized again' ([Win]::IsZoomed($w))
Press-Mouse ($work.Right - 1) 0
Check 'a click in the very corner closes it' (Wait-Until { -not (Get-Stfd) } 10)

# ---- Not filling the screen: the last size and place
Set-Content "$config\settings.json" '{ "startMaximized": false }' -Encoding utf8NoBOM
Start-Process $Exe
[void](Wait-Page)
$w = Get-Window
$r = [Win]::Frame($w)
Check 'with the setting off it does not fill the screen' (-not [Win]::IsZoomed($w)) (Text-Of $r)
Drag-Mouse ([int]($r.Left + ($r.Right - $r.Left) * 0.6)) ($r.Top + 23) -25 15
$r = [Win]::Frame($w)
Press-Mouse ($r.Right - 21) ($r.Top + 23)
[void](Wait-Until { -not (Get-Stfd) } 10)
Start-Process $Exe
[void](Wait-Page)
$again = [Win]::Frame((Get-Window))
Check 'and opens where it was closed' ((Text-Of $r) -eq (Text-Of $again)) "$(Text-Of $r), then $(Text-Of $again)"
Stop-Stfd

# ---- A place on a screen that is gone
Set-Content "$data\window.json" '{ "x": -5000, "y": 200, "width": 1000, "height": 700 }' -Encoding utf8NoBOM
Start-Process $Exe
[void](Wait-Page)
$r = [Win]::Frame((Get-Window))
Check 'a place on a screen that is gone becomes one on this screen' ($r.Left -ge -8 -and $r.Right -le $all.Width + 8) (Text-Of $r)
Stop-Stfd

# ---- The title bar of Windows
Set-Content "$config\settings.json" '{ "startMaximized": false, "ownTitleBar": false }' -Encoding utf8NoBOM
Start-Process $Exe
[void](Wait-Until { (Get-Window) -ne [IntPtr]::Zero })
Start-Sleep 5
(Save-Screen '6-windows-title-bar').Dispose()
Stop-Stfd
Remove-Item "$config\settings.json", "$data\window.json" -ErrorAction SilentlyContinue

if ($script:Failed) { throw "$script:Failed check(s) failed" }
