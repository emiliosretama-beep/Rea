// garment3d.js — Modelos 3D de prendas para Percha.
// Construye cada prenda con geometría paramétrica (three.js r128) a partir de
// la "ficha" que Claude saca de la foto: tipo, mangas, cuello, corte, largo,
// tela, patrón y colores. Todas las prendas comparten un maniquí invisible
// (piso en y=0, cintura en y≈1), así que un outfit completo es solo sumarlas.
(function () {
  "use strict";

  /* ---------- Ficha de la prenda (no necesita three.js) ---------- */
  const SUB = {
    top: ["tshirt", "shirt", "polo", "hoodie", "sweater", "tank", "blouse"],
    bottom: ["jeans", "pants", "shorts", "skirt", "joggers"],
    dress: ["dress"],
    outer: ["jacket", "coat", "zip_hoodie", "vest", "blazer", "puffer"],
    shoes: ["sneaker", "boot", "heel", "sandal", "loafer"],
    acc: ["bag", "backpack", "cap", "hat", "belt", "scarf"],
  };
  const SUBL = {
    tshirt: "Playera", shirt: "Camisa", polo: "Polo", hoodie: "Sudadera", sweater: "Suéter",
    tank: "De tirantes", blouse: "Blusa", jeans: "Jeans", pants: "Pantalón", shorts: "Shorts",
    skirt: "Falda", joggers: "Jogger", dress: "Vestido", jacket: "Chamarra", coat: "Abrigo",
    zip_hoodie: "Sudadera con cierre", vest: "Chaleco", blazer: "Saco", puffer: "Chamarra acolchada",
    sneaker: "Tenis", boot: "Bota", heel: "Tacón", sandal: "Sandalia", loafer: "Mocasín",
    bag: "Bolsa", backpack: "Mochila", cap: "Gorra", hat: "Sombrero", belt: "Cinturón", scarf: "Bufanda",
  };
  const OPTS = {
    pattern: { solid: "Liso", stripes: "Rayas", plaid: "Cuadros escoceses", check: "Cuadritos", dots: "Puntos", denim: "Mezclilla", knit: "Tejido", print: "Estampado (tela de la foto)" },
    material: { cotton: "Algodón", denim: "Mezclilla", knit: "Punto", leather: "Piel", nylon: "Nylon", wool: "Lana", silk: "Seda", canvas: "Lona", suede: "Gamuza" },
    sleeve: { none: "Sin mangas", short: "Cortas", long: "Largas" },
    length: { short: "Corto", regular: "Normal", long: "Largo" },
    fit: { slim: "Ajustado", regular: "Normal", loose: "Holgado" },
    collar: { crew: "Redondo", v: "En V", shirt: "De camisa", hood: "Con gorro", none: "Sin cuello" },
  };
  const DETAILS = ["buttons", "zipper", "pockets", "laces", "drawstring", "logo"];
  // Lo típico de cada tipo; la IA o la persona lo pueden cambiar.
  const BASE = {
    tshirt: { sleeve: "short", collar: "crew", material: "cotton" },
    shirt: { sleeve: "long", collar: "shirt", material: "cotton", details: ["buttons"] },
    polo: { sleeve: "short", collar: "shirt", material: "cotton", details: ["buttons"] },
    hoodie: { sleeve: "long", collar: "hood", material: "knit", fit: "loose", details: ["pockets", "drawstring"] },
    sweater: { sleeve: "long", collar: "crew", material: "knit", pattern: "knit" },
    tank: { sleeve: "none", collar: "crew", material: "cotton" },
    blouse: { sleeve: "long", collar: "v", material: "silk", fit: "loose" },
    jeans: { length: "long", material: "denim", pattern: "denim", details: ["pockets"] },
    pants: { length: "long", material: "cotton" },
    shorts: { length: "short", material: "cotton" },
    skirt: { length: "short", material: "cotton" },
    joggers: { length: "long", material: "knit", fit: "loose", details: ["drawstring"] },
    dress: { sleeve: "none", length: "regular", collar: "none", material: "cotton" },
    jacket: { sleeve: "long", collar: "shirt", material: "nylon", details: ["zipper"] },
    coat: { sleeve: "long", collar: "shirt", material: "wool", length: "long", details: ["buttons"] },
    zip_hoodie: { sleeve: "long", collar: "hood", material: "knit", details: ["zipper", "drawstring"] },
    vest: { sleeve: "none", collar: "none", material: "nylon", details: ["zipper"] },
    blazer: { sleeve: "long", collar: "shirt", material: "wool", details: ["buttons"] },
    puffer: { sleeve: "long", collar: "crew", material: "nylon", details: ["zipper"] },
    sneaker: { material: "canvas", details: ["laces"] },
    boot: { material: "suede" },
    heel: { material: "leather" },
    sandal: { material: "leather" },
    loafer: { material: "leather" },
    bag: { material: "canvas" }, backpack: { material: "nylon" }, cap: { material: "cotton" },
    hat: { material: "wool" }, belt: { material: "leather" }, scarf: { material: "knit" },
  };
  const hex = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c.toLowerCase() : d);
  const box = (b) =>
    Array.isArray(b) && b.length === 4 && b.every((v) => typeof v === "number" && v >= 0 && v <= 1) && b[2] > 0.02 && b[3] > 0.02
      ? b.map((v) => Math.round(v * 1000) / 1000)
      : null;
  function normalize(s, cat, color) {
    s = s && typeof s === "object" ? s : {};
    const subs = SUB[cat] || SUB.top;
    const sub = subs.includes(s.sub) ? s.sub : subs[0];
    const b = BASE[sub] || {};
    const DEF = { material: "cotton", sleeve: "short", length: "regular", fit: "regular", collar: "crew" };
    const pick = (k) => (OPTS[k][s[k]] ? s[k] : OPTS[k][b[k]] ? b[k] : DEF[k]);
    const main = hex(s.color || color, "#9a96a0");
    const out = {
      sub, color: main, color2: hex(s.color2, sub === "sneaker" ? "#f2f2f0" : main),
      pattern: OPTS.pattern[s.pattern] ? s.pattern : b.pattern || "solid",
      material: pick("material"), sleeve: pick("sleeve"), length: pick("length"), fit: pick("fit"), collar: pick("collar"),
      details: (Array.isArray(s.details) ? s.details : b.details || []).filter((d) => DETAILS.includes(d)).slice(0, 6),
    };
    return out;
  }

  const api = { SUB, SUBL, OPTS, normalize, box, ok: false };
  window.G3D = api;
  const T = window.THREE;
  if (!T) return;
  try {
    const c = document.createElement("canvas");
    if (!(c.getContext("webgl") || c.getContext("experimental-webgl"))) return;
  } catch (e) {
    return;
  }
  api.ok = true;

  /* ---------- Utilidades ---------- */
  function hashStr(s) {
    let h = 2166136261;
    for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return h >>> 0;
  }
  function rng(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Pliegues: suma de ondas con fase propia de cada prenda (siempre igual para la misma).
  function folds(rand, amp, opts = {}) {
    const w = [];
    for (let k = 0; k < 5; k++) w.push([2 + Math.floor(rand() * 6), (rand() - 0.5) * 22, rand() * 6.28, amp * (0.4 + rand() * 0.6) / (k + 1)]);
    const grow = opts.grow; // [yTop, yBottom]: más pliegues hacia abajo
    return (a, y) => {
      let v = 0;
      for (const [fa, fy, p, m] of w) v += m * Math.sin(fa * a + fy * y + p);
      if (grow) v *= 1 + 2.2 * Math.min(1, Math.max(0, (grow[0] - y) / (grow[0] - grow[1])));
      return v;
    };
  }
  function interp(prof, y) {
    if (y <= prof[0][0]) return [prof[0][1], prof[0][2]];
    for (let i = 1; i < prof.length; i++) {
      if (y <= prof[i][0]) {
        const [y0, a0, b0] = prof[i - 1], [y1, a1, b1] = prof[i];
        let t = (y - y0) / (y1 - y0);
        t = t * t * (3 - 2 * t);
        return [a0 + (a1 - a0) * t, b0 + (b1 - b0) * t];
      }
    }
    const l = prof[prof.length - 1];
    return [l[1], l[2]];
  }
  const SQ = 2.7; // superelipse: torso más plano de frente que un cilindro
  function ring(a, rx, rz) {
    const c = Math.cos(a), s = Math.sin(a);
    return [rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / SQ), rz * Math.sign(s) * Math.pow(Math.abs(s), 2 / SQ)];
  }
  // Superficie del cuerpo: perfil [y, ancho, fondo] barrido alrededor de y.
  // a0..a1 en radianes (frente = π/2). `off` la despega para parches encima.
  function surface(prof, fold, o = {}) {
    const N = o.seg || 64, M = o.rows || 44;
    const y0 = o.y0 ?? prof[0][0], y1 = o.y1 ?? prof[prof.length - 1][0];
    const a0 = o.a0 ?? 0, a1 = o.a1 ?? Math.PI * 2, off = o.off || 0;
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= M; j++) {
      const y = y0 + ((y1 - y0) * j) / M;
      const [rx, rz] = interp(prof, y);
      for (let i = 0; i <= N; i++) {
        const a = a0 + ((a1 - a0) * i) / N;
        const f = 1 + (fold ? fold(a, y) : 0);
        const [x, z] = ring(a, rx * f + off, rz * f + off);
        pos.push(x, y, z);
        uv.push(((a - a0) * (rx + rz)) / 2 / 0.1, (y - y0) / 0.1);
      }
    }
    for (let j = 0; j < M; j++)
      for (let i = 0; i < N; i++) {
        const p = j * (N + 1) + i, q = p + N + 1;
        idx.push(p, p + 1, q, q, p + 1, q + 1);
      }
    const g = new T.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }
  function pointOn(prof, fold, a, y, off = 0) {
    const [rx, rz] = interp(prof, y);
    const f = 1 + (fold ? fold(a, y) : 0);
    const [x, z] = ring(a, rx * f + off, rz * f + off);
    return new T.Vector3(x, y, z);
  }
  // Tubo con pliegues (mangas, piernas). Sale hacia abajo desde el origen.
  function tube(r0, r1, len, fold, o = {}) {
    const g = new T.CylinderGeometry(r1, r0, len, o.seg || 36, o.rows || 18, true);
    g.translate(0, -len / 2, 0);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x);
      const f = 1 + (fold ? fold(a, -y / len) : 0);
      p.setXYZ(i, x * f, y, z * f * (o.flat || 0.92));
      uv.setXY(i, (uv.getX(i) * 2 * Math.PI * r0) / 0.1, (uv.getY(i) * len) / 0.1);
    }
    g.computeVertexNormals();
    return g;
  }
  function uvs(g, su, sv) {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
    return g;
  }
  function roundBox(w, h, d, r) {
    const g = new T.BoxGeometry(w, h, d, 10, 10, 10);
    const p = g.attributes.position, v = new T.Vector3(), c = new T.Vector3();
    const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      c.set(Math.max(-ix, Math.min(ix, v.x)), Math.max(-iy, Math.min(iy, v.y)), Math.max(-iz, Math.min(iz, v.z)));
      v.sub(c).normalize().multiplyScalar(r).add(c);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 0.1, (uv.getY(i) * h) / 0.1);
    g.computeVertexNormals();
    return g;
  }

  /* ---------- Telas ---------- */
  const imgCache = new Map();
  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    if (!imgCache.has(src))
      imgCache.set(src, new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
    return imgCache.get(src);
  }
  const shade = (h, k) => {
    const n = parseInt(h.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  };
  function fabricCanvas(kind, c1, c2, rand, patch) {
    const S = 256, cv = document.createElement("canvas");
    cv.width = cv.height = S;
    const x = cv.getContext("2d");
    x.fillStyle = c1; x.fillRect(0, 0, S, S);
    if (kind === "print" && patch) {
      x.drawImage(patch, 0, 0, S / 2, S / 2);
      x.save(); x.translate(S, 0); x.scale(-1, 1); x.drawImage(patch, 0, 0, S / 2, S / 2); x.restore();
      x.save(); x.translate(0, S); x.scale(1, -1); x.drawImage(patch, 0, 0, S / 2, S / 2); x.drawImage(patch, S / 2, 0, S / 2, S / 2); x.restore();
      x.save(); x.translate(S, S); x.scale(-1, -1); x.drawImage(patch, 0, 0, S / 2, S / 2); x.restore();
    } else if (kind === "stripes") {
      x.fillStyle = c2; for (let y = 0; y < S; y += 64) x.fillRect(0, y, S, 22);
    } else if (kind === "plaid") {
      x.globalAlpha = 0.45; x.fillStyle = c2;
      for (let i = 0; i < S; i += 128) { x.fillRect(i + 20, 0, 44, S); x.fillRect(0, i + 20, S, 44); }
      x.globalAlpha = 0.6; x.fillStyle = shade(c2, -0.4);
      for (let i = 0; i < S; i += 128) { x.fillRect(i + 90, 0, 6, S); x.fillRect(0, i + 90, S, 6); }
      x.globalAlpha = 1;
    } else if (kind === "check") {
      x.fillStyle = c2; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 32, j * 32, 32, 32);
    } else if (kind === "dots") {
      x.fillStyle = c2;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 64 + 32 + (j % 2) * 32, j * 64 + 32, 9, 0, 7); x.fill(); }
    } else if (kind === "denim") {
      for (let i = -S; i < S * 2; i += 4) {
        x.strokeStyle = rand() < 0.5 ? shade(c1, 0.12) : shade(c1, -0.1); x.lineWidth = 1.6;
        x.beginPath(); x.moveTo(i, 0); x.lineTo(i + S, S); x.stroke();
      }
    } else if (kind === "knit") {
      for (let i = 0; i < S; i += 16) { x.fillStyle = shade(c1, -0.12); x.fillRect(i, 0, 5, S); x.fillStyle = shade(c1, 0.07); x.fillRect(i + 8, 0, 3, S); }
    }
    // grano de la tela
    const d = x.getImageData(0, 0, S, S), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const n = (rand() - 0.5) * 14; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
    x.putImageData(d, 0, 0);
    return cv;
  }
  const ROUGH = { cotton: 0.9, denim: 0.95, knit: 1, leather: 0.42, nylon: 0.5, wool: 1, silk: 0.32, canvas: 0.92, suede: 1 };
  let bumpTex = null;
  function bump() {
    if (bumpTex) return bumpTex;
    const cv = fabricCanvas("solid", "#808080", "#808080", rng(7), null);
    const x = cv.getContext("2d");
    x.globalAlpha = 0.25;
    for (let i = 0; i < 256; i += 3) { x.fillStyle = i % 2 ? "#fff" : "#000"; x.fillRect(0, i, 256, 1); x.fillRect(i, 0, 1, 256); }
    bumpTex = new T.CanvasTexture(cv);
    bumpTex.wrapS = bumpTex.wrapT = T.RepeatWrapping;
    return bumpTex;
  }
  function material(spec, rand, patch, which = "main") {
    const c1 = which === "main" ? spec.color : spec.color2;
    const kind = which === "main" ? spec.pattern : spec.material === "denim" ? "denim" : "solid";
    const tex = new T.CanvasTexture(fabricCanvas(kind, c1, which === "main" ? spec.color2 : spec.color, rand, patch));
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4;
    const m = new T.MeshStandardMaterial({
      map: tex, roughness: ROUGH[spec.material] ?? 0.9, metalness: 0, side: T.DoubleSide,
      bumpMap: ["leather", "nylon", "silk"].includes(spec.material) ? null : bump(), bumpScale: 0.012,
    });
    return m;
  }
  const plain = (color, rough = 0.8, metal = 0) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, side: T.DoubleSide });
  function mesh(g, m) { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }

  /* ---------- Prendas ---------- */
  const FIT = { slim: 0.95, regular: 1, loose: 1.1 };
  function torsoProfile(spec, extra = 1, hemY = 0.8) {
    const k = FIT[spec.fit] * extra;
    return [
      [hemY, 0.182 * k, 0.122 * k], [0.95, 0.172 * k, 0.114 * k], [1.06, 0.168 * k, 0.11 * k],
      [1.22, 0.182 * k, 0.12 * k], [1.35, 0.19 * k, 0.112 * k], [1.42, 0.172 * k, 0.092 * k],
      [1.465, 0.11 * Math.min(k, 1.06), 0.072], [1.49, 0.075 * Math.min(k, 1.06), 0.062],
    ];
  }
  function addSleeves(g, spec, fold, mat, o = {}) {
    if (spec.sleeve === "none") return;
    const k = FIT[spec.fit] * (o.extra || 1);
    const long = spec.sleeve === "long";
    const len = long ? 0.57 : 0.2, r0 = 0.072 * k, r1 = long ? 0.05 * k : 0.064 * k;
    for (const side of [1, -1]) {
      const s = mesh(tube(r0, r1, len, (a, t) => fold(a * 2, t) * 0.6), mat);
      s.position.set(side * 0.152 * k, 1.415, 0);
      s.rotation.z = side * (long ? 0.2 : 0.42);
      g.add(s);
      if (long && o.cuff) {
        const c = mesh(tube(r1 * 1.02, r1 * 0.98, 0.05, null), o.cuff);
        s.updateMatrixWorld(true);
        c.position.copy(s.localToWorld(new T.Vector3(0, -len + 0.045, 0)));
        c.rotation.z = s.rotation.z;
        g.add(c);
      }
    }
  }
  function strip(prof, fold, a, w, y0, y1, off, mat) {
    return mesh(surface(prof, fold, { a0: a - w, a1: a + w, y0, y1, off, seg: 6, rows: 24 }), mat);
  }
  function buttons(g, prof, fold, ys, off, color) {
    const m = plain(color, 0.4);
    for (const y of ys) {
      const p = pointOn(prof, fold, Math.PI / 2, y, off);
      const b = mesh(new T.CylinderGeometry(0.0065, 0.0065, 0.004, 16), m);
      b.rotation.x = Math.PI / 2; b.position.copy(p); g.add(b);
    }
  }
  function collarAndTrims(g, spec, prof, fold, mat, trim, o = {}) {
    const top = prof[prof.length - 1];
    if (spec.collar === "crew" || spec.collar === "v") {
      const r = mesh(new T.TorusGeometry(0.073, 0.009, 10, 48), trim);
      r.rotation.x = Math.PI / 2; r.scale.set(top[1] / 0.075, top[2] / 0.075 * 1.02, 1); r.position.y = top[0];
      if (spec.collar === "v") { r.position.z = 0.01; r.rotation.x = Math.PI / 2 - 0.35; }
      g.add(r);
    }
    if (spec.collar === "shirt") {
      const band = mesh(new T.CylinderGeometry(0.074, 0.08, 0.04, 40, 1, true), mat);
      band.scale.z = 0.86; band.position.y = top[0] + 0.012; g.add(band);
      const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0.07, 0.014); sh.lineTo(0.056, -0.05); sh.lineTo(0.008, -0.036); sh.closePath();
      const wg = new T.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false });
      for (const side of [1, -1]) {
        const w = mesh(wg, mat);
        w.scale.x = side; w.position.set(side * 0.006, top[0] + 0.028, top[2] - 0.004);
        w.rotation.set(-0.38, 0.5 * side, 0);
        g.add(w);
      }
    }
    if (spec.collar === "hood") {
      const h = mesh(uvs(new T.SphereGeometry(0.13, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), 8, 2), mat);
      h.scale.set(1.0, 0.42, 0.8); h.rotation.x = -1.45; h.position.set(0, 1.41, -0.1); g.add(h);
      const lining = mesh(new T.TorusGeometry(0.085, 0.016, 10, 40), mat);
      lining.rotation.x = Math.PI / 2 - 0.2; lining.scale.set(1, 0.8, 1); lining.position.set(0, 1.5, 0); g.add(lining);
    }
    if (spec.details.includes("drawstring") && o.torso) {
      const m = plain("#e9e6e1", 0.7);
      for (const s of [1, -1]) {
        const p = pointOn(prof, fold, Math.PI / 2 + s * 0.22, 1.36, 0.006);
        const d = mesh(new T.CylinderGeometry(0.0035, 0.0035, 0.16, 8), m);
        d.position.set(p.x, 1.39, p.z + 0.012); d.rotation.x = 0.12; g.add(d);
      }
    }
  }
  function graphicDecal(g, prof, fold, gfx, y = 1.24) {
    if (!gfx) return;
    const tex = new T.Texture(gfx); tex.needsUpdate = true; tex.encoding = T.sRGBEncoding;
    const ar = gfx.height / gfx.width, w = Math.min(0.17, 0.17 / Math.max(1, ar));
    const geo = surface(prof, fold, { a0: Math.PI / 2 - w / 0.17 * 0.62, a1: Math.PI / 2 + w / 0.17 * 0.62, y0: y - (w * ar) / 2, y1: y + (w * ar) / 2, off: 0.003, seg: 16, rows: 16 });
    const uv = geo.attributes.uv; // re-mapear a 0..1 para la imagen completa
    for (let j = 0, M = 16; j <= M; j++) for (let i = 0; i <= 16; i++) uv.setXY(j * 17 + i, 1 - i / 16, j / M);
    const m = new T.MeshStandardMaterial({ map: tex, roughness: 0.85, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    g.add(mesh(geo, m));
  }

  function buildTop(spec, rand, tex) {
    const g = new T.Group(), fold = folds(rand, spec.fit === "loose" ? 0.03 : 0.018, { grow: [1.2, 0.8] });
    const hem = { short: 0.95, regular: 0.8, long: 0.7 }[spec.length];
    let prof = torsoProfile(spec, spec.sub === "blouse" ? 1.03 : 1, hem);
    if (spec.sub === "tank") prof = prof.map(([y, a, b]) => (y >= 1.4 ? [y, Math.min(a, y > 1.44 ? 0.082 : 0.13), Math.min(b, 0.075)] : [y, a, b]));
    const mat = material(spec, rand, tex.fabric), trim = spec.pattern === "solid" ? mat : material({ ...spec, pattern: "solid" }, rand, null);
    g.add(mesh(surface(prof, fold), mat));
    const knit = ["hoodie", "sweater"].includes(spec.sub);
    const rib = knit ? material({ ...spec, pattern: "knit" }, rand, null) : null;
    addSleeves(g, spec, fold, mat, { cuff: rib });
    if (rib) g.add(mesh(surface(prof, null, { y0: hem, y1: hem + 0.055, off: 0.004, rows: 2 }), rib));
    collarAndTrims(g, spec, prof, fold, mat, rib || trim, { torso: true });
    if (spec.sub === "shirt" || spec.sub === "polo") {
      const y1 = spec.sub === "polo" ? 1.46 : 1.47, y0 = spec.sub === "polo" ? 1.3 : hem + 0.01;
      g.add(strip(prof, fold, Math.PI / 2, 0.1, y0, y1, 0.003, mat));
      const ys = []; for (let y = y1 - 0.05; y > y0; y -= spec.sub === "polo" ? 0.06 : 0.095) ys.push(y);
      buttons(g, prof, fold, ys, 0.006, shade(spec.color, -0.25));
    }
    if (spec.sub === "hoodie" && spec.details.includes("pockets")) g.add(strip(prof, fold, Math.PI / 2, 0.55, hem + 0.07, hem + 0.22, 0.006, mat));
    if (spec.details.includes("pockets") && ["shirt", "tshirt"].includes(spec.sub)) g.add(strip(prof, fold, Math.PI / 2 - 0.45, 0.16, 1.2, 1.3, 0.004, mat));
    graphicDecal(g, prof, fold, tex.graphic);
    return g;
  }

  function buildOuter(spec, rand, tex) {
    const g = new T.Group(), sub = spec.sub;
    const puffer = sub === "puffer";
    const base = folds(rand, 0.016, { grow: [1.2, 0.7] });
    const fold = puffer ? (a, y) => base(a, y) + 0.05 * Math.abs(Math.sin(y * 38)) : base;
    const hem = sub === "coat" ? (spec.length === "short" ? 0.62 : 0.4) : spec.length === "long" ? 0.62 : 0.78;
    const prof = torsoProfile(spec, puffer ? 1.16 : 1.09, hem);
    const open = ["jacket", "coat", "blazer"].includes(sub) && !spec.details.includes("zipper");
    const gap = open ? 0.11 : 0;
    const mat = material(spec, rand, tex.fabric);
    g.add(mesh(surface(prof, fold, { a0: Math.PI / 2 + gap, a1: Math.PI / 2 + Math.PI * 2 - gap, seg: 72 }), mat));
    if (sub !== "vest") addSleeves(g, { ...spec, sleeve: "long" }, (a, t) => fold(a, 1.4 - t * 0.5), mat, { extra: puffer ? 1.2 : 1.1, cuff: sub === "zip_hoodie" ? material({ ...spec, pattern: "knit" }, rand, null) : null });
    if (!open && spec.details.includes("zipper")) g.add(strip(prof, fold, Math.PI / 2, 0.012, hem, 1.48, 0.004, plain("#bfbfc4", 0.3, 0.8)));
    if (sub === "blazer" || sub === "coat") {
      for (const s of [1, -1]) g.add(strip(prof, fold, Math.PI / 2 + s * 0.3, 0.17, 1.12, 1.46, 0.006, mat));
      buttons(g, prof, fold, sub === "coat" ? [1.12, 0.98, 0.84] : [1.02], 0.004 + 0.012, shade(spec.color, -0.3));
    }
    if (sub === "jacket" || sub === "puffer") {
      const c = mesh(new T.CylinderGeometry(0.088, 0.095, 0.07, 40, 1, true), mat);
      c.scale.z = 0.85; c.position.y = 1.5; g.add(c);
    } else collarAndTrims(g, { ...spec, collar: sub === "zip_hoodie" ? "hood" : sub === "vest" ? "crew" : "none" }, prof, fold, mat, mat, { torso: true });
    if (spec.details.includes("pockets") || sub === "coat") for (const s of [1, -1]) g.add(strip(prof, fold, Math.PI / 2 + s * 0.75, 0.2, hem + 0.06, hem + 0.17, 0.005, mat));
    graphicDecal(g, prof, fold, tex.graphic, 1.26);
    return g;
  }

  function buildBottom(spec, rand, tex) {
    const g = new T.Group(), sub = spec.sub;
    const mat = material(spec, rand, tex.fabric);
    const k = FIT[spec.fit];
    const band = [[0.965, 0.166, 0.114], [1.02, 0.161, 0.11]];
    if (sub === "skirt") {
      const hem = { short: 0.64, regular: 0.42, long: 0.12 }[spec.length], flare = { short: 0.25, regular: 0.28, long: 0.31 }[spec.length] * k;
      const wave = folds(rand, 0.02, { grow: [0.95, hem] });
      const prof = [[hem, flare, flare * 0.82], [0.86, 0.19 * k, 0.14 * k], [1.0, 0.166, 0.114]];
      g.add(mesh(surface(prof, (a, y) => wave(a, y) + 0.035 * Math.sin(a * 9) * Math.max(0, (0.9 - y) / (0.9 - hem))), mat));
      g.add(mesh(surface(band, null, { off: 0.003, rows: 2 }), mat));
      return g;
    }
    const fold = folds(rand, 0.012);
    g.add(mesh(surface([[0.74, 0.17 * k, 0.1], [0.84, 0.176 * k, 0.12 * k], [0.97, 0.166, 0.114]], fold), mat));
    g.add(mesh(surface(band, null, { off: 0.003, rows: 2 }), mat));
    const short = sub === "shorts" || spec.length === "short";
    const crop = spec.length === "regular" && !["jeans", "pants", "joggers"].includes(sub);
    const len = short ? 0.24 : crop ? 0.62 : 0.76;
    const rTop = 0.094 * k, rBot = short ? 0.088 * k : { slim: 0.048, regular: 0.06, loose: 0.078 }[spec.fit];
    const legFold = folds(rand, 0.02);
    for (const s of [1, -1]) {
      const l = mesh(tube(rTop, rBot, len, (a, t) => legFold(a, t * 3) * (0.5 + t * 1.6), { flat: 0.96 }), mat);
      l.position.set(s * 0.086, 0.81, 0); l.rotation.z = s * 0.025; g.add(l);
      if (sub === "joggers" && !short) {
        const cuff = mesh(tube(rBot * 1.02, rBot * 0.9, 0.06, null), material({ ...spec, pattern: "knit" }, rand, null));
        l.updateMatrixWorld(true);
        cuff.position.copy(l.localToWorld(new T.Vector3(0, -len + 0.055, 0))); cuff.rotation.z = l.rotation.z; g.add(cuff);
      }
    }
    if (sub === "jeans") {
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 2 + (i - 2.5) * 0.85, p = pointOn(band, null, a, 0.993, 0.006);
        const loop = mesh(new T.BoxGeometry(0.012, 0.05, 0.004), mat); loop.position.copy(p); loop.lookAt(p.x * 2, p.y, p.z * 2); g.add(loop);
      }
      const b = mesh(new T.CylinderGeometry(0.008, 0.008, 0.005, 16), plain("#b9a77a", 0.35, 0.9));
      b.rotation.x = Math.PI / 2; b.position.copy(pointOn(band, null, Math.PI / 2, 0.993, 0.008)); g.add(b);
      const fly = strip([[0.8, 0.176 * k, 0.122 * k], [0.97, 0.166, 0.114]], fold, Math.PI / 2 - 0.06, 0.035, 0.84, 0.96, 0.002, plain(shade(spec.color, -0.18), 0.95));
      g.add(fly);
    }
    if (spec.details.includes("drawstring")) {
      for (const s of [1, -1]) { const d = mesh(new T.CylinderGeometry(0.003, 0.003, 0.12, 8), plain("#ece9e4")); d.position.set(s * 0.02, 0.94, 0.122); g.add(d); }
    }
    return g;
  }

  function buildDress(spec, rand, tex) {
    const g = new T.Group();
    const mat = material(spec, rand, tex.fabric);
    const fold = folds(rand, 0.014);
    const noSleeve = spec.sleeve === "none";
    let prof = torsoProfile({ ...spec, fit: "slim" }, 1, 0.98);
    if (noSleeve) prof = prof.filter(([y]) => y <= 1.35).concat([[1.37, 0.168, 0.105]]);
    g.add(mesh(surface(prof, fold), mat));
    if (noSleeve) {
      for (const s of [1, -1]) {
        const st = mesh(new T.TorusGeometry(0.085, 0.006, 8, 24, Math.PI), mat);
        st.rotation.y = Math.PI / 2; st.position.set(s * 0.1, 1.36, 0); g.add(st);
      }
    } else { addSleeves(g, spec, fold, mat); collarAndTrims(g, spec, prof, fold, mat, mat); }
    const hem = { short: 0.6, regular: 0.36, long: 0.08 }[spec.length];
    const flare = { slim: 0.2, regular: 0.27, loose: 0.33 }[spec.fit] + (spec.length === "long" ? 0.04 : 0);
    const wave = folds(rand, 0.02, { grow: [0.95, hem] });
    g.add(mesh(surface([[hem, flare, flare * 0.82], [0.86, 0.185, 0.13], [1.0, 0.165, 0.11], [1.03, 0.166, 0.111]],
      (a, y) => wave(a, y) + 0.04 * Math.sin(a * 8 + 1) * Math.max(0, (0.92 - y) / (0.92 - hem))), mat));
    if (spec.details.includes("buttons")) buttons(g, prof, fold, [1.3, 1.2, 1.1], 0.004, shade(spec.color, -0.3));
    graphicDecal(g, prof, fold, tex.graphic, 1.22);
    return g;
  }

  // Calzado: un pie por lado, con la punta hacia +z.
  function footOutline() {
    const W = [[-0.135, 0.0], [-0.128, 0.058], [-0.095, 0.072], [-0.03, 0.074], [0.05, 0.098], [0.1, 0.094], [0.14, 0.07], [0.162, 0.0]];
    const w = (z) => { for (let i = 1; i < W.length; i++) if (z <= W[i][0]) { const t = (z - W[i - 1][0]) / (W[i][0] - W[i - 1][0]); return W[i - 1][1] + (W[i][1] - W[i - 1][1]) * t; } return 0; };
    const sh = new T.Shape(), n = 28;
    for (let i = 0; i <= n; i++) { const z = -0.135 + (0.297 * i) / n, x = w(z) / 2; i ? sh.lineTo(x, -z) : sh.moveTo(x, -z); }
    for (let i = n; i >= 0; i--) { const z = -0.135 + (0.297 * i) / n; sh.lineTo(-w(z) / 2 * (z > 0.03 ? 0.92 : 1), -z); }
    return { sh, w };
  }
  function buildShoes(spec, rand, tex) {
    const g = new T.Group(), sub = spec.sub;
    const { sh, w } = footOutline();
    const soleH = sub === "heel" || sub === "sandal" ? 0.012 : sub === "loafer" ? 0.018 : sub === "boot" ? 0.03 : 0.028;
    const solePieces = [], upperMat = material(spec, rand, tex.fabric);
    const soleMat = plain(spec.color2, 0.85);
    const inner = plain("#2a2628", 0.95);
    const pitch = (geo) => {
      if (sub !== "heel") return;
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z < 0.06) p.setY(i, p.getY(i) + (0.06 - z) * 0.42); }
      geo.computeVertexNormals();
    };
    for (const s of [1, -1]) {
      const foot = new T.Group();
      const sg = new T.ExtrudeGeometry(sh, { depth: soleH, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3, curveSegments: 4 });
      sg.rotateX(-Math.PI / 2); pitch(sg); foot.add(mesh(sg, soleMat)); solePieces.push(sg);
      if (sub === "sandal") {
        for (const z of [0.07, 0.0, -0.09]) {
          const st = mesh(new T.TorusGeometry(w(z) / 2, 0.006, 8, 24, Math.PI), upperMat);
          st.scale.y = 0.7; st.position.set(0, soleH, z); foot.add(st);
        }
      } else {
        const hgt = sub === "loafer" || sub === "heel" ? 0.042 : 0.058;
        const ug = new T.SphereGeometry(1, 48, 28);
        const p = ug.attributes.position;
        for (let i = 0; i < p.count; i++) {
          let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const zz = 0.012 + z * 0.15;
          y = Math.max(0, y) * hgt * (zz > 0 ? 1 - (zz / 0.16) * 0.5 : 1);
          x = x * (w(Math.max(-0.13, Math.min(0.155, zz))) / 2) * 1.04;
          p.setXYZ(i, x, y + soleH + 0.002, zz);
        }
        ug.computeVertexNormals(); pitch(ug);
        foot.add(mesh(ug, upperMat));
        const opening = mesh(new T.CircleGeometry(1, 32), inner);
        opening.scale.set(0.036, sub === "loafer" || sub === "heel" ? 0.06 : 0.048, 1);
        opening.rotation.x = -Math.PI / 2 + 0.08;
        opening.position.set(0, soleH + hgt + 0.001 + (sub === "heel" ? 0.06 : 0) - (sub === "loafer" || sub === "heel" ? 0.012 : 0.006), -0.06);
        if (sub === "boot") {
          const shaft = mesh(tube(0.052, 0.056, 0.13, folds(rand, 0.02), { flat: 0.9 }), upperMat);
          shaft.position.set(0, soleH + 0.17, -0.055); foot.add(shaft);
          opening.position.y = soleH + 0.172; opening.position.z = -0.055; opening.scale.set(0.05, 0.047, 1);
        }
        foot.add(opening);
        if (spec.details.includes("laces") || sub === "sneaker") {
          const lace = plain(spec.color2 === spec.color ? "#f4f3ef" : spec.color2, 0.8);
          for (let i = 0; i < 5; i++) {
            const z = -0.02 + i * 0.022, zz = Math.max(-1, Math.min(1, (z - 0.012) / 0.15));
            const yTop = Math.sqrt(Math.max(0, 1 - zz * zz)) * hgt * (z > 0 ? 1 - (z / 0.16) * 0.5 : 1) + soleH + 0.004;
            const l = mesh(new T.BoxGeometry(0.04, 0.004, 0.007), lace); l.position.set(0, yTop, z); l.rotation.z = (i % 2 ? 1 : -1) * 0.25; foot.add(l);
          }
        }
        if (sub === "heel") {
          const hb = mesh(new T.CylinderGeometry(0.012, 0.008, 0.075, 16), soleMat); hb.position.set(0, 0.037, -0.11); foot.add(hb);
        }
      }
      foot.position.x = s * 0.105; foot.rotation.y = s * 0.08;
      g.add(foot);
    }
    return g;
  }

  function buildAcc(spec, rand, tex, inOutfit) {
    const g = new T.Group(), sub = spec.sub, mat = material(spec, rand, tex.fabric), m2 = plain(spec.color2, 0.6);
    if (sub === "bag") {
      const b = mesh(roundBox(0.28, 0.21, 0.1, 0.025), mat); b.position.y = 0.105; g.add(b);
      for (const s of [1, -1]) { const c = mesh(new T.TorusGeometry(0.08, 0.008, 10, 40, Math.PI), spec.color2 === spec.color ? mat : m2); c.position.set(0, 0.205, s * 0.03); g.add(c); }
      if (inOutfit) g.position.set(0.36, 0.72, 0.05);
    } else if (sub === "backpack") {
      const b = mesh(roundBox(0.28, 0.38, 0.13, 0.05), mat); b.position.y = 0.19; g.add(b);
      const p = mesh(roundBox(0.2, 0.15, 0.05, 0.02), mat); p.position.set(0, 0.11, 0.075); g.add(p);
      const z = mesh(new T.BoxGeometry(0.18, 0.006, 0.006), plain("#c9c9cc", 0.3, 0.8)); z.position.set(0, 0.18, 0.1); g.add(z);
      for (const s of [1, -1]) { const st = mesh(new T.TorusGeometry(0.15, 0.012, 8, 30, Math.PI), m2); st.rotation.y = Math.PI / 2; st.scale.z = 0.4; st.position.set(s * 0.08, 0.2, -0.07); g.add(st); }
      if (inOutfit) { g.position.set(0, 1.0, -0.2); g.rotation.y = Math.PI; }
    } else if (sub === "cap") {
      const c = mesh(uvs(new T.SphereGeometry(0.1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), 6, 1.5), mat); c.scale.set(1, 0.8, 1.05); g.add(c);
      const br = mesh(new T.CylinderGeometry(0.09, 0.09, 0.008, 40, 1, false, -Math.PI / 2, Math.PI), spec.color2 === spec.color ? mat : m2);
      br.scale.set(0.95, 1, 1.05); br.position.set(0, 0.002, 0.07); br.rotation.x = 0.12; g.add(br);
      const k = mesh(new T.SphereGeometry(0.01, 12, 8), mat); k.position.y = 0.08; g.add(k);
      if (inOutfit) g.position.set(0, 1.62, 0);
    } else if (sub === "hat") {
      const c = mesh(uvs(new T.CylinderGeometry(0.085, 0.095, 0.11, 40), 6, 1), mat); c.position.y = 0.055; g.add(c);
      const br = mesh(new T.CylinderGeometry(0.17, 0.17, 0.006, 48), mat); g.add(br);
      const band = mesh(new T.CylinderGeometry(0.096, 0.096, 0.022, 40, 1, true), m2); band.position.y = 0.014; g.add(band);
      if (inOutfit) g.position.set(0, 1.6, 0);
    } else if (sub === "belt") {
      const b = mesh(uvs(new T.CylinderGeometry(0.17, 0.17, 0.035, 64, 1, true), 10, 0.4), mat); b.scale.z = 0.71; g.add(b);
      const bk = mesh(new T.TorusGeometry(0.022, 0.004, 8, 4), plain("#c8c6c0", 0.25, 0.9)); bk.position.z = 0.122; bk.rotation.z = Math.PI / 4; bk.scale.set(1.3, 1, 1); g.add(bk);
      if (inOutfit) g.position.y = 0.995;
    } else {
      const s = mesh(uvs(new T.TorusGeometry(0.1, 0.035, 16, 48), 6, 2), mat); s.rotation.x = Math.PI / 2; s.scale.set(1, 0.85, 1); g.add(s);
      const tail = mesh(roundBox(0.09, 0.3, 0.025, 0.01), mat); tail.position.set(0.05, -0.15, 0.09); tail.rotation.z = 0.08; g.add(tail);
      if (inOutfit) g.position.y = 1.46; else g.position.y = 0.32;
    }
    return g;
  }

  async function texturesFor(it) {
    const [fabric, graphic] = await Promise.all([it.spec?.pattern === "print" ? loadImage(it.fabric) : null, loadImage(it.graphic)]);
    return { fabric, graphic: it.spec?.details?.includes("logo") || it.graphic ? graphic : null };
  }
  async function buildItem(it, inOutfit) {
    const spec = normalize(it.spec, it.cat, it.color);
    const rand = rng(hashStr(it.id + JSON.stringify(spec)));
    const tex = await texturesFor({ ...it, spec });
    const fn = { top: buildTop, outer: buildOuter, bottom: buildBottom, dress: buildDress, shoes: buildShoes, acc: buildAcc }[it.cat] || buildTop;
    return fn(spec, rand, tex, inOutfit);
  }
  async function buildGroup(items) {
    const root = new T.Group(), outfit = items.length > 1;
    const has = (c) => items.some((i) => i.cat === c);
    for (const it of items) {
      const g = await buildItem(it, outfit);
      if (outfit && it.cat === "top" && has("bottom")) g.scale.set(1.03, 1, 1.05);
      if (outfit && it.cat === "outer") g.scale.set(1.02, 1, 1.03);
      root.add(g);
    }
    const pivot = new T.Group();
    const b = new T.Box3().setFromObject(root), c = b.getCenter(new T.Vector3());
    root.position.set(-c.x, -b.min.y, -c.z);
    pivot.add(root);
    pivot.userData.size = b.getSize(new T.Vector3());
    return pivot;
  }
  function dispose(o) {
    o.traverse((n) => {
      if (n.geometry) n.geometry.dispose();
      if (n.material) { for (const k of ["map"]) n.material[k]?.dispose(); n.material.dispose(); }
    });
  }

  /* ---------- Escena, cámara y luces ---------- */
  function stage(canvas) {
    const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor(0, 0);
    const s = new T.Scene();
    s.add(new T.HemisphereLight(0xffffff, 0xcfc4bc, 0.85));
    const key = new T.DirectionalLight(0xfff6ec, 1.55); key.position.set(1.6, 3, 2.2); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.015;
    Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: 0.1, far: 8 });
    s.add(key, key.target);
    const fill = new T.DirectionalLight(0xe8eeff, 0.45); fill.position.set(-2, 1, 1.5); s.add(fill);
    const rim = new T.DirectionalLight(0xffffff, 0.7); rim.position.set(-0.5, 2, -3); s.add(rim);
    const ground = new T.Mesh(new T.PlaneGeometry(6, 6), new T.ShadowMaterial({ opacity: 0.16 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
    const cam = new T.PerspectiveCamera(28, 1, 0.01, 50);
    return { r, s, cam, key, ground, obj: null };
  }
  function frame(st, aspect) {
    const size = st.obj.userData.size, h = size.y, w = Math.max(size.x, size.z * 0.9);
    const fov = (st.cam.fov * Math.PI) / 180;
    const dist = Math.max(h / 2 / Math.tan(fov / 2), w / 2 / Math.tan(fov / 2) / aspect) * 1.18 + size.z / 2;
    st.cam.aspect = aspect;
    st.cam.position.set(0, h / 2 + dist * 0.16, dist);
    st.cam.lookAt(0, h / 2, 0);
    st.cam.near = dist / 30; st.cam.far = dist * 6;
    st.cam.updateProjectionMatrix();
    st.key.target.position.set(0, h / 2, 0);
    const k = Math.max(h, w) * 0.8;
    Object.assign(st.key.shadow.camera, { left: -k, right: k, top: k, bottom: -k });
    st.key.position.set(k * 1.3, h + k * 2, k * 1.8);
    st.key.shadow.camera.updateProjectionMatrix();
  }
  function setObj(st, obj) { if (st.obj) { st.s.remove(st.obj); dispose(st.obj); } st.obj = obj; if (obj) st.s.add(obj); }

  /* ---------- Fotos fijas para el armario (un solo renderer, en cola) ---------- */
  let shot = null; const shots = new Map(); let chain = Promise.resolve();
  const keyOf = (it) => it.id + ":" + hashStr(JSON.stringify([it.cat, it.color, it.spec, (it.fabric || "").length, (it.graphic || "").length]));
  api.cached = (it) => shots.get(keyOf(it)) || null;
  api.snapshot = (it, size = 360) => {
    const k = keyOf(it);
    if (shots.has(k)) return Promise.resolve(shots.get(k));
    chain = chain.then(async () => {
      if (shots.has(k)) return shots.get(k);
      if (!shot) { shot = stage(document.createElement("canvas")); shot.r.setPixelRatio(1); }
      shot.r.setSize(size, size, false);
      const obj = await buildItem(it, false);
      const pivot = new T.Group(); const b = new T.Box3().setFromObject(obj), c = b.getCenter(new T.Vector3());
      obj.position.set(-c.x, -b.min.y, -c.z); pivot.add(obj); pivot.userData.size = b.getSize(new T.Vector3());
      pivot.rotation.y = it.cat === "shoes" ? -0.7 : -0.42;
      setObj(shot, pivot); frame(shot, 1);
      shot.r.render(shot.s, shot.cam);
      const url = shot.r.domElement.toDataURL("image/png");
      setObj(shot, null);
      shots.set(k, url);
      return url;
    }).catch(() => null);
    return chain;
  };

  /* ---------- Visor interactivo (gira con el dedo) ---------- */
  let view = null;
  api.viewer = {
    async show(el, items) {
      if (!view) {
        const cv = document.createElement("canvas");
        cv.className = "g3d"; cv.setAttribute("role", "img");
        view = stage(cv); view.yaw = -0.45; view.pitch = 0; view.spin = 0; view.idle = 0; view.drag = null; view.token = 0;
        view.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        cv.addEventListener("pointerdown", (e) => { view.drag = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch }; cv.setPointerCapture(e.pointerId); view.idle = performance.now(); });
        cv.addEventListener("pointermove", (e) => {
          if (!view.drag) return;
          view.yaw = view.drag.yaw + (e.clientX - view.drag.x) * 0.012;
          view.pitch = Math.max(-0.35, Math.min(0.45, view.drag.pitch + (e.clientY - view.drag.y) * 0.006));
          view.idle = performance.now();
        });
        const up = () => { view.drag = null; view.idle = performance.now(); };
        cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
        new ResizeObserver(() => size()).observe(cv);
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let last = performance.now();
        const loop = (t) => {
          const dt = Math.min(0.05, (t - last) / 1000); last = t;
          if (view.obj && view.r.domElement.isConnected && view.r.domElement.offsetParent) {
            if (!view.drag && !reduce && t - view.idle > 2500) view.yaw += dt * 0.35;
            view.obj.rotation.set(view.pitch, view.yaw, 0);
            view.r.render(view.s, view.cam);
          }
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      }
      const cv = view.r.domElement;
      if (cv.parentNode !== el) el.appendChild(cv);
      cv.setAttribute("aria-label", "Modelo 3D: " + items.map((i) => i.name).join(", ") + ". Arrastra para girar.");
      const ids = items.map((i) => i.id).join(",");
      if (ids !== view.ids) { view.ids = ids; view.yaw = -0.45; view.pitch = 0; view.idle = performance.now(); }
      const token = ++view.token;
      const obj = await buildGroup(items);
      if (token !== view.token) { dispose(obj); return; }
      setObj(view, obj);
      size();
      function size() {
        const w = cv.clientWidth, h = cv.clientHeight;
        if (!w || !h || !view.obj) return;
        view.r.setSize(w, h, false); frame(view, w / h);
      }
    },
  };
})();
