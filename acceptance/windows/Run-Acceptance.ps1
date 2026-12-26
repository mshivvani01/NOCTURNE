<#
.SYNOPSIS
  NOCTURNE 3.1.0 - Windows + Spotify acceptance harness (interactive, evidence-producing).

.DESCRIPTION
  Run this on a REAL Windows 10/11 machine with Spotify Desktop installed and signed in. It drives the scenarios in
  scenarios.json, captures timestamped evidence under acceptance-evidence\<timestamp>\, and writes results.json.
  Afterwards run:  npm run acceptance:finalize -- <evidence dir>   then   npm run acceptance:report -- <evidence dir>

  WHAT IT DOES TO SPOTIFY: nothing. It only LISTS Spotify processes (read-only) and reads the Windows media session
  through an independent read-only observer. It never sends play/pause/skip, never closes, restarts or modifies Spotify.
  You operate Spotify yourself when asked.
  WHAT IT MAY TERMINATE: only NOCTURNE's own main process and NOCTURNE's own helper powershell.exe, via Stop-OwnProcess,
  which refuses anything else and refuses Spotify unconditionally.
  WHAT IT CHANGES ON THE MACHINE: nothing outside the evidence folder. It sets NOCTURNE_ACCEPTANCE_LOG for the NOCTURNE
  process it launches (process environment only, restored afterwards). No registry, no files of Spotify, no installs.
  A PASS requires BOTH the operator's verdict AND every automatic check. A failed automatic check is FAIL; there is no
  override. A scenario you skip, or cannot perform, is BLOCKED.

.PARAMETER AppPath   Path to NOCTURNE.exe (e.g. release\win-unpacked\NOCTURNE.exe or the installed exe). Build first: npm run build; npm run pack.
.PARAMETER Only      Run only these scenario ids or groups (smtc, helper, process), e.g. -Only S01,S02 or -Only process
.PARAMETER ManualClose  Ask YOU to close NOCTURNE (Escape) instead of the harness sending a window-close request.
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File acceptance\windows\Run-Acceptance.ps1 -AppPath .\release\win-unpacked\NOCTURNE.exe
  (-ExecutionPolicy Bypass applies to this one process only and changes no system setting.)
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)][string]$AppPath,
  [string]$ProcessName = '',
  [string[]]$AppArgs = @(),
  [string]$EvidenceRoot = '',
  [string[]]$Only = @(),
  [switch]$ManualClose,
  [switch]$SkipProviderFaults,
  [int]$ReopenCycles = 5,
  [int]$SettleSeconds = 5
)
$ErrorActionPreference = 'Stop'
if ($env:OS -ne 'Windows_NT') { throw 'This harness only runs on Windows. Refusing: nothing here may be reported as Windows evidence from another OS.' }
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
. (Join-Path $PSScriptRoot 'lib\Common.ps1')
if (-not (Test-Path $AppPath)) { throw "AppPath not found: $AppPath" }
$AppPath = (Resolve-Path $AppPath).Path
if (-not $ProcessName) { $ProcessName = [IO.Path]::GetFileNameWithoutExtension($AppPath) }
if (-not $EvidenceRoot) { $EvidenceRoot = Join-Path $RepoRoot 'acceptance-evidence' }
$Doc = Get-Content (Join-Path $PSScriptRoot 'scenarios.json') -Raw | ConvertFrom-Json
$Budget = [int]$Doc.latencyBudgetMs
$OrphanBudget = [int]$Doc.orphanExitBudgetMs

$Ev = Initialize-Evidence -Root $EvidenceRoot
$NocLog = Join-Path $Ev 'logs\nocturne.jsonl'
$WatchLog = Join-Path $Ev 'logs\smtc-observer.jsonl'
Write-EvLog "Evidence folder: $Ev"
Write-EvLog "AppPath=$AppPath ProcessName=$ProcessName"

