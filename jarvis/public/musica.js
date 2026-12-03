// ERA Música: página propia, fuera de Claude, para controlar Spotify con su
// API (spotify.js): portada, avance, ⏮ ⏯ ⏭, buscar y poner. Dentro de Claude
// eso no se puede (el conector no pausa ni da portadas, y una página de
// Claude no carga imágenes de fuera); por eso ERA enlaza aquí. Se publica en
// GitHub Pages (scripts/build-musica.mjs → musica/index.html).

import { createLyrics, lineAt } from "./letras.js";
import { createSpotifyWeb, playTime } from "./spotify.js";

const web = createSpotifyWeb();
const lyrics = createLyrics();
// La vista de la letra: qué canción enseña, sus líneas y si sigue sola.
const letra = { open: false, key: null, lines: null, index: -2, timer: null, touched: 0, opener: null };
const LYRICS_NOTES = {
  missing: "No encontré la letra de esta canción. LRCLIB la hace la comunidad y no tiene todas.",
  instrumental: "Esta canción es instrumental: no tiene letra.",
  error: "No pude buscar la letra. Revisa tu internet y toca «Letra» otra vez.",
};
const byId = (id) => document.getElementById(id);
const live = {
  now: null, // lo que suena (readPlayback) o null
  at: 0, // cuándo se leyó, para mover el avance entre lecturas
  busy: false,
  results: [],
};
let toastTimer = null;

function toast(text) {
  const box = byId("toast");
  box.textContent = text;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    box.hidden = true;
  }, 4000);
}

function show(section) {
  for (const id of ["setup", "connect", "player"]) byId(id).hidden = id !== section;
  byId("forget").hidden = section === "setup";
}

function render() {
  if (!web.clientId) {
    byId("redirect").textContent = web.redirectUri;
    return show("setup");
  }
  if (!web.connected) return show("connect");
  show("player");
  paint();
}

// Cuánto lleva la canción, contando lo que pasó desde la última lectura.
function elapsed() {
  const now = live.now;
  if (!now?.durationMs) return 0;
  const run = now.playing ? Date.now() - live.at : 0;
  return Math.min(now.durationMs, now.progressMs + run);
}

function paint() {
  const now = live.now;
  const cover = byId("cover");
  if (now?.cover) {
    if (cover.getAttribute("src") !== now.cover) cover.src = now.cover;
    cover.alt = now.album ? `Portada de «${now.album}»` : "Portada de la canción";
    // La portada ya viene validada (https://i.scdn.co/…); como texto de CSS.
    document.body.style.setProperty("--cover", `url(${JSON.stringify(now.cover)})`);
  } else document.body.style.removeProperty("--cover");
  cover.hidden = !now?.cover;
  byId("coverEmpty").hidden = Boolean(now?.cover);

  byId("title").textContent = now?.title || "No está sonando nada";
  byId("artist").textContent = now
    ? now.artist
    : "Abre Spotify en tu iPhone, iPad o compu y pon algo, o busca una canción aquí abajo.";
  byId("album").textContent = now?.album ?? "";
  byId("album").hidden = !now?.album;
  byId("paused").hidden = !now || now.playing;
  byId("device").textContent = now?.device ? `Sonando en ${now.device}` : "";
  byId("device").hidden = !now?.device;

  // Los dos botones de pausa (el del reproductor y el de la letra).
  const playing = Boolean(now?.playing);
  for (const toggle of document.querySelectorAll(".js-toggle")) {
    toggle.dataset.act = playing ? "pause" : "play";
    toggle.setAttribute("aria-label", playing ? "Pausar" : "Seguir");
    // Un <svg> no tiene la propiedad «hidden»: se pone o quita el atributo.
    toggle.querySelector(".icon-play").toggleAttribute("hidden", playing);
    toggle.querySelector(".icon-pause").toggleAttribute("hidden", !playing);
  }
  // Si cambió la canción con la letra abierta, se busca la nueva.
  if (letra.open && (now?.uri ?? "") !== letra.key) loadLyrics();

  byId("progress").hidden = !now?.durationMs;
  if (now?.durationMs) {
    byId("total").textContent = playTime(now.durationMs);
    byId("bar").setAttribute("aria-valuemax", String(Math.round(now.durationMs / 1000)));
  }
  tick();
}

