// Prueba de humo de Jarvis en Chromium: recorre los flujos principales con el
// visor simulado y en modo demo, a varios tamaños, y guarda capturas.
//   npm run test:browser
// Variables: JARVIS_SHOTS (carpeta de capturas, por defecto tests/.shots) y
// JARVIS_FONTS (carpeta con las fuentes, ver harness.mjs).
// Lo que NO cubre: Safari real, la IA real ni la base de datos real de claude.ai.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";
import { launch, overflow, say, settled } from "./harness.mjs";

const shots =
  process.env.JARVIS_SHOTS ??
  fileURLToPath(new URL("./.shots/", import.meta.url));
await mkdir(shots, { recursive: true });

const browser = await launch();
const results = [];

// JARVIS_ONLY=pdf corre solo los escenarios cuyo nombre coincide.
const only = process.env.JARVIS_ONLY ? new RegExp(process.env.JARVIS_ONLY) : null;
async function scenario(name, options, run) {
  if (only && !only.test(name)) return;
  const { page, context, errors } = await browser.open(options);
  const shot = (file) => page.screenshot({ path: join(shots, `${file}.png`) });
  try {
    await run(page, shot);
    const { scroll, client } = await overflow(page);
    assert.ok(scroll <= client, `scroll horizontal: ${scroll} > ${client}`);
    assert.deepEqual(errors, [], "errores en consola");
    results.push(`ok    ${name}`);
  } catch (error) {
    await shot(`FALLO-${name}`).catch(() => {});
    results.push(`FALLO ${name}: ${error.message}`);
  } finally {
    await context.close();
  }
}

const text = (page, selector) => page.textContent(selector);
// Espera a que la línea de estado diga exactamente `value`.
const status = (page, value) =>
  page.waitForFunction(
    (wanted) => document.querySelector("#status").textContent === wanted,
    value,
  );
const online = (page) => status(page, "en línea");
const count = (page, selector) => page.locator(selector).count();
const lastCall = (page) =>
  page.evaluate(() => window.__fakeCalls.sample.at(-1));

// Lo visible dentro de la marca (núcleo, logo, insignia DEV, estado) contra
// el primer botón de la derecha: no se deben encimar.
const headerClash = (page) =>
  page.evaluate(() => {
    // Lo oculto solo a la vista (para el lector de pantalla: 1 px recortado)
    // no cuenta.
    const visible = (node) => {
      const box = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return (
        box.width > 1 &&
        box.height > 1 &&
        style.visibility !== "hidden" &&
        style.clipPath !== "inset(50%)"
      );
    };
    // De un SVG cuenta lo que se pinta (sus formas), no su caja: la del sol
    // escalado incluye zona transparente.
    const brand = [...document.querySelectorAll(".brand *")]
      .filter((node) => node.tagName.toLowerCase() !== "svg")
      .filter(visible);
    const tools = [...document.querySelectorAll(".top-actions > button")].filter(
      (node) => node.offsetParent !== null,
    );
    // Un texto que se desborda de su caja también cuenta (scrollWidth), pero
    // solo en elementos con texto propio: en un contenedor, scrollWidth
    // incluiría zonas transparentes de sus hijos.
    const ownText = (node) =>
      [...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim());
    const right = (node) => {
      const box = node.getBoundingClientRect();
      const spills = getComputedStyle(node).overflowX === "visible" && ownText(node);
      return box.left + Math.max(box.width, spills ? node.scrollWidth : 0);
    };
    return {
      brandRight: Math.max(...brand.map(right)),
      firstTool: Math.min(...tools.map((node) => node.getBoundingClientRect().left)),
      lastTool: Math.max(...tools.map((node) => node.getBoundingClientRect().right)),
    };
  });

// Tamaño mínimo de los controles táctiles visibles.
function smallTargets(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("button, input[type=text], textarea")]
      .filter((node) => node.offsetParent !== null)
      .map((node) => ({ node, box: node.getBoundingClientRect() }))
      .filter(({ box }) => box.height < 40 || box.width < 40)
      .map(
        ({ node, box }) =>
          `${node.id || node.className || node.textContent}: ${Math.round(box.width)}x${Math.round(box.height)}`,
      ),
  );
}

const PHONE = { width: 390, height: 844, mobile: true, scale: 2 };
const SMALL = { width: 360, height: 640, mobile: true, scale: 2 };

await scenario("demo-360", SMALL, async (page, shot) => {
  assert.equal(await text(page, "#status"), "modo demo");
  assert.ok(await page.isVisible("#notice"));
  // En teléfono el micrófono siempre está: sin dictation usa el del teclado.
  assert.ok(await page.isVisible("#mic"));
  assert.deepEqual(await smallTargets(page), []);
  await shot("01-demo-inicio-360");
  await say(page, "anota comprar cartulina");
  await settled(page);
  assert.match(await text(page, ".msg--assistant .md"), /Anotado/);
  assert.equal(await text(page, "#taskCount"), "1");
  await page.click("#openTasks");
  assert.equal(await count(page, "#taskList .row"), 1);
  assert.ok(await page.evaluate(() => document.querySelector("#shell").inert));
  await shot("02-demo-tareas-360");
  await page.keyboard.press("Escape");
  assert.equal(await page.getAttribute("#app", "data-panel"), "");
  await page.click("#noticeButton");
  assert.ok(await page.isHidden("#notice"));
});

await scenario("chat-390", { ...PHONE, fake: {} }, async (page, shot) => {
  await page.waitForFunction(
    () => document.querySelector("#status").textContent === "en línea",
  );
  assert.ok(await page.isHidden("#notice"));
  assert.deepEqual(await smallTargets(page), []);
  await shot("03-inicio-390");

  await say(page, "anota estudiar mate para mañana");
  await page.waitForTimeout(250);
  assert.equal(await page.getAttribute("#app", "data-core"), "thinking");
  assert.equal(await text(page, "#status"), "pensando…");
  await shot("04-pensando-390");
  await page.waitForFunction(
    () => document.querySelector("#app").dataset.core === "speaking",
  );
  assert.equal(await text(page, "#status"), "respondiendo…");
  await settled(page);
  assert.equal(await page.getAttribute("#app", "data-core"), "idle");
  assert.match(
    await text(page, ".act"),
    /Tarea creada: estudiar mate para mañana/,
  );
  assert.equal(await text(page, "#taskCount"), "1");
  assert.equal((await lastCall(page)).modelTier, "quick");
  assert.equal((await lastCall(page)).turns[0].role, "user");

  await say(page, "dame código para mover al jugador");
  await settled(page);
  assert.equal(await count(page, ".code pre"), 1);
  assert.deepEqual(await smallTargets(page), []);
  await shot("05-codigo-390");
  // El historial viaja completo y termina en el mensaje nuevo.
  const call = await lastCall(page);
  assert.equal(call.turns.length, 4);
  assert.equal(call.turns.at(-1).content, "dame código para mover al jugador");

  // Modos: cambia el modelo y deja una marca en la conversación.
  await page.click('#modes [data-mode="escuela"]');
  assert.match(await text(page, ".msg--mode"), /Modo Escuela/);
  await page.waitForTimeout(400); // que termine la animación de las sugerencias
  await shot("50-escuela-390");
  await say(page, "explícame fracciones");
  await settled(page);
  assert.equal((await lastCall(page)).modelTier, "default");
  assert.match((await lastCall(page)).turns[0].content, /Modo actual: Escuela/);

  // Detener a media respuesta conserva lo escrito.
  await say(page, "más código por favor");
  await page.waitForFunction(
    () => document.querySelector("#status").textContent === "respondiendo…",
  );
  await page.click("#send");
  await settled(page);
  assert.match(
    await text(page, ".msg--assistant:last-child .msg-note"),
    /Detenido/,
  );

  // Un error se explica y ofrece reintentar.
  await say(page, "esto falla");
  await settled(page);
  assert.match(
    await text(page, ".msg--assistant:last-child .msg-note"),
    /Se cortó la conexión/,
  );
  assert.equal(
    await count(page, '.msg--assistant:last-child [data-act="retry"]'),
    1,
  );
  await shot("06-error-390");

  // La conversación y el modo sobreviven a recargar la página.
  await page.reload();
  await page.waitForFunction(
    () => document.querySelector("#status").textContent === "en línea",
  );
  assert.equal(await page.getAttribute("#app", "data-view"), "chat");
  assert.equal(
    await page.getAttribute('#modes [data-mode="escuela"]', "aria-pressed"),
    "true",
  );
  assert.ok((await count(page, ".msg--user")) >= 4);

  // Nueva conversación, con deshacer.
  await page.click("#newChat");
  assert.equal(await page.getAttribute("#app", "data-view"), "empty");
  await page.click("#toast button");
  assert.equal(await page.getAttribute("#app", "data-view"), "chat");
});

