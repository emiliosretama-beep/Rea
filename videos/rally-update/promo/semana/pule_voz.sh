#!/bin/bash
# Acabado de narrador: más cuerpo y brillo, volumen parejo. pule_voz.sh entrada.wav salida.wav [brillo_dB]   (48 kHz: nunca bajar la voz a 24 kHz)
B=${3:-3}
ffmpeg -v error -y -i "$1" -af "aresample=48000:resampler=swr:filter_size=64,highpass=f=70,equalizer=f=160:t=q:w=0.8:g=1.8,equalizer=f=420:t=q:w=1.2:g=-2,equalizer=f=3000:t=q:w=0.9:g=2.5,treble=g=$B:f=6500:w=0.6,aexciter=amount=1.0:drive=5:freq=5500:ceil=15000,deesser=i=0.35:m=0.5:f=0.5,acompressor=threshold=-22dB:ratio=3:attack=6:release=90:makeup=4dB,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=48000" -ac 1 "$2"
