param(
  [ValidateSet('Extract','Embed')]
  [string]$Mode = 'Extract',
  [switch]$Force
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$baselineDir = Join-Path $root 'source\recovery-baselines\R5.10.30-rc.7'
$baselinePath = Join-Path $baselineDir 'VINORYX_R5.10.30-rc.7_development.html'
$queuePath = Join-Path $baselineDir 'queue-alert.html'
$embeddedPattern = '(?s)/\* Embedded Queue Alert build [^*]+\*/.*?const encoded=''([^'']+)'''

if (-not (Test-Path -LiteralPath $baselinePath)) { throw "Missing recovery copy: $baselinePath" }
$manifestPath = Join-Path $root 'docs\SOURCE_INTEGRITY.json'
$manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
$expectedHash = if ($manifest.development_copy -and $manifest.development_copy.sha256) {
  $manifest.development_copy.sha256
} else {
  $manifest.html.sha256
}
$actualHash = (Get-FileHash -LiteralPath $baselinePath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actualHash -ne $expectedHash) { throw 'Recovery HTML hash differs from the verified manifest; refusing to extract or embed.' }
$baseline = [IO.File]::ReadAllText($baselinePath)
if ($baseline -match '(?i)<base\b[^>]*href\s*=\s*["'']https://vinoryx-owner-preview\.') {
  throw 'Development copy still points to the owner preview. Isolate that base URL before continuing.'
}
$payload = [regex]::Match($baseline, $embeddedPattern)
if (-not $payload.Success) { throw 'Expected one embedded Queue Alert payload in the recovery copy.' }

if ($Mode -eq 'Extract') {
  if ((Test-Path -LiteralPath $queuePath) -and -not $Force) {
    throw "Refusing to overwrite the extracted Queue Alert source. Use -Force only after preserving local edits."
  }
  $queueHtml = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($payload.Groups[1].Value))
  if ($queueHtml -notmatch '(?is)<title>Queue Alert</title>' -or $queueHtml -notmatch '(?is)<script\b') {
    throw 'Decoded payload did not match the expected Queue Alert HTML structure.'
  }
  [IO.File]::WriteAllText($queuePath, $queueHtml, (New-Object Text.UTF8Encoding($false)))
  Write-Host "Extracted embedded Queue Alert source: $queuePath"
  Write-Host "SHA-256: $((Get-FileHash -LiteralPath $queuePath -Algorithm SHA256).Hash.ToLowerInvariant())"
  return
}

if (-not (Test-Path -LiteralPath $queuePath)) { throw "Missing extracted Queue Alert source: $queuePath" }
$queueHtml = [IO.File]::ReadAllText($queuePath)
if ($queueHtml -notmatch '(?is)<title>Queue Alert</title>' -or $queueHtml -notmatch '(?is)<script\b') {
  throw 'Queue Alert source does not match the expected HTML structure.'
}
$encoded = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($queueHtml))
$start = $payload.Groups[1].Index
$length = $payload.Groups[1].Length
$updated = $baseline.Substring(0, $start) + $encoded + $baseline.Substring($start + $length)
$outputPath = Join-Path $baselineDir 'VINORYX_R5.10.30-rc.7_queue-dev.html'
if ((Test-Path -LiteralPath $outputPath) -and -not $Force) {
  throw "Refusing to overwrite the Queue Alert development build. Use -Force only after preserving local edits."
}

$temporaryPath = "$outputPath.tmp"
try {
  [IO.File]::WriteAllText($temporaryPath, $updated, (New-Object Text.UTF8Encoding($false)))
  $check = [IO.File]::ReadAllText($temporaryPath)
  $roundTrip = [regex]::Match($check, $embeddedPattern)
  if (-not $roundTrip.Success) { throw 'Generated build lost the embedded Queue Alert payload.' }
  $decoded = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($roundTrip.Groups[1].Value))
  if ($decoded -cne $queueHtml) { throw 'Generated Queue Alert payload does not match the extracted source.' }
  if (Test-Path -LiteralPath $outputPath) {
    [IO.File]::Replace($temporaryPath, $outputPath, $null)
  } else {
    Move-Item -LiteralPath $temporaryPath -Destination $outputPath
  }
} finally {
  if (Test-Path -LiteralPath $temporaryPath) { Remove-Item -LiteralPath $temporaryPath -Force }
}
Write-Host "Generated Queue Alert development build: $outputPath"
Write-Host "SHA-256: $((Get-FileHash -LiteralPath $outputPath -Algorithm SHA256).Hash.ToLowerInvariant())"
