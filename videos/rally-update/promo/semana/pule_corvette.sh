#!/bin/bash
# Acabado con el sonido del narrador del Corvette: menos grave y brillo suave (cuerpo +2.5, presencia -14.4, brillo -27). pule_corvette.sh entrada.wav salida.wav   (48 kHz)
ffmpeg -v error -y -i "$1" -af "aresample=48000:resampler=swr:filter_size=64,highpass=f=75,equalizer=f=150:t=q:w=0.7:g=${G:--5.5},equalizer=f=420:t=q:w=1.2:g=-0.5,equalizer=f=3000:t=q:w=0.8:g=${M:--1.5},treble=g=${T:--12}:f=6500:w=0.6,deesser=i=0.25:m=0.5:f=0.5,acompressor=threshold=-22dB:ratio=1.8:attack=8:release=110:makeup=2dB,loudnorm=I=-16:TP=-1.5:LRA=8,aresample=48000" -ac 1 "$2"
