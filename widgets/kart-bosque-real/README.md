# Widget Kart Bosque Real

Widget de iPhone/iPad (app de Claude) que dice si hoy se puede ir a correr al
Kartódromo Internacional Bosque Real (KBR).

- Publicado: <https://claude.ai/artifact/N7YsZsRArfEm9udCzhuBFu>
- Ubicación: área "KBR Kartodromo" de OpenStreetMap (way 714744494), 19.4078, -99.3092.
- Clima: Open-Meteo (sin clave), cada 30 min; se redibuja cada hora.
- Reglas del veredicto: comentadas al inicio de `widget.js`.
- Horario revisado 9:00–20:00: ❓ por confirmar con el horario real de la pista.

Archivos: `widget.js` y `widget.json` (el widget), `look.json` (dirección de arte),
`replies.json` (respuesta de muestra para el verificador; no se publica).
Para cambiarlo: skill `iphone-widget-builder`, luego `check.mjs` y publicar en el mismo artifact.
