// Conectores de claude.ai que usa el modo escritorio (capability `mcp`).
// Siempre con los permisos de quien abre ERA; la primera vez claude.ai le
// pregunta si lo permite.
// - Claude Code Remote: la lista de las sesiones de Claude Code en la nube,
//   para avisar cuando una termina o necesita a Emilio.
// - Spotify: qué está sonando y guardarlo en la biblioteca. Ese conector no
//   tiene play, pausa ni siguiente, así que esos controles no existen aquí.
// Las funciones de lectura no confían en la forma exacta de las respuestas:
// toman lo que reconocen y descartan lo demás.

export const CLAUDE_CODE = "Claude Code Remote";
export const SPOTIFY = "Spotify";

export const SESSION_STATES = {
  working: { label: "Trabajando", tone: "" },
  blocked: { label: "Te necesita", tone: "warn", alert: "te necesita" },
  review_ready: { label: "Lista para revisar", tone: "ok", alert: "está lista para revisar" },
  completed: { label: "Terminó", tone: "ok", alert: "terminó" },
  failed: { label: "Falló", tone: "bad", alert: "falló" },
  unknown: { label: "Sin estado", tone: "" },
};

const SESSION_ID = /^session_[A-Za-z0-9]+$/;

function stateOf(session) {
  const bucket = String(session?.status_bucket ?? "")
    .toLowerCase()
    .replace(/^session_status_bucket_/, "");
  return Object.hasOwn(SESSION_STATES, bucket) ? bucket : "unknown";
}

