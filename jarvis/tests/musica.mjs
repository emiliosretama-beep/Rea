// Prueba de ERA Música (musica/index.html) con Spotify simulado: preparar
// (Client ID), conectar con PKCE, portada, pausa, siguiente, buscar y poner,
// el aviso de Premium y desconectar. En iPhone (claro y noche) y en iPad.
//   node scripts/build-musica.mjs && node tests/musica.mjs
// Lo que NO cubre: Safari real ni el Spotify real.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SPOTIFY_CLIENT, fakeSpotify } from "./fake-spotify.mjs";
import { routeFonts } from "./harness.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = fileURLToPath(new URL("../musica/", import.meta.url));
const shots = process.env.JARVIS_SHOTS ?? fileURLToPath(new URL("./.shots/", import.meta.url));
await mkdir(shots, { recursive: true });

// Como en GitHub Pages: la página vive en /Rea/musica/ (con R mayúscula, como el repositorio).
const server = createServer(async (request, response) => {
  const path = new URL(request.url, "http://x").pathname;
  const file = path === "/Rea/musica/" ? "index.html" : path === "/Rea/musica/icon-180.png" ? "icon-180.png" : "";
  if (!file) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { "content-type": file.endsWith(".png") ? "image/png" : "text/html; charset=utf-8" });
  response.end(await readFile(join(root, file)));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const PAGE = `http://127.0.0.1:${server.address().port}/Rea/musica/`;

const browser = await chromium.launch();
const results = [];

async function scenario(name, { width = 390, height = 844, dark = false, connected = false, idle = false, track = 1 } = {}, run) {
  const spotify = fakeSpotify();
  spotify.idle = idle;
  spotify.track = track;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "es-MX",
    colorScheme: dark ? "dark" : "light",
  });
  await routeFonts(context);
  await spotify.route(context);
  if (connected)
    await context.addInitScript(
      ([client]) => {
        if (!localStorage.getItem("jarvis:spotify:v1"))
          localStorage.setItem(
            "jarvis:spotify:v1",
            JSON.stringify({ clientId: client, token: { access: "tok-1", refresh: "ref-1", expires: Date.now() + 3600_000 } }),
          );
      },
      [SPOTIFY_CLIENT],
    );
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    // 403: el aviso de Premium, a propósito. 404 de LRCLIB: no tiene la
    // canción exacta y ERA la busca de otra forma (así contesta LRCLIB).
    const expected =
      /status of 403/.test(message.text()) ||
      (/status of 404/.test(message.text()) && message.location().url.startsWith("https://lrclib.net/api/get"));
    if (message.type() === "error" && !expected) errors.push(message.text());
  });
  const shot = (file) => page.screenshot({ path: join(shots, `${file}.png`) });
  try {
    await page.goto(PAGE);
    await run(page, shot, spotify);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.equal(wide, 0, "sin scroll de lado");
    const small = await page.evaluate(() =>
      [...document.querySelectorAll("button, input, a")]
        .filter((node) => node.offsetParent !== null)
        .filter((node) => {
          const box = node.getBoundingClientRect();
          return node.tagName !== "A" && (box.height < 44 || box.width < 44);
        })
        .map((node) => node.id || node.className),
    );
    assert.deepEqual(small, [], "todo se toca con el dedo (44 px)");
    assert.deepEqual(errors, [], "errores en consola");
    results.push(`ok    ${name}`);
  } catch (error) {
    await shot(`FALLO-${name}`).catch(() => {});
    results.push(`FALLO ${name}: ${error.message}`);
  } finally {
    await context.close();
  }
}

const toastSays = (page, text) =>
  page.waitForFunction((wanted) => document.querySelector("#toast").textContent.includes(wanted), text);

