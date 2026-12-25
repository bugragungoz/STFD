# Updating from the last published version with this build's installers, the way STFD does it: a copy
# of STFD waits, runs the installer and starts the new version. The files come from the build, not
# from GitHub: a newer release than this build cannot exist yet.
#   pwsh tests/windows/update.ps1 -Exe target\release\stfd.exe -Setup <setup.exe> -Msi <.msi>
# It installs and removes STFD: for a CI runner, not for a computer STFD is used on.
param([Parameter(Mandatory)][string]$Exe, [Parameter(Mandatory)][string]$Setup, [Parameter(Mandatory)][string]$Msi)
. "$PSScriptRoot\common.ps1"
$Exe = (Resolve-Path $Exe).Path; $Setup = (Resolve-Path $Setup).Path; $Msi = (Resolve-Path $Msi).Path
$new = (Get-Item $Exe).VersionInfo.ProductVersion
$old = '1.0.1'
$work = Join-Path $env:RUNNER_TEMP 'stfd update'
New-Item -ItemType Directory -Force $work | Out-Null
$from = "https://github.com/bugragungoz/STFD/releases/download/v$old"
foreach ($f in "STFD_${old}_x64-setup.exe", "STFD_${old}_x64_en-US.msi") { curl.exe -fsSL -o "$work\$f" "$from/$f"; if ($LASTEXITCODE) { throw "no $f" } }

$config = Join-Path $env:APPDATA 'com.bugragungoz.stfd'
New-Item -ItemType Directory -Force $config | Out-Null
$kept = '{ "waitSeconds": 60, "theme": "light" }'

function Version-Of($path) { (Get-Item $path -ErrorAction SilentlyContinue).VersionInfo.ProductVersion }
function Update([string]$kind, [string]$file, [string]$installed) {
  Stop-Stfd
  Set-Content "$config\settings.json" $kept -Encoding utf8NoBOM
  # The helper is a copy elsewhere, because the installer replaces the program itself.
  Copy-Item $Exe "$work\STFD-update.exe" -Force
  # The process it waits for has ended already.
  $done = Start-Process cmd -ArgumentList '/c', 'exit' -PassThru -Wait
  $p = Start-Process "$work\STFD-update.exe" -ArgumentList '--apply-update', $kind, "`"$file`"", "`"$installed`"", $done.Id -PassThru
  Check "${kind}: the helper ends" ($p.WaitForExit(90000))
  if (-not $p.HasExited) { [void](Save-Screen "helper-$kind"); $p.Kill(); return -1 }
  return $p.ExitCode
}

# ---- The setup exe, for one account
Start-Process "$work\STFD_${old}_x64-setup.exe" -ArgumentList '/S' -Wait
$installed = Join-Path $env:LOCALAPPDATA 'STFD\stfd.exe'
Check "setup: version $old is installed" ((Version-Of $installed) -eq $old) (Version-Of $installed)

# An installer that fails (a program that does not know the arguments): the old version stays and is
# started again.
Copy-Item "$env:SystemRoot\System32\where.exe" "$work\fails.exe"
$code = Update 'setup' "$work\fails.exe" $installed
Check 'setup: a failed installation is noticed' ($code -ne 0) "exit code $code"
Check 'setup: the old version is still there' ((Version-Of $installed) -eq $old) (Version-Of $installed)
Check 'setup: and runs again' (Wait-Until { (Get-Stfd).Path -contains $installed })

$code = Update 'setup' $Setup $installed
Check 'setup: the update succeeds' ($code -eq 0) "exit code $code"
Check "setup: version $new is installed" ((Version-Of $installed) -eq $new) (Version-Of $installed)
Check 'setup: and runs' (Wait-Until { (Get-Stfd).Path -contains $installed })
Check 'setup: its page shows' (Wait-Page)
(Save-Screen '7-updated-by-setup').Dispose()
Check 'setup: the settings are kept' ((Get-Content "$config\settings.json" -Raw) -match '"waitSeconds":\s*60')
Check 'setup: the license is beside it' (Test-Path (Join-Path (Split-Path $installed) 'LICENSE.txt'))
Stop-Stfd

# The new version, told that an update did not happen, opens with the reason.
Start-Process $installed -ArgumentList '--after-update', '--update-failed', 'update_cancelled', '""'
[void](Wait-Page); Start-Sleep 2
(Save-Screen '8-update-cancelled').Dispose()
Stop-Stfd
Start-Process (Join-Path (Split-Path $installed) 'uninstall.exe') -ArgumentList '/S' -Wait
Check 'setup: it can be uninstalled' (Wait-Until { -not (Test-Path $installed) } 30)
Start-Sleep 3
# Both installers go where the last one went, which this remembers: the MSI is to go to its own place.
Remove-Item 'HKCU:\Software\bugragungoz\STFD' -Recurse -ErrorAction SilentlyContinue

# ---- The MSI, for every account
Start-Process msiexec -ArgumentList '/i', "`"$work\STFD_${old}_x64_en-US.msi`"", '/qn', '/l*', "`"$work\msi.log`"" -Wait
$installed = Join-Path $env:ProgramFiles 'STFD\stfd.exe'
Check "msi: version $old is installed" ((Version-Of $installed) -eq $old) "$(Version-Of $installed) $(Select-String -Path "$work\msi.log" -Pattern 'INSTALLDIR =|status:' | ForEach-Object Line)"
$code = Update 'msi' $Msi $installed
Check 'msi: the update succeeds' ($code -eq 0) "exit code $code"
Check "msi: version $new is installed" ((Version-Of $installed) -eq $new) (Version-Of $installed)
Check 'msi: and runs' (Wait-Until { (Get-Stfd).Path -contains $installed })
Check 'msi: the license is beside it, without the uninstaller of the setup' ((Test-Path "$env:ProgramFiles\STFD\LICENSE.txt") -and -not (Test-Path "$env:ProgramFiles\STFD\uninstall.exe"))
Stop-Stfd
Start-Process msiexec -ArgumentList '/x', "`"$Msi`"", '/qn' -Wait
Remove-Item "$config\settings.json" -ErrorAction SilentlyContinue

if ($script:Failed) { throw "$script:Failed check(s) failed" }