await scenario(
  "tareas-memoria-390",
  { ...PHONE, fake: {} },
  async (page, shot) => {
    await page.waitForFunction(
      () => document.querySelector("#status").textContent === "en línea",
    );
    await page.click("#openTasks");
    for (const task of [
      "Estudiar mate",
      "Subir build a itch.io",
      "Comprar cartulina",
    ]) {
      await page.fill("#taskInput", task);
      await page.click("#taskForm button");
      await page.waitForFunction(
        (label) =>
          document.querySelector("#taskList").textContent.includes(label),
        task,
      );
    }
    // Por texto y no por posición: al completarse, la tarea baja al final.
    await page
      .locator("#taskList .row", { hasText: "Subir build" })
      .locator("input")
      .click();
    await page.waitForFunction(
      () => document.querySelectorAll("#taskList .row--done").length === 1,
    );
    assert.equal(await text(page, "#taskTotal"), "2 pendientes · 1 hecha");
    // La hecha baja al final.
    assert.match(await text(page, "#taskList .row:last-child"), /Subir build/);
    assert.deepEqual(await smallTargets(page), []);
    await shot("07-tareas-390");

    await page.click("#taskList .row:first-child .row-del");
    await page.waitForFunction(
      () => document.querySelectorAll("#taskList .row").length === 2,
    );
    await page.waitForSelector("#toast:not([hidden])");
    assert.match(await text(page, "#toast"), /Tarea borrada/);
    await page.click("#toast button");
    await page.waitForFunction(
      () => document.querySelectorAll("#taskList .row").length === 3,
    );

    await page.click('#side [data-pane="memory"]');
    await page.fill("#memoryInput", "Mi examen de física es el viernes");
    await page.click("#memoryForm button");
    await page.waitForFunction(
      () => document.querySelectorAll("#memoryList .row").length === 1,
    );
    await shot("08-memoria-390");
    await page.click("#closeSide");

    // Jarvis ve la lista numerada y actúa sobre ella.
    assert.equal(await text(page, "#telemetry"), "2 pendientes · 1 recuerdo");
    await say(page, "ya hice la tarea 1");
    await settled(page);
    assert.match(await text(page, ".act"), /Tarea hecha: Estudiar mate/);
    // Tras completarla, la lista que ve Jarvis es: 1 Comprar cartulina,
    // 2 Estudiar mate (hecha), 3 Subir build (hecha).
    await say(page, "borra la tarea 2");
    await settled(page);
    assert.match(
      await text(page, ".msg--assistant:last-child .act"),
      /Tarea borrada: Estudiar mate/,
    );
    assert.equal(await count(page, "#taskList .row"), 2);
    await page.click(".msg--assistant:last-child .act button");
    await page.waitForFunction(
      () => document.querySelectorAll("#taskList .row").length === 3,
    );
    await page.waitForFunction(() =>
      document
        .querySelector(".msg--assistant:last-child .act")
        .textContent.includes("restaurado"),
    );
    await say(page, "recuerda que mi motor es JavaScript puro");
    await settled(page);
    assert.match(
      (await lastCall(page)).turns[0].content,
      /1\. Mi examen de física es el viernes/,
    );
    await shot("09-acciones-390");

    // Todo lo guardado sigue ahí al recargar (la base simulada persiste).
    await page.reload();
    await page.waitForFunction(
      () => document.querySelector("#taskCount").textContent === "1",
    );
    await page.click("#openMemory");
    assert.equal(await count(page, "#memoryList .row"), 2);
  },
);

// La hoja entra con una animación corta: se espera a que termine antes de la foto.
const calm = (page) => page.waitForTimeout(400);

// Proyectos sembrados en la base simulada, como los carga Claude Code.
async function seedProjects(page) {
  await page.evaluate(() => {
    const base = "data/users/u_fake1/jarvis/proyectos";
    const docs = JSON.parse(localStorage.getItem("__fake_claude_db__") ?? "{}");
    docs[`${base}/born-to-rally`] = {
      name: "Born to Rally",
      group: "juego",
      status: "por-confirmar",
      summary: "Rally contra el crono en 3D, motor WebGL 2 propio.",
      next: "",
      link: "https://eragames.itch.io",
      note: "memoria/proyectos/born-to-rally.md",
      order: 10,
      focus: false,
    };
    docs[`${base}/era-studio`] = {
      name: "ERA Studio",
      group: "negocio",
      status: "activo",
      next: "Probar el Inspector en iPad",
      note: "memoria/proyectos/era-studio.md",
      order: 70,
      focus: true,
    };
    localStorage.setItem("__fake_claude_db__", JSON.stringify(docs));
  });
  await page.reload();
  await online(page);
}

await scenario("mando-390", { ...PHONE, fake: {} }, async (page, shot) => {
  await online(page);
  await seedProjects(page);
  // El foco del día aparece en el tablero del inicio y abre el panel.
  await page.waitForSelector("#focusLine:not([hidden])");
  assert.equal(await text(page, "#focusLineText"), "ERA Studio");
  assert.equal(await text(page, "#focusLineNext"), "Probar el Inspector en iPad");
  await page.click("#focusLine");
  await page.waitForSelector("#paneMando .proj");
  assert.equal(await count(page, "#projectList .proj"), 2);
  assert.equal(await text(page, "#mandoTotal"), "2 proyectos");
  assert.match(await text(page, "#focusCard"), /ERA Studio/);
  assert.deepEqual(await smallTargets(page), []);
  await calm(page);
  await shot("24-mando-390");

  // Estrella: Born to Rally pasa a ser el único foco.
  const rally = page.locator("#projectList .proj", { hasText: "Born to Rally" });
  await rally.locator(".proj-star").click();
  await page.waitForFunction(() =>
    document.querySelector("#focusCard").textContent.includes("Born to Rally"),
  );
  assert.equal(await count(page, '#projectList .proj-star[aria-pressed="true"]'), 1);

  // Editar estado y siguiente paso; el formulario sobrevive al repintado.
  await rally.locator('[data-act="edit"]').click();
  await page.selectOption("#edStatus", "en-desarrollo");
  await page.fill("#edNext", "Afinar el derrape en grava");
  await page.fill("#edLink", "http://sin-https.com");
  await page.click(".proj-edit .btn-era");
  await page.waitForSelector("#toast:not([hidden])");
  assert.match(await text(page, "#toast"), /https/);
  assert.equal(await count(page, ".proj-edit"), 1, "el formulario sigue abierto");
  await page.fill("#edLink", "https://eragames.itch.io");
  await page.click(".proj-edit .btn-era");
  await page.waitForFunction(() => !document.querySelector(".proj-edit"));
  assert.match(await rally.textContent(), /En desarrollo/);
  assert.match(await rally.textContent(), /Afinar el derrape en grava/);
  await calm(page);
  await shot("25-mando-editado-390");

  // Copiar el prompt para Claude Code: portapapeles o, si se niega, a la vista.
  await page.click("#focusPrompt");
  await page.waitForFunction(
    () =>
      !document.querySelector("#copyBox").hidden ||
      /copiado/.test(document.querySelector("#toast").textContent),
  );
  if (!(await page.isHidden("#copyBox")))
    assert.match(
      await page.inputValue("#copyArea"),
      /^Lee memoria\/inicio\.md y memoria\/proyectos\/born-to-rally\.md\. Hoy trabajamos en Born to Rally\. Siguiente paso anotado: Afinar el derrape en grava/,
    );

  // Ideas: anotar, borrar y deshacer.
  await page.fill("#ideaInput", "Juego de karts por pueblos");
  await page.click("#ideaForm button");
  await page.waitForFunction(
    () => document.querySelectorAll("#ideaList .row").length === 1,
  );
  await page.click("#ideaList .row-del");
  await page.waitForFunction(
    () => !document.querySelector("#ideaList .row"),
  );
  await page.click("#toast button");
  await page.waitForFunction(
    () => document.querySelectorAll("#ideaList .row").length === 1,
  );

  // Las skills copian su prompt.
  await page.click("#paneMando details:has(#skillList) summary");
  assert.ok((await count(page, "#skillList .skill")) >= 15);
  assert.deepEqual(await smallTargets(page), []);
  await calm(page);
  await shot("26-mando-skills-390");

  // «Preguntar» cierra la hoja y se lo manda a Jarvis.
  await page.click("#paneMando summary");
  await rally.locator('[data-act="ask"]').click();
  await settled(page);
  assert.match(
    await page.locator(".msg--user").last().textContent(),
    /¿Qué sigue en Born to Rally\?/,
  );
  const sent = (await lastCall(page)).turns[0].content;
  assert.match(sent, /1\. Born to Rally · Juegos de ERAGames · En desarrollo · siguiente: Afinar el derrape en grava/);
  assert.match(sent, /Foco de hoy: 1\. Born to Rally\./);
  assert.match(sent, /Ideas de Emilio:\n1\. Juego de karts por pueblos/);

  // Por chat: Jarvis cambia el siguiente paso y anota una idea.
  await say(page, "el siguiente paso del proyecto 2 es Grabar el tutorial");
  await settled(page);
  assert.match(
    await text(page, ".msg--assistant:last-child .act"),
    /ERA Studio: siguiente paso: Grabar el tutorial/,
  );
  await say(page, "anota la idea Plantilla para taquerías");
  await settled(page);
  assert.match(
    await text(page, ".msg--assistant:last-child .act"),
    /Idea anotada: Plantilla para taquerías/,
  );
  await page.click("#openMando");
  await page.waitForFunction(
    () => document.querySelectorAll("#ideaList .row").length === 2,
  );
  assert.match(await text(page, "#projectList"), /Grabar el tutorial/);
});

await scenario(
  "mando-marcadores-360",
  { ...SMALL, fake: { tools: false } },
  async (page, shot) => {
    await online(page);
    await seedProjects(page);
    await say(page, "el siguiente paso del proyecto 1 es Subir la build 1.2");
    await settled(page);
    assert.equal((await lastCall(page)).tools, null);
    assert.ok(!(await text(page, ".msg--assistant .md")).includes("[["));
    await page.click("#openMando");
    await page.waitForFunction(() =>
      document.querySelector("#projectList").textContent.includes("Subir la build 1.2"),
    );
    assert.deepEqual(await smallTargets(page), []);
    await calm(page);
  await shot("27-mando-360");
  },
);

// ---------- Modo escritorio ----------

const deskCols = (page) =>
  page.evaluate(
    () =>
      getComputedStyle(document.querySelector(".desk-page .desk-grid"))
        .gridTemplateColumns.split(" ").length,
  );

