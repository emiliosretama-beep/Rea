// Tareas y memoria de Jarvis.
// - Con la capability `db`: cada tarea y cada recuerdo es un documento bajo
//   data/users/<id>/jarvis/, el subárbol privado de quien abre la página. Se
//   sincroniza en vivo entre dispositivos con onSnapshot.
// - Sin `db`: todo vive en la memoria de la pestaña y se pierde al cerrar.
// Las dos variantes exponen la misma interfaz.
//
// Además guarda el centro de mando (mando.js): proyectos e ideas. Los
// proyectos se cargan desde fuera (Claude Code los siembra a partir de la
// carpeta memoria/ del repo); desde Jarvis solo se cambia su estado, su
// siguiente paso, su link y cuál es el foco del día.
import {
  MANDO_LIMITS,
  PROJECT_GROUPS,
  PROJECT_STATUS,
  safeLink,
  sortIdeas,
  sortProjects,
  statusKey,
} from "./mando.js";
import {
  DESK_COLORS,
  DESK_ICONS,
  DESK_KINDS,
  DESK_LIMITS,
  DESK_SIZES,
  POMODORO_DEFAULT,
} from "./desk.js";
import { AGENDA_LIMITS, cleanTime, parseDateKey, sortEvents } from "./agenda.js";
import { avisoUsable, readAviso, sortAvisos } from "./avisos.js";

export const STORE_LIMITS = {
  taskChars: 280,
  memoryChars: 500,
  tasks: 200,
  memories: 100,
};

// Error con un mensaje que se le puede mostrar a Emilio tal cual.
export class StoreError extends Error {}

export function cleanText(value, max) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

// Pendientes primero (las más antiguas arriba); hechas al final (la última
// completada arriba).
export function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return a.done
      ? (b.doneAt ?? 0) - (a.doneAt ?? 0)
      : a.createdAt - b.createdAt;
  });
}

function sortMemories(memories) {
  return [...memories].sort((a, b) => a.createdAt - b.createdAt);
}

function newTask(id, text) {
  return { id, text, done: false, createdAt: Date.now(), doneAt: null };
}

function newMemory(id, text) {
  return { id, text, createdAt: Date.now() };
}

function checkRoom(list, limit, what) {
  if (list.length >= limit)
    throw new StoreError(
      `Ya hay ${limit} ${what}. Borra algunos para agregar más.`,
    );
}

function requireText(value, max, what) {
  const text = cleanText(value, max);
  if (!text) throw new StoreError(`Falta el texto ${what}.`);
  return text;
}

// Un proyecto tal como lo usa Jarvis, venga de la base, del Worker o de una
// prueba: cada campo con su tipo y su largo máximo.
export function readProject(id, data = {}) {
  const status = statusKey(data.status);
  return {
    id: String(id ?? ""),
    name: cleanText(data.name, MANDO_LIMITS.nameChars),
    group: Object.hasOwn(PROJECT_GROUPS, data.group) ? data.group : "",
    status: status || "por-confirmar",
    summary: cleanText(data.summary, MANDO_LIMITS.summaryChars),
    next: cleanText(data.next, MANDO_LIMITS.nextChars),
    link: safeLink(data.link),
    note: cleanText(data.note, MANDO_LIMITS.noteChars),
    order: Number(data.order) || 0,
    focus: data.focus === true,
    updatedAt: Number(data.updatedAt) || 0,
  };
}

export function readIdea(id, data = {}) {
  return {
    id: String(id ?? ""),
    text: cleanText(data.text, MANDO_LIMITS.ideaChars),
    createdAt: Number(data.createdAt) || 0,
  };
}

// Lo que se puede cambiar de un proyecto desde Jarvis. Lanza StoreError si
// algo no vale, para no guardar a medias.
export function cleanProjectPatch(patch = {}) {
  const clean = {};
  if (patch.status !== undefined) {
    const status = statusKey(patch.status);
    if (!status)
      throw new StoreError(
        `Ese estado no existe. Usa: ${Object.values(PROJECT_STATUS).join(", ")}.`,
      );
    clean.status = status;
  }
  if (patch.next !== undefined)
    clean.next = cleanText(patch.next, MANDO_LIMITS.nextChars);
  if (patch.link !== undefined) {
    const raw = String(patch.link ?? "").trim();
    const link = safeLink(raw);
    if (raw && !link)
      throw new StoreError("El link tiene que empezar con https://");
    clean.link = link;
  }
  if (Object.keys(clean).length === 0)
    throw new StoreError("No hay nada que cambiar en el proyecto.");
  clean.updatedAt = Date.now();
  return clean;
}

