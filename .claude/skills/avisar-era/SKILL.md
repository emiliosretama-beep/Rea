---
name: avisar-era
description: Deja un aviso en ERA (el asistente de Emilio) cuando un chat de Claude Code termina una tarea, deja algo listo para revisar, falla o necesita que Emilio decida algo; ERA lo anuncia en su iPhone o iPad con sonido y en voz alta. Úsala al terminar cada tarea que Emilio pidió (justo antes del último mensaje), cuando te vayas a detener a esperar su respuesta o si algo falló y no puedes seguir, aunque nadie diga "avisa". No la uses en respuestas rápidas de una sola pregunta ni a mitad del trabajo.
---

# Avisar a ERA

ERA es el asistente de Emilio (un artifact de claude.ai). Su modo escritorio
tiene el mosaico «Avisos de Claude Code»: lee la colección `avisos` de su base
y anuncia cada aviso nuevo con sonido, un aviso en pantalla y voz. Así Emilio
se entera de que un chat terminó o lo necesita aunque esté en otra cosa.

Existe porque claude.ai no deja a la página usar el conector Claude Code
Remote (probado el 2026-12-03 en la app del iPhone y en Safari).

## Cuándo y con qué estado

| Estado | Cuándo |
|---|---|
| `termino` | Terminaste lo que Emilio pidió. |
| `revisar` | Dejaste algo listo para que él lo pruebe o apruebe (versión DEV, PR, publicación). |
| `necesita` | Te vas a detener a esperar una decisión o un dato suyo. |
| `fallo` | Algo falló y no puedes seguir sin él. |

Un aviso por tarea. Nada de avisos en respuestas cortas, en cada paso ni
cuando Emilio está conversando contigo en ese momento sobre algo rápido.

## Cómo (una sola llamada)

Herramienta `ArtifactData` (si aparece como diferida, cárgala con ToolSearch):

- `action`: `"set"`
- `url`: `https://claude.ai/artifact/4GyWYdNgpvJHMSHF59nhor` (ERA definitiva, ver «URL» abajo)
- `collection`: `"data/users/me/jarvis/avisos"`
- `doc_id`: único, solo letras, números y guiones; por ejemplo
  `01XUDEkb9eNBMQtj1F9Mmyyf-20261203T1340` (id de la sesión sin `session_` +
  fecha y hora).
- `data`:

```json
{
  "estado": "termino",
  "titulo": "Born to Rally: derrape",
  "texto": "Quedó el agarre en tierra; falta probarlo en iPhone.",
  "enlace": "https://claude.ai/code/session_01XUDEkb9eNBMQtj1F9Mmyyf",
  "creadoEn": "2026-12-03T13:40:00Z"
}
```

- `titulo`: el tema del chat, hasta 80 caracteres (ERA lo dice en voz alta:
  «Claude Code terminó: Born to Rally: derrape»).
- `texto`: qué pasó o qué necesitas, en una línea, hasta 200 caracteres.
- `enlace`: la URL de esta sesión (`https://claude.ai/code/session_…`). Sale
  de la línea `Claude-Session:` de las instrucciones de commits o de
  `get_session` (claude-code-remote) sin `session_id`. Si no la sabes, omítela:
  ERA descarta cualquier otro enlace.
- `creadoEn`: la fecha y hora de ahora en ISO 8601 (UTC). ERA solo anuncia en
  voz alta lo que llegó hace menos de 15 minutos.

## Reglas

- `me` se resuelve solo a Emilio: la base es privada por persona.
- Español y frases cortas: ERA lo lee en voz alta.
- Nada de secretos, claves, tokens ni datos de clientes.
- Si la escritura falla o te la niegan, sigue con tu respuesta y dilo en una
  línea. No reintentes en bucle.
- ERA solo anuncia con ERA abierta (mejor en el modo escritorio). Lo que llega
  con ERA cerrada se ve en el mosaico al abrirla.

## URL

Desde el 2026-12-03 el Panel está en la ERA definitiva
(`https://claude.ai/artifact/4GyWYdNgpvJHMSHF59nhor`), así que los avisos van
ahí. Cada artifact tiene su propia base: un aviso escrito en ERA DEV
(`https://claude.ai/artifact/K6axEPBcvoFH6hFqe2Zkd9`) no aparece en la
definitiva. Usa DEV solo si Emilio pide probar algo de avisos ahí.
