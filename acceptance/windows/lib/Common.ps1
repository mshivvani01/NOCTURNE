# NOCTURNE 3.1.0 - Windows acceptance harness: shared library. Dot-source it; it defines functions only.
#
# SAFETY CONTRACT (also enforced by tests):
#   * Everything here is READ-ONLY with respect to Spotify: it lists processes and reads the Windows media session.
#   * The only processes this harness may ever terminate are NOCTURNE's own main process and NOCTURNE's own helper
#     powershell.exe (recognised by the NOCTURNE-SMTC-HELPER marker AND a NOCTURNE parent). Stop-OwnProcess refuses
#     everything else, and refuses anything named Spotify unconditionally.
#   * Nothing here edits Spotify files, settings, credentials or the registry, and nothing is installed.
#   * Output goes only to the evidence folder you choose.
Set-StrictMode -Version 1.0

$script:Marker = 'NOCTURNE-SMTC-HELPER'
$script:Ev = $null

function Get-EpochMs { [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() }
function Get-Utf8NoBom { New-Object System.Text.UTF8Encoding($false) }

function Initialize-Evidence {
  param([Parameter(Mandatory)][string]$Root)
  $stamp = (Get-Date).ToString('yyyyMMdd-HHmmss')
  $dir = Join-Path $Root $stamp
  New-Item -ItemType Directory -Path $dir -Force | Out-Null
  New-Item -ItemType Directory -Path (Join-Path $dir 'logs') -Force | Out-Null
  $script:Ev = $dir
  return $dir
}

function Write-EvLog {
  param([Parameter(Mandatory)][string]$Message, [string]$Level = 'INFO')
  $line = ('{0} [{1}] {2}' -f (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss.fff'), $Level, $Message)
  Write-Host $line
  if ($script:Ev) { [System.IO.File]::AppendAllText((Join-Path $script:Ev 'harness.log'), $line + "`r`n", (Get-Utf8NoBom)) }
}

function Add-Jsonl {
  param([Parameter(Mandatory)][string]$Path, [Parameter(Mandatory)]$Object)
  $text = ($Object | ConvertTo-Json -Compress -Depth 8) + "`n"
  [System.IO.File]::AppendAllText($Path, $text, (Get-Utf8NoBom))
}

function Read-Jsonl {
  param([Parameter(Mandatory)][string]$Path)
  if (-not (Test-Path $Path)) { return @() }
  $out = New-Object System.Collections.Generic.List[object]
  foreach ($l in [System.IO.File]::ReadAllLines($Path)) {
    $t = $l.Trim([char]0xFEFF).Trim()
    if (-not $t) { continue }
    try { $out.Add(($t | ConvertFrom-Json)) } catch { }
  }
  return ,$out.ToArray()
}

# ---- process inspection (read-only) ------------------------------------------------------------------------------
function ConvertTo-Iso($d) { if ($null -eq $d) { return $null } ; ([DateTime]$d).ToUniversalTime().ToString('o') }

function Get-ProcRecords {
  param([Parameter(Mandatory)][string]$Name)
  $rows = Get-CimInstance Win32_Process -Filter ("Name='{0}'" -f $Name) -ErrorAction SilentlyContinue
  $list = @()
  foreach ($r in @($rows)) {
    if ($null -eq $r) { continue }
    $list += [pscustomobject]@{
      Pid = [int]$r.ProcessId; ParentPid = [int]$r.ParentProcessId; Name = $r.Name
      Started = (ConvertTo-Iso $r.CreationDate); CommandLine = [string]$r.CommandLine
    }
  }
  return ,$list
}

function Test-IsHelperCommandLine {
  param([string]$CommandLine)
  if (-not $CommandLine) { return $false }
  $m = [regex]::Match($CommandLine, '-EncodedCommand\s+([A-Za-z0-9+/=]+)')
  if (-not $m.Success) { return $false }
  try { $text = [Text.Encoding]::Unicode.GetString([Convert]::FromBase64String($m.Groups[1].Value)) } catch { return $false }
  return ($text.IndexOf($script:Marker, [StringComparison]::Ordinal) -ge 0)
}

function Get-SpotifyProcesses {
  # Read-only. Spotify runs many processes; the main one has no --type= argument.
  $all = Get-ProcRecords -Name 'Spotify.exe'
  $out = @()
  foreach ($p in $all) {
    $isMain = ($p.CommandLine -notmatch '--type=')
    $out += [pscustomobject]@{ Pid = $p.Pid; ParentPid = $p.ParentPid; Started = $p.Started; Main = $isMain }
  }
  return ,$out
}

function Get-NocturneProcesses {
  param([Parameter(Mandatory)][string]$ProcessName)
  $all = Get-ProcRecords -Name $ProcessName
  $out = @()
  foreach ($p in $all) {
    $out += [pscustomobject]@{ Pid = $p.Pid; ParentPid = $p.ParentPid; Started = $p.Started; Main = ($p.CommandLine -notmatch '--type=') }
  }
  return ,$out
}

function Get-HelperProcesses {
  # All powershell.exe that carry NOCTURNE's helper marker, with whether their parent is still alive.
  $ps = Get-ProcRecords -Name 'powershell.exe'
  $out = @()
  foreach ($p in $ps) {
    if (-not (Test-IsHelperCommandLine $p.CommandLine)) { continue }
    $parentAlive = [bool](Get-Process -Id $p.ParentPid -ErrorAction SilentlyContinue)
    $out += [pscustomobject]@{ Pid = $p.Pid; ParentPid = $p.ParentPid; Started = $p.Started; ParentAlive = $parentAlive }
  }
  return ,$out
}

function Get-Snapshot {
  param([Parameter(Mandatory)][string]$ProcessName, [string]$Label = '')
  $nocturne = Get-NocturneProcesses -ProcessName $ProcessName
  $helpers = Get-HelperProcesses
  $mainPids = @($nocturne | Where-Object { $_.Main } | ForEach-Object { $_.Pid })
  $orphans = @($helpers | Where-Object { -not $_.ParentAlive -or ($mainPids -notcontains $_.ParentPid) })
  [pscustomobject]@{
    t = (Get-EpochMs); iso = (Get-Date).ToUniversalTime().ToString('o'); label = $Label
    spotify = (Get-SpotifyProcesses); nocturne = $nocturne; helpers = $helpers
    helperCount = @($helpers).Count; orphanHelperCount = @($orphans).Count
  }
}

function Save-Snapshot {
  param([Parameter(Mandatory)]$Snapshot)
  Add-Jsonl -Path (Join-Path $script:Ev 'process-snapshots.jsonl') -Object $Snapshot
}

function Compare-SpotifyIdentity {
  # PIDs/start times before vs after. A changed PID is reported, not auto-condemned: see PROCESS-INDEPENDENCE report.
  param($Before, $After)
  $b = @($Before | ForEach-Object { '{0}|{1}' -f $_.Pid, $_.Started })
  $a = @($After | ForEach-Object { '{0}|{1}' -f $_.Pid, $_.Started })
  $missing = @($b | Where-Object { $a -notcontains $_ })
  $added = @($a | Where-Object { $b -notcontains $_ })
  [pscustomobject]@{ Same = ($missing.Count -eq 0 -and $added.Count -eq 0); Missing = $missing; Added = $added; BeforeCount = $b.Count; AfterCount = $a.Count }
}

# ---- the ONLY place a process may be terminated --------------------------------------------------------------------
function Stop-OwnProcess {
  param([Parameter(Mandatory)][int]$ProcessId, [Parameter(Mandatory)][ValidateSet('nocturne-main','nocturne-helper')][string]$Kind, [Parameter(Mandatory)][string]$ProcessName, [string]$Reason = '')
  $p = Get-Process -Id $ProcessId -ErrorAction SilentlyContinue
  if (-not $p) { Write-EvLog "Stop-OwnProcess: pid $ProcessId already gone" 'WARN'; return $false }
  if ($p.ProcessName -match 'spotify') { throw "REFUSED: pid $ProcessId is Spotify. This harness never terminates Spotify." }
  # cheap identity checks first, WMI only afterwards
  if ($Kind -eq 'nocturne-main') {
    if ($p.ProcessName -ne $ProcessName) { throw "REFUSED: pid $ProcessId is '$($p.ProcessName)', not '$ProcessName'." }
    $rec = Get-CimInstance Win32_Process -Filter ("ProcessId={0}" -f $ProcessId) -ErrorAction SilentlyContinue
    if ($rec -and ([string]$rec.CommandLine) -match '--type=') { throw "REFUSED: pid $ProcessId is not NOCTURNE's main process." }
  } else {
    if ($p.ProcessName -ne 'powershell') { throw "REFUSED: pid $ProcessId is not powershell." }
    $rec = Get-CimInstance Win32_Process -Filter ("ProcessId={0}" -f $ProcessId) -ErrorAction SilentlyContinue
    if (-not $rec -or -not (Test-IsHelperCommandLine ([string]$rec.CommandLine))) { throw "REFUSED: pid $ProcessId is not a NOCTURNE helper (marker missing)." }
    $mains = @(Get-NocturneProcesses -ProcessName $ProcessName | Where-Object { $_.Main } | ForEach-Object { $_.Pid })
    if ($mains -notcontains [int]$rec.ParentProcessId) { throw "REFUSED: helper pid $ProcessId has no live NOCTURNE parent." }
  }
  Write-EvLog "Terminating own process pid=$ProcessId kind=$Kind reason=$Reason"
  Stop-Process -Id $ProcessId -Force -ErrorAction SilentlyContinue
  return $true
}

# ---- NOCTURNE launch / close ---------------------------------------------------------------------------------------
function Start-Nocturne {
  param([Parameter(Mandatory)][string]$AppPath, [Parameter(Mandatory)][string]$ProcessName, [Parameter(Mandatory)][string]$LogPath, [string[]]$AppArgs = @())
  $before = @(Get-NocturneProcesses -ProcessName $ProcessName | ForEach-Object { $_.Pid })
  $old = $env:NOCTURNE_ACCEPTANCE_LOG
  $env:NOCTURNE_ACCEPTANCE_LOG = $LogPath
  try {
    if ($AppArgs.Count -gt 0) { Start-Process -FilePath $AppPath -ArgumentList $AppArgs | Out-Null } else { Start-Process -FilePath $AppPath | Out-Null }
  } finally {
    if ($null -eq $old) { Remove-Item Env:\NOCTURNE_ACCEPTANCE_LOG -ErrorAction SilentlyContinue } else { $env:NOCTURNE_ACCEPTANCE_LOG = $old }
  }
  $deadline = (Get-Date).AddSeconds(30)
  while ((Get-Date) -lt $deadline) {
    $now = Get-NocturneProcesses -ProcessName $ProcessName | Where-Object { $_.Main -and ($before -notcontains $_.Pid) }
    if (@($now).Count -gt 0) { return [int](@($now)[0].Pid) }
    Start-Sleep -Milliseconds 250
  }
  throw "NOCTURNE main process did not appear within 30 s."
}

function Close-NocturneNormally {
  param([Parameter(Mandatory)][int]$MainPid, [switch]$Manual, [int]$TimeoutSec = 15)
  if ($Manual) { Read-Host "Close NOCTURNE yourself now (Escape or the x button), then press Enter" | Out-Null }
  else {
    $p = Get-Process -Id $MainPid -ErrorAction SilentlyContinue
    if ($p) { [void]$p.CloseMainWindow() }
  }
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) { if (-not (Get-Process -Id $MainPid -ErrorAction SilentlyContinue)) { return $true }; Start-Sleep -Milliseconds 250 }
  return $false
}

function Wait-HelperGone {
  param([int]$TimeoutSec = 20)
  $t0 = Get-EpochMs
  while (((Get-EpochMs) - $t0) -lt ($TimeoutSec * 1000)) {
    if (@(Get-HelperProcesses).Count -eq 0) { return ((Get-EpochMs) - $t0) }
    Start-Sleep -Milliseconds 250
  }
  return -1
}

# ---- evidence readers -----------------------------------------------------------------------------------------------
function Get-LastNocturneState {
  param([Parameter(Mandatory)][string]$LogPath, [long]$SinceMs = 0)
  $recs = Read-Jsonl -Path $LogPath
  $states = @($recs | Where-Object { $_.kind -eq 'state' -and $_.t -ge $SinceMs })
  if ($states.Count -eq 0) { return $null }
  return $states[$states.Count - 1]
}

function Get-LastWatcherSample {
  param([Parameter(Mandatory)][string]$WatchPath)
  $recs = Read-Jsonl -Path $WatchPath
  $s = @($recs | Where-Object { $_.kind -eq 'sample' })
  if ($s.Count -eq 0) { return $null }
  return $s[$s.Count - 1]
}

function Select-SpotifySession {
  # Same pattern as electron/media/mediaProtocol.ts SPOTIFY_APP_PATTERN (a unit test keeps them identical).
  param($Sample)
  if ($null -eq $Sample -or $null -eq $Sample.sessions) { return $null }
  $re = '(^|[\\!._-])spotify(\.exe)?([!._-]|$)|spotifyab'
  $c = @($Sample.sessions | Where-Object { $_.app -match $re -and $_.status -ne 'closed' })
  if ($c.Count -eq 0) { return $null }
  $pl = @($c | Where-Object { $_.status -eq 'playing' })
  if ($pl.Count -gt 0) { return $pl[0] }
  return $c[0]
}

function Get-SpotifyVersion {
  # Read-only. Desktop installer: the running exe's ProductVersion. Microsoft Store build: the Appx package version.
  try {
    $exe = (Get-Process -Name Spotify -ErrorAction SilentlyContinue | Where-Object { $_.Path } | Select-Object -First 1).Path
    if ($exe) { $v = (Get-Item $exe -ErrorAction Stop).VersionInfo.ProductVersion; if ($v) { return [string]$v } }
  } catch { }
  try { $pkg = Get-AppxPackage -Name 'SpotifyAB.SpotifyMusic' -ErrorAction Stop | Select-Object -First 1; if ($pkg) { return ('{0} (Microsoft Store)' -f $pkg.Version) } } catch { }
  return $null
}

function Get-EnvironmentInfo {
  $os = Get-CimInstance Win32_OperatingSystem
  $node = (& node --version 2>$null); $npm = (& npm --version 2>$null)
  $spot = Get-SpotifyProcesses
  $spotVer = Get-SpotifyVersion
  [ordered]@{
    windowsVersion = $os.Caption; windowsBuild = ('{0} (build {1})' -f $os.Version, $os.BuildNumber)
    architecture = $env:PROCESSOR_ARCHITECTURE; osArchitecture = $os.OSArchitecture
    powershellVersion = $PSVersionTable.PSVersion.ToString(); windowsPowerShell = (& powershell.exe -NoProfile -Command '$PSVersionTable.PSVersion.ToString()')
    node = $node; npm = $npm; electron = $null; spotifyVersion = $spotVer; spotifyRunningAtCapture = (@($spot).Count -gt 0)
    machine = $env:COMPUTERNAME; capturedAt = (Get-Date).ToUniversalTime().ToString('o'); platform = 'win32'
  }
}