// ---------- Modo escritorio (desk.js) ----------

export function readDeskPage(id, data = {}) {
  return {
    id: String(id ?? ""),
    name: cleanText(data.name, DESK_LIMITS.pageName),
    order: Number(data.order) || 0,
  };
}

const pickKey = (table, value, fallback) =>
  Object.hasOwn(table, value) ? value : fallback;

export function readDeskTile(id, data = {}) {
  const kind = pickKey(DESK_KINDS, data.kind, "");
  const value = cleanText(data.value, DESK_LIMITS.value);
  return {
    id: String(id ?? ""),
    page: cleanText(data.page, 120),
    order: Number(data.order) || 0,
    kind,
    label: cleanText(data.label, DESK_LIMITS.label),
    color: pickKey(DESK_COLORS, data.color, "gris"),
    icon: pickKey(DESK_ICONS, data.icon, "link"),
    size: pickKey(DESK_SIZES, data.size, "s"),
    value: kind === "link" ? safeLink(value) : value,
  };
}

// Minutos entre 1 y el máximo; lo demás vuelve al valor por defecto.
function minutesOr(value, fallback, max) {
  const minutes = Math.round(Number(value));
  return minutes >= 1 && minutes <= max ? minutes : fallback;
}

export function readPomodoro(data = {}) {
  const focusMin = minutesOr(data.focusMin, POMODORO_DEFAULT.focusMin, 180);
  const breakMin = minutesOr(data.breakMin, POMODORO_DEFAULT.breakMin, 60);
  const phase = data.phase === "break" ? "break" : "focus";
  const full = (phase === "break" ? breakMin : focusMin) * 60_000;
  const running = data.running === true && Number(data.endsAt) > 0;
  const left = Math.min(Math.max(Number(data.left) || 0, 0), full);
  return {
    phase,
    running,
    endsAt: running ? Number(data.endsAt) : 0,
    left: left || full,
    focusMin,
    breakMin,
  };
}

const DESK_READ = { pages: readDeskPage, tiles: readDeskTile };

// Un botón sirve si tiene tipo y página, y un enlace, si su link es válido.
export function deskTileUsable(tile) {
  return Boolean(tile.id && tile.kind && tile.page) && (tile.kind !== "link" || Boolean(tile.value));
}
const sortByOrder = (list) =>
  [...list].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

// Un botón sin tipo o sin página, o una página sin nombre, no se guarda.
function checkDeskItem(kind, item) {
  if (kind === "pages" && !item.name)
    throw new StoreError("La página necesita un nombre.");
  if (kind === "tiles" && (!item.kind || !item.page))
    throw new StoreError("Ese botón no tiene tipo o página.");
  if (kind === "tiles" && item.kind === "link" && !item.value)
    throw new StoreError("El enlace tiene que empezar con https://");
}

// Un evento de la agenda: fecha real, hora opcional y texto.
export function readEvent(id, data = {}) {
  const date = parseDateKey(data.date) ? String(data.date) : "";
  return {
    id: String(id ?? ""),
    date,
    time: cleanTime(data.time),
    text: cleanText(data.text, AGENDA_LIMITS.text),
    createdAt: Number(data.createdAt) || 0,
  };
}

function checkEvent(event) {
  if (!event.date) throw new StoreError("Falta una fecha válida para el evento.");
  if (!event.text) throw new StoreError("Falta el texto del evento.");
}

function newIdea(id, text) {
  return { id, text, createdAt: Date.now() };
}

let localCounter = 0;
function localId() {
  localCounter += 1;
  return `local-${Date.now().toString(36)}-${localCounter}`;
}