await scenario("musica-iphone", {}, async (page, shot, spotify) => {
  // 1. Preparar: la dirección exacta para pegar en Spotify.
  await page.waitForSelector("#setup:not([hidden])");
  assert.equal(await page.textContent("#redirect"), PAGE);
  assert.equal(await page.title(), "ERA Música");
  await shot("45-musica-preparar-390");
  await page.fill("#clientId", "no-es-un-id");
  await page.press("#clientId", "Enter");
  await toastSays(page, "32 letras");
  await page.fill("#clientId", SPOTIFY_CLIENT);
  await page.press("#clientId", "Enter");
  await page.waitForSelector("#connect:not([hidden])");

  // 2. Conectar: Spotify pide permiso y regresa con el código (PKCE).
  await page.click("#connectBtn");
  await toastSays(page, "Spotify conectado");
  const [token] = spotify.tokens;
  assert.equal(token.redirect_uri, PAGE);
  assert.equal(token.client_id, SPOTIFY_CLIENT);
  assert.equal(spotify.authorize.code_challenge, createHash("sha256").update(token.code_verifier).digest("base64url"));
  assert.equal(await page.evaluate(() => location.search), "");

  // 3. Lo que suena: portada, canción, avance.
  await page.waitForSelector("#cover:not([hidden])");
  assert.equal(await page.getAttribute("#cover", "src"), "https://i.scdn.co/image/c1-300");
  assert.equal(await page.textContent("#title"), "Canción de prueba");
  assert.equal(await page.textContent("#artist"), "Artista Uno");
  assert.equal(await page.textContent("#device"), "Sonando en iPhone");
  assert.equal(await page.getAttribute("#toggle", "aria-label"), "Pausar");
  // Se ve el ícono que corresponde (no solo la etiqueta).
  const icons = () =>
    page.evaluate(() => ["#toggle .icon-play", "#toggle .icon-pause"].map((sel) => getComputedStyle(document.querySelector(sel)).display !== "none"));
  assert.deepEqual(await icons(), [false, true], "sonando: se ve pausa");
  assert.match(await page.textContent("#progress"), /1:0\d\s*3:20/);
  assert.ok(await page.evaluate(() => document.body.style.getPropertyValue("--cover").includes("i.scdn.co")));
  await page.waitForTimeout(600); // la portada entra
  await shot("46-musica-sonando-390");

  // 4. Pausa, siguiente.
  await page.click("#toggle");
  await page.waitForFunction(() => document.querySelector("#toggle").getAttribute("aria-label") === "Seguir");
  assert.ok(await page.isVisible("#paused"));
  assert.deepEqual(await icons(), [true, false], "en pausa: se ve seguir");
  assert.ok(spotify.calls.some((call) => call.key === "PUT /v1/me/player/pause"));
  await page.click('[data-act="next"]');
  await page.waitForFunction(() => document.querySelector("#title").textContent === "Otra canción");
  assert.equal(await page.getAttribute("#cover", "src"), "https://i.scdn.co/image/c2-300");

  // 5. Buscar y poner.
  await page.fill("#query", "Kidd Keo");
  await page.press("#query", "Enter");
  await page.waitForSelector("#results .result");
  await page.click("#results .result");
  await toastSays(page, "Poniendo «Puesta desde ERA»");
  assert.deepEqual(JSON.parse(spotify.calls.findLast((call) => call.key === "PUT /v1/me/player/play").body), {
    uris: ["spotify:track:t3"],
  });
  await page.waitForFunction(() => document.querySelector("#title").textContent === "Puesta desde ERA");
  await page.$eval(".buscar", (node) => node.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(300);
  await shot("47-musica-buscar-390");

  // 6. Sin Premium: se explica.
  spotify.fail["POST /v1/me/player/next"] = [{ status: 403, message: "Premium required", reason: "PREMIUM_REQUIRED" }];
  await page.click('[data-act="next"]');
  await toastSays(page, "Spotify pide Premium");

  // 7. Desconectar: de vuelta a preparar.
  await page.click("#forget");
  await page.waitForSelector("#setup:not([hidden])");
});

await scenario("musica-noche", { dark: true, connected: true }, async (page, shot) => {
  await page.waitForSelector("#cover:not([hidden])");
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), "rgb(8, 11, 31)");
  await page.waitForTimeout(600);
  await shot("48-musica-noche-390");
});

