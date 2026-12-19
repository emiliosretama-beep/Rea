#!/usr/bin/env bash
# usage: render_remotion_dir.sh <projectDir> <entry> <CompositionId> <out.mp4>
# Renders frames with --concurrency=2, re-renders tiled/glitched frames with concurrency 1, then encodes with the composition's audio.
set -euo pipefail
DIR=$(realpath "$1"); ENTRY=$2; COMP=$3; OUT=$(realpath -m "$4"); ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$DIR"; WORK=/tmp/claude-0/s/907206445809/scratchpad/frames_dir_$COMP
if [ -z "${SKIP_RENDER:-}" ]; then rm -rf "$WORK"; mkdir -p "$WORK"
  npx remotion render "$ENTRY" "$COMP" "$WORK/seq" --sequence --image-format=jpeg --jpeg-quality=92 --concurrency=2 --log=error; fi
FILES=("$WORK"/seq/element-*.jpeg); FIRST=$(basename "${FILES[0]}"); N=${FIRST#element-}; N=${N%.jpeg}; DIG=${#N}
PAT="$WORK/seq/element-%0${DIG}d.jpeg"
for pass in 1 2 3; do
  BAD=$(python3 "$ROOT/tools/detect_tiles.py" "$PAT")
  SP=$(python3 "$ROOT/tools/detect_spikes_seq.py" "$PAT"); BAD=$(echo "$BAD,$SP" | tr ',' '\n' | grep -v '^$' | sort -nu | paste -sd, -)
  if [ "$pass" = 1 ] && [ -n "${EXTRA_FRAMES:-}" ]; then BAD="${BAD:+$BAD,}$EXTRA_FRAMES"; fi
  [ -z "$BAD" ] && break
  echo "pass $pass: repairing frames $BAD"
  rm -rf "$WORK/fix"; npx remotion render "$ENTRY" "$COMP" "$WORK/fix" --frames="$BAD" --image-format=jpeg --jpeg-quality=92 --concurrency=1 --log=error
  for f in "$WORK"/fix/element-*.jpeg; do n=$(basename "$f" | sed -E 's/element-0*([0-9]+)\.jpeg/\1/'); [ -z "$n" ] && n=0; cp "$f" "$(printf "$PAT" "$n")"; done
done
npx remotion render "$ENTRY" "$COMP" "$WORK/audio.wav" --codec=wav --log=error
ffmpeg -v error -y -framerate 30 -start_number 0 -i "$PAT" -i "$WORK/audio.wav" -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
echo "done $OUT"
