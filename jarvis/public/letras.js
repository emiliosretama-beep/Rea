// Letras para ERA Música, de LRCLIB (lrclib.net): base abierta y gratis,
// hecha por la comunidad, sin clave. La API de Spotify no da letras.
//   GET /api/get?track_name&artist_name&album_name&duration(s) → un registro o 404
//   GET /api/search?track_name&artist_name → lista de registros
//   registro: { trackName, artistName, albumName, duration (s), instrumental,
//               plainLyrics, syncedLyrics } (syncedLyrics en formato LRC)
// Solo viaja el nombre de la canción, el artista y el álbum.

const LRCLIB = "https://lrclib.net/api";
// LRCLIB pide que cada app se identifique; en el navegador, con esta cabecera.
const LRCLIB_CLIENT = "ERA Musica (https://github.com/emiliosretama-beep/Rea)";
const STAMP = /\[(\d+):([0-5]\d)(?:[.:](\d{1,3}))?\]/g;
const LRC_META = /^\[[a-z][a-z0-9_-]*:.*\]$/i;

// LRC → [{ at (ms), text }] en orden. Una línea puede traer varias marcas.
export function parseLrc(lrc) {
  const lines = [];
  for (const raw of String(lrc ?? "").replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line || LRC_META.test(line)) continue;
    const stamps = [...line.matchAll(STAMP)];
    if (!stamps.length) continue;
    const text = line.replace(STAMP, "").trim();
    for (const [, min, sec, frac = ""] of stamps)
      lines.push({ at: (Number(min) * 60 + Number(sec)) * 1000 + (frac ? Math.round((Number(frac) / 10 ** frac.length) * 1000) : 0), text });
  }
  return lines.sort((a, b) => a.at - b.at);
}

// La línea que suena en `ms` (-1 si aún no empieza la primera).
export function lineAt(lines, ms) {
  let found = -1;
  for (let i = 0; i < lines.length && lines[i].at <= ms; i++) found = i;
  return found;
}

// «Canción - Remastered 2011 (feat. X)» → «Canción»: así se escribe en LRCLIB.
export function cleanTitle(title) {
  return String(title ?? "")
    .replace(/\s+-\s+.*$/, "")
    .replace(/\s*[([](?:feat\.?|ft\.?|with|con)\s[^)\]]*[)\]]/gi, "")
    .trim();
}

const firstArtist = (artist) => String(artist ?? "").split(",")[0].trim();

// De una lista de LRCLIB, la que mejor cuadra: duración parecida (±5 s) y,
// entre esas, la sincronizada.
export function pickLyrics(results, durationMs) {
  const seconds = durationMs / 1000;
  const near = (Array.isArray(results) ? results : []).filter(
    (item) => item && (!durationMs || Math.abs((item.duration ?? 0) - seconds) <= 5),
  );
  return near.find((item) => item.syncedLyrics) ?? near.find((item) => item.plainLyrics || item.instrumental) ?? null;
}

// Registro de LRCLIB → lo que enseña la página.
export function readLyrics(item) {
  if (!item) return { status: "missing" };
  if (item.instrumental) return { status: "instrumental" };
  const lines = parseLrc(item.syncedLyrics);
  if (lines.length) return { status: "synced", lines };
  const text = String(item.plainLyrics ?? "").trim();
  return text ? { status: "plain", text } : { status: "missing" };
}

// Busca la letra de lo que suena (readPlayback de spotify.js), con caché
// por canción. Nunca rechaza: { status: "synced" | "plain" | "instrumental"
// | "missing" | "error" }.
export function createLyrics({ fetchImpl = (...args) => globalThis.fetch(...args) } = {}) {
  const cache = new Map();
  const get = async (path, params) => {
    const response = await fetchImpl(`${LRCLIB}${path}?${new URLSearchParams(params)}`, {
      headers: { "Lrclib-Client": LRCLIB_CLIENT },
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`LRCLIB ${response.status}`);
    return response.json();
  };
  async function look(now) {
    const artist = firstArtist(now.artist);
    const params = { track_name: now.title, artist_name: artist };
    if (now.album) params.album_name = now.album;
    if (now.durationMs) params.duration = String(Math.round(now.durationMs / 1000));
    const exact = await get("/get", params);
    const found = readLyrics(exact);
    if (found.status !== "missing") return found;
    const list = await get("/search", { track_name: cleanTitle(now.title), artist_name: artist });
    return readLyrics(pickLyrics(list, now.durationMs));
  }
  return {
    async find(now) {
      if (!now?.title) return { status: "missing" };
      const key = now.uri || `${now.title}\u0001${now.artist}`;
      if (!cache.has(key))
        cache.set(
          key,
          look(now).catch((error) => {
            cache.delete(key); // un fallo de red se puede reintentar
            console.warn("[ERA Música] letra:", error);
            return { status: "error" };
          }),
        );
      return cache.get(key);
    },
  };
}
