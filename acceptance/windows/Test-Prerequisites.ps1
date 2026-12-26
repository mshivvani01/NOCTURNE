<#
.SYNOPSIS  Read-only preflight for the NOCTURNE Windows acceptance harness. Changes nothing.
#>
$ErrorActionPreference = 'Continue'
if ($env:OS -ne 'Windows_NT') { Write-Host 'FAIL: not Windows. The acceptance harness only produces valid evidence on Windows 10/11.' -ForegroundColor Red; exit 1 }
. (Join-Path $PSScriptRoot 'lib\Common.ps1')
$ok = $true
function Check($name, $pass, $detail) { $c = 'Green'; if (-not $pass) { $c = 'Red'; $script:ok = $false }; Write-Host ('{0,-6} {1}  {2}' -f $(if ($pass) { 'OK' } else { 'FAIL' }), $name, $detail) -ForegroundColor $c }
$os = Get-CimInstance Win32_OperatingSystem
Check 'Windows 10 1809+ / 11' ([int]$os.BuildNumber -ge 17763) "$($os.Caption) build $($os.BuildNumber)"
Check 'Windows PowerShell 5.1 present' (Test-Path "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe") ''
$null = & powershell.exe -NoProfile -Command "[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime] | Out-Null; 'ok'" 2>$null
Check 'WinRT SMTC type loadable' ($LASTEXITCODE -eq 0) ''
Check 'node on PATH' ([bool](Get-Command node -ErrorAction SilentlyContinue)) "$(& node --version 2>$null)"
Check 'npm on PATH' ([bool](Get-Command npm -ErrorAction SilentlyContinue)) ''
Check 'Spotify Desktop installed or running' ((@(Get-SpotifyProcesses).Count -gt 0) -or (Test-Path "$env:APPDATA\Spotify\Spotify.exe") -or [bool](Get-AppxPackage -Name 'SpotifyAB.SpotifyMusic' -ErrorAction SilentlyContinue)) '(read-only check)'
Check 'dist-electron built (npm run build)' (Test-Path (Join-Path $PSScriptRoot '..\..\dist-electron\media\windowsMediaProvider.js')) ''
Check 'no stray NOCTURNE helper processes' (@(Get-HelperProcesses).Count -eq 0) "helpers=$(@(Get-HelperProcesses).Count)"
if ($ok) { Write-Host 'Preflight OK.' -ForegroundColor Green; exit 0 } else { Write-Host 'Preflight found problems (see FAIL lines).' -ForegroundColor Red; exit 1 }
