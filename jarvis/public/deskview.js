// Modo escritorio: Jarvis a pantalla completa como tablero de botones y
// widgets, pensado para un iPad o iPhone viejo de pie en el escritorio.
// - Páginas que se deslizan; la rejilla tiene 2 columnas en iPhone, 4 en iPad
//   vertical y 6 en horizontal o escritorio.
// - Modo Editar: agregar, quitar, mover y cambiar color, icono y tamaño de
//   cada botón, y crear, renombrar, mover y borrar páginas. Todo se guarda en
//   la base, así que llega al otro dispositivo en segundos.
// - Widgets: reloj, temporizador de enfoque (compartido entre dispositivos) y
//   foco del día.
// - Pantalla encendida con la Wake Lock API cuando el navegador la permite.
import {
  DESK_COLORS,
  DESK_ICONS,
  DESK_KINDS,
  DESK_SIZES,
  DESK_GROUP_LOOK,
  DESK_VERSION,
  defaultDesk,
  deskUpgrade,
  deskTileLabel,
  pomodoroFinished,
  pomodoroLeft,
  pomodoroPause,
  pomodoroReset,
  pomodoroStart,
  pomodoroSwitch,
} from "./desk.js";
import { PROJECT_STATUS, SKILLS, projectPrompt, skillPrompt } from "./mando.js";
import { dateKey, monthGrid, parseDateKey } from "./agenda.js";
import { AVISO_STATES, avisoAgo, avisoText, newAvisos } from "./avisos.js";
import {
  CLAUDE_CODE,
  CONNECTOR_DENIED,
  SESSION_STATES,
  SPOTIFY,
  alertText,
  connectorFix,
  connectorMessage,
  errorDetail,
  createConnectors,
  readNowPlaying,
  readSessions,
  sessionAlerts,
  sessionUrl,
} from "./connectors.js";
import { $, copyText, el, icon } from "./ui.js";
import { MUSIC_SHORTCUTS, playTime, readSearch, shortcutUrl } from "./spotify.js";

const DESK_PREFS = { page: "jarvis:desk:page", awake: "jarvis:desk:awake" };
const DESK_GUIDE_ID = "guia";

// Preferencias de este dispositivo (no se sincronizan). El almacenamiento
// puede no estar disponible: entonces se usa el valor por defecto.
function readPref(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function writePref(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Sin almacenamiento solo se pierde la preferencia.
  }
}

