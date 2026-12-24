#!/usr/bin/env bash
# Copies one page over README.md.
#   scripts/pick-page.sh          today's page (UTC); the same day always gives the same page
#   scripts/pick-page.sh diff     that page
# Edit pages/*.md, not README.md: the next switch overwrites README.md.
set -euo pipefail
cd "$(dirname "$0")/.."

pages=(notepad diff redpen sticky popups bsod)
start=20812 # 2026-12-25 in days since 1970-01-01: the day of the first page

page="${1:-}"
if [[ -z "$page" || "$page" == today ]]; then
  day=$(( ${NOW:-$(date +%s)} / 86400 ))
  page="${pages[$(( (day - start) % ${#pages[@]} ))]}"
fi

if [[ ! "$page" =~ ^[a-z]+$ || ! -f "pages/$page.md" ]]; then
  echo "No such page: $page" >&2
  exit 1
fi
cp "pages/$page.md" README.md
echo "$page"
