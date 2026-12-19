#!/usr/bin/env bash
# V3: render F_charlie (HTML + three.js, window.seek) with 2 parallel browsers (= concurrency 2), repair tiled frames, encode with the coded score.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); OUT=$(realpath -m "$1"); cd "$ROOT/F_charlie"
export NODE_PATH=/opt/node-tools/node_modules
WORK=/tmp/claude-0/s/907206445809/scratchpad/frames_charlie
if [ -z "${SKIP_RENDER:-}" ]; then rm -rf "$WORK"; mkdir -p "$WORK"; node render.cjs 0 600 "$WORK" & node render.cjs 600 1200 "$WORK" & wait; fi
PAT="$WORK/f%04d.jpg"
for pass in 1 2 3; do
  BAD=$(python3 "$ROOT/tools/detect_tiles.py" "$PAT"); [ -z "$BAD" ] && break
  echo "pass $pass: repairing $BAD"
  SECS=$(python3 -c "print(','.join(str(int(x)/30) for x in '$BAD'.split(',')))")
  node render.cjs 0 0 "$WORK" "$SECS"
done
ffmpeg -v error -y -framerate 30 -i "$PAT" -i music_charlie.wav -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
echo "done $OUT"
