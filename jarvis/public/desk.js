// Modo escritorio de Jarvis: páginas de botones y widgets para dejar un iPad
// o un iPhone viejo de pie en el escritorio (inspirado en los "stream deck").
// Aquí solo hay datos fijos y funciones puras: tipos de botón, colores,
// iconos, el temporizador de enfoque y las páginas por defecto. El almacén
// está en store.js y la interfaz en deskview.js.
import { PROJECT_GROUPS, SHORTCUTS, SKILLS } from "./mando.js";

// Qué puede ser cada mosaico. `widget`: se dibuja solo (reloj, temporizador).
export const DESK_KINDS = {
  clock: { label: "Reloj", widget: true },
  pomodoro: { label: "Temporizador de enfoque", widget: true },
  focus: { label: "Foco de hoy", widget: true },
  calendar: { label: "Calendario y agenda", widget: true },
  avisos: { label: "Avisos de Claude Code", widget: true },
  // Con el conector Claude Code Remote. Oculto en el editor: claude.ai no deja
  // a la página usarlo (2026-12-03); se conserva por si lo habilitan.
  claude: { label: "Claude Code en vivo (conector)", widget: true, hidden: true },
  music: { label: "Música (Spotify)", widget: true },
  project: { label: "Proyecto: copiar su prompt" },
  skill: { label: "Skill: copiar su prompt" },
  link: { label: "Enlace" },
  ask: { label: "Preguntar a ERA" },
};

// Paleta cerrada y viva (tema claro): cada color lleva el icono en blanco
// encima, así que todos son lo bastante intensos para eso. Las claves no
// cambian: son las que guarda la base.
export const DESK_COLORS = {
  era: { label: "Naranja ERA", hex: "#f04e23" },
  amanecer: { label: "Amanecer", hex: "#ff7a2f" },
  azul: { label: "Azul", hex: "#2f6bff" },
  violeta: { label: "Violeta", hex: "#7c4dff" },
  verde: { label: "Verde", hex: "#12a867" },
  ambar: { label: "Ámbar", hex: "#f08c00" },
  gris: { label: "Gris", hex: "#5b6488" },
};

// Nombres de iconos de ui.js que se pueden elegir.
export const DESK_ICONS = {
  game: "Juego",
  web: "Web",
  video: "Video",
  idea: "Idea",
  code: "Código",
  chat: "Chat",
  link: "Enlace",
  book: "Estudio",
  star: "Estrella",
  timer: "Tiempo",
  sun: "Sol",
  mando: "Brújula",
  calendar: "Calendario",
  bell: "Campana",
  music: "Música",
};

// s: una columna. m: dos columnas. l: dos columnas por dos filas.
export const DESK_SIZES = { s: "Chico", m: "Ancho", l: "Grande" };

export const DESK_LIMITS = {
  pages: 12,
  tiles: 120,
  pageName: 24,
  label: 40,
  value: 500,
};

// ---------- Temporizador de enfoque (pomodoro) ----------
// Estado: { phase: "focus" | "break", running, endsAt (ms, si corre),
// left (ms que quedaban al pausar), focusMin, breakMin }. Se guarda en la
// base para que el iPad y el iPhone vean el mismo; solo se escribe cuando
// Emilio toca un botón, nunca en cada segundo.

export const POMODORO_DEFAULT = {
  phase: "focus",
  running: false,
  endsAt: 0,
  left: 25 * 60_000,
  focusMin: 25,
  breakMin: 5,
};

const phaseMs = (state, phase = state.phase) =>
  (phase === "break" ? state.breakMin : state.focusMin) * 60_000;

// Milisegundos que faltan (0 si ya terminó).
export function pomodoroLeft(state, now) {
  if (!state.running) return Math.max(0, state.left);
  return Math.max(0, state.endsAt - now);
}

export function pomodoroFinished(state, now) {
  return state.running && state.endsAt <= now;
}

export function pomodoroStart(state, now) {
  const left = state.left > 0 ? state.left : phaseMs(state);
  return { ...state, running: true, endsAt: now + left, left };
}

export function pomodoroPause(state, now) {
  return {
    ...state,
    running: false,
    endsAt: 0,
    left: pomodoroLeft(state, now),
  };
}

export function pomodoroReset(state) {
  return { ...state, running: false, endsAt: 0, left: phaseMs(state) };
}

// Pasa de enfoque a descanso o al revés, detenido y lleno.
export function pomodoroSwitch(state) {
  const phase = state.phase === "focus" ? "break" : "focus";
  return { ...state, phase, running: false, endsAt: 0, left: phaseMs(state, phase) };
}

// ---------- Páginas por defecto ----------

// Versión de las páginas por defecto. Al subirla, deskUpgrade() dice qué
// agregar a un escritorio que ya existía (se aplica una sola vez).
export const DESK_VERSION = 3;

// v2: la página Panel, con calendario, Claude Code y música.
// v3: el mosaico de Claude Code pasa a ser el de avisos (plan C).
const PANEL_PAGE = { id: "p-panel", name: "Panel", order: 15 };
const PANEL_TILES = [
  { id: "t-calendario", kind: "calendar", size: "l", color: "azul", icon: "calendar", order: 10 },
  { id: "t-avisos", kind: "avisos", size: "l", color: "era", icon: "bell", order: 20 },
  { id: "t-musica", kind: "music", size: "m", color: "verde", icon: "music", order: 30 },
].map((tile) => ({ page: PANEL_PAGE.id, label: "", value: "", ...tile }));

