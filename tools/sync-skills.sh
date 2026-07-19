#!/usr/bin/env bash
# Sync Claude skills between this repo (.claude/skills, canonical) and ~/.claude/skills.
#   tools/sync-skills.sh status|pull|push [--dry-run]
# pull: repo -> local (refresh machine). push: local -> repo working tree (import).
set -euo pipefail

MODE="${1:-status}"
DRY=""
[[ "${2:-}" == "--dry-run" ]] && DRY="--dry-run"
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO_SKILLS="$REPO_ROOT/.claude/skills"
LOCAL_SKILLS="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}"
SKILLS=(story-map story-scroll story-common)

[[ -d "$REPO_SKILLS" ]] || { echo "Not a Story-Map-Visuals clone: $REPO_SKILLS missing" >&2; exit 1; }
mkdir -p "$LOCAL_SKILLS"

sync_dir() { # from to
  [[ -d "$1" ]] || { echo "  (skip — source missing: $1)"; return; }
  mkdir -p "$2"
  rsync -a --delete $DRY --itemize-changes --exclude .git --exclude node_modules "$1/" "$2/" | sed 's/^/  /' || true
}

for s in "${SKILLS[@]}"; do
  echo "== $s =="
  case "$MODE" in
    status)
      echo " repo -> local would copy:";  rsync -a --delete --dry-run --itemize-changes "$REPO_SKILLS/$s/" "$LOCAL_SKILLS/$s/" 2>/dev/null | sed 's/^/  /' || true
      echo " local -> repo would copy:";  rsync -a --delete --dry-run --itemize-changes "$LOCAL_SKILLS/$s/" "$REPO_SKILLS/$s/" 2>/dev/null | sed 's/^/  /' || true
      ;;
    pull) sync_dir "$REPO_SKILLS/$s" "$LOCAL_SKILLS/$s" ;;
    push) sync_dir "$LOCAL_SKILLS/$s" "$REPO_SKILLS/$s" ;;
    *) echo "usage: $0 status|pull|push [--dry-run]" >&2; exit 1 ;;
  esac
done

if [[ "$MODE" == "push" && -z "$DRY" ]]; then
  echo
  echo "Local skills copied into the repo working tree."
  echo "Review and commit:  git status; git diff; git add .claude/skills; git commit"
fi