export function createSessionStore(onChange = () => {}) {
  let tasks = [];
  let memories = [];
  let projects = [];
  let ideas = [];
  let desk = { pages: [], tiles: [] };
  let pomodoro = { ...POMODORO_DEFAULT };
  let deskVersion = 0;
  let events = [];
  // Avisos de Claude Code: solo llegan por la base de claude.ai (aquí, vacío).
  let avisos = [];
  const changed = () => onChange();
  function upsertDesk(kind, item) {
    const list = desk[kind];
    const index = list.findIndex((entry) => entry.id === item.id);
    if (index < 0) list.push(item);
    else list[index] = item;
  }
  const findProject = (id) => {
    const project = projects.find((item) => item.id === id);
    if (!project) throw new StoreError("Ese proyecto ya no existe.");
    return project;
  };
  return {
    persistent: false,
    get sync() {
      return "ok";
    },
    get tasks() {
      return sortTasks(tasks);
    },
    get memories() {
      return sortMemories(memories);
    },
    async addTask(value) {
      const text = requireText(value, STORE_LIMITS.taskChars, "de la tarea");
      checkRoom(tasks, STORE_LIMITS.tasks, "tareas");
      const task = newTask(localId(), text);
      tasks.push(task);
      changed();
      return task;
    },
    async setTaskDone(id, done) {
      const task = tasks.find((item) => item.id === id);
      if (!task) throw new StoreError("Esa tarea ya no existe.");
      task.done = Boolean(done);
      task.doneAt = task.done ? Date.now() : null;
      changed();
      return task;
    },
    async removeTask(id) {
      const task = tasks.find((item) => item.id === id);
      if (!task) throw new StoreError("Esa tarea ya no existe.");
      tasks = tasks.filter((item) => item.id !== id);
      changed();
      return task;
    },
    async restoreTask(task) {
      if (!tasks.some((item) => item.id === task.id)) tasks.push({ ...task });
      changed();
    },
    async addMemory(value) {
      const text = requireText(value, STORE_LIMITS.memoryChars, "del recuerdo");
      checkRoom(memories, STORE_LIMITS.memories, "recuerdos");
      const memory = newMemory(localId(), text);
      memories.push(memory);
      changed();
      return memory;
    },
    async removeMemory(id) {
      const memory = memories.find((item) => item.id === id);
      if (!memory) throw new StoreError("Ese recuerdo ya no existe.");
      memories = memories.filter((item) => item.id !== id);
      changed();
      return memory;
    },
    async restoreMemory(memory) {
      if (!memories.some((item) => item.id === memory.id))
        memories.push({ ...memory });
      changed();
    },
    get projects() {
      return sortProjects(projects);
    },
    get ideas() {
      return sortIdeas(ideas);
    },
    async updateProject(id, patch) {
      const project = findProject(id);
      Object.assign(project, cleanProjectPatch(patch));
      changed();
      return { ...project };
    },
    // Un solo foco a la vez; `id` null lo quita.
    async setFocus(id) {
      if (id !== null) findProject(id);
      for (const project of projects) project.focus = project.id === id;
      changed();
    },
    async addIdea(value) {
      const text = requireText(value, MANDO_LIMITS.ideaChars, "de la idea");
      checkRoom(ideas, MANDO_LIMITS.ideas, "ideas");
      const idea = newIdea(localId(), text);
      ideas.push(idea);
      changed();
      return idea;
    },
    async removeIdea(id) {
      const idea = ideas.find((item) => item.id === id);
      if (!idea) throw new StoreError("Esa idea ya no existe.");
      ideas = ideas.filter((item) => item.id !== id);
      changed();
      return idea;
    },
    async restoreIdea(idea) {
      if (!ideas.some((item) => item.id === idea.id)) ideas.push({ ...idea });
      changed();
    },
    get deskPages() {
      return sortByOrder(desk.pages);
    },
    get deskTiles() {
      return sortByOrder(desk.tiles);
    },
    get pomodoro() {
      return { ...pomodoro };
    },
    // `kind`: "pages" o "tiles". Sin id, crea uno nuevo.
    async saveDeskItem(kind, item) {
      const clean = DESK_READ[kind](item.id || localId(), item);
      checkDeskItem(kind, clean);
      if (!desk[kind].some((entry) => entry.id === clean.id))
        checkRoom(desk[kind], DESK_LIMITS[kind], kind === "pages" ? "páginas" : "botones");
      upsertDesk(kind, clean);
      changed();
      return clean;
    },
    async removeDeskItems(kind, ids) {
      const removed = desk[kind].filter((entry) => ids.includes(entry.id));
      desk[kind] = desk[kind].filter((entry) => !ids.includes(entry.id));
      changed();
      return removed;
    },
    // Vuelve a poner lo borrado, o siembra las páginas por defecto.
    async restoreDesk({ pages = [], tiles = [] }) {
      for (const page of pages) upsertDesk("pages", readDeskPage(page.id, page));
      for (const tile of tiles) upsertDesk("tiles", readDeskTile(tile.id, tile));
      changed();
    },
    async setPomodoro(state) {
      pomodoro = readPomodoro(state);
      changed();
      return { ...pomodoro };
    },
    // Qué mejoras del escritorio ya se aplicaron (desk.js, DESK_VERSION).
    get deskVersion() {
      return deskVersion;
    },
    async setDeskVersion(version) {
      deskVersion = Number(version) || 0;
      changed();
    },
    get agenda() {
      return sortEvents(events);
    },
    async addEvent(fields) {
      const event = readEvent(localId(), { ...fields, createdAt: Date.now() });
      checkEvent(event);
      checkRoom(events, AGENDA_LIMITS.events, "eventos");
      events.push(event);
      changed();
      return event;
    },
    async removeEvent(id) {
      const event = events.find((item) => item.id === id);
      if (!event) throw new StoreError("Ese evento ya no existe.");
      events = events.filter((item) => item.id !== id);
      changed();
      return event;
    },
    async restoreEvent(event) {
      if (!events.some((item) => item.id === event.id)) events.push({ ...event });
      changed();
    },
    get avisos() {
      return sortAvisos(avisos);
    },
    async removeAviso(id) {
      const aviso = avisos.find((item) => item.id === id);
      if (!aviso) throw new StoreError("Ese aviso ya no existe.");
      avisos = avisos.filter((item) => item.id !== id);
      changed();
      return aviso;
    },
    async restoreAviso(aviso) {
      if (!avisos.some((item) => item.id === aviso.id)) avisos.push({ ...aviso });
      changed();
    },
    retry() {},
    // Para la versión con servidor (sitestore.js): todo el estado de una vez.
    snapshot: () => ({
      tasks: tasks.map((task) => ({ ...task })),
      memories: memories.map((memory) => ({ ...memory })),
      projects: projects.map((project) => ({ ...project })),
      ideas: ideas.map((idea) => ({ ...idea })),
      desk: {
        pages: desk.pages.map((page) => ({ ...page })),
        tiles: desk.tiles.map((tile) => ({ ...tile })),
        pomodoro: { ...pomodoro },
        version: deskVersion,
      },
      agenda: events.map((event) => ({ ...event })),
    }),
    replace(state) {
      tasks = state.tasks.map((task) => ({ ...task }));
      memories = state.memories.map((memory) => ({ ...memory }));
      projects = (state.projects ?? [])
        .map((project) => readProject(project?.id, project))
        .filter((project) => project.id && project.name);
      ideas = (state.ideas ?? [])
        .map((idea) => readIdea(idea?.id, idea))
        .filter((idea) => idea.id && idea.text);
      desk = {
        pages: (state.desk?.pages ?? [])
          .map((page) => readDeskPage(page?.id, page))
          .filter((page) => page.id && page.name),
        tiles: (state.desk?.tiles ?? [])
          .map((tile) => readDeskTile(tile?.id, tile))
          .filter(deskTileUsable),
      };
      pomodoro = readPomodoro(state.desk?.pomodoro);
      deskVersion = Number(state.desk?.version) || 0;
      events = (state.agenda ?? [])
        .map((event) => readEvent(event?.id, event))
        .filter((event) => event.id && event.date && event.text);
      changed();
    },
  };
}

