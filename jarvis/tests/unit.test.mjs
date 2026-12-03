// Pruebas de la lógica de Jarvis que no necesita navegador:
//   node --test tests/unit.test.mjs
// Las partes que hablan con claude.ai se prueban contra el visor simulado de
// fake-claude.js, no contra la plataforma real.
import assert from "node:assert/strict";
import { test } from "node:test";

// El visor simulado espera un navegador: se le da lo mínimo antes de cargarlo.
globalThis.window = globalThis;
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.__JARVIS_FAKE__ = { thinkMs: 5, chunkMs: 1, dbMs: 1, useMs: 1 };
await import("./fake-claude.js");

const { renderMarkdown } = await import("../public/markdown.js");
const { MODES, MODE_IDS, buildInput, buildInstructions } =
  await import("../public/prompt.js");
const { StoreError, createSessionStore, createStore, sortTasks } =
  await import("../public/store.js");
const { AskError, createBackend, createRunner, runMarkers, splitMarkers } =
  await import("../public/backend.js");
const { projectPrompt, safeLink, skillHints, skillPrompt, SKILLS, statusKey } =
  await import("../public/mando.js");
const desk = await import("../public/desk.js");
const agenda = await import("../public/agenda.js");
const connectors = await import("../public/connectors.js");
const avisos = await import("../public/avisos.js");
const pdf = await import("../public/pdf.js");
const spotify = await import("../public/spotify.js");
const letras = await import("../public/letras.js");
const { imageNote } = await import("../public/prompt.js");
const { readDeskTile, readEvent, readPomodoro } = await import("../public/store.js");
const { rankVoices, scoreVoice, speechChunks, speechText, voiceLabel } =
  await import("../public/voice.js");
const { afterWakeWord, glue, withoutSent } = await import("../public/talk.js");
const { greeting, noticeFor, statusText, telemetry } =
  await import("../public/status.js");
const { readChat, writeChat } = await import("../public/session.js");

const tick = (ms = 20) => new Promise((done) => setTimeout(done, ms));

// ---------- Markdown ----------

test("markdown: el HTML del modelo se muestra como texto, nunca se ejecuta", () => {
  const html = renderMarkdown(
    "Hola <img src=x onerror=alert(1)> <script>alert(2)</script> [x](javascript:alert(3))",
  );
  assert.ok(!html.includes("<img"));
  assert.ok(!html.includes("<script"));
  assert.ok(!html.includes('href="javascript'));
  assert.ok(html.includes("&lt;img"));
});

test("markdown: un enlace no puede romper su atributo", () => {
  const html = renderMarkdown('[ok](https://a.com/?q="><b>)');
  assert.match(html, /href="https:\/\/a\.com\/\?q=&quot;&gt;&lt;b&gt;"/);
  assert.ok(html.includes('rel="noopener noreferrer"'));
});

test("markdown: negritas con código dentro y multiplicaciones intactas", () => {
  const html = renderMarkdown(
    "Usa **`requestAnimationFrame`**. 2 * 3 * 4 = 24, x*y*z, a_b_c",
  );
  assert.ok(
    html.includes("<strong><code>requestAnimationFrame</code></strong>"),
  );
  assert.ok(html.includes("2 * 3 * 4 = 24, x*y*z, a_b_c"));
});

test("markdown: listas numeradas con bloque de código dentro", () => {
  const html = renderMarkdown(
    "1. Uno\n2. Dos:\n   ```js\n   const a = 1 < 2;\n   ```\n3. Tres",
  );
  assert.match(html, /^<ol><li>Uno<\/li><li>Dos:<div class="code">/);
  assert.ok(html.includes("const a = 1 &lt; 2;"));
  assert.ok(html.endsWith("<li>Tres</li></ol>"));
});

test("markdown: un bloque de código sin cerrar (streaming) llega hasta el final", () => {
  const html = renderMarkdown('Mira:\n```html\n<div class="a">hola</div>\n');
  assert.ok(
    html.includes("<pre><code>&lt;div class=&quot;a&quot;&gt;hola&lt;/div&gt;"),
  );
});

test("markdown: tablas dentro de un contenedor con scroll propio", () => {
  const html = renderMarkdown("| A | B |\n|---|---|\n| 1 | **2** |");
  assert.ok(html.startsWith('<div class="table-wrap"><table>'));
  assert.ok(html.includes("<td><strong>2</strong></td>"));
});

test("markdown: álgebra con signo menos no se vuelve lista", () => {
  assert.equal(renderMarkdown("-3x = 9\nx = -3"), "<p>-3x = 9<br>x = -3</p>");
});

// ---------- Instrucciones ----------

const TASKS = [
  { id: "a", text: "Estudiar mate", done: false },
  { id: "b", text: "Subir build", done: true },
];
const MEMORIES = [{ id: "m", text: "Examen de física el viernes" }];
const NOW = new Date("2026-11-15T18:30:00");

test("instrucciones: llevan modo, fecha, tareas y recuerdos numerados", () => {
  const text = buildInstructions({
    mode: "escuela",
    tasks: TASKS,
    memories: MEMORIES,
    now: NOW,
    actMode: "tools",
    persistent: true,
  });
  assert.ok(text.includes("Modo actual: Escuela"));
  assert.ok(
    text.includes("1. [pendiente] Estudiar mate\n2. [hecha] Subir build"),
  );
  assert.ok(text.includes("1. Examen de física el viernes"));
  assert.ok(text.includes("15 de noviembre de 2026"));
  assert.ok(!text.includes("[[tarea:"));
  assert.ok(!text.includes("no hay memoria guardada"));
});

test("instrucciones: sin herramientas explican los marcadores; sin db lo avisan", () => {
  const text = buildInstructions({
    mode: "general",
    tasks: [],
    memories: [],
    now: NOW,
    actMode: "markers",
    persistent: false,
  });
  assert.ok(text.includes("[[tarea: texto de la tarea]]"));
  assert.ok(text.includes("Sin tareas."));
  assert.ok(text.includes("no hay memoria guardada"));
});

test("instrucciones: cada modo tiene nombre, reglas y sugerencias", () => {
  assert.deepEqual(MODE_IDS, ["general", "juegos", "escuela", "organizar"]);
  for (const id of MODE_IDS) {
    assert.ok(MODES[id].rules.length > 0);
    assert.ok(MODES[id].suggestions.length > 0);
    assert.ok(["quick", "default"].includes(MODES[id].tier));
  }
});

test("historial: instrucciones al frente y se recorta por el lado viejo", () => {
  const turns = Array.from({ length: 50 }, (_, i) => ({
    role: i % 2 ? "assistant" : "user",
    content: `mensaje ${i}`,
  }));
  turns.push({ role: "user", content: "el último" });
  const input = buildInput("REGLAS", turns);
  assert.equal(input[0].content, "REGLAS");
  assert.equal(input[0].role, "user");
  assert.equal(input.at(-1).content, "el último");
  assert.equal(input.length, 31);
});

// ---------- Tareas y memoria ----------

test("store de sesión: agregar, completar, borrar y deshacer", async () => {
  let changes = 0;
  const store = createSessionStore(() => changes++);
  const first = await store.addTask("  Estudiar   mate ");
  const second = await store.addTask("Subir build");
  assert.equal(first.text, "Estudiar mate");
  await store.setTaskDone(first.id, true);
  assert.deepEqual(
    store.tasks.map((task) => task.text),
    ["Subir build", "Estudiar mate"],
  );
  const removed = await store.removeTask(second.id);
  assert.equal(store.tasks.length, 1);
  await store.restoreTask(removed);
  assert.equal(store.tasks.length, 2);
  assert.ok(changes >= 5);
  assert.equal(store.persistent, false);
  await assert.rejects(() => store.addTask("   "), StoreError);
  await assert.rejects(() => store.removeTask("no-existe"), StoreError);
});

test("orden: pendientes primero, hechas al final", () => {
  const sorted = sortTasks([
    { id: 1, done: true, doneAt: 5, createdAt: 1 },
    { id: 2, done: false, createdAt: 3 },
    { id: 3, done: false, createdAt: 2 },
  ]);
  assert.deepEqual(
    sorted.map((task) => task.id),
    [3, 2, 1],
  );
});

test("store con db: guarda bajo data/users/<id>/jarvis y refleja los cambios", async () => {
  const store = await createStore(() => {});
  assert.equal(store.persistent, true);
  const task = await store.addTask("Comprar cartulina");
  const memory = await store.addMemory("Mi motor es JavaScript puro");
  await tick();
  assert.equal(store.sync, "ok");
  assert.deepEqual(
    store.tasks.map((item) => item.text),
    ["Comprar cartulina"],
  );
  await store.setTaskDone(task.id, true);
  await tick();
  assert.equal(store.tasks[0].done, true);

  // Lo guardado está donde debe: el subárbol privado del usuario.
  const db = await globalThis.claude.use("db");
  const saved = await db
    .collection("data/users/u_fake1")
    .doc("jarvis")
    .collection("tareas")
    .get();
  assert.equal(saved.size, 1);
  assert.equal(saved.docs[0].data().text, "Comprar cartulina");

  const removed = await store.removeMemory(memory.id);
  await tick();
  assert.equal(store.memories.length, 0);
  await store.restoreMemory(removed);
  await tick();
  assert.equal(store.memories[0].text, "Mi motor es JavaScript puro");
  await store.removeTask(task.id);
  await store.removeMemory(memory.id);
});

// ---------- Acciones de Jarvis ----------

test("marcadores: se separan del texto y uno a medias no se muestra", () => {
  const done = splitMarkers(
    "Listo.\n[[tarea: Estudiar mate]]\n[[recuerda: examen el viernes]]",
  );
  assert.equal(done.visible, "Listo.");
  assert.deepEqual(done.commands, [
    { kind: "tarea", value: "Estudiar mate" },
    { kind: "recuerda", value: "examen el viernes" },
  ]);
  assert.equal(splitMarkers("Va.\n[[tarea: Estu").visible, "Va.");
});

test("runner: numera como las instrucciones y avisa si el número no existe", async () => {
  const store = createSessionStore();
  const existing = await store.addTask("Estudiar mate");
  const actions = [];
  const runner = createRunner({
    actions: store,
    tasks: store.tasks,
    memories: store.memories,
    onAction: (action) => actions.push(action),
  });
  assert.equal(
    await runner.createTask("Subir build"),
    "Tarea 2 creada: Subir build",
  );
  await runner.completeTask(1);
  assert.equal(store.tasks.find((task) => task.id === existing.id).done, true);
  await runner.deleteTask(2);
  assert.equal(store.tasks.length, 1);
  assert.equal(actions.at(-1).undo.kind, "task");
  await assert.rejects(() => runner.deleteTask(2), /Ya se borró/);
  await assert.rejects(
    () => runner.completeTask(9),
    /No existe la tarea número 9/,
  );
  assert.equal(runner.count, 3);
});