await scenario("musica-sin-nada", { connected: true, idle: true }, async (page) => {
  // Spotify contesta 204: no suena nada. Se dice, sin portada ni avance.
  await page.waitForFunction(() => document.querySelector("#title").textContent === "No está sonando nada");
  assert.ok(await page.isVisible("#coverEmpty"));
  assert.ok(await page.isHidden("#progress"));
  assert.equal(await page.getAttribute("#toggle", "aria-label"), "Seguir");
});

await scenario("musica-letra", { connected: true }, async (page, shot, spotify) => {
  await page.waitForSelector("#cover:not([hidden])");
  await page.click("#lyricsOpen");
  await page.waitForSelector("#lines:not([hidden]) li");
  // Se pidió a LRCLIB con lo que suena, identificándose como ERA Música.
  const [first] = spotify.lyrics;
  assert.equal(first.path, "/api/get");
  assert.deepEqual(first.params, { track_name: "Canción de prueba", artist_name: "Artista Uno", album_name: "Álbum de prueba", duration: "200" });
  assert.match(first.client, /^ERA Musica/);
  assert.equal(await page.textContent("#lyricsTitle"), "Canción de prueba");
  // Va en 1:05: la segunda línea brilla, la primera ya pasó; el silencio es «♪».
  await page.waitForFunction(() => document.querySelector("#lines .ahora")?.textContent === "Segunda línea de prueba");
  assert.equal(await page.$$eval("#lines .ya", (rows) => rows.length), 1);
  assert.deepEqual(await page.$$eval("#lines button", (rows) => rows.map((row) => row.textContent)), [
    "Primera línea de prueba",
    "Segunda línea de prueba",
    "Tercera línea de prueba",
    "♪",
    "Quinta línea de prueba",
  ]);
  assert.equal(await page.evaluate(() => document.activeElement.id), "lyricsClose");
  await page.waitForTimeout(700); // que termine de centrarse
  await shot("52-letra-390");
  // Tocar una línea salta ahí en Spotify.
  await page.click("#lines li:nth-child(3) button");
  await page.waitForFunction(() => document.querySelector("#lines .ahora")?.textContent === "Tercera línea de prueba");
  assert.equal(spotify.calls.findLast((call) => call.key === "PUT /v1/me/player/seek") !== undefined, true);
  assert.equal(spotify.progress, 75000);
  // Siguiente desde la letra: la nueva solo existe sin tiempos (se encuentra al buscar).
  await page.click('.controles--mini [data-act="next"]');
  await page.waitForSelector("#lyricsText:not([hidden])");
  assert.equal(await page.textContent("#lyricsTitle"), "Otra canción");
  assert.match(await page.textContent("#lyricsText"), /Letra sin tiempos/);
  assert.deepEqual(spotify.lyrics.slice(-2).map((call) => call.path), ["/api/get", "/api/search"]);
  // La pausa de la letra también cambia la del reproductor.
  await page.click(".controles--mini .js-toggle");
  await page.waitForFunction(() => document.querySelector("#toggle").getAttribute("aria-label") === "Seguir");
  // Escape cierra y regresa el foco al botón «Letra».
  await page.keyboard.press("Escape");
  await page.waitForSelector("#lyrics", { state: "hidden" });
  assert.equal(await page.evaluate(() => document.activeElement.id), "lyricsOpen");
});

await scenario("musica-sin-letra", { connected: true, track: 3, dark: true }, async (page, shot) => {
  await page.waitForSelector("#cover:not([hidden])");
  await page.click("#lyricsOpen");
  await page.waitForFunction(() => /No encontré la letra/.test(document.querySelector("#lyricsNote").textContent));
  await shot("53-sin-letra-noche-390");
});

await scenario("musica-ipad", { width: 1180, height: 820, connected: true }, async (page, shot) => {
  await page.waitForSelector("#cover:not([hidden])");
  // Portada a la izquierda y controles a la derecha.
  const [cover, info] = await page.evaluate(() =>
    [".portada", ".info"].map((sel) => document.querySelector(sel).getBoundingClientRect().left),
  );
  assert.ok(info > cover + 300, `${cover} / ${info}`);
  await page.waitForTimeout(600);
  await shot("49-musica-ipad");
});

await browser.close();
server.close();
console.log(results.join("\n"));
if (results.some((line) => line.startsWith("FALLO"))) process.exitCode = 1;