function tick() {
  const now = live.now;
  if (!now?.durationMs) return;
  const done = elapsed();
  byId("elapsed").textContent = playTime(done);
  byId("fill").style.setProperty("--avance", (done / now.durationMs).toFixed(4));
  byId("bar").setAttribute("aria-valuenow", String(Math.round(done / 1000)));
}

async function refresh() {
  if (!web.connected || live.busy) return;
  live.busy = true;
  try {
    live.now = await web.player();
    live.at = Date.now();
    byId("message").textContent = "";
  } catch (error) {
    console.warn("[ERA Música]", error);
    byId("message").textContent = error.message;
    if (error.reconnect) live.now = null;
  } finally {
    live.busy = false;
    render();
  }
}

async function control(action) {
  try {
    await web.control(action);
    // Pausa y seguir se ven al momento; Spotify tarda un poco en reflejarlo.
    if (live.now && (action === "play" || action === "pause")) {
      live.now = { ...live.now, progressMs: elapsed(), playing: action === "play" };
      live.at = Date.now();
      paint();
    }
    setTimeout(refresh, 450);
  } catch (error) {
    console.warn("[ERA Música]", error);
    toast(error.message);
    if (error.reconnect) render();
  }
}

function paintResults(query) {
  const list = byId("results");
  const note = byId("searchNote");
  list.replaceChildren(
    ...live.results.map((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "result";
      button.dataset.uri = item.uri;
      button.setAttribute("aria-label", `Poner «${item.title}»`);
      const text = document.createElement("span");
      const title = document.createElement("strong");
      title.textContent = item.title;
      const meta = document.createElement("small");
      meta.textContent = [item.artist, item.album].filter(Boolean).join(" · ");
      text.append(title, meta);
      button.append(text);
      button.insertAdjacentHTML(
        "beforeend",
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="relleno" d="M8 5.5v13l10.5-6.5z"/></svg>',
      );
      const row = document.createElement("li");
      row.append(button);
      return row;
    }),
  );
  note.hidden = live.results.length > 0;
  note.textContent = `No encontré canciones con «${query}».`;
}

async function search(event) {
  event.preventDefault();
  const query = byId("query").value.trim();
  if (!query) return;
  const note = byId("searchNote");
  note.hidden = false;
  note.textContent = "Buscando…";
  try {
    live.results = await web.search(query);
    paintResults(query);
  } catch (error) {
    console.warn("[ERA Música]", error);
    note.textContent = error.message;
  }
}

async function playFound(uri) {
  const item = live.results.find((found) => found.uri === uri);
  try {
    await web.playUri(uri);
    toast(item ? `Poniendo «${item.title}».` : "Poniendo la canción.");
    setTimeout(refresh, 600);
  } catch (error) {
    console.warn("[ERA Música]", error);
    toast(error.message);
  }
}

// ---------- La letra ----------

function lyricsNote(text) {
  byId("lyricsNote").textContent = text;
  byId("lyricsNote").hidden = false;
  byId("lines").hidden = true;
  byId("lyricsText").hidden = true;
}

async function loadLyrics() {
  const now = live.now;
  const key = now?.uri ?? "";
  letra.key = key;
  letra.lines = null;
  letra.index = -2;
  byId("lyricsTitle").textContent = now?.title || "No está sonando nada";
  byId("lyricsArtist").textContent = now?.artist ?? "";
  if (!now) return lyricsNote("Pon algo en Spotify y aquí sale la letra.");
  lyricsNote("Buscando la letra…");
  const found = await lyrics.find(now);
  if (letra.key !== key || !letra.open) return; // cambió la canción o se cerró
  if (found.status === "synced") {
    letra.lines = found.lines;
    byId("lines").replaceChildren(
      ...found.lines.map((line) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.at = String(line.at);
        button.textContent = line.text || "♪";
        const row = document.createElement("li");
        row.append(button);
        return row;
      }),
    );
    byId("lyricsNote").hidden = true;
    byId("lines").hidden = false;
    letra.touched = 0;
    tickLyrics();
  } else if (found.status === "plain") {
    byId("lyricsText").textContent = found.text;
    byId("lyricsNote").hidden = true;
    byId("lyricsText").hidden = false;
    byId("lyricsBody").scrollTo(0, 0);
  } else lyricsNote(LYRICS_NOTES[found.status] ?? LYRICS_NOTES.missing);
}

