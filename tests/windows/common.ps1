# What the tests of the built program share: checks that are counted, the window of STFD, the mouse
# and the keyboard, and pictures of the screen.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing, System.Windows.Forms
Add-Type @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class Win {
  [StructLayout(LayoutKind.Sequential)] public struct Rect { public int Left, Top, Right, Bottom; }
  public delegate bool Each(IntPtr window, IntPtr arg);
  [DllImport("user32.dll")] static extern bool EnumWindows(Each each, IntPtr arg);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr w, StringBuilder text, int max);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr w, out uint pid);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr w);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr w);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr w);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr w, int how);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint what, int x, int y, uint data, UIntPtr extra);
  [DllImport("user32.dll")] public static extern void keybd_event(byte key, byte scan, uint what, UIntPtr extra);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr w, int what, out Rect rect, int size);
  // Without the invisible border that Windows counts to a window.
  public static Rect Frame(IntPtr w) { Rect r; DwmGetWindowAttribute(w, 9, out r, 16); return r; }
  public static IntPtr Find(string title, int[] pids) {
    IntPtr found = IntPtr.Zero;
    EnumWindows((w, a) => {
      uint pid; GetWindowThreadProcessId(w, out pid);
      var text = new StringBuilder(200); GetWindowText(w, text, 200);
      if (IsWindowVisible(w) && text.ToString() == title && Array.IndexOf(pids, (int)pid) >= 0) { found = w; return false; }
      return true;
    }, IntPtr.Zero);
    return found;
  }
}
'@
[void][Win]::SetProcessDPIAware()

$script:Failed = 0
$Pictures = Join-Path $PSScriptRoot '..\..\target\window-pictures'
New-Item -ItemType Directory -Force $Pictures | Out-Null

function Check([string]$what, [bool]$ok, [string]$seen = '') {
  if ($ok) { Write-Host "ok      $what" } else { $script:Failed++; Write-Host "::error::$what ($seen)" }
}
function Wait-Until([scriptblock]$that, [int]$seconds = 15) {
  $end = (Get-Date).AddSeconds($seconds)
  do { if (& $that) { return $true }; Start-Sleep -Milliseconds 100 } while ((Get-Date) -lt $end)
  return $false
}
function Get-Stfd { @(Get-Process stfd -ErrorAction SilentlyContinue) }
function Get-Window { $p = Get-Stfd; if ($p) { [Win]::Find('STFD', [int[]]$p.Id) } else { [IntPtr]::Zero } }
function Save-Screen([string]$name) {
  $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $shot = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  $g = [System.Drawing.Graphics]::FromImage($shot)
  $g.CopyFromScreen(0, 0, 0, 0, $shot.Size)
  $g.Dispose()
  $shot.Save((Join-Path $Pictures "$name.png"))
  return $shot
}
# The page has drawn itself once the green of the logo (of Bugra or Bugra light) is in the title bar.
function Wait-Page([int]$seconds = 40) {
  Wait-Until -seconds $seconds {
    $w = Get-Window
    if ($w -eq [IntPtr]::Zero) { return $false }
    $r = [Win]::Frame($w)
    $strip = New-Object System.Drawing.Bitmap 60, 46
    $g = [System.Drawing.Graphics]::FromImage($strip)
    $g.CopyFromScreen($r.Left, $r.Top, 0, 0, $strip.Size)
    $g.Dispose()
    foreach ($x in 10..45) { foreach ($y in 10..36) { $c = $strip.GetPixel($x, $y); if ($c.G -gt $c.R + 60 -and $c.G -gt $c.B + 35) { return $true } } }
    return $false
  }
}
function Press-Mouse([int]$x, [int]$y, [int]$times = 1) {
  [void][Win]::SetCursorPos($x, $y); Start-Sleep -Milliseconds 150
  foreach ($i in 1..$times) { [Win]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 40; [Win]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 60 }
  Start-Sleep -Milliseconds 700
}
function Drag-Mouse([int]$x, [int]$y, [int]$dx, [int]$dy) {
  [void][Win]::SetCursorPos($x, $y); Start-Sleep -Milliseconds 200
  [Win]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 400
  foreach ($i in 1..10) { [void][Win]::SetCursorPos($x + $dx * $i / 10, $y + $dy * $i / 10); Start-Sleep -Milliseconds 40 }
  Start-Sleep -Milliseconds 200
  [Win]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 600
}
function Press-Keys([byte[]]$keys) {
  foreach ($k in $keys) { [Win]::keybd_event($k, 0, 0, [UIntPtr]::Zero) }
  [array]::Reverse($keys)
  foreach ($k in $keys) { [Win]::keybd_event($k, 0, 2, [UIntPtr]::Zero) }
  Start-Sleep -Milliseconds 1000
}
function Text-Of($r) { "$($r.Left),$($r.Top) $($r.Right - $r.Left)x$($r.Bottom - $r.Top)" }
function Stop-Stfd { Get-Stfd | Stop-Process -Force; [void](Wait-Until { -not (Get-Stfd) }) }
