#!/bin/bash
# De 2160 px a la medida de Instagram (1080), con el mejor filtro y color completo. exporta.sh <hd> <salida> [filtro]
cd "$1" && find . -name '*.png' | sed 's#^\./##' | grep "${3:-.}" | OUT="$2" xargs -P4 -I{} sh -c 'o="$OUT/$(echo {} | sed s/.png/.jpg/)"; mkdir -p "$(dirname "$o")"; convert "{}" -filter Lanczos -resize 50% -unsharp 0x0.6+0.5+0.01 -colorspace sRGB -sampling-factor 4:4:4 -quality 95 "$o"'