await scenario("escritorio-390", { ...PHONE, fake: {} }, async (page, shot) => {
  await online(page);
  await seedProjects(page);
  await page.click("#openDesk");
  await page.waitForSelector(".tile--pomodoro");
  // Se siembran las páginas por defecto (5 + la Guía) y abre en Enfoque.
  await page.waitForFunction(() => document.querySelectorAll(".desk-tab").length === 6);
  assert.equal(await text(page, '.desk-tab[aria-pressed="true"]'), "Enfoque");
  assert.equal(await deskCols(page), 2);
  assert.match(await text(page, ".clock-time"), /^\d{2}:\d{2}$/);
  assert.match(await text(page, ".clock-date"), /^[A-ZÁÉÍÓÚ][a-záéíóú]+, \d+ de [a-z]+$/);
  assert.match(await text(page, ".tile--focus"), /ERA Studio/);

  // Temporizador: empieza, corre y se pausa; el estado se guarda en la base.
  await page.click('[data-pomo="start"]');
  await page.waitForSelector(".tile--pomodoro.is-running");
  await page.waitForFunction(
    () => document.querySelector("[data-pomo-left]").textContent !== "25:00",
    null,
    { timeout: 4000 },
  );
  await page.click('[data-pomo="pause"]');
  await page.waitForSelector('[data-pomo="start"]');
  assert.match(await text(page, '[data-pomo="start"]'), /Seguir/);
  assert.deepEqual(await smallTargets(page), []);
  await calm(page);
  await shot("28-escritorio-390");

  // Página Proyectos: el botón copia el prompt del proyecto.
  await page.click('.desk-tab[data-goto="p-proyectos"]');
  await page.waitForFunction(
    () => document.querySelector('.desk-tab[aria-pressed="true"]').textContent === "Proyectos",
  );
  assert.equal(await count(page, '[data-page="p-proyectos"] .tile--project'), 2);
  await page.click('[data-page="p-proyectos"] .tile--project .tile-hit');
  await page.waitForFunction(
    () =>
      !document.querySelector("#deskCopy").hidden ||
      /copiado/.test(document.querySelector("#toast").textContent),
  );
  if (!(await page.isHidden("#deskCopy"))) {
    assert.match(await page.inputValue("#deskCopyArea"), /^Lee memoria\/inicio\.md y memoria\/proyectos\/born-to-rally\.md/);
    await page.click("#deskCopyClose");
  }

  // Editar: agregar un enlace, moverlo, quitarlo y deshacer.
  await page.click("#deskEdit");
  await page.waitForSelector('[data-page="p-proyectos"] .tile-add');
  await page.click('[data-page="p-proyectos"] .tile-add');
  await page.selectOption("#deskKind", "link");
  await page.fill("#deskValue", "http://sin-https.com");
  await page.fill("#deskLabel", "Mi itch");
  await page.click('#deskSheet [type="submit"]');
  await page.waitForSelector("#toast:not([hidden])");
  assert.match(await text(page, "#toast"), /https/);
  await page.fill("#deskValue", "https://eragames.itch.io");
  await page.click('#desk-color-verde', { force: true });
  await page.click('#deskSheet [type="submit"]');
  await page.waitForSelector("#deskSheet", { state: "hidden" });
  const labels = () =>
    page.$$eval('[data-page="p-proyectos"] .tile-label', (nodes) => nodes.map((node) => node.textContent));
  await page.waitForFunction(() =>
    [...document.querySelectorAll('[data-page="p-proyectos"] .tile-label')].some((node) => node.textContent === "Mi itch"),
  );
  assert.deepEqual(await labels(), ["Born to Rally", "ERA Studio", "Mi itch"]);
  await page
    .locator('[data-page="p-proyectos"] .tile', { hasText: "Mi itch" })
    .locator('[data-edit="back"]')
    .click();
  await page.waitForFunction(() =>
    [...document.querySelectorAll('[data-page="p-proyectos"] .tile-label')][1]?.textContent === "Mi itch",
  );
  await calm(page);
  await shot("29-escritorio-editar-390");
  await page
    .locator('[data-page="p-proyectos"] .tile', { hasText: "Mi itch" })
    .locator('[data-edit="remove"]')
    .click();
  await page.waitForFunction(
    () => !document.querySelector('[data-page="p-proyectos"]').textContent.includes("Mi itch"),
  );
  await page.click("#toast button");
  await page.waitForFunction(() =>
    document.querySelector('[data-page="p-proyectos"]').textContent.includes("Mi itch"),
  );

  // Páginas: crear, renombrar y borrar.
  await page.click("#deskPageAdd");
  await page.waitForFunction(() => document.querySelectorAll(".desk-tab").length === 7);
  await page.fill("#deskPageName", "Videos");
  await page.press("#deskPageName", "Enter");
  await page.locator("#deskPageName").blur();
  await page.waitForFunction(() =>
    [...document.querySelectorAll(".desk-tab")].some((tab) => tab.textContent === "Videos"),
  );
  await page.click("#deskPageRemove");
  await page.waitForFunction(() => document.querySelectorAll(".desk-tab").length === 6);
  assert.deepEqual(await smallTargets(page), []);
  await page.click("#deskEdit");

  // Escape cierra el escritorio y la app vuelve a responder.
  await page.keyboard.press("Escape");
  await page.waitForSelector("#desk", { state: "hidden" });
  assert.equal(await page.evaluate(() => document.querySelector("#shell").inert), false);
  // Lo editado se quedó guardado: al volver a abrir sigue ahí.
  await page.click("#openDesk");
  await page.click('.desk-tab[data-goto="p-proyectos"]');
  await page.waitForFunction(() =>
    document.querySelector('[data-page="p-proyectos"]').textContent.includes("Mi itch"),
  );
});

await scenario(
  "escritorio-ipad",
  { width: 820, height: 1180, mobile: true, scale: 2, fake: {} },
  async (page, shot) => {
    await online(page);
    await seedProjects(page);
    // Un temporizador que termina en un segundo y medio: debe avisar.
    await page.evaluate(() => {
      const docs = JSON.parse(localStorage.getItem("__fake_claude_db__") ?? "{}");
      docs["data/users/u_fake1/jarvis/estado/pomodoro"] = {
        phase: "focus",
        running: true,
        endsAt: Date.now() + 1500,
        left: 1500,
        focusMin: 25,
        breakMin: 5,
      };
      localStorage.setItem("__fake_claude_db__", JSON.stringify(docs));
    });
    await page.reload();
    await online(page);
    await page.click("#openDesk");
    await page.waitForSelector(".tile--pomodoro");
    assert.equal(await deskCols(page), 4);
    await page.waitForSelector(".tile--pomodoro.is-done", { timeout: 6000 });
    assert.match(await text(page, ".pomo-phase"), /Terminó/);
    assert.match(await text(page, "#toast"), /Terminó tu bloque de enfoque/);
    assert.match(await text(page, '[data-pomo="next"]'), /Empezar descanso/);
    await page.click('[data-pomo="next"]');
    await page.waitForSelector(".tile--pomodoro.is-running.is-break");
    await calm(page);
    await shot("30-escritorio-ipad");
  },
);

await scenario("escritorio-360-cabecera", { ...SMALL, fake: {} }, async (page) => {
  await online(page);
  // Con la conversación abierta caben los botones de arriba sin encimarse.
  await say(page, "hola");
  await settled(page);
  const boxes = await headerClash(page);
  assert.ok(boxes.brandRight <= boxes.firstTool, `la marca (${boxes.brandRight}) choca con los botones (${boxes.firstTool})`);
  assert.ok(boxes.lastTool <= 360, `los botones se salen: ${boxes.lastTool}`);
});

// ---------- Panel: calendario, avisos de Claude Code y música ----------

const PANEL = '[data-page="p-panel"]';
const PANEL_MCP = {
  perms: { "Claude Code Remote": "granted", Spotify: "prompt" },
  watchMs: 400,
};
const toastSays = (page, pattern) =>
  page.waitForFunction(
    (source) => new RegExp(source).test(document.querySelector("#toast").textContent),
    pattern.source,
  );

async function openPanel(page, tabs = 6) {
  await page.click("#openDesk");
  await page.waitForFunction((total) => document.querySelectorAll(".desk-tab").length === total, tabs);
  await page.click('.desk-tab[data-goto="p-panel"]');
  await page.waitForFunction(
    () => document.querySelector('.desk-tab[aria-pressed="true"]').textContent === "Panel",
  );
  await page.waitForSelector(`${PANEL} .tile--calendar`);
}

// El mosaico «en vivo» (conector) ya no viene por defecto: para probarlo se
// pone en la base, como si Emilio lo hubiera agregado.
async function addLiveTile(page) {
  await page.evaluate(() => {
    const docs = JSON.parse(localStorage.getItem("__fake_claude_db__") ?? "{}");
    docs["data/users/u_fake1/jarvis/botones/t-claude-vivo"] = {
      page: "p-panel",
      kind: "claude",
      size: "l",
      color: "era",
      icon: "bell",
      label: "",
      value: "",
      order: 25,
    };
    localStorage.setItem("__fake_claude_db__", JSON.stringify(docs));
  });
  await page.reload();
  await online(page);
}

// Un aviso escrito en la base, como lo hace un chat de Claude Code con ArtifactData.
const writeAviso = (page, id, data) =>
  page.evaluate(
    async ([docId, fields]) => {
      const db = await window.claude.use("db");
      await db.collection("data/users/u_fake1").doc("jarvis").collection("avisos").doc(docId).set(fields);
    },
    [id, data],
  );
const avisoCards = `${PANEL} .tile--avisos .cc-item`;
const cardCount = (page, total) =>
  page.waitForFunction(
    ([sel, wanted]) => document.querySelectorAll(sel).length === wanted,
    [avisoCards, total],
  );

const todayKey = (page) =>
  page.evaluate(() => {
    const day = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
  });

