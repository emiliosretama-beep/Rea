#!/usr/bin/env bash
# Descarga los archivos del escáner (no se guardan en git por su tamaño):
# onnxruntime-web 1.17.3 (MIT) y el modelo u2netp (Apache-2.0) convertido a JS.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p ort && tmp=$(mktemp -d)
(cd "$tmp" && npm pack onnxruntime-web@1.17.3 --silent >/dev/null && tar xzf onnxruntime-web-1.17.3.tgz)
cp "$tmp"/package/dist/{ort.wasm.min.js,ort-wasm-simd.wasm,ort-wasm.wasm} ort/
curl -fsSL -o "$tmp/u2netp.onnx" https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx
python3 - "$tmp/u2netp.onnx" <<'PY'
import base64,sys
b=open(sys.argv[1],'rb').read()
open('ort/u2netp-model.js','w').write('// U²-Net pequeño (u2netp, Apache-2.0), en base64 para servirlo como script.\nwindow.U2NETP_B64="'+base64.b64encode(b).decode()+'";\n')
PY
rm -rf "$tmp"; ls -la ort