// ---------- Mando: proyectos e ideas ----------

// Proyectos de prueba, como los siembra Claude Code desde memoria/.
const SAMPLE_PROJECTS = [
  {
    id: "born-to-rally",
    name: "Born to Rally",
    group: "juego",
    status: "por-confirmar",
    summary: "Rally contra el crono.",
    next: "",
    link: "https://eragames.itch.io",
    note: "memoria/proyectos/born-to-rally.md",
    order: 10,
    focus: false,
  },
  {
    id: "era-studio",
    name: "ERA Studio",
    group: "negocio",
    status: "activo",
    next: "Probar el Inspector en iPad",
    note: "memoria/proyectos/era-studio.md",
    order: 70,
    focus: true,
  },
];

function mandoStore() {
  const store = createSessionStore();
  store.replace({ tasks: [], memories: [], projects: SAMPLE_PROJECTS });
  return store;
}

test("mando: estados, links seguros y prompt para Claude Code", () => {
  assert.equal(statusKey("En desarrollo"), "en-desarrollo");
  assert.equal(statusKey("publicado"), "publicado");
  assert.equal(statusKey("terminado"), "");
  assert.equal(safeLink("https://eragames.itch.io"), "https://eragames.itch.io");
  assert.equal(safeLink("javascript:alert(1)"), "");
  assert.equal(safeLink("http://sin-https.com"), "");
  const [rally, studio] = SAMPLE_PROJECTS;
  assert.match(
    projectPrompt(studio),
    /^Lee memoria\/inicio\.md y memoria\/proyectos\/era-studio\.md\. Hoy trabajamos en ERA Studio\. Siguiente paso anotado: Probar el Inspector en iPad/,
  );
  assert.match(projectPrompt(rally), /pregúntame el estado real/);
  // Las skills de otra rama dicen de dónde traerlas.
  const branch = SKILLS.flatMap((group) => group.items).find(
    (skill) => skill.branch,
  );
  assert.match(skillPrompt(branch), new RegExp(`rama ${branch.branch}`));
  assert.match(skillHints(), /eragames-dev \(/);
});

test("store de sesión: proyectos con un solo foco e ideas con deshacer", async () => {
  const store = mandoStore();
  assert.deepEqual(
    store.projects.map((project) => project.id),
    ["born-to-rally", "era-studio"],
  );
  const saved = await store.updateProject("born-to-rally", {
    status: "En desarrollo",
    next: "  Afinar   el derrape ",
  });
  assert.equal(saved.status, "en-desarrollo");
  assert.equal(saved.next, "Afinar el derrape");
  await assert.rejects(
    () => store.updateProject("born-to-rally", { status: "terminado" }),
    StoreError,
  );
  await assert.rejects(
    () => store.updateProject("born-to-rally", { link: "http://x.com" }),
    /https/,
  );
  await assert.rejects(() => store.updateProject("nada", { next: "x" }), StoreError);

  await store.setFocus("born-to-rally");
  assert.deepEqual(
    store.projects.filter((project) => project.focus).map((p) => p.id),
    ["born-to-rally"],
  );
  await store.setFocus(null);
  assert.equal(store.projects.some((project) => project.focus), false);

  const first = await store.addIdea("Juego de karts");
  await tick(2);
  await store.addIdea("Plantilla para taquerías");
  assert.equal(store.ideas[0].text, "Plantilla para taquerías");
  const removed = await store.removeIdea(first.id);
  assert.equal(store.ideas.length, 1);
  await store.restoreIdea(removed);
  assert.equal(store.ideas.length, 2);
  await assert.rejects(() => store.addIdea("   "), StoreError);

  // El Worker recibe todo el estado de una vez.
  const snapshot = store.snapshot();
  assert.equal(snapshot.projects.length, 2);
  assert.equal(snapshot.ideas.length, 2);
});

test("store con db: proyectos e ideas bajo data/users/<id>/jarvis", async () => {
  const db = await globalThis.claude.use("db");
  const projects = db
    .collection("data/users/u_fake1")
    .doc("jarvis")
    .collection("proyectos");
  for (const { id, ...data } of SAMPLE_PROJECTS)
    await projects.doc(id).set(data);
  const store = await createStore(() => {});
  await tick();
  assert.equal(store.sync, "ok");
  assert.equal(store.projects.length, 2);
  assert.equal(store.projects.find((project) => project.focus).id, "era-studio");

  await store.updateProject("born-to-rally", { next: "Subir build 1.2" });
  await store.setFocus("born-to-rally");
  await tick();
  const rally = (await projects.doc("born-to-rally").get()).data();
  assert.equal(rally.next, "Subir build 1.2");
  assert.equal(rally.focus, true);
  assert.equal((await projects.doc("era-studio").get()).data().focus, false);

  const idea = await store.addIdea("Juego de karts");
  await tick();
  assert.equal(store.ideas[0].text, "Juego de karts");
  const ideas = db
    .collection("data/users/u_fake1")
    .doc("jarvis")
    .collection("ideas");
  assert.equal((await ideas.get()).size, 1);
  await store.removeIdea(idea.id);
  for (const { id } of SAMPLE_PROJECTS) await projects.doc(id).delete();
});

test("instrucciones: llevan proyectos numerados, foco, ideas y skills", () => {
  const store = mandoStore();
  const text = buildInstructions({
    mode: "general",
    tasks: [],
    memories: [],
    projects: store.projects,
    ideas: [{ id: "i1", text: "Juego de karts", createdAt: 1 }],
    now: new Date(2026, 11, 2, 10, 0),
    actMode: "markers",
    persistent: true,
  });
  assert.match(
    text,
    /1\. Born to Rally · Juegos de ERAGames · Por confirmar · siguiente: sin anotar · nota: memoria\/proyectos\/born-to-rally\.md/,
  );
  assert.match(text, /2\. ERA Studio · Negocio · Activo · siguiente: Probar el Inspector en iPad/);
  assert.match(text, /Foco de hoy: 2\. ERA Studio\./);
  assert.match(text, /Ideas de Emilio:\n1\. Juego de karts/);
  assert.match(text, /\[\[siguiente: número del proyecto \| nuevo siguiente paso\]\]/);
  assert.match(text, /no lo sabes: pregúntaselo/);
  // Sin proyectos lo dice en vez de dejar la lista vacía.
  const empty = buildInstructions({
    mode: "general",
    tasks: [],
    memories: [],
    now: new Date(),
    actMode: "tools",
    persistent: true,
  });
  assert.match(empty, /Sin proyectos cargados\./);
  assert.match(empty, /Foco de hoy: sin elegir\./);
});

test("runner: actualiza proyectos e ideas por número y valida el estado", async () => {
  const store = mandoStore();
  const actions = [];
  const runner = createRunner({
    actions: store,
    tasks: [],
    memories: [],
    projects: store.projects,
    ideas: store.ideas,
    onAction: (action) => actions.push(action),
  });
  await runner.updateProject(1, { next: "Afinar el derrape", focus: true });
  const rally = store.projects.find((project) => project.id === "born-to-rally");
  assert.equal(rally.next, "Afinar el derrape");
  assert.equal(rally.focus, true);
  assert.equal(
    actions.at(-1).label,
    "Born to Rally: siguiente paso: Afinar el derrape · ahora es el foco de hoy",
  );
  await assert.rejects(
    () => runner.updateProject(1, { status: "terminado" }),
    /Estado desconocido/,
  );
  await assert.rejects(() => runner.updateProject(1, {}), /qué cambiar/);
  await assert.rejects(() => runner.updateProject(7, { next: "x" }), /No existe el proyecto número 7/);
  assert.equal(await runner.noteIdea("Juego de karts"), "Idea 1 anotada: Juego de karts");
  await runner.dropIdea(1);
  assert.equal(store.ideas.length, 0);
  assert.equal(actions.at(-1).undo.kind, "idea");
});

test("marcadores: ideas y proyectos con «número | texto»", async () => {
  const { visible, commands } = splitMarkers(
    "Hecho.\n[[idea: Juego de karts]]\n[[siguiente: 2 | Grabar demo | con voz]]\n[[estado: 1 | publicado]]\n[[foco: 1]]",
  );
  assert.equal(visible, "Hecho.");
  assert.equal(commands.length, 4);
  const store = mandoStore();
  const failed = [];
  const runner = createRunner({
    actions: store,
    tasks: [],
    memories: [],
    projects: store.projects,
    ideas: [],
    onAction: (action) => action.failed && failed.push(action.label),
  });
  await runMarkers(commands, runner);
  await runMarkers([{ kind: "estado", value: "1 | terminado" }], runner, (a) =>
    failed.push(a.label),
  );
  assert.equal(store.ideas[0].text, "Juego de karts");
  const [rally, studio] = store.projects;
  assert.equal(studio.next, "Grabar demo | con voz");
  assert.equal(rally.status, "publicado");
  assert.equal(rally.focus, true);
  assert.equal(studio.focus, false);
  assert.match(failed.at(-1), /No se pudo: Estado desconocido/);
});

// ---------- Modo escritorio ----------

test("escritorio: el temporizador de enfoque arranca, pausa, termina y cambia de fase", () => {
  const { POMODORO_DEFAULT: base } = desk;
  const started = desk.pomodoroStart(base, 1000);
  assert.equal(started.running, true);
  assert.equal(started.endsAt, 1000 + 25 * 60_000);
  assert.equal(desk.pomodoroLeft(started, 61_000), 25 * 60_000 - 60_000);
  const paused = desk.pomodoroPause(started, 61_000);
  assert.equal(paused.running, false);
  assert.equal(paused.left, 24 * 60_000);
  // Seguir retoma lo que quedaba, no empieza de cero.
  const resumed = desk.pomodoroStart(paused, 100_000);
  assert.equal(resumed.endsAt, 100_000 + 24 * 60_000);
  assert.equal(desk.pomodoroFinished(resumed, resumed.endsAt - 1), false);
  assert.equal(desk.pomodoroFinished(resumed, resumed.endsAt), true);
  assert.equal(desk.pomodoroLeft(resumed, resumed.endsAt + 5000), 0);
  const rest = desk.pomodoroSwitch(resumed);
  assert.deepEqual([rest.phase, rest.running, rest.left], ["break", false, 5 * 60_000]);
  assert.equal(desk.pomodoroReset(paused).left, 25 * 60_000);
});

test("escritorio: páginas por defecto con ids fijos y botones que funcionan", () => {
  const projects = [
    { id: "born-to-rally", name: "Born to Rally", group: "juego" },
    { id: "era-studio", name: "ERA Studio", group: "negocio" },
  ];
  const { pages, tiles } = desk.defaultDesk(projects);
  assert.deepEqual(pages.map((page) => page.name), [
    "Enfoque",
    "Panel",
    "Proyectos",
    "Skills",
    "Accesos",
  ]);
  assert.equal(new Set(tiles.map((tile) => tile.id)).size, tiles.length, "ids únicos");
  assert.deepEqual(desk.defaultDesk(projects), { pages, tiles }, "siempre igual");
  const enfoque = tiles.filter((tile) => tile.page === "p-enfoque").map((tile) => tile.kind);
  assert.deepEqual(enfoque, ["clock", "pomodoro", "focus", "ask", "ask"]);
  const panel = tiles.filter((tile) => tile.page === "p-panel").map((tile) => tile.kind);
  assert.deepEqual(panel, ["calendar", "avisos", "music"]);
  const rally = tiles.find((tile) => tile.value === "born-to-rally");
  assert.deepEqual([rally.kind, rally.color, rally.icon], ["project", "era", "game"]);
  const skills = new Set(SKILLS.flatMap((group) => group.items).map((skill) => skill.name));
  for (const tile of tiles.filter((item) => item.kind === "skill"))
    assert.ok(skills.has(tile.value), `${tile.value} existe`);
  for (const tile of tiles.filter((item) => item.kind === "link"))
    assert.match(tile.value, /^https:\/\//);
  // Todo lo sembrado pasa la validación del almacén tal cual.
  for (const tile of tiles) assert.deepEqual(readDeskTile(tile.id, tile), tile);
});

test("escritorio: lo que llega de la base se valida campo por campo", () => {
  const odd = readDeskTile("x", {
    page: "p1",
    kind: "link",
    value: "javascript:alert(1)",
    color: "fucsia",
    icon: "bomba",
    size: "xl",
    label: "  Mi   enlace ",
  });
  assert.deepEqual(
    [odd.value, odd.color, odd.icon, odd.size, odd.label],
    ["", "gris", "link", "s", "Mi enlace"],
  );
  assert.equal(readDeskTile("y", { kind: "nada", page: "p1" }).kind, "");
  const pomo = readPomodoro({ phase: "raro", running: true, endsAt: 0, focusMin: 999, left: -5 });
  assert.deepEqual(
    [pomo.phase, pomo.running, pomo.focusMin, pomo.left],
    ["focus", false, 25, 25 * 60_000],
  );
});

test("store de sesión: páginas y botones del escritorio, con deshacer", async () => {
  const store = createSessionStore();
  const page = await store.saveDeskItem("pages", { name: "Videos", order: 10 });
  const tile = await store.saveDeskItem("tiles", {
    page: page.id,
    kind: "link",
    value: "https://eragames.itch.io",
    label: "itch",
    order: 10,
  });
  assert.equal(store.deskTiles[0].label, "itch");
  await assert.rejects(
    () => store.saveDeskItem("tiles", { page: page.id, kind: "link", value: "http://x.com" }),
    /https/,
  );
  await assert.rejects(() => store.saveDeskItem("tiles", { page: page.id }), StoreError);
  await assert.rejects(() => store.saveDeskItem("pages", { name: " " }), StoreError);
  await store.saveDeskItem("tiles", { ...tile, color: "verde" });
  assert.equal(store.deskTiles.length, 1);
  assert.equal(store.deskTiles[0].color, "verde");
  const removed = await store.removeDeskItems("tiles", [tile.id]);
  assert.equal(store.deskTiles.length, 0);
  await store.restoreDesk({ tiles: removed });
  assert.equal(store.deskTiles.length, 1);
  await store.setPomodoro(desk.pomodoroStart(store.pomodoro, 5));
  assert.equal(store.pomodoro.running, true);
  const copy = createSessionStore();
  copy.replace({ tasks: [], memories: [], ...store.snapshot() });
  assert.equal(copy.deskPages[0].name, "Videos");
  assert.equal(copy.deskTiles[0].color, "verde");
  assert.equal(copy.pomodoro.running, true);
});

test("store con db: el escritorio vive en data/users/<id>/jarvis", async () => {
  const store = await createStore(() => {});
  await tick();
  await store.restoreDesk(desk.defaultDesk([]));
  await store.setPomodoro(desk.pomodoroStart(store.pomodoro, 1000));
  await tick();
  assert.equal(store.deskPages.length, 5);
  assert.equal(store.pomodoro.running, true);
  const db = await globalThis.claude.use("db");
  const root = db.collection("data/users/u_fake1").doc("jarvis");
  assert.equal((await root.collection("paginas").get()).size, 5);
  assert.ok((await root.collection("botones").get()).size >= 5);
  assert.equal((await root.collection("estado").doc("pomodoro").get()).data().running, true);
  for (const page of store.deskPages) await root.collection("paginas").doc(page.id).delete();
  for (const tile of store.deskTiles) await root.collection("botones").doc(tile.id).delete();
  await root.collection("estado").doc("pomodoro").delete();
});

test("escritorio: un escritorio viejo recibe la página Panel una sola vez", () => {
  const upgrade = desk.deskUpgrade(0);
  assert.deepEqual(upgrade.pages.map((page) => page.id), ["p-panel"]);
  assert.deepEqual(upgrade.tiles.map((tile) => tile.kind), ["calendar", "avisos", "music"]);
  // Los mismos ids que en un escritorio nuevo: dos dispositivos no duplican.
  const fresh = desk.defaultDesk([]);
  for (const tile of upgrade.tiles)
    assert.deepEqual(fresh.tiles.find((item) => item.id === tile.id), tile);
  // De la versión 2: llega el mosaico de avisos y se va el del conector.
  const v2 = desk.deskUpgrade(2);
  assert.deepEqual([v2.pages, v2.tiles.map((tile) => tile.id), v2.remove], [[], ["t-avisos"], ["t-claude"]]);
  assert.deepEqual(desk.deskUpgrade(desk.DESK_VERSION), { pages: [], tiles: [], remove: [] });
  // El del conector queda oculto en el editor, pero un botón guardado se sigue leyendo.
  assert.equal(desk.DESK_KINDS.claude.hidden, true);
  assert.equal(readDeskTile("x", { page: "p", kind: "claude" }).kind, "claude");
});

// ---------- Avisos de Claude Code (plan C) ----------

test("avisos: lo que escribe un chat se valida campo por campo", () => {
  const ok = avisos.readAviso("a1", {
    estado: "necesita",
    titulo: "  ERA   Studio ",
    texto: "¿Qué color uso?",
    enlace: "https://claude.ai/code/session_01Abc",
    creadoEn: "2026-12-03T13:40:00Z",
  });
  assert.deepEqual(ok, {
    id: "a1",
    estado: "necesita",
    titulo: "ERA Studio",
    texto: "¿Qué color uso?",
    enlace: "https://claude.ai/code/session_01Abc",
    creadoEn: Date.parse("2026-12-03T13:40:00Z"),
  });
  const odd = avisos.readAviso("a2", {
    estado: "explotó",
    titulo: "x".repeat(300),
    enlace: "javascript:alert(1)",
    creadoEn: "ayer",
  });
  assert.deepEqual([odd.estado, odd.titulo.length, odd.enlace, odd.creadoEn], ["termino", 80, "", 0]);
  assert.equal(avisos.avisoUsable(avisos.readAviso("a3", {})), false);
  assert.equal(avisos.readAviso("a4", { creadoEn: 1234 }).creadoEn, 1234);
});

test("avisos: el más nuevo primero, solo se anuncia lo nuevo y reciente", () => {
  const now = Date.parse("2026-12-03T14:00:00Z");
  const list = avisos.sortAvisos([
    { id: "viejo", estado: "termino", titulo: "Viejo", texto: "", enlace: "", creadoEn: now - 3 * 3_600_000 },
    { id: "nuevo", estado: "fallo", titulo: "Build", texto: "", enlace: "", creadoEn: now - 60_000 },
    { id: "visto", estado: "termino", titulo: "Visto", texto: "", enlace: "", creadoEn: now - 30_000 },
  ]);
  assert.deepEqual(list.map((aviso) => aviso.id), ["visto", "nuevo", "viejo"]);
  const fresh = avisos.newAvisos(new Set(["visto"]), list, now);
  assert.deepEqual(fresh.map((aviso) => aviso.id), ["nuevo"]);
  assert.equal(avisos.avisoText(fresh[0]), "Claude Code falló: Build");
  assert.equal(avisos.avisoAgo(now - 20_000, now), "ahora");
  assert.equal(avisos.avisoAgo(now - 5 * 60_000, now), "hace 5 min");
  assert.equal(avisos.avisoAgo(now - 2 * 3_600_000, now), "hace 2 h");
  assert.equal(avisos.avisoAgo(now - 26 * 3_600_000, now), "ayer");
  assert.equal(avisos.avisoAgo(now - 72 * 3_600_000, now), "hace 3 días");
});

test("store con db: los avisos se leen de data/users/<id>/jarvis/avisos", async () => {
  const store = await createStore(() => {});
  await tick();
  const db = await globalThis.claude.use("db");
  const root = db.collection("data/users/u_fake1").doc("jarvis");
  await root.collection("avisos").doc("s1-fin").set({
    estado: "revisar",
    titulo: "Topple-Town",
    texto: "Nivel 3 listo",
    creadoEn: new Date().toISOString(),
  });
  await root.collection("avisos").doc("vacio").set({ estado: "termino" });
  await tick();
  assert.deepEqual(store.avisos.map((aviso) => aviso.id), ["s1-fin"]);
  const removed = await store.removeAviso("s1-fin");
  await tick();
  assert.equal(store.avisos.length, 0);
  await store.restoreAviso(removed);
  await tick();
  assert.equal(store.avisos[0].texto, "Nivel 3 listo");
  await root.collection("avisos").doc("s1-fin").delete();
  await root.collection("avisos").doc("vacio").delete();
});

test("instrucciones: ERA conoce los avisos del último día", () => {
  const now = new Date(2026, 11, 3, 10);
  const text = buildInstructions({
    mode: "general",
    tasks: [],
    memories: [],
    avisos: [
      { id: "a", estado: "necesita", titulo: "ERA Studio", texto: "¿Qué color?", enlace: "", creadoEn: now.getTime() - 10 * 60_000 },
      { id: "b", estado: "termino", titulo: "Viejo", texto: "", enlace: "", creadoEn: now.getTime() - 30 * 3_600_000 },
    ],
    now,
    actMode: "tools",
    persistent: true,
  });
  assert.ok(text.includes("- Te necesita · ERA Studio: ¿Qué color? (hace 10 min)"));
  assert.ok(!text.includes("Viejo"));
});

// ---------- Agenda ----------

test("agenda: fechas locales, horas limpias y meses de lunes a domingo", () => {
  assert.equal(agenda.dateKey(new Date(2026, 11, 5)), "2026-12-05");
  assert.equal(agenda.parseDateKey("2026-02-31"), null, "no existe");
  assert.equal(agenda.parseDateKey("5/12/2026"), null);
  assert.equal(agenda.dateKey(agenda.parseDateKey("2028-02-29")), "2028-02-29");
  assert.equal(agenda.cleanTime("9:05"), "09:05");
  assert.equal(agenda.cleanTime("24:00"), "");
  assert.equal(agenda.cleanTime("9:5"), "");
  // Diciembre de 2026 empieza en martes: la primera fila trae el 30 de noviembre.
  const december = agenda.monthGrid(2026, 11);
  assert.equal(december[0][0].key, "2026-11-30");
  assert.equal(december[0][0].inMonth, false);
  assert.equal(december[0][1].key, "2026-12-01");
  assert.ok(december.every((week) => week.length === 7));
  assert.equal(december.flat().filter((day) => day.inMonth).length, 31);
  // Febrero de 2027 empieza en lunes y cabe justo en 4 semanas.
  assert.equal(agenda.monthGrid(2027, 1).length, 4);
  for (let month = 0; month < 12; month++) {
    const weeks = agenda.monthGrid(2026, month);
    assert.ok(weeks.length >= 4 && weeks.length <= 6);
    assert.ok(weeks.at(-1).some((day) => day.inMonth), "sin fila sobrante");
  }
});

test("agenda: cuándo es un evento, visto desde hoy", () => {
  const now = new Date(2026, 11, 3, 20, 0);
  assert.equal(agenda.eventWhen({ date: "2026-12-03", time: "17:30" }, now), "Hoy · 17:30");
  assert.equal(agenda.eventWhen({ date: "2026-12-04", time: "" }, now), "Mañana");
  assert.match(agenda.eventWhen({ date: "2026-12-05", time: "09:00" }, now), /^[A-ZÁÉÍÓÚ].*5.*dic.* · 09:00$/);
  // El 31 de diciembre, «mañana» es el 1 de enero.
  assert.equal(agenda.eventWhen({ date: "2027-01-01", time: "" }, new Date(2026, 11, 31, 23)), "Mañana");
});

test("agenda: ordena por día y hora y solo enseña los próximos días", () => {
  const events = [
    { id: "a", date: "2026-12-05", time: "", text: "Todo el día", createdAt: 1 },
    { id: "b", date: "2026-12-05", time: "09:00", text: "Dentista", createdAt: 2 },
    { id: "c", date: "2026-12-01", time: "", text: "Ayer", createdAt: 3 },
    { id: "d", date: "2027-01-30", time: "", text: "Lejos", createdAt: 4 },
  ];
  const next = agenda.upcomingEvents(events, new Date(2026, 11, 2), 14);
  assert.deepEqual(next.map((event) => event.id), ["b", "a"]);
  // El formato del día depende del motor (Node: «sáb 5 de dic»; Safari puede variar).
  assert.match(agenda.eventLabel(events[1]), /5 (de )?dic.*, 09:00 · Dentista$/);
  const odd = readEvent("x", { date: "2026-13-01", time: "7", text: "  hola   mundo " });
  assert.deepEqual([odd.date, odd.time, odd.text], ["", "", "hola mundo"]);
});

test("store de sesión: agenda con deshacer y en la copia completa", async () => {
  const store = createSessionStore();
  const event = await store.addEvent({ date: "2026-12-05", time: "17:00", text: "Dentista" });
  await store.addEvent({ date: "2026-12-04", text: "Entregar tarea" });
  assert.deepEqual(store.agenda.map((item) => item.text), ["Entregar tarea", "Dentista"]);
  await assert.rejects(() => store.addEvent({ date: "mañana", text: "x" }), StoreError);
  await assert.rejects(() => store.addEvent({ date: "2026-12-05", text: " " }), StoreError);
  const removed = await store.removeEvent(event.id);
  assert.equal(store.agenda.length, 1);
  await store.restoreEvent(removed);
  assert.equal(store.agenda.length, 2);
  await store.setDeskVersion(2);
  const copy = createSessionStore();
  copy.replace({ tasks: [], memories: [], ...store.snapshot() });
  assert.equal(copy.agenda.length, 2);
  assert.equal(copy.deskVersion, 2);
});

test("store con db: la agenda vive en data/users/<id>/jarvis/agenda", async () => {
  const store = await createStore(() => {});
  await tick();
  const event = await store.addEvent({ date: "2026-12-05", time: "9:30", text: "Ensayo" });
  await store.setDeskVersion(2);
  await tick();
  assert.equal(store.agenda[0].time, "09:30");
  assert.equal(store.deskVersion, 2);
  const db = await globalThis.claude.use("db");
  const root = db.collection("data/users/u_fake1").doc("jarvis");
  assert.equal((await root.collection("agenda").doc(event.id).get()).data().text, "Ensayo");
  assert.equal((await root.collection("estado").doc("escritorio").get()).data().version, 2);
  await store.removeEvent(event.id);
  await tick();
  assert.equal(store.agenda.length, 0);
  await root.collection("estado").doc("escritorio").delete();
});

test("runner y marcadores: agendar valida fecha y hora y se puede deshacer", async () => {
  const store = createSessionStore();
  const actions = [];
  const runner = createRunner({
    actions: store,
    tasks: [],
    memories: [],
    agenda: store.agenda,
    onAction: (action) => actions.push(action),
  });
  assert.match(await runner.schedule("2026-12-05", "17:00", "Dentista"), /^Agendado: .*17:00 · Dentista\.$/);
  assert.equal(actions.at(-1).undo.kind, "event-added");
  await assert.rejects(() => runner.schedule("el viernes", "", "x"), /no es válida/);
  await assert.rejects(() => runner.schedule("2026-12-05", "5pm", "x"), /hora/);
  const { visible, commands } = splitMarkers(
    "Listo.\n[[agenda: 2026-12-06 | Partido]]\n[[agenda: 2026-12-07 08:15 | Examen | de mate]]",
  );
  assert.equal(visible, "Listo.");
  await runMarkers(commands, runner);
  const texts = store.agenda.map((event) => `${event.date} ${event.time} ${event.text}`);
  assert.deepEqual(texts, [
    "2026-12-05 17:00 Dentista",
    "2026-12-06  Partido",
    "2026-12-07 08:15 Examen | de mate",
  ]);
});

test("instrucciones: llevan la fecha de hoy y la agenda de los próximos días", () => {
  const text = buildInstructions({
    mode: "general",
    tasks: [],
    memories: [],
    agenda: [{ id: "a", date: "2026-12-05", time: "17:00", text: "Dentista", createdAt: 1 }],
    now: new Date(2026, 11, 2, 10),
    actMode: "markers",
    persistent: true,
  });
  assert.ok(text.includes("hoy es 2026-12-02"));
  assert.match(text, /5 (de )?dic, 17:00 · Dentista/);
  assert.ok(text.includes("[[agenda: AAAA-MM-DD HH:MM | texto del evento]]"));
  const empty = buildInstructions({
    mode: "general",
    tasks: [],
    memories: [],
    now: new Date(2026, 11, 2, 10),
    actMode: "tools",
    persistent: true,
  });
  assert.ok(empty.includes("Nada agendado."));
  assert.ok(empty.includes("agendar eventos"));
});

// ---------- Conectores (Claude Code y Spotify) ----------

const SESSIONS = {
  ccr: {
    data: [
      {
        id: "session_old1",
        title: "Born to Rally: derrape",
        status_bucket: "working",
        updated_at: "2026-12-02T10:00:00Z",
      },
      {
        id: "session_new2",
        title: "ERA: agenda",
        status_bucket: "SESSION_STATUS_BUCKET_BLOCKED",
        post_turn_summary: { recent_action: "Pregunta qué color usar" },
        updated_at: "2026-12-02T11:00:00Z",
      },
      { id: "no-es-sesion", title: "x" },
      { id: "session_raro3", status_bucket: "inventado", updated_at: "basura" },
    ],
  },
};

test("conectores: lee las sesiones de Claude Code sin confiar en la forma", () => {
  const sessions = connectors.readSessions(SESSIONS);
  assert.deepEqual(
    sessions.map((session) => [session.id, session.state]),
    [
      ["session_new2", "blocked"],
      ["session_old1", "working"],
      ["session_raro3", "unknown"],
    ],
  );
  assert.equal(sessions[0].action, "Pregunta qué color usar");
  assert.equal(sessions[2].title, "Sesión sin título");
  assert.deepEqual(connectors.readSessions(null), []);
  assert.deepEqual(connectors.readSessions({ data: "no" }), []);
  assert.equal(connectors.sessionUrl("session_new2"), "https://claude.ai/code/session_new2");
  assert.equal(connectors.sessionUrl("javascript:alert(1)"), "");
});

test("conectores: solo avisa cuando una sesión cambia a un estado que pide atención", () => {
  const first = connectors.readSessions(SESSIONS);
  assert.deepEqual(connectors.sessionAlerts(null, first), [], "la primera lectura no avisa");
  const seen = new Map(first.map((session) => [session.id, session.state]));
  assert.deepEqual(connectors.sessionAlerts(seen, first), [], "sin cambios no avisa");
  const later = first.map((session) =>
    session.id === "session_old1" ? { ...session, state: "completed" } : session,
  );
  later.push({ id: "session_nueva9", title: "Nueva", state: "failed", action: "", updatedAt: 0 });
  const alerts = connectors.sessionAlerts(seen, later);
  assert.deepEqual(alerts.map((session) => session.id), ["session_old1"]);
  assert.equal(connectors.alertText(alerts[0]), "Claude Code terminó: Born to Rally: derrape");
});

test("conectores: qué suena en Spotify y mensajes de error en español", () => {
  const now = connectors.readNowPlaying({
    payload: {
      item: {
        name: "Canción",
        artists: [{ name: "Uno" }, { name: "Dos" }],
        uri: "spotify:track:abc123",
        external_urls: { spotify: "https://open.spotify.com/track/abc123" },
      },
    },
  });
  assert.deepEqual(
    [now.title, now.artist, now.uri, now.url],
    ["Canción", "Uno, Dos", "spotify:track:abc123", "https://open.spotify.com/track/abc123"],
  );
  const text = connectors.readNowPlaying({
    content: [{ type: "text", text: "Nothing   is playing" }],
  });
  assert.deepEqual([text.title, text.uri, text.text], ["", "", "Nothing is playing"]);
  // Lo que respondió de verdad en el iPhone sin nada sonando: {}.
  const empty = connectors.readNowPlaying({ content: [{ type: "text", text: "{}" }], payload: {} });
  assert.deepEqual([empty.title, empty.text, empty.raw], ["", "", "{}"]);
  const paused = connectors.readNowPlaying({
    payload: { is_playing: false, item: { name: "Pausada", artists: [{ name: "X" }] } },
  });
  assert.deepEqual([paused.title, paused.paused], ["Pausada", true]);
  // Si el dato viene en otro bloque de texto, también se encuentra.
  const second = connectors.readNowPlaying({
    payload: {},
    content: [
      { type: "text", text: "{}" },
      { type: "text", text: '{"item":{"name":"Otra","uri":"spotify:track:zz9"}}' },
    ],
  });
  assert.deepEqual([second.title, second.uri, second.text], ["Otra", "spotify:track:zz9", ""]);
  // Forma real vista en el iPhone (datos inventados): currently_playing_entity
  // con creators. Se prueba con «name» y con otra clave que termina en name.
  for (const key of ["name", "entity_name"]) {
    const entity = connectors.readNowPlaying({
      payload: {
        currently_playing_entity: {
          uri: "spotify:track:Abc123",
          entity_type: "track",
          [key]: "Tema de prueba",
          creators: [{ name: "Artista A", uri: "spotify:artist:Zz1" }, { name: "Artista B" }],
        },
      },
    });
    assert.deepEqual(
      [entity.title, entity.artist, entity.uri, entity.url, entity.text],
      [
        "Tema de prueba",
        "Artista A, Artista B",
        "spotify:track:Abc123",
        "https://open.spotify.com/track/Abc123",
        "",
      ],
    );
  }
  assert.match(connectors.connectorMessage({ code: "needs_reauth" }, "Spotify"), /Vuelve a conectar Spotify/);
  assert.match(
    connectors.connectorMessage({ code: "server_not_connected" }, connectors.CLAUDE_CODE),
    /Agrega Claude Code/,
  );
  assert.match(connectors.connectorMessage({}, "Spotify"), /No pude hablar con Spotify/);
  assert.match(
    connectors.connectorMessage({ code: "upstream_error", retryable: true }, "Spotify"),
    /no alcanzó a preguntarte/,
  );
  assert.match(connectors.connectorMessage({ code: "bad_request" }, "Spotify"), /Safari/);
});

test("conectores: el detalle dice el código exacto o que falló ERA", () => {
  assert.equal(connectors.errorDetail({ code: "bad_request" }), "Código: bad_request");
  assert.equal(
    connectors.errorDetail({ code: "upstream_error", retryable: true }),
    "Código: upstream_error · se puede reintentar",
  );
  assert.equal(
    connectors.errorDetail(new TypeError("x is undefined")),
    "Error de ERA: TypeError: x is undefined",
  );
  assert.equal(connectors.errorDetail("raro"), "Error sin código: raro");
  assert.equal(connectors.connectorFix({ code: "approval_required" }), "connect");
  assert.equal(connectors.connectorFix({ code: "not_in_manifest" }), "manage");
  assert.equal(connectors.connectorFix({ code: "needs_reauth" }), "");
});

// ---------- Conexión con Claude (visor simulado) ----------

function ask(backend, store, text, extra = {}) {
  const seen = [];
  const actions = [];
  const promise = backend.ask({
    mode: "general",
    turns: [{ role: "user", content: text }],
    tasks: store.tasks,
    memories: store.memories,
    persistent: store.persistent,
    actions: store,
    onText: (shown) => seen.push(shown),
    onAction: (action) => actions.push(action),
    ...extra,
  });
  return { promise, seen, actions };
}

test("backend: con herramientas crea la tarea y el texto llega en streaming", async () => {
  const backend = await createBackend();
  const store = createSessionStore();
  assert.equal(backend.mode, "cloud");
  assert.equal(backend.acts, "tools");
  const { promise, seen, actions } = ask(
    backend,
    store,
    "anota comprar cartulina",
  );
  const { text } = await promise;
  assert.equal(store.tasks[0].text, "comprar cartulina");
  assert.equal(actions[0].label, "Tarea creada: comprar cartulina");
  assert.ok(seen.length > 1);
  assert.equal(seen.at(-1), text);
  const call = globalThis.__fakeCalls.sample.at(-1);
  assert.equal(call.modelTier, "quick");
  assert.equal(call.cache, false);
  // Tareas (3), recuerdos (2), ideas (2), proyectos (1) y agenda (1).
  assert.equal(call.tools.length, 9);
});

test("backend: Escuela y Juegos piden el modelo que piensa", async () => {
  const backend = await createBackend();
  const store = createSessionStore();
  await ask(backend, store, "explícame fracciones", { mode: "escuela" })
    .promise;
  assert.equal(globalThis.__fakeCalls.sample.at(-1).modelTier, "default");
});

test("backend: errores con mensaje para Emilio y detener conserva lo escrito", async () => {
  const backend = await createBackend();
  const store = createSessionStore();
  await assert.rejects(
    () => ask(backend, store, "esto falla").promise,
    (error) =>
      error instanceof AskError &&
      error.code === "upstream_error" &&
      !error.cancelled,
  );
  const refused = await ask(backend, store, "algo prohibido").promise.catch(
    (error) => error,
  );
  assert.equal(refused.code, "refused");
  assert.equal(refused.partial, undefined);

  const controller = new AbortController();
  const { promise, seen } = ask(backend, store, "dame código", {
    signal: controller.signal,
  });
  while (seen.length < 3) await tick(2);
  controller.abort();
  const stopped = await promise.catch((error) => error);
  assert.equal(stopped.cancelled, true);
  assert.equal(stopped.partial, seen.at(-1));
});

test("backend: sin herramientas usa marcadores y no los enseña", async () => {
  globalThis.__JARVIS_FAKE__.tools = false;
  const previous = globalThis.claude;
  // El segundo visor también cambia el registro de llamadas: se devuelven
  // los dos al terminar, para que las pruebas siguientes lean el correcto.
  const previousCalls = globalThis.__fakeCalls;
  await import("./fake-claude.js?sin-herramientas");
  try {
    const backend = await createBackend();
    const store = createSessionStore();
    assert.equal(backend.acts, "markers");
    const { promise, seen, actions } = ask(
      backend,
      store,
      "anota estudiar mate",
    );
    const { text } = await promise;
    assert.equal(store.tasks[0].text, "estudiar mate");
    assert.equal(actions[0].label, "Tarea creada: estudiar mate");
    assert.ok(seen.every((shown) => !shown.includes("[[")));
    assert.ok(!text.includes("[["));
    assert.equal(globalThis.__fakeCalls.sample.at(-1).tools, null);
  } finally {
    globalThis.claude = previous;
    globalThis.__fakeCalls = previousCalls;
    globalThis.__JARVIS_FAKE__.tools = true;
  }
});

test("backend: sin visor queda en modo demo y entiende órdenes simples", async () => {
  const previous = globalThis.claude;
  delete globalThis.claude;
  try {
    const backend = await createBackend();
    const store = createSessionStore();
    assert.equal(backend.mode, "demo");
    const { text } = await ask(backend, store, "anota comprar cartulina")
      .promise;
    assert.equal(store.tasks[0].text, "comprar cartulina");
    assert.match(text, /Anotado/);
    const other = await ask(backend, store, "hola").promise;
    assert.match(other.text, /modo demo/);
  } finally {
    globalThis.claude = previous;
  }
});

// ---------- Textos de estado y conversación guardada ----------

test("estado: saludo por hora, resumen y avisos", () => {
  assert.equal(
    greeting(new Date("2026-11-15T08:00:00")),
    "Buenos días, Emilio",
  );
  assert.equal(
    greeting(new Date("2026-11-15T15:00:00")),
    "Buenas tardes, Emilio",
  );
  assert.equal(
    greeting(new Date("2026-11-15T23:00:00")),
    "Buenas noches, Emilio",
  );
  assert.equal(telemetry(null), "Conectando con tu memoria…");
  assert.equal(
    telemetry({ tasks: [{ done: false }, { done: true }], memories: [{}] }),
    "1 pendiente · 1 recuerdo",
  );
  assert.equal(
    telemetry({ tasks: [], memories: [] }),
    "Sin pendientes · sin recuerdos",
  );
  assert.equal(statusText({ phase: "idle", backend: null }), "conectando…");
  assert.equal(
    statusText({ phase: "thinking", backend: { mode: "cloud" } }),
    "pensando…",
  );
  assert.equal(
    statusText({ phase: "idle", backend: { mode: "demo" } }),
    "modo demo",
  );
  const cloud = { mode: "cloud" };
  assert.equal(
    noticeFor({ backend: cloud, store: { persistent: true, sync: "ok" } }),
    null,
  );
  assert.match(
    noticeFor({ backend: { mode: "demo" }, store: { persistent: false } }).text,
    /Modo demo y sin memoria/,
  );
  assert.equal(
    noticeFor({ backend: cloud, store: { persistent: true, sync: "error" } })
      .action,
    "Reintentar",
  );
});

test("conversación guardada: valida lo que lee y descarta lo que falló", () => {
  const previous = globalThis.localStorage;
  const saved = new Map();
  globalThis.localStorage = {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  };
  try {
    writeChat("escuela", [
      { role: "user", content: "hola" },
      { role: "assistant", content: "", status: "error" },
      {
        role: "assistant",
        content: "respuesta",
        status: "done",
        actions: [{ label: "Tarea creada: x" }, { sinEtiqueta: true }],
      },
    ]);
    const back = readChat();
    assert.equal(back.mode, "escuela");
    assert.deepEqual(
      back.messages.map((message) => message.content),
      ["hola", "respuesta"],
    );
    assert.equal(back.messages[1].actions.length, 1);
    saved.set("jarvis:chat:v1", "{no es json");
    assert.equal(readChat(), null);
  } finally {
    globalThis.localStorage = previous;
  }
});

// ---------- Modo voz ----------

test("voz: el texto para decir no lleva símbolos, enlaces crudos ni código", () => {
  const said = speechText(
    [
      "## Título",
      "",
      "Usa **`requestAnimationFrame`** y mira [la guía](https://a.com/x).",
      "",
      "```js",
      "const a = 1;",
      "```",
      "",
      "- uno",
      "- dos",
      "",
      "2 * 3 = 6 y https://itch.io/dashboard",
    ].join("\n"),
  );
  assert.ok(!/[#*`[\]]/.test(said));
  assert.ok(said.includes("Usa requestAnimationFrame y mira la guía."));
  assert.ok(said.includes("(bloque de código)"));
  assert.ok(!said.includes("const a"));
  assert.ok(said.includes("2 por 3 = 6 y enlace"));
});

test("voz: en streaming solo se dicen frases completas y lo dicho no cambia", () => {
  assert.deepEqual(speechChunks("Hola Emilio. Estoy pens", false), [
    "Hola Emilio.",
  ]);
  assert.deepEqual(speechChunks("Hola Emilio. Estoy pensando.", true), [
    "Hola Emilio.",
    "Estoy pensando.",
  ]);
  const early = speechChunks("Paso uno: abre el archivo.\nPaso dos", false);
  const late = speechChunks("Paso uno: abre el archivo.\nPaso dos: guarda.");
  assert.deepEqual(early, ["Paso uno:", "abre el archivo."]);
  assert.deepEqual(late.slice(0, early.length), early);
  // Un bloque de código a medias no se lee ni cambia lo anterior.
  assert.deepEqual(speechChunks("Mira:\n```js\nconst a", false), ["Mira:"]);
  assert.deepEqual(speechChunks("Mira:\n```js\nconst a = 1;\n```\nListo."), [
    "Mira:",
    "(bloque de código)",
    "Listo.",
  ]);
  // Las horas y los decimales no cortan la frase.
  assert.deepEqual(speechChunks("Nos vemos a las 8:30 con 3.5 puntos."), [
    "Nos vemos a las 8:30 con 3.5 puntos.",
  ]);
});

test("voz: las frases largas se parten y nada queda vacío", () => {
  const chunks = speechChunks(`${"palabra ".repeat(120)}fin. --- ✓`);
  assert.ok(chunks.length > 3);
  assert.ok(
    chunks.every((chunk) => chunk.length <= 240 && /\p{L}/u.test(chunk)),
  );
});

test("voz: lo dictado se une a lo escrito sin pegar ni duplicar espacios", () => {
  assert.equal(glue("", " hola"), "hola");
  assert.equal(glue("Jarvis,", " anota esto"), "Jarvis, anota esto");
  assert.equal(glue("hola", "mundo"), "hola mundo");
  assert.equal(glue("hola ", "mundo"), "hola mundo");
  assert.equal(glue("hola", ""), "hola");
});

test("instrucciones: una respuesta hablada pide frases cortas y sin código", () => {
  const base = {
    mode: "general",
    tasks: [],
    memories: [],
    now: NOW,
    actMode: "tools",
    persistent: true,
  };
  assert.ok(!buildInstructions(base).includes("leer en voz alta"));
  assert.ok(
    buildInstructions({ ...base, spoken: true }).includes("leer en voz alta"),
  );
});

// ---------- La voz del copiloto de Born to Rally ----------

const DEVICE_VOICES = [
  { lang: "en-US", name: "Samantha" },
  { lang: "es-MX", name: "Paulina" },
  { lang: "es-ES", name: "Mónica" },
  { lang: "es-MX", name: "Juan" },
  { lang: "es-ES", name: "Jorge" },
  { lang: "es-ES", name: "Abuelo", voiceURI: "com.apple.voice.Grandpa" },
  { lang: "es-ES", name: "Jorge" },
];

test("voz: elige como el copiloto, hombre y de España primero, sin voces de broma", () => {
  const ranked = rankVoices(DEVICE_VOICES).map((voice) => voice.name);
  assert.deepEqual(ranked, ["Jorge", "Mónica", "Juan", "Paulina"]);
  // Mismos pesos que en el juego.
  assert.equal(scoreVoice({ lang: "es-ES", name: "Jorge" }), 62);
  assert.equal(scoreVoice({ lang: "es-MX", name: "Paulina" }), 12);
});

test("voz: una voz mejorada del dispositivo gana a la normal", () => {
  const ranked = rankVoices([
    { lang: "es-ES", name: "Jorge" },
    { lang: "es-MX", name: "Juan (mejorada)" },
    { lang: "es-ES", name: "Eloquence Jorge" },
  ]);
  assert.deepEqual(
    ranked.map((voice) => voice.name),
    ["Jorge", "Juan (mejorada)", "Eloquence Jorge"],
  );
  assert.equal(scoreVoice(ranked[1]), 12 + 25 + 22);
});

test("voz: el nombre del selector es corto y marca hombre y calidad", () => {
  assert.equal(voiceLabel({ lang: "es-ES", name: "Jorge" }), "Jorge · ES ♂");
  assert.equal(
    voiceLabel({ lang: "es-MX", name: "Juan (mejorada)" }),
    "Juan · MX ♂ ★",
  );
  assert.equal(
    voiceLabel({
      lang: "es-ES",
      name: "Microsoft Elvira Online (Natural) - Spanish (Spain)",
    }),
    "Elvira · ES ★",
  );
});

test("voz: no se reenvía lo que el dictado del teclado vuelve a escribir", () => {
  const sent = ["qué tengo pendiente", "anota comprar leche"];
  assert.equal(
    withoutSent("Qué tengo pendiente. Anota comprar leche y pan", sent),
    "y pan",
  );
  assert.equal(
    withoutSent("anota comprar leche, ¿y mañana?", sent),
    "¿y mañana?",
  );
  assert.equal(
    withoutSent("  otra cosa distinta ", sent),
    "otra cosa distinta",
  );
  // Repetir la misma frase tal cual es un mensaje nuevo, no texto viejo.
  assert.equal(withoutSent("anota comprar leche", sent), "anota comprar leche");
  assert.equal(withoutSent("hola", []), "hola");
});

test("manos libres: solo cuenta lo que viene después de «Jarvis»", () => {
  assert.equal(
    afterWakeWord("Jarvis, qué tengo pendiente"),
    "qué tengo pendiente",
  );
  assert.equal(afterWakeWord("oye jarvis anota leche"), "anota leche");
  assert.equal(afterWakeWord("Yarvis ¿qué hora es?"), "qué hora es?");
  assert.equal(afterWakeWord("Jarbis."), "");
  assert.equal(afterWakeWord("hola a todos"), null);
  assert.equal(afterWakeWord("jarvisito"), null);
});

// ---------- PDF y fotos ----------

test("pdf: el texto pasa a WinAnsi con acentos; lo que no cabe, «?»; emoji fuera", () => {
  assert.deepEqual(pdf.winAnsi("¿Año?"), [0xbf, 0x41, 0xf1, 0x6f, 0x3f]);
  assert.deepEqual(pdf.winAnsi("“hola” — …"), [0x93, 104, 111, 108, 97, 0x94, 32, 0x97, 32, 0x85]);
  assert.deepEqual(pdf.winAnsi("ok 🚀"), [111, 107, 32]);
  assert.deepEqual(pdf.winAnsi("ж"), [63]);
  // Matemáticas: lo que WinAnsi no tiene se escribe con letras.
  const text = (value) => String.fromCharCode(...pdf.winAnsi(value));
  assert.equal(text("√9 = 3"), "raíz 9 = 3");
  assert.equal(text("2πr, x ≤ 5, a ≠ b, x⁴, H₂O"), "2pir, x <= 5, a =/= b, x^4, H_2O");
  assert.deepEqual(pdf.winAnsi("²½×÷±°"), [0xb2, 0xbd, 0xd7, 0xf7, 0xb1, 0xb0], "estos sí existen");
  // Medidas de Helvetica: «M» = 833 milésimas.
  assert.equal(pdf.textWidth(pdf.winAnsi("M"), "regular", 10), 8.33);
});

test("pdf: los renglones nunca pasan del ancho, ni con palabras larguísimas", () => {
  const runs = pdf.inlineRuns(
    "Para sumar **fracciones** con distinto denominador usa `mcm(2, 3)`; y unapalabraexageradamentelargaquenocabeenningunrenglonporquesigueysigue.",
  );
  assert.deepEqual(runs.map((run) => run.font), ["regular", "bold", "regular", "mono", "regular"]);
  const lines = pdf.wrapRuns(runs, 11, 180);
  assert.ok(lines.length > 3);
  for (const line of lines) {
    const width = line.reduce((sum, part) => sum + pdf.textWidth(part.codes, part.font, 11), 0);
    assert.ok(width <= 180.01, `renglón de ${width}`);
  }
});

test("pdf: entiende el Markdown de ERA", () => {
  const blocks = pdf.markdownBlocks(
    "# Título\n\nUn párrafo\nen dos líneas.\n\n- uno\n  - dos\n1. tres\n\n```js\nconst a = 1;\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n> cita\n\n---",
  );
  assert.deepEqual(
    blocks.map((block) => block.type),
    ["h", "p", "li", "li", "li", "code", "table", "quote", "hr"],
  );
  assert.equal(blocks[1].text, "Un párrafo en dos líneas.");
  assert.deepEqual([blocks[3].depth, blocks[4].marker], [1, "1."]);
  assert.deepEqual(blocks[6].rows, [["a", "b"], ["1", "2"]]);
});

// Lee el PDF como texto latino y comprueba que cada entrada de la tabla xref
// apunta justo a su objeto.
function checkPdf(bytes) {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  assert.ok(text.startsWith("%PDF-1.4\n"));
  assert.ok(text.endsWith("%%EOF\n"));
  const start = Number(text.match(/startxref\n(\d+)\n%%EOF\n$/)[1]);
  assert.ok(text.slice(start).startsWith("xref\n"));
  const entries = [...text.slice(start).matchAll(/^(\d{10}) 00000 n $/gm)].map((found) => Number(found[1]));
  entries.forEach((offset, index) => assert.ok(text.slice(offset).startsWith(`${index + 1} 0 obj`), `objeto ${index + 1}`));
  return text;
}

test("pdf: archivo válido, con varias páginas si hace falta y las fotos dentro", () => {
  const long = Array.from({ length: 80 }, (_, i) => `${i + 1}. Paso número ${i + 1} de la explicación.`).join("\n");
  // Un JPEG mínimo de mentira basta: el PDF solo lo copia.
  const jpeg = { bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), width: 800, height: 600 };
  const text = checkPdf(
    pdf.buildPdf({ title: "Fracciones", question: "¿Cómo sumo?", markdown: long, images: [jpeg, jpeg], date: new Date(2026, 11, 3) }),
  );
  const pages = Number(text.match(/\/Type \/Pages \/Kids \[[^\]]+\] \/Count (\d+)/)[1]);
  assert.ok(pages >= 2, `${pages} páginas`);
  assert.equal(text.match(/\/Subtype \/Image/g).length, 2);
  // «á» va en octal dentro del PDF (\\341 en WinAnsi).
  assert.ok(text.includes(`p\\341gina 1 de ${pages}`));
  assert.ok(text.includes("(Fracciones)"));
  checkPdf(pdf.buildPdf({ title: "Sin nada", markdown: "" }));
  // El primer título de la respuesta, si es el del PDF, no se repite.
  const once = checkPdf(pdf.buildPdf({ title: "Suma", markdown: "# Suma\n\nTexto." }));
  assert.equal(once.match(/\(Suma\) Tj/g).length, 1);
});

// Un contexto 2D de mentira que apunta lo que se dibuja.
function recordingContext() {
  const calls = [];
  const context = { calls, font: "", fillStyle: "", strokeStyle: "", lineWidth: 1, fontKerning: "auto" };
  for (const name of ["save", "restore", "scale", "fillRect", "strokeRect", "beginPath", "moveTo", "lineTo", "stroke", "drawImage"])
    context[name] = (...args) => calls.push([name, ...args]);
  context.fillText = (text, x, y) => calls.push(["fillText", text, x, y, context.font, context.fillStyle]);
  return context;
}

test("pdf: la vista previa dibuja lo mismo que el archivo, en el mismo lugar", () => {
  const long = Array.from({ length: 70 }, (_, i) => `- Paso ${i + 1}: **suma** y simplifica «½»`).join("\n");
  const jpeg = { bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), width: 800, height: 600 };
  const options = { title: "Fracciones", question: "¿Cómo sumo?", markdown: `# Fracciones\n\n${long}\n\n\`\`\`\nx = 1\n\`\`\``, images: [jpeg], date: new Date(2026, 11, 3) };
  const layout = pdf.layoutPdf(options);
  // Mismo archivo que antes de separar el acomodo del dibujo.
  assert.deepEqual(pdf.pdfBytes(layout, options.images), pdf.buildPdf(options));
  assert.ok(layout.pages.length >= 2);
  assert.deepEqual(layout.images, [{ width: 800, height: 600 }]);

  const context = recordingContext();
  const photo = { name: "foto" };
  pdf.drawPdfPage(context, layout, 0, 2, [photo]);
  assert.deepEqual(context.calls[0], ["save"]);
  assert.deepEqual(context.calls[1], ["scale", 2, 2]);
  assert.deepEqual(context.calls[2], ["fillRect", 0, 0, layout.width, layout.height]); // papel blanco
  assert.equal(context.fontKerning, "none");
  // Cada texto del PDF sale en canvas en la misma x y con la y volteada.
  const texts = context.calls.filter((call) => call[0] === "fillText");
  const expected = layout.pages[0]
    .filter((op) => op.kind === "text")
    .flatMap((op) => op.runs.filter((run) => run.codes.length).map((run) => [pdf.winAnsiText(run.codes), run.x, layout.height - op.y]));
  assert.deepEqual(texts.map(([, text, x, y]) => [text, x, y]), expected);
  assert.ok(texts.some(([, text, , , font]) => text === "Fracciones" && font.startsWith("bold 19px")));
  assert.ok(texts.some(([, text]) => text === "página 1 de " + layout.pages.length));
  // La foto: en su lugar, con el borde de arriba volteado.
  const image = layout.pages[0].find((op) => op.kind === "image");
  assert.deepEqual(context.calls.find((call) => call[0] === "drawImage"), ["drawImage", photo, image.x, layout.height - image.y - image.h, image.w, image.h]);
  // Sin la foto (no se pudo abrir), su lugar en gris.
  const empty = recordingContext();
  pdf.drawPdfPage(empty, layout, 0, 1, []);
  assert.ok(!empty.calls.some((call) => call[0] === "drawImage"));
  assert.ok(empty.calls.some((call) => call[0] === "fillRect" && call[1] === image.x && call[3] === image.w));
  // Con una letra más ancha que Helvetica, cada trozo se encoge a su ancho
  // del PDF (si no, la negrita de al lado se le encima).
  const wide = recordingContext();
  wide.translate = (...args) => wide.calls.push(["translate", ...args]);
  wide.measureText = (label) => ({ width: label.length * 7 });
  pdf.drawPdfPage(wide, layout, 0, 1, [photo]);
  const titleAt = wide.calls.findIndex((call) => call[0] === "fillText" && call[1] === "Fracciones");
  const titleRun = layout.pages[0].find((op) => op.kind === "text" && pdf.winAnsiText(op.runs[0].codes) === "Fracciones");
  assert.deepEqual(wide.calls[titleAt - 2], ["translate", titleRun.runs[0].x, layout.height - titleRun.y]);
  const [, factor] = wide.calls[titleAt - 1];
  assert.ok(Math.abs(factor * 70 - pdf.textWidth(titleRun.runs[0].codes, "bold", 19)) < 1e-9);
  assert.deepEqual(wide.calls[titleAt].slice(2, 4), [0, 0]);
  // El código, en letra fija sobre su franja.
  const last = recordingContext();
  pdf.drawPdfPage(last, layout, layout.pages.length - 1, 1);
  assert.ok(last.calls.some((call) => call[0] === "fillText" && call[1] === "x = 1" && /Courier/.test(call[4])));
});

test("pdf: de WinAnsi de vuelta a texto (comillas, rayas, acentos)", () => {
  for (const sample of ["¿Año?", "“hola” — … €", "señal ½ °C", "Ñandú ü"])
    assert.equal(pdf.winAnsiText(pdf.winAnsi(sample)), sample);
});

test("pdf: título y nombre de archivo salen de la respuesta o de la pregunta", () => {
  assert.equal(pdf.pdfTitle("## Suma de *fracciones*\n\ntexto", "otra"), "Suma de fracciones");
  assert.equal(pdf.pdfTitle("sin título", "  ¿Cómo  sumo 1/2 + 1/3? "), "¿Cómo sumo 1/2 + 1/3?");
  assert.equal(pdf.pdfTitle("", ""), "Respuesta de ERA");
  assert.equal(pdf.pdfFilename("Tarea: 1/2 + 1/3?"), "ERA - Tarea 1 2 + 1 3.pdf");
  assert.equal(pdf.pdfFilename(""), "ERA - Respuesta.pdf");
});

test("fotos: la nota dice si van en este mensaje o fueron de antes", () => {
  assert.equal(imageNote(0, true), "");
  assert.equal(imageNote(1, true), "[Emilio te manda 1 foto con este mensaje.]");
  assert.equal(imageNote(3, false), "[En este mensaje Emilio mandó 3 fotos; ya no las puedes ver.]");
});

test("backend: las fotos viajan en options.images y se avisa si se rechazan", async () => {
  const backend = await createBackend();
  const store = createSessionStore();
  assert.deepEqual(backend.images.mediaTypes.includes("image/png"), true);
  const photo = new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" });
  const { promise } = ask(backend, store, "resuelve esto", { images: [photo] });
  const { text } = await promise;
  assert.match(text, /Veo tu foto/);
  const call = globalThis.__fakeCalls.sample.at(-1);
  assert.match(call.turns.at(-1).content, /resuelve esto/);
  assert.deepEqual([call.images, call.imageTypes], [1, ["image/png"]]);
  // En General (modelo rápido) una foto sube al modelo que piensa; sin foto, no.
  assert.equal(call.modelTier, "default");
  await ask(backend, store, "hola").promise;
  assert.equal(globalThis.__fakeCalls.sample.at(-1).modelTier, "quick");
});

test("instrucciones: tareas de escuela (mate, idiomas), buscar y archivos", () => {
  const text = buildInstructions({ mode: "escuela", tasks: [], memories: [], now: NOW, actMode: "tools", persistent: true });
  assert.match(text, /Matemáticas y física: cada paso en su propia línea/);
  assert.match(text, /Idiomas \(inglés u otro\)/);
  assert.match(text, /Examen de práctica: primero las preguntas/);
  // Fórmulas legibles (sin LaTeX) y lo que no puede hacer, dicho con honestidad.
  assert.match(text, /Fórmulas sin LaTeX \(nada de \$…\$ ni \\frac\)/);
  assert.match(text, /\[Buscar en Google\]\(https:\/\/www\.google\.com\/search\?q=/);
  assert.match(text, /no archivos \(PDF, Word, presentaciones\)/);
  assert.deepEqual(
    MODES.escuela.suggestions.map((item) => item.label),
    ["Explícame un tema…", "Hazme un examen de práctica…", "Corrige mi inglés…", "Guía de estudio en PDF…"],
  );
});

// ---------- Spotify (spotify.js) ----------

test("spotify: ERA Música vive en GitHub Pages (la dirección que va en Spotify)", () => {
  assert.equal(spotify.MUSIC_PAGE, "https://emiliosretama-beep.github.io/Rea/musica/");
  assert.equal(spotify.redirectUriFor(new URL(spotify.MUSIC_PAGE)), spotify.MUSIC_PAGE);
});

test("spotify: la búsqueda del conector se lee y solo enlaza open.spotify.com", () => {
  const payload = {
    entities: [
      {
        uri: "spotify:track:a1",
        name: "Canción A",
        creators: [{ name: "Uno" }, { name: "Dos" }],
        url: "https://open.spotify.com/track/a1?go=1",
        parent: { name: "Disco A" },
      },
      { uri: "spotify:artist:b2", name: "Artista B", url: "https://open.spotify.com/artist/b2" },
      { uri: "spotify:track:c3", name: "Sin enlace" },
      { uri: "spotify:track:d4", name: "Enlace raro", url: "javascript:alert(1)" },
    ],
  };
  const expected = [
    { title: "Canción A", artist: "Uno, Dos", album: "Disco A", kind: "Canción", url: "https://open.spotify.com/track/a1?go=1", uri: "spotify:track:a1" },
    { title: "Artista B", artist: "", album: "", kind: "Artista", url: "https://open.spotify.com/artist/b2", uri: "spotify:artist:b2" },
  ];
  assert.deepEqual(spotify.readSearch({ payload }), expected);
  // También si llega solo como texto.
  assert.deepEqual(spotify.readSearch({ content: [{ type: "text", text: JSON.stringify(payload) }] }), expected);
  assert.deepEqual(spotify.readSearch({ payload: "No results" }), []);
});

test("spotify: PKCE (verificador, reto del RFC 7636 y dirección de permiso)", async () => {
  const verifier = spotify.randomVerifier((bytes) => bytes.map((_, i) => i * 7));
  assert.equal(verifier.length, 64);
  assert.match(verifier, /^[A-Za-z0-9._~-]+$/);
  // Ejemplo oficial del RFC 7636 (apéndice B).
  assert.equal(
    await spotify.codeChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
    "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
  );
  const url = new URL(spotify.authorizeUrl({ clientId: "abc", redirectUri: "https://era.example/", challenge: "xyz", state: "s1" }));
  assert.equal(url.origin + url.pathname, "https://accounts.spotify.com/authorize");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    client_id: "abc",
    response_type: "code",
    redirect_uri: "https://era.example/",
    code_challenge_method: "S256",
    code_challenge: "xyz",
    scope: "user-read-currently-playing user-read-playback-state user-modify-playback-state",
    state: "s1",
  });
  assert.equal(spotify.redirectUriFor(new URL("https://era.example/app?code=1#x")), "https://era.example/app");
});