await scenario("panel-390", { ...PHONE, fake: { mcp: PANEL_MCP } }, async (page, shot) => {
  await online(page);
  await openPanel(page);
  // Calendario: hoy marcado y elegido.
  const today = await todayKey(page);
  const todayCell = `${PANEL} [data-day="${today}"]`;
  assert.equal(await page.getAttribute(todayCell, "aria-pressed"), "true");
  assert.match(await page.getAttribute(todayCell, "class"), /is-today/);
  assert.match(await text(page, `${PANEL} .cal-when`), /^Hoy · /);
  // Agregar un evento con hora: se guarda en la agenda de la base.
  await page.fill(`${PANEL} .cal-add input[name="time"]`, "17:30");
  await page.fill(`${PANEL} .cal-add input[name="text"]`, "Dentista");
  await page.click(`${PANEL} .cal-add button[type="submit"]`);
  await page.waitForFunction(
    (sel) => document.querySelector(sel).textContent.includes("Dentista"),
    `${PANEL} .cal-events`,
  );
  assert.match(await text(page, `${PANEL} .cal-events`), /17:30Dentista/);
  assert.match(await page.getAttribute(todayCell, "class"), /has-events/);
  assert.equal(await page.inputValue(`${PANEL} .cal-add input[name="text"]`), "");
  const agenda = await page.evaluate(() =>
    Object.entries(JSON.parse(localStorage.getItem("__fake_claude_db__")))
      .filter(([key]) => key.startsWith("data/users/u_fake1/jarvis/agenda/"))
      .map(([, value]) => `${value.date} ${value.time} ${value.text}`),
  );
  assert.deepEqual(agenda, [`${today} 17:30 Dentista`]);
  // Borrar y deshacer.
  await page.click(`${PANEL} .cal-del`);
  await page.waitForFunction(
    (sel) => !document.querySelector(sel).textContent.includes("Dentista"),
    `${PANEL} .cal-events`,
  );
  await page.click("#toast button");
  await page.waitForFunction(
    (sel) => document.querySelector(sel).textContent.includes("Dentista"),
    `${PANEL} .cal-events`,
  );
  // Otro mes y otro día, y de regreso.
  const month = await text(page, `${PANEL} .cal-title`);
  await page.click(`${PANEL} [data-cal="next"]`);
  assert.notEqual(await text(page, `${PANEL} .cal-title`), month);
  await page.locator(`${PANEL} .cal-day:not(.is-out)`).nth(9).click();
  assert.match(await text(page, `${PANEL} .cal-when`), /^[A-ZÁÉÍÓÚ][a-záéíóú]+, 10 de /);
  assert.match(await text(page, `${PANEL} .cal-events`), /Nada agendado/);
  await page.click(`${PANEL} [data-cal="prev"]`);
  await page.click(todayCell);
  assert.match(await text(page, `${PANEL} .cal-events`), /Dentista/);

  // Avisos: un chat de Claude Code escribe en la base y ERA lo anuncia.
  assert.match(await text(page, `${PANEL} .tile--avisos`), /Sin avisos/);
  await writeAviso(page, "a1", {
    estado: "termino",
    titulo: "Born to Rally: derrape",
    texto: "Quedó el agarre en tierra",
    enlace: "https://claude.ai/code/session_01FakeRally",
    creadoEn: new Date().toISOString(),
  });
  await toastSays(page, /Claude Code terminó: Born to Rally: derrape/);
  await cardCount(page, 1);
  assert.equal(
    await text(page, avisoCards),
    "TerminóahoraBorn to Rally: derrapeQuedó el agarre en tierra",
  );
  assert.equal(
    await page.getAttribute(`${PANEL} .tile--avisos a.cc-item`, "href"),
    "https://claude.ai/code/session_01FakeRally",
  );
  // Uno que te necesita; un enlace que no es de Claude Code se descarta.
  await writeAviso(page, "a2", {
    estado: "necesita",
    titulo: "ERA Studio",
    texto: "¿Qué color uso?",
    enlace: "javascript:alert(1)",
    creadoEn: Date.now(),
  });
  await toastSays(page, /Claude Code te necesita: ERA Studio/);
  await cardCount(page, 2);
  assert.equal(await count(page, `${PANEL} .tile--avisos div.cc-item.is-alert`), 1);
  // Borrar uno y deshacer.
  await page.click(`${PANEL} [data-del-aviso="a2"]`);
  await cardCount(page, 1);
  await page.click("#toast button");
  await cardCount(page, 2);

  // Música: la primera vez pregunta (el visor simulado dice que sí).
  await page.click(`${PANEL} [data-music="now"]`);
  await page.waitForSelector(`${PANEL} .music-title`);
  assert.equal(await text(page, `${PANEL} .music-title`), "Canción de prueba");
  assert.equal(await text(page, `${PANEL} .music-artist`), "Artista Uno");
  assert.equal(
    await page.getAttribute(`${PANEL} .tile--music a.music-open`, "href"),
    "https://open.spotify.com/track/fake123",
  );
  await page.click(`${PANEL} [data-music="save"]`);
  await toastSays(page, /Guardada en tu biblioteca de Spotify/);
  assert.deepEqual(await page.evaluate(() => window.__fakeMcp.saved), ["spotify:track:fake123"]);
  // Sin nada sonando lo dice tal cual.
  await page.evaluate(() => {
    window.__fakeMcp.playing = null;
  });
  await page.click(`${PANEL} [data-music="now"]`);
  await page.waitForFunction(
    (sel) => document.querySelector(sel).textContent.includes("No active playback"),
    `${PANEL} .tile--music`,
  );
  assert.equal(await count(page, `${PANEL} [data-music="save"]`), 0);
  assert.deepEqual(await smallTargets(page), []);
  await page.evaluate(() => {
    window.__fakeMcp.playing = {
      item: { name: "Canción de prueba", artists: [{ name: "Artista Uno" }], uri: "spotify:track:fake123" },
    };
  });
  await page.click(`${PANEL} [data-music="now"]`);
  await page.waitForSelector(`${PANEL} .music-title`);
  await calm(page);
  await shot("31-panel-390");

  // Pausa, saltos y portada: dentro de Claude no se puede; abre ERA Música.
  assert.deepEqual(
    await page.$eval(`${PANEL} .tile--music a.music-full`, (link) => [link.getAttribute("href"), link.target, link.textContent]),
    ["https://emiliosretama-beep.github.io/Rea/musica/", "_blank", "Pausa, saltos y portada"],
  );
  assert.equal(await count(page, `${PANEL} .tile--music .music-cover--empty svg`), 1, "sin portada: la nota");
  assert.match(await text(page, `${PANEL} .tile--music .live-foot`), /Oye Siri, ERA Pausa/);
  // Buscar y poner otra canción: abre en Spotify la dirección que da el conector.
  await page.fill(`${PANEL} .music-search input`, "Kidd Keo");
  await page.press(`${PANEL} .music-search input`, "Enter");
  await page.waitForSelector(`${PANEL} .music-results li`);
  const search = await page.evaluate(() => window.__fakeMcp.calls.filter((call) => call.tool === "search").at(-1));
  assert.deepEqual(search.input, { prompt: "Kidd Keo", language: "es-MX", limit: 6 });
  assert.deepEqual(
    await page.$$eval(`${PANEL} .music-results a`, (links) =>
      links.map((link) => [link.querySelector("strong").textContent, link.querySelector("span span").textContent, link.getAttribute("href"), link.target]),
    ),
    [
      ["Kidd Keo 1", "Artista Uno · Canción", "https://open.spotify.com/track/fakeT1?go=1", "_blank"],
      ["Kidd Keo 2", "Artista Uno · Canción", "https://open.spotify.com/track/fakeT2?go=1", "_blank"],
    ],
  );
  assert.equal(await page.inputValue(`${PANEL} .music-search input`), "Kidd Keo", "lo escrito se queda");
  assert.deepEqual(await smallTargets(page), []);
  await page.$eval(`${PANEL} .tile--music`, (node) => node.scrollIntoView({ block: "start" }));
  await calm(page);
  await shot("42-musica-atajos-390");
  // Sin resultados lo dice.
  await page.fill(`${PANEL} .music-search input`, "zzz");
  await page.press(`${PANEL} .music-search input`, "Enter");
  await page.waitForFunction(
    (sel) => document.querySelector(sel).textContent.includes("No encontré nada con «zzz»."),
    `${PANEL} .tile--music`,
  );

  // Al cerrar el escritorio deja de vigilar Claude Code.
  await page.keyboard.press("Escape");
  await page.waitForSelector("#desk", { state: "hidden" });
  assert.equal(await page.evaluate(() => window.__fakeMcp.watches), 0);
});

await scenario(
  "panel-360",
  { ...SMALL, fake: { mcp: { perms: { "Claude Code Remote": "granted", Spotify: "granted" } } } },
  async (page, shot) => {
    await online(page);
    await openPanel(page);
    await writeAviso(page, "a1", {
      estado: "revisar",
      titulo: "Topple-Town: nivel 3",
      texto: "Lista la física de las fichas",
      creadoEn: Date.now(),
    });
    await cardCount(page, 1);
    await calm(page);
    // Medido dentro de su página (las páginas van lado a lado en un carrusel).
    const right = await page.evaluate((sel) => {
      const left = document.querySelector(sel).getBoundingClientRect().left;
      const days = [...document.querySelectorAll(`${sel} .tile--calendar .cal-day`)];
      return Math.max(...days.map((node) => node.getBoundingClientRect().right - left));
    }, PANEL);
    assert.ok(right <= 360 - 16, `el calendario se sale: ${right}`);
    assert.deepEqual(await smallTargets(page), []);
    await calm(page);
    await shot("32-panel-360");
  },
);

await scenario(
  "panel-permisos",
  { ...PHONE, fake: { mcp: { perms: { "Claude Code Remote": "prompt" }, watchMs: 400 } } },
  async (page) => {
    await online(page);
    await addLiveTile(page);
    await openPanel(page);
    // Sin permiso todavía: no vigila hasta que Emilio toca «Conectar».
    await page.waitForSelector(`${PANEL} [data-cc="connect"]`);
    assert.equal(await page.evaluate(() => window.__fakeMcp.watches), 0);
    await page.click(`${PANEL} [data-cc="connect"]`);
    await page.waitForSelector(`${PANEL} .tile--claude .cc-item`);
    assert.equal(await page.evaluate(() => window.__fakeMcp.watches), 1);
    assert.match(await text(page, `${PANEL} .tile--claude .cc-item >> nth=0`), /^Trabajando.*Born to Rally/);
    // Cuando una sesión cambia a «Terminó», avisa.
    await page.evaluate(() => {
      window.__fakeMcp.sessions[0].status_bucket = "SESSION_STATUS_BUCKET_COMPLETED";
    });
    await toastSays(page, /Claude Code terminó: Born to Rally: derrape/);
    // Si luego le quita el permiso, se borra lo mostrado y se puede volver a pedir.
    await page.evaluate(() => {
      window.__fakeMcp.perms["Claude Code Remote"] = "prompt";
    });
    await page.waitForSelector(`${PANEL} [data-cc="connect"]`);
    assert.equal(await count(page, `${PANEL} .tile--claude .cc-item`), 0);
    assert.equal(await page.evaluate(() => window.__fakeMcp.watches), 0);
  },
);

