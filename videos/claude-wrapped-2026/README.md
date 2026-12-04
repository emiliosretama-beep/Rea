# Mi Claude Wrapped 2026 (reel)

Reel vertical 9:16 (1080x1920, 30 fps, ~35 s) estilo Wrapped con datos reales de
Emilio usando Claude Code. Hecho con la skill `reels-explicativos-3d`
(Remotion + three.js, voz Piper, efectos y ritmo sintetizados). El MP4 no se
guarda en el repo.

## Archivos
- `reel.json`: guion, voz, efectos, portada y texto del post.
- `escena.tsx`: las 9 tarjetas (intro, sesiones, mes, temas, modelo, skills,
  proyecto, dato curioso, cierre). Colores ERA: naranja `#f04e23` y azul noche.
- `generar_ritmo.py`: beat de 112 BPM hecho con numpy (sin música con copyright).

## Cómo renderizarlo
```bash
bash .claude/skills/reels-explicativos-3d/scripts/preparar.sh ~/reels-3d
mkdir -p ~/reels-3d/reels/claude-wrapped-2026 ~/reels-3d/proyecto/public/reel/claude-wrapped-2026
cp videos/claude-wrapped-2026/* ~/reels-3d/reels/claude-wrapped-2026/
python3 videos/claude-wrapped-2026/generar_ritmo.py ~/reels-3d/proyecto/public/reel/claude-wrapped-2026/musica.wav 45
cd ~/reels-3d && python3 /ruta/al/repo/.claude/skills/reels-explicativos-3d/scripts/hacer_reel.py \
  reels/claude-wrapped-2026 --proyecto proyecto --voces voces
```
El ritmo hay que generarlo ANTES: si `musica.wav` no existe, el script pone su pad suave.

## De dónde sale cada dato (consultado el 2026-12-04)
| Dato | Valor | Fuente |
|---|---|---|
| Sesiones de Claude Code | 44 (11 oct – 3 dic 2026) | `list_sessions` (mine) |
| Por mes | oct 13 · nov 24 · dic 7 | fecha de creación |
| Modelo | Opus 5.5 en 42 de 43 sesiones con trabajo; 1 en Fable 5.2 | `get_session`: `session_context.model`, `last_served_model` |
| Tokens escritos por Claude | ≈13.5 M; la sesión más grande ≈27 % | suma de `usage.output_tokens` |
| Skills propias | 13 (10 de la cuenta + 3 solo del repo) | lista de skills y `.claude/skills/` |
| Top 3 temas | juegos ~11, videos ~11, ERA ~10 | clasificación por título (aproximada) |
| Proyecto estrella | Born to Rally | criterio: más volumen de trabajo (aproximado) |
| Skill destacada | web-pro-empresas | "la más trabajada" (v1→v2), no "la más usada" |

No incluido por no poder comprobarse: horas de uso, chats normales de claude.ai,
costo (el `cost_usd` es precio de API, no lo que se paga con suscripción).
