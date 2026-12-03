import { deflateSync } from "node:zlib";

// Spotify simulado con las rutas de Playwright: permiso (PKCE), token, lo
// que suena, pausa/seguir, siguiente, buscar y poner, y las portadas.
// `fake.fail["POST /v1/me/player/next"] = [{ status, message, reason }]`
// hace que la siguiente llamada falle así.

export const SPOTIFY_CLIENT = "0123456789abcdef0123456789abcdef";
// Portadas de prueba: PNG de 120×120 con un degradado distinto por canción.
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes) {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const check = Buffer.alloc(4);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, check]);
}
const PALETTES = [
  [[255, 94, 58], [70, 30, 120]],
  [[20, 160, 140], [20, 40, 90]],
  [[250, 200, 60], [200, 40, 90]],
];
export function coverPng(n, size = 120) {
  const [from, to] = PALETTES[(n - 1) % PALETTES.length];
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 2;
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    for (let x = 0; x < size; x++) {
      const t = (x + y) / (2 * size);
      row.set(from.map((c, i) => Math.round(c + (to[i] - c) * t)), 1 + x * 3);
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

export function fakeSpotify() {
  const fake = { calls: [], tokens: [], playing: true, track: 1, idle: false, fail: {} };
  const track = (n) => ({
    name: n === 1 ? "Canción de prueba" : n === 2 ? "Otra canción" : "Puesta desde ERA",
    uri: `spotify:track:t${n}`,
    duration_ms: 200000,
    artists: [{ name: "Artista Uno" }],
    album: {
      name: "Álbum de prueba",
      images: [640, 300, 64].map((size) => ({ url: `https://i.scdn.co/image/c${n}-${size}`, width: size, height: size })),
    },
    external_urls: { spotify: `https://open.spotify.com/track/t${n}` },
  });
  fake.route = async (context) => {
    // Spotify pide permiso y regresa con ?code=…&state=… a la página.
    await context.route("https://accounts.spotify.com/authorize?**", (route) => {
      const url = new URL(route.request().url());
      fake.authorize = Object.fromEntries(url.searchParams);
      const back = `${url.searchParams.get("redirect_uri")}?code=codigo-1&state=${url.searchParams.get("state")}`;
      return route.fulfill({ contentType: "text/html", body: `<script>location.replace(${JSON.stringify(back)})</script>` });
    });
    await context.route("https://accounts.spotify.com/api/token", (route) => {
      fake.tokens.push(Object.fromEntries(new URLSearchParams(route.request().postData())));
      return route.fulfill({
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify({ access_token: "tok-1", refresh_token: "ref-1", expires_in: 3600 }),
      });
    });
    await context.route("https://i.scdn.co/**", (route) => {
      const n = Number(route.request().url().match(/\/c(\d+)-/)?.[1] ?? 1);
      return route.fulfill({ contentType: "image/png", body: coverPng(n) });
    });
    await context.route("https://api.spotify.com/**", (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, PUT, POST" };
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      const key = `${request.method()} ${url.pathname}`;
      fake.calls.push({ key, auth: request.headers().authorization, body: request.postData() });
      const failure = fake.fail[key]?.shift();
      if (failure)
        return route.fulfill({ status: failure.status, headers: cors, contentType: "application/json", body: JSON.stringify({ error: failure }) });
      const empty = () => route.fulfill({ status: 204, headers: cors });
      // fake.idle: no suena nada (Spotify contesta 204 sin cuerpo).
      if (key === "GET /v1/me/player" && fake.idle) return empty();
      if (key === "GET /v1/me/player")
        return route.fulfill({
          headers: cors,
          contentType: "application/json",
          body: JSON.stringify({ is_playing: fake.playing, progress_ms: 65000, device: { name: "iPhone" }, item: track(fake.track) }),
        });
      if (key === "PUT /v1/me/player/pause") {
        fake.playing = false;
        return empty();
      }
      if (key === "PUT /v1/me/player/play") {
        fake.playing = true;
        if (request.postData()) fake.track = 3;
        return empty();
      }
      if (key === "POST /v1/me/player/next") {
        fake.track = 2;
        return empty();
      }
      if (key === "GET /v1/search")
        return route.fulfill({
          headers: cors,
          contentType: "application/json",
          body: JSON.stringify({ tracks: { items: [track(3)] } }),
        });
      return route.fulfill({ status: 404, headers: cors, body: "{}" });
    });
  };
  return fake;
}

