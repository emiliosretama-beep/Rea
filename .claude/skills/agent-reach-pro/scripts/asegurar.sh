#!/usr/bin/env bash
# Deja Agent Reach listo en esta máquina. Idempotente: si ya está, solo lo reporta.
# Instala SIEMPRE desde el release oficial de GitHub (el paquete "agent-reach" de PyPI NO es este proyecto).
# Para fijar una versión: AGENT_REACH_URL="https://github.com/Panniantong/Agent-Reach/releases/download/<tag>/agent-reach.zip"
# Salidas: LISTO / INSTALADO (0) · ERROR (2 uv, 3 instalación, 4 PATH). El detalle del fallo queda en el log.
set -u
export PATH="$HOME/.local/bin:$HOME/.cargo/bin:$PATH"
URL="${AGENT_REACH_URL:-https://github.com/Panniantong/Agent-Reach/releases/latest/download/agent-reach.zip}"
LOG="${TMPDIR:-/tmp}/agent-reach-instalacion.log"
: > "$LOG"

FORCE=""
if command -v agent-reach >/dev/null 2>&1; then
  v=$(agent-reach version 2>/dev/null)
  case "$v" in
    \{*) echo "LISTO $v"; exit 0 ;;
    *)   echo "VIEJO (${v:-sin versión}): actualizando a 1.6+"
         FORCE="--force" ;;
  esac
fi

if ! command -v uv >/dev/null 2>&1; then
  echo "Instalando uv (instalador de herramientas, no pide contraseña)..."
  if ! curl -fsSL --max-time 120 https://astral.sh/uv/install.sh -o "${TMPDIR:-/tmp}/uv-install.sh" >>"$LOG" 2>&1 \
     || ! sh "${TMPDIR:-/tmp}/uv-install.sh" >>"$LOG" 2>&1; then
    echo "ERROR: no pude instalar uv (¿sin internet o sin terminal?). Detalle en $LOG"
    exit 2
  fi
  export PATH="$HOME/.local/bin:$PATH"
fi

if ! uv tool install $FORCE "$URL" >>"$LOG" 2>&1; then
  echo "ERROR: falló 'uv tool install' desde GitHub. Detalle en $LOG"
  exit 3
fi
BIN="$(uv tool dir --bin 2>/dev/null)"
[ -n "$BIN" ] && export PATH="$BIN:$PATH"
command -v agent-reach >/dev/null 2>&1 || { echo "ERROR: instalado pero 'agent-reach' no está en PATH; corre 'uv tool update-shell'"; exit 4; }

agent-reach setup > "${TMPDIR:-/tmp}/agent-reach-setup.json" 2>>"$LOG" \
  || echo "AVISO: 'agent-reach setup' reportó un problema (ver $LOG); puede que algún canal no funcione"
echo "INSTALADO $(agent-reach version)"
echo "Reporte de setup en ${TMPDIR:-/tmp}/agent-reach-setup.json"