await scenario(
  "panel-negado",
  { ...PHONE, fake: { mcp: { perms: { "Claude Code Remote": "denied" } } } },
  async (page) => {
    await online(page);
    await addLiveTile(page);
    await openPanel(page);
    await page.waitForSelector(`${PANEL} [data-cc="manage"]`);
    assert.match(await text(page, `${PANEL} .tile--claude`), /Permisos/);
    await page.click(`${PANEL} [data-cc="manage"]`);
    await page.waitForFunction(() => window.__fakeMcp.managed === 1);
    assert.equal(await page.evaluate(() => window.__fakeMcp.watches), 0);
  },
);

await scenario(
  "panel-errores",
  { ...PHONE, fake: { mcp: { perms: { "Claude Code Remote": "prompt", Spotify: "granted" } } } },
  async (page, shot) => {
    await online(page);
    await addLiveTile(page);
    await openPanel(page);
    // Un error reintentable se reintenta una vez solo y funciona.
    await page.evaluate(() => {
      window.__fakeMcp.fail["Spotify/get_currently_playing"] = [
        { code: "upstream_error", retryable: true, retryAfterMs: 10 },
      ];
    });
    await page.click(`${PANEL} [data-music="now"]`);
    await page.waitForSelector(`${PANEL} .music-title`);
    const spotifyCalls = () =>
      page.evaluate(() => window.__fakeMcp.calls.filter((call) => call.server === "Spotify").length);
    assert.equal(await spotifyCalls(), 2);
    // Uno que no se reintenta: se dice qué pasó y el código exacto.
    await page.evaluate(() => {
      window.__fakeMcp.fail["Spotify/get_currently_playing"] = [{ code: "bad_request" }];
    });
    await page.click(`${PANEL} [data-music="now"]`);
    await page.waitForSelector(`${PANEL} .tile--music .live-detail`);
    assert.match(await text(page, `${PANEL} .tile--music .live-msg`), /no aceptó la llamada a Spotify/);
    assert.equal(await text(page, `${PANEL} .tile--music .live-detail`), "Código: bad_request");
    assert.equal(await spotifyCalls(), 3);
    // Claude Code: al tocar «Conectar» se pide el permiso con el diálogo de
    // claude.ai antes de llamar; un código desconocido se ve tal cual.
    await page.evaluate(() => {
      window.__fakeMcp.fail["Claude Code Remote/list_sessions"] = [{ code: "codigo_nuevo" }];
    });
    await page.click(`${PANEL} [data-cc="connect"]`);
    await page.waitForSelector(`${PANEL} .tile--claude .live-detail`);
    assert.deepEqual(await page.evaluate(() => window.__fakeMcp.requested), ["mcp:Claude Code Remote"]);
    // La línea dice el código y lo que claude.ai sabe del conector.
    await page.waitForFunction(
      (sel) => document.querySelector(sel).textContent.includes("permiso:"),
      `${PANEL} .tile--claude .live-detail`,
    );
    assert.equal(
      await text(page, `${PANEL} .tile--claude .live-detail`),
      "Código: codigo_nuevo · permiso: granted · conector: connected, list_sessions: sí",
    );
    // Plan B a la vista: abrir el panel de Permisos.
    assert.equal(await count(page, `${PANEL} .tile--claude [data-cc="manage"]`), 1);
    // Y se puede volver a intentar.
    await page.click(`${PANEL} [data-cc="connect"]`);
    await page.waitForSelector(`${PANEL} .tile--claude .cc-item`);
    assert.equal(await count(page, `${PANEL} .tile--claude .live-detail`), 0);
    // Spotify sin nada sonando responde {}: se dice así, no «{}».
    await page.evaluate(() => {
      window.__fakeMcp.playing = {};
    });
    await page.click(`${PANEL} [data-music="now"]`);
    await page.waitForFunction(
      (sel) => document.querySelector(sel).textContent.includes("No está sonando nada"),
      `${PANEL} .tile--music`,
    );
    assert.equal(await text(page, `${PANEL} .tile--music .live-detail`), "Respuesta de Spotify: {}");
    // Las dos preguntas de permiso van en fila, nunca juntas.
    await page.evaluate(() => {
      window.__fakeMcp.perms.Spotify = "prompt";
      window.__fakeMcp.playing = { item: { name: "En fila", uri: "spotify:track:fila1" } };
    });
    await page.click(`${PANEL} [data-music="now"]`);
    await page.waitForSelector(`${PANEL} .music-title`);
    assert.deepEqual(await page.evaluate(() => window.__fakeMcp.requested), [
      "mcp:Claude Code Remote",
      "mcp:Spotify",
    ]);
    await calm(page);
    await shot("33-panel-errores");
  },
);

await scenario("panel-mejora", { ...PHONE, fake: {} }, async (page) => {
  await online(page);
  // Un escritorio de antes (sin versión): recibe la página Panel una vez y
  // conserva lo suyo.
  await page.evaluate(() => {
    const base = "data/users/u_fake1/jarvis";
    const docs = JSON.parse(localStorage.getItem("__fake_claude_db__") ?? "{}");
    docs[`${base}/paginas/p-enfoque`] = { name: "Mi enfoque", order: 10 };
    docs[`${base}/botones/t-reloj`] = {
      page: "p-enfoque",
      kind: "clock",
      size: "m",
      color: "gris",
      icon: "timer",
      label: "",
      value: "",
      order: 10,
    };
    localStorage.setItem("__fake_claude_db__", JSON.stringify(docs));
  });
  await page.reload();
  await online(page);
  await openPanel(page, 3);
  assert.equal(await text(page, '.desk-tab[data-goto="p-enfoque"]'), "Mi enfoque");
  assert.equal(await count(page, '[data-page="p-enfoque"] .tile'), 1);
  await page.waitForFunction(() => {
    const docs = JSON.parse(localStorage.getItem("__fake_claude_db__"));
    return docs["data/users/u_fake1/jarvis/estado/escritorio"]?.version === 3;
  });
  assert.equal(await count(page, `${PANEL} .tile--claude`), 0);
  assert.match(await text(page, `${PANEL} .tile--avisos`), /Sin avisos/);
});

await scenario("panel-v2-a-v3", { ...PHONE, fake: {} }, async (page, shot) => {
  await online(page);
  // Un escritorio de la versión 2 (con el mosaico del conector) y un aviso viejo.
  await page.evaluate(() => {
    const base = "data/users/u_fake1/jarvis";
    const docs = JSON.parse(localStorage.getItem("__fake_claude_db__") ?? "{}");
    const tile = (page, kind, order, size = "l") => ({
      page,
      kind,
      size,
      color: "era",
      icon: "bell",
      label: "",
      value: "",
      order,
    });
    docs[`${base}/paginas/p-enfoque`] = { name: "Enfoque", order: 10 };
    docs[`${base}/paginas/p-panel`] = { name: "Panel", order: 15 };
    docs[`${base}/botones/t-reloj`] = tile("p-enfoque", "clock", 10, "m");
    docs[`${base}/botones/t-calendario`] = tile("p-panel", "calendar", 10);
    docs[`${base}/botones/t-claude`] = tile("p-panel", "claude", 20);
    docs[`${base}/botones/t-musica`] = tile("p-panel", "music", 30, "m");
    docs[`${base}/estado/escritorio`] = { version: 2 };
    docs[`${base}/avisos/viejo`] = {
      estado: "termino",
      titulo: "Chat de ayer",
      creadoEn: new Date(Date.now() - 2 * 3_600_000).toISOString(),
    };
    localStorage.setItem("__fake_claude_db__", JSON.stringify(docs));
  });
  await page.reload();
  await online(page);
  await openPanel(page, 3);
  // El del conector se va, llega el de avisos; lo demás se queda.
  await page.waitForSelector(`${PANEL} .tile--avisos`);
  await page.waitForFunction((sel) => !document.querySelector(`${sel} .tile--claude`), PANEL);
  await page.waitForFunction(() => {
    const docs = JSON.parse(localStorage.getItem("__fake_claude_db__"));
    return docs["data/users/u_fake1/jarvis/estado/escritorio"]?.version === 3;
  });
  assert.equal(await count(page, `${PANEL} .tile--music`), 1);
  // El aviso viejo se ve pero no se anuncia.
  await cardCount(page, 1);
  assert.match(await text(page, avisoCards), /hace 2 h/);
  assert.ok(await page.isHidden("#toast"));
  // Uno nuevo sí; con dos, «Borrar todos» y deshacer.
  await writeAviso(page, "nuevo", { estado: "fallo", titulo: "Build de itch.io", creadoEn: Date.now() });
  await toastSays(page, /Claude Code falló: Build de itch.io/);
  await cardCount(page, 2);
  await calm(page);
  await shot("35-panel-avisos");
  await page.click(`${PANEL} [data-avisos="clear"]`);
  await cardCount(page, 0);
  await toastSays(page, /2 avisos borrados/);
  await page.click("#toast button");
  await cardCount(page, 2);
  // En el editor ya no se ofrece el mosaico del conector.
  await page.click("#deskEdit");
  await page.click(`${PANEL} .tile-add`);
  const kinds = await page.$$eval("#deskKind option", (nodes) => nodes.map((node) => node.value));
  assert.ok(kinds.includes("avisos") && !kinds.includes("claude"), kinds.join(","));
});