$EnvInfo = Get-EnvironmentInfo
$EnvInfo['harnessVersion'] = '3.1.1'; $EnvInfo['appPath'] = $AppPath
$EnvInfo['appVersion'] = $null
[System.IO.File]::WriteAllText((Join-Path $Ev 'env.json'), ($EnvInfo | ConvertTo-Json -Depth 4), (Get-Utf8NoBom))
$Runs = New-Object System.Collections.Generic.List[object]
# 3.1.1 run integrity: results.json says 'in-progress' from the first write, and only the finally block below can change it
# to 'complete' (all selected scenarios attempted, no exception) or 'interrupted' (anything else, incl. Ctrl+C).
$RunId = 'run-{0}-{1}' -f (Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssZ'), ([guid]::NewGuid().ToString('N').Substring(0, 8))
$script:RunStatus = 'in-progress'; $script:InterruptReason = $null
$RunStartedAt = (Get-Date).ToUniversalTime().ToString('o')
$script:MainPid = 0

function Save-Results {
  $o = [ordered]@{ harness = '3.1.1'; runId = $RunId; runStatus = $script:RunStatus; interruptReason = $script:InterruptReason; onlyFilter = @($Only)
    startedAt = $RunStartedAt; endedAt = $(if ($script:RunStatus -eq 'in-progress') { $null } else { (Get-Date).ToUniversalTime().ToString('o') })
    env = $EnvInfo; evidenceDir = $Ev; savedAt = (Get-Date).ToUniversalTime().ToString('o'); runs = @($Runs.ToArray()) }
  [System.IO.File]::WriteAllText((Join-Path $Ev 'results.json'), ($o | ConvertTo-Json -Depth 10), (Get-Utf8NoBom))
}
function Update-EnvFromLog {
  $start = @(Read-Jsonl -Path $NocLog | Where-Object { $_.kind -eq 'app' -and $_.event -eq 'start' }) | Select-Object -Last 1
  if ($start) { $EnvInfo['electron'] = [string]$start.electron; $EnvInfo['appVersion'] = [string]$start.appVersion; if ($start.node) { $EnvInfo['electronNode'] = [string]$start.node } }
  if (-not $EnvInfo['spotifyVersion']) { $EnvInfo['spotifyVersion'] = Get-SpotifyVersion }
}
function Wants($sc) {
  if ($Only.Count -eq 0) { return $true }
  return (($Only -contains $sc.id) -or ($Only -contains $sc.group))
}
function New-Check([string]$Name, [bool]$Ok, [string]$Detail) { [pscustomobject]@{ name = $Name; ok = $Ok; detail = $Detail } }

# ---- observer -----------------------------------------------------------------------------------------------------
$Observer = Start-Process -FilePath 'powershell.exe' -PassThru -WindowStyle Hidden -ArgumentList @('-NoLogo','-NoProfile','-ExecutionPolicy','Bypass','-File',('"{0}"' -f (Join-Path $PSScriptRoot 'Watch-Smtc.ps1')),'-OutFile',('"{0}"' -f $WatchLog),'-ParentPid',$PID)
Start-Sleep -Seconds 3
if ($Observer.HasExited) { throw 'The independent SMTC observer failed to start (needs Windows PowerShell 5.1 with WinRT). Nothing can be accepted without it.' }
Write-EvLog "Independent SMTC observer running (pid $($Observer.Id))"

# ---- helpers used by scenarios ------------------------------------------------------------------------------------
function Test-MainAlive { return [bool]($script:MainPid -gt 0 -and (Get-Process -Id $script:MainPid -ErrorAction SilentlyContinue)) }
function Ensure-Nocturne {
  if (Test-MainAlive) { return }
  $script:MainPid = Start-Nocturne -AppPath $AppPath -ProcessName $ProcessName -LogPath $NocLog -AppArgs $AppArgs
  Write-EvLog "NOCTURNE started pid=$($script:MainPid)"
  Start-Sleep -Seconds 3; Update-EnvFromLog
}
function Close-Nocturne {
  if (-not (Test-MainAlive)) { return $true }
  $ok = Close-NocturneNormally -MainPid $script:MainPid -Manual:$ManualClose
  if ($ok) { $script:MainPid = 0 }
  return $ok
}
function Get-WatcherSpotify { $s = Get-LastWatcherSample -WatchPath $WatchLog; return (Select-SpotifySession $s) }
function Get-WatcherRecords([long]$Since, [long]$Until = 9999999999999) { return @(Read-Jsonl -Path $WatchLog | Where-Object { $_.t -ge $Since -and $_.t -le $Until }) }
function Get-NocRecords([long]$Since) { return @(Read-Jsonl -Path $NocLog | Where-Object { $_.t -ge $Since }) }
function Get-SpotifyFacts([long]$From, [long]$To) {
  $samples = @(Get-WatcherRecords $From $To | Where-Object { $_.kind -eq 'sample' })
  $rows = @(); foreach ($s in $samples) { $x = Select-SpotifySession $s; if ($x) { $rows += [pscustomobject]@{ t = $s.t; status = $x.status; pos = $x.positionMs; title = $x.title } } }
  $seeks = @(Get-WatcherRecords $From $To | Where-Object { $_.kind -eq 'seek-jump' })
  $statuses = @($rows | ForEach-Object { $_.status } | Select-Object -Unique)
  $adv = $null
  if ($rows.Count -ge 2 -and $null -ne $rows[0].pos -and $null -ne $rows[$rows.Count - 1].pos) { $adv = [double]($rows[$rows.Count - 1].pos - $rows[0].pos) }
  $span = if ($rows.Count -ge 2) { [double]($rows[$rows.Count - 1].t - $rows[0].t) } else { 0 }
  [pscustomobject]@{ Samples = $rows.Count; Statuses = $statuses; PosAdvancedMs = $adv; SpanMs = $span; Seeks = $seeks.Count; FirstTitle = $(if ($rows.Count) { $rows[0].title } else { $null }) }
}
function Test-Agreement {
  # NOCTURNE's last published state vs the independent observer's last sample.
  $ns = Get-LastNocturneState -LogPath $NocLog
  $ws = Get-LastWatcherSample -WatchPath $WatchLog
  $sp = Select-SpotifySession $ws
  $checks = @()
  if ($null -eq $ns) { return @(New-Check 'NOCTURNE published a state' $false 'no state record in the acceptance log') }
  $nSess = ($ns.session -eq $true)
  $wSess = ($null -ne $sp)
  $checks += New-Check 'NOCTURNE and observer agree on whether a Spotify session exists' ($nSess -eq $wSess) ("NOCTURNE session=$nSess, observer session=$wSess")
  if ($nSess -and $wSess) {
    $checks += New-Check 'same title' (([string]$ns.title).Trim() -eq ([string]$sp.title).Trim()) ("NOCTURNE='$($ns.title)' observer='$($sp.title)'")
    $checks += New-Check 'same artist' (([string]$ns.artist).Trim() -eq ([string]$sp.artist).Trim()) ("NOCTURNE='$($ns.artist)' observer='$($sp.artist)'")
    $checks += New-Check 'same playback status' ($ns.status -eq $sp.status) ("NOCTURNE=$($ns.status) observer=$($sp.status)")
    if ($null -ne $ns.positionMs -and $null -ne $sp.positionMs) {
      $np = [double]$ns.positionMs; if ($ns.status -eq 'playing') { $np += [math]::Max(0, ($ws.t - $ns.t)) }
      $d = [math]::Abs($np - [double]$sp.positionMs)
      $checks += New-Check 'position within 3.5 s of observer' ($d -le 3500) ("NOCTURNE(extrapolated)=$([math]::Round($np)) observer=$($sp.positionMs) diff=$([math]::Round($d)) ms")
    }
  }
  return $checks
}
function Test-Hygiene {
  $snap = Get-Snapshot -ProcessName $ProcessName -Label 'hygiene'; Save-Snapshot $snap
  $c = @()
  $c += New-Check 'NOCTURNE main process alive' (Test-MainAlive) "pid $($script:MainPid)"
  $c += New-Check 'at most one helper' ($snap.helperCount -le 1) "helpers=$($snap.helperCount)"
  $c += New-Check 'no orphan helper' ($snap.orphanHelperCount -eq 0) "orphans=$($snap.orphanHelperCount)"
  return $c
}
function Complete-Run($sc, $checks, [string]$Operator, [string]$Note, $Obs, [long]$T0, [string[]]$Evidence) {
  if (-not $EnvInfo['spotifyVersion']) { $EnvInfo['spotifyVersion'] = Get-SpotifyVersion }
  $checks = @($checks)
  $failed = @($checks | Where-Object { -not $_.ok })
  $result = 'BLOCKED'
  if ($Operator -eq 'b') { $result = 'BLOCKED' }
  elseif ($Operator -eq 'f' -or $failed.Count -gt 0) { $result = 'FAIL' }
  elseif ($Operator -eq 'p' -or ($Operator -eq 'auto' -and $checks.Count -gt 0)) { $result = 'PASS' }
  $actual = (($checks | ForEach-Object { '[{0}] {1}: {2}' -f $(if ($_.ok) { 'ok' } else { 'FAILED' }), $_.name, $_.detail }) -join '; ')
  if ($Operator -eq 'b') { $actual = "BLOCKED: $Note" } elseif ($Note) { $actual += " | operator note: $Note" }
  $run = [ordered]@{ executionId = ('{0}:{1}' -f $RunId, $sc.id); id = $sc.id; title = $sc.title; group = $sc.group; method = $sc.method; result = $result; operator = $Operator; startedAtMs = $T0; endedAtMs = (Get-EpochMs); endedAt = (Get-Date).ToUniversalTime().ToString('o')
    startedAt = ([DateTimeOffset]::FromUnixTimeMilliseconds($T0)).UtcDateTime.ToString('o'); expected = $sc.expected; actual = $actual; checks = $checks; observation = $Obs
    evidence = @($Evidence + @('harness.log','results.json')); notes = $Note }
  $Runs.Add([pscustomobject]$run)
  Save-Results
  $color = 'Yellow'; if ($result -eq 'PASS') { $color = 'Green' } elseif ($result -eq 'FAIL') { $color = 'Red' }
  Write-Host ("==> {0} {1}" -f $sc.id, $result) -ForegroundColor $color
  if ($result -eq 'FAIL') { foreach ($f in $failed) { Write-EvLog ("FAILED CHECK {0}: {1} - {2}" -f $sc.id, $f.name, $f.detail) 'FAIL' } }
}
function Blocked($sc, [string]$Why, [long]$T0) { Complete-Run $sc @() 'b' $Why $null $T0 @() }
function Show-Scenario($sc) {
  Write-Host ''; Write-Host ('=' * 78)
  Write-Host ("{0}  {1}" -f $sc.id, $sc.title) -ForegroundColor Cyan
  Write-Host "Preconditions: $($sc.preconditions)"
  $i = 1; foreach ($s in $sc.steps) { Write-Host ("  {0}. {1}" -f $i, $s); $i++ }
  Write-Host "Expected: $($sc.expected)" -ForegroundColor DarkGray
}
function Ask-Verdict {
  while ($true) {
    $v = (Read-Host 'Did what you SAW in NOCTURNE and Spotify match the expected outcome?  [p]ass / [f]ail / [b]locked (could not perform)').Trim().ToLower()
    if ($v -in @('p','f','b')) { return $v }
  }
}
function Wait-Spotify([string]$Want, [string]$Prompt) {
  # Until the independent observer sees Spotify in the wanted state, or the operator gives up.
  while ($true) {
    $sp = Get-WatcherSpotify
    if ($Want -eq 'none' -and $null -eq $sp) { return $true }
    if ($Want -ne 'none' -and $sp -and $sp.status -eq $Want) { return $true }
    $a = (Read-Host "$Prompt  (Enter = check again, b = cannot do this -> BLOCKED)").Trim().ToLower()
    if ($a -eq 'b') { return $false }
  }
}

# ---- operator-driven SMTC scenarios (S01-S15) ---------------------------------------------------------------------
$script:Pre = $null
function Invoke-SmtcScenario($sc) {
  Show-Scenario $sc
  Ensure-Nocturne
  $T0 = Get-EpochMs
  $pre = Get-LastNocturneState -LogPath $NocLog
  $preSnap = Get-Snapshot -ProcessName $ProcessName -Label ($sc.id + '-pre'); Save-Snapshot $preSnap
  $a = (Read-Host "Perform the steps, WAIT as stated, then press Enter  (b = cannot perform -> BLOCKED)").Trim().ToLower()
  if ($a -eq 'b') { Blocked $sc 'Operator could not perform this step.' $T0; return }
  Start-Sleep -Seconds $SettleSeconds
  $checks = @(); $checks += Test-Hygiene; $checks += Test-Agreement
  $spot = @(Get-SpotifyProcesses)
  $ns = Get-LastNocturneState -LogPath $NocLog; $sp = Get-WatcherSpotify
  switch ($sc.id) {
    'S01' { $checks += New-Check 'no Spotify process running' ($spot.Count -eq 0) "spotify processes=$($spot.Count)"; $checks += New-Check 'NOCTURNE shows no track' ($ns.session -eq $false) "session=$($ns.session)" }
    'S02' { $checks += New-Check 'Spotify is running' ($spot.Count -gt 0) "spotify processes=$($spot.Count)"; $checks += New-Check 'not playing' (-not ($ns.session -eq $true -and $ns.status -eq 'playing')) "NOCTURNE status=$($ns.status) session=$($ns.session)" }
    { $_ -in @('S03','S05','S15') } {
      $checks += New-Check 'NOCTURNE status playing' ($ns.status -eq 'playing') "status=$($ns.status)"
      $w = @(Get-NocRecords $T0 | Where-Object { $_.kind -eq 'state' -and $_.session -eq $true -and $null -ne $_.positionMs })
      $adv = if ($w.Count -ge 2) { [double]($w[$w.Count-1].positionMs - $w[0].positionMs) } else { 0 }
      $checks += New-Check 'position advancing in NOCTURNE' ($adv -ge 1000) "advanced $([math]::Round($adv)) ms across $($w.Count) states"
      if ($sc.id -eq 'S03') { $checks += New-Check 'duration present' ($null -ne $ns.durationMs) "durationMs=$($ns.durationMs)" }
    }
    'S04' {
      $checks += New-Check 'NOCTURNE status paused' ($ns.status -eq 'paused') "status=$($ns.status)"
      $w = @(Get-NocRecords ($T0 + 1000) | Where-Object { $_.kind -eq 'state' -and $_.session -eq $true -and $null -ne $_.positionMs })
      $d = if ($w.Count -ge 2) { [math]::Abs([double]($w[$w.Count-1].positionMs - $w[0].positionMs)) } else { 0 }
      $checks += New-Check 'position frozen while paused' ($d -le 1500) "moved $([math]::Round($d)) ms"
    }
    { $_ -in @('S06','S07') } {
      $before = if ($pre) { [string]$pre.title } else { '' }
      $checks += New-Check 'title differs from the track before the action' (([string]$ns.title) -ne $before -and [string]$ns.title -ne '') "before='$before' now='$($ns.title)'"
      $checks += New-Check 'status playing' ($ns.status -eq 'playing') "status=$($ns.status)"
    }
    'S08' { $f = Get-SpotifyFacts $T0 (Get-EpochMs); $dirs = @(Get-WatcherRecords $T0 | Where-Object { $_.kind -eq 'seek-jump' -and $_.direction -eq 'forward' }); $checks += New-Check 'observer recorded a forward seek jump' ($dirs.Count -ge 1) "forward jumps=$($dirs.Count)"; $checks += New-Check 'no track change during seek' ($null -eq $pre -or [string]$ns.title -eq [string]$pre.title) "before='$($pre.title)' now='$($ns.title)'" }
    'S09' { $dirs = @(Get-WatcherRecords $T0 | Where-Object { $_.kind -eq 'seek-jump' -and $_.direction -eq 'backward' }); $checks += New-Check 'observer recorded a backward seek jump' ($dirs.Count -ge 1) "backward jumps=$($dirs.Count)"; $checks += New-Check 'no track change during seek' ($null -eq $pre -or [string]$ns.title -eq [string]$pre.title) "before='$($pre.title)' now='$($ns.title)'" }
    { $_ -in @('S10','S11') } { $checks += New-Check 'same track as before' ($null -ne $pre -and [string]$ns.title -eq [string]$pre.title) "before='$($pre.title)' now='$($ns.title)'"; $checks += New-Check 'still playing' ($ns.status -eq 'playing') "status=$($ns.status)" }
    'S12' { $checks += New-Check 'no Spotify process running' ($spot.Count -eq 0) "spotify processes=$($spot.Count)"; $checks += New-Check 'NOCTURNE dropped the track' ($ns.session -eq $false) "session=$($ns.session) title='$($ns.title)'" }
    'S13' { $checks += New-Check 'Spotify process running' ($spot.Count -gt 0) "spotify processes=$($spot.Count)"; $checks += New-Check 'NOCTURNE detected the new session' ($ns.session -eq $true) "session=$($ns.session) title='$($ns.title)'" }
    'S14' {
      $ws = Get-LastWatcherSample -WatchPath $WatchLog
      $other = @(@($ws.sessions) | Where-Object { $_.app -and $_.app -notmatch '(?i)spotify' -and $_.status -eq 'playing' })
      $checks += New-Check 'another app is actually playing (observer)' ($other.Count -ge 1) ("non-Spotify playing sessions=" + $other.Count + $(if ($other.Count) { " ($($other[0].app): '$($other[0].title)')" } else { '' }))
      $leak = ($ns.session -eq $true -and $ns.app -and $ns.app -notmatch '(?i)spotify')
      $checks += New-Check 'NOCTURNE shows no non-Spotify track' (-not $leak) "NOCTURNE app='$($ns.app)' title='$($ns.title)'"
    }
  }
  $obs = [ordered]@{ nocturne = $ns; observerSpotify = $sp; spotifyProcesses = $spot }
  $v = Ask-Verdict
  $note = (Read-Host 'Optional note (what you saw, anything odd)').Trim()
  Complete-Run $sc $checks $v $note $obs $T0 @('logs/nocturne.jsonl','logs/smtc-observer.jsonl','process-snapshots.jsonl')
}

# ---- provider-level fault scenarios (H02 H04 H05 H06 H11) ----------------------------------------------------------
function Invoke-ProviderFault($sc) {
  Show-Scenario $sc
  $T0 = Get-EpochMs
  if ($SkipProviderFaults) { Blocked $sc 'Skipped by -SkipProviderFaults.' $T0; return }
  $dist = Join-Path $RepoRoot 'dist-electron\media\windowsMediaProvider.js'
  if (-not (Test-Path $dist)) { Blocked $sc 'dist-electron is missing: run "npm run build" first.' $T0; return }
  $node = (Get-Command node -ErrorAction SilentlyContinue)
  if (-not $node) { Blocked $sc 'node.exe not found on PATH.' $T0; return }
  $out = Join-Path $Ev ("logs\provider-{0}.jsonl" -f $sc.id); $err = Join-Path $Ev ("logs\provider-{0}.stderr.txt" -f $sc.id)
  $runner = Join-Path $RepoRoot 'scripts\acceptance\provider-fault-runner.cjs'
  $p = Start-Process -FilePath $node.Source -PassThru -WindowStyle Hidden -RedirectStandardError $err -ArgumentList @(('"{0}"' -f $runner),'--plan',$sc.id,'--out',('"{0}"' -f $out),'--exhausted-retry-ms','10000','--max-seconds','300')
  Write-EvLog "provider-fault $($sc.id): runner pid=$($p.Id)"
  $maxConc = 0; $samples = 0; $deadline = (Get-Date).AddSeconds(360)
  while (-not $p.HasExited -and (Get-Date) -lt $deadline) {
    $kids = @(Get-CimInstance Win32_Process -Filter ("ParentProcessId={0} AND Name='powershell.exe'" -f $p.Id) -ErrorAction SilentlyContinue)
    if ($kids.Count -gt $maxConc) { $maxConc = $kids.Count }
    $samples++; Start-Sleep -Milliseconds 500
  }
  $timedOut = -not $p.HasExited
  if ($timedOut) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }   # our own node runner, never anything else
  Start-Sleep -Seconds 3
  $left = @(Get-CimInstance Win32_Process -Filter ("ParentProcessId={0} AND Name='powershell.exe'" -f $p.Id) -ErrorAction SilentlyContinue)
  $recs = @(Read-Jsonl -Path $out)
  $helper = @($recs | Where-Object { $_.kind -eq 'helper' }); $states = @($recs | Where-Object { $_.kind -eq 'state' })
  $end = @($recs | Where-Object { $_.kind -eq 'runner-end' }) | Select-Object -Last 1
  $checks = @()
  $checks += New-Check 'runner finished (no timeout)' (-not $timedOut) "timedOut=$timedOut exit=$($p.ExitCode)"
  $checks += New-Check 'recovered to the real helper' ($end -and $end.outcome -eq 'recovered') "outcome=$($end.outcome)"
  $checks += New-Check 'never more than one helper process alive' ($maxConc -le 1) "max concurrent powershell children=$maxConc over $samples samples"
  $checks += New-Check 'no child process left after stop()' ($left.Count -eq 0) "leftover=$($left.Count)"
  $wd = @($helper | Where-Object { $_.event -eq 'watchdog' -and $_.reason -eq 'no-valid-output' })
  $ex = @($helper | Where-Object { $_.event -eq 'exit' })
  $rs = @($helper | Where-Object { $_.event -eq 'retry-scheduled' })
  $firstReal = @($helper | Where-Object { $_.event -eq 'first-output' }) | Select-Object -First 1
  $badState = @($states | Where-Object { $_.session -eq $true -and $firstReal -and $_.t -lt $firstReal.t })
  switch ($sc.id) {
    'H02' { $checks += New-Check 'watchdog replaced the silent helper' ($wd.Count -ge 1) "watchdog(no-valid-output)=$($wd.Count)" }
    'H04' { $c3 = @($ex | Where-Object { $_.code -eq 3 }); $checks += New-Check 'exit code 3 captured at least twice' ($c3.Count -ge 2) "exit(3)=$($c3.Count)" }
    'H05' { $checks += New-Check 'watchdog replaced the garbage-printing helper' ($wd.Count -ge 1) "watchdog(no-valid-output)=$($wd.Count)"; $checks += New-Check 'garbage never became a media state' ($badState.Count -eq 0) "session states before real helper=$($badState.Count)" }
    'H06' { $hs = @($states | Where-Object { $_.reason -eq 'helper-start-failed' }); $er = @($helper | Where-Object { $_.event -eq 'error' }); $checks += New-Check 'start failure reported as unavailable' ($hs.Count -ge 1) "helper-start-failed states=$($hs.Count)"; $checks += New-Check 'ENOENT surfaced as an error event, not an exception' ($er.Count -ge 1) "error events=$($er.Count)"; $checks += New-Check 'throwing PowerShell captured as exit' (@($ex | Where-Object { $_.code -ne 0 }).Count -ge 1) "non-zero exits=$(@($ex | Where-Object { $_.code -ne 0 }).Count)" }
    'H11' {
      $d = @($rs | ForEach-Object { [int]$_.delayMs })
      $checks += New-Check 'at least 12 retries scheduled (never gave up)' ($d.Count -ge 12) "retries=$($d.Count)"
      $first5 = if ($d.Count -ge 5) { ($d[0..4] -join ',') } else { ($d -join ',') }
      $checks += New-Check 'backoff list honoured exactly' ($first5 -eq '1000,2000,5000,10000,30000') "first delays=$first5"
      $slow = if ($d.Count -ge 12) { @($d[5..11] | Where-Object { $_ -ne 10000 }).Count } else { -1 }
      $checks += New-Check 'slow cadence then used (10 s in this run), never faster' ($slow -eq 0) "off-cadence delays after list=$slow"
    }
  }
  $obs = [ordered]@{ runnerExit = $p.ExitCode; maxConcurrentHelpers = $maxConc; leftoverChildren = $left.Count; helperEvents = $helper.Count; retryDelaysMs = @($rs | ForEach-Object { $_.delayMs }) }
  Complete-Run $sc $checks 'auto' '' $obs $T0 @(("logs/provider-{0}.jsonl" -f $sc.id), ("logs/provider-{0}.stderr.txt" -f $sc.id))
}

