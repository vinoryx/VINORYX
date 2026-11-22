# Local-only integrity check; does NOT call GitHub or the network.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$manifestPath = Join-Path $root 'docs\SOURCE_INTEGRITY.json'
if (-not (Test-Path -LiteralPath $manifestPath)) { throw "Missing manifest: $manifestPath" }
$manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
Write-Host "VINORYX workspace: $root"
$allValid = $true
foreach ($key in @('archive','html')) {
  $item = $manifest.$key
  $relative = $item.path.Replace('/', [IO.Path]::DirectorySeparatorChar)
  $file = Join-Path $root $relative
  if (-not (Test-Path -LiteralPath $file)) { Write-Warning "MISSING $relative"; $allValid = $false; continue }
  $actual = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant()
  $size = (Get-Item -LiteralPath $file).Length
  if ($actual -ne $item.sha256 -or $size -ne [long]$item.size_bytes) { Write-Warning "CHECKSUM MISMATCH: $relative"; $allValid = $false }
  else { Write-Host "PASS  $relative ($size bytes)" }
}
if (Test-Path -LiteralPath (Join-Path $root '.git')) {
  Write-Host 'Git repository detected. Inspect its current history and status before changing branches.'
  if (Get-Command git -ErrorAction SilentlyContinue) { & git -C "$root" status --short }
} else {
  Write-Host 'No .git directory in this recovery workspace. The owner has authorized a new recovery repository after source/privacy review.'
}
if (-not $allValid) { throw 'Integrity check failed. Do not edit or overwrite the source archive.' }
Write-Host 'Checksums verified. This does NOT prove the export is the complete/current live source.'
