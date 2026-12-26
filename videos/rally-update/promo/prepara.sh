#!/usr/bin/env bash
# Deja un contenedor nuevo listo para los videos de Born to Rally. Se puede correr varias veces.
#   bash videos/rally-update/promo/prepara.sh          (usa VIDEOS_TMP, por defecto /home/user/videos-tmp)
set -uo pipefail
AQUI=$(cd "$(dirname "$0")" && pwd); T=${VIDEOS_TMP:-/home/user/videos-tmp}; export VIDEOS_TMP=$T; mkdir -p "$T"/{sfx,musica,whisper/ctc}
[ -n "${SIN_SETUP:-}" ] || bash "$AQUI/../../setup.sh" | grep "^==" ; PY=/home/user/artemnovitckii/claude-animation-skills/kit/.venv/bin/python
echo "== efectos y música (solo links: no subir los archivos al repo)"
python3 - "$AQUI/sonidos.json" "$T" <<'PY'
import json,sys,os,subprocess,concurrent.futures as cf
d=json.load(open(sys.argv[1])); T=sys.argv[2]; L=[(f'{T}/sfx/{k}',u) for k,u in d['efectos'].items()]+[(f'{T}/musica/{k}',u) for k,u in d['cancion'].items()]
def b(x): 
    f,u=x
    if not os.path.exists(f) or os.path.getsize(f)<2000: subprocess.run(['curl','-sL','--max-time','60','-A','Mozilla/5.0','-o',f,u])
    return os.path.basename(f) if not os.path.exists(f) or os.path.getsize(f)<2000 else None
with cf.ThreadPoolExecutor(6) as e: m=[x for x in e.map(b,L) if x]
print(len(L)-len(m),'de',len(L),'listos',('FALTAN '+str(m)) if m else '')
PY
echo "== oídos en español (reconocedores)"; G=https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models
ls -d "$T"/whisper/ctc/sherpa-onnx-nemo*/ >/dev/null 2>&1 || curl -sL "$G/sherpa-onnx-nemo-fast-conformer-ctc-en-de-es-fr-14288-int8.tar.bz2" | tar xj -C "$T/whisper/ctc"
[ -d "$T/whisper/sherpa-onnx-whisper-small" ] || curl -sL "$G/sherpa-onnx-whisper-small.tar.bz2" | tar xj -C "$T/whisper"
echo "== medidores de voz"; $PY -c "import parselmouth,pyloudnorm,cv2" 2>/dev/null || $PY -m pip install -q praat-parselmouth pyloudnorm opencv-python-headless
echo "== juego (solo lectura, para grabar tomas): clonar emiliosretama-beep/Rally en /home/user/emiliosretama-beep/rally (add_repo si hace falta)"; ls /home/user/emiliosretama-beep/rally/index.html 2>/dev/null
echo "== listo. Exporta: VIDEOS_TMP=$T"