# ---- app-level helper scenarios ------------------------------------------------------------------------------------
function Get-HelperPid { $h = @(Get-HelperProcesses | Where-Object { $_.ParentAlive }); if ($h.Count -gt 0) { return [int]$h[0].Pid }; return 0 }
function Wait-NewHelper([int[]]$Exclude, [int]$TimeoutSec) {
  $d = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $d) { foreach ($h in @(Get-HelperProcesses)) { if ($Exclude -notcontains [int]$h.Pid) { return [int]$h.Pid } }; Start-Sleep -Milliseconds 250 }
  return 0
}
function Invoke-AppHelper($sc) {
  Show-Scenario $sc
  $T0 = Get-EpochMs; $checks = @(); $obs = [ordered]@{}
  switch ($sc.id) {
    'H01' {
      if (-not (Close-Nocturne)) { Blocked $sc 'Could not close a running NOCTURNE first.' $T0; return }
      if (@(Get-HelperProcesses).Count -gt 0) { Blocked $sc 'Pre-existing NOCTURNE helper processes (orphans) are present before the test.' $T0; return }
      Ensure-Nocturne; Start-Sleep -Seconds 12
      $fo = @(Get-NocRecords $T0 | Where-Object { $_.kind -eq 'helper' -and $_.event -eq 'first-output' }) | Select-Object -First 1
      $checks += New-Check 'exactly one helper running' (@(Get-HelperProcesses).Count -eq 1) "helpers=$(@(Get-HelperProcesses).Count)"
      $checks += New-Check 'first valid output logged' ($null -ne $fo) $(if ($fo) { "time-to-first-output=$($fo.sinceSpawnMs) ms" } else { 'none logged within 12 s' })
      $obs['timeToFirstOutputMs'] = $(if ($fo) { $fo.sinceSpawnMs } else { $null })
    }
    'H03' {
      Ensure-Nocturne; $spotBefore = @(Get-SpotifyProcesses | Where-Object { $_.Main })
      $hp = Get-HelperPid; if ($hp -eq 0) { Blocked $sc 'No live helper to terminate.' $T0; return }
      $t1 = Get-EpochMs; [void](Stop-OwnProcess -ProcessId $hp -Kind 'nocturne-helper' -ProcessName $ProcessName -Reason 'H03 simulate unexpected helper exit')
      $nh = Wait-NewHelper @($hp) 30; Start-Sleep -Seconds 6
      $recs = @(Get-NocRecords $t1 | Where-Object { $_.kind -eq 'helper' })
      $checks += New-Check 'exit event logged' (@($recs | Where-Object { $_.event -eq 'exit' }).Count -ge 1) 'helper exit recorded'
      $checks += New-Check 'retry scheduled' (@($recs | Where-Object { $_.event -eq 'retry-scheduled' }).Count -ge 1) 'retry-scheduled recorded'
      $checks += New-Check 'a NEW helper started' ($nh -gt 0 -and $nh -ne $hp) "old=$hp new=$nh"
      $checks += New-Check 'only one helper alive' (@(Get-HelperProcesses).Count -eq 1) "helpers=$(@(Get-HelperProcesses).Count)"
      $checks += New-Check 'new helper produced valid output' (@($recs | Where-Object { $_.event -eq 'first-output' }).Count -ge 1) 'first-output after restart'
      $spotAfter = @(Get-SpotifyProcesses | Where-Object { $_.Main }); $cmp = Compare-SpotifyIdentity $spotBefore $spotAfter
      $checks += New-Check 'Spotify main process unchanged' $cmp.Same "before=$($cmp.BeforeCount) after=$($cmp.AfterCount)"
    }
    'H09' {
      if (-not (Close-Nocturne)) { Blocked $sc 'Could not close a running NOCTURNE first.' $T0; return }
      Write-Host 'Make sure Spotify is FULLY CLOSED (tray > Quit). Then press Enter; NOCTURNE starts and the harness waits 60 s.'
      if ((Read-Host 'Enter = ready, b = cannot -> BLOCKED').Trim().ToLower() -eq 'b') { Blocked $sc 'Operator could not close Spotify.' $T0; return }
      if (@(Get-SpotifyProcesses).Count -gt 0) { Blocked $sc 'Spotify was still running.' $T0; return }
      Ensure-Nocturne; $T1 = Get-EpochMs
      for ($i = 60; $i -gt 0; $i -= 10) { Write-Host "  waiting... $i s"; Start-Sleep -Seconds 10 }
      Write-Host 'NOW start Spotify and press play.'
      if (-not (Wait-Spotify 'playing' 'Waiting for the observer to see Spotify playing')) { Blocked $sc 'Operator could not start Spotify.' $T0; return }
      Start-Sleep -Seconds $SettleSeconds
      $ns = Get-LastNocturneState -LogPath $NocLog
      $checks += New-Check 'NOCTURNE detected Spotify after 60+ s with none' ($ns.session -eq $true) "session=$($ns.session) title='$($ns.title)'"
      $checks += Test-Agreement
      $obs['idleSecondsBeforeSpotify'] = 60
    }
    'H10' {
      Ensure-Nocturne
      $expected = @(1000,2000,5000,10000,30000); $kills = 0; $maxHelpers = 0; $gaps = @()
      $lastKilledAt = 0; $prev = 0
      $deadline = (Get-Date).AddMinutes(8)
      while ($kills -lt 6 -and (Get-Date) -lt $deadline) {
        $hp = Wait-NewHelper @($prev) 120
        if ($hp -eq 0) { break }
        if ($lastKilledAt -gt 0) { $gaps += [pscustomobject]@{ killNumber = $kills; spawnGapMs = ((Get-EpochMs) - $lastKilledAt) } }
        $hc = @(Get-HelperProcesses).Count; if ($hc -gt $maxHelpers) { $maxHelpers = $hc }
        Start-Sleep -Milliseconds 400
        $lastKilledAt = Get-EpochMs; [void](Stop-OwnProcess -ProcessId $hp -Kind 'nocturne-helper' -ProcessName $ProcessName -Reason "H10 kill #$($kills+1)")
        $prev = $hp; $kills++
      }
      Write-Host 'Harness has stopped interfering. Waiting for the next helper to start and stay up (up to 100 s; the slow cadence is 60 s)...'
      $final = Wait-NewHelper @($prev) 100; Start-Sleep -Seconds 8
      $recs = @(Get-NocRecords $T0 | Where-Object { $_.kind -eq 'helper' })
      $delays = @($recs | Where-Object { $_.event -eq 'retry-scheduled' } | ForEach-Object { [int]$_.delayMs })
      $checks += New-Check 'six helper terminations performed' ($kills -eq 6) "kills=$kills"
      $checks += New-Check 'retry delays follow the backoff list then the slow cadence' ($delays.Count -ge 6 -and (($delays[0..4] -join ',') -eq ($expected -join ',')) -and $delays[5] -ge 60000) "delays=$($delays -join ',')"
      $badGap = @($gaps | Where-Object { $i = [int]$_.killNumber - 1; $i -lt 5 -and ($_.spawnGapMs -lt ($expected[$i] - 300) -or $_.spawnGapMs -gt ($expected[$i] + 8000)) })
      $checks += New-Check 'each relaunch happened after (not before) its scheduled delay' ($badGap.Count -eq 0) ("gaps=" + (($gaps | ForEach-Object { "$($_.killNumber):$($_.spawnGapMs)" }) -join ', '))
      $checks += New-Check 'never more than one helper alive' ($maxHelpers -le 1) "max helpers sampled=$maxHelpers"
      $checks += New-Check 'a helper survived once interference stopped' ($final -gt 0 -and (Get-Process -Id $final -ErrorAction SilentlyContinue)) "final helper pid=$final"
      $checks += New-Check 'tracking resumed (valid output after the failures)' (@($recs | Where-Object { $_.event -eq 'first-output' -and $_.t -gt $lastKilledAt }).Count -ge 1) 'first-output after last kill'
      $obs['retryDelaysMs'] = $delays; $obs['spawnGaps'] = $gaps
    }
    'H12' {
      Ensure-Nocturne; Start-Sleep -Seconds 5
      if (@(Get-HelperProcesses).Count -lt 1) { Blocked $sc 'No live helper before closing.' $T0; return }
      $closed = Close-Nocturne; $ms = Wait-HelperGone -TimeoutSec 20
      $checks += New-Check 'NOCTURNE closed normally' $closed 'window-close accepted'
      $checks += New-Check 'helper gone after NOCTURNE closed' ($ms -ge 0) "helper gone after $ms ms"
      $checks += New-Check 'no orphan helper' (@(Get-HelperProcesses).Count -eq 0) "helpers=$(@(Get-HelperProcesses).Count)"
      $obs['helperGoneMs'] = $ms
    }
    'H13' {
      if (-not (Close-Nocturne)) { Blocked $sc 'Could not close NOCTURNE first.' $T0; return }
      Ensure-Nocturne; Start-Sleep -Seconds 12
      $fo = @(Get-NocRecords $T0 | Where-Object { $_.kind -eq 'helper' -and $_.event -eq 'first-output' }) | Select-Object -First 1
      $checks += New-Check 'clean start: one helper' (@(Get-HelperProcesses).Count -eq 1) "helpers=$(@(Get-HelperProcesses).Count)"
      $checks += New-Check 'tracking works after earlier failures' ($null -ne $fo) $(if ($fo) { "first-output after $($fo.sinceSpawnMs) ms" } else { 'no first-output' })
      $checks += New-Check 'no orphan helper' (@(Get-HelperProcesses | Where-Object { -not $_.ParentAlive }).Count -eq 0) 'orphans=0'
    }
  }
  Complete-Run $sc $checks 'auto' '' $obs $T0 @('logs/nocturne.jsonl','process-snapshots.jsonl')
}