// La cabecera a 390 y 360, en el inicio y conversando, en DEV (con su
// insignia) y en la definitiva: nada de la marca toca los botones.
for (const [width, dev] of [[390, true], [360, true], [390, false]]) {
  await scenario(
    `cabecera-${dev ? "dev" : "definitiva"}-${width}`,
    { width, height: 760, mobile: true, scale: 2, fake: {}, dev },
    async (page, shot) => {
      await online(page);
      for (const phase of ["inicio", "conversación"]) {
        if (phase === "conversación") {
          await say(page, "hola");
          await settled(page);
        }
        const boxes = await headerClash(page);
        assert.ok(
          boxes.brandRight <= boxes.firstTool,
          `${phase}: la marca (${boxes.brandRight}) choca con los botones (${boxes.firstTool})`,
        );
        assert.ok(boxes.lastTool <= width, `${phase}: los botones se salen: ${boxes.lastTool}`);
        if (phase === "inicio") await shot(`34-cabecera-${dev ? "dev" : "def"}-${width}-inicio`);
      }
      assert.equal(await page.title(), dev ? "ERA DEV" : "ERA");
      await shot(`34-cabecera-${dev ? "dev" : "def"}-${width}-chat`);
    },
  );
}

// El tablero del inicio: datos reales de la agenda y los avisos; tocarlos
// abre el escritorio directo en el Panel.
await scenario("tablero-390", { ...PHONE, fake: {} }, async (page, shot) => {
  await online(page);
  assert.equal(await text(page, "#agendaValue"), "Libre");
  assert.equal(await text(page, "#avisosValue"), "Sin avisos");
  assert.ok(await page.isHidden("#focusLine"), "sin foco no se enseña");
  await page.evaluate(async () => {
    const db = await window.claude.use("db");
    const root = db.collection("data/users/u_fake1").doc("jarvis");
    const day = new Date();
    day.setDate(day.getDate() + 1);
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    await root.collection("agenda").doc("e1").set({ date: key, time: "09:15", text: "Examen de mate", createdAt: 1 });
    await root.collection("avisos").doc("a1").set({
      estado: "necesita",
      titulo: "ERA Studio",
      texto: "¿Qué color uso?",
      creadoEn: new Date().toISOString(),
    });
  });
  await page.waitForFunction(() => document.querySelector("#agendaValue").textContent === "Examen de mate");
  assert.equal(await text(page, "#agendaSub"), "Mañana · 09:15");
  await page.waitForFunction(() => document.querySelector("#avisosValue").textContent === "1 aviso");
  assert.equal(await text(page, "#avisosSub"), "Te necesita: ERA Studio");
  assert.deepEqual(await smallTargets(page), []);
  await calm(page);
  await shot("36-tablero-390");
  await page.click("#agendaLine");
  await page.waitForFunction(
    () => document.querySelector('.desk-tab[aria-pressed="true"]')?.textContent === "Panel",
  );
});

// Modo noche: la luna lo pone y lo quita, se recuerda en este dispositivo
// y el botón del escritorio va sincronizado con el del encabezado.
await scenario("modo-noche-390", { ...PHONE, fake: {} }, async (page, shot) => {
  await online(page);
  const look = () =>
    page.evaluate(() => ({
      tema: document.documentElement.dataset.tema ?? "dia",
      fondo: getComputedStyle(document.body).backgroundColor,
      luna: document.querySelector("#temaToggle").getAttribute("aria-pressed"),
    }));
  assert.deepEqual(await look(), { tema: "dia", fondo: "rgb(255, 255, 255)", luna: "false" });
  await page.click("#temaToggle");
  assert.deepEqual(await look(), { tema: "noche", fondo: "rgb(8, 11, 31)", luna: "true" });
  assert.deepEqual(await smallTargets(page), []);
  await calm(page);
  await shot("37-noche-390");
  // Se queda puesto al volver a abrir.
  await page.reload();
  await online(page);
  assert.deepEqual(await look(), { tema: "noche", fondo: "rgb(8, 11, 31)", luna: "true" });
  // Desde el escritorio se quita, y los dos botones lo reflejan.
  await page.click("#openDesk");
  await page.waitForSelector(".tile--clock");
  assert.equal(await page.getAttribute("#deskTema", "aria-pressed"), "true");
  await shot("38-noche-escritorio-390");
  await page.click("#deskTema");
  assert.equal(await page.getAttribute("#deskTema", "aria-pressed"), "false");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#desk", { state: "hidden" });
  assert.deepEqual(await look(), { tema: "dia", fondo: "rgb(255, 255, 255)", luna: "false" });
});

// Un PNG de verdad (cuadros naranja y blanco), hecho aquí para no guardar
// binarios en el repositorio.
function pngBuffer(width, height) {
  const chunk = (type, data) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const check = Buffer.alloc(4);
    check.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([length, body, check]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bits por canal
  header[9] = 2; // RGB
  const rows = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 3);
    for (let x = 0; x < width; x++) {
      const on = ((x >> 3) + (y >> 3)) % 2;
      row.set(on ? [240, 78, 35] : [255, 255, 255], 1 + x * 3);
    }
    rows.push(row);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
const photoFile = (name) => ({ name, mimeType: "image/png", buffer: pngBuffer(96, 64) });

// Fotos para ERA y PDF de la respuesta (con las fotos dentro).
await scenario("fotos-pdf-390", { ...PHONE, fake: {} }, async (page, shot) => {
  await online(page);
  await page.waitForSelector("#attach:not([hidden])");
  assert.equal(await count(page, "#attach svg.icon"), 1, "el botón de foto tiene su icono");
  await page.setInputFiles("#attachInput", [photoFile("tarea.png")]);
  await page.waitForSelector("#attachments li");
  // Quitar una y elegir dos.
  await page.click("#attachments .attachment-del");
  await page.waitForSelector("#attachments", { state: "hidden" });
  await page.setInputFiles("#attachInput", [photoFile("a.png"), photoFile("b.png")]);
  await page.waitForFunction(() => document.querySelectorAll("#attachments li").length === 2);
  assert.deepEqual(await smallTargets(page), []);
  await calm(page);
  await shot("39-fotos-390");
  // Se puede mandar solo con fotos; viajan con el mensaje.
  await page.click("#send");
  await settled(page);
  const call = await lastCall(page);
  assert.equal(call.images, 2);
  assert.equal(
    call.turns.at(-1).content,
    "Ayúdame con estas fotos.\n\n[Emilio te manda 2 fotos con este mensaje.]",
  );
  assert.equal(await count(page, ".msg--user .msg-photos img"), 2);
  assert.ok(await page.isHidden("#attachments"));
  // «PDF» abre primero la vista previa: las páginas tal como se guardan.
  await page.click('.msg--assistant [data-act="pdf"]');
  await page.waitForSelector("#pdfView:not([hidden]) .pdfview-page canvas");
  assert.equal(await page.evaluate(() => window.__fakeDownloads?.length ?? 0), 0, "aún no se guarda");
  const preview = await page.evaluate(() => {
    const canvases = [...document.querySelectorAll("#pdfViewPages canvas")];
    // ¿Hay tinta en la página? (no solo papel blanco)
    const inked = canvases.map((canvas) => {
      const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      let dark = 0;
      for (let i = 0; i < data.length; i += 16) if (data[i] < 120) dark++;
      return dark;
    });
    // offsetWidth/offsetLeft: sin la escala de la animación de entrada.
    const sheet = document.querySelector(".pdfview-page");
    const scroller = document.querySelector("#pdfViewPages");
    return {
      pages: canvases.length,
      labels: canvases.map((canvas) => canvas.getAttribute("aria-label")),
      inked,
      width: sheet.offsetWidth,
      fits: sheet.offsetLeft >= 0 && sheet.offsetLeft + sheet.offsetWidth <= scroller.clientWidth,
      info: document.querySelector("#pdfViewInfo").textContent,
      focus: document.activeElement?.id,
      shellInert: document.querySelector("#shell").inert,
      pixels: canvases[0].width,
    };
  });
  assert.ok(preview.pages >= 1);
  assert.equal(preview.labels[0], `Página 1 de ${preview.pages}`);
  assert.ok(preview.inked.every((dark) => dark > 50), `páginas con tinta: ${preview.inked}`);
  assert.ok(preview.fits, "la página cabe a lo ancho");
  assert.equal(
    preview.info,
    `ERA - Ejercicio de la foto.pdf · ${preview.pages === 1 ? "1 página" : `${preview.pages} páginas`}`,
  );
  assert.equal(preview.focus, "pdfViewSave");
  assert.ok(preview.shellInert, "lo de atrás no se toca");
  assert.ok(preview.pixels <= 1800);
  assert.deepEqual(await smallTargets(page), []);
  await calm(page);
  await shot("40-pdf-vista-390");
  // Ampliar: la página crece al doble y se recorre de lado; Ajustar la regresa.
  await page.click("#pdfViewZoom");
  assert.equal(await page.getAttribute("#pdfViewZoom", "aria-pressed"), "true");
  const zoomed = await page.evaluate(() => document.querySelector(".pdfview-page").offsetWidth);
  assert.equal(zoomed, preview.width * 2);
  assert.ok(await page.evaluate(() => {
    const scroller = document.querySelector("#pdfViewPages");
    return scroller.scrollWidth > scroller.clientWidth;
  }));
  await calm(page);
  await shot("41-pdf-ampliado-390");
  await page.click("#pdfViewZoom");
  assert.equal(await page.evaluate(() => document.querySelector(".pdfview-page").offsetWidth), preview.width);
  // Escape cierra sin guardar y el foco vuelve al botón «PDF».
  await page.keyboard.press("Escape");
  await page.waitForSelector("#pdfView", { state: "hidden" });
  assert.equal(await page.evaluate(() => window.__fakeDownloads?.length ?? 0), 0);
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.act), "pdf");
  assert.ok(!(await page.evaluate(() => document.querySelector("#shell").inert)));
  assert.equal(await count(page, "#pdfViewPages canvas"), 0, "los canvas se sueltan al cerrar");
  // Otra vez, y ahora sí se guarda desde la vista previa.
  await page.click('.msg--assistant [data-act="pdf"]');
  await page.waitForSelector("#pdfView:not([hidden]) .pdfview-page canvas");
  await page.click("#pdfViewSave");
  await page.waitForFunction(() => window.__fakeDownloads?.length === 1);
  await page.waitForSelector("#pdfView", { state: "hidden" });
  const file = await page.evaluate(() => window.__fakeDownloads[0]);
  assert.equal(file.filename, "ERA - Ejercicio de la foto.pdf");
  assert.ok(file.text.startsWith("%PDF-1.4"));
  assert.equal(file.text.match(/\/Subtype \/Image/g).length, 2);
  // El título no se repite: una vez como título del PDF y ya.
  assert.equal(file.text.match(/\(Ejercicio de la foto\) Tj/g).length, 1);
  await toastSays(page, /PDF listo/);
  // La pregunta siguiente ya no manda fotos, pero ERA sabe que existieron.
  await say(page, "y si fuera 1/4 + 1/3?");
  await settled(page);
  const next = await lastCall(page);
  assert.equal(next.images, 0);
  assert.match(
    next.turns.find((turn) => turn.content.startsWith("Ayúdame con estas fotos")).content,
    /ya no las puedes ver/,
  );
  // Al volver a abrir ERA queda la cuenta (las fotos no se guardan).
  await page.reload();
  await online(page);
  assert.equal(await text(page, ".msg--user .msg-photos-note"), "Mandaste 2 fotos");
});

