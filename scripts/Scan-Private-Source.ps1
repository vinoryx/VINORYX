# LOCAL-ONLY heuristic scan of development files. Prints filenames and counts, never values.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$excluded = '\\(archives|backups|handoff|private_inbox|private_backups|node_modules|\.git)\\'
$extensions = @('.html','.js','.json','.txt','.md','.env','.css','.ps1','.yml','.yaml','.csv')
$files = Get-ChildItem -LiteralPath $root -Recurse -File | Where-Object {
  $_.Extension.ToLowerInvariant() -in $extensions -and
    $_.FullName -notmatch $excluded
}
if (-not $files) { throw "No development text files found under: $root" }
$rules = [ordered]@{
 'Potential PEM private key' = '-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'
 'Potential GitHub token' = '(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})'
 'Potential Google API key' = 'AIza[A-Za-z0-9_-]{30,}'
 'Potential OpenAI key' = 'sk-(?:proj-)?[A-Za-z0-9_-]{20,}'
 'Potential AWS access key' = 'AKIA[0-9A-Z]{16}'
 'Potential Stripe live secret' = 'sk_live_[0-9A-Za-z]{16,}'
 'Email-like personal data' = '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}'
 'US phone-like personal data' = '(?<!\d)(?:\+?1\D?)?\(?\d{3}\)?[-. ]?\d{3}[-. ]?\d{4}(?!\d)'
}
foreach ($f in $files) {
 $relative = $f.FullName.Substring($root.Length).TrimStart('\')
 $value=[IO.File]::ReadAllText($f.FullName)
 foreach ($key in $rules.Keys) {
   $n=[regex]::Matches($value,$rules[$key]).Count
   if ($n -gt 0) { Write-Warning "$key : $n match(es) in $relative - review locally" }
 }
}
Write-Host "Scanned $($files.Count) development text files locally; archives, backups, handoff and Git data were excluded."
Write-Host 'NOTE: This is a limited pattern check. Zero matches does NOT prove source safety. Review fixtures, personal/customer/employee data, licensing, embedded assets, URLs and third-party scripts before staging.'