# ---- process independence (PA-PF) ----------------------------------------------------------------------------------
function Invoke-Independence($sc) {
  Show-Scenario $sc
  $T0 = Get-EpochMs; $checks = @(); $obs = [ordered]@{}
  $wantStatus = if ($sc.id -eq 'PE') { 'paused' } else { 'playing' }
  if (-not (Wait-Spotify $wantStatus "Put Spotify in the '$wantStatus' state (the independent observer must see it)")) { Blocked $sc "Spotify could not be put in '$wantStatus'." $T0; return }
  if ($sc.id -eq 'PC') { if (-not (Close-Nocturne)) { Blocked $sc 'Could not close NOCTURNE first.' $T0; return } } else { Ensure-Nocturne }
  Start-Sleep -Seconds 4
  $pre = Get-Snapshot -ProcessName $ProcessName -Label ($sc.id + '-before'); Save-Snapshot $pre
  $spotBefore = @($pre.spotify | Where-Object { $_.Main })
  if ($spotBefore.Count -eq 0) { Blocked $sc 'No Spotify main process found.' $T0; return }
  $mark = Get-EpochMs
  $obs['nocturnePidsBefore'] = @($pre.nocturne | ForEach-Object { $_.Pid }); $obs['helperPidsBefore'] = @($pre.helpers | ForEach-Object { $_.Pid }); $obs['spotifyMainBefore'] = $spotBefore
  switch ($sc.id) {
    'PA' { $checks += New-Check 'NOCTURNE closed normally' (Close-Nocturne) 'window-close accepted' }
    'PB' { [void](Stop-OwnProcess -ProcessId $script:MainPid -Kind 'nocturne-main' -ProcessName $ProcessName -Reason 'PB force-terminate'); $script:MainPid = 0 }
    'PC' {
      $t1 = Get-EpochMs; Ensure-Nocturne
      $deadline = (Get-Date).AddSeconds(20); $hit = $null
      while ((Get-Date) -lt $deadline -and -not $hit) { $hit = @(Get-NocRecords $t1 | Where-Object { $_.kind -eq 'state' -and $_.session -eq $true -and $_.app -match '(?i)spotify' }) | Select-Object -First 1; Start-Sleep -Milliseconds 250 }
      $checks += New-Check 'NOCTURNE detected the already-running Spotify session' ($null -ne $hit) $(if ($hit) { "after $($hit.t - $t1) ms: '$($hit.title)' / $($hit.status)" } else { 'not detected within 20 s' })
      $obs['detectionAfterLaunchMs'] = $(if ($hit) { $hit.t - $t1 } else { $null })
    }
    'PD' { $hp = Get-HelperPid; if ($hp -eq 0) { Blocked $sc 'No helper to terminate.' $T0; return }; [void](Stop-OwnProcess -ProcessId $hp -Kind 'nocturne-helper' -ProcessName $ProcessName -Reason 'PD helper crash'); $nh = Wait-NewHelper @($hp) 30; $checks += New-Check 'helper restarted' ($nh -gt 0) "old=$hp new=$nh"; Start-Sleep -Seconds 6 }
    'PE' { $checks += New-Check 'NOCTURNE closed normally' (Close-Nocturne) 'window-close accepted' }
    'PF' {
      $maxH = 0; $maxOrphans = 0
      for ($i = 1; $i -le $ReopenCycles; $i++) {
        Write-Host "  cycle $i / $ReopenCycles"
        [void](Close-Nocturne); $ms = Wait-HelperGone -TimeoutSec 20
        $s = Get-Snapshot -ProcessName $ProcessName -Label "PF-closed-$i"; Save-Snapshot $s
        if ($s.helperCount -gt $maxH) { $maxH = $s.helperCount }; if ($s.orphanHelperCount -gt $maxOrphans) { $maxOrphans = $s.orphanHelperCount }
        Start-Sleep -Seconds 2; Ensure-Nocturne; Start-Sleep -Seconds 5
        $s = Get-Snapshot -ProcessName $ProcessName -Label "PF-open-$i"; Save-Snapshot $s
        if ($s.helperCount -gt $maxH) { $maxH = $s.helperCount }; if ($s.orphanHelperCount -gt $maxOrphans) { $maxOrphans = $s.orphanHelperCount }
      }
      $checks += New-Check "never more than one helper across $ReopenCycles cycles" ($maxH -le 1) "max helpers=$maxH"
      $checks += New-Check 'zero orphan helpers at any snapshot' ($maxOrphans -eq 0) "max orphans=$maxOrphans"
      $obs['cycles'] = $ReopenCycles
    }
  }
  # let any orphaned helper time out, measure it, then compare Spotify
  $helperGone = -2
  if ($sc.id -in @('PA','PB','PE')) { $helperGone = Wait-HelperGone -TimeoutSec 30 }   # only where NOCTURNE is supposed to be gone
  if ($sc.id -in @('PA','PB','PE') ) {
    $checks += New-Check 'helper exited with NOCTURNE (no orphan)' ($helperGone -ge 0) "helper gone after $helperGone ms (budget $OrphanBudget ms)"
    if ($sc.id -eq 'PB') { $checks += New-Check 'orphaned helper exited within the budget' ($helperGone -ge 0 -and $helperGone -le $OrphanBudget) "measured=$helperGone ms, budget=$OrphanBudget ms" }
  }
  Start-Sleep -Seconds 6
  $post = Get-Snapshot -ProcessName $ProcessName -Label ($sc.id + '-after'); Save-Snapshot $post
  $spotAfter = @($post.spotify | Where-Object { $_.Main }); $cmp = Compare-SpotifyIdentity $spotBefore $spotAfter
  # A changed PID / start time alone is NOT proof of a restart (Store builds, updaters and relaunch-on-crash can change it
  # for reasons unrelated to NOCTURNE). A restart is only ASSERTED when corroborated by independent evidence: the Spotify main
  # process absent in some snapshot taken during this scenario, or the independent observer seeing the session vanish.
  $absentSnaps = @(Read-Jsonl -Path (Join-Path $Ev 'process-snapshots.jsonl') | Where-Object { $_.t -ge $mark -and @($_.spotify | Where-Object { $_.Main }).Count -eq 0 })
  $sessGap = @(Get-WatcherRecords $mark (Get-EpochMs) | Where-Object { $_.kind -eq 'sample' -and $null -eq (Select-SpotifySession $_) })
  $corroborated = ($absentSnaps.Count -gt 0 -or $sessGap.Count -gt 0)
  $obs['spotifyIdentityChanged'] = (-not $cmp.Same); $obs['restartCorroborated'] = $corroborated
  $obs['spotifyAbsentSnapshots'] = $absentSnaps.Count; $obs['observerSessionGapSamples'] = $sessGap.Count
  $checks += New-Check 'Spotify was not restarted (PID/start-time change alone is inconclusive; needs corroboration)' ($cmp.Same -or -not $corroborated) ("identityChanged=$(-not $cmp.Same) corroboratingEvidence=$corroborated (absent snapshots=$($absentSnaps.Count), observer session-gap samples=$($sessGap.Count)). The operator verdict below is the tie-breaker when the identity changed without corroboration.")
  $checks += New-Check 'INFO Spotify main process identity before/after' $true ("before=" + (($spotBefore | ForEach-Object { "$($_.Pid)@$($_.Started)" }) -join ',') + " after=" + (($spotAfter | ForEach-Object { "$($_.Pid)@$($_.Started)" }) -join ','))
  $all = Compare-SpotifyIdentity $pre.spotify $post.spotify
  $checks += New-Check 'INFO all Spotify processes (renderer/GPU helpers may legitimately respawn)' $true ("identical=$($all.Same) missing=$($all.Missing.Count) added=$($all.Added.Count)")
  $f = Get-SpotifyFacts ($mark + 1000) (Get-EpochMs)
  if ($wantStatus -eq 'playing') {
    $okPlay = ($f.Samples -ge 3 -and (@($f.Statuses) -join ',') -eq 'playing' -and $f.PosAdvancedMs -ge (0.6 * $f.SpanMs) -and $f.Seeks -eq 0)
    $checks += New-Check 'observer: playback never interrupted (always playing, position advancing)' $okPlay ("samples=$($f.Samples) statuses=$($f.Statuses -join '/') advanced=$($f.PosAdvancedMs) ms over $($f.SpanMs) ms seeks=$($f.Seeks)")
  } else {
    $okPause = ($f.Samples -ge 3 -and (@($f.Statuses) -join ',') -eq 'paused' -and [math]::Abs([double]$f.PosAdvancedMs) -le 1500)
    $checks += New-Check 'observer: Spotify stayed paused (position frozen)' $okPause ("samples=$($f.Samples) statuses=$($f.Statuses -join '/') moved=$($f.PosAdvancedMs) ms")
  }
  $checks += New-Check 'no orphan helper at the end' ($post.orphanHelperCount -eq 0) "orphans=$($post.orphanHelperCount)"
  $obs['helperGoneMs'] = $helperGone; $obs['nocturnePidsAfter'] = @($post.nocturne | ForEach-Object { $_.Pid }); $obs['spotifyMainAfter'] = $spotAfter; $obs['orphanCountAfter'] = $post.orphanHelperCount; $obs['spotifyFacts'] = $f
  $verb = if ($wantStatus -eq 'playing') { 'Is Spotify STILL AUDIBLY PLAYING?' } else { 'Is Spotify STILL PAUSED (silent)?' }
  $v = (Read-Host "$verb  [y]es / [n]o / [b]locked").Trim().ToLower()
  $op = 'auto'; $note = ''
  if ($v -eq 'n') { $op = 'f'; $note = 'Operator reports Spotify state changed.' } elseif ($v -eq 'b') { $op = 'b'; $note = 'Operator could not confirm audibly.' }
  Complete-Run $sc $checks $op $note $obs $T0 @('process-snapshots.jsonl','logs/nocturne.jsonl','logs/smtc-observer.jsonl')
}