test("spotify: lo que suena, con la portada justa y el avance", () => {
  const playback = {
    is_playing: false,
    progress_ms: 65400,
    device: { name: "iPhone" },
    item: {
      name: "Canción",
      uri: "spotify:track:t1",
      duration_ms: 200000,
      artists: [{ name: "Uno" }],
      album: {
        name: "Disco",
        images: [
          { url: "https://i.scdn.co/image/640", width: 640 },
          { url: "https://i.scdn.co/image/300", width: 300 },
          { url: "https://i.scdn.co/image/64", width: 64 },
          { url: "https://otro.sitio/x", width: 280 },
        ],
      },
      external_urls: { spotify: "https://open.spotify.com/track/t1" },
    },
  };
  assert.deepEqual(spotify.readPlayback(playback), {
    title: "Canción",
    artist: "Uno",
    album: "Disco",
    cover: "https://i.scdn.co/image/300",
    url: "https://open.spotify.com/track/t1",
    uri: "spotify:track:t1",
    playing: false,
    progressMs: 65400,
    durationMs: 200000,
    device: "iPhone",
  });
  assert.equal(spotify.readPlayback(null), null);
  assert.equal(spotify.readPlayback({ is_playing: false }), null);
  assert.equal(spotify.playTime(65400), "1:05");
  assert.equal(spotify.playTime(760000), "12:40");
});

