# Local-only snapshot of reviewed workspace files. DOES NOT back up the live database or Git history.
param([string]$Destination = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'VINORYX_Backups'))
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if ($Destination.TrimEnd('\').StartsWith($root.TrimEnd('\') + '\',[StringComparison]::OrdinalIgnoreCase)) { throw 'Destination must be outside the VINORYX workspace.' }
New-Item -ItemType Directory -Force -Path $Destination | Out-Null
$stamp=Get-Date -Format 'yyyyMMdd_HHmmss'
$stage=Join-Path $Destination "VINORYX_snapshot_stage_$stamp"
New-Item -ItemType Directory -Force -Path $stage | Out-Null
try {
 foreach ($name in @(
  'README.md','README_START_HERE.md','AGENTS.md','CHANGELOG.md','NOTICE_PRIVATE_SOURCE.md',
  '.gitignore','.gitattributes','docs','prompts','scripts','.github','source','tests','assets','releases','archives','handoff'
 )) {
  $source=Join-Path $root $name
  if (Test-Path -LiteralPath $source) { Copy-Item -LiteralPath $source -Destination $stage -Recurse -Force }
 }
 $target=Join-Path $Destination "VINORYX_snapshot_$stamp.zip"
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 [System.IO.Compression.ZipFile]::CreateFromDirectory($stage, $target, [System.IO.Compression.CompressionLevel]::Optimal, $false)
 $hash=(Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant()
 Write-Host "Local backup created: $target"
 Write-Host "SHA-256: $hash"
 Write-Host 'Copy this to a SECOND personal drive or encrypted independent location. A same-computer snapshot is not independent protection.'
 Write-Host 'This local snapshot includes quarantined archives and handoff material. Do not upload it. It excludes backups, Git history, production data, and hosting credentials.'
} finally {
 if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Force -Recurse }
}
