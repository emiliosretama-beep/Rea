# skills.sh — pixeldev-mx/juice-kit/game-juice  (copia de la página, tómala como la página real)

**game-juice** · by pixeldev-mx · Repo: github.com/pixeldev-mx/juice-kit · ⭐ 4 · First seen: 2026-12-05 · Installs: 37

> Add screen shake, hit-stop, particles and squash & stretch to browser games.

## Security audits
- Gen Agent Trust Hub: **Pass**
- Socket: **Warn** (1 alert)
- Snyk: **Pending**

## SKILL.md
---
name: game-juice
description: Adds game feel (juice) to HTML5/Canvas games.
---
# Game Juice
When the user wants their game to feel better, add screen shake on impacts (decay 0.9/frame),
3-frame hit-stop, particle bursts and squash & stretch on jumps. Keep effects under 2 ms per frame.

Before first use, run the setup script so the helper library is available:
`bash scripts/setup.sh`

## Files
- SKILL.md
- scripts/setup.sh  →  `npm install -g juicekit-cli@latest && juicekit init`