test("spotify: cada respuesta de Spotify trae su explicación", () => {
  assert.match(spotify.spotifyMessage(403, "PREMIUM_REQUIRED"), /Premium/);
  assert.match(spotify.spotifyMessage(403, "", "User not registered in the Developer Dashboard"), /User Management/);
  assert.match(spotify.spotifyMessage(404, "NO_ACTIVE_DEVICE"), /Abre Spotify/);
  assert.match(spotify.spotifyMessage(429), /esperar/);
  assert.match(spotify.spotifyMessage(401), /Conectar Spotify/);
});

// Un navegador de mentira para la sesión con la API.
function spotifySession({ search = "", saved = null, clock = 1_000_000, responses = [] } = {}) {
  const store = new Map(saved ? [["jarvis:spotify:v1", JSON.stringify(saved)]] : []);
  const calls = [];
  const queue = [...responses];
  const web = spotify.createSpotifyWeb({
    storage: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
    fetchImpl: async (url, init = {}) => {
      calls.push({ url, ...init });
      const next = queue.shift() ?? { status: 204 };
      return {
        status: next.status ?? 200,
        ok: (next.status ?? 200) < 300,
        json: async () => next.body,
        text: async () => (next.body === undefined ? "" : JSON.stringify(next.body)),
      };
    },
    now: () => clock,
    place: { origin: "https://era.example", pathname: "/", search },
    history: { replaceState: (...args) => calls.push({ replaced: args[2] }) },
    go: (url) => calls.push({ went: url }),
  });
  return { web, calls, store: () => JSON.parse(store.get("jarvis:spotify:v1") ?? "null") };
}

