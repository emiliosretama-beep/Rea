// Prueba de punta a punta de la versión independiente: la página que sirve el
// Worker real (`wrangler dev`), un Claude simulado, y el micrófono y la voz
// del navegador simulados. Recorre una conversación por voz sin tocar botones.
//   node scripts/build-online.mjs && node tests/site.mjs
// Lo que NO cubre: Safari real, el micrófono real ni la IA real.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { routeFonts, settled } from "./harness.mjs";
import { CLAVE, startLocalWorker } from "./localworker.mjs";
import { SPOTIFY_CLIENT, fakeSpotify } from "./fake-spotify.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const here = fileURLToPath(new URL("./", import.meta.url));
const shots =
  process.env.JARVIS_SHOTS ??
  fileURLToPath(new URL("./.shots/", import.meta.url));
await mkdir(shots, { recursive: true });

const local = await startLocalWorker({ mockPort: 8793, port: 8794 });
const browser = await chromium.launch();
const results = [];

async function scenario(name, { recognition = {}, setup } = {}, run) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "es-MX",
  });
  await routeFonts(context);
  await context.addInitScript(
    `window.__JARVIS_RECOGNITION__ = ${JSON.stringify(recognition)};
     window.__JARVIS_SPEECH__ = { ms: 300 };`,
  );
  await context.addInitScript({ path: join(here, "fake-recognition.js") });
  await context.addInitScript({ path: join(here, "fake-speech.js") });
  if (setup) await setup(context);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    // 401: la clave equivocada; 403: el aviso de Premium (los dos a propósito).
    if (message.type() === "error" && !/status of 40[13]/.test(message.text()))
      errors.push(message.text());
  });
  const shot = (file) => page.screenshot({ path: join(shots, `${file}.png`) });
  try {
    await page.goto(local.base);
    await run(page, shot);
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
const status = (page, value) =>
  page.waitForFunction(
    (wanted) => document.querySelector("#status").textContent === wanted,
    value,
    { timeout: 15000 },
  );
const hear = (page, words) =>
  page.waitForFunction((heard) => window.__hear(heard), words, {
    timeout: 15000,
  });
const users = (page, total) =>
  page.waitForFunction(
    (wanted) => document.querySelectorAll(".msg--user").length === wanted,
    total,
  );
const spoken = (page) =>
  page.evaluate(() =>
    window.__spoken.filter((item) => item.text.trim()).map((item) => item.text),
  );
const lastAsked = () => local.received.at(-1)?.body;
const ASLEEP = "esperando «Jarvis»";

async function unlock(page) {
  await page.waitForSelector("#keyGate:not([hidden])");
  await page.fill("#keyInput", CLAVE);
  await page.press("#keyInput", "Enter");
  await page.waitForSelector("#keyGate", { state: "hidden" });
}

await scenario("clave-y-manos-libres", {}, async (page, shot) => {
  // La clave equivocada no entra.
  await page.waitForSelector("#keyGate:not([hidden])");
  await shot("20-clave-390");
  await page.fill("#keyInput", "otra-clave");
  await page.press("#keyInput", "Enter");
  await page.waitForFunction(() =>
    document
      .querySelector("#keyError")
      .textContent.includes("no es la de ERA"),
  );
  await page.fill("#keyInput", CLAVE);
  await page.press("#keyInput", "Enter");
  await page.waitForSelector("#keyGate", { state: "hidden" });

  // Escucha solo, dormido: lo que no empieza con «Jarvis» no se envía.
  await status(page, ASLEEP);
  assert.equal(
    await page.evaluate(() => window.__recognition.langs[0]),
    "es-MX",
  );
  await hear(page, "hola a todos qué tal");
  await page.waitForTimeout(1500);
  assert.equal(await page.locator(".msg--user").count(), 0);
  assert.equal(local.received.length, 0);
  await shot("21-esperando-390");

  // «Jarvis, …» sí: se envía solo, Claude contesta y Jarvis lo dice en voz alta.
  local.setReply({ text: "No tienes pendientes, Emilio. ¿Anoto algo?" });
  await hear(page, "Jarvis, qué tengo pendiente");
  await users(page, 1);
  assert.equal(await text(page, ".msg--user .bubble"), "qué tengo pendiente");
  await status(page, "hablando…");
  // Mientras habla, el micrófono se apaga para no oírse.
  assert.equal(await page.evaluate(() => window.__recognition.active), null);
  assert.ok((await page.evaluate(() => window.__recognition.aborts)) >= 1);
  assert.match(lastAsked().system, /leer en voz alta/);
  assert.deepEqual(lastAsked().output_config, { effort: "low" });
  await shot("22-hablando-390");

  // Al callar vuelve a escuchar, y hay unos segundos para seguir sin «Jarvis».
  await status(page, "escuchando…");
  local.setReply({ text: "Listo, ya lo anoté.\n[[tarea: comprar leche]]" });
  await hear(page, "anota comprar leche");
  await users(page, 2);
  await settled(page);
  assert.match(
    await text(page, ".msg--assistant:last-child .act"),
    /Tarea creada: comprar leche/,
  );
  assert.ok(
    !(await text(page, ".msg--assistant:last-child .md")).includes("[["),
  );
  assert.equal(await text(page, "#taskCount"), "1");
  const said = await spoken(page);
  assert.ok(said.includes("Listo, ya lo anoté."));
  assert.ok(!said.join(" ").includes("[["));

  // La tarea quedó guardada en el Worker.
  await page.waitForFunction(async (clave) => {
    const response = await fetch("/api/data", {
      headers: { authorization: `Bearer ${clave}` },
    });
    const state = await response.json();
    return state.tasks.some((task) => task.text === "comprar leche");
  }, CLAVE);

  // «Descansa» lo duerme hasta volver a oír «Jarvis».
  await status(page, "escuchando…");
  const asked = local.received.length;
  await hear(page, "descansa");
  await status(page, ASLEEP);
  assert.equal(local.received.length, asked);

  // Solo «Jarvis»: contesta «Dime.» y espera la orden.
  await hear(page, "Jarvis");
  await page.waitForFunction(() =>
    window.__spoken.some((item) => item.text === "Dime."),
  );
  await status(page, "escuchando…");

  // Al volver a abrir: la clave y las tareas siguen ahí, y escucha solo.
  await page.reload();
  await status(page, ASLEEP);
  assert.ok(await page.isHidden("#keyGate"));
  await page.waitForFunction(
    () => document.querySelector("#taskCount").textContent === "1",
  );
});

await scenario(
  "safari-pide-un-toque",
  { recognition: { needsGesture: true } },
  async (page, shot) => {
    await unlock(page);
    // Sin un toque el navegador no deja escuchar: espera el primero.
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => window.__recognition.active), null);
    assert.equal(await text(page, "#status"), "en línea");
    // Un toque en cualquier parte (no en un botón concreto) lo enciende.
    await page.mouse.click(195, 420);
    await status(page, "escuchando…");
    await shot("23-tras-un-toque-390");
    local.setReply({ text: "Aquí estoy." });
    await hear(page, "cuánto es dos más dos");
    await users(page, 1);
    // Tras hablar vuelve a escuchar solo, sin otro toque.
    await status(page, "escuchando…");
  },
);