const DB_MESSAGES = {
  quota_exceeded: "La memoria está llena. Borra algo y vuelve a intentarlo.",
  invalid_argument: "Esta vista no tiene permiso para guardar.",
  resource_exhausted: "Demasiados cambios seguidos. Espera un momento.",
  unavailable: "No pude conectar con la memoria. Vuelve a intentarlo.",
};
const DB_GONE = "Se perdió el acceso a la memoria en esta vista.";

function toStoreError(error) {
  if (error instanceof StoreError) return error;
  return new StoreError(DB_MESSAGES[error?.code] ?? DB_GONE);
}

// Lo que llega de la base se valida campo por campo antes de mostrarlo.
function readTask(doc) {
  const data = doc.data() ?? {};
  return {
    id: doc.id,
    text: cleanText(data.text, STORE_LIMITS.taskChars),
    done: data.done === true,
    createdAt: Number(data.createdAt) || 0,
    doneAt: Number(data.doneAt) || null,
  };
}

function readMemory(doc) {
  const data = doc.data() ?? {};
  return {
    id: doc.id,
    text: cleanText(data.text, STORE_LIMITS.memoryChars),
    createdAt: Number(data.createdAt) || 0,
  };
}

const LOAD_LIMIT_MS = 10000;

// Una escritura a la vez por documento (regla de la capability `db`). Un
// fallo `unavailable` es pasajero: se reintenta una sola vez tras una pausa.
function createWriter() {
  const chains = new Map();
  function inOrder(id, operation) {
    const previous = chains.get(id) ?? Promise.resolve();
    const next = previous.catch(() => {}).then(operation);
    chains.set(id, next);
    next
      .catch(() => {})
      .finally(() => {
        if (chains.get(id) === next) chains.delete(id);
      });
    return next;
  }
  return async function write(id, operation) {
    try {
      return await inOrder(id, async () => {
        try {
          return await operation();
        } catch (error) {
          if (error?.code !== "unavailable") throw error;
          await new Promise((done) =>
            setTimeout(done, 400 + Math.random() * 600),
          );
          return operation();
        }
      });
    } catch (error) {
      throw toStoreError(error);
    }
  };
}