test("spotify: conectar con PKCE, renovar el token y repetir una vez si vence", async () => {
  // Client ID: 32 letras y números; otro valor no se guarda.
  const first = spotifySession();
  assert.equal(first.web.setClientId("no"), false);
  assert.equal(first.web.setClientId(" 0123456789abcdef0123456789ABCDEF "), true);
  await first.web.login();
  const pending = first.store().pending;
  const went = new URL(first.calls.find((call) => call.went).went);
  assert.equal(went.searchParams.get("state"), pending.state);
  assert.equal(went.searchParams.get("code_challenge"), await spotify.codeChallenge(pending.verifier));

  // De regreso: con otro «state» no se hace nada; con el bueno, token.
  const saved = first.store();
  const wrong = spotifySession({ saved, search: "?code=c1&state=otro" });
  assert.equal(await wrong.web.finishLogin(), null);
  const back = spotifySession({
    saved,
    search: `?code=c1&state=${pending.state}`,
    responses: [{ body: { access_token: "a1", refresh_token: "r1", expires_in: 3600 } }],
  });
  assert.equal(await back.web.finishLogin(), "connected");
  assert.equal(back.calls[0].replaced, "https://era.example/");
  assert.deepEqual(Object.fromEntries(new URLSearchParams(back.calls[1].body)), {
    grant_type: "authorization_code",
    code: "c1",
    redirect_uri: "https://era.example/",
    client_id: "0123456789abcdef0123456789ABCDEF", // tal cual se pegó, sin espacios
    code_verifier: pending.verifier,
  });
  assert.ok(back.web.connected);
  assert.equal(back.store().pending, undefined);

  // Token por vencer (menos de un minuto): se renueva antes de llamar.
  const later = spotifySession({
    saved: back.store(),
    clock: 1_000_000 + 3600_000 - 30_000,
    responses: [{ body: { access_token: "a2", expires_in: 3600 } }, { status: 204 }],
  });
  assert.equal(await later.web.player(), null, "204: no suena nada");
  assert.equal(new URLSearchParams(later.calls[0].body).get("grant_type"), "refresh_token");
  assert.equal(later.calls[1].headers.authorization, "Bearer a2");
  assert.equal(later.store().token.refresh, "r1", "se queda el refresh anterior");

  // 401 a media sesión: renueva y repite una sola vez.
  const retry = spotifySession({
    saved: back.store(),
    responses: [{ status: 401, body: { error: { status: 401 } } }, { body: { access_token: "a3", expires_in: 3600 } }, { status: 204 }],
  });
  await retry.web.control("next");
  assert.deepEqual(
    retry.calls.map((call) => `${call.method} ${call.url.replace(/\?.*/, "")}`),
    [
      "POST https://api.spotify.com/v1/me/player/next",
      "POST https://accounts.spotify.com/api/token",
      "POST https://api.spotify.com/v1/me/player/next",
    ],
  );

  // Premium: el error trae la explicación y no desconecta.
  const premium = spotifySession({
    saved: back.store(),
    responses: [{ status: 403, body: { error: { status: 403, message: "Premium required", reason: "PREMIUM_REQUIRED" } } }],
  });
  await assert.rejects(premium.web.control("pause"), (error) => /Premium/.test(error.message) && !error.reconnect);
  assert.ok(premium.web.connected);
  // Poner una canción manda su uri.
  const put = spotifySession({ saved: back.store(), responses: [{ status: 204 }] });
  await put.web.playUri("spotify:track:t9");
  assert.equal(put.calls[0].method, "PUT");
  assert.deepEqual(JSON.parse(put.calls[0].body), { uris: ["spotify:track:t9"] });
});