const CLOCK_TIME = new Intl.DateTimeFormat("es-MX", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const CLOCK_DATE = new Intl.DateTimeFormat("es-MX", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

// "martes, 2 de diciembre" → "Martes, 2 de diciembre" (en español solo la
// primera letra va en mayúscula).
function clockDate(now) {
  const text = CLOCK_DATE.format(now);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function mmss(ms) {
  const total = Math.ceil(ms / 1000);
  const minutes = Math.floor(total / 60);
  return `${String(minutes).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

const RING = 2 * Math.PI * 52;

const CAL_MONTH_FORMAT = new Intl.DateTimeFormat("es-MX", {
  month: "long",
  year: "numeric",
});
const CAL_DAY_FORMAT = new Intl.DateTimeFormat("es-MX", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
// Lunes primero; X es miércoles, como en los calendarios en español.
const CAL_WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];
const upperFirst = (text) => text.charAt(0).toUpperCase() + text.slice(1);
// Cada cuánto se revisan las sesiones de Claude Code (el mínimo es ~30 s).
const CLAUDE_REFRESH_MS = 30_000;

function deskGuide() {
  const steps = [
    "Conéctalo al cargador: va a estar encendido todo el día.",
    "Ajustes → Pantalla y brillo → Bloqueo automático → Nunca. En iPhone, con el modo de bajo consumo activado el bloqueo se queda en 30 segundos: apágalo.",
    "Abre ERA y toca Escritorio. El botón del sol mantiene la pantalla encendida mientras esté abierto, si tu navegador lo permite.",
    "Para dejarlo fijo en ERA: Ajustes → Accesibilidad → Acceso guiado → actívalo y pon un código. Con ERA abierto, presiona 3 veces el botón lateral (o el de inicio) y toca Iniciar. Para salir: otra vez 3 veces y tu código.",
    "De noche, baja el brillo desde el Centro de control.",
  ];
  // El ancho de lectura va en el texto, no en la página: cada página del
  // carrusel tiene que medir lo mismo para que el imán alinee bien.
  return el(
    "section",
    {
      class: "desk-page desk-guide",
      "data-page": DESK_GUIDE_ID,
      "aria-label": "Guía: dejarlo fijo",
    },
    el(
      "div",
      { class: "desk-guide-body" },
      el("h3", { text: "Dejar un iPad o iPhone viejo fijo como panel" }),
      el("ol", {}, ...steps.map((step) => el("li", { text: step }))),
      el("h3", { text: "Lo que no se puede desde aquí" }),
      el("p", {
        text: "ERA vive dentro de claude.ai, así que no puede abrirse a pantalla completa sin barras al agregarlo a la pantalla de inicio, ni mandar notificaciones del sistema, ni controlar una computadora.",
      }),
    ),
  );
}

// `save(change)`: cambio sobre el almacén; null si falló (ya avisó).
// `ask(text)`: manda un mensaje a Jarvis. `speech()`: la voz, o null.
// `spotifyWeb`: la API de Spotify (spotify.js) en la versión independiente;
// null dentro de Claude, donde la música va por el conector.
export function createDeskView({ save, toast, ask, speech, onOpenChange, spotifyWeb = null }) {
  const desk = $("#desk");
  const pagesBox = $("#deskPages");
  const tabs = $("#deskTabs");
  let store = null;
  let open = false;
  let editing = false;
  let currentPage = readPref(DESK_PREFS.page, "");
  let seeding = false;
  let ticker = null;
  let wakeLock = null;
  let audio = null;
  let alertedFor = 0;
  let sheet = null; // { tile } mientras el editor de un botón está abierto
  let pageOrder = "";
  let observer = null;
  let opener = null;
  // Widgets que hablan con conectores (connectors.js) y el calendario.
  const connectors = createConnectors();
  const live = {
    claude: { status: "idle", sessions: [], message: "", seen: null },
    music: { status: "idle", now: null, message: "" },
    // Lo que se buscó en el mosaico de música.
    search: { status: "idle", items: [], query: "", message: "" },
  };
  let musicTimer = null;
  let musicBusy = false;
  let musicHelpOpen = false; // la ayuda de los Atajos sigue abierta al repintar
  let stopClaude = null;
  // Ids de avisos ya vistos; null hasta la primera lectura buena de la base.
  let avisosSeen = null;
  let claudeStarting = false;
  const todayDate = new Date();
  const cal = {
    year: todayDate.getFullYear(),
    month: todayDate.getMonth(),
    selected: dateKey(todayDate),
  };

  const pages = () => store?.deskPages ?? [];
  const tilesOf = (pageId) =>
    (store?.deskTiles ?? []).filter((tile) => tile.page === pageId);
  const projects = () => store?.projects ?? [];

  // ---------- Copiar y avisar ----------

  async function copyOut(text, what) {
    if (await copyText(text)) {
      toast.show(`${what} copiado. Pégalo en Claude Code.`);
      return;
    }
    const area = $("#deskCopyArea");
    area.value = text;
    $("#deskCopy").hidden = false;
    area.focus();
    area.select();
  }

  function note(text) {
    $("#deskNote").textContent = text;
    $("#deskNote").hidden = !text;
  }

  // ---------- Sonido y voz al terminar el temporizador ----------

  // Safari solo deja sonar después de un toque: el primero en el escritorio
  // prepara el audio.
  function unlockAudio() {
    if (audio) return;
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) return;
    try {
      audio = new Context();
      audio.resume?.().catch(() => {});
    } catch {
      audio = null;
    }
  }

  function chime() {
    if (!audio) return;
    const start = audio.currentTime + 0.05;
    [0, 0.32, 0.64].forEach((offset, i) => {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.frequency.value = i === 2 ? 1046 : 784;
      gain.gain.setValueAtTime(0.0001, start + offset);
      gain.gain.exponentialRampToValueAtTime(0.25, start + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.28);
      tone.connect(gain).connect(audio.destination);
      tone.start(start + offset);
      tone.stop(start + offset + 0.3);
    });
  }

  // Aviso con sonido, en pantalla y en voz alta (si la voz está encendida).
  function announce(text) {
    chime();
    toast.show(text);
    const voice = speech();
    if (voice && !voice.settings?.muted) voice.say(text);
  }

  function announceEnd(state) {
    announce(
      state.phase === "focus"
        ? "Terminó tu bloque de enfoque. Toma un descanso."
        : "Terminó el descanso. ¿Otro bloque?",
    );
  }

  // ---------- Pantalla encendida ----------

  const awakeWanted = () => readPref(DESK_PREFS.awake, "1") === "1";

  function renderAwake() {
    const button = $("#deskAwake");
    button.setAttribute("aria-pressed", String(awakeWanted()));
    button.setAttribute(
      "aria-label",
      awakeWanted()
        ? "Pantalla encendida: toca para dejar que se apague"
        : "Mantener la pantalla encendida",
    );
    button.classList.toggle("is-on", Boolean(wakeLock));
  }

  async function keepAwake() {
    if (!open || !awakeWanted() || wakeLock) return renderAwake();
    if (!navigator.wakeLock?.request) {
      note("Este navegador no deja mantener la pantalla encendida. Usa la guía: Bloqueo automático → Nunca.");
      return renderAwake();
    }
    try {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => {
        wakeLock = null;
        renderAwake();
      });
      note("");
    } catch {
      note("Aquí no se pudo mantener la pantalla encendida. Usa la guía: Bloqueo automático → Nunca.");
    }
    renderAwake();
  }

  function letSleep() {
    wakeLock?.release?.().catch(() => {});
    wakeLock = null;
    renderAwake();
  }

  // ---------- Widgets que cambian solos ----------

  function tick() {
    const now = Date.now();
    const song = live.music.now;
    if (song?.durationMs) {
      const elapsed = musicElapsed();
      for (const node of desk.querySelectorAll("[data-music-elapsed]")) node.textContent = playTime(elapsed);
      for (const node of desk.querySelectorAll("[data-music-fill]"))
        node.style.setProperty("--avance", (elapsed / song.durationMs).toFixed(4));
    }
    for (const node of desk.querySelectorAll("[data-clock-time]"))
      node.textContent = CLOCK_TIME.format(now);
    for (const node of desk.querySelectorAll("[data-clock-date]"))
      node.textContent = clockDate(now);
    const state = store?.pomodoro;
    if (!state) return;
    const full = (state.phase === "break" ? state.breakMin : state.focusMin) * 60_000;
    const left = pomodoroLeft(state, now);
    const done = pomodoroFinished(state, now);
    for (const node of desk.querySelectorAll("[data-pomo-left]"))
      node.textContent = done ? "00:00" : mmss(left);
    for (const node of desk.querySelectorAll("[data-pomo-arc]"))
      node.style.strokeDashoffset = String(RING * (1 - left / full));
    if (done && alertedFor !== state.endsAt) {
      alertedFor = state.endsAt;
      announceEnd(state);
      renderPages();
    }
  }

  function startTicking() {
    clearInterval(ticker);
    tick();
    ticker = setInterval(tick, 1000);
  }

  // ---------- Mosaicos ----------

  function tileFrame(tile, ...content) {
    const color = DESK_COLORS[tile.color]?.hex ?? DESK_COLORS.gris.hex;
    return el(
      "div",
      {
        class: `tile tile--${tile.size} tile--${tile.kind}`,
        "data-tile": tile.id,
        style: `--tile: ${color}`,
      },
      ...content,
    );
  }

  function tileFace(tile, extra) {
    return [
      el("span", { class: "tile-icon", html: icon(tile.icon) }),
      el("span", { class: "tile-label", text: deskTileLabel(tile, projects()) }),
      extra ?? null,
    ];
  }

  function clockTile(tile) {
    const now = Date.now();
    return tileFrame(
      tile,
      el("span", {
        class: "clock-time",
        "data-clock-time": true,
        text: CLOCK_TIME.format(now),
      }),
      el("span", {
        class: "clock-date",
        "data-clock-date": true,
        text: clockDate(now),
      }),
    );
  }

  function pomodoroTile(tile) {
    const state = store.pomodoro;
    const now = Date.now();
    const done = pomodoroFinished(state, now);
    const full = (state.phase === "break" ? state.breakMin : state.focusMin) * 60_000;
    const left = pomodoroLeft(state, now);
    const ring = `<svg class="pomo-ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="pomo-track" cx="60" cy="60" r="52"/><circle class="pomo-arc" data-pomo-arc cx="60" cy="60" r="52" stroke-dasharray="${RING.toFixed(2)}" style="stroke-dashoffset:${(RING * (1 - left / full)).toFixed(2)}"/></svg>`;
    const phase = state.phase === "break" ? "Descanso" : "Enfoque";
    const button = (act, label, name, main = false) =>
      el("button", {
        type: "button",
        class: main ? "pomo-btn pomo-btn--main" : "pomo-btn",
        "data-pomo": act,
        "aria-label": label,
        html: `${icon(name)}<span>${label}</span>`,
      });
    let controls;
    if (done)
      controls = [
        button("next", state.phase === "focus" ? "Empezar descanso" : "Otro bloque", "play", true),
        button("reset", "Reiniciar", "reset"),
      ];
    else if (state.running)
      controls = [button("pause", "Pausar", "pause", true), button("reset", "Reiniciar", "reset")];
    else
      controls = [
        button("start", state.left < full ? "Seguir" : "Empezar", "play", true),
        button("switch", state.phase === "focus" ? "Descanso" : "Enfoque", "swap"),
      ];
    const frame = tileFrame(
      tile,
      el(
        "div",
        { class: "pomo-dial" },
        el("span", { class: "pomo-svg", html: ring }),
        el(
          "div",
          { class: "pomo-read" },
          el("span", { class: "pomo-phase", text: done ? "¡Terminó!" : phase }),
          el("span", {
            class: "pomo-left",
            "data-pomo-left": true,
            text: done ? "00:00" : mmss(left),
          }),
        ),
      ),
      el("div", { class: "pomo-actions" }, ...controls),
    );
    frame.classList.toggle("is-running", state.running && !done);
    frame.classList.toggle("is-done", done);
    frame.classList.toggle("is-break", state.phase === "break");
    return frame;
  }

  function focusTile(tile) {
    const focus = projects().find((project) => project.focus);
    return tileFrame(
      tile,
      el("span", { class: "tile-kicker", text: "Foco de hoy" }),
      el("strong", { class: "focus-tile-name", text: focus?.name ?? "Sin foco" }),
      el("span", {
        class: "focus-tile-next",
        text: focus
          ? focus.next || "Sin siguiente paso anotado."
          : "Elige uno con la estrella en el panel Mando.",
      }),
      focus
        ? el("button", {
            type: "button",
            class: "pomo-btn pomo-btn--main",
            "data-copy-focus": focus.id,
            text: "Copiar prompt",
          })
        : null,
    );
  }

  function actionTile(tile) {
    const face = tileFace(
      tile,
      tile.kind === "project"
        ? el("span", {
            class: "tile-sub",
            text:
              PROJECT_STATUS[projects().find((project) => project.id === tile.value)?.status] ??
              "Proyecto no encontrado",
          })
        : null,
    );
    if (tile.kind === "link" && !editing)
      return tileFrame(
        tile,
        el(
          "a",
          { class: "tile-hit", href: tile.value, target: "_blank", rel: "noopener" },
          ...face,
        ),
      );
    return tileFrame(
      tile,
      el("button", { type: "button", class: "tile-hit", "data-act": tile.kind }, ...face),
    );
  }

  // ---------- Calendario ----------

  // La pista «--:--» se ve solo mientras el campo de hora está vacío.
  function markTimeFields(root) {
    for (const input of root.querySelectorAll('.cal-add input[type="time"]'))
      input.parentElement.classList.toggle("has-value", Boolean(input.value));
  }

  function calendarTile(tile) {
    const today = dateKey(new Date());
    const events = store?.agenda ?? [];
    const perDay = new Map();
    for (const event of events) perDay.set(event.date, (perDay.get(event.date) ?? 0) + 1);
    const head = el(
      "div",
      { class: "cal-head" },
      el("button", {
        type: "button",
        class: "cal-nav",
        "data-cal": "prev",
        "aria-label": "Mes anterior",
        html: icon("left"),
      }),
      el("strong", {
        class: "cal-title",
        text: upperFirst(CAL_MONTH_FORMAT.format(new Date(cal.year, cal.month, 1))),
      }),
      el("button", {
        type: "button",
        class: "cal-nav",
        "data-cal": "next",
        "aria-label": "Mes siguiente",
        html: icon("right"),
      }),
    );
    const grid = el(
      "div",
      { class: "cal-grid" },
      ...CAL_WEEKDAYS.map((day) =>
        el("span", { class: "cal-wd", "aria-hidden": "true", text: day }),
      ),
    );
    for (const week of monthGrid(cal.year, cal.month))
      for (const day of week) {
        const count = perDay.get(day.key) ?? 0;
        const classes = [
          "cal-day",
          !day.inMonth && "is-out",
          day.key === today && "is-today",
          count && "has-events",
        ]
          .filter(Boolean)
          .join(" ");
        grid.append(
          el("button", {
            type: "button",
            class: classes,
            "data-day": day.key,
            "aria-pressed": String(day.key === cal.selected),
            "aria-label":
              upperFirst(CAL_DAY_FORMAT.format(parseDateKey(day.key))) +
              (count ? `, ${count} ${count === 1 ? "evento" : "eventos"}` : ""),
            text: String(day.day),
          }),
        );
      }
    const dayEvents = events.filter((event) => event.date === cal.selected);
    const list = el(
      "ul",
      { class: "cal-events" },
      ...(dayEvents.length
        ? dayEvents.map((event) =>
            el(
              "li",
              {},
              el("span", { class: "cal-time", text: event.time || "Todo el día" }),
              el("span", { class: "cal-text", text: event.text }),
              editing
                ? null
                : el("button", {
                    type: "button",
                    class: "cal-del",
                    "data-del-event": event.id,
                    "aria-label": `Borrar evento: ${event.text}`,
                    html: icon("close"),
                  }),
            ),
          )
        : [el("li", { class: "cal-none", text: "Nada agendado este día." })]),
    );
    const timeId = `calTime-${tile.id}`;
    const textId = `calText-${tile.id}`;
    const form = editing
      ? null
      : el(
          "form",
          { class: "cal-add", "data-cal-form": true, autocomplete: "off" },
          // Etiquetas visibles: en iPhone un campo de hora vacío es una caja en blanco.
          el(
            "div",
            { class: "cal-field" },
            el(
              "label",
              { class: "cal-label", for: timeId },
              "Hora",
              el("span", { class: "sr-only", text: " (opcional)" }),
            ),
            el("input", { id: timeId, name: "time", type: "time" }),
            // En iPhone un campo de hora vacío no muestra nada: esta pista sí.
            el("span", { class: "cal-hint", "aria-hidden": "true", text: "--:--" }),
          ),
          el(
            "div",
            { class: "cal-field" },
            el("label", { class: "cal-label", for: textId, text: "Evento" }),
            el("input", {
              id: textId,
              name: "text",
              type: "text",
              maxlength: "200",
              placeholder: "Nuevo evento",
              enterkeyhint: "done",
            }),
          ),
          el("button", { type: "submit", class: "pomo-btn pomo-btn--main", text: "Agregar" }),
        );
    const selected = parseDateKey(cal.selected) ?? new Date();
    return tileFrame(
      tile,
      head,
      grid,
      el("p", {
        class: "cal-when",
        text:
          (cal.selected === today ? "Hoy · " : "") +
          upperFirst(CAL_DAY_FORMAT.format(selected)),
      }),
      list,
      form,
    );
  }

  function moveMonth(step) {
    const next = new Date(cal.year, cal.month + step, 1);
    cal.year = next.getFullYear();
    cal.month = next.getMonth();
    renderPages();
  }

  function pickDay(key) {
    const date = parseDateKey(key);
    if (!date) return;
    cal.selected = key;
    cal.year = date.getFullYear();
    cal.month = date.getMonth();
    renderPages();
  }

  async function addEvent(form) {
    const time = form.elements.time.value;
    const text = form.elements.text.value.trim();
    if (!text) return form.elements.text.focus();
    // Se vacía ya; si no se guarda, el texto vuelve.
    form.elements.text.value = "";
    form.elements.time.value = "";
    markTimeFields(form);
    const saved = await save((current) =>
      current.addEvent({ date: cal.selected, time, text }),
    );
    if (!saved) {
      const again = pagesBox.querySelector(`#${CSS.escape(form.elements.text.id)}`);
      if (again && !again.value) again.value = text;
    }
  }

  async function removeEvent(id) {
    const removed = await save((current) => current.removeEvent(id));
    if (removed)
      toast.show("Evento borrado", {
        action: "Deshacer",
        onAction: () => save((current) => current.restoreEvent(removed)),
      });
  }

  // ---------- Alertas de Claude Code y música (conectores) ----------

  function liveHead(tile, title, note = "") {
    return el(
      "div",
      { class: "live-head" },
      el("span", { class: "tile-icon", html: icon(tile.icon) }),
      el("strong", { class: "tile-label", text: tile.label || title }),
      note ? el("span", { class: "live-note", text: note }) : null,
    );
  }

  function claudeTile(tile) {
    const state = live.claude;
    const body = [];
    if (state.status === "ok") {
      const shown = state.sessions.slice(0, tile.size === "l" ? 5 : 3);
      body.push(
        shown.length
          ? el(
              "ul",
              { class: "cc-list" },
              ...shown.map((session) => {
                const info = SESSION_STATES[session.state];
                return el(
                  "li",
                  {},
                  el(
                    "a",
                    {
                      // Naranja solo lo que espera a Emilio.
                      class: session.state === "blocked" ? "cc-item is-alert" : "cc-item",
                      href: sessionUrl(session.id),
                      target: "_blank",
                      rel: "noopener",
                    },
                    el("span", {
                      class: info.tone ? `pill pill--${info.tone}` : "pill",
                      text: info.label,
                    }),
                    el("b", { text: session.title }),
                    session.action ? el("small", { text: session.action }) : null,
                  ),
                );
              }),
            )
          : el("p", { class: "live-msg", text: "No hay sesiones recientes." }),
      );
      if (state.message) body.push(el("p", { class: "live-msg", text: state.message }));
      if (state.message && state.detail)
        body.push(el("small", { class: "live-detail", text: state.detail }));
    } else if (state.status === "loading") {
      body.push(el("p", { class: "live-msg", text: "Conectando con Claude Code…" }));
    } else {
      body.push(
        el("p", {
          class: "live-msg",
          text:
            state.status === "error"
              ? state.message
              : "Te aviso aquí, con sonido y en voz alta, cuando un chat de Claude Code termine o te necesite.",
        }),
      );
      if (state.status === "error" && state.detail)
        body.push(el("small", { class: "live-detail", text: state.detail }));
      const fix = state.status === "error" ? state.fix : "connect";
      const actions = el("div", { class: "pomo-actions live-actions" });
      if (fix)
        actions.append(
          el("button", {
            type: "button",
            class: "pomo-btn pomo-btn--main",
            "data-cc": fix,
            text: fix === "manage" ? "Abrir permisos" : "Conectar con Claude Code",
          }),
        );
      // Plan B si el permiso no se pudo pedir: activarlo a mano en el panel.
      if (state.status === "error" && fix === "connect")
        actions.append(
          el("button", { type: "button", class: "pomo-btn", "data-cc": "manage", text: "Permisos" }),
        );
      if (actions.children.length) body.push(actions);
    }
    return tileFrame(
      tile,
      liveHead(tile, "Claude Code", state.status === "ok" ? "en vivo" : ""),
      ...body,
    );
  }

  // ---------- Música (spotify.js) ----------
  // Dentro de Claude: el conector dice qué suena, busca y guarda; pausar y
  // saltar van con Atajos de iPhone. En la versión independiente: la API de
  // Spotify, con portada, avance y controles de verdad.

  function musicTile(tile) {
    const web = spotifyWeb;
    const head = liveHead(tile, "Spotify");
    if (web && !web.clientId) return tileFrame(tile, head, ...musicSetup(tile));
    if (web && !web.connected)
      return tileFrame(
        tile,
        head,
        el("p", {
          class: "live-msg",
          text: "Conecta tu Spotify para ver la portada y controlar la música desde ERA.",
        }),
        el(
          "div",
          { class: "pomo-actions music-actions" },
          el("button", { type: "button", class: "pomo-btn pomo-btn--main", "data-music": "connect", text: "Conectar Spotify" }),
          el("button", { type: "button", class: "pomo-btn", "data-music": "forget", text: "Cambiar Client ID" }),
        ),
      );
    const state = live.music;
    const now = state.now;
    const body = [];
    if (state.status === "error")
      body.push(
        el("p", { class: "live-msg", text: state.message }),
        state.detail ? el("small", { class: "live-detail", text: state.detail }) : null,
      );
    if (now?.title) body.push(musicNow(now));
    else if (state.status === "loading" || (web && state.status === "idle"))
      body.push(el("p", { class: "live-msg", text: "Preguntando a Spotify…" }));
    else if (now?.text) body.push(el("p", { class: "live-msg", text: now.text }));
    else if (state.status === "ok")
      body.push(
        el("p", {
          class: "live-msg",
          text: web
            ? "No está sonando nada. Abre Spotify y pon algo, o busca una canción aquí abajo."
            : "No está sonando nada en tu Spotify ahora. Pon algo y toca «¿Qué suena?».",
        }),
        // Lo que respondió el conector, por si sí sonaba (forma no reconocida).
        now?.raw ? el("small", { class: "live-detail", text: `Respuesta de Spotify: ${now.raw}` }) : null,
      );
    else if (state.status === "idle")
      body.push(el("p", { class: "live-msg", text: "Toca «¿Qué suena?» para ver la canción de Spotify." }));
    if (web && now?.durationMs) body.push(musicProgress(now));
    body.push(musicControls(now));
    const actions = el("div", { class: "pomo-actions music-actions" });
    if (!web)
      actions.append(
        el("button", { type: "button", class: "pomo-btn", "data-music": "now", text: "¿Qué suena?" }),
      );
    if (!web && now?.uri)
      actions.append(
        el("button", {
          type: "button",
          class: "pomo-btn",
          "data-music": "save",
          "aria-label": "Guardar en tu biblioteca de Spotify",
          html: `${icon("heart")}<span>Guardar</span>`,
        }),
      );
    actions.append(
      el("a", {
        class: "pomo-btn",
        href: now?.url || "https://open.spotify.com",
        target: "_blank",
        rel: "noopener",
        text: "Abrir Spotify",
      }),
    );
    if (web)
      actions.append(
        el("button", { type: "button", class: "pomo-btn", "data-music": "forget", text: "Desconectar" }),
      );
    return tileFrame(tile, head, ...body, actions, ...musicSearch(tile), web ? null : musicHelp());
  }

  function musicNow(now) {
    // Dentro de Claude no hay portada (la página no puede cargar imágenes de
    // Spotify): en su lugar, un cuadro con la nota.
    const cover = now.cover
      ? el("img", {
          class: "music-cover",
          src: now.cover,
          alt: now.album ? `Portada de «${now.album}»` : "Portada de la canción",
          width: 96,
          height: 96,
          decoding: "async",
        })
      : el("span", { class: "music-cover music-cover--empty", html: icon("music") });
    return el(
      "div",
      { class: "music-now" },
      cover,
      el(
        "div",
        { class: "music-text" },
        el("strong", { class: "music-title", text: now.title }),
        now.artist ? el("span", { class: "music-artist", text: now.artist }) : null,
        now.album ? el("span", { class: "music-album", text: now.album }) : null,
        now.paused ? el("span", { class: "live-note music-paused", text: "En pausa" }) : null,
      ),
    );
  }

  // Cuánto lleva la canción, contando lo que pasó desde la última lectura.
  function musicElapsed() {
    const now = live.music.now;
    if (!now?.durationMs) return 0;
    const run = now.paused ? 0 : Date.now() - (live.music.at ?? Date.now());
    return Math.min(now.durationMs, now.progressMs + run);
  }

  function musicProgress(now) {
    const elapsed = musicElapsed();
    return el(
      "div",
      { class: "music-progress" },
      el("span", { "data-music-elapsed": "", text: playTime(elapsed) }),
      el(
        "span",
        {
          class: "music-bar",
          role: "progressbar",
          "aria-label": "Avance de la canción",
          "aria-valuemin": "0",
          "aria-valuemax": String(Math.round(now.durationMs / 1000)),
          "aria-valuenow": String(Math.round(elapsed / 1000)),
        },
        el("span", {
          class: "music-bar-fill",
          "data-music-fill": "",
          style: `--avance: ${(elapsed / now.durationMs).toFixed(4)}`,
        }),
      ),
      el("span", { text: playTime(now.durationMs) }),
    );
  }

  // Con la API, botones. Dentro de Claude, enlaces a los Atajos de iPhone.
  function musicControls(now) {
    if (spotifyWeb) {
      const playing = Boolean(now?.title) && !now.paused;
      return el(
        "div",
        { class: "music-controls" },
        el("button", { type: "button", class: "music-ctl", "data-music": "prev", "aria-label": "Canción anterior", html: icon("prev") }),
        el("button", {
          type: "button",
          class: "music-ctl music-ctl--main",
          "data-music": playing ? "pause" : "play",
          "aria-label": playing ? "Pausar" : "Seguir",
          html: icon(playing ? "pause" : "play"),
        }),
        el("button", { type: "button", class: "music-ctl", "data-music": "next", "aria-label": "Canción siguiente", html: icon("next") }),
      );
    }
    return el(
      "div",
      { class: "music-controls" },
      ...MUSIC_SHORTCUTS.map((shortcut) =>
        el("a", {
          class: `music-ctl${shortcut.action === "toggle" ? " music-ctl--main" : ""}`,
          href: shortcutUrl(shortcut.name),
          target: "_blank",
          rel: "noopener",
          "data-shortcut": shortcut.action,
          "aria-label": `${shortcut.label} (atajo «${shortcut.name}»)`,
          html: icon(shortcut.icon),
        }),
      ),
    );
  }

  function musicSearch(tile) {
    const search = live.search;
    const id = `music-q-${tile.id}`;
    const form = el(
      "form",
      { class: "music-search", "data-music-search": "", role: "search", autocomplete: "off" },
      el("label", { class: "sr-only", for: id, text: "Buscar en Spotify" }),
      el("input", {
        id,
        type: "search",
        name: "q",
        placeholder: "Busca una canción o artista",
        enterkeyhint: "search",
        maxlength: "120",
      }),
      el("button", { type: "submit", class: "pomo-btn music-go", "aria-label": "Buscar en Spotify", html: icon("search") }),
    );
    const out = [form];
    if (search.status === "loading") out.push(el("p", { class: "live-msg", text: "Buscando…" }));
    else if (search.status === "error") out.push(el("p", { class: "live-msg", text: search.message }));
    else if (search.status === "ok" && !search.items.length)
      out.push(el("p", { class: "live-msg", text: `No encontré nada con «${search.query}».` }));
    else if (search.items.length)
      out.push(
        el(
          "ul",
          { class: "music-results", "aria-label": `Resultados de «${search.query}»` },
          ...search.items.map((item) => {
            const text = [
              el("strong", { text: item.title }),
              el("span", { text: [item.artist, item.kind].filter(Boolean).join(" · ") }),
            ];
            // Con la API se pone aquí mismo; con el conector se abre en Spotify.
            const action = spotifyWeb
              ? el(
                  "button",
                  { type: "button", class: "music-result", "data-music-play": item.uri, "aria-label": `Poner «${item.title}»` },
                  el("span", { class: "music-result-text" }, ...text),
                  el("span", { class: "music-result-go", html: icon("play") }),
                )
              : el(
                  "a",
                  { class: "music-result", href: item.url, target: "_blank", rel: "noopener", "aria-label": `Poner «${item.title}» en Spotify` },
                  el("span", { class: "music-result-text" }, ...text),
                  el("span", { class: "music-result-go", html: icon("play") }),
                );
            return el("li", {}, action);
          }),
        ),
      );
    return out;
  }

  function musicHelp() {
    return el(
      "details",
      { class: "music-help", open: musicHelpOpen },
      el("summary", { html: `${icon("right")}<span>Activar pausa y saltos (Atajos de iPhone y iPad)</span>` }),
      el(
        "ol",
        {},
        el("li", { text: "Son tres atajos, uno por botón. Cada uno lleva solo dos acciones, en este orden." }),
        el("li", { text: "«ERA Pausa»: «Reproducir/pausar» y después «Abrir app → Claude» (para regresar a ERA)." }),
        el("li", { text: "«ERA Siguiente»: «Avanzar» (la de ⏩) y después «Abrir app → Claude»." }),
        el("li", { text: "«ERA Anterior»: la de ⏪ (busca «retroceder» o «atrás») y después «Abrir app → Claude»." }),
        el("li", { text: "El nombre debe ser exacto: ERA los busca así. Para hacerlo rápido, deja presionado un atajo y toca «Duplicar»." }),
      ),
      el("p", {
        text: "No uses «Saltar al tiempo»: esa mueve la canción a un segundo exacto. La primera vez el iPhone pregunta si Claude puede abrir Atajos: toca «Permitir». Spotify no deja pausar ni saltar desde Claude; por eso van con Atajos.",
      }),
    );
  }

  function musicSetup(tile) {
    const id = `music-client-${tile.id}`;
    return [
      el("p", {
        class: "live-msg",
        text: "Para ver la portada y controlar la música, conecta tu app de Spotify (una sola vez):",
      }),
      el(
        "ol",
        { class: "music-steps" },
        el(
          "li",
          {},
          "En ",
          el("a", { href: "https://developer.spotify.com/dashboard", target: "_blank", rel: "noopener", text: "developer.spotify.com" }),
          " toca «Create app» y marca «Web API».",
        ),
        el(
          "li",
          {},
          "En «Redirect URIs» pega esta dirección: ",
          el("code", { class: "music-uri", text: spotifyWeb.redirectUri }),
          " ",
          el("button", { type: "button", class: "pomo-btn music-copy", "data-music": "copy-uri", text: "Copiar" }),
        ),
        el("li", { text: "Guarda, copia el Client ID de la app y pégalo aquí:" }),
      ),
      el(
        "form",
        { class: "music-search", "data-music-setup": "", autocomplete: "off" },
        el("label", { class: "sr-only", for: id, text: "Client ID de tu app de Spotify" }),
        el("input", {
          id,
          type: "text",
          name: "client",
          placeholder: "Pega el Client ID",
          autocapitalize: "off",
          spellcheck: "false",
          enterkeyhint: "done",
          maxlength: "64",
        }),
        el("button", { type: "submit", class: "pomo-btn pomo-btn--main", text: "Guardar" }),
      ),
    ];
  }

  function setClaude(patch) {
    live.claude = { ...live.claude, ...patch };
    renderPages();
  }

  function onSessions(result) {
    const sessions = readSessions(result?.payload);
    const alerts = sessionAlerts(live.claude.seen, sessions);
    // Varias a la vez (p. ej. al volver a abrir el escritorio): un solo aviso.
    if (alerts.length === 1) announce(alertText(alerts[0]));
    else if (alerts.length > 1)
      announce(`Claude Code: ${alerts.length} sesiones cambiaron y te esperan.`);
    const seen = new Map(sessions.map((session) => [session.id, session.state]));
    // Sin cambios no se redibuja: así no se mueve el cursor si Emilio escribe.
    const sign = sessions.map((s) => [s.id, s.state, s.title, s.action].join("\u0001")).join("\u0002");
    if (live.claude.status === "ok" && !live.claude.message && live.claude.sign === sign) {
      live.claude.seen = seen;
      return;
    }
    setClaude({ status: "ok", sessions, message: "", detail: "", seen, sign });
  }

  // Contrato de `mcp`: un fallo pasajero deja a la vista lo último que se vio
  // y la vigilancia sigue; una negativa (permiso, cuenta) borra lo mostrado.
  function claudeFailed(error) {
    console.warn("[ERA] Claude Code:", error);
    const message = connectorMessage(error, CLAUDE_CODE);
    const detail = errorDetail(error);
    if (!CONNECTOR_DENIED.has(error?.code)) {
      if (live.claude.status === "ok") return setClaude({ message, detail });
      setClaude({ status: "error", message, detail, fix: stopClaude ? "" : "connect" });
      // Se completa con el permiso y lo que claude.ai dice del conector.
      connectors.diagnose(CLAUDE_CODE, "list_sessions").then((extra) => {
        if (live.claude.status === "error" && live.claude.detail === detail)
          setClaude({ detail: `${detail} · ${extra}` });
      });
      return;
    }
    stopClaude?.();
    stopClaude = null;
    setClaude({
      status: "error",
      sessions: [],
      seen: null,
      sign: "",
      message,
      detail,
      fix: connectorFix(error),
    });
  }

  // Sin permiso todavía, espera a que Emilio toque «Conectar» (la primera
  // llamada es la que pregunta; una vigilancia nunca pregunta). Con permiso,
  // vigila sola cada 30 s mientras el escritorio está abierto.
  async function startClaude(fromTap = false) {
    if (stopClaude || claudeStarting || !open) return;
    claudeStarting = true;
    try {
      if (!(await connectors.ready()))
        return setClaude({
          status: "error",
          message: "Aquí no se pueden usar conectores. Abre ERA en claude.ai.",
          fix: "",
        });
      if (!fromTap) {
        const state = await connectors.state(CLAUDE_CODE);
        if (state === "unavailable")
          return setClaude({
            status: "error",
            message: "Esta vista no puede usar Claude Code. Abre ERA en claude.ai.",
            fix: "",
          });
        if (state === "denied")
          return setClaude({
            status: "error",
            sessions: [],
            message: "Le dijiste que no a Claude Code en esta página. Puedes activarlo en Permisos.",
            detail: "",
            fix: "manage",
          });
        if (state !== "granted") return setClaude({ status: "connect" });
        if ((await connectors.hasTool(CLAUDE_CODE, "list_sessions")) === false)
          return setClaude({
            status: "error",
            message: "Tu conector de Claude Code no deja ver la lista de sesiones desde una página.",
            fix: "",
          });
      }
      setClaude({ status: "loading", detail: "" });
      if (fromTap) {
        // Primero el diálogo de permiso de claude.ai; luego la primera lectura.
        // En fila con Spotify: dos preguntas a la vez chocan.
        const first = await connectors.exclusive(async () => {
          if ((await connectors.ask(CLAUDE_CODE)) === "denied") return null;
          return connectors.read(CLAUDE_CODE, "list_sessions", { limit: 20 });
        });
        if (!first)
          return setClaude({
            status: "error",
            sessions: [],
            message: "Le dijiste que no a Claude Code en esta página. Puedes activarlo en Permisos.",
            detail: "",
            fix: "manage",
          });
        onSessions(first);
      }
      if (!open || stopClaude) return;
      stopClaude = connectors.watch(
        CLAUDE_CODE,
        "list_sessions",
        { limit: 20 },
        (event) => (event.type === "data" ? onSessions(event.result) : claudeFailed(event.error)),
        CLAUDE_REFRESH_MS,
      );
    } catch (error) {
      claudeFailed(error);
    } finally {
      claudeStarting = false;
    }
  }

  async function managePermissions() {
    if (!(await connectors.manage()))
      return toast.show("Abre el menú Permisos de ERA en claude.ai y activa Claude Code.");
    stopClaude?.();
    stopClaude = null;
    startClaude(false);
  }

  function startLive() {
    if (open && (store?.deskTiles ?? []).some((tile) => tile.kind === "claude"))
      startClaude(false);
    if (open && spotifyWeb?.connected && hasMusicTile() && !musicTimer) startMusic();
  }

  function stopLive() {
    stopClaude?.();
    stopClaude = null;
    stopMusic();
  }

  const hasMusicTile = () => (store?.deskTiles ?? []).some((tile) => tile.kind === "music");

  // `quiet`: al volver a ERA (p. ej. después de un atajo) se actualiza sin
  // enseñar «Preguntando…».
  async function nowPlaying({ quiet = false } = {}) {
    if (spotifyWeb) return refreshWeb();
    if (live.music.status === "loading") return;
    if (!quiet) {
      live.music = { ...live.music, status: "loading" };
      renderPages();
    }
    try {
      const result = await connectors.exclusive(async () => {
        if ((await connectors.ask(SPOTIFY)) === "denied")
          throw { code: "not_in_manifest", message: "denied" };
        return connectors.read(SPOTIFY, "get_currently_playing", {});
      });
      live.music = { status: "ok", now: readNowPlaying(result), message: "", detail: "" };
    } catch (error) {
      console.warn("[ERA] Spotify:", error);
      live.music = {
        status: "error",
        now: null,
        message: connectorMessage(error, SPOTIFY),
        detail: errorDetail(error),
      };
    }
    renderPages();
  }

  async function saveSong() {
    const uri = live.music.now?.uri;
    if (!uri) return;
    try {
      await connectors.call(SPOTIFY, "save_to_library", { uri });
      toast.show("Guardada en tu biblioteca de Spotify.");
    } catch (error) {
      console.warn("[ERA] Spotify:", error);
      toast.show(`${connectorMessage(error, SPOTIFY)} (${errorDetail(error)})`);
    }
  }

  // Con la API: qué suena. Solo se repinta si cambió algo (el avance lo
  // mueve tick()), para no mover lo que Emilio escribe en el buscador.
  async function refreshWeb() {
    if (!spotifyWeb?.connected || musicBusy) return;
    musicBusy = true;
    try {
      const found = await spotifyWeb.player();
      const now = found ? { ...found, paused: !found.playing } : null;
      const sign = now ? [now.uri, now.paused, now.title, now.cover, now.durationMs].join("\u0001") : "-";
      const changed = live.music.status !== "ok" || live.music.sign !== sign;
      live.music = { status: "ok", now, at: Date.now(), message: "", detail: "", sign };
      if (changed) renderPages();
    } catch (error) {
      console.warn("[ERA] Spotify:", error);
      live.music = {
        ...live.music,
        status: "error",
        message: error.message,
        detail: error.status ? `Código ${error.status}${error.reason ? ` · ${error.reason}` : ""}` : "",
        sign: "",
      };
      renderPages();
    } finally {
      musicBusy = false;
    }
  }

  function startMusic() {
    stopMusic();
    if (!open || !spotifyWeb?.connected || !hasMusicTile()) return;
    refreshWeb();
    musicTimer = setInterval(() => {
      if (document.visibilityState === "visible") refreshWeb();
    }, 5000);
  }

  function stopMusic() {
    clearInterval(musicTimer);
    musicTimer = null;
  }

  async function musicControl(action) {
    try {
      await spotifyWeb.control(action);
      const now = live.music.now;
      // Pausa y seguir se ven al momento; Spotify tarda un poco en reflejarlo.
      if (now && (action === "play" || action === "pause")) {
        live.music = { ...live.music, now: { ...now, progressMs: musicElapsed(), paused: action === "pause" }, at: Date.now() };
        renderPages();
      }
      setTimeout(refreshWeb, 500);
    } catch (error) {
      console.warn("[ERA] Spotify:", error);
      toast.show(error.message);
      if (error.reconnect) renderPages();
    }
  }

  async function playFound(uri) {
    const item = live.search.items.find((found) => found.uri === uri);
    try {
      await spotifyWeb.playUri(uri);
      toast.show(item ? `Poniendo «${item.title}».` : "Poniendo la canción.");
      setTimeout(refreshWeb, 600);
    } catch (error) {
      console.warn("[ERA] Spotify:", error);
      toast.show(error.message);
    }
  }

  async function searchMusic(form) {
    const query = form.querySelector("input")?.value.trim() ?? "";
    if (!query || live.search.status === "loading") return;
    live.search = { status: "loading", items: [], query, message: "" };
    renderPages();
    try {
      const items = spotifyWeb
        ? await spotifyWeb.search(query)
        : readSearch(
            await connectors.exclusive(async () => {
              if ((await connectors.ask(SPOTIFY)) === "denied")
                throw { code: "not_in_manifest", message: "denied" };
              return connectors.call(SPOTIFY, "search", { prompt: query, language: "es-MX", limit: 6 });
            }),
          );
      live.search = { status: "ok", items, query, message: "" };
    } catch (error) {
      console.warn("[ERA] Spotify:", error);
      live.search = {
        status: "error",
        items: [],
        query,
        message: spotifyWeb ? error.message : `${connectorMessage(error, SPOTIFY)} (${errorDetail(error)})`,
      };
    }
    renderPages();
  }

  function setupSpotify(form) {
    const value = form.querySelector("input")?.value ?? "";
    if (!spotifyWeb.setClientId(value)) {
      toast.show("Ese Client ID no se ve bien: son 32 letras y números, sin espacios.");
      return;
    }
    toast.show("Client ID guardado. Ahora toca «Conectar Spotify».");
    renderPages();
  }

  async function musicAction(action) {
    if (action === "now") return nowPlaying();
    if (action === "save") return saveSong();
    if (!spotifyWeb) return;
    if (action === "connect")
      return spotifyWeb.login().catch((error) => toast.show(error.message));
    if (action === "forget") {
      spotifyWeb.forget();
      stopMusic();
      live.music = { status: "idle", now: null, message: "" };
      live.search = { status: "idle", items: [], query: "", message: "" };
      return renderPages();
    }
    if (action === "copy-uri") {
      const copied = await copyText(spotifyWeb.redirectUri);
      return toast.show(copied ? "Dirección copiada." : spotifyWeb.redirectUri);
    }
    return musicControl(action);
  }

  // ---------- Avisos de Claude Code (plan C, ver avisos.js) ----------

  function avisosTile(tile) {
    const now = Date.now();
    const avisos = store?.avisos ?? [];
    const shown = avisos.slice(0, tile.size === "l" ? 5 : tile.size === "m" ? 3 : 2);
    const list = shown.length
      ? el(
          "ul",
          { class: "cc-list" },
          ...shown.map((aviso) => {
            const info = AVISO_STATES[aviso.estado];
            const title = aviso.titulo || aviso.texto;
            const content = [
              el(
                "span",
                { class: "aviso-top" },
                el("span", { class: `pill pill--${info.tone}`, text: info.label }),
                el("small", { class: "aviso-when", text: avisoAgo(aviso.creadoEn, now) }),
              ),
              el("b", { text: title }),
              aviso.titulo && aviso.texto ? el("small", { text: aviso.texto }) : null,
            ];
            // Naranja solo lo que espera a Emilio.
            const cls = aviso.estado === "necesita" ? "cc-item is-alert" : "cc-item";
            const card = aviso.enlace
              ? el("a", { class: cls, href: aviso.enlace, target: "_blank", rel: "noopener" }, ...content)
              : el("div", { class: cls }, ...content);
            return el(
              "li",
              { class: "aviso" },
              card,
              editing
                ? null
                : el("button", {
                    type: "button",
                    class: "cal-del",
                    "data-del-aviso": aviso.id,
                    "aria-label": `Borrar aviso: ${title}`,
                    html: icon("close"),
                  }),
            );
          }),
        )
      : el("p", {
          class: "live-msg",
          text: "Sin avisos. Cuando un chat de Claude Code termine o te necesite, aparece aquí y te aviso con sonido y en voz alta.",
        });
    const more =
      avisos.length > shown.length
        ? el("small", { class: "live-foot", text: `Y ${avisos.length - shown.length} más.` })
        : null;
    const clear =
      !editing && avisos.length > 1
        ? el(
            "div",
            { class: "pomo-actions live-actions" },
            el("button", { type: "button", class: "pomo-btn", "data-avisos": "clear", text: "Borrar todos" }),
          )
        : null;
    return tileFrame(tile, liveHead(tile, "Claude Code"), list, more, clear);
  }

  // Un aviso nuevo se anuncia: con el escritorio abierto, con sonido, aviso y
  // voz; si no, solo el aviso en pantalla. Lo que ya estaba al abrir, no.
  function checkAvisos() {
    if (!store || (store.persistent && store.sync !== "ok")) return;
    const avisos = store.avisos ?? [];
    if (!avisosSeen) {
      avisosSeen = new Set(avisos.map((aviso) => aviso.id));
      return;
    }
    const fresh = newAvisos(avisosSeen, avisos, Date.now());
    for (const aviso of avisos) avisosSeen.add(aviso.id);
    if (!fresh.length) return;
    const text =
      fresh.length === 1 ? avisoText(fresh[0]) : `Claude Code: ${fresh.length} avisos nuevos.`;
    if (open) announce(text);
    else toast.show(text);
  }

  async function removeAviso(id) {
    const removed = await save((current) => current.removeAviso(id));
    if (removed)
      toast.show("Aviso borrado", {
        action: "Deshacer",
        onAction: () => save((current) => current.restoreAviso(removed)),
      });
  }

  async function clearAvisos() {
    const all = [...(store?.avisos ?? [])];
    if (!all.length) return;
    const done = await save(async (current) => {
      for (const aviso of all) await current.removeAviso(aviso.id);
      return true;
    });
    if (done)
      toast.show(`${all.length} avisos borrados`, {
        action: "Deshacer",
        onAction: () =>
          save(async (current) => {
            for (const aviso of all) await current.restoreAviso(aviso);
            return true;
          }),
      });
  }

  function tileNode(tile) {
    let node;
    if (tile.kind === "clock") node = clockTile(tile);
    else if (tile.kind === "pomodoro") node = pomodoroTile(tile);
    else if (tile.kind === "focus") node = focusTile(tile);
    else if (tile.kind === "calendar") node = calendarTile(tile);
    else if (tile.kind === "claude") node = claudeTile(tile);
    else if (tile.kind === "avisos") node = avisosTile(tile);
    else if (tile.kind === "music") node = musicTile(tile);
    else node = actionTile(tile);
    if (editing) {
      const label = deskTileLabel(tile, projects());
      const control = (act, name, text) =>
        el("button", {
          type: "button",
          "data-edit": act,
          "aria-label": `${text}: ${label}`,
          html: icon(name),
        });
      node.append(
        el(
          "div",
          { class: "tile-edit" },
          control("edit", "edit", "Editar"),
          control("remove", "close", "Quitar"),
          control("back", "left", "Mover antes"),
          control("forward", "right", "Mover después"),
        ),
      );
    }
    return node;
  }

  // ---------- Páginas y pestañas ----------

  function pageSection(page) {
    const grid = el("div", { class: "desk-grid" });
    const section = el(
      "section",
      { class: "desk-page", "data-page": page.id, "aria-label": page.name },
      grid,
    );
    fillPage(section, page);
    return section;
  }

  function fillPage(section, page) {
    const grid = section.querySelector(".desk-grid");
    const tiles = tilesOf(page.id).map(tileNode);
    if (editing)
      tiles.push(
        el("button", {
          type: "button",
          class: "tile tile--s tile-add",
          "data-add": page.id,
          html: `${icon("plus")}<span>Agregar botón</span>`,
        }),
      );
    if (!tiles.length)
      tiles.push(
        el("p", {
          class: "desk-empty",
          text: "Página vacía. Toca Editar para agregar botones.",
        }),
      );
    // Lo escrito en un campo (la agenda) sobrevive al repintado.
    const typed = [...grid.querySelectorAll("input[id]")].map((node) => [node.id, node.value]);
    const focusedId = grid.contains(document.activeElement) ? document.activeElement.id : "";
    grid.replaceChildren(...tiles);
    for (const [id, value] of typed) {
      const node = grid.querySelector(`#${CSS.escape(id)}`);
      if (node) node.value = value;
    }
    if (focusedId) grid.querySelector(`#${CSS.escape(focusedId)}`)?.focus();
    markTimeFields(grid);
    section.setAttribute("aria-label", page.name);
  }

  function renderTabs() {
    const list = [...pages(), { id: DESK_GUIDE_ID, name: "Guía" }];
    tabs.replaceChildren(
      ...list.map((page) =>
        el("button", {
          type: "button",
          class: "desk-tab",
          "data-goto": page.id,
          "aria-pressed": String(page.id === currentPage),
          text: page.name,
        }),
      ),
    );
    const tools = $("#deskPageTools");
    tools.hidden = !editing;
    if (!editing) return;
    const page = pages().find((item) => item.id === currentPage);
    const name = $("#deskPageName");
    if (document.activeElement !== name) name.value = page?.name ?? "";
    for (const id of ["deskPageName", "deskPageBack", "deskPageForward", "deskPageRemove"])
      $(`#${id}`).disabled = !page;
  }

  function renderPages() {
    if (!open) return;
    const list = pages();
    const order = list.map((page) => page.id).join("|") + `|${editing}`;
    if (order !== pageOrder) {
      pageOrder = order;
      const sections = [...list.map(pageSection), deskGuide()];
      pagesBox.replaceChildren(...sections);
      watchPages();
      // La página recordada si sigue existiendo; si no, la primera. La guía
      // solo se queda si Emilio la eligió y hay páginas propias.
      const ids = list.map((page) => page.id);
      const keep =
        ids.includes(currentPage) || (currentPage === DESK_GUIDE_ID && ids.length);
      goTo(keep ? currentPage : (ids[0] ?? DESK_GUIDE_ID), false);
    } else
      for (const page of list) {
        const section = pagesBox.querySelector(`[data-page="${CSS.escape(page.id)}"]`);
        if (section) fillPage(section, page);
      }
    renderTabs();
  }

  // La pestaña activa sigue a la página que se ve al deslizar.
  function watchPages() {
    observer?.disconnect();
    if (!globalThis.IntersectionObserver) return;
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setCurrent(entry.target.dataset.page);
      },
      { root: pagesBox, threshold: 0.6 },
    );
    for (const section of pagesBox.children) observer.observe(section);
  }

  // Mientras no hay páginas propias (se están creando) no se recuerda nada.
  function remember(id) {
    if (!pages().length) return;
    currentPage = id;
    if (id !== DESK_GUIDE_ID) writePref(DESK_PREFS.page, id);
  }

  function setCurrent(id) {
    if (!id || id === currentPage) return;
    remember(id);
    renderTabs();
  }

  function goTo(id, smooth = true) {
    const ids = [...pagesBox.children].map((section) => section.dataset.page);
    const target = ids.includes(id) ? id : ids[0];
    if (!target) return;
    remember(target);
    const section = pagesBox.querySelector(`[data-page="${CSS.escape(target)}"]`);
    // .desk-pages es position: relative, así que offsetLeft es su posición
    // dentro del carrusel.
    pagesBox.scrollTo({
      left: section.offsetLeft,
      behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto",
    });
    renderTabs();
  }

  function step(direction) {
    const ids = [...pagesBox.children].map((section) => section.dataset.page);
    const index = ids.indexOf(currentPage);
    const next = ids[index + direction];
    if (next) goTo(next);
  }

  // ---------- Acciones de los mosaicos ----------

  async function changePomodoro(act) {
    unlockAudio();
    const now = Date.now();
    const state = store.pomodoro;
    let next;
    if (act === "start") next = pomodoroStart(state, now);
    else if (act === "pause") next = pomodoroPause(state, now);
    else if (act === "reset") next = pomodoroReset(state);
    else if (act === "switch") next = pomodoroSwitch(state);
    else if (act === "next") next = pomodoroStart(pomodoroSwitch(state), now);
    if (next) await save((current) => current.setPomodoro(next));
  }

  function runTile(tile) {
    if (tile.kind === "project") {
      const project = projects().find((item) => item.id === tile.value);
      if (!project) return toast.show("Ese proyecto ya no está en Mando. Edita el botón.");
      return copyOut(projectPrompt(project), `Prompt de ${project.name}`);
    }
    if (tile.kind === "skill") {
      const skill = SKILLS.flatMap((group) => group.items).find((item) => item.name === tile.value);
      if (!skill) return toast.show("Esa skill ya no está en la lista. Edita el botón.");
      return copyOut(skillPrompt(skill), `Prompt de ${skill.name}`);
    }
    if (tile.kind === "ask" && tile.value) {
      close();
      ask(tile.value);
    }
  }

  async function moveTile(tile, direction) {
    const siblings = tilesOf(tile.page);
    const index = siblings.findIndex((item) => item.id === tile.id);
    const other = siblings[index + direction];
    if (!other) return;
    // Se intercambia el orden; si dos tenían el mismo, se separan.
    const a = other.order === tile.order ? tile.order + direction : other.order;
    await save((current) => current.saveDeskItem("tiles", { ...tile, order: a }));
    await save((current) => current.saveDeskItem("tiles", { ...other, order: tile.order }));
  }

  async function removeTile(tile) {
    const removed = await save((current) => current.removeDeskItems("tiles", [tile.id]));
    if (removed?.length)
      toast.show("Botón quitado", {
        action: "Deshacer",
        onAction: () => save((current) => current.restoreDesk({ tiles: removed })),
      });
  }

  function onPagesClick(event) {
    unlockAudio();
    const target = event.target;
    const add = target.closest("[data-add]");
    if (add) return openSheet({ page: add.dataset.add });
    const tileId = target.closest("[data-tile]")?.dataset.tile;
    const tile = (store?.deskTiles ?? []).find((item) => item.id === tileId);
    if (!tile) return;
    const edit = target.closest("[data-edit]")?.dataset.edit;
    if (edit === "edit") return openSheet(tile);
    if (edit === "remove") return removeTile(tile);
    if (edit === "back") return moveTile(tile, -1);
    if (edit === "forward") return moveTile(tile, 1);
    if (editing) return;
    const calAct = target.closest("[data-cal]")?.dataset.cal;
    if (calAct) return moveMonth(calAct === "next" ? 1 : -1);
    const day = target.closest("[data-day]")?.dataset.day;
    if (day) return pickDay(day);
    const eventId = target.closest("[data-del-event]")?.dataset.delEvent;
    if (eventId) return removeEvent(eventId);
    const avisoId = target.closest("[data-del-aviso]")?.dataset.delAviso;
    if (avisoId) return removeAviso(avisoId);
    if (target.closest('[data-avisos="clear"]')) return clearAvisos();
    const cc = target.closest("[data-cc]")?.dataset.cc;
    if (cc === "manage") return managePermissions();
    if (cc) return startClaude(true);
    const music = target.closest("[data-music]")?.dataset.music;
    if (music) return musicAction(music);
    const playUri = target.closest("[data-music-play]")?.dataset.musicPlay;
    if (playUri) return playFound(playUri);
    const pomo = target.closest("[data-pomo]")?.dataset.pomo;
    if (pomo) return changePomodoro(pomo);
    const focusId = target.closest("[data-copy-focus]")?.dataset.copyFocus;
    if (focusId) {
      const project = projects().find((item) => item.id === focusId);
      if (project) copyOut(projectPrompt(project), `Prompt de ${project.name}`);
      return;
    }
    if (target.closest("button.tile-hit")) runTile(tile);
  }

  // ---------- Páginas en modo Editar ----------

  async function addPage() {
    const order = (pages().at(-1)?.order ?? 0) + 10;
    const page = await save((current) =>
      current.saveDeskItem("pages", { name: `Página ${pages().length + 1}`, order }),
    );
    if (page) {
      currentPage = page.id;
      pageOrder = "";
      renderPages();
      $("#deskPageName").focus();
      $("#deskPageName").select();
    }
  }

  async function renamePage() {
    const page = pages().find((item) => item.id === currentPage);
    const name = $("#deskPageName").value.trim();
    if (!page || !name || name === page.name) return;
    await save((current) => current.saveDeskItem("pages", { ...page, name }));
  }

  async function movePage(direction) {
    const list = pages();
    const index = list.findIndex((item) => item.id === currentPage);
    const other = list[index + direction];
    if (!other) return;
    const page = list[index];
    const a = other.order === page.order ? page.order + direction : other.order;
    await save((current) => current.saveDeskItem("pages", { ...page, order: a }));
    await save((current) => current.saveDeskItem("pages", { ...other, order: page.order }));
  }

  async function removePage() {
    const page = pages().find((item) => item.id === currentPage);
    if (!page) return;
    const tiles = tilesOf(page.id);
    const removedTiles = tiles.length
      ? await save((current) => current.removeDeskItems("tiles", tiles.map((tile) => tile.id)))
      : [];
    const removedPages = await save((current) => current.removeDeskItems("pages", [page.id]));
    if (!removedPages?.length) return;
    toast.show(`Página «${page.name}» borrada`, {
      action: "Deshacer",
      onAction: () =>
        save((current) =>
          current.restoreDesk({ pages: removedPages, tiles: removedTiles ?? [] }),
        ),
    });
  }

  // ---------- Editor de un botón (hoja abajo) ----------

  function choice(name, value, current, face, label) {
    const input = el("input", {
      type: "radio",
      name,
      value,
      id: `desk-${name}-${value}`,
      checked: value === current,
    });
    return el(
      "label",
      { class: `pick pick--${name}`, for: input.id, title: label },
      input,
      face,
      el("span", { class: "sr-only", text: label }),
    );
  }

  function valueField(kind, tile) {
    const wrap = el("div", { class: "sheet-value" });
    if (kind === "project") {
      const select = el("select", { id: "deskValue", name: "value" });
      for (const project of projects())
        select.append(
          el("option", { value: project.id, text: project.name, selected: project.id === tile.value }),
        );
      if (!projects().length)
        select.append(el("option", { value: "", text: "No hay proyectos en Mando" }));
      wrap.append(el("label", { for: "deskValue", text: "Proyecto" }), select);
    } else if (kind === "skill") {
      const select = el("select", { id: "deskValue", name: "value" });
      for (const skill of SKILLS.flatMap((group) => group.items))
        select.append(
          el("option", { value: skill.name, text: skill.name, selected: skill.name === tile.value }),
        );
      wrap.append(el("label", { for: "deskValue", text: "Skill" }), select);
    } else if (kind === "link") {
      const input = el("input", {
        id: "deskValue",
        name: "value",
        type: "url",
        inputmode: "url",
        placeholder: "https://…",
        maxlength: "300",
      });
      input.value = tile.value ?? "";
      wrap.append(el("label", { for: "deskValue", text: "Enlace (https://…)" }), input);
    } else if (kind === "ask") {
      const area = el("textarea", { id: "deskValue", name: "value", rows: "3", maxlength: "500" });
      area.value = tile.value ?? "";
      wrap.append(el("label", { for: "deskValue", text: "Qué le preguntas a ERA" }), area);
    } else if (kind === "pomodoro") {
      const state = store.pomodoro;
      const minutes = (id, label, value, max) => {
        const input = el("input", { id, type: "number", inputmode: "numeric", min: "1", max: String(max) });
        input.value = String(value);
        return el("label", { for: id, class: "sheet-minutes" }, label, input);
      };
      wrap.append(
        minutes("deskFocusMin", "Minutos de enfoque", state.focusMin, 180),
        minutes("deskBreakMin", "Minutos de descanso", state.breakMin, 60),
      );
    }
    return wrap;
  }

  function openSheet(tile) {
    const isNew = !tile.id;
    let kind = tile.kind ?? "project";
    sheet = { tile };
    const form = $("#deskSheet");
    const kindRow = el("div", { class: "sheet-row" });
    const valueBox = el("div");
    if (isNew) {
      const select = el("select", { id: "deskKind", name: "kind" });
      for (const [key, info] of Object.entries(DESK_KINDS))
        if (!info.hidden || key === kind)
          select.append(el("option", { value: key, text: info.label, selected: key === kind }));
      select.addEventListener("change", () => {
        kind = select.value;
        const look = kind === "project" ? DESK_GROUP_LOOK[projects()[0]?.group] : null;
        if (look) {
          form.querySelector(`[name="color"][value="${look.color}"]`).checked = true;
          form.querySelector(`[name="icon"][value="${look.icon}"]`).checked = true;
        }
        valueBox.replaceChildren(valueField(kind, {}));
      });
      kindRow.append(el("label", { for: "deskKind", text: "Tipo de botón" }), select);
    } else kindRow.append(el("p", { class: "sheet-kind", text: DESK_KINDS[kind].label }));
    valueBox.append(valueField(kind, tile));
    const label = el("input", {
      id: "deskLabel",
      name: "label",
      type: "text",
      maxlength: "40",
      placeholder: "Si lo dejas vacío, se pone solo",
    });
    label.value = tile.label ?? "";
    const colors = el(
      "fieldset",
      { class: "picks" },
      el("legend", { text: "Color" }),
      ...Object.entries(DESK_COLORS).map(([key, info]) =>
        choice("color", key, tile.color ?? "era", el("span", { class: "swatch", style: `--c: ${info.hex}` }), info.label),
      ),
    );
    const icons = el(
      "fieldset",
      { class: "picks" },
      el("legend", { text: "Icono" }),
      ...Object.entries(DESK_ICONS).map(([key, text]) =>
        choice("icon", key, tile.icon ?? "game", el("span", { class: "pick-icon", html: icon(key) }), text),
      ),
    );
    const sizes = el(
      "fieldset",
      { class: "picks picks--sizes" },
      el("legend", { text: "Tamaño" }),
      ...Object.entries(DESK_SIZES).map(([key, text]) =>
        choice("size", key, tile.size ?? "s", el("span", { class: "pick-text", text }), text),
      ),
    );
    form.replaceChildren(
      el("h3", { id: "deskSheetTitle", text: isNew ? "Nuevo botón" : "Editar botón" }),
      kindRow,
      valueBox,
      el("div", { class: "sheet-row" }, el("label", { for: "deskLabel", text: "Texto del botón" }), label),
      colors,
      icons,
      sizes,
      el(
        "div",
        { class: "sheet-actions" },
        el("button", { type: "submit", class: "btn-era", text: "Guardar" }),
        el("button", { type: "button", "data-sheet": "cancel", class: "sheet-cancel", text: "Cancelar" }),
      ),
    );
    form.hidden = false;
    form.scrollTop = 0;
    (form.querySelector("#deskKind") ?? form.querySelector("#deskValue") ?? label).focus();
  }

  function closeSheet() {
    sheet = null;
    $("#deskSheet").hidden = true;
  }

  async function submitSheet(event) {
    event.preventDefault();
    if (!sheet) return;
    const form = $("#deskSheet");
    const data = new FormData(form);
    const base = sheet.tile;
    const kind = base.kind ?? data.get("kind");
    const siblings = tilesOf(base.page);
    const tile = {
      ...base,
      kind,
      label: String(data.get("label") ?? ""),
      color: String(data.get("color") ?? "era"),
      icon: String(data.get("icon") ?? "game"),
      size: String(data.get("size") ?? "s"),
      value: String(data.get("value") ?? ""),
      order: base.order ?? (siblings.at(-1)?.order ?? 0) + 10,
    };
    if (kind === "link" && tile.value && !/^https:\/\//i.test(tile.value.trim()))
      return toast.show("El enlace tiene que empezar con https://");
    if (kind === "project" && !tile.value)
      return toast.show("Primero carga proyectos en Mando.");
    if (kind === "pomodoro") {
      const focusMin = Number($("#deskFocusMin")?.value);
      const breakMin = Number($("#deskBreakMin")?.value);
      const state = store.pomodoro;
      if (focusMin !== state.focusMin || breakMin !== state.breakMin)
        await save((current) =>
          current.setPomodoro(pomodoroReset({ ...state, focusMin, breakMin })),
        );
    }
    const saved = await save((current) => current.saveDeskItem("tiles", tile));
    if (saved) {
      closeSheet();
      toast.show(base.id ? "Botón guardado" : "Botón agregado");
    }
  }

  // ---------- Abrir y cerrar ----------

  // `pageId`: abrir directo en esa página (p. ej. el Panel desde el inicio).
  function openDesk(trigger, pageId) {
    open = true;
    opener = trigger ?? document.activeElement;
    // Aunque las páginas aún no existan (se siembran al abrir): renderPages
    // salta a ella en cuanto aparece.
    if (pageId) currentPage = pageId;
    desk.hidden = false;
    onOpenChange(true);
    unlockAudio();
    pageOrder = "";
    render(store);
    startTicking();
    keepAwake();
    startLive();
    $("#deskClose").focus();
  }

  function close() {
    if (!open) return;
    open = false;
    editing = false;
    closeSheet();
    $("#deskCopy").hidden = true;
    clearInterval(ticker);
    letSleep();
    stopLive();
    observer?.disconnect();
    desk.hidden = true;
    onOpenChange(false);
    opener?.focus?.();
  }

  function toggleEdit() {
    editing = !editing;
    closeSheet();
    $("#deskEdit").setAttribute("aria-pressed", String(editing));
    $("#deskEdit").textContent = editing ? "Listo" : "Editar";
    desk.classList.toggle("is-editing", editing);
    renderPages();
  }

  // Siembra las páginas por defecto la primera vez, cuando ya se sabe que la
  // base está vacía (no mientras carga).
  // Y a un escritorio de una versión anterior le agrega lo nuevo (una vez).
  function maybeSeed() {
    if (!store || seeding) return;
    if (store.persistent && store.sync !== "ok") return;
    const version = store.deskVersion ?? 0;
    if (pages().length && version >= DESK_VERSION) return;
    const plan = pages().length
      ? deskUpgrade(version)
      : defaultDesk(store.projects ?? []);
    seeding = true;
    save(async (current) => {
      await current.restoreDesk(plan);
      const gone = (plan.remove ?? []).filter((id) =>
        (current.deskTiles ?? []).some((tile) => tile.id === id),
      );
      if (gone.length) await current.removeDeskItems("tiles", gone);
      await current.setDeskVersion(DESK_VERSION);
      return true;
    }).finally(() => {
      seeding = false;
    });
  }

  function render(next) {
    store = next;
    checkAvisos();
    if (!open) return;
    if (!store) {
      pagesBox.replaceChildren(el("p", { class: "desk-empty", text: "Conectando con tu memoria…" }));
      pageOrder = "";
      return;
    }
    maybeSeed();
    renderPages();
    tick();
    startLive();
  }

  // ---------- Eventos ----------

  pagesBox.addEventListener("click", onPagesClick);
  pagesBox.addEventListener("input", (event) => {
    if (event.target.matches?.('.cal-add input[type="time"]')) markTimeFields(pagesBox);
  });
  // «toggle» no burbujea: se escucha en la fase de captura.
  pagesBox.addEventListener(
    "toggle",
    (event) => {
      if (event.target.matches?.(".music-help")) musicHelpOpen = event.target.open;
    },
    true,
  );
  pagesBox.addEventListener("submit", (event) => {
    const form = event.target.closest("[data-cal-form], [data-music-search], [data-music-setup]");
    if (!form) return;
    event.preventDefault();
    if (form.matches("[data-music-search]")) searchMusic(form);
    else if (form.matches("[data-music-setup]")) setupSpotify(form);
    else addEvent(form);
  });
  tabs.addEventListener("click", (event) => {
    const id = event.target.closest("[data-goto]")?.dataset.goto;
    if (id) goTo(id);
  });
  $("#deskClose").addEventListener("click", close);
  $("#deskEdit").addEventListener("click", toggleEdit);
  $("#deskAwake").addEventListener("click", () => {
    writePref(DESK_PREFS.awake, awakeWanted() ? "0" : "1");
    if (awakeWanted()) keepAwake();
    else {
      letSleep();
      note("");
    }
  });
  if (document.fullscreenEnabled) {
    $("#deskFull").hidden = false;
    $("#deskFull").addEventListener("click", () => {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      else
        desk.requestFullscreen?.().catch(() =>
          toast.show("Aquí no se puede abrir a pantalla completa."),
        );
    });
  }
  $("#deskPageAdd").addEventListener("click", addPage);
  $("#deskPageBack").addEventListener("click", () => movePage(-1));
  $("#deskPageForward").addEventListener("click", () => movePage(1));
  $("#deskPageRemove").addEventListener("click", removePage);
  $("#deskPageName").addEventListener("change", renamePage);
  $("#deskSheet").addEventListener("submit", submitSheet);
  $("#deskSheet").addEventListener("click", (event) => {
    if (event.target.closest("[data-sheet='cancel']")) closeSheet();
  });
  $("#deskCopyClose").addEventListener("click", () => {
    $("#deskCopy").hidden = true;
  });
  document.addEventListener("visibilitychange", () => {
    if (!open) return;
    if (document.visibilityState === "visible") {
      keepAwake();
      startTicking();
      // De regreso (p. ej. de un atajo o de Spotify): qué suena ahora.
      if (spotifyWeb) refreshWeb();
      else if (live.music.status === "ok" && hasMusicTile()) nowPlaying({ quiet: true });
    } else clearInterval(ticker);
  });
  document.addEventListener(
    "keydown",
    (event) => {
      if (!open) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (sheet) closeSheet();
        else if (editing) toggleEdit();
        else close();
        return;
      }
      const typing = event.target.closest?.("input, textarea, select");
      if (typing || sheet) return;
      if (event.key === "ArrowRight") step(1);
      else if (event.key === "ArrowLeft") step(-1);
    },
    true,
  );
  renderAwake();

  return { open: openDesk, close, render, get isOpen() { return open; } };
}