// Se suscribe una sola vez a cada colección y mantiene `state` al día.
// `sync` dice cómo va la carga: "loading", "ok", "late" (pasaron 10 s sin
// respuesta) o "error" (el listener murió; `retry` vuelve a suscribirse).
function watchCollections(collections, state, onChange) {
  const keys = Object.keys(collections);
  const confirmed = {};
  let failed = false;
  let late = false;
  let timer = null;
  let unsubscribe = [];
  const allConfirmed = () => keys.every((key) => confirmed[key]);

  function subscribe() {
    for (const key of keys) confirmed[key] = false;
    failed = false;
    late = false;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (allConfirmed()) return;
      late = true;
      onChange();
    }, LOAD_LIMIT_MS);
    unsubscribe = keys.map((key) =>
      collections[key].ref.onSnapshot(
        (snapshot) => {
          const { read, keep = (item) => item.text } = collections[key];
          state[key] = snapshot.docs
            .filter((doc) => doc.exists)
            .map(read)
            .filter(keep);
          if (!snapshot.metadata?.fromCache) confirmed[key] = true;
          if (allConfirmed()) clearTimeout(timer);
          onChange();
        },
        () => {
          failed = true;
          clearTimeout(timer);
          onChange();
        },
      ),
    );
  }

  subscribe();
  return {
    get sync() {
      if (failed) return "error";
      if (allConfirmed()) return "ok";
      return late ? "late" : "loading";
    },
    retry() {
      for (const stop of unsubscribe) stop?.();
      subscribe();
      onChange();
    },
  };
}

