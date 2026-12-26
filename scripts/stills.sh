#!/usr/bin/env bash
# Render a few frames of one composition side by side: scripts/stills.sh <CompId> <frames...>
set -e
B=${REMOTION_BROWSER:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
id=$1; shift; ins=(); n=0
for f in "$@"; do npx remotion still "$id" "out/_s$f.png" --frame="$f" --browser-executable="$B" --log=error; ins+=(-i "out/_s$f.png"); n=$((n+1)); done
ffmpeg -v error -y "${ins[@]}" -filter_complex "hstack=$n,scale=$((n*400)):-1" "out/${id}-sheet.png"
rm -f out/_s*.png
