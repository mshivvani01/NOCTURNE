# NOCTURNE 1.7 - Windows 10/11 x64 verification. Run in PowerShell from the project root AFTER `npm ci; npm run dist`
# (or point -Setup at a prebuilt installer). Semi-automated: process/registry/file checks are automatic,
# visual items ask you to confirm. Writes a report to release\windows-verification-<version>.txt.
# A result is only meaningful if it was produced by running this on Windows.
param([string]$Setup = '')
$ErrorActionPreference = 'Stop'
$ver = (Get-Content package.json | ConvertFrom-Json).version
if (-not $Setup) { $Setup = "release\NOCTURNE-Setup-$ver.exe" }
$log = New-Object System.Collections.Generic.List[string]
function Ask($q) { (Read-Host "$q [y/n]") -eq 'y' }
function Result($name, $ok) { $l = ("{0,-6} {1}" -f ($(if ($ok) {'PASS'} else {'FAIL'}), $name)); Write-Host $l; $log.Add($l) }
function Note($t) { Write-Host $t; $log.Add("NOTE   $t") }
function Running { [bool](Get-Process NOCTURNE -ErrorAction SilentlyContinue) }
$log.Add("NOCTURNE $ver  $(Get-Date -Format s)  $([System.Environment]::OSVersion.VersionString)  $env:PROCESSOR_ARCHITECTURE")
$installDirDefault = "$env:LOCALAPPDATA\Programs\NOCTURNE"

Result "installer exists (>50MB)" ((Test-Path $Setup) -and ((Get-Item $Setup).Length -gt 50MB))
Result "no NOCTURNE already installed (fresh install)" (-not (Test-Path "$installDirDefault\NOCTURNE.exe"))
Note "Run the installer. Check: NOCTURNE branding + icon, the 'choose install location' page, then finish (it launches the app)."
Read-Host "Press Enter when the app is open"
Result "installer branding/icon correct, directory page was offered" (Ask "Were NOCTURNE name/icon shown and was an install-directory page offered?")
Result "installed NOCTURNE.exe present" (Test-Path "$installDirDefault\NOCTURNE.exe")
Result "Desktop shortcut exists" (Test-Path "$([Environment]::GetFolderPath('Desktop'))\NOCTURNE.lnk")
Result "Start Menu shortcut exists" ((Test-Path "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\NOCTURNE.lnk") -or (Test-Path "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\NOCTURNE\NOCTURNE.lnk"))
Result "app process is running" (Running)
Result "launches maximized, frameless, black (taskbar still visible)" (Ask "Is the app maximized (taskbar visible), borderless and black, with a faint NOCTURNE label top-left and three small controls top-right?")
Result "idle state: 'Press play' prompt, DEMO badge, 'no music connected', nothing playing by itself" (Ask "Is it idle (prompt shown, timer 0:00) with no words appearing on their own?")
Result "Play starts the demo; constellation animations look right" (Ask "Press Play. Do stars fade in, lines draw and glow, labels readable?")
Result "word timing (words appear in order, ~0.6 s apart)" (Ask "Do words appear in order at a steady pace, no bursts/stalls?")
Result "progress bar + elapsed/total time advance smoothly" (Ask "Do the progress bar and elapsed time advance smoothly (total ~0:30)?")
Result "Pause freezes everything, constellation stays" (Ask "Press Pause. Do time/words freeze while the constellation stays on screen?")
Result "Resume and Space key work" (Ask "Press Resume, then Space (pause) and Space again (resume). Correct?")
Result "Restart returns to 0:00 and plays" (Ask "Press Restart. Does the demo start again from 0:00?")
Result "Minimize button -> taskbar; clicking the taskbar icon restores" (Ask "Click Minimize. Did it go to the taskbar, and does the taskbar icon bring it back?")
Result "Restore button returns to a normal window, icon becomes Maximize" (Ask "Click Restore. Normal window now, and the icon/tooltip says Maximize? Constellation re-laid out, labels not clipped?")
Result "Maximize button fills the work area, icon becomes Restore" (Ask "Click Maximize. Fills the screen (taskbar visible), icon/tooltip says Restore?")
Result "window drags by the top strip only" (Ask "Restore, then drag the window by the empty top strip. Moves? Dragging on the constellation or playback bar does NOT move it?")
Result "double-click the top strip toggles maximize" (Ask "Double-click the empty top strip. Maximize/restore toggles?")
Result "resizing the window edges re-flows the constellation without clipping" (Ask "Drag a window edge/corner. Constellation re-flows, no clipped labels or stretched lines?")
Result "playback completes: 'Completed' state, Replay offered, no auto-loop" (Ask "Let the demo finish (maximize again first). Shows Completed + Replay and stays?")