// Ilumina la línea que suena y la deja al centro, salvo que Emilio esté
// recorriendo la letra con el dedo (unos segundos sin seguir sola).
function tickLyrics() {
  if (!letra.open || !letra.lines) return;
  const index = lineAt(letra.lines, elapsed());
  if (index === letra.index) return;
  letra.index = index;
  const rows = byId("lines").children;
  for (let i = 0; i < rows.length; i++) {
    rows[i].classList.toggle("ahora", i === index);
    rows[i].classList.toggle("ya", i < index);
  }
  if (index >= 0 && Date.now() - letra.touched > 4000) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    rows[index].scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }
}

function openLyrics() {
  letra.open = true;
  letra.opener = document.activeElement;
  byId("lyrics").hidden = false;
  document.body.classList.add("con-letra");
  loadLyrics();
  byId("lyricsClose").focus();
  clearInterval(letra.timer);
  letra.timer = setInterval(tickLyrics, 250);
}

function closeLyrics() {
  if (!letra.open) return;
  letra.open = false;
  clearInterval(letra.timer);
  byId("lyrics").hidden = true;
  document.body.classList.remove("con-letra");
  letra.opener?.focus?.();
}

// Tocar una línea: la canción salta a ese momento.
async function seekTo(at) {
  try {
    await web.seek(at);
    if (live.now) {
      live.now = { ...live.now, progressMs: at };
      live.at = Date.now();
    }
    letra.touched = 0;
    letra.index = -2;
    tickLyrics();
  } catch (error) {
    console.warn("[ERA Música]", error);
    toast(error.message);
  }
}

function bind() {
  byId("setupForm").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!web.setClientId(byId("clientId").value)) {
      toast("Ese Client ID no se ve bien: son 32 letras y números, sin espacios.");
      return;
    }
    render();
  });
  byId("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(web.redirectUri);
      toast("Dirección copiada.");
    } catch {
      toast("Cópiala a mano: mantén presionada la dirección.");
    }
  });
  byId("connectBtn").addEventListener("click", () => web.login().catch((error) => toast(error.message)));
  const forget = () => {
    web.forget();
    live.now = null;
    live.results = [];
    byId("results").replaceChildren();
    render();
  };
  byId("changeId").addEventListener("click", forget);
  byId("forget").addEventListener("click", forget);
  document.addEventListener("click", (event) => {
    const action = event.target.closest(".controles [data-act]")?.dataset.act;
    if (action) control(action);
  });
  byId("lyricsOpen").addEventListener("click", openLyrics);
  byId("lyricsClose").addEventListener("click", closeLyrics);
  byId("lines").addEventListener("click", (event) => {
    const at = event.target.closest("[data-at]")?.dataset.at;
    if (at !== undefined) seekTo(Number(at));
  });
  // Si Emilio recorre la letra con el dedo, deja de seguir sola un rato.
  for (const type of ["touchmove", "wheel"])
    byId("lyricsBody").addEventListener(type, () => (letra.touched = Date.now()), { passive: true });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && letra.open) closeLyrics();
  });
  byId("searchForm").addEventListener("submit", search);
  byId("results").addEventListener("click", (event) => {
    const uri = event.target.closest("[data-uri]")?.dataset.uri;
    if (uri) playFound(uri);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refresh();
  });
}

async function start() {
  bind();
  try {
    const result = await web.finishLogin();
    if (result === "connected") toast("Spotify conectado.");
    else if (result === "denied") toast("No diste permiso en Spotify. Inténtalo otra vez.");
  } catch (error) {
    toast(error.message);
  }
  render();
  refresh();
  setInterval(tick, 1000);
  // Cada 4 s mientras se ve la página: lo que cambie en Spotify llega solo.
  setInterval(() => {
    if (document.visibilityState === "visible") refresh();
  }, 4000);
}

start();
