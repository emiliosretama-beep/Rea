// Avisos de Claude Code (plan C). Los chats de Claude Code escriben un aviso
// en la base de ERA con ArtifactData (skill `avisar-era`) y ERA lo anuncia.
// Se hizo así porque claude.ai no deja a esta página usar el conector Claude
// Code Remote (2026-12-03: `upstream_error`, el permiso nunca queda dado).
//
// Documento en data/users/<id>/jarvis/avisos/<id>:
//   { estado: "termino" | "revisar" | "necesita" | "fallo",
//     titulo: "Tema del chat", texto: "Qué pasó, en una línea",
//     enlace: "https://claude.ai/code/session_…" (opcional),
//     creadoEn: "2026-12-03T13:40:00Z" (o milisegundos) }
// Aquí solo hay funciones puras; store.js los guarda y deskview.js los dibuja.

export const AVISO_LIMITS = { shown: 50, titulo: 80, texto: 200 };

export const AVISO_STATES = {
  termino: { label: "Terminó", tone: "ok", say: "terminó" },
  revisar: { label: "Lista para revisar", tone: "ok", say: "está lista para revisar" },
  necesita: { label: "Te necesita", tone: "warn", say: "te necesita" },
  fallo: { label: "Falló", tone: "bad", say: "falló" },
};

// Solo se anuncia lo que llegó hace poco (no lo viejo al abrir ERA).
export const AVISO_FRESH_MS = 15 * 60_000;

const SESSION_LINK = /^https:\/\/claude\.ai\/code\/session_[A-Za-z0-9]+$/;

const clean = (value, max) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

function timeOf(value) {
  const ms = typeof value === "number" ? value : Date.parse(String(value ?? ""));
  return Number.isFinite(ms) && ms > 0 ? ms : 0;
}

// Lo que llega de la base se valida campo por campo.
export function readAviso(id, data = {}) {
  const estado = Object.hasOwn(AVISO_STATES, data.estado) ? data.estado : "termino";
  const enlace = String(data.enlace ?? "").trim();
  return {
    id: String(id ?? ""),
    estado,
    titulo: clean(data.titulo, AVISO_LIMITS.titulo),
    texto: clean(data.texto, AVISO_LIMITS.texto),
    enlace: SESSION_LINK.test(enlace) ? enlace : "",
    creadoEn: timeOf(data.creadoEn),
  };
}

export const avisoUsable = (aviso) => Boolean(aviso.id && (aviso.titulo || aviso.texto));

// El más nuevo primero, como mucho AVISO_LIMITS.shown.
export function sortAvisos(avisos) {
  return [...avisos]
    .sort((a, b) => b.creadoEn - a.creadoEn)
    .slice(0, AVISO_LIMITS.shown);
}

// Los que no estaban en `seen` y llegaron hace poco.
export function newAvisos(seen, avisos, now) {
  return avisos.filter(
    (aviso) => !seen.has(aviso.id) && now - aviso.creadoEn < AVISO_FRESH_MS,
  );
}

// «Claude Code terminó: Born to Rally, derrape»
export function avisoText(aviso) {
  return `Claude Code ${AVISO_STATES[aviso.estado].say}: ${aviso.titulo || aviso.texto}`;
}

// «hace 5 min», «hace 2 h», «ayer», «hace 3 días»
export function avisoAgo(at, now) {
  if (!at) return "";
  const minutes = Math.max(0, Math.round((now - at) / 60_000));
  if (minutes < 1) return "ahora";
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.round(hours / 24);
  return days === 1 ? "ayer" : `hace ${days} días`;
}