// Vista previa a 360 px de noche y en iPad horizontal: nada se encima, el
// papel sigue blanco y el botón de guardar queda a mano.
for (const [name, size] of [
  ["pdf-vista-noche-360", { ...SMALL, fake: {} }],
  ["pdf-vista-ipad", { width: 1180, height: 820, mobile: true, scale: 2, fake: {} }],
]) {
  await scenario(name, size, async (page, shot) => {
    await online(page);
    if (name.includes("noche")) await page.click("#temaToggle");
    await page.waitForSelector("#attach:not([hidden])");
    await page.setInputFiles("#attachInput", [photoFile("tarea.png")]);
    await page.waitForSelector("#attachments li");
    await page.click("#send");
    await settled(page);
    await page.click('.msg--assistant [data-act="pdf"]');
    await page.waitForSelector("#pdfView:not([hidden]) .pdfview-page canvas");
    await calm(page);
    const look = await page.evaluate(() => {
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      const heading = box(".pdfview-heading");
      const close = box("#pdfViewClose");
      const zoom = box("#pdfViewZoom");
      const sheet = document.querySelector(".pdfview-page");
      const canvas = sheet.querySelector("canvas");
      const corner = canvas.getContext("2d").getImageData(4, 4, 1, 1).data;
      return {
        clear: close.right <= heading.left && heading.right <= zoom.left,
        count: getComputedStyle(document.querySelector(".pdfview-count")).display !== "none" &&
          box(".pdfview-count").right <= zoom.left,
        paper: [...corner.slice(0, 3)],
        save: box("#pdfViewSave"),
        bottom: box(".pdfview-bottom"),
        fits: sheet.offsetLeft >= 0 && sheet.offsetLeft + sheet.offsetWidth <= document.querySelector("#pdfViewPages").clientWidth,
        width: sheet.offsetWidth,
      };
    });
    assert.ok(look.clear, "el título no se encima con los botones");
    assert.ok(look.count, "se ve cuántas páginas son");
    assert.deepEqual(look.paper, [255, 255, 255], "la página es blanca también de noche");
    assert.ok(look.fits);
    assert.ok(look.save.bottom <= look.bottom.bottom && look.save.height >= 48);
    if (name.includes("ipad")) assert.ok(look.width <= 760, "en iPad la página no crece de más");
    assert.deepEqual(await smallTargets(page), []);
    await shot(name);
  });
}

