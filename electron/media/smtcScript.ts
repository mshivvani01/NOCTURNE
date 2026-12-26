/**
 * Fixed, read-only PowerShell script that reads Windows System Media Transport Controls (SMTC) through the
 * built-in WinRT API (Windows.Media.Control, Windows 10 1809+). It is a constant: no user input is ever
 * interpolated except the parent process id, which is validated as a positive integer.
 *
 * It only READS metadata (title/artist/album/status/position). It never controls playback, never captures audio,
 * and never talks to the network. SMTC does not expose lyrics.
 *
 * 1.9.1: it reports EVERY session (capped) and the main process selects the Spotify one in testable TypeScript
 * (selectSession in mediaProtocol.ts), so an unrelated browser/video session can never be followed by accident.
 *
 * UNVERIFIED on real Windows: see docs/WINDOWS-VERIFICATION-1.9.1.md.
 */
import { MAX_SESSIONS } from './mediaProtocol';

/** The harness decodes -EncodedCommand and looks for this to tell NOCTURNE's helper from any other PowerShell. */
export const SMTC_HELPER_MARKER = 'NOCTURNE-SMTC-HELPER';

export function buildSmtcScript(parentPid: number): string {
  if (!Number.isInteger(parentPid) || parentPid <= 0) throw new Error('Invalid parent pid');
  return `
# NOCTURNE-SMTC-HELPER v1 (read-only; lets the Windows acceptance harness recognise this helper)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
function Await($op, [Type]$type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  if (-not $task.Wait(5000)) { throw 'timeout' }
  $task.Result
}
function Emit($o) { [Console]::Out.WriteLine(($o | ConvertTo-Json -Compress -Depth 4)); [Console]::Out.Flush() }
$parentPid = ${parentPid}
$mgrType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]
$propType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties]
$mgr = Await ($mgrType::RequestAsync()) $mgrType
$errors = 0
function Describe($s) {
  $p = Await ($s.TryGetMediaPropertiesAsync()) $propType
  $pb = $s.GetPlaybackInfo()
  $tl = $s.GetTimelineProperties()
  $status = ([string]$pb.PlaybackStatus).ToLowerInvariant()
  $pos = $null; $dur = $null
  try {
    $end = $tl.EndTime.TotalMilliseconds - $tl.StartTime.TotalMilliseconds
    if ($end -gt 0) { $dur = [math]::Round($end) }
    $pos = $tl.Position.TotalMilliseconds - $tl.StartTime.TotalMilliseconds
    if ($status -eq 'playing') {
      $delta = ([DateTimeOffset]::UtcNow - $tl.LastUpdatedTime).TotalMilliseconds
      # A default/never-set LastUpdatedTime would add decades; only extrapolate a sane, non-negative delta.
      if ($delta -gt 0 -and $delta -lt 21600000) { $pos += $delta }
    }
    if ($pos -lt 0) { $pos = 0 }
    if ($dur -ne $null -and $pos -gt $dur) { $pos = $dur }
    $pos = [math]::Round($pos)
  } catch { $pos = $null; $dur = $null }
  [ordered]@{ app = $s.SourceAppUserModelId; title = $p.Title; artist = $p.Artist; album = $p.AlbumTitle; status = $status; positionMs = $pos; durationMs = $dur }
}
while ($true) {
  if (-not (Get-Process -Id $parentPid -ErrorAction SilentlyContinue)) { exit 0 }
  try {
    $cur = $mgr.GetCurrentSession()
    $currentApp = if ($null -ne $cur) { $cur.SourceAppUserModelId } else { $null }
    $list = @()
    foreach ($s in @($mgr.GetSessions() | Select-Object -First ${MAX_SESSIONS})) {
      # One misbehaving session must not hide the others.
      try { $list += ,(Describe $s) } catch { }
    }
    Emit ([ordered]@{ v = 1; type = 'snapshot'; currentApp = $currentApp; sessions = $list })
    $errors = 0
  } catch {
    Emit ([ordered]@{ v = 1; type = 'error' })
    $errors++
    # A WinRT manager that keeps failing is replaced by exiting: the Node side restarts a fresh helper with backoff.
    if ($errors -ge 5) { exit 2 }
  }
  Start-Sleep -Milliseconds 1000
}
`;
}

/** UTF-16LE base64, the format powershell.exe -EncodedCommand expects. */
export function encodePowerShell(script: string): string {
  return Buffer.from(script, 'utf16le').toString('base64');
}