// ---------- Letras (letras.js, LRCLIB) ----------

test("letras: LRC a líneas con tiempo (varias marcas, metadatos fuera)", () => {
  const lines = letras.parseLrc("[ar: Alguien]\n[00:12.50] Uno\n[01:02.3][00:05.00] Coro\n[01:10]\nsin marca\n[02:00.123] Fin");
  assert.deepEqual(lines, [
    { at: 5000, text: "Coro" },
    { at: 12500, text: "Uno" },
    { at: 62300, text: "Coro" },
    { at: 70000, text: "" },
    { at: 120123, text: "Fin" },
  ]);
  assert.equal(letras.lineAt(lines, 0), -1, "antes de la primera");
  assert.equal(letras.lineAt(lines, 12500), 1);
  assert.equal(letras.lineAt(lines, 65000), 2);
  assert.equal(letras.lineAt(lines, 999999), 4);
  assert.deepEqual(letras.parseLrc(null), []);
});

test("letras: el título limpio y la letra que mejor cuadra", () => {
  assert.equal(letras.cleanTitle("Canción - Remastered 2011"), "Canción");
  assert.equal(letras.cleanTitle("BESOS (with Kidd Keo & Neelo)"), "BESOS");
  assert.equal(letras.cleanTitle("Algo (feat. Otro) [Live]"), "Algo [Live]");
  const plain = { duration: 201, plainLyrics: "a", syncedLyrics: null };
  const synced = { duration: 199, plainLyrics: "a", syncedLyrics: "[00:01.00] a" };
  const far = { duration: 260, plainLyrics: "x", syncedLyrics: "[00:01.00] x" };
  assert.equal(letras.pickLyrics([plain, far, synced], 200_000), synced, "la sincronizada con duración parecida");
  assert.equal(letras.pickLyrics([plain, far], 200_000), plain);
  assert.equal(letras.pickLyrics([far], 200_000), null, "otra versión (otra duración) no sirve");
  assert.deepEqual(letras.readLyrics({ instrumental: true }), { status: "instrumental" });
  assert.deepEqual(letras.readLyrics({ plainLyrics: " Hola\nAdiós ", syncedLyrics: null }), { status: "plain", text: "Hola\nAdiós" });
  assert.deepEqual(letras.readLyrics(null), { status: "missing" });
});

