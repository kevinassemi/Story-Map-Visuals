# Sync Claude skills between this repo (.claude/skills, canonical) and the
# machine-local skills dir (%USERPROFILE%\.claude\skills).
#
#   .\tools\sync-skills.ps1 -Mode status          # what differs, per skill
#   .\tools\sync-skills.ps1 -Mode pull            # repo  -> local   (normal refresh)
#   .\tools\sync-skills.ps1 -Mode push            # local -> repo    (import/contribute)
#   ... -DryRun                                   # show what would copy, copy nothing
#
# push only touches the git WORKING TREE — review with `git diff` and commit yourself.

param(
  [Parameter(Mandatory = $true)][ValidateSet('pull', 'push', 'status')] [string]$Mode,
  [string]$RepoRoot = (Split-Path $PSScriptRoot -Parent),
  [string]$SkillsDir = (Join-Path $env:USERPROFILE '.claude\skills'),
  [string[]]$Skills = @('story-map', 'story-scroll', 'story-common'),
  [switch]$DryRun
)

$repoSkills = Join-Path $RepoRoot '.claude\skills'
if (-not (Test-Path $repoSkills)) { Write-Error "Not a Story-Map-Visuals clone: $repoSkills missing"; exit 1 }
New-Item -ItemType Directory -Force -Path $SkillsDir | Out-Null

function Invoke-Robo([string]$From, [string]$To, [switch]$ListOnly) {
  if (-not (Test-Path $From)) { Write-Host "  (skip — source missing: $From)"; return }
  $flags = @('/MIR', '/NJH', '/NJS', '/NP', '/NDL', '/XD', '.git', 'node_modules')
  if ($ListOnly) { $flags += '/L' }
  robocopy $From $To @flags | Where-Object { $_.Trim() } | ForEach-Object { Write-Host "  $_" }
  if ($LASTEXITCODE -ge 8) { Write-Error "robocopy failed ($LASTEXITCODE) for $From -> $To"; exit 1 }
  $global:LASTEXITCODE = 0   # robocopy 0-7 all mean success
}

foreach ($s in $Skills) {
  $repoPath = Join-Path $repoSkills $s
  $localPath = Join-Path $SkillsDir $s
  Write-Host "== $s =="
  switch ($Mode) {
    'status' {
      Write-Host " repo -> local would copy:"
      Invoke-Robo $repoPath $localPath -ListOnly
      Write-Host " local -> repo would copy:"
      Invoke-Robo $localPath $repoPath -ListOnly
    }
    'pull' { Invoke-Robo $repoPath $localPath -ListOnly:$DryRun }
    'push' { Invoke-Robo $localPath $repoPath -ListOnly:$DryRun }
  }
}

if ($Mode -eq 'push' -and -not $DryRun) {
  Write-Host "`nLocal skills copied into the repo working tree."
  Write-Host "Review and commit:  git status; git diff; git add .claude/skills; git commit"
}