// Lo que le falta a un escritorio guardado con la versión `version`:
// páginas y botones que agregar, e ids de botones que quitar.
export function deskUpgrade(version) {
  const plan = { pages: [], tiles: [], remove: [] };
  if (version < 2) {
    plan.pages.push({ ...PANEL_PAGE });
    plan.tiles.push(...PANEL_TILES.map((tile) => ({ ...tile })));
  } else if (version < 3) {
    plan.tiles.push({ ...PANEL_TILES.find((tile) => tile.kind === "avisos") });
    plan.remove.push("t-claude");
  }
  return plan;
}
// Ids fijos: si dos dispositivos siembran a la vez, escriben lo mismo.

const GROUP_LOOK = {
  juego: { color: "era", icon: "game" },
  negocio: { color: "azul", icon: "web" },
  herramienta: { color: "violeta", icon: "code" },
  aprendizaje: { color: "verde", icon: "book" },
};

const DEFAULT_SKILLS = [
  ["eragames-dev", "game", "era"],
  ["debug-sistematico", "code", "ambar"],
  ["web-pro-empresas", "web", "azul"],
  ["logo-pro", "star", "amanecer"],
  ["videos-verticales-ia", "video", "violeta"],
  ["radar-oportunidades-ia", "idea", "verde"],
  ["relevo", "chat", "gris"],
  ["qué quedó pendiente", "chat", "gris"],
];

export function defaultDesk(projects = []) {
  const pages = [
    { id: "p-enfoque", name: "Enfoque", order: 10 },
    { ...PANEL_PAGE },
    { id: "p-proyectos", name: "Proyectos", order: 20 },
    { id: "p-skills", name: "Skills", order: 30 },
    { id: "p-accesos", name: "Accesos", order: 40 },
  ];
  const tile = (id, page, order, fields) => ({
    id,
    page,
    order,
    kind: "link",
    label: "",
    color: "gris",
    icon: "link",
    size: "s",
    value: "",
    ...fields,
  });
  const tiles = [
    tile("t-reloj", "p-enfoque", 10, { kind: "clock", size: "m", icon: "timer" }),
    tile("t-pomodoro", "p-enfoque", 20, {
      kind: "pomodoro",
      size: "l",
      color: "era",
      icon: "timer",
    }),
    tile("t-foco", "p-enfoque", 30, {
      kind: "focus",
      size: "m",
      color: "amanecer",
      icon: "star",
    }),
    tile("t-que-sigue", "p-enfoque", 40, {
      kind: "ask",
      label: "¿Qué sigue hoy?",
      value: "Repasa mis proyectos: ¿qué sigue en cada uno y por cuál empiezo hoy?",
      color: "azul",
      icon: "chat",
    }),
    tile("t-planea", "p-enfoque", 50, {
      kind: "ask",
      label: "Planea mi día",
      value: "Ayúdame a planear mi día con lo que tengo pendiente.",
      color: "verde",
      icon: "chat",
    }),
  ];
  tiles.push(...PANEL_TILES.map((panelTile) => ({ ...panelTile })));
  projects.forEach((project, i) => {
    const look = GROUP_LOOK[project.group] ?? { color: "gris", icon: "mando" };
    tiles.push(
      tile(`t-proy-${project.id}`.slice(0, 120), "p-proyectos", (i + 1) * 10, {
        kind: "project",
        label: project.name,
        value: project.id,
        ...look,
      }),
    );
  });
  const skillNames = new Set(
    SKILLS.flatMap((group) => group.items).map((skill) => skill.name),
  );
  DEFAULT_SKILLS.filter(([name]) => skillNames.has(name)).forEach(
    ([name, icon, color], i) =>
      tiles.push(
        tile(`t-skill-${i + 1}`, "p-skills", (i + 1) * 10, {
          kind: "skill",
          label: name,
          value: name,
          icon,
          color,
        }),
      ),
  );
  SHORTCUTS.forEach((shortcut, i) =>
    tiles.push(
      tile(`t-acceso-${i + 1}`, "p-accesos", (i + 1) * 10, {
        kind: "link",
        label: shortcut.title,
        value: shortcut.href,
        icon: "link",
        color: i === 0 ? "era" : "gris",
      }),
    ),
  );
  return { pages, tiles };
}

// Texto de un mosaico cuando no tiene etiqueta propia.
export function deskTileLabel(tile, projects = []) {
  if (tile.label) return tile.label;
  if (tile.kind === "project")
    return projects.find((project) => project.id === tile.value)?.name ?? "Proyecto";
  return DESK_KINDS[tile.kind]?.label ?? "Botón";
}

// Grupos de proyecto con su aspecto, para el editor.
export const DESK_GROUP_LOOK = Object.fromEntries(
  Object.keys(PROJECT_GROUPS).map((group) => [group, GROUP_LOOK[group]]),
);
