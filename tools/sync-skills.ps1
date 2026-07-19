<#
.SYNOPSIS
  Sync the story skills between the live ~/.claude/skills and this repo's .claude/skills.

.DESCRIPTION
  push : live ~/.claude/skills  ->  repo .claude/skills   (then git commit/push the repo)
  pull : repo .claude/skills    ->  live ~/.claude/skills

  Mirrors each skill folder (robocopy /MIR), so deletions propagate.
  After a push, review `git status` before committing.
#>
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('push', 'pull')]
    [string]$Mode
)

$Skills     = @('story-map', 'story-scroll')
$RepoSkills = Join-Path (Split-Path $PSScriptRoot -Parent) '.claude\skills'
$LiveSkills = Join-Path $env:USERPROFILE '.claude\skills'

foreach ($skill in $Skills) {
    if ($Mode -eq 'push') {
        $src = Join-Path $LiveSkills $skill
        $dst = Join-Path $RepoSkills $skill
    } else {
        $src = Join-Path $RepoSkills $skill
        $dst = Join-Path $LiveSkills $skill
    }
    if (-not (Test-Path $src)) {
        Write-Warning "$skill : source missing ($src) - skipped"
        continue
    }
    robocopy $src $dst /MIR /NJH /NJS /NDL /NFL /NP | Out-Null
    if ($LASTEXITCODE -ge 8) {
        Write-Error "$skill : robocopy failed (exit $LASTEXITCODE)"
        exit 1
    }
    Write-Output "$skill : $Mode ok ($src -> $dst)"
}
exit 0
