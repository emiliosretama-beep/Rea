#!/bin/bash
# bash video.sh <1|2|3> <trabajo> <tomas> <voces> <sonidos> <cancion>   COPILOTO=<clips del copiloto>   -> <trabajo>/w<n>/born-to-rally-promo.mp4
set -e; H=$(cd "$(dirname "$0")" && pwd); V=$1; W=$2/w$V; PYV=${PYV:-python3}; export GUION=$H/guion$V.json; rm -f $W/parte_*; mkdir -p $W
$PYV $H/../voz.py $W $4 > /dev/null; node $H/../textos.cjs $W; $PYV $H/../audio.py $W $5 --pista $6 140.04 12.02; $PYV $H/../render.py $W $3
