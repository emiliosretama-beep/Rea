#!/bin/bash
# Acabado suave: respeta las partes bajas y altas de la actuación. pule_suave.sh entrada.wav salida.wav [graves_dB] [presencia_dB] [brillo_dB]   (48 kHz)
F="aresample=48000:resampler=swr:filter_size=64,highpass=f=65,equalizer=f=160:t=q:w=0.8:g=${3:-0},equalizer=f=3000:t=q:w=0.8:g=${4:-0},treble=g=${5:-0}:f=7000:w=0.6,acompressor=threshold=-14dB:ratio=1.5:attack=12:release=140"
I=$(ffmpeg -hide_banner -i "$1" -af "$F,ebur128" -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
ffmpeg -v error -y -i "$1" -af "$F,volume=$(python3 -c "print(-16-($I))")dB,alimiter=limit=0.84:level=false:attack=4:release=80,aresample=48000" -ac 1 "$2"
