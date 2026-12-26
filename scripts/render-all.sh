#!/usr/bin/env bash
# Render every composition to out/<id>.mp4
set -u
B=${REMOTION_BROWSER:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
for id in "$@"; do
  start=$(date +%s)
  if npx remotion render "$id" "out/$id.mp4" --browser-executable="$B" --concurrency=4 --log=error; then
    echo "OK   $id  $(( $(date +%s) - start ))s"
  else
    echo "FAIL $id"
  fi
done
