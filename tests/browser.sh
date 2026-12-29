#!/usr/bin/env bash
set -euo pipefail
mkdir -p screenshots
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -R css js tests "$tmp/"
sed 's|</body>|<script src="tests/browser.js"></script></body>|' index.html > "$tmp/index.html"
for mode in desktop mobile; do
  size=1440,1320
  query=dark
  if [[ "$mode" == mobile ]]; then size=390,1600; query=light; fi
  args=(--headless --disable-gpu --no-first-run --user-data-dir="$tmp/profile-$mode" --window-size="$size" --virtual-time-budget=3000)
  page="file://$tmp/index.html?$query"
  google-chrome "${args[@]}" --dump-dom "$page" > "$tmp/result"
  grep -q 'data-check="passed"' "$tmp/result" || { grep '<body' "$tmp/result"; exit 1; }
  google-chrome "${args[@]}" --screenshot="$PWD/screenshots/$mode.png" "$page"
done
