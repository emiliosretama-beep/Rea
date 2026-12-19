#!/usr/bin/env bash
# Render a Remotion composition with --concurrency=2, then repair frames that Chrome captured as a 3x3 tile grid
# (glitch seen only with concurrency 2 in this container) by re-rendering just those frames with concurrency 1.
# usage: render_remotion.sh <CompositionId> <out.mp4> [--no-audio]
set -euo pipefail
COMP=$1; OUT=$(realpath -m "$2"); NOAUDIO=${3:-}
ROOT=$(cd "$(dirname "$0")/.." && pwd); cd "$ROOT/E_plane"
WORK=/tmp/claude-0/s/907206445809/scratchpad/frames_$COMP
if [ -z "${SKIP_RENDER:-}" ]; then rm -rf "$WORK"; mkdir -p "$WORK"
  npx remotion render "$COMP" "$WORK/seq" --sequence --image-format=jpeg --jpeg-quality=92 --concurrency=2 --log=error; fi
FILES=("$WORK"/seq/element-*.jpeg); FIRST=$(basename "${FILES[0]}"); N=${FIRST#element-}; N=${N%.jpeg}; DIG=${#N}
PAT="$WORK/seq/element-%0${DIG}d.jpeg"
for pass in 1 2 3; do
  BAD=$(python3 "$ROOT/tools/detect_tiles.py" "$PAT")
  if [ "$pass" = 1 ] && [ -n "${EXTRA_FRAMES:-}" ]; then BAD="${BAD:+$BAD,}$EXTRA_FRAMES"; fi
  [ -z "$BAD" ] && break
  echo "pass $pass: repairing frames $BAD"
  rm -rf "$WORK/fix"; npx remotion render "$COMP" "$WORK/fix" --frames="$BAD" --image-format=jpeg --jpeg-quality=92 --concurrency=1 --log=error
  for f in "$WORK"/fix/element-*.jpeg; do n=$(basename "$f" | sed -E 's/element-0*([0-9]+)\.jpeg/\1/'); cp "$f" "$(printf "$PAT" "$n")"; done
done
if [ "$NOAUDIO" = "--no-audio" ]; then
  ffmpeg -v error -y -framerate 30 -start_number 0 -i "$PAT" -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -movflags +faststart "$OUT"
else
  npx remotion render "$COMP" "$WORK/audio.wav" --codec=wav --log=error
  ffmpeg -v error -y -framerate 30 -start_number 0 -i "$PAT" -i "$WORK/audio.wav" -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
fi
echo "done $OUT"; python3 "$ROOT/tools/detect_tiles.py" "$OUT" >/dev/null