export function createCloudStore(db, userId, onChange = () => {}) {
  const root = db.collection(`data/users/${userId}`).doc("jarvis");
  const collections = {
    tasks: { ref: root.collection("tareas"), read: readTask },
    memories: { ref: root.collection("recuerdos"), read: readMemory },
    projects: {
      ref: root.collection("proyectos"),
      read: (doc) => readProject(doc.id, doc.data() ?? {}),
      keep: (project) => project.name,
    },
    ideas: {
      ref: root.collection("ideas"),
      read: (doc) => readIdea(doc.id, doc.data() ?? {}),
    },
    deskPages: {
      ref: root.collection("paginas"),
      read: (doc) => readDeskPage(doc.id, doc.data() ?? {}),
      keep: (page) => page.name,
    },
    deskTiles: {
      ref: root.collection("botones"),
      read: (doc) => readDeskTile(doc.id, doc.data() ?? {}),
      keep: deskTileUsable,
    },
    // Dos documentos: "pomodoro" (se valida al leerlo con readPomodoro) y
    // "escritorio" (qué mejoras del escritorio ya se aplicaron).
    deskState: {
      ref: root.collection("estado"),
      read: (doc) => ({ id: doc.id, data: doc.data() ?? {} }),
      keep: (entry) => entry.id === "pomodoro" || entry.id === "escritorio",
    },
    agenda: {
      ref: root.collection("agenda"),
      read: (doc) => readEvent(doc.id, doc.data() ?? {}),
      keep: (event) => event.date && event.text,
    },
    // Los escriben los chats de Claude Code con ArtifactData (avisos.js).
    avisos: {
      ref: root.collection("avisos"),
      read: (doc) => readAviso(doc.id, doc.data() ?? {}),
      keep: avisoUsable,
    },
  };
  const state = {
    tasks: [],
    memories: [],
    projects: [],
    ideas: [],
    deskPages: [],
    deskTiles: [],
    deskState: [],
    agenda: [],
    avisos: [],
  };
  const DESK_STATE_KEY = { pages: "deskPages", tiles: "deskTiles" };
  const write = createWriter();
  const watch = watchCollections(collections, state, onChange);
  const taskDoc = (id) => collections.tasks.ref.doc(id);
  const memoryDoc = (id) => collections.memories.ref.doc(id);
  const projectDoc = (id) => collections.projects.ref.doc(id);
  const ideaDoc = (id) => collections.ideas.ref.doc(id);

  function find(key, id, missing) {
    const item = state[key].find((entry) => entry.id === id);
    if (!item) throw new StoreError(missing);
    return item;
  }

  return {
    persistent: true,
    get sync() {
      return watch.sync;
    },
    get tasks() {
      return sortTasks(state.tasks);
    },
    get memories() {
      return sortMemories(state.memories);
    },
    async addTask(value) {
      const text = requireText(value, STORE_LIMITS.taskChars, "de la tarea");
      checkRoom(state.tasks, STORE_LIMITS.tasks, "tareas");
      const ref = collections.tasks.ref.doc();
      const task = newTask(ref.id, text);
      const { id, ...data } = task;
      await write(id, () => ref.set(data));
      return task;
    },
    async setTaskDone(id, done) {
      const task = find("tasks", id, "Esa tarea ya no existe.");
      const patch = { done: Boolean(done), doneAt: done ? Date.now() : null };
      await write(id, () => taskDoc(id).update(patch));
      return { ...task, ...patch };
    },
    async removeTask(id) {
      const task = find("tasks", id, "Esa tarea ya no existe.");
      await write(id, () => taskDoc(id).delete());
      return task;
    },
    async restoreTask(task) {
      const { id, ...data } = task;
      await write(id, () => taskDoc(id).set(data));
    },
    async addMemory(value) {
      const text = requireText(value, STORE_LIMITS.memoryChars, "del recuerdo");
      checkRoom(state.memories, STORE_LIMITS.memories, "recuerdos");
      const ref = collections.memories.ref.doc();
      const memory = newMemory(ref.id, text);
      const { id, ...data } = memory;
      await write(id, () => ref.set(data));
      return memory;
    },
    async removeMemory(id) {
      const memory = find("memories", id, "Ese recuerdo ya no existe.");
      await write(id, () => memoryDoc(id).delete());
      return memory;
    },
    async restoreMemory(memory) {
      const { id, ...data } = memory;
      await write(id, () => memoryDoc(id).set(data));
    },
    get projects() {
      return sortProjects(state.projects);
    },
    get ideas() {
      return sortIdeas(state.ideas);
    },
    async updateProject(id, patch) {
      const project = find("projects", id, "Ese proyecto ya no existe.");
      const clean = cleanProjectPatch(patch);
      await write(id, () => projectDoc(id).update(clean));
      return { ...project, ...clean };
    },
    // Un solo foco a la vez: se escriben solo los proyectos que cambian, y
    // primero se quita el foco viejo para que nunca se vean dos a la vez.
    async setFocus(id) {
      if (id !== null) find("projects", id, "Ese proyecto ya no existe.");
      const changes = state.projects
        .filter((project) => project.focus !== (project.id === id))
        .sort((a, b) => Number(a.focus === false) - Number(b.focus === false));
      for (const project of changes)
        await write(project.id, () =>
          projectDoc(project.id).update({ focus: project.id === id }),
        );
    },
    async addIdea(value) {
      const text = requireText(value, MANDO_LIMITS.ideaChars, "de la idea");
      checkRoom(state.ideas, MANDO_LIMITS.ideas, "ideas");
      const ref = collections.ideas.ref.doc();
      const idea = newIdea(ref.id, text);
      const { id, ...data } = idea;
      await write(id, () => ref.set(data));
      return idea;
    },
    async removeIdea(id) {
      const idea = find("ideas", id, "Esa idea ya no existe.");
      await write(id, () => ideaDoc(id).delete());
      return idea;
    },
    async restoreIdea(idea) {
      const { id, ...data } = idea;
      await write(id, () => ideaDoc(id).set(data));
    },
    get deskPages() {
      return sortByOrder(state.deskPages);
    },
    get deskTiles() {
      return sortByOrder(state.deskTiles);
    },
    get pomodoro() {
      const saved = state.deskState.find((entry) => entry.id === "pomodoro");
      return saved ? readPomodoro(saved.data) : { ...POMODORO_DEFAULT };
    },
    async saveDeskItem(kind, item) {
      const list = state[DESK_STATE_KEY[kind]];
      const ref = collections[DESK_STATE_KEY[kind]].ref;
      const doc = item.id ? ref.doc(item.id) : ref.doc();
      const clean = DESK_READ[kind](doc.id, item);
      checkDeskItem(kind, clean);
      if (!list.some((entry) => entry.id === clean.id))
        checkRoom(list, DESK_LIMITS[kind], kind === "pages" ? "páginas" : "botones");
      const { id, ...data } = clean;
      await write(id, () => doc.set(data));
      return clean;
    },
    async removeDeskItems(kind, ids) {
      const ref = collections[DESK_STATE_KEY[kind]].ref;
      const removed = state[DESK_STATE_KEY[kind]].filter((entry) =>
        ids.includes(entry.id),
      );
      for (const item of removed) await write(item.id, () => ref.doc(item.id).delete());
      return removed;
    },
    // De a pocos a la vez: muchas escrituras juntas agotan el límite de la base.
    async restoreDesk({ pages = [], tiles = [] }) {
      const jobs = [
        ...pages.map((page) => ["pages", readDeskPage(page.id, page)]),
        ...tiles.map((tile) => ["tiles", readDeskTile(tile.id, tile)]),
      ];
      for (let i = 0; i < jobs.length; i += 6)
        await Promise.all(
          jobs.slice(i, i + 6).map(([kind, { id, ...data }]) =>
            write(id, () => collections[DESK_STATE_KEY[kind]].ref.doc(id).set(data)),
          ),
        );
    },
    async setPomodoro(next) {
      const clean = readPomodoro(next);
      await write("pomodoro", () => collections.deskState.ref.doc("pomodoro").set(clean));
      return clean;
    },
    get deskVersion() {
      const saved = state.deskState.find((entry) => entry.id === "escritorio");
      return Number(saved?.data?.version) || 0;
    },
    async setDeskVersion(version) {
      const data = { version: Number(version) || 0 };
      await write("escritorio", () => collections.deskState.ref.doc("escritorio").set(data));
    },
    get agenda() {
      return sortEvents(state.agenda);
    },
    async addEvent(fields) {
      const ref = collections.agenda.ref.doc();
      const event = readEvent(ref.id, { ...fields, createdAt: Date.now() });
      checkEvent(event);
      checkRoom(state.agenda, AGENDA_LIMITS.events, "eventos");
      const { id, ...data } = event;
      await write(id, () => ref.set(data));
      return event;
    },
    async removeEvent(id) {
      const event = find("agenda", id, "Ese evento ya no existe.");
      await write(id, () => collections.agenda.ref.doc(id).delete());
      return event;
    },
    async restoreEvent(event) {
      const { id, ...data } = event;
      await write(id, () => collections.agenda.ref.doc(id).set(data));
    },
    get avisos() {
      return sortAvisos(state.avisos);
    },
    async removeAviso(id) {
      const aviso = find("avisos", id, "Ese aviso ya no existe.");
      await write(id, () => collections.avisos.ref.doc(id).delete());
      return aviso;
    },
    async restoreAviso(aviso) {
      const { id, ...data } = aviso;
      await write(id, () => collections.avisos.ref.doc(id).set(data));
    },
    retry: () => watch.retry(),
  };
}

// Elige la variante según lo que esta vista permita. Nunca lanza.
export async function createStore(onChange) {
  const claude = globalThis.window?.claude;
  if (!claude?.use) return createSessionStore(onChange);
  try {
    const [db, user] = await Promise.all([
      claude.use("db"),
      claude.use("user"),
    ]);
    const userId = db && user ? await user.id() : null;
    if (!userId) return createSessionStore(onChange);
    return createCloudStore(db, userId, onChange);
  } catch {
    return createSessionStore(onChange);
  }
}
