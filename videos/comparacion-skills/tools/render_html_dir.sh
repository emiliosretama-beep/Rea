#!/usr/bin/env bash
# usage: render_html_dir.sh <dir with render.cjs> <audio.wav> <out.mp4>   (2 browsers in parallel = concurrency 2, then repair)
set -euo pipefail
DIR=$(realpath "$1"); AUD=$(realpath "$2"); OUT=$(realpath -m "$3"); ROOT=$(cd "$(dirname "$0")/.." && pwd)
export NODE_PATH=/opt/node-tools/node_modules; cd "$DIR"
WORK=/tmp/claude-0/s/907206445809/scratchpad/frames_html_$(basename "$DIR")
if [ -z "${SKIP_RENDER:-}" ]; then rm -rf "$WORK"; mkdir -p "$WORK"; node render.cjs 0 599 "$WORK" & node render.cjs 600 1199 "$WORK" & wait; fi
PAT="$WORK/f%04d.jpg"
for pass in 1 2 3; do
  BAD=$( (python3 "$ROOT/tools/detect_tiles.py" "$PAT"; echo; python3 "$ROOT/tools/detect_spikes_seq.py" "$PAT") | tr ',' '\n' | grep -v '^$' | sort -nu | paste -sd, -)
  [ -z "$BAD" ] && break
  echo "pass $pass: repairing $BAD"
  SECS=$(python3 -c "print(','.join(str(int(x)/30) for x in '$BAD'.split(',')))")
  node render.cjs 0 0 "$WORK" "$SECS"
done
ffmpeg -v error -y -framerate 30 -i "$PAT" -i "$AUD" -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
echo "done $OUT"
