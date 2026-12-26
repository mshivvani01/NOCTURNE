param([string]$ReleaseDir = '.\release')
$ErrorActionPreference = 'Stop'
Write-Host 'NOCTURNE 6.1.1 Public Beta: local verification only'
$names = @('NOCTURNE-Setup-6.1.1.exe', 'NOCTURNE-6.1.1-Portable.exe')
foreach ($name in $names) {
  $file = Join-Path $ReleaseDir $name
  if (Test-Path $file) { Get-FileHash $file -Algorithm SHA256 } else { Write-Warning "Missing: $file" }
}
Write-Host 'Compare hashes to the official release manifest. Manual Spotify/Desktop acceptance is required: see docs/PUBLIC-BETA-6.1.1.md.'