Note "Spotify check: start Spotify and play a track BEFORE this step (NOCTURNE must not stop it)."
$spot = Ask "Is Spotify playing right now?"
Result "Escape closes app" (Ask "Press Play again, then Escape. Did it fade out and close?")
Start-Sleep 3; Result "no NOCTURNE process after Escape" (-not (Running))
if ($spot) {
  Result "Spotify still running after NOCTURNE closed" ([bool](Get-Process Spotify -ErrorAction SilentlyContinue))
  Result "Spotify still playing (audible)" (Ask "Is Spotify still playing audio?")
} else { Note "Spotify check SKIPPED (not playing)" }

Note "Relaunch from the Start Menu or Desktop shortcut."; Read-Host "Press Enter when open"
Result "close (x) button closes app" (Ask "Click the x top-right. Did it close?")
Start-Sleep 3; Result "no NOCTURNE process after x" (-not (Running))
if ($spot) { Result "Spotify still playing after x close" (Ask "Is Spotify still playing audio?") }

$run = @('HKCU:\Software\Microsoft\Windows\CurrentVersion\Run','HKLM:\Software\Microsoft\Windows\CurrentVersion\Run') |
  ForEach-Object { (Get-ItemProperty $_ -ErrorAction SilentlyContinue).PSObject.Properties | Where-Object { $_.Name -match 'NOCTURNE' -or "$($_.Value)" -match 'NOCTURNE' } }
Result "no Run registry autostart entry" (-not $run)
$startup = Get-ChildItem "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup","$env:ProgramData\Microsoft\Windows\Start Menu\Programs\StartUp" -ErrorAction SilentlyContinue | Where-Object Name -match 'NOCTURNE'
Result "no Startup-folder shortcut" (-not $startup)
$task = (schtasks /query /fo csv 2>$null) -match 'NOCTURNE'
Result "no scheduled task" (-not $task)
Note "Optional: sign out/in or reboot, then confirm NOCTURNE did not start."
Result "no autostart after logon (optional)" (Ask "Did NOCTURNE stay closed after re-login (answer y if you did this)?")

Note "Uninstall via Settings > Apps > NOCTURNE (or the Uninstall entry)."; Read-Host "Press Enter when uninstall finished"
Result "install dir removed" (-not (Test-Path "$installDirDefault\NOCTURNE.exe"))
Result "Desktop shortcut removed" (-not (Test-Path "$([Environment]::GetFolderPath('Desktop'))\NOCTURNE.lnk"))
Result "Start Menu shortcut removed" (-not ((Test-Path "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\NOCTURNE.lnk") -or (Test-Path "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\NOCTURNE")))
Result "app-data folder removed" (-not (Test-Path "$env:APPDATA\NOCTURNE"))
Result "uninstall registry key removed" (-not (Get-ChildItem 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall' -ErrorAction SilentlyContinue | Where-Object { (Get-ItemProperty $_.PSPath).DisplayName -eq 'NOCTURNE' }))

Note "Reinstall and relaunch once more."; Read-Host "Press Enter when open"
Result "relaunch after reinstall works" ((Running) -and (Ask "Does it launch full-screen again?"))
$out = "release\windows-verification-$ver.txt"; $log | Set-Content $out; Write-Host "Report written to $out"
if ($log | Where-Object { $_ -like 'FAIL*' }) { exit 1 }

# --- 1.6 music awareness (manual, needs Spotify or any SMTC app running) --------------------------
# See docs\WINDOWS-VERIFICATION-1.6.md. Quick helper check, independent of NOCTURNE:
#   powershell -NoProfile -Command "[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime] | Out-Null; 'WinRT SMTC type available'"