# ---- manual / H07 -------------------------------------------------------------------------------------------------
function Invoke-H07($sc) {
  Show-Scenario $sc
  $T0 = Get-EpochMs
  $a = (Read-Host 'Did you genuinely observe the Windows media-session manager being unavailable (e.g. right after sign-in or resume from sleep)? [y/N]').Trim().ToLower()
  if ($a -ne 'y') { Blocked $sc 'The condition cannot be induced safely and was not observed. Not claimed.' $T0; return }
  $v = Ask-Verdict; $note = (Read-Host 'Describe exactly what happened and what NOCTURNE did').Trim()
  Complete-Run $sc @() $v $note $null $T0 @('logs/nocturne.jsonl')
}

# ---- main loop ----------------------------------------------------------------------------------------------------
Write-Host ''
Write-Host 'NOCTURNE 3.1.0 Windows acceptance. Spotify must be installed and signed in. The harness never controls Spotify;' -ForegroundColor Cyan
Write-Host 'you operate it when asked. Every PASS needs your verdict AND the automatic checks. Be honest: b = BLOCKED is always allowed.' -ForegroundColor Cyan
$existing = @(Get-NocturneProcesses -ProcessName $ProcessName | Where-Object { $_.Main })
if ($existing.Count -gt 0) { throw "NOCTURNE ($ProcessName) is already running (pid $($existing[0].Pid)). Close it first so the harness owns the process it measures." }
$baselineOrphans = @(Get-HelperProcesses)
if ($baselineOrphans.Count -gt 0) { Write-EvLog "WARNING: $($baselineOrphans.Count) NOCTURNE helper process(es) already exist before the run (pids: $(($baselineOrphans | ForEach-Object { $_.Pid }) -join ','))" 'WARN' }
$script:PlannedIds = @($Doc.scenarios | Where-Object { (Wants $_) -and $_.method -ne 'derived' } | ForEach-Object { $_.id })
Save-Results   # 'in-progress' marker exists on disk before anything can go wrong
try {
  foreach ($sc in $Doc.scenarios) {
    if (-not (Wants $sc)) { continue }
    if ($sc.method -eq 'derived') { continue }
    try {
      switch ($sc.method) {
        'provider-fault' { Invoke-ProviderFault $sc }
        'manual' { Invoke-H07 $sc }
        default {
          if ($sc.group -eq 'smtc') { Invoke-SmtcScenario $sc }
          elseif ($sc.group -eq 'helper') { Invoke-AppHelper $sc }
          elseif ($sc.group -eq 'process') { Invoke-Independence $sc }
        }
      }
    } catch {
      Write-EvLog ("Scenario {0} raised an error: {1}" -f $sc.id, $_.Exception.Message) 'FAIL'
      Complete-Run $sc @((New-Check 'harness executed the scenario without error' $false $_.Exception.Message)) 'f' 'Harness error' $null (Get-EpochMs) @()
    }
  }
  $script:RunStatus = 'complete'
} catch {
  $script:RunStatus = 'interrupted'; $script:InterruptReason = $_.Exception.Message
  Write-EvLog ("Run interrupted: {0}" -f $_.Exception.Message) 'FAIL'
} finally {
  if ($script:RunStatus -eq 'in-progress') { $script:RunStatus = 'interrupted'; if (-not $script:InterruptReason) { $script:InterruptReason = 'stopped before completion (Ctrl+C or terminal closed)' } }
  # Scenarios that were selected but never executed are recorded as BLOCKED, never left out and never PASS.
  foreach ($id in $script:PlannedIds) {
    if (-not (@($Runs | Where-Object { $_.id -eq $id }).Count)) {
      $sc0 = $Doc.scenarios | Where-Object { $_.id -eq $id } | Select-Object -First 1
      try { Complete-Run $sc0 @() 'b' ('NOT EXECUTED: run ' + $script:RunStatus + ' (' + $script:InterruptReason + ')') $null (Get-EpochMs) @() } catch { }
    }
  }
  Update-EnvFromLog
  if (Test-MainAlive) { [void](Close-Nocturne) }
  Save-Results
  if ($Observer -and -not $Observer.HasExited) { Stop-Process -Id $Observer.Id -Force -ErrorAction SilentlyContinue }   # our own read-only observer
  $postHelpers = @(Get-HelperProcesses)
  Write-EvLog "Finished. Helper processes left after the run: $($postHelpers.Count)"
}
Write-Host ''
Write-Host "Evidence written to: $Ev" -ForegroundColor Green
Write-Host ('Next:  npm run acceptance:finalize -- "{0}"   then   npm run acceptance:report -- "{0}"' -f $Ev)
