# Run after the authorized recovery repository has at least one reviewed commit.
param([string]$Destination = (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'VINORYX_Backups'))
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git is not installed or not on PATH.' }
& git -C "$root" rev-parse --is-inside-work-tree 1>$null
if ($LASTEXITCODE -ne 0) { throw 'No Git repository in the current workspace. Initialize only the authorized recovery workspace after reviewing its source and history.' }
$heads = & git -C "$root" show-ref 2>$null
if (-not $heads) { throw 'No commits or refs yet. A bundle cannot preserve a repository without history.' }
New-Item -ItemType Directory -Force -Path $Destination | Out-Null
$stamp=Get-Date -Format 'yyyyMMdd_HHmmss'
$file=Join-Path $Destination "VINORYX_git_all_$stamp.bundle"
& git -C "$root" bundle create "$file" --all
if ($LASTEXITCODE -ne 0) { throw 'Git bundle creation failed.' }
& git -C "$root" bundle verify "$file"
if ($LASTEXITCODE -ne 0) { throw 'Git bundle verify failed.' }
Write-Host "Verified Git history bundle: $file"
Write-Host 'Bundle stores COMMITTED Git refs/objects. Not uncommitted or ignored source, database, external assets or downloaded Git LFS payloads. Test clone separately.'