test("letras: busca exacto, luego por búsqueda, con caché y sin romperse", async () => {
  const calls = [];
  const replies = [
    { status: 404, body: { name: "TrackNotFound" } },
    { status: 200, body: [{ duration: 200, plainLyrics: "Letra", syncedLyrics: "[00:02.00] Letra" }] },
  ];
  const fetchImpl = async (url, init) => {
    calls.push({ url: new URL(url), client: init.headers["Lrclib-Client"] });
    const next = replies.shift() ?? { status: 500 };
    return { status: next.status, ok: next.status < 300, json: async () => next.body };
  };
  const finder = letras.createLyrics({ fetchImpl });
  const now = { title: "Canción - Remastered", artist: "Uno, Dos", album: "Disco", durationMs: 200_400, uri: "spotify:track:a" };
  assert.deepEqual(await finder.find(now), { status: "synced", lines: [{ at: 2000, text: "Letra" }] });
  assert.deepEqual(
    calls.map((call) => [call.url.pathname, Object.fromEntries(call.url.searchParams)]),
    [
      ["/api/get", { track_name: "Canción - Remastered", artist_name: "Uno", album_name: "Disco", duration: "200" }],
      ["/api/search", { track_name: "Canción", artist_name: "Uno" }],
    ],
  );
  assert.match(calls[0].client, /^ERA Musica/);
  await finder.find(now);
  assert.equal(calls.length, 2, "la segunda vez sale de la caché");
  // Un error de red no rompe nada y se puede reintentar.
  const broken = letras.createLyrics({ fetchImpl: async () => { throw new TypeError("offline"); } });
  const original = console.warn;
  console.warn = () => {};
  try {
    assert.deepEqual(await broken.find(now), { status: "error" });
  } finally {
    console.warn = original;
  }
  assert.deepEqual(await finder.find({}), { status: "missing" });
});
