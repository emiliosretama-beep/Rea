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
  defaultDesk,
  deskTileLabel,
  pomodoroFinished,
  pomodoroLeft,
  pomodoroPause,
  pomodoroReset,
  pomodoroStart,
  pomodoroSwitch,
} from "./desk.js";
import { PROJECT_STATUS, SKILLS, projectPrompt, skillPrompt } from "./mando.js";
import { $, copyText, el, icon } from "./ui.js";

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

function deskGuide() {
  const steps = [
    "Conéctalo al cargador: va a estar encendido todo el día.",
    "Ajustes → Pantalla y brillo → Bloqueo automático → Nunca. En iPhone, con el modo de bajo consumo activado el bloqueo se queda en 30 segundos: apágalo.",
    "Abre Jarvis y toca Escritorio. El botón del sol mantiene la pantalla encendida mientras esté abierto, si tu navegador lo permite.",
    "Para dejarlo fijo en Jarvis: Ajustes → Accesibilidad → Acceso guiado → actívalo y pon un código. Con Jarvis abierto, presiona 3 veces el botón lateral (o el de inicio) y toca Iniciar. Para salir: otra vez 3 veces y tu código.",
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
        text: "Jarvis vive dentro de claude.ai, así que no puede abrirse a pantalla completa sin barras al agregarlo a la pantalla de inicio, ni mandar notificaciones del sistema, ni controlar una computadora.",
      }),
    ),
  );
}

// `save(change)`: cambio sobre el almacén; null si falló (ya avisó).
// `ask(text)`: manda un mensaje a Jarvis. `speech()`: la voz, o null.
export function createDeskView({ save, toast, ask, speech, onOpenChange }) {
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

  function announceEnd(state) {
    const text =
      state.phase === "focus"
        ? "Terminó tu bloque de enfoque. Toma un descanso."
        : "Terminó el descanso. ¿Otro bloque?";
    chime();
    toast.show(text);
    const voice = speech();
    if (voice && !voice.settings?.muted) voice.say(text);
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

  function tileNode(tile) {
    let node;
    if (tile.kind === "clock") node = clockTile(tile);
    else if (tile.kind === "pomodoro") node = pomodoroTile(tile);
    else if (tile.kind === "focus") node = focusTile(tile);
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
    grid.replaceChildren(...tiles);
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
      wrap.append(el("label", { for: "deskValue", text: "Qué le preguntas a Jarvis" }), area);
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

  function openDesk(trigger) {
    open = true;
    opener = trigger ?? document.activeElement;
    desk.hidden = false;
    onOpenChange(true);
    unlockAudio();
    pageOrder = "";
    render(store);
    startTicking();
    keepAwake();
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
  function maybeSeed() {
    if (!store || seeding || pages().length) return;
    if (store.persistent && store.sync !== "ok") return;
    seeding = true;
    save((current) => current.restoreDesk(defaultDesk(current.projects ?? []))).finally(() => {
      seeding = false;
    });
  }

  function render(next) {
    store = next;
    if (!open) return;
    if (!store) {
      pagesBox.replaceChildren(el("p", { class: "desk-empty", text: "Conectando con tu memoria…" }));
      pageOrder = "";
      return;
    }
    maybeSeed();
    renderPages();
    tick();
  }

  // ---------- Eventos ----------

  pagesBox.addEventListener("click", onPagesClick);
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
