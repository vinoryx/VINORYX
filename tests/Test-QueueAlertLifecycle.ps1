$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$baselineDir = Join-Path $root 'source\recovery-baselines\R5.10.30-rc.7'
$baselinePath = Join-Path $baselineDir 'VINORYX_R5.10.30-rc.7_development.html'
$queuePath = Join-Path $baselineDir 'queue-alert.html'

foreach ($path in @($baselinePath, $queuePath)) {
  if (-not (Test-Path -LiteralPath $path)) { throw "Required recovery source is missing: $path" }
}

$baseline = [IO.File]::ReadAllText($baselinePath)
$queue = [IO.File]::ReadAllText($queuePath)
$manifest = Get-Content -LiteralPath (Join-Path $root 'docs\SOURCE_INTEGRITY.json') -Raw | ConvertFrom-Json
$workingHash = (Get-FileHash -LiteralPath $queuePath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($workingHash -ne $manifest.queue_alert_working_copy.sha256) {
  throw 'PASS failed: current Queue Alert source matches its reviewed working hash'
}
Write-Host 'PASS: current Queue Alert source matches its reviewed working hash'
$expectedHash = if ($manifest.development_copy -and $manifest.development_copy.sha256) {
  $manifest.development_copy.sha256
} else {
  $manifest.html.sha256
}
if ((Get-FileHash -LiteralPath $baselinePath -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expectedHash) {
  throw 'PASS failed: recovery HTML matches its reviewed source hash'
}
Write-Host 'PASS: recovery HTML matches its reviewed source hash'
if ($baseline -match '(?i)<base\b[^>]*href\s*=\s*["'']https://vinoryx-owner-preview\.') {
  throw 'PASS failed: development copy must not target the owner preview'
}
Write-Host 'PASS: development copy does not target the owner preview'

$payload = [regex]::Match($baseline, '(?s)/\* Embedded Queue Alert build [^*]+\*/.*?const encoded=''([^'']+)''')
if (-not $payload.Success) { throw 'PASS failed: embedded Queue Alert payload exists' }
$originalEmbedded = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($payload.Groups[1].Value))
$sha = [Security.Cryptography.SHA256]::Create()
try {
  $originalEmbeddedHash = [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($originalEmbedded))).Replace('-','').ToLowerInvariant()
} finally {
  $sha.Dispose()
}
if ($originalEmbeddedHash -ne $manifest.embedded_queue_alert.sha256) {
  throw 'PASS failed: original embedded Queue Alert matches its recorded source hash'
}
Write-Host 'PASS: original embedded Queue Alert matches its recorded source hash'

$queueDevPath = Join-Path $baselineDir 'VINORYX_R5.10.30-rc.7_queue-dev.html'
if (-not (Test-Path -LiteralPath $queueDevPath)) { throw 'PASS failed: generated Queue Alert development build exists' }
if ((Get-FileHash -LiteralPath $queueDevPath -Algorithm SHA256).Hash.ToLowerInvariant() -ne $manifest.queue_alert_development_build.sha256) {
  throw 'PASS failed: generated Queue Alert development build matches its reviewed hash'
}
Write-Host 'PASS: generated Queue Alert development build matches its reviewed hash'
$queueDev = [IO.File]::ReadAllText($queueDevPath)
$queuePayload = [regex]::Match($queueDev, '(?s)/\* Embedded Queue Alert build [^*]+\*/.*?const encoded=''([^'']+)''')
if (-not $queuePayload.Success) { throw 'PASS failed: generated build contains an embedded Queue Alert payload' }
$embeddedWorking = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($queuePayload.Groups[1].Value))
if ($embeddedWorking -cne $queue) { throw 'PASS failed: generated build embeds the current Queue Alert working source exactly' }
Write-Host 'PASS: generated build embeds the current Queue Alert working source exactly'

$script = [regex]::Match($queue, '(?is)<script\b[^>]*>(.*?)</script\s*>').Groups[1].Value
$ack = [regex]::Match($script, '(?is)function acknowledge\(\)\s*\{(?<body>.*?)\n\s*\}')
if (-not $ack.Success) { throw 'PASS failed: Queue Alert acknowledgment handler exists' }
if ($ack.Groups['body'].Value -match '(?i)session\.(pause|stop)\s*\(|dispatcher\.cancelPending\s*\(') {
  throw 'PASS failed: acknowledgment must not pause monitoring or cancel future alerts'
}
if ($ack.Groups['body'].Value -notmatch 'stopChime\s*\(') { throw 'PASS failed: acknowledgment stops only the current sound' }
Write-Host 'PASS: acknowledgment stops current sound without pausing monitoring'

if ($script -notmatch '(?is)setInterval\s*\(\s*\(\)\s*=>\s*\{\s*try\s*\{\s*tick\s*\(\s*\)') {
  throw 'PASS failed: capture sampling remains scheduled independently of alert delivery'
}
if ($script -notmatch '(?is)session\.sample\s*\(\s*frame\.data') {
  throw 'PASS failed: watcher continues sampling frames after event delivery'
}
if ($script -notmatch '(?is)dispatcher\.publish\s*\(\s*preparePhoneEvent') {
  throw 'PASS failed: detections are dispatched without replacing the sampling loop'
}
Write-Host 'PASS: sampling loop and output dispatch remain separate'

$frameTimer = [regex]::Match($script, '(?is)setInterval\(\s*\(\)\s*=>\s*\{\s*try\s*\{\s*tick\(\);\s*\}\s*catch\s*\(error\)\s*\{(?<body>.*?)\}\s*\}\s*,\s*100\s*\)')
if (-not $frameTimer.Success) { throw 'PASS failed: frame-processing errors are handled in the sampling timer' }
$errorHandler = $frameTimer.Groups['body'].Value
if ($errorHandler -notmatch 'lastFrameErrorLogAt' -or $errorHandler -notmatch '(?i)error\?\.name' -or $errorHandler -notmatch '5000' -or $errorHandler -notmatch 'log\s*\(') {
  throw 'PASS failed: frame-processing diagnostics are rate-limited and identify the error type'
}
if ($errorHandler -match '(?i)error\.(message|stack)') {
  throw 'PASS failed: diagnostics must not persist raw exception messages or stacks'
}
Write-Host 'PASS: frame-processing diagnostics are rate-limited and omit raw exception details'

$managerBlocks = [regex]::Matches($baseline, '(?is)<script\b[^>]*>(.*?)</script\s*>')
$minimize = $null
foreach ($block in $managerBlocks) {
  if ($block.Groups[1].Value -match 'function minimizeWorkspace') { $minimize = $block.Groups[1].Value; break }
}
if (-not $minimize) { throw 'PASS failed: manager minimize handler exists' }
$minimizeMatch = [regex]::Match($minimize, '(?is)function minimizeWorkspace\(view\)\s*\{(?<body>.*?)\n\s*\}\s*function choosePanel')
if (-not $minimizeMatch.Success) { throw 'PASS failed: manager minimize handler is readable' }
$minimizeBody = $minimizeMatch.Groups['body'].Value
if ($minimizeBody -notmatch 'vinoryx-queue-compact' -or $minimizeBody -match '(?i)iframe\.remove\s*\(|view\.iframe(?:\.srcdoc|\s*=\s*null)|\.getTracks\s*\(') {
  throw 'PASS failed: minimize retains the embedded watcher instead of unloading its frame'
}
Write-Host 'PASS: manager minimize compacts the retained Queue Alert frame'

Write-Host 'Static source assertions only. Browser capture, PC audio, notifications, and physical-device behavior remain untested.'