await scenario("apagar-el-microfono", {}, async (page) => {
  await unlock(page);
  await status(page, ASLEEP);
  await page.click("#mic");
  await status(page, "en línea");
  // Se recuerda: al volver ya no escucha solo.
  await page.reload();
  await page.waitForTimeout(800);
  assert.equal(await text(page, "#status"), "en línea");
  assert.equal(await page.evaluate(() => window.__recognition.starts), 0);
  // El micrófono lo vuelve a encender, ya despierto.
  await page.click("#mic");
  await status(page, "escuchando…");
});


// Spotify con su propia API (spotify.js): Spotify simulado con las rutas de
// Playwright. Recorre conectar (PKCE), portada, pausa, siguiente, buscar y
// poner, y el aviso de Premium.
const spotify = fakeSpotify();
await scenario("spotify-completo", { setup: spotify.route }, async (page, shot) => {
  const MUSIC = '[data-page="p-panel"] .tile--music';
  await unlock(page);
  await page.click("#openDesk");
  await page.click('.desk-tab[data-goto="p-panel"]');
  await page.waitForSelector(`${MUSIC} [data-music-setup]`);
  // Primero los pasos: la dirección exacta para pegar en Spotify.
  assert.equal(await text(page, `${MUSIC} .music-uri`), `${local.base}/`);
  await page.$eval(MUSIC, (node) => node.scrollIntoView({ block: "start" }));
  await shot("43-spotify-preparar-390");
  await page.fill(`${MUSIC} [data-music-setup] input`, "no-es-un-id");
  await page.press(`${MUSIC} [data-music-setup] input`, "Enter");
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("32 letras"));
  await page.fill(`${MUSIC} [data-music-setup] input`, SPOTIFY_CLIENT);
  await page.press(`${MUSIC} [data-music-setup] input`, "Enter");
  await page.waitForSelector(`${MUSIC} [data-music="connect"]`);

  // Conectar: va a Spotify y regresa con el código; se cambia por el token.
  await page.click(`${MUSIC} [data-music="connect"]`);
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("Spotify conectado"));
  const [token] = spotify.tokens;
  assert.equal(token.grant_type, "authorization_code");
  assert.equal(token.code, "codigo-1");
  assert.equal(token.client_id, SPOTIFY_CLIENT);
  assert.equal(token.redirect_uri, `${local.base}/`);
  assert.equal(token.code_verifier.length, 64);
  const { createHash } = await import("node:crypto");
  assert.equal(
    spotify.authorize.code_challenge,
    createHash("sha256").update(token.code_verifier).digest("base64url"),
    "el reto PKCE es el SHA-256 del verificador",
  );
  assert.equal(spotify.authorize.code_challenge_method, "S256");
  assert.equal(
    spotify.authorize.scope,
    "user-read-currently-playing user-read-playback-state user-modify-playback-state",
  );
  assert.equal(await page.evaluate(() => location.search), "", "la barra queda sin ?code");

  // Abrir Panel desde el aviso: portada, canción y avance.
  await page.click("#toast button");
  await page.waitForSelector(`${MUSIC} img.music-cover`);
  assert.equal(await page.getAttribute(`${MUSIC} img.music-cover`, "src"), "https://i.scdn.co/image/c1-300");
  assert.equal(await text(page, `${MUSIC} .music-title`), "Canción de prueba");
  assert.equal(await text(page, `${MUSIC} .music-album`), "Álbum de prueba");
  assert.equal(await page.getAttribute(`${MUSIC} .music-bar`, "aria-valuemax"), "200");
  assert.match(await text(page, `${MUSIC} .music-progress`), /^1:0\d.*3:20$/);
  assert.equal(spotify.calls.find((call) => call.key === "GET /v1/me/player").auth, "Bearer tok-1");

  // Pausa: se ve al momento y Spotify recibe la orden.
  await page.click(`${MUSIC} [data-music="pause"]`);
  await page.waitForSelector(`${MUSIC} [data-music="play"]`);
  assert.ok(spotify.calls.some((call) => call.key === "PUT /v1/me/player/pause"));
  assert.equal(await text(page, `${MUSIC} .music-paused`), "En pausa");
  // Siguiente: llega la otra canción con su portada.
  await page.click(`${MUSIC} [data-music="next"]`);
  await page.waitForFunction(
    (sel) => document.querySelector(sel)?.textContent === "Otra canción",
    `${MUSIC} .music-title`,
  );
  assert.equal(await page.getAttribute(`${MUSIC} img.music-cover`, "src"), "https://i.scdn.co/image/c2-300");

  // Buscar y poner una canción aquí mismo.
  await page.fill(`${MUSIC} .music-search input`, "Kidd Keo");
  await page.press(`${MUSIC} .music-search input`, "Enter");
  await page.waitForSelector(`${MUSIC} [data-music-play]`);
  assert.equal(await page.getAttribute(`${MUSIC} [data-music-play]`, "data-music-play"), "spotify:track:t3");
  await page.click(`${MUSIC} [data-music-play]`);
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("Poniendo «Puesta desde ERA»"));
  const play = spotify.calls.findLast((call) => call.key === "PUT /v1/me/player/play");
  assert.deepEqual(JSON.parse(play.body), { uris: ["spotify:track:t3"] });
  await page.waitForFunction(
    (sel) => document.querySelector(sel)?.textContent === "Puesta desde ERA",
    `${MUSIC} .music-title`,
  );
  await page.$eval(MUSIC, (node) => node.scrollIntoView({ block: "start" }));
  await page.waitForTimeout(300);
  await shot("44-spotify-completo-390");

  // Sin Premium, Spotify dice 403: se explica.
  spotify.fail["POST /v1/me/player/next"] = [{ status: 403, message: "Player command failed: Premium required", reason: "PREMIUM_REQUIRED" }];
  await page.click(`${MUSIC} [data-music="next"]`);
  await page.waitForFunction(() => document.querySelector("#toast").textContent.includes("Spotify pide Premium"));

  // Desconectar: vuelve a los pasos.
  await page.click(`${MUSIC} [data-music="forget"]`);
  await page.waitForSelector(`${MUSIC} [data-music-setup]`);
});

await browser.close();
await local.stop();
console.log(results.join("\n"));
if (results.some((line) => line.startsWith("FALLO"))) process.exitCode = 1;
