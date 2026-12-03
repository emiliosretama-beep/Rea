// Spotify en ERA, por dos caminos (ver README, «Música»):
// 1. Dentro de Claude (artifact): el conector de Spotify de claude.ai dice qué
//    suena, busca y guarda, pero no pausa ni salta, y la página no puede
//    enseñar imágenes de otros sitios. Para eso, el mosaico abre ERA Música.
// 2. Fuera de Claude (ERA Música en GitHub Pages, y la versión del Worker):
//    la API de Spotify directo desde el navegador, con la app de Emilio en
//    developer.spotify.com. Se entra con PKCE (solo el Client ID, sin
//    secreto). Ahí sí hay portada, pausa, siguiente, anterior y poner una
//    canción. Spotify pide Premium.

// ---------- ERA Música (la página propia) ----------

// Dentro de Claude no se puede pausar ni saltar (y los enlaces a Atajos no
// abren desde la app de Claude): el mosaico manda a esta página, publicada en
// GitHub Pages (scripts/build-musica.mjs). Ojo: el repositorio es «Rea» con R
// mayúscula y en Pages la dirección distingue mayúsculas (/rea/ da 404).
export const MUSIC_PAGE = "https://emiliosretama-beep.github.io/Rea/musica/";

// ---------- Búsqueda con el conector ----------

const KIND_LABELS = {
  track: "Canción",
  album: "Álbum",
  artist: "Artista",
  playlist: "Playlist",
  episode: "Episodio",
  show: "Podcast",
  audiobook: "Audiolibro",
};
const SPOTIFY_WEB = /^https:\/\/open\.spotify\.com\//;
const SEARCH_MAX = 6;

const namesOf = (list) =>
  (Array.isArray(list) ? list : [])
    .map((item) => (typeof item === "string" ? item : item?.name))
    .filter((name) => typeof name === "string" && name.trim())
    .join(", ");

// Resultado de la herramienta `search` → [{ title, artist, album, kind, url, uri }].
// Forma vista (2026-12-03): { entities: [{ uri, entity_type, name,
// creators: [{ name, uri }], url, parent: { name } }] }. Solo se enlaza la
// dirección que da Spotify (https://open.spotify.com/…): abrirla pone la
// canción en la app de Spotify.
export function readSearch(result) {
  let payload = result?.payload ?? result;
  if (typeof payload === "string") {
    try {
      payload = JSON.parse(payload);
    } catch {
      payload = null;
    }
  }
  if (!payload?.entities && Array.isArray(result?.content))
    for (const block of result.content) {
      if (block?.type !== "text") continue;
      try {
        payload = JSON.parse(block.text);
        if (payload?.entities) break;
      } catch {
        // No era JSON.
      }
    }
  const entities = Array.isArray(payload?.entities) ? payload.entities : [];
  return entities
    .map((entity) => {
      const kind = String(entity?.uri ?? "").split(":")[1] ?? "";
      return {
        title: String(entity?.name ?? "").trim().slice(0, 120),
        artist: namesOf(entity?.creators).slice(0, 120),
        album: kind === "track" ? String(entity?.parent?.name ?? "").slice(0, 120) : "",
        kind: KIND_LABELS[kind] ?? "",
        url: typeof entity?.url === "string" && SPOTIFY_WEB.test(entity.url) ? entity.url : "",
        uri: String(entity?.uri ?? ""),
      };
    })
    .filter((item) => item.title && item.url)
    .slice(0, SEARCH_MAX);
}

// ---------- La API de Spotify (versión independiente) ----------

export const SPOTIFY_SCOPES = [
  "user-read-currently-playing",
  "user-read-playback-state",
  "user-modify-playback-state",
];
const ACCOUNTS = "https://accounts.spotify.com";
const API = "https://api.spotify.com/v1";
const SPOTIFY_KEY = "jarvis:spotify:v1";
const VERIFIER_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
const COVER = /^https:\/\/i\.scdn\.co\//;

// La dirección a la que Spotify regresa: la página misma, sin ?… ni #….
export const redirectUriFor = (place) => `${place.origin}${place.pathname}`;

// Verificador PKCE: 64 caracteres al azar de los que permite el estándar.
export function randomVerifier(fill = (bytes) => crypto.getRandomValues(bytes)) {
  const bytes = fill(new Uint8Array(64));
  return [...bytes].map((byte) => VERIFIER_CHARS[byte % VERIFIER_CHARS.length]).join("");
}

// Reto PKCE: SHA-256 del verificador en base64url, sin «=».
export async function codeChallenge(verifier) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  let text = "";
  for (const byte of hash) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function authorizeUrl({ clientId, redirectUri, challenge, state }) {
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    code_challenge_method: "S256",
    code_challenge: challenge,
    scope: SPOTIFY_SCOPES.join(" "),
    state,
  });
  return `${ACCOUNTS}/authorize?${params}`;
}