// El inicio tiene el mini reproductor que abre ERA Música (fuera de Claude).
await scenario("inicio-musica-360", { ...SMALL, fake: {} }, async (page, shot) => {
  await online(page);
  await page.waitForSelector("#musicLine .icon");
  const bar = await page.$eval("#musicLine", (link) => ({
    href: link.getAttribute("href"),
    target: link.target,
    label: link.getAttribute("aria-label"),
    icons: link.querySelectorAll("svg.icon").length,
    fits: link.getBoundingClientRect().right <= document.documentElement.clientWidth,
    height: Math.round(link.getBoundingClientRect().height),
  }));
  assert.deepEqual(bar, {
    href: "https://emiliosretama-beep.github.io/Rea/musica/",
    target: "_blank",
    label: "Abrir ERA Música: portada, controles y letra (se abre aparte)",
    icons: 2,
    fits: true,
    height: bar.height,
  });
  assert.ok(bar.height >= 44, `alto ${bar.height}`);
  await page.$eval("#musicLine", (node) => node.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(700); // que termine la entrada del inicio
  await shot("54-inicio-musica-360");
  await page.click("#temaToggle");
  await page.waitForTimeout(200);
  await shot("55-inicio-musica-noche-360");
});

// El texto de ayuda de la caja cabe en un renglón en cada modo, aun con el
// botón de foto, en el teléfono más chico.
await scenario("caja-360", { ...SMALL, fake: {} }, async (page) => {
  await online(page);
  await page.waitForSelector("#attach:not([hidden])");
  for (const mode of ["general", "juegos", "escuela", "organizar"]) {
    await page.click(`#modes [data-mode="${mode}"]`);
    const { room, text: wide, placeholder } = await page.evaluate(() => {
      const input = document.querySelector("#input");
      const style = getComputedStyle(input);
      const context = document.createElement("canvas").getContext("2d");
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      return {
        placeholder: input.placeholder,
        room: input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
        text: context.measureText(input.placeholder).width,
      };
    });
    assert.ok(wide <= room, `«${placeholder}» mide ${Math.round(wide)} y caben ${Math.round(room)}`);
  }
});

// Donde la vista no deja mandar fotos ni guardar archivos, no hay botones.
await scenario(
  "sin-fotos-ni-pdf-390",
  { ...PHONE, fake: { images: false, downloads: false } },
  async (page) => {
    await online(page);
    assert.ok(await page.isHidden("#attach"));
    await say(page, "dame código para mover al jugador");
    await settled(page);
    assert.equal(await count(page, '[data-act="copy"]'), 1);
    assert.equal(await count(page, '[data-act="pdf"]'), 0);
  },
);

await scenario(
  "marcadores-390",
  { ...PHONE, fake: { tools: false } },
  async (page) => {
    await page.waitForFunction(
      () => document.querySelector("#status").textContent === "en línea",
    );
    await say(page, "anota llevar la cartulina");
    await settled(page);
    assert.equal((await lastCall(page)).tools, null);
    assert.match(await text(page, ".act"), /Tarea creada: llevar la cartulina/);
    assert.ok(!(await text(page, ".msg--assistant .md")).includes("[["));
  },
);

await scenario(
  "sin-memoria-390",
  { ...PHONE, fake: { db: false } },
  async (page, shot) => {
    await page.waitForFunction(
      () => document.querySelector("#status").textContent === "en línea",
    );
    assert.match(await text(page, "#noticeText"), /Sin memoria en esta vista/);
    await say(page, "anota algo de prueba");
    await settled(page);
    assert.equal(await text(page, "#taskCount"), "1");
    assert.match(
      (await lastCall(page)).turns[0].content,
      /no hay memoria guardada/,
    );
    await shot("10-sin-memoria-390");
  },
);

await scenario(
  "guardado-falla-390",
  { ...PHONE, fake: { dbFail: "quota_exceeded" } },
  async (page) => {
    await page.waitForFunction(
      () => document.querySelector("#status").textContent === "en línea",
    );
    await page.click("#openTasks");
    await page.fill("#taskInput", "No cabe");
    await page.click("#taskForm button");
    await page.waitForSelector("#toast:not([hidden])");
    assert.match(await text(page, "#toast"), /La memoria está llena/);
    assert.equal(await page.inputValue("#taskInput"), "No cabe");
  },
);

await scenario(
  "movimiento-reducido-390",
  { ...PHONE, fake: {}, reducedMotion: true },
  async (page) => {
    await page.waitForFunction(
      () => document.querySelector("#status").textContent === "en línea",
    );
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await say(page, "hola");
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    assert.equal(await text(page, "#status"), "pensando…");
    await settled(page);
  },
);

const DESKTOP = { width: 1280, height: 800, scale: 2 };

const spokenTexts = (page) =>
  page.evaluate(() => window.__spoken.filter((item) => item.text.trim()));
const pressed = (page) => page.getAttribute("#mic", "aria-pressed");
const dictate = (page, phrase) =>
  page.evaluate((heard) => window.__fakeDictate(heard), phrase);
const users = (page, total) =>
  page.waitForFunction(
    (wanted) => document.querySelectorAll(".msg--user").length === wanted,
    total,
  );
// Lo que tarda Jarvis en volver a escuchar después de callar.
const GRACE = 900;

// Con el micrófono de la plataforma: un toque abre la conversación y sigue
// escuchando turno tras turno. La voz es la del navegador, elegida como la del
// copiloto de Born to Rally.
await scenario(
  "voz-escritorio",
  { ...DESKTOP, fake: { dictation: true }, speech: { ms: 900 } },
  async (page, shot) => {
    await online(page);
    await page.waitForSelector("#mic:not([hidden])");
    await page.click("#mic");
    await status(page, "escuchando…");
    assert.equal(await pressed(page), "true");
    assert.match(await text(page, "#voiceHintText"), /Te escucho/);
    assert.deepEqual(await page.evaluate(() => window.__fakeCalls.dictation), [
      { language: "es" },
    ]);
    // El visor simulado dicta "anota comprar cartulina": se envía sola.
    await users(page, 1);
    assert.equal(
      await text(page, ".msg--user .bubble"),
      "anota comprar cartulina",
    );
    assert.match((await lastCall(page)).turns[0].content, /leer en voz alta/);
    await status(page, "hablando…");
    const said = await spokenTexts(page);
    assert.deepEqual(
      [said[0].voice, said[0].lang, said[0].rate, said[0].pitch],
      ["Jorge", "es-ES", 1.1, 0.9],
    );
    // Mientras Jarvis habla no escucha: si no, se contestaría a sí mismo.
    assert.equal(await dictate(page, " esto es el eco de Jarvis"), true);
    await status(page, "escuchando…");
    assert.equal(await count(page, ".msg--user"), 1);
    assert.equal(await page.inputValue("#input"), "");
    assert.equal(await pressed(page), "true");
    await shot("11-voz-escritorio");
    // Segundo turno sin tocar nada.
    await page.waitForTimeout(GRACE);
    await dictate(page, " y recuerda que mi examen es el viernes");
    await users(page, 2);
    assert.equal(
      await text(page, ".msg--user:nth-of-type(3) .bubble"),
      "y recuerda que mi examen es el viernes",
    );
    await status(page, "hablando…");
    await status(page, "escuchando…");
    // "Descansa" cierra la conversación sin pasar por la IA.
    const asked = await page.evaluate(() => window.__fakeCalls.sample.length);
    await page.waitForTimeout(GRACE);
    await dictate(page, " Jarvis, descansa");
    await page.waitForFunction(
      () =>
        document.querySelector("#mic").getAttribute("aria-pressed") === "false",
    );
    assert.equal(
      await page.evaluate(() => window.__fakeCalls.sample.length),
      asked,
    );
    assert.equal((await spokenTexts(page)).at(-1).text, "Aquí estaré.");
    await online(page);
    // Lo escrito a mano (Enter en teclado físico) no se lee en voz alta.
    const before = (await spokenTexts(page)).length;
    await page.fill("#input", "hola");
    await page.press("#input", "Enter");
    await settled(page);
    assert.equal(await count(page, ".msg--user"), 3);
    assert.equal((await spokenTexts(page)).length, before);
  },
);

// En iPhone y iPad no hay micrófono de la plataforma: se usa el dictado del
// teclado (aquí simulado tecleando) y el teclado se queda abierto entre turnos.
await scenario(
  "voz-teclado-390",
  { ...PHONE, fake: {}, speech: { ms: 700 } },
  async (page, shot) => {
    await online(page);
    assert.ok(await page.isVisible("#mic"));
    await page.click("#mic");
    assert.match(await text(page, "#voiceHintText"), /micrófono de tu teclado/);
    assert.equal(await page.evaluate(() => document.activeElement.id), "input");
    assert.equal(await text(page, "#status"), "escuchando…");
    assert.equal(await page.getAttribute("#app", "data-core"), "listening");
    // El toque en el micrófono desbloquea la voz con una frase muda.
    assert.equal(await page.evaluate(() => window.__spoken[0].volume), 0);
    await page.keyboard.type("qué tengo pendiente", { delay: 15 });
    assert.ok(
      await page.evaluate(() =>
        document.querySelector("#send").classList.contains("is-arming"),
      ),
    );
    await shot("16-voz-teclado-390");
    // Tras la pausa se envía solo y la conversación sigue abierta.
    await users(page, 1);
    assert.equal(await text(page, ".msg--user .bubble"), "qué tengo pendiente");
    assert.ok(await page.isVisible("#voiceHint"));
    assert.equal(await pressed(page), "true");
    assert.equal(await page.evaluate(() => document.activeElement.id), "input");
    assert.match((await lastCall(page)).turns[0].content, /leer en voz alta/);
    await status(page, "hablando…");
    assert.equal(await page.getAttribute("#send", "aria-label"), "Detener voz");
    // Lo que el dictado oiga mientras Jarvis habla se tira.
    await page.keyboard.type("eco", { delay: 10 });
    assert.equal(await page.inputValue("#input"), "");
    const said = await spokenTexts(page);
    assert.equal(said[0].voice, "Jorge");
    assert.match(said.map((item) => item.text).join(" "), /Respuesta simulada/);
    await shot("17-voz-hablando-390");
    await status(page, "escuchando…");
    await page.waitForTimeout(GRACE);
    // Segundo turno sin tocar ningún botón. Si el dictado vuelve a escribir lo
    // ya enviado, solo sale lo nuevo.
    await page.keyboard.type("qué tengo pendiente y anota comprar leche", {
      delay: 10,
    });
    await users(page, 2);
    assert.equal(
      await text(page, ".msg--user:nth-of-type(3) .bubble"),
      "y anota comprar leche",
    );
    await status(page, "hablando…");
    await status(page, "escuchando…");
    // El micrófono cierra la conversación y el teclado.
    await page.click("#mic");
    assert.ok(await page.isHidden("#voiceHint"));
    assert.notEqual(
      await page.evaluate(() => document.activeElement.id),
      "input",
    );
    await online(page);
    // Un mensaje escrito y enviado a mano no se lee.
    const before = (await spokenTexts(page)).length;
    await say(page, "hola");
    await settled(page);
    assert.equal((await spokenTexts(page)).length, before);
  },
);

// El panel Voz: mismas voces y mismo orden que el copiloto de Born to Rally.
await scenario(
  "voz-ajustes-390",
  { ...PHONE, fake: {} },
  async (page, shot) => {
    await online(page);
    await page.click("#openTasks");
    await page.click('#side [data-pane="voice"]');
    assert.ok(await page.isVisible("#paneVoice"));
    assert.ok(await page.isHidden("#paneTasks"));
    assert.deepEqual(
      await page.$$eval("#voiceSelect option", (nodes) =>
        nodes.map((node) => node.textContent),
      ),
      [
        "Automática (Jorge · ES ♂)",
        "Jorge · ES ♂",
        "Mónica · ES",
        "Juan · MX ♂",
        "Paulina · MX",
      ],
    );
    assert.deepEqual(await smallTargets(page), []);
    await shot("18-voz-ajustes-390");
    // Elegir una voz la deja oír al momento.
    await page.selectOption("#voiceSelect", "Juan");
    await page.waitForFunction(() =>
      window.__spoken.some((item) => item.text.includes("Soy ERA")),
    );
    let said = await spokenTexts(page);
    assert.ok(said.every((item) => item.voice === "Juan"));
    // El volumen también.
    await page.$eval("#voiceVolume", (node) => {
      node.value = "50";
      node.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await page.waitForFunction(() => window.__spoken.at(-1).volume === 0.5);
    // Lo elegido se recuerda en el dispositivo.
    await page.reload();
    await online(page);
    assert.equal(await page.inputValue("#voiceSelect"), "Juan");
    assert.equal(await page.inputValue("#voiceVolume"), "50");
    // Con la voz apagada, la conversación sigue pero sin leer las respuestas.
    await page.click("#openTasks");
    await page.click('#side [data-pane="voice"]');
    await page.uncheck("#voiceOn");
    await page.click("#closeSide");
    await page.click("#mic");
    await page.keyboard.type("hola Jarvis", { delay: 15 });
    await users(page, 1);
    await settled(page);
    said = await spokenTexts(page);
    assert.equal(said.length, 0);
  },
);

await scenario(
  "voz-sin-arranque-390",
  { ...PHONE, fake: {}, speech: { mute: true } },
  async (page) => {
    await online(page);
    await page.click("#mic");
    await page.keyboard.type("hola Jarvis", { delay: 15 });
    await users(page, 1);
    await settled(page);
    // Si el navegador no arranca la voz, se avisa y queda el botón Escuchar.
    await page.waitForSelector("#toast:not([hidden])");
    assert.match(await text(page, "#toast"), /no dejó que ERA hablara/);
    assert.equal(
      await text(page, '.msg--assistant [data-act="speak"]'),
      "Escuchar",
    );
    await status(page, "escuchando…");
  },
);

await scenario(
  "sin-voz-escritorio",
  { ...DESKTOP, fake: {}, speech: null },
  async (page) => {
    await online(page);
    // Sin micrófono de la plataforma ni teclado táctil no hay botón de hablar,
    // y sin voz en el navegador el panel lo dice.
    assert.ok(await page.isHidden("#mic"));
    assert.ok(await page.isDisabled("#voiceSelect"));
    assert.match(await text(page, "#voiceNote"), /no tiene voz/);
    await say(page, "dame código para mover al jugador");
    await settled(page);
    assert.equal(await count(page, '[data-act="speak"]'), 0);
    assert.equal(await count(page, '.msg--assistant [data-act="copy"]'), 1);
  },
);

await scenario(
  "escritorio-1280",
  { ...DESKTOP, fake: {} },
  async (page, shot) => {
    await page.waitForFunction(
      () => document.querySelector("#status").textContent === "en línea",
    );
    assert.ok(await page.isVisible("#paneTasks"));
    assert.ok(await page.isVisible("#paneMemory"));
    assert.ok(await page.isHidden("#openTasks"));
    await page.fill("#taskInput", "Estudiar mate");
    await page.press("#taskInput", "Enter");
    await page.fill("#memoryInput", "Mi examen de física es el viernes");
    await page.press("#memoryInput", "Enter");
    await page.waitForFunction(
      () => document.querySelectorAll("#memoryList .row").length === 1,
    );
    await shot("12-inicio-escritorio");
    await say(page, "anota subir el build a itch.io");
    await settled(page);
    await say(page, "dame código para mover al jugador");
    await settled(page);
    assert.equal(await count(page, "#taskList .row"), 2);
    await shot("13-chat-escritorio");
  },
);

await scenario(
  "ipad-horizontal",
  { width: 1180, height: 820, mobile: true, scale: 2, fake: {} },
  async (page, shot) => {
    await page.waitForFunction(
      () => document.querySelector("#status").textContent === "en línea",
    );
    assert.ok(await page.isVisible("#paneTasks"));
    await say(page, "dame una tabla comparando opciones");
    await settled(page);
    assert.equal(await count(page, ".table-wrap table"), 1);
    await shot("14-ipad-horizontal");
  },
);

await scenario(
  "ipad-vertical",
  { width: 820, height: 1180, mobile: true, scale: 2, fake: {} },
  async (page, shot) => {
    await page.waitForFunction(
      () => document.querySelector("#status").textContent === "en línea",
    );
    assert.ok(await page.isVisible("#openTasks"));
    await shot("15-ipad-vertical");
  },
);

await browser.close();
console.log(results.join("\n"));
if (results.some((line) => line.startsWith("FALLO"))) process.exitCode = 1;
