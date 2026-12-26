<#
.SYNOPSIS  Independent, READ-ONLY observer of the Windows media sessions (ground truth for the acceptance run).
.DESCRIPTION
  Reads System Media Transport Controls through the same documented WinRT API NOCTURNE uses, but with its own code,
  polling at 4 Hz, and writes JSON lines. It NEVER sends a transport command, never touches Spotify, and exits when
  -ParentPid disappears. It must run in Windows PowerShell 5.1 (powershell.exe), because WinRT projection is not
  available in PowerShell 7.
  Records: 'sample' once per second (all sessions), 'change' when the Spotify session appears/disappears/changes
  track or status, and 'seek-jump' when the position moves by more than 2.5 s versus what playback would explain.
#>
param([Parameter(Mandatory)][string]$OutFile, [int]$ParentPid = 0, [int]$PollMs = 250)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, [Type]$type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); if (-not $t.Wait(5000)) { throw 'timeout' }; $t.Result }
$utf8 = New-Object System.Text.UTF8Encoding($false)
function Emit($o) { [System.IO.File]::AppendAllText($OutFile, (($o | ConvertTo-Json -Compress -Depth 6) + "`n"), $utf8) }
function NowMs { [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() }
$mgrType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]
$propType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties]
$re = '(^|[\\!._-])spotify(\.exe)?([!._-]|$)|spotifyab'
$mgr = Await ($mgrType::RequestAsync()) $mgrType
Emit ([ordered]@{ t = (NowMs); kind = 'observer-start'; pollMs = $PollMs })
$prevSig = '<init>'; $prevPos = $null; $prevPosAt = $null; $prevStatus = $null; $lastSample = 0
while ($true) {
  if ($ParentPid -gt 0 -and -not (Get-Process -Id $ParentPid -ErrorAction SilentlyContinue)) { Emit ([ordered]@{ t = (NowMs); kind = 'observer-stop' }); exit 0 }
  try {
    $cur = $mgr.GetCurrentSession(); $currentApp = if ($null -ne $cur) { $cur.SourceAppUserModelId } else { $null }
    $list = @()
    foreach ($s in @($mgr.GetSessions())) {
      try {
        $p = Await ($s.TryGetMediaPropertiesAsync()) $propType
        $pb = $s.GetPlaybackInfo(); $tl = $s.GetTimelineProperties()
        $status = ([string]$pb.PlaybackStatus).ToLowerInvariant()
        $pos = $null; $dur = $null
        try {
          $d = $tl.EndTime.TotalMilliseconds - $tl.StartTime.TotalMilliseconds; if ($d -gt 0) { $dur = [math]::Round($d) }
          $pos = $tl.Position.TotalMilliseconds - $tl.StartTime.TotalMilliseconds
          if ($status -eq 'playing') { $dl = ([DateTimeOffset]::UtcNow - $tl.LastUpdatedTime).TotalMilliseconds; if ($dl -gt 0 -and $dl -lt 21600000) { $pos += $dl } }
          if ($pos -lt 0) { $pos = 0 }; $pos = [math]::Round($pos)
        } catch { $pos = $null }
        $list += [ordered]@{ app = $s.SourceAppUserModelId; title = $p.Title; artist = $p.Artist; status = $status; positionMs = $pos; durationMs = $dur }
      } catch { }
    }
    $now = NowMs
    $sp = $null
    foreach ($x in $list) { if ($x.app -match $re -and $x.status -ne 'closed') { if ($null -eq $sp -or ($x.status -eq 'playing' -and $sp.status -ne 'playing')) { $sp = $x } } }
    $sig = if ($null -eq $sp) { 'none' } else { '{0}|{1}|{2}' -f $sp.title, $sp.artist, $sp.status }
    if ($sig -ne $prevSig) {
      $type = 'status'
      if ($sig -eq 'none') { $type = 'session-lost' }
      elseif ($prevSig -eq 'none' -or $prevSig -eq '<init>') { $type = 'session-appear' }
      elseif ($sp.status -eq $prevStatus) { $type = 'track' }
      Emit ([ordered]@{ t = $now; kind = 'change'; type = $type; from = $prevSig; to = $sig; spotify = $sp })
      $prevSig = $sig
    }
    if ($null -ne $sp -and $null -ne $sp.positionMs -and $null -ne $prevPos -and $sp.status -eq $prevStatus) {
      $expected = $prevPos; if ($sp.status -eq 'playing') { $expected += ($now - $prevPosAt) }
      $jump = $sp.positionMs - $expected
      if ([math]::Abs($jump) -gt 2500) { Emit ([ordered]@{ t = $now; kind = 'seek-jump'; direction = $(if ($jump -gt 0) { 'forward' } else { 'backward' }); fromMs = $prevPos; toMs = $sp.positionMs; jumpMs = [math]::Round($jump) }) }
    }
    if ($null -ne $sp) { $prevPos = $sp.positionMs; $prevPosAt = $now; $prevStatus = $sp.status } else { $prevPos = $null; $prevStatus = $null }
    if (($now - $lastSample) -ge 1000) { Emit ([ordered]@{ t = $now; kind = 'sample'; currentApp = $currentApp; sessions = $list }); $lastSample = $now }
  } catch { Emit ([ordered]@{ t = (NowMs); kind = 'observer-error'; message = [string]$_.Exception.Message }) }
  Start-Sleep -Milliseconds $PollMs
}