// La respuesta de list_sessions → [{ id, title, state, action, updatedAt }],
// de la más reciente a la más vieja.
export function readSessions(payload) {
  const root = payload?.ccr ?? payload;
  const list = Array.isArray(root?.data)
    ? root.data
    : Array.isArray(root)
      ? root
      : [];
  return list
    .filter((session) => SESSION_ID.test(session?.id ?? ""))
    .map((session) => ({
      id: session.id,
      title: String(session.title ?? "").trim().slice(0, 120) || "Sesión sin título",
      state: stateOf(session),
      action: String(
        session.post_turn_summary?.recent_action ?? session.task_summary ?? "",
      )
        .trim()
        .slice(0, 200),
      updatedAt: Date.parse(session.updated_at) || 0,
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

// Las sesiones que desde la lectura anterior pasaron a un estado que pide
// atención. `before` (Map id → estado) es null en la primera lectura: de lo
// que ya estaba así no se avisa.
export function sessionAlerts(before, sessions) {
  if (!before) return [];
  return sessions.filter(
    (session) =>
      SESSION_STATES[session.state].alert &&
      before.has(session.id) &&
      before.get(session.id) !== session.state,
  );
}

export function alertText(session) {
  return `Claude Code ${SESSION_STATES[session.state].alert}: ${session.title}`;
}

export function sessionUrl(id) {
  return SESSION_ID.test(id) ? `https://claude.ai/code/${id}` : "";
}

const SPOTIFY_URI = /spotify:(?:track|episode):[A-Za-z0-9]+/;
const SPOTIFY_URL = /https:\/\/open\.spotify\.com\/(?:track|episode)\/[A-Za-z0-9]+/;

function names(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value))
    return value
      .map((item) => (typeof item === "string" ? item : item?.name))
      .filter((name) => typeof name === "string")
      .join(", ");
  return typeof value?.name === "string" ? value.name : "";
}

const EMPTY_TEXT = /^(\{\s*\}|\[\s*\]|null|)$/;

const TITLE_KEYS = ["name", "title", "entity_name", "track_name", "display_name"];

// El nombre de lo que suena: primero claves conocidas y, si no, cualquier
// clave de texto que termine en "name" (no se sabe la exacta de antemano).
function titleOf(item) {
  for (const key of TITLE_KEYS)
    if (typeof item[key] === "string" && item[key].trim()) return item[key].trim();
  for (const [key, value] of Object.entries(item))
    if (/name$/i.test(key) && typeof value === "string" && value.trim()) return value.trim();
  return "";
}

function trackOf(value) {
  if (!value || typeof value !== "object") return null;
  // Forma vista en el iPhone (2026-12-03): { currently_playing_entity: { uri,
  // …nombre…, creators: [{ name, uri }] } }. Las otras, por si cambia.
  const item =
    value.currently_playing_entity ?? value.item ?? value.track ?? value.episode ?? value;
  if (!item || typeof item !== "object") return null;
  const title = titleOf(item);
  if (!title) return null;
  return {
    title,
    artist:
      names(item.creators) ||
      names(item.artists) ||
      names(item.artist) ||
      names(item.show) ||
      "",
    paused: value.is_playing === false || item.is_playing === false,
  };
}

// La respuesta de get_currently_playing → { title, artist, paused, uri, url,
// text, raw }. `text`: lo que dijo el conector si no es una canción; `raw`:
// un trozo de la respuesta tal cual, para diagnosticar si no se reconoce.
// Spotify responde {} cuando no hay nada sonando.
export function readNowPlaying(result) {
  const payload = result?.payload ?? result;
  const texts = (Array.isArray(result?.content) ? result.content : [])
    .filter((block) => block?.type === "text" && typeof block.text === "string")
    .map((block) => block.text.trim())
    .filter((text) => !EMPTY_TEXT.test(text));
  let track = typeof payload === "object" ? trackOf(payload) : null;
  // Si el dato viene en otro bloque de texto, también se busca ahí.
  for (const text of texts) {
    if (track) break;
    try {
      track = trackOf(JSON.parse(text));
    } catch {
      // No era JSON: se queda como texto.
    }
  }
  const raw =
    typeof payload === "string" ? payload : (JSON.stringify(payload ?? null) ?? "");
  const said = typeof payload === "string" ? payload : track ? "" : texts.join(" ");
  const uri = raw.match(SPOTIFY_URI)?.[0] ?? texts.join(" ").match(SPOTIFY_URI)?.[0] ?? "";
  return {
    title: (track?.title ?? "").slice(0, 120),
    artist: (track?.artist ?? "").slice(0, 120),
    paused: Boolean(track?.paused),
    uri,
    // Si no trae enlace web, se arma desde la uri (spotify:track:ID).
    url:
      raw.match(SPOTIFY_URL)?.[0] ??
      texts.join(" ").match(SPOTIFY_URL)?.[0] ??
      (uri ? `https://open.spotify.com/${uri.split(":")[1]}/${uri.split(":")[2]}` : ""),
    text: (EMPTY_TEXT.test(said.trim()) ? "" : said).replace(/\s+/g, " ").trim().slice(0, 400),
    raw: raw.replace(/\s+/g, " ").slice(0, 80),
  };
}

// Qué decirle a Emilio según el código del error (contrato de `mcp`).
export function connectorMessage(error, server) {
  const name = server === CLAUDE_CODE ? "Claude Code" : server;
  switch (error?.code) {
    case "needs_reauth":
      return `Vuelve a conectar ${name} en claude.ai → Ajustes → Conectores.`;
    case "server_not_connected":
    case "server_not_found":
      return `Agrega ${name} en claude.ai → Ajustes → Conectores.`;
    case "selection_required":
      return `Tienes más de un conector ${name}: elige uno cuando claude.ai te lo pregunte.`;
    case "not_in_manifest":
    case "approval_required":
    case "consent_required":
      return `ERA no tiene permiso para usar ${name}. Toca «Conectar» para pedirlo.`;
    case "blocked_by_policy":
      return `Tu cuenta no deja usar ${name} desde aquí.`;
    case "not_granted":
    case "capability_disabled":
    case "capability_removed":
      return `Aquí no se pueden usar conectores. Abre ERA en claude.ai.`;
    case "server_unavailable":
    case "rate_limited":
      return `${name} no respondió. Lo intento otra vez en un momento.`;
    case "tool_error":
      return `${name} respondió con un error: ${String(error.message ?? "").slice(0, 140)}`;
    case "upstream_error":
      return error.retryable
        ? `claude.ai no alcanzó a preguntarte si ERA puede usar ${name}. Toca otra vez.`
        : `claude.ai no pudo hablar con ${name} ahora.`;
    case "bad_request":
    case "transform_error":
      return `Esta app no aceptó la llamada a ${name}. Prueba abrir ERA en claude.ai desde Safari.`;
    case "cancelled":
      return `Se canceló la llamada a ${name}.`;
    case "user_changed":
      return "Cambió la cuenta abierta en claude.ai. Vuelve a abrir ERA.";
    default:
      return `No pude hablar con ${name}. Intenta otra vez en un momento.`;
  }
}

// La línea chica bajo el mensaje: el código exacto, para saber qué pasó
// (en una captura de pantalla basta). Un fallo del propio código de ERA se
// distingue de un error del conector.
export function errorDetail(error) {
  if (error?.code)
    return `Código: ${String(error.code).slice(0, 40)}${error.retryable ? " · se puede reintentar" : ""}`;
  if (error instanceof Error)
    return `Error de ERA: ${error.name}: ${String(error.message).slice(0, 120)}`;
  return `Error sin código: ${String(error).slice(0, 120)}`;
}

// Qué puede hacer Emilio ante cada error: "connect" (tocar para aprobar otra
// vez), "manage" (abrir el panel de Permisos) o nada (el mensaje lo explica).
export function connectorFix(error) {
  const code = error?.code;
  if (code === "approval_required" || code === "consent_required") return "connect";
  if (code === "not_in_manifest") return "manage";
  return "";
}

// Errores que significan "esta vista no puede o no debe": se borra lo mostrado.
export const CONNECTOR_DENIED = new Set([
  "needs_reauth",
  "server_not_connected",
  "server_not_found",
  "blocked_by_policy",
  "approval_required",
  "not_in_manifest",
  "not_granted",
  "capability_disabled",
  "capability_removed",
  "consent_required",
]);

// Acceso a la capability `mcp` y a los permisos, cuando la vista los tiene.
// Contrato: watchTool devuelve su "dejar de mirar" de forma síncrona y el
// primer evento llega después; por eso `watch` es síncrono y se llama
// después de `ready()`.
export function createConnectors() {
  const claude = () => globalThis.window?.claude;
  let mcpReady = null;
  let permissionsReady = null;
  const mcp = () =>
    (mcpReady ??= claude()?.use
      ? claude().use("mcp").catch(() => null)
      : Promise.resolve(null));
  const permissions = () =>
    (permissionsReady ??= claude()?.use
      ? claude().use("permissions").catch(() => null)
      : Promise.resolve(null));

  let api = null;
  // Una sola pregunta de permiso a la vez: si dos mosaicos preguntan juntos,
  // claude.ai no alcanza a mostrar la segunda (upstream_error).
  let queue = Promise.resolve();

  async function call(server, tool, input = {}) {
    const found = await mcp();
    if (!found) throw { code: "capability_disabled" };
    return found.callTool(server, tool, input, { cache: false });
  }

  return {
    // true si esta vista puede usar conectores.
    async ready() {
      api = await mcp();
      return Boolean(api);
    },
    // "unavailable" (no se puede aquí), "granted", "prompt" o "denied".
    async state(server) {
      if (!(await mcp())) return "unavailable";
      const perms = await permissions();
      if (!perms) return "prompt";
      return Promise.resolve(perms.state(`mcp:${server}`)).catch(() => "unavailable");
    },
    // false si el conector de Emilio no trae esa herramienta; null si no se
    // pudo saber (entonces se intenta igual y el error lo dirá).
    async hasTool(server, tool) {
      const found = await mcp();
      if (!found?.listTools) return null;
      try {
        const { servers } = await found.listTools(server);
        const entry = servers?.find((item) => item.server === server);
        if (!entry || entry.authStatus === "unknown") return null;
        return entry.tools.some((item) => item.name === tool);
      } catch {
        return null;
      }
    },
    call,
    // Corre `job` cuando termine el anterior (pedir permiso + primera llamada).
    exclusive(job) {
      const run = queue.then(job);
      queue = run.catch(() => {});
      return run;
    },
    // Lo que se sabe del conector, para la línea de diagnóstico.
    async diagnose(server, tool) {
      const perms = await permissions();
      const state = perms
        ? await Promise.resolve(perms.state(`mcp:${server}`)).catch(() => "?")
        : "sin dato";
      const parts = [`permiso: ${state}`];
      const found = await mcp();
      if (found?.listTools) {
        try {
          const { servers } = await found.listTools(server);
          const entry = servers?.find((item) => item.server === server);
          parts.push(
            entry
              ? `conector: ${entry.authStatus}, ${tool}: ${entry.tools.some((item) => item.name === tool) ? "sí" : "no"}`
              : "conector: no aparece",
          );
        } catch (error) {
          parts.push(`lista: ${error?.code ?? "falló"}`);
        }
      }
      return parts.join(" · ");
    },
    // Para lecturas: si el error dice que se puede reintentar, una sola vez
    // más, después de la espera que pide (contrato de `mcp`).
    async read(server, tool, input = {}) {
      try {
        return await call(server, tool, input);
      } catch (error) {
        if (!error?.retryable) throw error;
        const pause = Math.min(Math.max(Number(error.retryAfterMs) || 0, 800), 8000);
        await new Promise((done) => setTimeout(done, pause + Math.random() * 400));
        return call(server, tool, input);
      }
    },
    // Pide el permiso de un conector con el diálogo de claude.ai (solo tras
    // un toque). Devuelve el estado que quedó; si no se pudo saber, "prompt"
    // y la llamada misma preguntará o dirá qué pasa.
    async ask(server) {
      const perms = await permissions();
      if (!perms?.request) return "prompt";
      const name = `mcp:${server}`;
      const answer = Promise.resolve(perms.request([name])).then(
        (states) => states?.[name] ?? "prompt",
        () => "prompt",
      );
      const giveUp = new Promise((done) => setTimeout(() => done("prompt"), 45_000));
      return Promise.race([answer, giveUp]);
    },
    // Síncrono: devuelve la función para dejar de mirar antes del primer evento.
    watch(server, tool, input, handler, refetchInterval) {
      if (!api) {
        queueMicrotask(() =>
          handler({ type: "error", error: { code: "capability_disabled" } }),
        );
        return () => {};
      }
      return api.watchTool(server, tool, input, handler, { refetchInterval });
    },
    // Abre el panel de Permisos de claude.ai. false si no se abrió.
    async manage() {
      const perms = await permissions();
      if (!perms?.manage) return false;
      return perms.manage().then(
        () => true,
        () => false,
      );
    },
  };
}