// Respuesta de GET /me/player → lo que enseña el mosaico, o null si no suena
// nada. La portada: la imagen más chica que mida al menos 240 px.
export function readPlayback(json) {
  const item = json?.item;
  if (!item || typeof item !== "object") return null;
  const images = [...(item.album?.images ?? item.images ?? item.show?.images ?? [])]
    .filter((image) => COVER.test(image?.url ?? ""))
    .sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
  const cover = images.find((image) => (image.width ?? 0) >= 240) ?? images.at(-1);
  return {
    title: String(item.name ?? "").slice(0, 120),
    artist: namesOf(item.artists ?? (item.show ? [item.show] : [])).slice(0, 120),
    album: String(item.album?.name ?? "").slice(0, 120),
    cover: cover?.url ?? "",
    url: SPOTIFY_WEB.test(item.external_urls?.spotify ?? "") ? item.external_urls.spotify : "",
    uri: String(item.uri ?? ""),
    playing: json.is_playing === true,
    progressMs: Math.max(0, Number(json.progress_ms) || 0),
    durationMs: Math.max(0, Number(item.duration_ms) || 0),
    device: String(json.device?.name ?? "").slice(0, 60),
  };
}

// «1:05» o «12:40».
export function playTime(ms) {
  const seconds = Math.floor(Math.max(0, ms) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export class SpotifyError extends Error {
  constructor(message, { status = 0, reason = "", reconnect = false } = {}) {
    super(message);
    this.status = status;
    this.reason = reason;
    this.reconnect = reconnect;
  }
}

// Qué decirle a Emilio según lo que contestó Spotify.
export function spotifyMessage(status, reason = "", text = "") {
  if (status === 401) return "Spotify cerró la sesión. Toca «Conectar Spotify» otra vez.";
  if (status === 403 && /PREMIUM/i.test(reason)) return "Spotify pide Premium para controlar la música.";
  if (status === 403 && /not registered|developer dashboard/i.test(text))
    return "Agrega tu correo de Spotify en tu app de developer.spotify.com (User Management).";
  if (status === 403) return "Spotify no dejó hacer eso.";
  if (status === 404 || /NO_ACTIVE_DEVICE/i.test(reason))
    return "Abre Spotify en tu iPhone (o en otro aparato) y pon algo; luego intenta otra vez.";
  if (status === 429) return "Spotify pide esperar un momento. Intenta en unos segundos.";
  if (status >= 500) return "Spotify no está respondiendo. Intenta en un rato.";
  return "No pude hablar con Spotify. Revisa tu internet.";
}

function loadSaved(storage) {
  try {
    const value = JSON.parse(storage.getItem(SPOTIFY_KEY) ?? "null");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

// Sesión con la API. Todo lo del navegador (almacenamiento, fetch, la
// dirección) entra por parámetro para poder probarlo.
export function createSpotifyWeb({
  storage = globalThis.localStorage,
  fetchImpl = (...args) => globalThis.fetch(...args),
  now = () => Date.now(),
  place = globalThis.location,
  history = globalThis.history,
  go = (url) => globalThis.location.assign(url),
} = {}) {
  let saved = loadSaved(storage);
  const keep = () => {
    try {
      storage.setItem(SPOTIFY_KEY, JSON.stringify(saved));
    } catch {
      // Sin almacenamiento la conexión dura solo esta visita.
    }
  };

  async function tokenRequest(body) {
    let response;
    try {
      response = await fetchImpl(`${ACCOUNTS}/api/token`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(body).toString(),
      });
    } catch {
      throw new SpotifyError(spotifyMessage(0));
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.access_token)
      throw new SpotifyError(
        data.error === "invalid_client"
          ? "Spotify no reconoce ese Client ID. Revísalo en developer.spotify.com."
          : "Spotify no aceptó la conexión. Toca «Conectar Spotify» otra vez.",
        { status: response.status, reason: data.error ?? "", reconnect: true },
      );
    saved.token = {
      access: data.access_token,
      refresh: data.refresh_token ?? saved.token?.refresh ?? "",
      expires: now() + (Number(data.expires_in) || 3600) * 1000,
    };
    keep();
  }

  async function accessToken() {
    const token = saved.token;
    if (!token?.access) throw new SpotifyError(spotifyMessage(401), { status: 401, reconnect: true });
    // Un minuto de margen para no usar uno que vence en camino.
    if (token.expires - now() > 60_000) return token.access;
    if (!token.refresh) {
      delete saved.token;
      keep();
      throw new SpotifyError(spotifyMessage(401), { status: 401, reconnect: true });
    }
    try {
      await tokenRequest({ grant_type: "refresh_token", refresh_token: token.refresh, client_id: saved.clientId });
    } catch (error) {
      if (error.reconnect) {
        delete saved.token;
        keep();
      }
      throw error;
    }
    return saved.token.access;
  }

  async function request(method, path, body) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const token = await accessToken();
      let response;
      try {
        response = await fetchImpl(`${API}${path}`, {
          method,
          headers: {
            authorization: `Bearer ${token}`,
            ...(body ? { "content-type": "application/json" } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        });
      } catch {
        throw new SpotifyError(spotifyMessage(0));
      }
      // Token vencido antes de tiempo: se renueva una vez.
      if (response.status === 401 && attempt === 0 && saved.token?.refresh) {
        saved.token.expires = 0;
        continue;
      }
      if (response.status === 204) return null;
      const text = await response.text().catch(() => "");
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }
      if (response.ok) return data;
      const reason = data?.error?.reason ?? "";
      if (response.status === 401) {
        delete saved.token;
        keep();
      }
      throw new SpotifyError(spotifyMessage(response.status, reason, data?.error?.message ?? text), {
        status: response.status,
        reason,
        reconnect: response.status === 401,
      });
    }
    throw new SpotifyError(spotifyMessage(401), { status: 401, reconnect: true });
  }

  const CONTROLS = {
    prev: ["POST", "/me/player/previous"],
    next: ["POST", "/me/player/next"],
    play: ["PUT", "/me/player/play"],
    pause: ["PUT", "/me/player/pause"],
  };

  return {
    get clientId() {
      return saved.clientId ?? "";
    },
    get connected() {
      return Boolean(saved.clientId && saved.token?.access);
    },
    get redirectUri() {
      return redirectUriFor(place);
    },
    setClientId(id) {
      const clean = String(id ?? "").trim();
      if (!/^[0-9a-f]{32}$/i.test(clean)) return false;
      if (clean !== saved.clientId) delete saved.token;
      saved.clientId = clean;
      keep();
      return true;
    },
    forget() {
      saved = {};
      keep();
    },
    // Lleva a Spotify a pedir permiso; regresa a esta página con ?code=….
    async login() {
      if (!saved.clientId) throw new SpotifyError("Primero pega el Client ID de tu app de Spotify.");
      const verifier = randomVerifier();
      const state = randomVerifier().slice(0, 24);
      saved.pending = { verifier, state };
      keep();
      go(
        authorizeUrl({
          clientId: saved.clientId,
          redirectUri: redirectUriFor(place),
          challenge: await codeChallenge(verifier),
          state,
        }),
      );
    },
    // Al volver de Spotify. Devuelve "connected", "denied" o null si la
    // dirección no viene de Spotify. Quita ?code=… de la barra.
    async finishLogin() {
      const params = new URLSearchParams(place.search ?? "");
      const code = params.get("code");
      const error = params.get("error");
      const state = params.get("state");
      if (!code && !error) return null;
      const pending = saved.pending;
      if (!pending || state !== pending.state) return null;
      delete saved.pending;
      keep();
      history?.replaceState?.(null, "", redirectUriFor(place));
      if (error) return "denied";
      await tokenRequest({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUriFor(place),
        client_id: saved.clientId,
        code_verifier: pending.verifier,
      });
      return "connected";
    },
    async player() {
      return readPlayback(await request("GET", "/me/player?additional_types=episode"));
    },
    async control(action) {
      const [method, path] = CONTROLS[action] ?? [];
      if (!method) throw new SpotifyError("Esa acción no existe.");
      await request(method, path);
    },
    // Saltar a un momento de la canción (tocar una línea de la letra).
    async seek(ms) {
      await request("PUT", `/me/player/seek?position_ms=${Math.max(0, Math.round(ms))}`);
    },
    async playUri(uri) {
      await request("PUT", "/me/player/play", { uris: [uri] });
    },
    async search(query) {
      const params = new URLSearchParams({ q: query, type: "track", limit: "5" });
      const data = await request("GET", `/search?${params}`);
      return (data?.tracks?.items ?? [])
        .map((item) => ({
          title: String(item?.name ?? "").slice(0, 120),
          artist: namesOf(item?.artists).slice(0, 120),
          album: String(item?.album?.name ?? "").slice(0, 120),
          kind: "Canción",
          url: SPOTIFY_WEB.test(item?.external_urls?.spotify ?? "") ? item.external_urls.spotify : "",
          uri: String(item?.uri ?? ""),
        }))
        .filter((item) => item.title && /^spotify:track:/.test(item.uri));
    },
  };
}
