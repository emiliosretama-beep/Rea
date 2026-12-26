#!/bin/bash
# Solo volumen y, si hace falta, un toque de graves. Nada más: cada proceso de más la hace sonar artificial. suave.sh entrada.wav salida.mp3 [graves_dB] [claridad_dB]
F="aresample=48000,equalizer=f=115:t=q:w=0.9:g=${3:-0},equalizer=f=2900:t=q:w=0.8:g=${4:-0}"; I=$(ffmpeg -hide_banner -i "$1" -af "$F,ebur128" -f null - 2>&1 | awk '/ I:/{v=$2} END{print v}')
ffmpeg -v error -y -i "$1" -af "$F,volume=$(python3 -c "print(-17-($I))")dB,alimiter=limit=0.89:level=false" -b:a 192k "$2"
