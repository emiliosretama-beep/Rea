// Calle Sombra - capa visual (ERAGames). Solo aspecto: paleta, materiales, luces y modelos low-poly.
// Todo se genera por código: sin texturas ni fuentes externas, sin sombras.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* ------------------------------------------------------------------ */
/* Paleta: atardecer chilango, azul noche, acento naranja ERAGames     */
/* ------------------------------------------------------------------ */
export const PALETA = {
  asfalto: 0x3a3d47,
  asfaltoVia: 0x2b2e38,
  lineaCalle: 0xf2cf62,
  banqueta: 0xa9a49b,
  pasto: 0x5f9b49,
  parque: 0x4b8b3d,
  tierra: 0x9a7a58,
  agua: 0x3f8fb5,
  edificios: [
    0xc86a4a, // terracota
    0xe0a83a, // mostaza
    0xc2587a, // rosa mexicano apagado
    0x7fb8a6, // verde agua
    0xe8dcc0, // crema
    0x9c9c9a, // gris concreto
    0xd98c5f, // naranja quemado claro
    0x8f7aa3, // lila apagado
  ],
  cieloDia: 0x79b9e2,
  cieloTarde: 0xff9a62,
  cieloNoche: 0x0a1030,
  nieblaDia: 0xc3dcea,
  nieblaNoche: 0x121b3d,
  acento: 0xf04e23,
  azulNoche: 0x0b1230,
  rosaMexicano: 0xe0517a,
  amarillo: 0xf2c230,
  jacaranda: 0xa27ad6,
  // v2: colores típicos de la CDMX (para tintes por instancia y detalles)
  tezontle: 0x8c3b2b,
  cantera: 0xbfbaac,
  impermeabilizante: 0xb5472f, // azoteas rojo-terracota
  tinaco: 0x1d2025,
  lonas: [0xe0517a, 0x2c6bd0, 0xf2c230, 0x2fa36b, 0xf04e23, 0x8e4ec2],
  coches: [0xd94a3a, 0x2c6bd0, 0xf2c230, 0xe8e4d8, 0x2f2f38, 0x4f7a4a, 0x8a8f99],
  // colores sugeridos para instanceColor de las copas de árbol
  copas: [0x5fa04a, 0x4f9440, 0x6cae52, 0xa27ad6, 0xb48be0],
};

/* ------------------------------------------------------------------ */
/* Helpers internos                                                    */
/* ------------------------------------------------------------------ */
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const FUENTE = '-apple-system, system-ui, sans-serif';

function lienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function texturaDe(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const MANTENER = new Set(['position', 'normal', 'uv', 'color']);

// Deja todas las geometrías con los mismos atributos y sin índice para poder fusionarlas.
function limpia(g) {
  const n = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(n.attributes)) if (!MANTENER.has(k)) n.deleteAttribute(k);
  return n;
}
function fusionar(lista) {
  return mergeGeometries(lista.map(limpia), false);
}
// Cada lista -> un grupo de material (slot). Material del Mesh = array en el mismo orden.
function fusionarSlots(slots) {
  return mergeGeometries(slots.map((l) => fusionar(l)), true);
}

const caja = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cil = (rt, rb, h, seg, x = 0, y = 0, z = 0) =>
  new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z);

function lambert(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
}

// Letrero dibujado: fondo, borde y texto ajustado al ancho.
const _cacheLetreros = new Map();
function materialLetrero(texto, w, h, fondo, tinta, borde, mayus = true) {
  const key = [texto, w, h, fondo, tinta, borde].join('|');
  if (_cacheLetreros.has(key)) return _cacheLetreros.get(key);
  const c = lienzo(w, h);
  const g = c.getContext('2d');
  const txt = mayus ? String(texto).toUpperCase() : String(texto);
  g.fillStyle = hex(fondo);
  g.fillRect(0, 0, w, h);
  const b = Math.max(4, Math.round(h * 0.07));
  g.strokeStyle = hex(borde);
  g.lineWidth = b;
  g.strokeRect(b * 1.2, b * 1.2, w - b * 2.4, h - b * 2.4);
  let s = Math.round(h * 0.52);
  g.font = `800 ${s}px ${FUENTE}`;
  const max = w * 0.86;
  const medido = g.measureText(txt).width;
  if (medido > max) {
    s = Math.floor((s * max) / medido);
    g.font = `800 ${s}px ${FUENTE}`;
  }
  g.fillStyle = hex(tinta);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(txt, w / 2, h / 2 + s * 0.04);
  const m = new THREE.MeshBasicMaterial({ map: texturaDe(c) });
  _cacheLetreros.set(key, m);
  return m;
}

/* ------------------------------------------------------------------ */
/* 2. Materiales compartidos                                           */
/* ------------------------------------------------------------------ */
let _materiales = null;

function texturasEdificio() {
  // 4 columnas x 8 filas de ventanas; estirada sobre cajas de cualquier tamaño.
  const W = 128, H = 256, COLS = 4, FILAS = 8;
  const cw = W / COLS, ch = H / FILAS;
  const cm = lienzo(W, H), ce = lienzo(W, H);
  const gm = cm.getContext('2d'), ge = ce.getContext('2d');
  gm.fillStyle = '#ffffff';
  gm.fillRect(0, 0, W, H);
  ge.fillStyle = '#000000';
  ge.fillRect(0, 0, W, H);
  // Pseudoaleatorio determinista para que no cambie entre cargas.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let f = 0; f < FILAS; f++) {
    // losa entre pisos
    gm.fillStyle = '#d9d9d9';
    gm.fillRect(0, f * ch + ch - 3, W, 3);
    for (let c = 0; c < COLS; c++) {
      const x = c * cw + cw * 0.2, y = f * ch + ch * 0.2;
      const w = cw * 0.6, h = ch * 0.5;
      gm.fillStyle = '#3c4a66';
      gm.fillRect(x, y, w, h);
      gm.fillStyle = '#5b6d8f';
      gm.fillRect(x, y, w, h * 0.3);
      if (rnd() < 0.38) {
        ge.fillStyle = rnd() < 0.8 ? '#ffd27a' : '#bcd8ff';
        ge.fillRect(x, y, w, h);
      }
    }
  }
  return [texturaDe(cm), texturaDe(ce)];
}

export function crearMateriales() {
  if (_materiales) return _materiales;
  const [mapa, emi] = texturasEdificio();
  const edificio = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    map: mapa,
    emissive: 0xffffff,
    emissiveMap: emi,
    emissiveIntensity: 0,
  });
  edificio.userData.setNoche = (f) => {
    const v = Math.min(1, Math.max(0, f));
    edificio.emissiveIntensity = v * 1.15;
  };
  _materiales = {
    asfalto: lambert(PALETA.asfalto),
    asfaltoVia: lambert(PALETA.asfaltoVia),
    linea: lambert(PALETA.lineaCalle, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    banqueta: lambert(PALETA.banqueta),
    pasto: lambert(PALETA.pasto),
    parque: lambert(PALETA.parque),
    tierra: lambert(PALETA.tierra),
    agua: lambert(PALETA.agua, { emissive: 0x0b2a3c }),
    riel: lambert(0x585d66),
    concreto: lambert(0xb4b0a8),
    vidrio: lambert(0x6fa6c8, { emissive: 0x0a1c2c }),
    edificio,
  };
  return _materiales;
}

/* ------------------------------------------------------------------ */
/* 3. Luces, cielo y niebla                                            */
/* ------------------------------------------------------------------ */
const C = (n) => new THREE.Color(n);
// Claves horarias. hor = color del horizonte (= niebla = fondo), cen = cenit del cielo,
// hs/hg = hemisferio cielo/suelo, hi = intensidad hemi, sc/si = color e intensidad del sol (o luna),
// nc/nl = niebla cerca/lejos, mon = color de montañas lejanas, nie = nieve de los volcanes.
// Intensidades calibradas para ACESFilmicToneMapping, exposure 1.0 (three r187: 3.0 de sol ~ albedo 1 al mediodía).
const K = (h, hor, cen, hs, hg, hi, sc, si, nc, nl, mon, nie) => ({
  h, hor: C(hor), cen: C(cen), hs: C(hs), hg: C(hg), hi, sc: C(sc), si, nc, nl, mon: C(mon), nie: C(nie),
});
const CLAVES = [
  K(0, 0x0f1a3c, 0x040919, 0x4458a8, 0x131a38, 0.6, 0x7f98ee, 0.5, 36, 220, 0x0d1536, 0x4a5890),
  K(5, 0x0f1a3c, 0x040919, 0x4458a8, 0x131a38, 0.6, 0x7f98ee, 0.5, 36, 220, 0x0d1536, 0x4a5890),
  K(6.3, 0xf5b08e, 0x4a5c9c, 0xffc9a8, 0x8a6a80, 1.4, 0xff9a5c, 2.2, 45, 300, 0x9a6c88, 0xffd2bc),
  K(8, 0xdcd0bb, 0x4a8fd6, 0xb4d6ff, 0x7c7050, 1.3, 0xffe2b0, 2.9, 70, 430, 0x6a78b0, 0xf6f4ff),
  K(12, 0xd3cfc2, 0x2f7fd0, 0xbcd9ff, 0x8a7a58, 1.3, 0xfff0d0, 3.2, 80, 460, 0x6f7db4, 0xffffff),
  K(16.5, 0xdccfb4, 0x4688d0, 0xb4d6f5, 0x85735a, 1.25, 0xffdba0, 3.0, 70, 430, 0x7480b0, 0xfff6ee),
  K(18, 0xf8aa78, 0x4b6fb0, 0xffc08a, 0x8a6070, 1.4, 0xff9448, 2.6, 55, 340, 0x9a6a90, 0xffc9a8),
  K(19.4, 0xc8607c, 0x2c306e, 0xd8849c, 0x4a3a62, 1.1, 0xff6a44, 1.3, 45, 280, 0x5e3f78, 0xe89aa8),
  K(20.5, 0x3a3366, 0x141846, 0x6a6cb0, 0x252a4e, 0.8, 0x8a90e0, 0.75, 40, 250, 0x2a2a5a, 0x8a80b0),
  K(21.6, 0x0f1a3c, 0x040919, 0x4458a8, 0x131a38, 0.6, 0x7f98ee, 0.5, 36, 220, 0x0d1536, 0x4a5890),
  K(24, 0x0f1a3c, 0x040919, 0x4458a8, 0x131a38, 0.6, 0x7f98ee, 0.5, 36, 220, 0x0d1536, 0x4a5890),
];

const suave = (t) => t * t * (3 - 2 * t);

// Muestra interpolada de las claves a una hora (objeto reutilizado: no guardes la referencia).
const _mu = {
  hor: C(0), cen: C(0), hs: C(0), hg: C(0), sc: C(0), mon: C(0), nie: C(0), hi: 0, si: 0, nc: 0, nl: 0,
};
function muestraClave(hora) {
  const h = ((hora % 24) + 24) % 24;
  let i = 0;
  while (i < CLAVES.length - 2 && h >= CLAVES[i + 1].h) i++;
  const a = CLAVES[i], b = CLAVES[i + 1];
  const t = suave(Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h))));
  for (const k of ['hor', 'cen', 'hs', 'hg', 'sc', 'mon', 'nie']) _mu[k].copy(a[k]).lerp(b[k], t);
  for (const k of ['hi', 'si', 'nc', 'nl']) _mu[k] = a[k] + (b[k] - a[k]) * t;
  return _mu;
}

// Color del horizonte a una hora = color de la niebla (para que empalmen siempre).
export function colorHorizonte(hora, out = new THREE.Color()) {
  return out.copy(muestraClave(hora).hor);
}

export function factorNoche(hora) {
  const h = ((hora % 24) + 24) % 24;
  if (h <= 5.5) return 1;
  if (h < 7) return 1 - suave((h - 5.5) / 1.5);
  if (h < 18) return 0;
  if (h < 20.5) return suave((h - 18) / 2.5);
  return 1;
}

// Dirección del astro (sol de 6 a 18, luna el resto) en coordenadas de mundo: +X este, +Z sur.
function astroDir(hora, out = new THREE.Vector3()) {
  const h = ((hora % 24) + 24) % 24;
  const dia = h >= 6 && h <= 18;
  const fase = dia ? (h - 6) / 12 : ((h >= 18 ? h - 18 : h + 6) / 12);
  const ang = fase * Math.PI;
  return out.set(Math.cos(ang), Math.sin(ang), 0.4).normalize();
}

export function crearLuces(scene) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  const sol = new THREE.DirectionalLight(0xffffff, 1);
  sol.castShadow = false; // el director activa las sombras
  scene.add(hemi, sol, sol.target);
  const colorNiebla = new THREE.Color(PALETA.nieblaDia);
  scene.background = colorNiebla; // fondo = color de la niebla (el domo de crearCielo lo cubre)
  scene.fog = new THREE.Fog(colorNiebla, 70, 420);
  scene.fog.color = colorNiebla; // misma instancia: fondo y niebla siempre iguales
  const tmp = new THREE.Color();

  function actualizar(hora) {
    const h = ((hora % 24) + 24) % 24;
    const m = muestraClave(h);
    colorNiebla.copy(m.hor);
    scene.fog.near = m.nc;
    scene.fog.far = m.nl;
    hemi.color.copy(m.hs);
    hemi.groundColor.copy(m.hg);
    hemi.intensity = m.hi;
    sol.color.copy(m.sc);
    sol.intensity = m.si;

    // Posición: sol de 6 a 18, luna el resto (misma trayectoria). Elevación mínima para que no pase rasante.
    const dia = h >= 6 && h <= 18;
    const fase = dia ? (h - 6) / 12 : ((h >= 18 ? h - 18 : h + 6) / 12);
    const ang = fase * Math.PI;
    const elev = Math.max(Math.sin(ang), 0.22);
    sol.position.set(Math.cos(ang) * 150, elev * 150, 60);

    // Que los edificios enciendan sus ventanas con la noche.
    if (_materiales) _materiales.edificio.userData.setNoche(factorNoche(h) * 1.0);
    setNochePersonajes(factorNoche(h));
    return tmp;
  }
  actualizar(12);
  return { actualizar, factorNoche, hemi, sol, colorNiebla, colorHorizonte };
}

/* ------------------------------------------------------------------ */
/* 4. Personaje                                                        */
/* ------------------------------------------------------------------ */
let _geoPers = null;
const _matsPers = new Map();
const MAT_OJO = lambert(0x16161c);
const MAT_ZAPATO = lambert(0x1d1d24);

function matPers(color) {
  let m = _matsPers.get(color);
  if (!m) {
    m = lambert(color);
    _matsPers.set(color, m);
  }
  return m;
}

// Partes con proporciones cartoon: cabeza grande (esfera low-poly), manos y zapatos.
// Cada parte = una geometría fusionada por ranuras de color (slots) -> 1 malla.
function parteSlots(defs) { // defs: [[clave, [geos]], ...] -> { geo, claves }
  const llenos = defs.filter(([, l]) => l.length);
  return { geo: fusionarSlots(llenos.map(([, l]) => l)), claves: llenos.map(([k]) => k) };
}
const _geoPartes = new Map();
function memoPers(clave, fn) { let g = _geoPartes.get(clave); if (!g) { g = fn(); _geoPartes.set(clave, g); } return g; }

function cabezaGeo(conGorra) {
  return memoPers('cabeza' + conGorra, () => {
    const cr = new THREE.CylinderGeometry(0.18, 0.15, 0.33, 8).rotateY(Math.PI / 8).translate(0, -0.02, 0);
    const piel = [cr, caja(0.04, 0.07, 0.06, -0.19, 0, 0), caja(0.04, 0.07, 0.06, 0.19, 0, 0)];
    const ojos = [caja(0.045, 0.05, 0.03, -0.07, 0.015, -0.175), caja(0.045, 0.05, 0.03, 0.07, 0.015, -0.175)];
    const pelo = conGorra
      ? [caja(0.38, 0.16, 0.12, 0, -0.04, 0.14)]
      : [new THREE.SphereGeometry(0.205, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(1, 1.05, 1.02).translate(0, 0.01, 0.01),
         caja(0.4, 0.26, 0.16, 0, -0.02, 0.13), caja(0.06, 0.12, 0.16, -0.19, 0.0, 0.02), caja(0.06, 0.12, 0.16, 0.19, 0.0, 0.02)];
    const gorra = conGorra
      ? [new THREE.SphereGeometry(0.215, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.46).scale(1, 1.05, 1.02).translate(0, 0.01, 0),
         caja(0.27, 0.03, 0.15, 0, 0.075, -0.24)]
      : [];
    return parteSlots([['piel', piel], ['cabello', pelo], ['gorra', gorra], ['ojo', ojos]]);
  });
}

// estilo 0 playera, 1 sudadera con capucha, 2 chamarra, 3 playera + mochila
function torsoGeo(estilo) {
  return memoPers('torso' + estilo, () => {
    const base = caja(0.42, 0.52, 0.26);
    const pant = [caja(0.43, 0.07, 0.27, 0, -0.25, 0)];
    const piel = [caja(0.1, 0.06, 0.1, 0, 0.29, 0)];
    let ropa = [base], osc = [], extra = [];
    if (estilo === 0) osc = [caja(0.43, 0.06, 0.27, 0, 0.1, 0)];
    if (estilo === 1) { ropa.push(caja(0.32, 0.13, 0.13, 0, 0.27, 0.13)); osc = [caja(0.28, 0.1, 0.02, 0, -0.12, -0.135)]; }
    if (estilo === 2) { osc = [caja(0.34, 0.06, 0.28, 0, 0.26, 0), caja(0.43, 0.05, 0.27, 0, -0.2, 0)]; extra = [caja(0.025, 0.46, 0.02, 0, 0.02, -0.135)]; }
    if (estilo === 3) { osc = [caja(0.05, 0.34, 0.02, -0.1, 0.06, -0.135), caja(0.05, 0.34, 0.02, 0.1, 0.06, -0.135)]; extra = [caja(0.3, 0.38, 0.14, 0, 0.0, 0.2)]; }
    return parteSlots([['ropa', ropa], ['pant', pant], ['oscura', osc], ['piel', piel], ['extra', estilo === 3 ? [] : extra], ['mochila', estilo === 3 ? extra : []]]);
  });
}
function brazoGeo(estilo) {
  return memoPers('brazo' + estilo, () => {
    if (estilo === 0 || estilo === 3) { // manga corta: antebrazo y mano de piel
      return parteSlots([['ropa', [caja(0.14, 0.24, 0.14, 0, -0.12, 0)]], ['piel', [caja(0.11, 0.2, 0.11, 0, -0.34, 0), caja(0.12, 0.11, 0.12, 0, -0.52, 0)]]]);
    }
    return parteSlots([['ropa', [caja(0.14, 0.44, 0.14, 0, -0.22, 0)]], ['oscura', [caja(0.15, 0.05, 0.15, 0, -0.45, 0)]], ['piel', [caja(0.12, 0.11, 0.12, 0, -0.53, 0)]]]);
  });
}
function piernaGeo() {
  return memoPers('pierna', () => parteSlots([
    ['pant', [caja(0.19, 0.68, 0.21, 0, -0.34, 0)]],
    ['zapato', [caja(0.21, 0.12, 0.33, 0, -0.74, -0.05)]],
    ['suela', [caja(0.215, 0.03, 0.335, 0, -0.785, -0.05)]],
  ]));
}

// Optimización (director): cada parte del personaje usa UNA sola malla con colores
// por vértice en vez de un arreglo de materiales -> 6 draw calls por personaje en vez de 13.
const MAT_PERS_VC = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
// De noche los personajes se auto-iluminan un poco con su propio color (sin luces extra):
// emisión = color por vértice * uNochePers. La llama crearLuces.actualizar con factorNoche.
const _uNochePers = { value: 0 };
MAT_PERS_VC.onBeforeCompile = (sh) => {
  sh.uniforms.uNochePers = _uNochePers;
  sh.fragmentShader = sh.fragmentShader
    .replace('void main() {', 'uniform float uNochePers;\nvoid main() {')
    .replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive + vColor.rgb * (0.45 * uNochePers);');
};
export function setNochePersonajes(f) { _uNochePers.value = f; }
const cacheHorneado = new Map();
function malla(geo, mats) {
  const clave = geo.uuid + mats.map((m) => m.color.getHexString()).join('');
  let g = cacheHorneado.get(clave);
  if (!g) {
    g = geo.index ? geo.toNonIndexed() : geo.clone();
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    const grupos = g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }];
    for (const gr of grupos) {
      const c = mats[gr.materialIndex].color;
      for (let i = gr.start; i < Math.min(n, gr.start + gr.count); i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.clearGroups();
    cacheHorneado.set(clave, g);
  }
  return new THREE.Mesh(g, MAT_PERS_VC);
}

export function crearPersonaje(colores = {}) {
  const co = {
    piel: 0xc58c64, ropa: 0x3b6ea5, pantalon: 0x2a2f45, gorra: null, cabello: 0x1a1412, ...colores,
  };
  const estilo = Number.isInteger(co.estilo) ? ((co.estilo % 4) + 4) % 4 : Math.floor(Math.random() * 4);
  const tieneGorra = co.gorra !== null && co.gorra !== undefined;
  const osc = new THREE.Color(co.ropa).multiplyScalar(0.62).getHex();
  const MOCHILAS = [0xd06a3a, 0x2f6f8f, 0x6b4f8a, 0x3f7a4a];
  const col = {
    piel: matPers(co.piel), ropa: matPers(co.ropa), pant: matPers(co.pantalon), oscura: matPers(osc),
    cabello: matPers(co.cabello), gorra: matPers(tieneGorra ? co.gorra : 0), ojo: MAT_OJO, zapato: MAT_ZAPATO,
    suela: matPers(0xe8e4da), extra: matPers(0xd8d4c8), mochila: matPers(MOCHILAS[Math.floor(Math.random() * 4)]),
  };
  const hacer = (p) => malla(p.geo, p.claves.map((k) => col[k]));

  const grupo = new THREE.Group();
  const cuerpo = new THREE.Group(); // torso, cabeza y brazos (para el balanceo)
  grupo.add(cuerpo);

  const cabeza = hacer(cabezaGeo(tieneGorra));
  cabeza.position.set(0, 1.52, 0);
  const torso = hacer(torsoGeo(estilo));
  torso.position.set(0, 1.06, 0);
  const brazoI = hacer(brazoGeo(estilo));
  brazoI.position.set(-0.29, 1.28, 0);
  const brazoD = hacer(brazoGeo(estilo));
  brazoD.position.set(0.29, 1.28, 0);
  cuerpo.add(cabeza, torso, brazoI, brazoD);

  const piernaI = hacer(piernaGeo());
  piernaI.position.set(-0.105, 0.8, 0);
  const piernaD = hacer(piernaGeo());
  piernaD.position.set(0.105, 0.8, 0);
  grupo.add(piernaI, piernaD);

  let fase = Math.random() * 6.28, resp = Math.random() * 6.28;
  function animar(dt, velocidad = 0) {
    const v = Math.max(0, velocidad);
    const k = Math.min(1, v / 2.2);
    fase += dt * (2.5 + v * 1.7);
    resp += dt * 2;
    const s = Math.sin(fase) * 0.95 * k;
    piernaI.rotation.x = s;
    piernaD.rotation.x = -s;
    brazoI.rotation.x = -s * 0.9;
    brazoD.rotation.x = s * 0.9;
    const respiracion = Math.sin(resp) * 0.012 * (1 - k);
    torso.scale.y = 1 + respiracion;
    brazoI.rotation.z = 0.04 + respiracion * 2;
    brazoD.rotation.z = -0.04 - respiracion * 2;
    cuerpo.position.y = Math.abs(Math.sin(fase)) * 0.035 * k;
    cuerpo.rotation.x = -0.1 * k; // inclinación al frente (-Z)
  }
  return { grupo, animar };
}

/* ------------------------------------------------------------------ */
/* 5. Estadio Azteca estilizado                                        */
/* ------------------------------------------------------------------ */
// ---- Estadio Azteca v1.0: misma firma y huella 80 x 90; 4 draw calls ----
let _matsEst = null;
function materialesEstadio() {
  if (_matsEst) return _matsEst;
  // pasto del campo con franjas y líneas
  const c = lienzo(256, 384);
  const g = c.getContext('2d');
  for (let i = 0; i < 12; i++) {
    g.fillStyle = i % 2 ? '#3f8e3a' : '#479a40';
    g.fillRect(0, (i * 384) / 12, 256, 384 / 12 + 1);
  }
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 4;
  g.strokeRect(8, 8, 240, 368);
  g.beginPath(); g.moveTo(8, 192); g.lineTo(248, 192); g.stroke();
  g.beginPath(); g.arc(128, 192, 34, 0, Math.PI * 2); g.stroke();
  g.strokeRect(64, 8, 128, 58);
  g.strokeRect(64, 318, 128, 58);
  g.strokeRect(96, 8, 64, 22);
  g.strokeRect(96, 354, 64, 22);
  _matsEst = {
    cancha: new THREE.MeshLambertMaterial({ map: texturaDe(c) }),
    lampara: new THREE.MeshBasicMaterial({ color: 0xfff1c4 }),
  };
  return _matsEst;
}

let _geoEst = null;
// Marquesina: auto-iluminada un poco para que su cara inferior no se vea negra desde la calle.
const MAT_MARQUESINA = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, emissive: 0x4a4a52 });

// Rampa helicoidal (caracol): cinta con parapeto, alrededor de un eje vertical en (0,0).
function rampaCaracol(rIn, rOut, y0, y1, vueltas, segPorVuelta, dir) {
  const n = Math.round(vueltas * segPorVuelta), pos = [], col = [];
  const c = new THREE.Color();
  const tri = (a, b, d, hex) => { c.set(hex); for (const v of [a, b, d]) { pos.push(v[0], v[1], v[2]); col.push(c.r, c.g, c.b); } };
  const quad = (a, b, d, e, hex) => { tri(a, b, d, hex); tri(a, d, e, hex); };
  const P = (r, ang, y) => [Math.cos(ang) * r, y, Math.sin(ang) * r];
  const g = 0.45, par = 0.75;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    const a0 = dir * t0 * vueltas * Math.PI * 2, a1 = dir * t1 * vueltas * Math.PI * 2;
    const h0 = y0 + (y1 - y0) * t0, h1 = y0 + (y1 - y0) * t1;
    quad(P(rIn, a0, h0), P(rOut, a0, h0), P(rOut, a1, h1), P(rIn, a1, h1), 0xa9a59a);               // piso de la rampa
    quad(P(rOut, a0, h0 - g), P(rOut, a0, h0 + par), P(rOut, a1, h1 + par), P(rOut, a1, h1 - g), i % 2 ? 0xf3eee0 : 0xe2dccb); // parapeto/faldón
    quad(P(rIn, a0, h0 - g), P(rOut, a0, h0 - g), P(rOut, a1, h1 - g), P(rIn, a1, h1 - g), 0xb9b4a6); // cara inferior
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  return geo;
}

export function crearEstadio() {
  const M = materialesEstadio();
  if (!_geoEst) {
    const K = 1.125; // proporción Z/X (90/80); huella máxima ~40 x 45
    const el = (g) => { g.scale(1, 1, K); return g; };
    const anillo = (rBase, rTope, y0, y1, seg = 40) =>
      el(new THREE.CylinderGeometry(rTope, rBase, y1 - y0, seg, 1, true).translate(0, (y0 + y1) / 2, 0));
    const ang = (x, z) => Math.atan2(z / K, x);
    const franja = (x, z, n) => Math.floor((ang(x, z) + Math.PI) / (Math.PI / n)) % 2;
    const RW = 36.4; // radio (en X) del muro
    const L = [];
    L.push(pintar(anillo(RW, RW, 1.5, 20), 0xcdc6b6));                          // muro de concreto claro
    L.push(pintar(anillo(RW + 0.5, RW + 0.5, 0, 1.6), 0x9d9686));               // zócalo
    for (const y of [6.2, 11.8]) L.push(pintar(anillo(RW + 0.45, RW + 0.45, y, y + 0.7), 0xf4efe2)); // cornisas claras
    L.push(pintar(anillo(RW + 0.4, RW + 0.4, 8.6, 9.6), 0xe07a3c));             // franja naranja de acento
    L.push(pintarCaras(anillo(RW + 0.6, RW + 0.6, 14.4, 19.9), (x, y, z) => (franja(x, z, 24) ? 0x2f58b8 : 0xeeeadf))); // banda azul/blanca
    L.push(pintar(anillo(38.8, 38.8, 19.9, 21.4), PALETA.acento));              // visera naranja
    // columnas / marcos de concreto claro
    const torres = [35, 145, 215, 325, 0, 180].map((d) => { const a = d * Math.PI / 180; return [(RW - 0.1) * Math.cos(a), K * (RW - 0.1) * Math.sin(a)]; });
    const N = 52;
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2;
      const x = (RW + 0.35) * Math.cos(a), z = K * (RW + 0.35) * Math.sin(a);
      if (Math.abs(x) < 14.5 && Math.abs(z) > 20) continue; // huecos para los portales
      if (torres.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 5.2)) continue;
      const th = Math.atan2(Math.cos(a), Math.sin(a) / K);
      L.push(Bx(0xf1ece0, 1.1, 14.2, 0.9, x, 1.5, z, th));
    }
    // portales con letrero (+Z y -Z)
    for (const s of [-1, 1]) {
      L.push(Bx(0x1b2a5a, 26, 9, 3.6, 0, 10.4, s * 42.2));
      L.push(Bx(0xd6d0c2, 16, 10.4, 2.4, 0, 0, s * 42.3));
      L.push(Bx(0x0b1230, 8, 6.5, 0.2, 0, 0, s * 43.55));
    }
    // rampas helicoidales (caracol) pegadas al muro
    torres.forEach(([tx, tz], i) => {
      const dir = i % 2 ? 1 : -1;
      const th = Math.atan2(tx, tz / K / K) ; // orientación irrelevante: la espiral es de revolución
      L.push(Cy(0xe9e3d4, 2.0, 2.1, 17.6, 10, tx, 0, tz));
      L.push(Cy(0xf3eee0, 3.5, 3.5, 0.5, 12, tx, 14.9, tz));
      L.push(Cy(0xe07a3c, 3.55, 3.55, 0.25, 12, tx, 15.4, tz));
      L.push(rampaCaracol(2.0, 3.25, 0.8, 14.4, 2.25, 14, dir).translate(tx, 0, tz));
    });
    // interior (apenas visible desde fuera)
    L.push(pintar(anillo(28, 30, 17.6, 20.2), 0xefebe0));
    L.push(pintarCaras(anillo(21, 29.5, 0.6, 8), (x, y, z) => (franja(x, z, 12) ? 0x2f58b8 : 0x3a6bd0)));
    L.push(pintarCaras(anillo(30, 35.4, 10, 18), (x, y, z) => (franja(x, z, 12) ? 0xe3b53a : 0xf0c850)));
    L.push(pintar(anillo(30, 30, 8, 10), 0x23304f));
    L.push(pintar(el(new THREE.CircleGeometry(21, 40).rotateX(-Math.PI / 2).translate(0, 0.45, 0)), 0x2d6a33));
    // torres de luz sobre la marquesina (dentro de la huella)
    const TL = [[-27, -30], [27, -30], [-27, 30], [27, 30]];
    for (const [x, z] of TL) L.push(Cy(0x8d919a, 0.45, 0.7, 27, 6, x, 0, z));
    _geoEst = {
      estructura: unir(L),
      marquesina: unir([
        pintar(anillo(25, 38.8, 18.6, 20.4, 40), 0xf6f2e8),          // techo blanco visible desde afuera
        pintar(anillo(36.4, 38.8, 19.3, 20.4, 40), 0xffffff),
      ]),
      cancha: new THREE.PlaneGeometry(30, 44).rotateX(-Math.PI / 2).translate(0, 0.7, 0),
      luces: (() => {
        const l = [];
        for (const [x, z] of TL) { const an = Math.atan2(-x, -z); l.push(new THREE.BoxGeometry(6, 2.6, 0.5).rotateY(an).translate(x, 27.6, z)); }
        return fusionar(l);
      })(),
      letrero: fusionar([
        new THREE.PlaneGeometry(24, 4.2).translate(0, 15, 44.06),
        new THREE.PlaneGeometry(24, 4.2).rotateY(Math.PI).translate(0, 15, -44.06),
      ]),
    };
  }
  const grupo = new THREE.Group();
  grupo.name = 'EstadioAzteca';
  grupo.add(
    dMalla(_geoEst.estructura, MATV2, 'estructura'),
    dMalla(_geoEst.marquesina, MAT_MARQUESINA, 'marquesina'),
    dMalla(_geoEst.cancha, M.cancha, 'cancha'),
    dMalla(_geoEst.luces, M.lampara, 'luces'),
    dMalla(_geoEst.letrero, materialLetrero('Estadio Azteca', 1024, 175, 0x1b2a5a, 0xffffff, PALETA.acento), 'letrero'),
  );
  return grupo;
}

/* ------------------------------------------------------------------ */
/* 6. Plaza comercial (fachada principal hacia +Z)                     */
/* ------------------------------------------------------------------ */
let _matsPlaza = null;
export function crearPlazaComercial({ ancho = 60, fondo = 40, nombre = 'Plaza' } = {}) {
  const m = crearMateriales();
  if (!_matsPlaza) {
    _matsPlaza = { crema: lambert(0xe6d9c0), acento: lambert(PALETA.acento), azul: lambert(0x1f2c5e) };
  }
  const alto = Math.min(14, Math.max(10, 9 + ancho / 20));
  const cuerpo = [caja(ancho, alto, fondo, 0, alto / 2, 0)];
  const franjas = [
    caja(ancho + 0.2, 0.9, fondo + 0.2, 0, alto - 2.2, 0),
    caja(ancho + 0.2, 0.35, fondo + 0.2, 0, alto - 3.1, 0),
  ];
  const azul = [caja(ancho + 0.6, 0.9, fondo + 0.6, 0, alto + 0.45, 0)];
  const vidrio = [caja(ancho + 0.15, 3.4, fondo + 0.15, 0, 2.3, 0)];
  const conc = [];
  // marquesina al frente con postes
  const mw = Math.min(ancho * 0.6, 40);
  conc.push(caja(mw, 0.35, 4, 0, 4.6, fondo / 2 + 2));
  for (const sx of [-1, 1]) {
    for (const px of [0.5, 1]) conc.push(cil(0.12, 0.12, 4.6, 6, sx * (mw / 2 - 0.4) * px, 2.3, fondo / 2 + 3.6));
  }
  // equipo en la azotea
  for (let i = -1; i <= 1; i++) conc.push(caja(3, 1.4, 2.2, i * ancho * 0.25, alto + 1.5, -fondo * 0.15));
  const muros = new THREE.Mesh(
    fusionarSlots([cuerpo, franjas, azul, vidrio, conc]),
    [_matsPlaza.crema, _matsPlaza.acento, _matsPlaza.azul, m.vidrio, m.concreto],
  );
  // letrero: dos planos (frente y atrás)
  const lw = Math.min(ancho * 0.5, 28), lh = lw / 7;
  const cy = alto - 5.2;
  const frente = new THREE.PlaneGeometry(lw, lh).translate(0, cy, fondo / 2 + 0.14);
  const atras = new THREE.PlaneGeometry(lw, lh).rotateY(Math.PI).translate(0, cy, -fondo / 2 - 0.14);
  const letrero = new THREE.Mesh(
    fusionar([frente, atras]),
    materialLetrero(nombre, 1024, 146, 0x1f2c5e, 0xffffff, PALETA.acento),
  );
  const grupo = new THREE.Group();
  grupo.name = 'Plaza:' + nombre;
  grupo.add(muros, letrero);
  return grupo;
}

/* ------------------------------------------------------------------ */
/* 7. Estación de Tren Ligero (vías a lo largo de Z)                   */
/* ------------------------------------------------------------------ */
let _matsTren = null;
export function crearEstacionTren(nombre = 'Estación') {
  const m = crearMateriales();
  if (!_matsTren) {
    _matsTren = { techo: lambert(0xdfe3e8), amarillo: lambert(PALETA.amarillo), azul: lambert(0x1f2c5e) };
  }
  const L = 40;
  const base = [caja(6, 1.1, L, 0, 0.55, 0)];
  // postes y bancas
  for (let z = -15; z <= 15; z += 6) {
    for (const sx of [-1, 1]) base.push(cil(0.08, 0.08, 3.4, 6, sx * 2.4, 2.8, z));
  }
  for (const z of [-10, 0, 10]) base.push(caja(0.5, 0.5, 2.2, 0, 1.35, z));
  const techo = [caja(6.4, 0.22, L - 4, 0, 4.5, 0)];
  const lineas = [
    new THREE.PlaneGeometry(0.35, L).rotateX(-Math.PI / 2).translate(-2.6, 1.11, 0),
    new THREE.PlaneGeometry(0.35, L).rotateX(-Math.PI / 2).translate(2.6, 1.11, 0),
  ];
  const fascias = [caja(0.15, 1.5, L - 4, -3.2, 4.0, 0), caja(0.15, 1.5, L - 4, 3.2, 4.0, 0)];
  const cuerpo = new THREE.Mesh(
    fusionarSlots([base, techo, lineas, fascias]),
    [m.concreto, _matsTren.techo, _matsTren.amarillo, _matsTren.azul],
  );
  const pw = 13, ph = 1.3;
  const pD = new THREE.PlaneGeometry(pw, ph).rotateY(Math.PI / 2).translate(3.3, 4.0, 0);
  const pI = new THREE.PlaneGeometry(pw, ph).rotateY(-Math.PI / 2).translate(-3.3, 4.0, 0);
  const letrero = new THREE.Mesh(
    fusionar([pD, pI]),
    materialLetrero(nombre, 1024, 102, 0x1f2c5e, 0xffffff, PALETA.acento),
  );
  const grupo = new THREE.Group();
  grupo.name = 'Estacion:' + nombre;
  grupo.add(cuerpo, letrero);
  return grupo;
}

/* ------------------------------------------------------------------ */
/* 8. Letrero de vía (pórtico), cara principal hacia +Z y -Z           */
/* ------------------------------------------------------------------ */
let _matsLetVia = null;
export function crearLetreroVia(texto = 'Periférico Sur') {
  if (!_matsLetVia) {
    _matsLetVia = { acero: lambert(0x7d828c), verde: lambert(0x0a6b3d) };
  }
  const estructura = [
    cil(0.16, 0.2, 8, 8, -5.1, 4, 0),
    cil(0.16, 0.2, 8, 8, 5.1, 4, 0),
    caja(10.4, 0.25, 0.3, 0, 7.85, 0),
    caja(10.4, 0.25, 0.3, 0, 4.4, 0),
  ];
  const panel = [caja(9, 3.2, 0.16, 0, 6.1, 0)];
  const cuerpo = new THREE.Mesh(fusionarSlots([estructura, panel]), [_matsLetVia.acero, _matsLetVia.verde]);
  const f = new THREE.PlaneGeometry(8.7, 2.9).translate(0, 6.1, 0.09);
  const a = new THREE.PlaneGeometry(8.7, 2.9).rotateY(Math.PI).translate(0, 6.1, -0.09);
  const textoMesh = new THREE.Mesh(
    fusionar([f, a]),
    materialLetrero(texto, 1024, 341, 0x0a6b3d, 0xffffff, 0xffffff, false),
  );
  const grupo = new THREE.Group();
  grupo.name = 'LetreroVia:' + texto;
  grupo.add(cuerpo, textoMesh);
  return grupo;
}

/* ------------------------------------------------------------------ */
/* 9. Árbol (para InstancedMesh)                                       */
/* ------------------------------------------------------------------ */
let _arbol = null;
export function geometriasArbol() {
  if (_arbol) return _arbol;
  const tronco = new THREE.CylinderGeometry(0.2, 0.32, 3, 6).translate(0, 1.5, 0);
  // Copa: bloques de icosaedro; vertexColors solo sombrea (claro arriba, oscuro abajo),
  // el color real llega por instanceColor (verde fresno o morado jacaranda).
  const blob = (r, x, y, z, sy = 0.85) => {
    const g = new THREE.IcosahedronGeometry(r, 0);
    g.scale(1, sy, 1);
    g.translate(x, y, z);
    return g;
  };
  const partes = [
    blob(1.9, 0, 4.2, 0),
    blob(1.5, 1.3, 3.7, 0.4),
    blob(1.5, -1.2, 3.8, -0.5),
    blob(1.3, 0.2, 5.3, 0.9, 0.8),
    blob(1.2, -0.4, 5.2, -1.0, 0.8),
  ].map(limpia);
  const copa = mergeGeometries(partes, false);
  const pos = copa.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getY(i) - 2.4) / 4));
    const v = 0.62 + 0.38 * t;
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = v;
  }
  copa.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const materialTronco = lambert(0x6b4a34);
  const materialCopa = lambert(0xffffff, { vertexColors: true });
  _arbol = { tronco, copa, materialTronco, materialCopa };
  return _arbol;
}

/* ------------------------------------------------------------------ */
/* 10. Marcador flotante                                               */
/* ------------------------------------------------------------------ */
let _geoMarc = null;
const _matsMarc = new Map();
export function crearMarcador(color = PALETA.acento) {
  if (!_geoMarc) {
    const rombo = new THREE.OctahedronGeometry(0.55, 0);
    rombo.scale(1, 1.6, 1);
    const p = rombo.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const v = y > 0.01 ? 1 : y < -0.01 ? 0.55 : 0.8;
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = v;
    }
    rombo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    _geoMarc = {
      anillo: new THREE.RingGeometry(1.05, 1.4, 36).rotateX(-Math.PI / 2).translate(0, 0.07, 0),
      halo: new THREE.CircleGeometry(1.4, 36).rotateX(-Math.PI / 2).translate(0, 0.05, 0),
      rombo,
    };
  }
  let mats = _matsMarc.get(color);
  if (!mats) {
    mats = {
      anillo: new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false }),
      halo: new THREE.MeshBasicMaterial({
        color, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, fog: false,
      }),
      rombo: new THREE.MeshBasicMaterial({ color, vertexColors: true, fog: false }),
    };
    _matsMarc.set(color, mats);
  }
  const grupo = new THREE.Group();
  const anillo = new THREE.Mesh(_geoMarc.anillo, mats.anillo);
  const halo = new THREE.Mesh(_geoMarc.halo, mats.halo);
  const rombo = new THREE.Mesh(_geoMarc.rombo, mats.rombo);
  rombo.position.y = 3;
  grupo.add(halo, anillo, rombo);
  function animar(t) {
    rombo.rotation.y = t * 2;
    rombo.position.y = 3 + Math.sin(t * 3) * 0.3;
    const e = 1 + Math.sin(t * 3) * 0.06;
    anillo.scale.set(e, 1, e);
    halo.scale.set(e, 1, e);
  }
  return { grupo, animar };
}

/* ------------------------------------------------------------------ */
/* 11. Farol (poste de alumbrado ~7 m; el brazo sale hacia +X)         */
/* ------------------------------------------------------------------ */
let _farol = null;
export function crearFarol() {
  if (!_farol) {
    _farol = {
      poste: fusionar([cil(0.08, 0.14, 7, 6, 0, 3.5, 0), caja(1.5, 0.1, 0.12, 0.7, 6.9, 0)]),
      lampara: caja(0.75, 0.12, 0.34, 1.3, 6.82, 0),
      mPoste: lambert(0x4a4f5a),
      mLampara: new THREE.MeshBasicMaterial({ color: 0xffeeb0 }),
    };
  }
  const grupo = new THREE.Group();
  grupo.add(new THREE.Mesh(_farol.poste, _farol.mPoste), new THREE.Mesh(_farol.lampara, _farol.mLampara));
  return grupo;
}

/* ================================================================== */
/* VERSIÓN 1.0 - Helpers de modelado con color por vértice            */
/* (un modelo = 1..6 mallas; geometrías y materiales cacheados;       */
/*  NADA de esto se libera con dispose: es compartido entre zonas)     */
/* ================================================================== */
const MATV = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const MATV2 = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
const MATB = new THREE.MeshBasicMaterial({ vertexColors: true });
const MAT_ORO = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x6e4a0c });

const _geos = new Map();
function memo(clave, fn) {
  let g = _geos.get(clave);
  if (!g) { g = fn(); _geos.set(clave, g); }
  return g;
}

const _col = new THREE.Color();
function pintar(geo, color) {
  const g = limpia(geo);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  _col.set(color);
  for (let i = 0; i < n; i++) { a[i * 3] = _col.r; a[i * 3 + 1] = _col.g; a[i * 3 + 2] = _col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
// Color por cara (triángulo): fn(cx, cy, cz, indiceCara) -> hex
function pintarCaras(geo, fn) {
  const g = limpia(geo);
  const p = g.attributes.position;
  const n = p.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i + 2 < n; i += 3) {
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    _col.set(fn(cx, cy, cz, i / 3));
    for (let k = 0; k < 3; k++) { a[(i + k) * 3] = _col.r; a[(i + k) * 3 + 1] = _col.g; a[(i + k) * 3 + 2] = _col.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const unir = (lista) => mergeGeometries(lista, false);
// Invierte el sentido de las caras (para ver un tazón desde dentro).
function invertir(g) {
  const n = g.index ? g.toNonIndexed() : g;
  const p = n.attributes.position, nr = n.attributes.normal, c = n.attributes.color, uv = n.attributes.uv;
  const swap = (at, i, j) => {
    if (!at) return;
    for (let k = 0; k < at.itemSize; k++) { const t = at.array[i * at.itemSize + k]; at.array[i * at.itemSize + k] = at.array[j * at.itemSize + k]; at.array[j * at.itemSize + k] = t; }
  };
  for (let i = 0; i + 2 < p.count; i += 3) { swap(p, i + 1, i + 2); swap(c, i + 1, i + 2); swap(uv, i + 1, i + 2); swap(nr, i + 1, i + 2); }
  if (nr) for (let i = 0; i < nr.array.length; i++) nr.array[i] = -nr.array[i];
  return n;
}
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Primitivas pintadas. TODAS usan y = base (parte de abajo) salvo Sp.
function Bx(c, w, h, d, x = 0, y = 0, z = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  return pintar(g.translate(x, y, z), c);
}
function Cy(c, rt, rb, h, seg, x = 0, y = 0, z = 0) {
  return pintar(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y + h / 2, z), c);
}
function Cn(c, r, h, seg, x = 0, y = 0, z = 0) {
  return pintar(new THREE.ConeGeometry(r, h, seg).translate(x, y + h / 2, z), c);
}
// Elipsoide centrado en (x,y,z) con semiejes rx, ry, rz.
function Sp(c, rx, ry, rz, x, y, z, w = 8, h = 6) {
  return pintar(new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz).translate(x, y, z), c);
}
// Cúpula (media esfera) con base en y, radio r, altura r*sy.
function domoGeo(r, sy, seg = 14) {
  return new THREE.SphereGeometry(r, seg, Math.ceil(seg / 2), 0, Math.PI * 2, 0, Math.PI / 2).scale(1, sy, 1);
}
// Prisma triangular (frontón / techo a dos aguas) extruido a lo largo de Z.
function Pr(c, w, h, d, x = 0, y = 0, z = 0) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
  return pintar(g.translate(x, y, z), c);
}
// Tronco de pirámide de base cuadrada (lados wb abajo y wt arriba).
function Tr(c, wb, wt, h, x = 0, y = 0, z = 0) {
  const g = new THREE.CylinderGeometry(wt / Math.SQRT2, wb / Math.SQRT2, h, 4).rotateY(Math.PI / 4);
  return pintar(g.translate(x, y + h / 2, z), c);
}
// Campana / remate de torre (revolución).
function Campana(c, r, h, x, y, z, seg = 8) {
  const pts = [[0, 0], [r, 0], [r * 0.96, h * 0.22], [r * 0.72, h * 0.5], [r * 0.42, h * 0.76], [r * 0.16, h * 0.93], [0, h]]
    .map(([a, b]) => new THREE.Vector2(a, b));
  return pintar(new THREE.LatheGeometry(pts, seg).translate(x, y, z), c);
}
const dMalla = (geo, mat, nombre) => { const m = new THREE.Mesh(geo, mat); if (nombre) m.name = nombre; return m; };
const grupoDe = (nombre, ...mallas) => { const g = new THREE.Group(); g.name = nombre; g.add(...mallas); return g; };

/* ------------------------------------------------------------------ */
/* V1. Autos                                                           */
/* ------------------------------------------------------------------ */
const A_VIDRIO = 0x1c2a3a, A_NEG = 0x1a1a1f, A_FARO = 0xfff0b8, A_STOP = 0xd02020, A_CROMO = 0xcfd3d8;
const RADIO_RUEDA = 0.34;

function geoRuedas() {
  return memo('auto|ruedas', () => {
    const L = [];
    for (const sx of [-1, 1]) {
      L.push(pintar(new THREE.CylinderGeometry(RADIO_RUEDA, RADIO_RUEDA, 0.22, 10).rotateZ(Math.PI / 2).translate(sx * 0.8, 0, 0), 0x17171c));
      L.push(pintar(new THREE.CylinderGeometry(0.19, 0.19, 0.25, 8).rotateZ(Math.PI / 2).translate(sx * 0.8, 0, 0), 0xb8bcc4));
      // marca oscura en el rin para que se note el giro
      L.push(pintar(new THREE.BoxGeometry(0.27, 0.07, 0.4).translate(sx * 0.8, 0, 0), 0x2c2f38));
    }
    return unir(L);
  });
}

function geoCarroceria(tipo, color) {
  return memo(`auto|${tipo}|${color}`, () => {
    const L = [];
    if (tipo === 'vocho') {
      L.push(Bx(A_NEG, 1.3, 0.14, 3.5, 0, 0.2, 0));
      L.push(Sp(color, 0.9, 0.5, 2.1, 0, 0.76, 0, 10, 7));
      L.push(Sp(color, 0.72, 0.46, 1.05, 0, 1.1, 0.25, 10, 7));
      L.push(Sp(A_VIDRIO, 0.8, 0.34, 1.12, 0, 1.1, 0.25, 10, 7));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.push(Sp(color, 0.26, 0.4, 0.62, sx * 0.66, 0.62, sz * 1.38, 7, 5));
      for (const sx of [-1, 1]) {
        L.push(Bx(A_NEG, 0.14, 0.05, 1.9, sx * 0.85, 0.34, 0));
        L.push(Sp(A_FARO, 0.15, 0.15, 0.12, sx * 0.66, 0.9, -1.86, 6, 4));
        L.push(Sp(A_STOP, 0.12, 0.1, 0.08, sx * 0.55, 0.86, 1.66, 6, 4));
      }
      L.push(Bx(A_CROMO, 1.5, 0.1, 0.12, 0, 0.36, -2.02));
      L.push(Bx(A_CROMO, 1.5, 0.1, 0.12, 0, 0.36, 2.02));
    } else {
      const patrulla = tipo === 'patrulla', taxi = tipo === 'taxi';
      const cuerpo = patrulla ? 0x14234d : taxi ? 0xf4f1ea : color;
      const techo = patrulla ? 0x14234d : taxi ? 0xf4f1ea : color;
      L.push(Bx(A_NEG, 1.6, 0.2, 3.9, 0, 0.26, 0));
      L.push(Bx(cuerpo, 1.8, 0.62, 4.2, 0, 0.3, 0));
      L.push(Bx(cuerpo, 1.5, 0.55, 2.2, 0, 0.92, 0.3));
      L.push(Bx(A_VIDRIO, 1.53, 0.3, 1.8, 0, 1.04, 0.3));
      L.push(Bx(A_VIDRIO, 1.3, 0.3, 2.24, 0, 1.04, 0.3));
      L.push(Bx(techo, 1.56, 0.07, 2.3, 0, 1.47, 0.3));
      for (const sx of [-1, 1]) {
        L.push(Bx(A_FARO, 0.34, 0.16, 0.08, sx * 0.62, 0.68, -2.1));
        L.push(Bx(A_STOP, 0.34, 0.14, 0.08, sx * 0.62, 0.7, 2.1));
      }
      L.push(Bx(A_NEG, 0.7, 0.14, 0.08, 0, 0.64, -2.1));
      L.push(Bx(A_CROMO, 1.84, 0.12, 0.14, 0, 0.36, -2.07));
      L.push(Bx(A_CROMO, 1.84, 0.12, 0.14, 0, 0.36, 2.07));
      if (taxi) {
        L.push(Bx(PALETA.rosaMexicano, 1.82, 0.22, 4.0, 0, 0.38, 0));
        L.push(Bx(PALETA.rosaMexicano, 1.0, 0.04, 1.2, 0, 0.92, -1.45));
        L.push(Bx(A_NEG, 0.46, 0.05, 0.22, 0, 1.54, 0.3));
        L.push(Bx(0xfff4c0, 0.42, 0.14, 0.18, 0, 1.59, 0.3));
      }
      if (patrulla) {
        L.push(Bx(0xf2f2f2, 1.82, 0.42, 1.7, 0, 0.5, 0.45));
        L.push(Bx(0xf2f2f2, 1.0, 0.04, 1.2, 0, 0.92, -1.45));
        L.push(Bx(0xf2f2f2, 1.82, 0.12, 4.0, 0, 0.32, 0));
      }
    }
    return unir(L);
  });
}

function geoTorreta(estado) {
  // estado 0 = apagada, 1 = rojo encendido, 2 = azul encendido
  return memo('auto|torreta|' + estado, () => {
    const rojo = estado === 1 ? 0xff2a2a : 0x4a1212;
    const azul = estado === 2 ? 0x3a78ff : 0x14224a;
    return unir([
      Bx(A_NEG, 0.8, 0.07, 0.36, 0, 0, 0),
      Bx(rojo, 0.36, 0.17, 0.3, -0.2, 0.07, 0),
      Bx(azul, 0.36, 0.17, 0.3, 0.2, 0.07, 0),
    ]);
  });
}

export function crearAuto(tipo = 'sedan', color) {
  const t = ['vocho', 'taxi', 'sedan', 'patrulla'].includes(tipo) ? tipo : 'sedan';
  const col = color ?? (t === 'vocho' ? 0xe8e0c8 : 0x2f6fb5);
  const grupo = new THREE.Group();
  grupo.name = 'Auto:' + t;
  grupo.add(dMalla(geoCarroceria(t, col), MATV, 'carroceria'));
  const sep = t === 'vocho' ? 1.25 : 1.35;
  const rDel = dMalla(geoRuedas(), MATV, 'ruedasDel');
  const rTra = dMalla(geoRuedas(), MATV, 'ruedasTra');
  rDel.position.set(0, RADIO_RUEDA, -sep);
  rTra.position.set(0, RADIO_RUEDA, sep);
  grupo.add(rDel, rTra);
  let torreta = null, estado = 0, tt = 0;
  if (t === 'patrulla') {
    torreta = dMalla(geoTorreta(0), MATB, 'torreta');
    torreta.position.set(0, 1.54, 0.3);
    grupo.add(torreta);
  }
  function animar(dt, velocidad = 0, sirena = false) {
    const d = -(velocidad || 0) * dt / RADIO_RUEDA; // frente en -Z: la rueda gira hacia -Z
    rDel.rotation.x += d;
    rTra.rotation.x += d;
    if (torreta) {
      tt += dt;
      const e = sirena ? (Math.floor(tt * 7) % 2 ? 1 : 2) : 0;
      if (e !== estado) { estado = e; torreta.geometry = geoTorreta(e); }
    }
  }
  return { grupo, animar };
}

/* ------------------------------------------------------------------ */
/* V2. Baliza de misión                                                */
/* ------------------------------------------------------------------ */
const _matsBaliza = new Map();
let _geoBaliza = null;
export function crearBaliza(color = PALETA.acento) {
  if (!_geoBaliza) {
    const col = new THREE.CylinderGeometry(1.5, 1.5, 40, 16, 1, true).translate(0, 20, 0);
    const p = col.attributes.position, a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const v = 1 - Math.min(1, p.getY(i) / 40) * 0.85; a[i * 3] = a[i * 3 + 1] = a[i * 3 + 2] = v; }
    col.setAttribute('color', new THREE.BufferAttribute(a, 3));
    _geoBaliza = {
      columna: col,
      nucleo: new THREE.CylinderGeometry(0.6, 0.6, 40, 8, 1, true).translate(0, 20, 0),
      anillo: new THREE.RingGeometry(2.0, 2.7, 32).rotateX(-Math.PI / 2).translate(0, 0.1, 0),
    };
  }
  let m = _matsBaliza.get(color);
  if (!m) {
    const base = { color, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };
    m = {
      columna: new THREE.MeshBasicMaterial({ ...base, vertexColors: true, opacity: 0.4 }),
      nucleo: new THREE.MeshBasicMaterial({ ...base, opacity: 0.35 }),
      anillo: new THREE.MeshBasicMaterial({ ...base, opacity: 0.8 }),
    };
    _matsBaliza.set(color, m);
  }
  const columna = dMalla(_geoBaliza.columna, m.columna, 'columna');
  const nucleo = dMalla(_geoBaliza.nucleo, m.nucleo, 'nucleo');
  const anillo = dMalla(_geoBaliza.anillo, m.anillo, 'anillo');
  columna.renderOrder = nucleo.renderOrder = anillo.renderOrder = 5;
  const grupo = grupoDe('Baliza', columna, nucleo, anillo);
  function animar(t) {
    const e = 1 + Math.sin(t * 3) * 0.08;
    anillo.scale.set(e, 1, e);
    columna.scale.set(1 + Math.sin(t * 2) * 0.06, 1, 1 + Math.sin(t * 2) * 0.06);
    columna.rotation.y = t * 0.5;
    nucleo.rotation.y = -t;
  }
  return { grupo, animar };
}

/* ------------------------------------------------------------------ */
/* V3. Parada de transporte (4 x 2 m, 3 m de alto; frente +Z)           */
/* ------------------------------------------------------------------ */
export function crearParada(texto = 'Parada') {
  const geo = memo('parada', () => unir([
    Bx(0x3a3f4c, 2.9, 0.12, 2, -0.55, 2.55, 0),            // techito
    Bx(PALETA.acento, 2.95, 0.1, 2.05, -0.55, 2.67, 0),    // cubierta de color
    Bx(0x4a4f5a, 0.12, 2.55, 0.12, -1.85, 0, -0.85),
    Bx(0x4a4f5a, 0.12, 2.55, 0.12, 0.75, 0, -0.85),
    Bx(0x4a4f5a, 0.12, 2.55, 0.12, -1.85, 0, 0.85),
    Bx(0x4a4f5a, 0.12, 2.55, 0.12, 0.75, 0, 0.85),
    Bx(0x9fc9d8, 2.6, 1.7, 0.05, -0.55, 0.5, -0.9),        // vidrio trasero
    Bx(0x8b5a3a, 2.2, 0.08, 0.5, -0.55, 0.55, -0.6),       // banca
    Bx(0x4a4f5a, 0.1, 0.55, 0.4, -1.5, 0, -0.6),
    Bx(0x4a4f5a, 0.1, 0.55, 0.4, 0.4, 0, -0.6),
    Bx(0x4a4f5a, 0.12, 3, 0.12, 1.55, 0, -0.1),                // poste del letrero
    Bx(0x1f2c5e, 0.96, 0.66, 0.1, 1.55, 2.2, 0),
  ]));
  const plano = memo('parada|cara', () => fusionar([
    new THREE.PlaneGeometry(0.88, 0.58).translate(1.55, 2.53, 0.06),
    new THREE.PlaneGeometry(0.88, 0.58).rotateY(Math.PI).translate(1.55, 2.53, -0.06),
  ]));
  return grupoDe('Parada:' + texto,
    dMalla(geo, MATV, 'estructura'),
    dMalla(plano, materialLetrero(texto, 384, 256, 0x1f2c5e, 0xffffff, PALETA.acento), 'letrero'));
}

/* ------------------------------------------------------------------ */
/* V4. Zócalo (70 x 70, asta de 25 m y bandera de 10 x 6 m)            */
/* ------------------------------------------------------------------ */
export function crearZocalo() {
  const piso = memo('zocalo|piso', () => {
    const L = [Bx(0xbdb9b0, 70, 0.15, 70)];
    L.push(Bx(0xd6d2c8, 66, 0.04, 66, 0, 0.15, 0));
    L.push(Bx(0xa8a499, 70, 0.06, 4, 0, 0.15, 0), Bx(0xa8a499, 4, 0.06, 70, 0, 0.15, 0));
    L.push(Bx(0xa8a499, 3, 0.06, 88, 0, 0.15, 0, Math.PI / 4), Bx(0xa8a499, 3, 0.06, 88, 0, 0.15, 0, -Math.PI / 4));
    L.push(Cy(0xe2ded3, 9, 9, 0.2, 24, 0, 0.15, 0), Cy(0xcfcabd, 6.5, 6.5, 0.2, 24, 0, 0.35, 0), Cy(0xe8e4da, 4, 4, 0.25, 20, 0, 0.55, 0));
    L.push(Cy(0xc9c5ba, 0.55, 0.7, 24.2, 10, 0, 0.8, 0));
    L.push(pintar(new THREE.SphereGeometry(0.55, 8, 6).translate(0, 25.4, 0), 0xe3b53a));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      L.push(Cy(0xa7a296, 1.0, 1.2, 1.1, 8, sx * 31, 0.15, sz * 31));
      L.push(Cy(0xd9b44a, 0.5, 0.8, 0.5, 8, sx * 31, 1.25, sz * 31));
    }
    return unir(L);
  });
  const bandera = memo('zocalo|bandera', () => {
    const W = 10, H = 6, X0 = 0.4, Y1 = 24.2;
    const onda = (g) => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const u = (p.getX(i) - X0) / W; p.setZ(i, Math.sin(u * 6.5) * 0.55 * (0.1 + u)); }
      return g;
    };
    const L = [];
    const franjas = [0x00834a, 0xf4f4ee, 0xce1126];
    franjas.forEach((c, i) => {
      L.push(pintar(onda(new THREE.PlaneGeometry(W / 3, H, 4, 3).translate(X0 + W / 6 + i * W / 3, Y1 - H / 2, 0)), c));
    });
    const esc = new THREE.CircleGeometry(0.95, 8).translate(X0 + W / 2, Y1 - H / 2, 0);
    L.push(pintar(onda(esc.clone()).translate(0, 0, 0.04), 0x7a4a22));
    L.push(pintar(onda(esc.clone()).translate(0, 0, -0.04), 0x7a4a22));
    return unir(L);
  });
  return grupoDe('Zocalo', dMalla(piso, MATV, 'piso'), dMalla(bandera, MATV2, 'bandera'));
}

/* ------------------------------------------------------------------ */
/* V5. Catedral Metropolitana (55 x 30, fachada +Z)                    */
/* ------------------------------------------------------------------ */
export function crearCatedral() {
  const geo = memo('catedral', () => {
    const P = 0x9d9089, P2 = 0x84766f, Pc = 0xb2a39a, OSC = 0x2a2428, PLO = 0x6f7b84, CAMP = 0x74848f;
    const L = [];
    L.push(Bx(P2, 55, 1, 30, 0, 0, 0));                         // zócalo
    L.push(Bx(P, 30, 17, 24, 0, 1, -3));                        // nave
    L.push(Bx(P, 55, 13, 12, 0, 1, -4));                        // crucero
    L.push(Bx(P, 36, 14, 6.4, 0, 1, 11.6));                     // cuerpo de fachada
    L.push(Bx(PLO, 30.6, 0.6, 24.6, 0, 18, -3));                // azotea nave
    L.push(Bx(PLO, 55.6, 0.6, 12.6, 0, 14, -4));                // azotea crucero
    for (let x = -26; x <= 26; x += 4.3) L.push(Cn(Pc, 0.5, 1.8, 4, x, 14.6, -9.4)); // pináculos
    for (let x = -13; x <= 13; x += 4.3) L.push(Cn(Pc, 0.5, 1.8, 4, x, 18.6, -14.6));
    // torres campanario (+Z)
    for (const sx of [-1, 1]) {
      const x = sx * 19;
      L.push(Bx(P, 9, 22, 9, x, 1, 10.5));
      L.push(Bx(Pc, 9.6, 0.7, 9.6, x, 12, 10.5), Bx(Pc, 9.6, 0.7, 9.6, x, 22, 10.5));
      L.push(Bx(P, 7.4, 8, 7.4, x, 23, 10.5));                  // campanario
      for (const [dx, dz, ry] of [[0, 3.75, 0], [0, -3.75, 0], [3.75, 0, Math.PI / 2], [-3.75, 0, Math.PI / 2]]) {
        L.push(Bx(OSC, 2.2, 4.6, 0.3, x + dx, 24.4, 10.5 + dz, ry));
        L.push(Bx(Pc, 3.2, 0.5, 0.5, x + dx, 29.2, 10.5 + dz, ry));
      }
      L.push(Bx(Pc, 8.6, 0.8, 8.6, x, 31, 10.5));
      L.push(Campana(CAMP, 3.7, 3.1, x, 31.8, 10.5, 8));
      L.push(Bx(0xe3b53a, 0.18, 1.3, 0.18, x, 34.9, 10.5), Bx(0xe3b53a, 0.8, 0.18, 0.18, x, 35.4, 10.5));
      for (const [dx, dz] of [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8]]) L.push(Cn(Pc, 0.45, 2, 4, x + dx, 31.8, 10.5 + dz));
    }
    // portal central
    L.push(Bx(Pc, 11, 12.4, 0.8, 0, 1, 14.6));
    L.push(Bx(OSC, 3.6, 5.4, 0.3, 0, 1, 15.0));
    L.push(Bx(P2, 5.6, 4.2, 0.3, 0, 7.4, 15.0));
    L.push(Bx(OSC, 1.6, 3, 0.3, 0, 8, 15.1));
    L.push(Pr(Pc, 11, 3.6, 0.8, 0, 13.4, 14.6));
    for (const sx of [-1, 1]) {
      L.push(Bx(OSC, 2.4, 4.4, 0.3, sx * 7.4, 3.5, 14.9));
      L.push(Bx(P2, 2.8, 2.4, 0.3, sx * 7.4, 8.8, 14.9));
    }
    // escalones
    L.push(Bx(P2, 30, 0.3, 0.8, 0, 0, 15.0), Bx(P2, 26, 0.3, 0.6, 0, 0.3, 14.9));
    // cúpula
    L.push(Cy(P, 5.8, 5.8, 6.4, 16, 0, 14.6, -4));
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      L.push(Bx(OSC, 1.2, 3.4, 0.3, Math.sin(a) * 5.85, 16.4, -4 + Math.cos(a) * 5.85, a));
    }
    L.push(pintarCaras(domoGeo(5.8, 0.95, 16).translate(0, 21, -4), (x, y, z, i) => (i % 4 < 2 ? 0x7a8a96 : 0x6b7b87)));
    L.push(Cy(P, 1.6, 1.8, 2.6, 8, 0, 26.2, -4));
    L.push(Campana(CAMP, 1.8, 2, 0, 28.8, -4, 8));
    L.push(Bx(0xe3b53a, 0.15, 1.2, 0.15, 0, 30.8, -4));
    return unir(L);
  });
  return grupoDe('CatedralMetropolitana', dMalla(geo, MATV, 'catedral'));
}

/* ------------------------------------------------------------------ */
/* V6. Palacio Nacional (100 x 20, alto 14, torre del reloj)           */
/* ------------------------------------------------------------------ */
export function crearPalacioNacional() {
  const geo = memo('palacio', () => {
    const T = 0x9a3b2e, T2 = 0x86322a, PI = 0xdcccaa, OSC = 0x2b2423, ORO = 0xe3b53a;
    const L = [];
    L.push(Bx(T, 100, 13.2, 18.3, 0, 0, -0.65));
    L.push(Bx(PI, 100.4, 1, 18.7, 0, 0, -0.65));                // zócalo
    L.push(Bx(PI, 100.4, 0.35, 18.7, 0, 6.2, -0.65));            // moldura entre pisos
    L.push(Bx(PI, 100.6, 0.8, 18.8, 0, 13.2, -0.65));            // cornisa
    L.push(Bx(T2, 100, 0.6, 18.4, 0, 14, -0.65));                // peto
    for (let x = -49; x <= 49; x += 3.5) L.push(Bx(PI, 1.4, 0.7, 0.5, x, 14.6, 8.4)); // almenas frente
    for (const sx of [-1, 1]) L.push(Bx(T, 14, 2.4, 18.3, sx * 43, 14.6, -0.65)); // pabellones
    // ventanas
    for (let x = -46; x <= 46; x += 4) {
      if (Math.abs(x) < 13) continue;
      const puerta = Math.abs(Math.abs(x) - 30) < 0.1 && false;
      // piso bajo
      L.push(Bx(PI, 1.9, 3.1, 0.25, x, 1.8, 8.55), Bx(OSC, 1.3, 2.5, 0.3, x, 2.1, 8.58));
      // piso alto
      L.push(Bx(PI, 1.9, 3.4, 0.25, x, 7.6, 8.55), Bx(OSC, 1.3, 2.7, 0.3, x, 7.95, 8.58));
      L.push(Bx(OSC, 1.3, 2.4, 0.2, x, 2.1, -10), Bx(OSC, 1.3, 2.6, 0.2, x, 7.95, -10));
    }
    // puertas laterales
    for (const sx of [-1, 1]) L.push(Bx(PI, 3.2, 4.4, 0.4, sx * 30, 1, 8.6), Bx(OSC, 2.2, 3.7, 0.5, sx * 30, 1, 8.65));
    // portal central
    L.push(Bx(PI, 22, 14, 1, 0, 0, 8.5));
    L.push(Bx(T2, 14, 6, 0.2, 0, 7.2, 9.52));
    for (const sx of [-1, 1]) {
      L.push(Bx(OSC, 1.4, 3, 0.2, sx * 3.2, 7.5, 9.56));
      L.push(Bx(OSC, 1.4, 3, 0.2, sx * 8, 7.5, 9.56));
      L.push(Bx(OSC, 1.4, 3.6, 0.3, sx * 8, 2.0, 9.56));
    }
    L.push(Bx(OSC, 3.6, 4.8, 0.3, 0, 1, 9.6));
    L.push(Bx(PI, 5.4, 0.35, 1.3, 0, 6.2, 9.1));                // balcón
    L.push(Bx(PI, 5.6, 1.0, 0.15, 0, 6.5, 9.8));
    L.push(Bx(OSC, 1.6, 3.2, 0.25, 0, 7.0, 9.6));
    L.push(Bx(ORO, 1.0, 0.7, 0.2, 0, 11.6, 9.55));              // escudo
    // torre del reloj
    L.push(Bx(T, 10, 6, 8, 0, 14, 0));
    L.push(Bx(PI, 10.8, 0.7, 8.8, 0, 20, 0), Bx(PI, 10.4, 0.5, 8.4, 0, 14, 0));
    L.push(Bx(PI, 7.6, 4.2, 6.2, 0, 20.7, 0));
    for (const sz of [-1, 1]) {
      L.push(pintar(new THREE.CylinderGeometry(1.7, 1.7, 0.3, 14).rotateX(Math.PI / 2).translate(0, 17, sz * 4.15), 0xf4eedb));
      L.push(Bx(OSC, 0.14, 1.2, 0.12, 0, 17, sz * 4.35), Bx(OSC, 1.0, 0.14, 0.12, 0.4, 17, sz * 4.35));
      L.push(Bx(OSC, 2.2, 2.6, 0.2, 0, 21.4, sz * 3.2));
    }
    L.push(Bx(OSC, 0.2, 2.6, 2.2, 3.82, 21.4, 0), Bx(OSC, 0.2, 2.6, 2.2, -3.82, 21.4, 0));
    L.push(Cy(PI, 3.4, 3.8, 0.7, 8, 0, 24.9, 0));
    L.push(pintarCaras(domoGeo(3.2, 0.9, 10).translate(0, 25.6, 0), (x, y, z, i) => (i % 2 ? 0xc9b996 : 0xb9a984)));
    L.push(Cy(PI, 0.5, 0.6, 1.0, 6, 0, 28.4, 0));
    L.push(Bx(ORO, 0.15, 1.5, 0.15, 0, 29.4, 0));
    return unir(L);
  });
  return grupoDe('PalacioNacional', dMalla(geo, MATV, 'palacio'));
}

/* ------------------------------------------------------------------ */
/* V7. Torre Latinoamericana (base 16 x 16, ~90 m)                     */
/* ------------------------------------------------------------------ */
export function crearTorreLatino() {
  const { cuerpo, luces } = memo('torre', () => {
    const VID = 0x3f8f9f, VID2 = 0x35808f, BANDA = 0xd6dee2, ACERO = 0x707882, BASE = 0xb9b3a6;
    const L = [Bx(BASE, 16, 12, 16, 0, 0, 0)];
    for (const y of [2.2, 5.2, 8.2]) L.push(Bx(VID2, 16.1, 1.8, 16.1, y === 2.2 ? 0 : 0, y, 0));
    L.push(Bx(ACERO, 16.6, 0.6, 16.6, 0, 12, 0));
    const tramo = (w, y0, y1, paso) => {
      L.push(Bx(VID, w, y1 - y0, w, 0, y0, 0));
      for (let y = y0 + 0.6; y < y1 - 0.3; y += paso) L.push(Bx(BANDA, w + 0.3, 0.5, w + 0.3, 0, y, 0));
      const o = w / 2;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.push(Bx(ACERO, 0.5, y1 - y0, 0.5, sx * o, y0, sz * o));
    };
    tramo(13, 12.6, 50, 2.5);
    L.push(Bx(ACERO, 13.8, 0.5, 13.8, 0, 50, 0));
    tramo(10.5, 50.5, 66, 2.5);
    L.push(Bx(ACERO, 11.2, 0.5, 11.2, 0, 66, 0));
    tramo(8, 66.5, 76, 2.5);
    L.push(Bx(0x2f4752, 10, 2.2, 10, 0, 76, 0));
    L.push(Bx(VID, 5, 4.8, 5, 0, 78.2, 0));
    L.push(Cy(ACERO, 0.7, 1.4, 2.2, 8, 0, 83, 0));
    L.push(Cy(0xe6e6e6, 0.1, 0.45, 4.8, 6, 0, 85.2, 0));
    L.push(Cy(0xd23a2a, 0.08, 0.1, 0.5, 6, 0, 86, 0));
    const N = [Bx(0xffd98a, 10.15, 0.5, 10.15, 0, 77.1, 0), Bx(0xff2a1a, 0.7, 0.7, 0.7, 0, 90, 0)];
    for (const y of [3.0, 6.0, 9.0]) N.push(Bx(0xffe3a0, 16.15, 0.2, 16.15, 0, y, 0));
    return { cuerpo: unir(L), luces: unir(N) };
  });
  return grupoDe('TorreLatinoamericana', dMalla(cuerpo, MATV, 'torre'), dMalla(luces, MATB, 'luces'));
}

/* ------------------------------------------------------------------ */
/* V8. Palacio de Bellas Artes (50 x 40, cúpula naranja ~30 m)         */
/* ------------------------------------------------------------------ */
export function crearBellasArtes() {
  const geo = memo('bellasartes', () => {
    const M = 0xe8dfc6, M2 = 0xcfc3a2, OSC = 0x2a2a30, TECHO = 0xbfb8a4, ORO = 0xe3b53a;
    const azulejo = (x, y, z, i) => {
      const a = Math.atan2(z, x);
      const k = (Math.floor((a + Math.PI) / (Math.PI / 8)) + Math.floor(y / 1.3)) % 3;
      return k === 0 ? 0xe0762e : k === 1 ? 0xe8b84a : 0xd4562a;
    };
    const L = [];
    L.push(Bx(M2, 50, 1, 34, 0, 0, -3));
    L.push(Bx(M, 50, 14, 34, 0, 1, -3));
    L.push(Bx(M2, 50.4, 0.7, 34.4, 0, 15, -3));
    L.push(Bx(TECHO, 46, 0.4, 30, 0, 15.7, -3));
    // escalinata (z 14..20)
    for (let i = 0; i < 5; i++) L.push(Bx(M2, 34 - i * 1.6, 0.2 * (i + 1), 1.2, 0, 0, 19.4 - i * 1.2));
    // pórtico
    for (let i = 0; i < 6; i++) L.push(Cy(M, 0.7, 0.8, 11, 8, -12 + i * 4.8, 1, 17.4));
    L.push(Bx(M2, 30.4, 1.6, 4.8, 0, 12, 16.9));
    L.push(Pr(M, 30, 4, 4.8, 0, 13.6, 16.9));
    L.push(Bx(ORO, 6, 0.6, 5, 0, 13.6, 16.9));
    L.push(Bx(OSC, 5, 7, 0.3, 0, 1, 14.1));
    // ventanas
    for (const sx of [-1, 1]) for (const x of [19.5, 22.5]) {
      L.push(Bx(OSC, 1.6, 4.4, 0.2, sx * x, 2, 14.05), Bx(OSC, 1.6, 3.2, 0.2, sx * x, 8, 14.05));
    }
    for (const sx of [-1, 1]) for (let z = -17; z <= 11; z += 4.5) {
      L.push(Bx(OSC, 0.2, 4.4, 1.6, sx * 25.02, 2, z), Bx(OSC, 0.2, 3.2, 1.6, sx * 25.02, 8, z));
    }
    // cúpula principal
    L.push(Cy(M, 10, 10, 3, 16, 0, 15.7, -3));
    L.push(Cy(M2, 10.3, 10.3, 0.5, 16, 0, 18.7, -3));
    L.push(pintarCaras(domoGeo(9.5, 0.85, 16).translate(0, 19.2, -3), azulejo));
    L.push(Cy(M, 1.6, 2.0, 2.2, 8, 0, 26.7, -3));
    L.push(Cn(ORO, 1.5, 2.8, 8, 0, 28.9, -3));
    L.push(Bx(ORO, 0.15, 1.2, 0.15, 0, 31.6, -3));
    // cúpulas menores
    for (const [x, z] of [[-16, 7], [16, 7], [-16, -14], [16, -14]]) {
      L.push(Cy(M, 4.2, 4.2, 1.5, 12, x, 15.7, z));
      L.push(pintarCaras(domoGeo(4.2, 0.8, 12).translate(x, 17.2, z), (px, py, pz, i) => (i % 2 ? 0xe0762e : 0xe8b84a)));
      L.push(Cn(ORO, 0.4, 1.6, 6, x, 20.5, z));
    }
    // estatuas doradas en las esquinas de la cornisa
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.push(Bx(ORO, 1.1, 1.6, 1.1, sx * 24, 15.7, 14 * (sz > 0 ? 1 : -1) - 3 + (sz > 0 ? 0 : 0)));
    return unir(L);
  });
  return grupoDe('PalacioBellasArtes', dMalla(geo, MATV, 'bellasartes'));
}

/* ------------------------------------------------------------------ */
/* V9. Ángel de la Independencia (base 10 x 10, ~35 m)                 */
/* ------------------------------------------------------------------ */
export function crearAngel() {
  const { piedra, oro } = memo('angel', () => {
    const P = 0xe4ddc8, P2 = 0xc9c1aa, G = 0xe3b53a, G2 = 0xc99a2c;
    const L = [Bx(P2, 10, 0.5, 10, 0, 0, 0), Bx(P, 8.6, 0.5, 8.6, 0, 0.5, 0), Bx(P2, 7.2, 0.5, 7.2, 0, 1.0, 0), Bx(P, 6, 0.6, 6, 0, 1.5, 0)];
    L.push(Bx(P, 4.8, 2.6, 4.8, 0, 2.1, 0), Bx(P2, 5.2, 0.4, 5.2, 0, 4.7, 0));
    L.push(Cy(P, 1.15, 1.5, 22, 10, 0, 5.1, 0));
    for (let y = 8; y < 27; y += 3.2) L.push(Cy(P2, 1.3, 1.3, 0.3, 10, 0, y, 0));
    L.push(Cy(P2, 1.9, 1.2, 1.2, 10, 0, 27.1, 0));
    L.push(Bx(P, 3.2, 0.5, 3.2, 0, 28.3, 0));
    // leones/figuras en las esquinas de la base
    const O = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      O.push(Cy(G2, 0.35, 0.5, 1.3, 6, sx * 3.25, 1.5, sz * 3.25));
      O.push(pintar(new THREE.SphereGeometry(0.34, 6, 4).translate(sx * 3.25, 3.0, sz * 3.25), G));
    }
    O.push(Cy(G2, 1.0, 1.3, 1.0, 8, 0, 28.8, 0));
    O.push(Cn(G, 1.0, 2.3, 8, 0, 29.8, 0));                     // falda
    O.push(Cy(G, 0.5, 0.75, 1.7, 8, 0, 31.6, 0));               // torso
    O.push(pintar(new THREE.SphereGeometry(0.34, 6, 5).translate(0, 33.6, 0), G));
    O.push(Bx(G, 0.22, 1.7, 0.22, 0.85, 32.0, 0.05, 0, -0.55));   // brazo con corona
    O.push(pintar(new THREE.TorusGeometry(0.5, 0.11, 4, 8).translate(1.35, 34.1, 0.05), G2));
    O.push(Bx(G, 0.22, 1.4, 0.22, -0.55, 30.6, 0.2, 0, 0.15));   // brazo con cadena
    for (const sx of [-1, 1]) {
      O.push(Bx(G, 1.5, 3.8, 0.16, sx * 1.05, 31.8, -0.5, 0, -sx * 0.38));
      O.push(Bx(G2, 1.1, 2.6, 0.16, sx * 1.7, 31.6, -0.62, 0, -sx * 0.7));
    }
    return { piedra: unir(L), oro: unir(O) };
  });
  return grupoDe('AngelIndependencia', dMalla(piedra, MATV, 'columna'), dMalla(oro, MAT_ORO, 'angel'));
}

/* ------------------------------------------------------------------ */
/* V10. Castillo de Chapultepec (cerro r45 x 12 m + castillo 60 x 22)  */
/* ------------------------------------------------------------------ */
export function crearCastillo() {
  const { cerro, castillo } = memo('castillo', () => {
    const R = rng(11);
    const verdes = [0x2f5a30, 0x3a6b38, 0x274d2b, 0x35633a];
    const L = [pintarCaras(new THREE.CylinderGeometry(32, 45, 12, 18, 1, false).translate(0, 6, 0), (x, y, z, i) => (y > 11.9 ? 0x4a7a3c : verdes[(i * 7) % 4]))];
    const alt = (r) => Math.max(0, Math.min(12, 12 * (45 - r) / 13));
    const arbol = (x, y, z, s) => {
      const c = [0x1f4a28, 0x2a5d30, 0x336b36][Math.floor(R() * 3)];
      L.push(Cy(0x5a3d28, 0.25 * s, 0.35 * s, 1.4 * s, 5, x, y, z));
      L.push(Cn(c, 2.4 * s, 4 * s, 6, x, y + 1.0 * s, z));
      L.push(Cn(c, 1.8 * s, 3.4 * s, 6, x, y + 3.2 * s, z));
    };
    for (let i = 0; i < 46; i++) {
      const a = R() * Math.PI * 2, r = 34 + R() * 9.5;
      arbol(Math.cos(a) * r, alt(r) - 0.3, Math.sin(a) * r, 0.9 + R() * 0.7);
    }
    for (let i = 0; i < 18; i++) {
      const a = R() * Math.PI * 2, r = 22 + R() * 9;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(z) < 13.5 && Math.abs(x) < 33) continue;
      arbol(x, 11.9, z, 0.8 + R() * 0.5);
    }
    const Y = 12, C = 0xe8d9b0, C2 = 0xd4c391, OSC = 0x2c2a2e, TEJA = 0xb4573c;
    const K = [];
    K.push(Bx(C2, 60.6, 1.2, 22.6, 0, Y, 0));
    K.push(Bx(C, 60, 9.4, 22, 0, Y + 1.2, 0));
    K.push(Bx(C2, 60.6, 0.5, 22.6, 0, Y + 10.6, 0));
    K.push(Bx(0xc8b88a, 58, 0.4, 20, 0, Y + 11.1, 0));
    for (let x = -29; x <= 29; x += 2.6) K.push(Bx(C2, 1.2, 0.9, 0.6, x, Y + 11.1, 10.6), Bx(C2, 1.2, 0.9, 0.6, x, Y + 11.1, -10.6));
    for (let x = -25.5; x <= 25.5; x += 3.4) {
      K.push(Bx(OSC, 1.5, 3.2, 0.25, x, Y + 2.2, 11.02), Bx(OSC, 1.5, 3.2, 0.25, x, Y + 6.4, 11.02));
      K.push(Bx(C2, 2.0, 0.3, 0.4, x, Y + 5.4, 11.1), Bx(C2, 2.0, 0.3, 0.4, x, Y + 9.6, 11.1));
      K.push(Bx(OSC, 1.5, 3.2, 0.25, x, Y + 2.2, -11.02), Bx(OSC, 1.5, 3.2, 0.25, x, Y + 6.4, -11.02));
    }
    // terraza frontal
    K.push(Bx(C2, 26, 0.7, 4, 0, Y, 12.4));
    K.push(Bx(C, 26, 0.5, 0.4, 0, Y + 0.7, 14.2));
    // torre del Caballero Alto
    K.push(Cy(C, 4.6, 5.0, 8, 12, -24, Y + 11.4, -2));
    K.push(Cy(C2, 5.6, 5.6, 0.7, 12, -24, Y + 19.4, -2));
    K.push(Cy(C, 5.0, 5.0, 3.0, 12, -24, Y + 20.1, -2));
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      K.push(Bx(OSC, 1.5, 2.0, 0.3, -24 + Math.sin(a) * 5.0, Y + 20.5, -2 + Math.cos(a) * 5.0, a));
    }
    K.push(Cy(C2, 5.9, 5.9, 0.5, 12, -24, Y + 23.1, -2));
    K.push(Cn(TEJA, 6.2, 3.4, 12, -24, Y + 23.6, -2));
    K.push(Bx(0xe3b53a, 0.14, 1.4, 0.14, -24, Y + 27.0, -2));
    // torre cuadrada del otro extremo
    K.push(Bx(C, 7, 6.5, 7, 24, Y + 11.4, -3), Bx(C2, 7.6, 0.5, 7.6, 24, Y + 17.9, -3));
    K.push(Tr(TEJA, 7.6, 1.0, 3.2, 24, Y + 18.4, -3));
    K.push(Bx(OSC, 1.8, 3.4, 0.2, 24, Y + 12.8, -3 + 3.52));
    return { cerro: unir(L), castillo: unir(K) };
  });
  return grupoDe('CastilloChapultepec', dMalla(cerro, MATV, 'cerro'), dMalla(castillo, MATV, 'castillo'));
}

/* ------------------------------------------------------------------ */
/* V11. Pirámide circular de Cuicuilco (d 50, alto 10, rampa +Z)       */
/* ------------------------------------------------------------------ */
export function crearPiramide() {
  const geo = memo('piramide', () => {
    const L = [];
    const radios = [25, 21, 17, 13, 9];
    radios.forEach((r, i) => {
      L.push(pintarCaras(new THREE.CylinderGeometry(r - 0.5, r, 2, 22).translate(0, i * 2 + 1, 0),
        (x, y, z, k) => (y > i * 2 + 1.99 ? 0x6a696f : (k % 4 < 2 ? 0x4a4a50 : 0x3e3e44))));
    });
    L.push(Cy(0x2d2d32, 3.4, 3.8, 0.8, 8, 0, 10, 0));          // altar
    // rampa: perfil en Z-Y, ancho 6 en X
    const s = new THREE.Shape();
    s.moveTo(25.4, 0); s.lineTo(8.5, 10); s.lineTo(8.5, 0); s.closePath();
    const rampa = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: false }).translate(0, 0, -3).rotateY(-Math.PI / 2);
    L.push(pintar(rampa, 0x77767d));
    for (const sx of [-1, 1]) L.push(pintar(new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false }).translate(0, 0, -0.4).rotateY(-Math.PI / 2).translate(sx * 3.4, 0.25, 0), 0x3a3a40));
    return unir(L);
  });
  return grupoDe('PiramideCuicuilco', dMalla(geo, MATV, 'piramide'));
}

/* ------------------------------------------------------------------ */
/* V12. Torre de Rectoría UNAM (30 x 12, 35 m, mural en +Z)            */
/* ------------------------------------------------------------------ */
export function crearRectoria() {
  const geo = memo('rectoria', () => {
    const R = rng(23);
    const CON = 0xd9d4c6, OSC = 0x2c3b4a;
    const L = [];
    L.push(Bx(CON, 30, 34, 12, 0, 0, 0));
    L.push(Bx(0xb0aa9c, 30.6, 1, 12.6, 0, 34, 0));
    L.push(Bx(0xb8b2a4, 44, 5, 22, 0, 0, 6));
    L.push(Bx(OSC, 44.2, 1.6, 22.2, 0, 1.4, 6));
    L.push(Bx(0xa49e90, 44.6, 0.5, 22.6, 0, 5, 6));
    // ventanas a los lados del mural y atrás
    for (let y = 8; y < 33; y += 3) {
      for (const sx of [-1, 1]) L.push(Bx(OSC, 4.6, 1.3, 0.2, sx * 12.5, y, 6.05));
      L.push(Bx(OSC, 28, 1.3, 0.2, 0, y, -6.05));
    }
    for (const sx of [-1, 1]) L.push(Bx(OSC, 0.2, 30, 8, sx * 15.05, 3, 0));
    // mural en relieve: rejilla 10 x 13 con profundidad variable
    const paleta = [0xc4442a, 0xe3a21a, 0x2f6fa8, 0x3d8a4f, 0xf0e8d2, 0x1d2a44, 0xd9742a, 0x8a3a22];
    for (let j = 0; j < 13; j++) for (let i = 0; i < 10; i++) {
      const v = Math.sin(i * 1.3 + j * 0.7) + Math.sin(j * 1.1 - i * 0.45) + 2;
      const c = paleta[Math.floor(v * 1.9 + R() * 1.3) % 8];
      const prof = 0.15 + R() * 1.1;
      L.push(Bx(c, 1.94, 1.94, prof, -9 + i * 2, 7 + j * 2, 6));
    }
    L.push(pintar(new THREE.CylinderGeometry(3.4, 3.4, 1.9, 14).rotateX(Math.PI / 2).translate(0, 20, 6.95), 0xf2c230));
    L.push(pintar(new THREE.CylinderGeometry(1.7, 1.7, 2.6, 10).rotateX(Math.PI / 2).translate(0, 20, 7.3), 0xc4442a));
    return unir(L);
  });
  return grupoDe('TorreRectoria', dMalla(geo, MATV, 'rectoria'));
}

/* ------------------------------------------------------------------ */
/* V13. Biblioteca Central UNAM (26 x 26, cubo de 24 m sobre vidrio 4 m) */
/* Total: 28 m (4 m de basamento + 24 m de cubo).                       */
/* ------------------------------------------------------------------ */
let _texMosaico = null;
function texturaMosaico() {
  if (_texMosaico) return _texMosaico;
  const S = 1024, Q = 512, N = 32, T = Q / N;
  const c = lienzo(S, S);
  const g = c.getContext('2d');
  const R = rng(5);
  const pal = ['#c98a2b', '#a8541f', '#d9b25f', '#8a3a22', '#2f6fa8', '#1d4f7a', '#3d8a4f', '#2a5f3a', '#c4442a', '#e8d9b0', '#6b4a8a'];
  g.fillStyle = '#3a2a20';
  g.fillRect(0, 0, S, S);
  for (let f = 0; f < 4; f++) {
    const ox = (f % 2) * Q, oy = (f >> 1) * Q;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const dx = i - N / 2 + 0.5, dy = j - N / 2 + 0.5;
      let k;
      if (f === 0) k = Math.floor(Math.max(Math.abs(dx), Math.abs(dy)) / 2.2) * 3 + (Math.abs(dx) > Math.abs(dy) ? 1 : 0); // cuadros concéntricos
      else if (f === 1) k = Math.floor((i + j) / 3) + (((i >> 1) + (j >> 1)) % 2) * 5;                                    // diagonales
      else if (f === 2) k = Math.floor(Math.hypot(dx, dy) / 2.4) + (Math.atan2(dy, dx) > 0 ? 4 : 0);                       // anillos
      else k = (i >> 2) * 3 + (j >> 2) * 5 + (R() < 0.18 ? 2 : 0);                                                         // bloques
      g.fillStyle = pal[((k % pal.length) + pal.length) % pal.length];
      g.fillRect(ox + i * T + 1, oy + j * T + 1, T - 2, T - 2);
    }
  }
  _texMosaico = texturaDe(c);
  return _texMosaico;
}

export function crearBibliotecaCentral() {
  const { estructura, mosaico } = memo('biblioteca', () => {
    const VID = 0x3f7f8a, ACERO = 0x6f7780;
    const L = [Bx(VID, 26, 4, 26, 0, 0, 0), Bx(ACERO, 26.4, 0.4, 26.4, 0, 3.6, 0), Bx(ACERO, 26.4, 0.4, 26.4, 0, 0, 0)];
    for (let k = -12; k <= 12; k += 3) {
      L.push(Bx(0x9ac7d0, 0.25, 3.6, 26.3, k, 0.2, 0), Bx(0x9ac7d0, 26.3, 3.6, 0.25, 0, 0.2, k));
    }
    L.push(Bx(0xb9a98a, 26.4, 0.8, 26.4, 0, 28, 0));              // remate
    L.push(Bx(0x8a8f96, 8, 0.2, 1.6, 0, 0, 13.9), Bx(0x8a8f96, 8, 0.4, 0.8, 0, 0, 13.5));
    const P = [];
    const caras = [[0, 0, 13.02, 0], [1, 0, 0, Math.PI], [2, 13.02, 0, Math.PI / 2], [3, -13.02, 0, -Math.PI / 2]];
    // 0:+Z 1:-Z 2:+X 3:-X, cada cara usa un cuadrante del atlas
    const cuad = [0, 1, 2, 3];
    caras.forEach(([f, x, , ry], n) => {
      const g = new THREE.PlaneGeometry(26, 24);
      const uv = g.attributes.uv, qx = (cuad[f] % 2) * 0.5, qy = cuad[f] < 2 ? 0.5 : 0;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, qx + uv.getX(i) * 0.5, qy + uv.getY(i) * 0.5);
      g.rotateY(ry);
      const d = 13.02;
      g.translate(Math.sin(ry) * d, 16, Math.cos(ry) * d);
      P.push(g);
    });
    return { estructura: unir(L), mosaico: fusionar(P) };
  });
  const mMos = _mosaicoMat || (_mosaicoMat = new THREE.MeshLambertMaterial({ map: texturaMosaico(), flatShading: true }));
  return grupoDe('BibliotecaCentral', dMalla(estructura, MATV, 'basamento'), dMalla(mosaico, mMos, 'mosaico'));
}
let _mosaicoMat = null;

/* ------------------------------------------------------------------ */
/* V14. Estadio Olímpico Universitario (70 x 80, 12 m, tazón)          */
/* ------------------------------------------------------------------ */
export function crearEstadioOlimpico() {
  const geo = memo('olimpico', () => {
    const K = 40 / 35;
    const el = (g) => { g.scale(1, 1, K); return g; };
    const ang = (x, z) => Math.atan2(z / K, x);
    const cono = (rB, rT, y0, y1, seg = 28) => el(new THREE.CylinderGeometry(rT, rB, y1 - y0, seg, 1, true).translate(0, (y0 + y1) / 2, 0));
    const R = rng(3);
    const L = [];
    // talud exterior volcánico en tres terrazas irregulares
    const tal = [[35, 32.4, 0, 4.2], [32.4, 29.8, 4.2, 8.2], [29.8, 27.8, 8.2, 12]];
    tal.forEach(([a, b, y0, y1], n) => {
      const g = limpia(cono(a, b, y0, y1));
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const f = 1 + Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 9 + 1.3) * 0.012 + Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 23) * 0.01; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
      L.push(pintarCaras(g, (x, y, z, k) => ([0x4a403b, 0x5e5049, 0x6d5f56, 0x3d3532][(k + n) % 4])));
    });
    // labio superior
    L.push(pintar(el(new THREE.RingGeometry(26.2, 28.4, 28).rotateX(-Math.PI / 2).translate(0, 12.02, 0)), 0xd9d3c6));
    // tazón interior (se ve desde dentro): invertido
    const gradas = limpia(cono(20, 26.4, 2, 12, 28));
    L.push(invertir(pintarCaras(gradas, (x, y, z, k) => {
      const a = ang(x, z), s = Math.floor((a + Math.PI) / (Math.PI / 14));
      const fila = Math.floor(y / 2.2);
      return (s + fila) % 2 ? 0xe3b53a : 0x2f58b8;
    })));
    // pista y cancha
    L.push(pintar(el(new THREE.CircleGeometry(20.2, 28).rotateX(-Math.PI / 2).translate(0, 2.0, 0)), 0xa4513a));
    for (let i = 0; i < 8; i++) {
      L.push(pintar(new THREE.PlaneGeometry(22, 38 / 8).rotateX(-Math.PI / 2).translate(0, 2.12, -19 + (i + 0.5) * 38 / 8), i % 2 ? 0x3f8e3a : 0x479a40));
    }
    L.push(pintar(new THREE.PlaneGeometry(22, 0.25).rotateX(-Math.PI / 2).translate(0, 2.14, 0), 0xf0f0f0));
    // panel de mural en relieve sobre el talud +Z
    const tilt = Math.atan2(8, 12);
    const paleta = [0xc4442a, 0xe3a21a, 0x2f6fa8, 0xf0e8d2, 0x1d2a44, 0xd9742a, 0x3d8a4f];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) {
      const y = 2.2 + j * 2.2 + 1.1, x = -11 + i * 2;
      const rr = y < 4.2 ? 35 - 2.6 * (y / 4.2) : y < 8.2 ? 32.4 - 2.6 * ((y - 4.2) / 4) : 29.8 - 2 * ((y - 8.2) / 3.8);
      const zc = K * Math.sqrt(Math.max(0, rr * rr - x * x));
      const c = paleta[Math.floor((Math.sin(i * 1.7 + j) + 1) * 3.4 + R() * 1.4) % 7];
      const prof = 0.2 + R() * 0.9;
      const g = new THREE.BoxGeometry(2.0, 2.1, prof).rotateX(-tilt).translate(x, y, zc + 0.15);
      L.push(pintar(g, c));
    }
    return unir(L);
  });
  return grupoDe('EstadioOlimpicoUniversitario', dMalla(geo, MATV, 'olimpico'));
}

/* ------------------------------------------------------------------ */
/* V15. Centro de Coyoacán: parroquia (15 x 30, frente +Z) + fuente    */
/* La fuente de los coyotes está en z = +37 (22 m delante de la fachada)*/
/* ------------------------------------------------------------------ */
function coyote(color) {
  const L = [
    Bx(color, 0.5, 0.5, 1.3, 0, 0.55, 0), Bx(color, 0.46, 0.55, 0.5, 0, 0.7, -0.5),
    Bx(color, 0.38, 0.36, 0.42, 0, 1.15, -0.85), Bx(color, 0.2, 0.18, 0.4, 0, 1.1, -1.2),
    Cn(color, 0.1, 0.3, 4, -0.12, 1.5, -0.8), Cn(color, 0.1, 0.3, 4, 0.12, 1.5, -0.8),
    Bx(color, 0.14, 0.14, 0.7, 0, 0.8, 0.9, 0, 0), Bx(color, 0.14, 0.5, 0.14, 0, 0.85, 1.1),
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.push(Bx(color, 0.14, 0.6, 0.14, sx * 0.17, 0, sz * 0.5));
  return L;
}

export function crearParroquia() {
  const geo = memo('parroquia', () => {
    const OC = 0xd9a65f, RO = 0xd98c7a, CR = 0xe8d4a8, TEJA = 0xa84a35, OSC = 0x2a2326, CAMP = 0xc4a368;
    const L = [];
    L.push(Bx(OC, 13, 10.5, 28, 0, 0, -1));                        // nave z -15..13
    L.push(Pr(TEJA, 13.8, 3.2, 28.4, 0, 10.5, -1));
    L.push(Bx(RO, 15, 13, 2, 0, 0, 13.4));                          // fachada z 12.4..14.4
    L.push(Pr(RO, 15, 3.4, 2, 0, 13, 13.4), Pr(CR, 8, 2, 0.4, 0, 14.4, 14.5));
    L.push(Bx(CR, 5.4, 8.4, 0.6, 0, 0, 14.7));                      // portada barroca
    L.push(Bx(OSC, 2.2, 4.2, 0.14, 0, 0, 14.93));
    L.push(Bx(CR, 3.4, 0.5, 0.5, 0, 8.4, 14.7));
    L.push(Bx(OSC, 1.2, 2.0, 0.14, 0, 9.4, 14.4));
    L.push(Bx(CR, 1.6, 0.4, 0.2, 0, 11.4, 14.4));
    for (const sx of [-1, 1]) {
      L.push(Bx(CR, 0.55, 12.5, 0.3, sx * 7.2, 0, 14.5), Bx(CR, 0.7, 0.7, 0.4, sx * 2.9, 8, 14.8));
      L.push(Bx(OC, 1.1, 2.0, 0.2, sx * 4.7, 3.5, 14.45)); // nichos
    }
    // cúpula pequeña en el crucero
    L.push(Cy(OC, 3.2, 3.2, 1.8, 10, 0, 13.7, 0));
    L.push(pintarCaras(domoGeo(3.2, 0.9, 10).translate(0, 15.5, 0), (x, y, z, i) => (i % 2 ? 0xd4b878 : 0xc4a368)));
    L.push(Bx(0xe3b53a, 0.12, 1.2, 0.12, 0, 18.4, 0));
    // torre campanario
    L.push(Bx(RO, 4.4, 18, 4.4, -5.2, 0, 12.2));
    L.push(Bx(CR, 4.8, 0.5, 4.8, -5.2, 12, 12.2), Bx(CR, 4.8, 0.5, 4.8, -5.2, 18, 12.2));
    L.push(Bx(RO, 3.8, 4.4, 3.8, -5.2, 18.5, 12.2));
    for (const [dx, dz, ry] of [[0, 1.95, 0], [0, -1.95, 0], [1.95, 0, Math.PI / 2], [-1.95, 0, Math.PI / 2]]) L.push(Bx(OSC, 1.4, 3, 0.16, -5.2 + dx, 19, 12.2 + dz, ry));
    L.push(Bx(CR, 4.4, 0.4, 4.4, -5.2, 22.9, 12.2));
    L.push(Cn(TEJA, 2.7, 3.0, 4, -5.2, 23.3, 12.2));
    L.push(Bx(0xe3b53a, 0.12, 1.2, 0.12, -5.2, 26.2, 12.2));
    // atrio
    L.push(Bx(0xb8b09c, 15, 0.12, 1.2, 0, 0, 14.4));
    // fuente de los coyotes (centro en z = 37)
    const FZ = 37;
    L.push(Cy(0xa39d90, 6.2, 6.2, 1.0, 20, 0, 0, FZ));
    L.push(pintar(new THREE.CircleGeometry(5.4, 20).rotateX(-Math.PI / 2).translate(0, 1.03, FZ), 0x4aa3c8));
    L.push(Cy(0x8e887b, 0.6, 0.9, 3.2, 8, 0, 1.0, FZ), Cy(0x8e887b, 1.7, 0.6, 0.5, 10, 0, 4.2, FZ));
    L.push(Cn(0xbfe6f5, 0.35, 2.4, 6, 0, 4.7, FZ));
    for (const sx of [-1, 1]) {
      L.push(Bx(0x8e887b, 1.3, 0.45, 2.4, sx * 3.2, 0.9, FZ));
      for (const g of coyote(0x7a4a28)) L.push(g.rotateY(sx > 0 ? Math.PI / 2 : -Math.PI / 2).translate(sx * 3.2, 1.35, FZ));
    }
    return unir(L);
  });
  return grupoDe('ParroquiaCoyoacan', dMalla(geo, MATV, 'coyoacan'));
}

/* ================================================================== */
/* VERSIÓN 2.0 - Atlas de fachadas, suelo, props, cielo y charco       */
/* (todo generado por código, sin marcas reales)                       */
/* ================================================================== */
const mezcla = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

/* ------------------------------------------------------------------ */
/* V2.1 Atlas de fachadas: 8 columnas (estilos) x 4 filas (tipos)      */
/*   fila 0: piso alto con herrería   fila 1: piso alto con ropa/AC    */
/*   fila 2: planta baja comercial    fila 3: planta baja de vivienda  */
/*   Cada tile = 3 m de ancho x 3.2 m de alto (256x256 px). y=0 arriba */
/* ------------------------------------------------------------------ */
const ESTILOS_FACHADA = [
  { muro: '#dd3f80', muro2: '#c4336c', marco: '#fbeedb', losa: '#f3e1cb', zoc: '#8e2350', herr: '#24232b' }, // rosa mexicano
  { muro: '#f4c73c', muro2: '#e3b22a', marco: '#c3532c', losa: '#b94f2a', zoc: '#9a4a24', herr: '#2b2a2e' }, // amarillo maíz
  { muro: '#2f50a4', muro2: '#264489', marco: '#efe4cc', losa: '#e6dbc2', zoc: '#1d2f66', herr: '#14141a' }, // azul añil
  { muro: '#8fd8b6', muro2: '#79c4a1', marco: '#f7f2e4', losa: '#ede7d5', zoc: '#4f9a7e', herr: '#2a2f2e' }, // verde menta
  { muro: '#eadcbf', muro2: '#dccdac', marco: '#c4b08a', losa: '#cab790', zoc: '#9b8864', herr: '#1b1b1f' }, // crema con herrería
  { muro: '#ab4b32', muro2: '#933e29', marco: '#e8e0d0', losa: '#d9d0c0', zoc: '#6a2c1e', herr: '#1f1f24', ladrillo: true },
  { muro: '#a9a8a3', muro2: '#92918c', marco: '#d6d5d0', losa: '#d0cfca', zoc: '#6e6d69', herr: '#2a2a2e', concreto: true },
  { muro: '#8c3b2b', muro2: '#74301f', marco: '#bfbaac', losa: '#c6c1b2', zoc: '#5a2a20', herr: '#17171b', colonial: true },
];
const NEGOCIOS = [
  { t: 'ABARROTES\nLUPITA', fondo: '#d92b2b', tinta: '#ffe14a', borde: '#7a1010', toldo: ['#d92b2b', '#fff3d0'] },
  { t: 'TORTILLERÍA\nLA GÜERA', fondo: '#f5ecd2', tinta: '#c2341f', borde: '#fff6dc', toldo: ['#f2c230', '#fff6dc'] },
  { t: 'PAPELERÍA\nEL LÁPIZ', fondo: '#f4c20d', tinta: '#1d3f8f', borde: '#fff', toldo: ['#2c6bd0', '#fff'] },
  { t: 'FARMACIA\nSAN JUDAS', fondo: '#ffffff', tinta: '#1f8a4c', borde: '#d6f0e0', toldo: ['#1f8a4c', '#ffffff'] },
  { t: 'CERRAJERÍA\nLLAVES 24H', fondo: '#1d2a4a', tinta: '#ffd34d', borde: '#0a1020', toldo: ['#1d2a4a', '#ffd34d'] },
  { t: 'TALLER\nHNOS. RUIZ', fondo: '#e8e0c8', tinta: '#1a1a1a', borde: '#f5c518', toldo: ['#e8590c', '#fff1d6'] },
  { t: 'LAVANDERÍA\nBURBUJAS', fondo: '#4fb0e6', tinta: '#ffffff', borde: '#14598a', toldo: ['#4fb0e6', '#ffffff'] },
  { t: 'ESTÉTICA\nYESI', fondo: '#e0517a', tinta: '#ffffff', borde: '#7a1f3c', toldo: ['#e0517a', '#fff0f4'] },
];
const ROPA_COL = ['#f4f1e8', '#e63a46', '#2aa7d6', '#f2c230', '#6cc24a', '#8e4ec2', '#ff8c3a'];

function moduloFachada(g, k, col, fila) {
  const st = ESTILOS_FACHADA[col];
  const rnd = rng(900 + col * 37 + fila * 101);
  const R = (x, y, w, h, c, m = '#000') => {
    g.fillStyle = c; g.fillRect(x, y, w, h);
    k.fillStyle = m; k.fillRect(x, y, w, h);
  };
  const P = (fn, c, m = '#000') => {
    for (const [ctx, cc] of [[g, c], [k, m]]) { ctx.fillStyle = cc; ctx.beginPath(); fn(ctx); ctx.fill(); }
  };
  const T = (fn, c, lw, m = '#000') => {
    for (const [ctx, cc] of [[g, c], [k, m]]) {
      ctx.strokeStyle = cc; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); fn(ctx); ctx.stroke();
    }
  };
  const velo = (x, y, w, h, a0, a1) => { // degradado vertical negro solo en color (suciedad)
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, `rgba(30,20,10,${a0})`); gr.addColorStop(1, `rgba(30,20,10,${a1})`);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  };

  /* ---- muro ---- */
  R(0, 0, 256, 256, st.muro);
  if (st.ladrillo) {
    R(0, 0, 256, 256, '#cdbfa6');
    const cc = ['#a84a31', '#b85b3b', '#9a4130', '#c4694a', '#a3452f'];
    const rh = 256 / 20;
    for (let r = 0; r < 20; r++) {
      const off = (r % 2) * 16;
      const fila8 = Array.from({ length: 8 }, () => cc[(rnd() * cc.length) | 0]);
      for (let i = -1; i < 9; i++) {
        g.fillStyle = fila8[((i % 8) + 8) % 8];
        g.fillRect(i * 32 + off + 1.5, r * rh + 1.3, 29, rh - 2.6);
      }
    }
  } else if (st.concreto) {
    for (let i = 0; i < 2; i++) R(i * 128 - 1.5, 0, 3, 256, mezcla(st.muro, '#000', 0.38));
    for (let j = 1; j < 4; j++) R(0, j * 64 - 1, 256, 2, mezcla(st.muro, '#000', 0.22));
    for (let i = 0; i < 40; i++) { // tablas de cimbra
      g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '40,40,40'},0.07)`;
      g.fillRect(rnd() * 240, rnd() * 250, 10 + rnd() * 50, 4 + rnd() * 10);
    }
  } else if (st.colonial) {
    R(0, 0, 256, 256, '#34201e');
    const tez = ['#7c2f26', '#8c382b', '#6a2a25', '#964230', '#7a3029', '#5f2623'];
    for (let r = 0; r < 14; r++) {
      const ws = Array.from({ length: 5 + (r % 2) }, () => 0.55 + rnd() * 0.9);
      const sum = ws.reduce((q, w) => q + w, 0);
      let x = 0;
      const y0 = r * 18.3;
      for (const w of ws) {
        const ww = (w / sum) * 256, hh = 14.5 + rnd() * 2.5;
        g.fillStyle = tez[(rnd() * tez.length) | 0];
        g.beginPath(); g.roundRect(x + 1.8, y0 + 1.8, ww - 3.6, hh, 3); g.fill();
        g.fillStyle = 'rgba(255,170,140,.13)'; g.fillRect(x + 4, y0 + 3, ww - 8, 2.2);
        for (let q = 0; q < 3; q++) { g.fillStyle = 'rgba(20,5,5,.35)'; g.fillRect(x + 4 + rnd() * (ww - 10), y0 + 5 + rnd() * 9, 2, 2); } // poros
        x += ww;
      }
    }
    // pilastras de cantera en las juntas entre crujías
    for (const px of [0, 240]) {
      R(px, 0, 16, 256, st.marco);
      for (let j = 0; j < 8; j++) R(px, j * 32 + 31, 16, 1.8, mezcla(st.marco, '#000', 0.35));
      R(px + (px ? 0 : 14), 0, 2, 256, 'rgba(0,0,0,.18)');
    }
  } else {
    for (let i = 0; i < 18; i++) { // aplanado con manchones suaves de otro tono
      const w = 30 + rnd() * 60, h = 20 + rnd() * 50, cx = w + rnd() * (256 - 2 * w), cy = rnd() * 240;
      const c1 = rnd() < 0.5 ? st.muro2 : mezcla(st.muro, '#fff', 0.3);
      const rg = g.createRadialGradient(cx, cy, 0, cx, cy, w);
      rg.addColorStop(0, c1 + 'aa'); rg.addColorStop(1, c1 + '00');
      g.save(); g.translate(cx, cy); g.scale(1, h / w); g.translate(-cx, -cy);
      g.fillStyle = rg; g.fillRect(cx - w, cy - w, w * 2, w * 2); g.restore();
    }
  }
  if (fila >= 2 && !st.concreto) R(8, 214, 240, 24, st.zoc); // zócalo pintado en planta baja
  if (fila >= 2 && st.colonial) R(10, 216, 236, 22, st.marco);

  /* ---- piezas ---- */
  const persiana = (x, y, w, h, c = '#2f5a3c') => {
    R(x, y, w, h, c);
    for (let yy = y + 5; yy < y + h - 3; yy += 7) R(x + 3, yy, w - 6, 2.2, mezcla(c, '#000', 0.4));
    R(x, y, w, 3, mezcla(c, '#fff', 0.2));
  };
  const maceta = (x, y) => {
    for (const [dx, c] of [[0, '#3f8f45'], [10, '#2f7a3a'], [-8, '#59b04a']]) P((ct) => ct.arc(x + 11 + dx, y - 14, 10, 0, 7), c);
    P((ct) => { ct.moveTo(x, y - 14); ct.lineTo(x + 22, y - 14); ct.lineTo(x + 18, y); ct.lineTo(x + 4, y); }, '#c8643a');
    R(x - 1, y - 16, 24, 4, '#d97745');
    P((ct) => ct.arc(x + 6, y - 22, 3, 0, 7), '#ff5c8a');
    P((ct) => ct.arc(x + 18, y - 20, 3, 0, 7), '#ffd23a');
  };
  const ac = (x, y) => {
    R(x, y, 58, 34, '#e9ecee');
    R(x, y, 58, 5, '#ffffff');
    R(x + 4, y + 10, 50, 19, '#c9d0d5');
    for (let i = 0; i < 5; i++) R(x + 6, y + 12 + i * 3.6, 46, 1.6, '#7e8991');
    R(x, y + 34, 58, 3, 'rgba(0,0,0,.25)');
    g.fillStyle = 'rgba(70,55,40,.28)'; g.fillRect(x + 22, y + 37, 7, 34);
  };
  const ropa = (x1, x2, y) => {
    T((c) => { c.moveTo(x1, y); c.quadraticCurveTo((x1 + x2) / 2, y + 12, x2, y); }, '#34302c', 1.8);
    const n = ((x2 - x1) / 30) | 0;
    for (let i = 0; i < n; i++) {
      const px = x1 + 14 + i * 30, t = (px - x1) / (x2 - x1), yy = y + 24 * t * (1 - t) * 1;
      R(px, yy, 17, 20 + rnd() * 14, ROPA_COL[(rnd() * ROPA_COL.length) | 0]);
    }
  };
  const vidrio = (x, y, w, h, cortina) => {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#a4c8de'); gr.addColorStop(1, '#31506a');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    k.fillStyle = '#fff'; k.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(255,255,255,.24)';
    g.beginPath(); g.moveTo(x, y + h * 0.55); g.lineTo(x + w * 0.55, y); g.lineTo(x + w * 0.82, y); g.lineTo(x, y + h * 0.85); g.fill();
    if (cortina) { // cortinas (también se ven iluminadas de noche)
      g.fillStyle = cortina; g.fillRect(x, y, w * 0.3, h); g.fillRect(x + w * 0.7, y, w * 0.3, h);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + w * 0.3 - 2, y, 2, h);
    }
  };
  const rejas = (x, y, w, h, tipo) => {
    T((c) => { for (let xx = x + 8; xx < x + w - 2; xx += 14) { c.moveTo(xx, y); c.lineTo(xx, y + h); } }, st.herr, 3.4);
    T((c) => { c.moveTo(x, y + h * 0.5); c.lineTo(x + w, y + h * 0.5); }, st.herr, 3.4);
    if (tipo === 'orn') {
      T((c) => { for (let xx = x + 15; xx < x + w - 8; xx += 28) { c.moveTo(xx, y + h * 0.5); c.arc(xx, y + h * 0.5 - 8, 8, Math.PI / 2, Math.PI * 2.5); } }, st.herr, 2.6);
      T((c) => { for (let xx = x + 15; xx < x + w - 8; xx += 28) { c.moveTo(xx, y + h * 0.5); c.arc(xx, y + h * 0.5 + 8, 8, -Math.PI / 2, Math.PI * 1.5); } }, st.herr, 2.6);
    }
  };
  const vent = (x, y, w, h, o = {}) => {
    const mc = o.marco || st.marco;
    R(x - 7, y - 7, w + 14, h + 14, mc);
    R(x - 7, y + h + 4, w + 14, 3, 'rgba(0,0,0,.18)');
    vidrio(x, y, w, h, o.cortina);
    if (o.cruz) {
      T((c) => { c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * 0.45); c.lineTo(x + w, y + h * 0.45); }, '#dfe4e7', 3.6);
    }
    if (o.herr) rejas(x, y, w, h, o.herr);
    if (o.dintel) R(x - 14, y - 19, w + 28, 9, '#eee6d8');
    R(x - 11, y + h + 7, w + 22, 8, st.losa);
    R(x - 11, y + h + 7, w + 22, 2, 'rgba(255,255,255,.4)');
    velo(x + 2, y + h + 15, w - 4, 34, 0.2, 0);
  };
  const balcon = (x, y, w, h) => { // barandal de herrería: y = arriba del barandal
    R(x - 8, y + h, w + 16, 9, st.marco);
    R(x - 8, y + h + 9, w + 16, 3, 'rgba(0,0,0,.3)');
    T((c) => { c.moveTo(x, y); c.lineTo(x + w, y); c.moveTo(x, y + h); c.lineTo(x + w, y + h); }, st.herr, 4);
    T((c) => { for (let xx = x + 4; xx <= x + w; xx += 11) { c.moveTo(xx, y); c.lineTo(xx, y + h); } }, st.herr, 2.6);
    T((c) => { for (let xx = x + 9; xx < x + w - 6; xx += 22) c.arc(xx, y + h / 2, 5, 0, 7); }, st.herr, 2);
  };

  if (fila === 0) {
    switch (col) {
      case 0: vent(78, 64, 100, 98, { herr: 'orn', cortina: '#fff0c8' }); break;
      case 1: vent(70, 62, 116, 102, { herr: 'rej' }); break;
      case 2: vent(30, 64, 70, 100, { herr: 'rej', cortina: '#f6d8b0' }); vent(156, 64, 70, 100, { herr: 'rej' }); break;
      case 3: vent(64, 68, 128, 92, { cruz: true, herr: 'rej' }); break;
      case 4: vent(58, 60, 140, 106, { herr: 'orn', cortina: '#e7c9a0' }); break;
      case 5: vent(72, 70, 112, 92, { herr: 'rej', dintel: true }); break;
      case 6: {
        R(8, 60, 240, 100, '#d9d8d3');
        for (let i = 0; i < 3; i++) {
          vidrio(14 + i * 79, 66, 73, 88, ['#f2d8b0', null, '#c8dff0'][i]);
          T((c) => { c.moveTo(14 + i * 79 + 36, 66); c.lineTo(14 + i * 79 + 36, 154); }, '#dde0e2', 3);
        }
        R(8, 160, 240, 18, st.muro2);
        T((c) => { c.moveTo(8, 178); c.lineTo(248, 178); }, '#6f6e6a', 2);
        break;
      }
      default: { // colonial: balcón con puertaventana
        R(66, 14, 124, 196, st.marco);
        vidrio(76, 24, 104, 130, null);
        R(76, 24, 104, 130 * 0, '#000');
        T((c) => { c.moveTo(128, 24); c.lineTo(128, 154); }, '#3d2a1c', 5);
        T((c) => { c.moveTo(76, 60); c.lineTo(180, 60); }, '#3d2a1c', 3.4);
        R(76, 150, 104, 56, st.muro2);
        R(54, 196, 148, 12, st.marco);
        R(54, 208, 148, 4, 'rgba(0,0,0,.3)');
        balcon(60, 146, 136, 50);
        break;
      }
    }
  } else if (fila === 1) {
    switch (col) {
      case 0: vent(82, 88, 94, 82, { cortina: '#ffd6e6' }); ropa(6, 250, 48); maceta(92, 170); maceta(150, 170); break;
      case 1: vent(46, 66, 100, 98, { herr: 'rej' }); ac(170, 98); maceta(60, 164); break;
      case 2: vent(24, 72, 68, 92, { cortina: '#d9e6ff' }); vent(164, 72, 68, 92, {}); ac(104, 104); break;
      case 3: vent(66, 78, 124, 86, { cruz: true }); ropa(6, 250, 40); maceta(76, 164); maceta(140, 164); break;
      case 4: { // balconcito con puertaventana y plantas
        R(70, 24, 116, 188, st.marco);
        vidrio(80, 34, 96, 120, '#f1dcc0');
        T((c) => { c.moveTo(128, 34); c.lineTo(128, 154); }, '#3a2c20', 4);
        balcon(58, 150, 140, 46);
        maceta(66, 150); maceta(160, 150);
        break;
      }
      case 5: vent(36, 70, 88, 92, { herr: 'rej' }); ac(152, 86); ropa(130, 252, 62); break;
      case 6: {
        R(8, 60, 240, 100, '#d9d8d3');
        vidrio(14, 66, 73, 88, null); ac(16, 118);
        vidrio(93, 66, 73, 88, '#bfe0cf');
        vidrio(172, 66, 73, 88, null); R(180, 70, 58, 68, '#f4f1e8'); R(180, 70, 58, 12, '#2aa7d6');
        for (const x of [36, 114, 192]) T((c) => { c.moveTo(x, 66); c.lineTo(x, 154); }, '#dde0e2', 3);
        R(8, 160, 240, 18, st.muro2);
        for (let i = 0; i < 4; i++) maceta(24 + i * 58, 178);
        break;
      }
      default: { // postigos de madera
        for (const x0 of [36, 160]) {
          R(x0 - 8, 22, 76, 168, st.marco);
          vidrio(x0 + 8, 30, 44, 150, null);
          persiana(x0 - 6, 30, 14, 150); persiana(x0 + 52, 30, 14, 150);
          R(x0 - 10, 190, 80, 9, st.marco);
        }
        break;
      }
    }
  } else if (fila === 2) {
    const n = NEGOCIOS[col];
    // cortina metálica medio abierta: arriba vitrina con mercancía, abajo cortina
    const ox = 14, ow = 228, oy = 72, oh = 166;
    R(ox - 6, oy - 6, ow + 12, oh + 6, mezcla(st.marco, '#000', 0.15));
    R(ox, oy, ow, 88, '#2a1d17', '#e8e8e8'); // interior iluminado
    for (let s = 0; s < 2; s++) {
      R(ox + 4, oy + 28 + s * 30, ow - 8, 3, '#6b4a30');
      for (let x = ox + 6; x < ox + ow - 14; x += 9 + ((rnd() * 8) | 0)) {
        const w = 6 + rnd() * 8, h = 9 + rnd() * 14;
        g.fillStyle = ['#e63a46', '#f2c230', '#2aa7d6', '#6cc24a', '#ff8c3a', '#f4f1e8', '#8e4ec2'][(rnd() * 7) | 0];
        g.fillRect(x, oy + 28 + s * 30 - h, w, h);
      }
    }
    R(ox, oy + 88, ow, oh - 88, '#9aa0a6'); // cortina cerrada
    for (let x = ox; x < ox + ow; x += 6) R(x, oy + 88, 3, oh - 88, 'rgba(0,0,0,.14)');
    R(ox, oy + 88, ow, 4, '#5e646a');
    R(ox, oy + 84, ow, 6, 'rgba(0,0,0,.35)'); // rollo
    R(ox + ow / 2 - 14, oy + oh - 18, 28, 5, '#454a50');
    velo(ox, oy + 90, ow, oh - 90, 0, 0.28);
    // letrero pintado y toldo
    const sx = 12, sw = 232, sy = 12, sh = 52;
    R(sx - 2, sy - 2, sw + 4, sh + 4, n.borde);
    R(sx, sy, sw, sh, n.fondo);
    let s = Math.min(sh / 2 * 0.8, 38);
    const lin = n.t.split('\n');
    const fnt = (px) => `italic 900 ${px}px "Arial Black", Impact, ${FUENTE}`;
    g.font = fnt(s);
    const mw = Math.max(...lin.map((l) => g.measureText(l).width));
    if (mw > sw - 18) s = Math.floor((s * (sw - 18)) / mw);
    for (const ctx of [g, k]) { ctx.font = fnt(s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; }
    lin.forEach((l, i) => {
      const yy = sy + sh / 2 + (i - (lin.length - 1) / 2) * s * 0.98 + 1;
      g.lineWidth = Math.max(2, s * 0.14); g.strokeStyle = n.borde; g.strokeText(l, 128, yy);
      g.fillStyle = n.tinta; g.fillText(l, 128, yy);
      k.fillStyle = '#9a9a9a'; k.fillText(l, 128, yy);
    });
    if (col % 2 === 1) { // toldo rayado
      for (let i = 0; i < 12; i++) {
        P((c) => { c.moveTo(ox - 4 + i * 20, 62); c.lineTo(ox + 16 + i * 20, 62); c.lineTo(ox + 18 + i * 20, 84); c.lineTo(ox - 6 + i * 20, 84); }, n.toldo[i % 2]);
        P((c) => c.arc(ox + 6 + i * 20 + 0, 84, 10, 0, Math.PI), n.toldo[i % 2]);
      }
      R(ox - 6, 60, ow + 12, 4, 'rgba(0,0,0,.28)');
      R(ox - 6, 96, ow + 12, 8, 'rgba(0,0,0,.2)');
    } else {
      // cinta de precios/pegatina y tubo de neón apagado
      R(ox + 6, oy + 100, 40, 26, '#f6e16a'); R(ox + 10, oy + 108, 32, 3, '#a88a10'); R(ox + 10, oy + 116, 24, 3, '#a88a10');
    }
  } else {
    // planta baja habitacional
    const zag = col % 2 === 0;
    if (st.colonial) {
      R(46, 8, 164, 232, st.marco);
      P((c) => { c.moveTo(56, 80); c.arc(128, 80, 72, Math.PI, 0); c.lineTo(200, 238); c.lineTo(56, 238); }, '#5a3a22');
      for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) { P((c) => c.arc(70 + i * 32, 100 + j * 20, 2.4, 0, 7), '#a98a5a'); }
      T((c) => { c.moveTo(128, 8); c.lineTo(128, 238); }, '#2e1c10', 4);
      R(58, 120, 140, 4, '#2e1c10');
      R(116, 30, 24, 10, '#d9b26a'); // clave de cantera
    } else if (zag) {
      const gc = ['#2f6f4f', '#7a2e2a', '#24242a', '#4b5258'][(col / 2) | 0];
      R(26, 44, 204, 196, st.marco);
      R(34, 52, 188, 188, gc);
      for (const x0 of [40, 130]) {
        R(x0, 60, 82, 172, mezcla(gc, '#fff', 0.1));
        R(x0 + 8, 70, 66, 62, mezcla(gc, '#000', 0.28));
        R(x0 + 8, 144, 66, 78, mezcla(gc, '#000', 0.28));
        R(x0 + 8, 70, 66, 3, mezcla(gc, '#fff', 0.2));
      }
      T((c) => { c.moveTo(128, 52); c.lineTo(128, 240); }, '#111', 3);
      R(116, 140, 8, 14, '#d9c98a'); R(132, 140, 8, 14, '#d9c98a');
      R(34, 216, 188, 24, 'rgba(0,0,0,.18)');
      // numerito y foco
      R(196, 20, 26, 16, '#fff'); R(198, 22, 22, 12, '#1d3f8f');
      R(196, 20, 26, 16, '#fff', '#000'); R(199, 23, 20, 10, '#1d3f8f');
      P((c) => c.arc(24, 30, 6, 0, 7), '#ffe9a0', '#ffffff');
    } else {
      // puerta (izq.) + ventana con reja (der.)
      R(18, 52, 90, 188, st.marco);
      R(26, 60, 74, 180, ['#6a4128', '#2f4f6a', '#7a2e2a', '#35553a'][(col / 2) | 0]);
      R(34, 70, 58, 62, 'rgba(0,0,0,.25)'); R(34, 146, 58, 82, 'rgba(0,0,0,.18)');
      R(84, 148, 8, 12, '#d9c98a');
      R(14, 234, 98, 6, st.losa);
      vent(132, 92, 100, 96, { herr: col === 3 ? 'orn' : 'rej', cortina: ['#fff0c8', '#e7d2f2', '#f3d9d0', '#d9ecd9'][(col / 2) | 0] });
    }
    // grafiti discreto
    if (col === 1 || col === 5 || col === 6) {
      for (const ctx of [g]) {
        ctx.save();
        ctx.translate(col === 5 ? 126 : 22, col === 5 ? 232 : 206); ctx.rotate(-0.1);
        ctx.font = `italic 900 26px ${FUENTE}`; ctx.lineWidth = 5; ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(20,20,30,.85)'; ctx.strokeText(['', 'KRO', '', '', '', 'ZEK', 'LUNA'][col], 0, 0);
        ctx.fillStyle = ['', '#ffe14a', '', '', '', '#5fe0ff', '#ff6fa8'][col]; ctx.fillText(['', 'KRO', '', '', '', 'ZEK', 'LUNA'][col], 0, 0);
        ctx.restore();
      }
    }
  }

  /* ---- suciedad, losa inferior y sombra superior ---- */
  for (let i = 0; i < 9; i++) { // manchas de humedad
    const x = 10 + rnd() * 220, w = 8 + rnd() * 22;
    velo(x, 0, w, 40 + rnd() * 140, 0, 0.05 + rnd() * 0.07);
  }
  velo(0, 150, 256, 90, 0, fila >= 2 ? 0.2 : 0.1);
  R(0, 242, 256, 14, st.losa);
  R(0, 242, 256, 3, mezcla(st.losa, '#ffffff', 0.55));
  R(0, 253, 256, 3, mezcla(st.losa, '#000000', 0.5));
  const gt = g.createLinearGradient(0, 0, 0, 16);
  gt.addColorStop(0, 'rgba(10,5,0,.32)'); gt.addColorStop(1, 'rgba(10,5,0,0)');
  g.fillStyle = gt; g.fillRect(0, 0, 256, 16);
  // borde lateral liso (empalme)
  for (const x of [0, 250]) { g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(x, 0, 6, 0); }
}

export function crearAtlasFachadas() {
  const W = 2048, H = 1024, T = 256;
  const color = lienzo(W, H), ventanas = lienzo(W, H);
  const g = color.getContext('2d'), k = ventanas.getContext('2d');
  k.fillStyle = '#000'; k.fillRect(0, 0, W, H);
  for (let f = 0; f < 4; f++) {
    for (let c = 0; c < 8; c++) {
      for (const x of [g, k]) { x.save(); x.translate(c * T, f * T); x.beginPath(); x.rect(0, 0, T, T); x.clip(); }
      moduloFachada(g, k, c, f);
      for (const x of [g, k]) x.restore();
    }
  }
  // grano fino de pintura/concreto
  const im = g.getImageData(0, 0, W, H), d = im.data;
  const r = rng(77);
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 16;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(im, 0, 0);
  return { color, ventanas, cols: 8, filas: 4, tile: 256 };
}

/* ------------------------------------------------------------------ */
/* V2.2 Texturas de suelo (512x512, tileables)                         */
/*   asfalto = 8x8 m, banqueta = 4x4 m, cebra = franjas paralelas a Y  */
/* ------------------------------------------------------------------ */
function granoCanvas(c, amp, brillos = 0) {
  const g = c.getContext('2d');
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  const r = rng(5150);
  for (let i = 0; i < d.length; i += 4) {
    let n = (r() - 0.5) * amp;
    if (brillos && r() < brillos) n += 22 + r() * 26; // granitos de grava
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(im, 0, 0);
}

export function crearTexturasSuelo() {
  const S = 512;
  // dibuja fn(dx, dy) en las 9 posiciones para que lo que sale por un borde entre por el opuesto
  const envolver = (fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };

  /* ---- asfalto ---- */
  const asfalto = lienzo(S, S);
  {
    const g = asfalto.getContext('2d'), r = rng(31);
    g.fillStyle = '#4a4d52'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 150; i++) { // manchones de tono
      const x = r() * S, y = r() * S, rad = 20 + r() * 60, osc = r() < 0.5;
      envolver((dx, dy) => {
        const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
        gr.addColorStop(0, osc ? 'rgba(20,22,26,.10)' : 'rgba(150,152,158,.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
      });
    }
    for (let i = 0; i < 3; i++) { // parches de bacheo
      const x = r() * S, y = r() * S, w = 50 + r() * 90, h = 30 + r() * 70, c = r() < 0.6 ? '#45484d' : '#505358';
      envolver((dx, dy) => {
        g.fillStyle = c; g.fillRect(x + dx, y + dy, w, h);
        g.strokeStyle = 'rgba(15,16,20,.32)'; g.lineWidth = 2; g.strokeRect(x + dx, y + dy, w, h);
        g.strokeStyle = 'rgba(15,16,20,.14)'; g.lineWidth = 6; g.strokeRect(x + dx - 3, y + dy - 3, w + 6, h + 6);
      });
    }
    for (let i = 0; i < 6; i++) { // manchas de aceite
      const x = r() * S, y = r() * S, rx = 14 + r() * 26, ry = 8 + r() * 14, a = r() * 3;
      envolver((dx, dy) => {
        g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.scale(1, ry / rx);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        gr.addColorStop(0, 'rgba(12,10,14,.55)'); gr.addColorStop(0.7, 'rgba(18,16,22,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
      });
    }
    for (let i = 0; i < 9; i++) { // grietas
      let x = r() * S, y = r() * S, a = r() * 6.28;
      const pts = [[x, y]];
      for (let j = 0; j < 14; j++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * (8 + r() * 14); y += Math.sin(a) * (8 + r() * 14); pts.push([x, y]); }
      envolver((dx, dy) => {
        g.strokeStyle = 'rgba(18,19,22,.75)'; g.lineWidth = 1.7; g.lineJoin = 'round';
        g.beginPath(); pts.forEach(([px, py], j) => (j ? g.lineTo(px + dx, py + dy) : g.moveTo(px + dx, py + dy))); g.stroke();
        g.strokeStyle = 'rgba(160,162,168,.18)'; g.lineWidth = 1;
        g.beginPath(); pts.forEach(([px, py], j) => (j ? g.lineTo(px + dx + 1.5, py + dy + 1.5) : g.moveTo(px + dx + 1.5, py + dy + 1.5))); g.stroke();
      });
    }
    granoCanvas(asfalto, 22, 0.018);
  }

  /* ---- banqueta ---- */
  const banqueta = lienzo(S, S);
  {
    const g = banqueta.getContext('2d'), r = rng(88), L = 128;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const v = 190 + ((r() - 0.5) * 26) | 0;
      g.fillStyle = `rgb(${v},${v - 3},${v - 10})`; g.fillRect(i * L, j * L, L, L);
      const gr = g.createLinearGradient(i * L, j * L, i * L + L, j * L + L);
      gr.addColorStop(0, 'rgba(255,255,255,.10)'); gr.addColorStop(1, 'rgba(0,0,0,.07)');
      g.fillStyle = gr; g.fillRect(i * L, j * L, L, L);
    }
    for (let i = 0; i < 90; i++) { // desgaste y manchas
      const x = r() * S, y = r() * S, rad = 12 + r() * 40, osc = r() < 0.6;
      envolver((dx, dy) => {
        const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
        gr.addColorStop(0, osc ? 'rgba(70,62,50,.10)' : 'rgba(255,255,255,.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
      });
    }
    for (let n = 0; n <= 4; n++) { // juntas (con borde claro) cada 1 m
      g.fillStyle = 'rgba(70,66,58,.85)'; g.fillRect(n * L - 2.5, 0, 5, S); g.fillRect(0, n * L - 2.5, S, 5);
      g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(n * L + 2.5, 0, 1.5, S); g.fillRect(0, n * L + 2.5, S, 1.5);
    }
    for (let i = 0; i < 4; i++) { // grietas en algunas losas
      let x = (r() * 4 | 0) * L + 20 + r() * 80, y = (r() * 4 | 0) * L + 20 + r() * 80, a = r() * 6.28;
      g.strokeStyle = 'rgba(50,46,40,.6)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 7; j++) { a += (r() - 0.5) * 1.2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 26; i++) { // chicles y manchitas
      const x = 6 + r() * (S - 12), y = 6 + r() * (S - 12), rad = 2 + r() * 3.2, c = r() < 0.5 ? 'rgba(120,112,108,.85)' : r() < 0.5 ? 'rgba(206,150,160,.8)' : 'rgba(60,54,48,.55)';
      g.fillStyle = 'rgba(40,36,30,.25)'; g.beginPath(); g.arc(x + 1, y + 1, rad + 1, 0, 7); g.fill();
      g.fillStyle = c; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
    granoCanvas(banqueta, 18, 0.02);
  }

  /* ---- cebra (transparente) ---- */
  const cebra = lienzo(S, S);
  {
    const g = cebra.getContext('2d'), r = rng(404);
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(240,238,228,.96)'; g.fillRect(i * 64 + 10, 0, 44, S); }
    g.globalCompositeOperation = 'source-atop';
    for (const y0 of [90, 330]) for (let i = 0; i < 8; i++) { // huella de llantas
      const gr = g.createLinearGradient(0, y0, 0, y0 + 90);
      gr.addColorStop(0, 'rgba(70,64,56,0)'); gr.addColorStop(0.5, 'rgba(70,64,56,.32)'); gr.addColorStop(1, 'rgba(70,64,56,0)');
      g.fillStyle = gr; g.fillRect(i * 64 + 6, y0, 52, 90);
    }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,110,95,.18)'; g.fillRect(r() * S, r() * S, 4 + r() * 20, 3 + r() * 24); }
    g.globalCompositeOperation = 'destination-out'; // pintura gastada
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.6})`; g.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(0,0,0,${0.25 + r() * 0.35})`; g.fillRect(r() * S, r() * S, 3 + r() * 14, 2 + r() * 8); }
    g.globalCompositeOperation = 'source-over';
  }
  return { asfalto, banqueta, cebra };
}

/* ------------------------------------------------------------------ */
/* V2.3 Textura de charco de luz (para AdditiveBlending de noche)      */
/* ------------------------------------------------------------------ */
export function crearTexturaCharco() {
  const c = lienzo(128, 128), g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgb(255,226,160)');
  gr.addColorStop(0.18, 'rgb(255,206,128)');
  gr.addColorStop(0.45, 'rgb(190,124,60)');
  gr.addColorStop(0.75, 'rgb(70,38,16)');
  gr.addColorStop(1, 'rgb(0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return c;
}

/* ------------------------------------------------------------------ */
/* V2.4 Props de calle (una BufferGeometry c/u, color por vértice)     */
/*   Origen en el suelo (y=0), centrado, frente hacia +Z, 1 u = 1 m.   */
/*   Partes a teñir por instancia van en BLANCO (1,1,1).               */
/*   Material sugerido: MeshLambertMaterial({ vertexColors: true }).   */
/* ------------------------------------------------------------------ */
// Caja centrada en (x,y,z) (no apoyada) con rotaciones opcionales.
function Bc(c, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  return pintar(g.translate(x, y, z), c);
}
// Cilindro horizontal (eje X) centrado en (x,y,z).
function CyX(c, r, len, seg, x, y, z) {
  return pintar(new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2).translate(x, y, z), c);
}
const BLANCO = 0xffffff;

function propPuesto() {
  const L = [];
  for (const [x, z, h] of [[-0.95, -0.7, 2.3], [0.95, -0.7, 2.3], [-0.95, 0.75, 2.0], [0.95, 0.75, 2.0]]) L.push(Bx(0x6b6f76, 0.07, h, 0.07, x, 0, z));
  L.push(Bc(BLANCO, 2.3, 0.05, 1.9, 0, 2.16, 0.02, 0.17));        // lona (única pieza teñible)
  L.push(Bc(BLANCO, 2.3, 0.24, 0.04, 0, 1.93, 0.93, 0.17));       // faldón
  L.push(Bx(0xd0d0d0, 1.8, 0.9, 0.8, 0, 0, 0.35));                // mesa gris claro
  L.push(Bx(0xe8a030, 1.5, 0.2, 0.5, 0, 0.9, 0.38));              // mercancía
  return unir(L);
}

function propAuto() {
  const L = [];
  L.push(Bx(BLANCO, 1.8, 0.55, 4.0, 0, 0.3, 0));                   // carrocería
  L.push(Bx(A_VIDRIO, 1.62, 0.45, 1.9, 0, 0.85, -0.2));            // cabina (vidrios)
  L.push(Bx(BLANCO, 1.56, 0.07, 1.5, 0, 1.3, -0.2));               // techo
  for (const sx of [-1, 1]) for (const z of [-1.3, 1.3]) L.push(Bx(A_NEG, 0.24, 0.64, 0.64, sx * 0.85, 0, z)); // llantas
  L.push(Bx(A_FARO, 1.5, 0.12, 0.06, 0, 0.55, 2.0));               // faros
  L.push(Bx(A_STOP, 1.5, 0.12, 0.06, 0, 0.55, -2.0));              // calaveras
  return unir(L);
}

function propTinaco() {
  // prisma octogonal ligeramente cónico (cuerpo + tapa en una sola pieza)
  return unir([Cy(0x1d2025, 0.46, 0.56, 1.3, 8, 0, 0, 0)]);
}

function propAntena() {
  return unir([
    Cy(0x9aa0a8, 0.03, 0.03, 2.6, 3, 0, 0, 0),                      // mástil
    Bx(0xc9ced4, 0.04, 0.04, 1.2, 0, 2.3, 0),                       // brazo
    Bx(0xc9ced4, 1.0, 0.03, 0.04, 0, 2.4, 0.3),                     // elemento
  ]);
}

function propBote() { return unir([Cy(0x3b8f5c, 0.3, 0.24, 0.9, 8, 0, 0, 0)]); }

function propBanca() {
  return unir([
    Bx(0xb5763c, 1.6, 0.06, 0.45, 0, 0.44, 0.05),                   // asiento
    Bc(0xa06a34, 1.6, 0.35, 0.05, 0, 0.8, -0.15, -0.15),            // respaldo
    Bx(0x2d3036, 0.06, 0.45, 0.45, -0.72, 0, 0.05),                 // patas
    Bx(0x2d3036, 0.06, 0.45, 0.45, 0.72, 0, 0.05),
  ]);
}

// Poste de concreto ~8 m. Punto de amarre principal (0, 8.25, 0) = punta del poste.
// Laterales en la cruceta (±0.7, 7.65, 0). Luminaria hacia +X.
export const POSTE_CABLE_Y = 8.25;
export const POSTE_CABLE_PUNTOS = [[0, 8.25, 0], [-0.7, 7.65, 0], [0.7, 7.65, 0]];
function propPoste() {
  return unir([
    Cy(0xa9a59c, 0.1, 0.17, 8.25, 5, 0, 0, 0),                      // fuste
    Bx(0x5a4a38, 1.6, 0.1, 0.1, 0, 7.55, 0),                        // cruceta
    Bx(0x6f767e, 0.4, 0.45, 0.4, -0.3, 6.0, 0),                     // transformador
    Bx(0x3a3f47, 1.3, 0.07, 0.07, 0.65, 7.0, 0),                    // brazo
    Bx(0xfff0b8, 0.6, 0.12, 0.3, 1.3, 6.9, 0),                      // luminaria
  ]);
}

function propArbusto() {
  return unir([
    Bx(0xb3ada0, 1.0, 0.38, 0.5, 0, 0, 0),
    Sp(0x3f8f45, 0.38, 0.34, 0.3, -0.2, 0.62, 0, 6, 3),
    Sp(0x2f7a3a, 0.42, 0.4, 0.32, 0.22, 0.68, 0, 6, 3),
  ]);
}

function propCono() {
  return unir([Bx(0x2b2b30, 0.4, 0.05, 0.4, 0, 0, 0), Cn(0xff6a1a, 0.17, 0.62, 6, 0, 0.05, 0)]);
}

let _props = null;
export function crearProps() {
  if (!_props) {
    _props = {
      puesto: propPuesto(), auto: propAuto(), tinaco: propTinaco(), antena: propAntena(), bote: propBote(),
      banca: propBanca(), poste: propPoste(), arbusto: propArbusto(), cono: propCono(),
    };
    for (const g of Object.values(_props)) g.deleteAttribute('uv'); // solo position, normal, color
  }
  return _props;
}

/* ------------------------------------------------------------------ */
/* V2.5 Cielo: domo con gradiente, estrellas, montañas, nubes, astros  */
/*   +X = este, +Z = sur. Popocatépetl e Iztaccíhuatl al sureste,      */
/*   Ajusco al suroeste. Todo fog:false, depthWrite:false, al fondo.   */
/*   Requiere camera.far >= 900 (domo de radio 700).                   */
/* ------------------------------------------------------------------ */
const R_DOMO = 700, R_MONT = 600, R_ASTRO = 650;

// Franja de montaña alrededor de un azimut. perfil: [[u(-1..1), altura 0..1], ...]
// azimut en radianes (0 = este, PI/2 = sur); ancho = semiancho angular.
function crearMontana(az, semiAncho, alto, perfil, nieve, ruido) {
  const N = 28;
  const pos = [], idx = [], info = []; // info: [fila]
  const filas = nieve ? 4 : 3;
  const alt = (u) => {
    for (let i = 0; i < perfil.length - 1; i++) {
      const [u0, h0] = perfil[i], [u1, h1] = perfil[i + 1];
      if (u >= u0 && u <= u1) return h0 + ((h1 - h0) * (u - u0)) / (u1 - u0 || 1);
    }
    return 0;
  };
  const r = rng(az * 1000 | 0);
  for (let i = 0; i <= N; i++) {
    const u = -1 + (2 * i) / N;
    const a = az + u * semiAncho;
    const h = alt(u) * alto * (1 + (r() - 0.5) * ruido);
    const x = Math.cos(a) * R_MONT, z = Math.sin(a) * R_MONT;
    const ys = nieve ? [-60, h * 0.45, h * 0.62 + (r() - 0.5) * h * 0.08, h] : [-60, h * 0.55, h];
    for (const y of ys) pos.push(x, y, z);
  }
  for (let i = 0; i < N; i++) {
    for (let f = 0; f < filas - 1; f++) {
      const a = i * filas + f, b = (i + 1) * filas + f;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  g.setIndex(idx);
  g.userData.filas = filas;
  g.userData.nieve = !!nieve;
  return g;
}

export function crearCielo() {
  const grupo = new THREE.Group();
  grupo.name = 'CieloCDMX';
  const basico = (extra = {}) => new THREE.MeshBasicMaterial({ fog: false, depthWrite: false, ...extra });

  // --- domo con gradiente por vértice
  const domoGeo2 = new THREE.SphereGeometry(R_DOMO, 24, 18);
  domoGeo2.setAttribute('color', new THREE.BufferAttribute(new Float32Array(domoGeo2.attributes.position.count * 3), 3));
  const domo = new THREE.Mesh(domoGeo2, basico({ vertexColors: true, side: THREE.BackSide }));
  domo.renderOrder = -100; domo.frustumCulled = false;
  grupo.add(domo);
  const dp = domoGeo2.attributes.position;
  const dirV = Array.from({ length: dp.count }, (_, i) => new THREE.Vector3(dp.getX(i), dp.getY(i), dp.getZ(i)).normalize());

  // --- estrellas
  const nEst = 260, ep = new Float32Array(nEst * 3), er = rng(2024);
  for (let i = 0; i < nEst; i++) {
    const az = er() * Math.PI * 2, el = (0.1 + er() * 0.9) * (Math.PI / 2 - 0.12);
    ep[i * 3] = Math.cos(az) * Math.cos(el) * 690; ep[i * 3 + 1] = Math.sin(el) * 690; ep[i * 3 + 2] = Math.sin(az) * Math.cos(el) * 690;
  }
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  const estMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const estrellas = new THREE.Points(eg, estMat);
  estrellas.renderOrder = -99; estrellas.frustumCulled = false;
  grupo.add(estrellas);

  // --- montañas (azimut: 0 = este, PI/2 = sur)
  const D = Math.PI / 180;
  const popo = crearMontana(50 * D, 9 * D, 92, [[-1, 0], [-0.75, 0.22], [-0.45, 0.62], [-0.15, 0.93], [-0.06, 1], [0.06, 1], [0.15, 0.93], [0.45, 0.62], [0.75, 0.22], [1, 0]], true, 0.04);
  const izta = crearMontana(28 * D, 15 * D, 74, [[-1, 0], [-0.8, 0.22], [-0.62, 0.55], [-0.5, 0.5], [-0.32, 0.8], [-0.2, 0.7], [-0.02, 0.62], [0.12, 0.92], [0.3, 0.78], [0.45, 0.55], [0.7, 0.3], [1, 0]], true, 0.06);
  const ajus = crearMontana(138 * D, 26 * D, 46, [[-1, 0], [-0.7, 0.25], [-0.4, 0.55], [-0.12, 0.92], [0.1, 1], [0.3, 0.8], [0.6, 0.45], [1, 0]], false, 0.1);
  const loma = crearMontana(95 * D, 40 * D, 24, [[-1, 0], [-0.6, 0.5], [-0.2, 0.9], [0.3, 0.6], [0.7, 0.85], [1, 0]], false, 0.25);
  const lomaO = crearMontana(-100 * D, 60 * D, 22, [[-1, 0], [-0.5, 0.6], [0, 0.9], [0.5, 0.5], [1, 0]], false, 0.3);
  const montes = [popo, izta, ajus, loma, lomaO];
  const montMat = basico({ vertexColors: true, side: THREE.DoubleSide });
  montes.forEach((g, i) => { const m = new THREE.Mesh(g, montMat); m.renderOrder = -98 + i * 0.01; m.frustumCulled = false; grupo.add(m); });

  // --- nubes
  const nubesG = new THREE.Group();
  const nubeMat = basico({ vertexColors: true, transparent: true, opacity: 0.94 });
  const ico = new THREE.IcosahedronGeometry(1, 0);
  {
    const cp = ico.attributes.position, cc = new Float32Array(cp.count * 3);
    for (let i = 0; i < cp.count; i++) { const t = 0.62 + 0.38 * Math.min(1, Math.max(0, (cp.getY(i) + 1) / 2)); cc[i * 3] = cc[i * 3 + 1] = t; cc[i * 3 + 2] = Math.min(1, t * 1.04); }
    ico.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  }
  const nr = rng(9);
  for (let i = 0; i < 11; i++) {
    const az = nr() * Math.PI * 2, el = (7 + nr() * 22) * D, dist = 520;
    const nube = new THREE.Group();
    const n = 3 + ((nr() * 3) | 0);
    for (let j = 0; j < n; j++) {
      const m = new THREE.Mesh(ico, nubeMat);
      m.scale.set(26 + nr() * 22, 8 + nr() * 7, 14 + nr() * 10);
      m.position.set((j - n / 2) * 30 + nr() * 10, nr() * 6, nr() * 12);
      m.renderOrder = -97; m.frustumCulled = false;
      nube.add(m);
    }
    nube.position.set(Math.cos(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.sin(az) * Math.cos(el) * dist);
    nube.lookAt(0, nube.position.y, 0);
    nubesG.add(nube);
  }
  grupo.add(nubesG);

  // --- sol y luna
  const disco = (r, seg, extra) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, seg), basico({ transparent: true, ...extra }));
    m.renderOrder = -96; m.frustumCulled = false; return m;
  };
  const hc = lienzo(64, 64), hg2 = hc.getContext('2d');
  const hgr = hg2.createRadialGradient(32, 32, 0, 32, 32, 32);
  hgr.addColorStop(0, 'rgba(255,255,255,1)'); hgr.addColorStop(0.25, 'rgba(255,255,255,.45)'); hgr.addColorStop(0.6, 'rgba(255,255,255,.12)'); hgr.addColorStop(1, 'rgba(255,255,255,0)');
  hg2.fillStyle = hgr; hg2.fillRect(0, 0, 64, 64);
  const haloTex = new THREE.CanvasTexture(hc);
  const halo = (r, op) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), basico({ transparent: true, map: haloTex, opacity: op, blending: THREE.AdditiveBlending }));
    m.renderOrder = -96; m.frustumCulled = false; return m;
  };
  const sol = disco(26, 20, {}), solHalo = halo(150, 0.55);
  const luna = disco(17, 20, {}), lunaHalo = halo(80, 0.4);
  grupo.add(solHalo, sol, lunaHalo, luna);

  // --- actualización
  const dirAstro = new THREE.Vector3(), tmpC = new THREE.Color(), cMont = new THREE.Color(), cNieve = new THREE.Color();
  const cHor = new THREE.Color(), cCen = new THREE.Color(), cGlow = new THREE.Color(), cBase = new THREE.Color();
  let horaPrev = -99;
  const ptsHoriz = 0.06;

  function pintarDomo(hora) {
    const m = muestraClave(hora);
    cHor.copy(m.hor); cCen.copy(m.cen);
    const dia = hora >= 6 && hora <= 18;
    astroDir(hora, dirAstro);
    const nocheF = factorNoche(hora);
    // brillo cálido alrededor del sol (más fuerte en amanecer/atardecer)
    const crepusc = 1 - Math.abs(nocheF - 0.5) * 2;
    cGlow.copy(m.sc).lerp(cHor, 0.2);
    const glowF = dia ? 0.35 + crepusc * 0.5 : 0.04;
    const col = domoGeo2.attributes.color;
    for (let i = 0; i < dirV.length; i++) {
      const v = dirV[i];
      const e = Math.max(0, v.y);
      const t = Math.pow(Math.min(1, e / 0.85), 0.62);
      tmpC.copy(cHor).lerp(cCen, t);
      const c = Math.max(0, v.dot(dirAstro));
      const gl = Math.pow(c, 7) * glowF * (1 - t * 0.5);
      tmpC.lerp(cGlow, Math.min(1, gl));
      col.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
    }
    col.needsUpdate = true;
    // montañas: cuerpo azulado/lila de lejos, base fundida con la bruma del horizonte
    cMont.copy(m.mon).lerp(cHor, 0.28); cNieve.copy(m.nie);
    for (const g of montes) {
      const c = g.attributes.color, f = g.userData.filas, n = c.count / f;
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < f; k++) {
          if (k === 0) tmpC.copy(cHor).lerp(cMont, 0.15);
          else if (g.userData.nieve && k >= 2) tmpC.copy(cMont).lerp(cNieve, k === 2 ? 0.75 : 1).lerp(cHor, 0.12);
          else tmpC.copy(cMont).lerp(cHor, k === f - 1 ? 0.18 : 0.04);
          c.setXYZ(i * f + k, tmpC.r, tmpC.g, tmpC.b);
        }
      }
      c.needsUpdate = true;
    }
    // nubes: blancas de día, rosadas al atardecer, azul oscuro de noche
    nubeMat.color.copy(m.hor).lerp(new THREE.Color(0xffffff), 0.55 * (1 - nocheF)).lerp(m.cen, 0.15);
    nubeMat.color.lerp(new THREE.Color(0x40508a), nocheF * 0.7).multiplyScalar(0.75 + 0.3 * (1 - nocheF));
    // astros
    const pos = (obj, dist, visible) => {
      obj.position.copy(dirAstro).multiplyScalar(dist); obj.lookAt(0, 0, 0); obj.visible = visible;
    };
    const enCielo = dirAstro.y > -0.05;
    pos(sol, R_ASTRO, dia && enCielo); pos(solHalo, R_ASTRO - 2, dia && enCielo);
    pos(luna, R_ASTRO, !dia && enCielo); pos(lunaHalo, R_ASTRO - 2, !dia && enCielo);
    const bajo = 1 - Math.min(1, Math.max(0, dirAstro.y / 0.45)); // 1 pegado al horizonte
    sol.material.color.set(0xfff4c8).lerp(tmpC.set(0xff7a38), bajo);
    solHalo.material.color.set(0xffc060).lerp(tmpC.set(0xff6a30), bajo);
    luna.material.color.set(0xe8eeff); lunaHalo.material.color.set(0x7f9bff);
    estMat.opacity = Math.pow(nocheF, 2.2);
    estrellas.visible = nocheF > 0.05;
  }

  function actualizar(hora, x = 0, z = 0) {
    grupo.position.set(x, 0, z);
    if (Math.abs(hora - horaPrev) > 0.008) { horaPrev = hora; pintarDomo(((hora % 24) + 24) % 24); }
    nubesG.rotation.y = hora * 0.0045; // deriva lenta
  }
  actualizar(12, 0, 0);
  return { grupo, actualizar };
}

/* ================================================================== */
/* V4. PROTAGONISTA (solo el jugador): esqueleto articulado, 10 mallas */
/*   Frente = -Z (igual que crearPersonaje). Origen en los pies, ~1.8 m.*/
/*   Sombreado suave; hook de noche compartido (setNochePersonajes).   */
/* ================================================================== */
const MAT_PROT = new THREE.MeshLambertMaterial({ vertexColors: true });
MAT_PROT.onBeforeCompile = (sh) => {
  sh.uniforms.uNochePers = _uNochePers;
  sh.fragmentShader = sh.fragmentShader
    .replace('void main() {', 'uniform float uNochePers;\nvoid main() {')
    .replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive + vColor.rgb * (0.45 * uNochePers);');
};

// Transforma una geometría (escala -> rotación -> traslación) y la pinta.
function Zg(geo, c, o = {}) {
  if (o.sx !== undefined || o.sy !== undefined || o.sz !== undefined) geo.scale(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  if (o.rz) geo.rotateZ(o.rz);
  if (o.rx) geo.rotateX(o.rx);
  if (o.ry) geo.rotateY(o.ry);
  return pintar(geo.translate(o.x ?? 0, o.y ?? 0, o.z ?? 0), c);
}
const ELIPSE = (r, w, h, c, sx, sy, sz, x, y, z, rot = {}) => Zg(new THREE.SphereGeometry(r, w, h), c, { sx, sy, sz, x, y, z, ...rot });

let _geoProt = null;
function geosProtagonista() {
  if (_geoProt) return _geoProt;
  const PIEL = 0xa86f48, PIEL_OSC = 0x8f5c3a, SUD = 0x34343a, SUD_OSC = 0x232327, CAP = 0xf04e23, PELO = 0x1a1410;
  const JEAN = 0x5b7fa8, JEAN_CLARO = 0x93b4d6, BLANCO_T = 0xf3f0e8, SUELA = 0xd6d1c3, TINTA = 0xd0b886;

  /* ---------- torso (origen en la cadera) ---------- */
  const radioY = (y) => 0.175 + 0.025 * Math.min(1, Math.max(0, (y + 0.01) / 0.52));
  const surf = (x, y) => { const r = radioY(y); return 0.68 * r * Math.sqrt(Math.max(0, 1 - (x / (1.12 * r)) ** 2)); };
  const T = [];
  T.push(Zg(new THREE.CylinderGeometry(0.2, 0.175, 0.52, 12), SUD, { sx: 1.12, sz: 0.68, y: 0.25 }));       // cuerpo de la sudadera
  T.push(ELIPSE(0.2, 12, 4, SUD, 1.12, 0.3, 0.68, 0, 0.5, 0));                                              // hombros redondeados
  T.push(Zg(new THREE.CylinderGeometry(0.18, 0.186, 0.07, 12), SUD_OSC, { sx: 1.12, sz: 0.69, y: 0.03 })); // resorte del dobladillo
  T.push(Zg(new THREE.CylinderGeometry(0.165, 0.178, 0.17, 12), JEAN, { sx: 1.1, sz: 0.7, y: -0.1 }));     // pelvis (jeans)
  // capucha caída en la espalda
  T.push(Zg(new THREE.TorusGeometry(0.115, 0.045, 5, 10, Math.PI * 1.3).rotateZ(-0.15 * Math.PI).rotateX(Math.PI / 2), SUD_OSC, { sz: 0.9, y: 0.49, z: 0.02 }));
  T.push(ELIPSE(0.1, 8, 5, 0x2c2c31, 1.35, 0.85, 0.7, 0, 0.455, 0.125));
  // cordones y puntas
  for (const sx of [-1, 1]) {
    T.push(Zg(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4), CAP, { x: sx * 0.05, y: 0.39, z: -0.132, rz: -sx * 0.05 }));
  }
  // bolsillo canguro
  T.push(Zg(new THREE.BoxGeometry(0.23, 0.12, 0.04), 0x2c2c31, { y: 0.14, z: -0.117 }));
  T.push(Zg(new THREE.BoxGeometry(0.235, 0.012, 0.045), CAP, { y: 0.2, z: -0.117 }));
  for (const sx of [-1, 1]) T.push(Zg(new THREE.BoxGeometry(0.075, 0.016, 0.02), SUD_OSC, { x: sx * 0.095, y: 0.172, z: -0.136, rz: -sx * 0.5 }));
  // cangurera cruzada: correa (espalda y frente) y bolsa en la espalda
  const correa = (lado) => {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, x = 0.13 - 0.3 * t, y = 0.47 - 0.42 * t; pts.push(new THREE.Vector3(x, y, lado * (surf(x, y) + 0.012))); }
    return Zg(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.017, 3, false), TINTA, {});
  };
  T.push(correa(1), correa(-1));
  T.push(ELIPSE(0.11, 8, 5, 0x9c7d4a, 1, 0.62, 0.42, -0.12, 0.1, 0.128));
  T.push(Zg(new THREE.BoxGeometry(0.15, 0.012, 0.012), 0x2a2a2e, { x: -0.12, y: 0.128, z: 0.168, rz: 0.03 }));
  T.push(Zg(new THREE.BoxGeometry(0.045, 0.02, 0.012), 0x2d2e36, { x: 0.12, y: 0.3, z: surf(0.12, 0.3) + 0.016 })); // hebilla
  // (la hebilla va al frente, sobre la correa)
  T[T.length - 1] = Zg(new THREE.BoxGeometry(0.045, 0.02, 0.012), 0xf04e23, { x: 0.02, y: 0.255, z: -(surf(0.02, 0.255) + 0.02), rz: -0.62 });

  /* ---------- cabeza (origen en la base del cuello) ---------- */
  const H = [];
  const cy = 0.21;
  H.push(Zg(new THREE.CylinderGeometry(0.052, 0.058, 0.1, 6), PIEL, { y: 0.03 }));                           // cuello
  H.push(ELIPSE(0.15, 12, 9, PIEL, 1, 1.1, 1, 0, cy, 0));                                                    // cráneo / cara
  H.push(ELIPSE(0.058, 6, 4, PIEL, 1.15, 0.7, 0.85, 0, cy - 0.095, -0.075));                                  // mentón
  for (const sx of [-1, 1]) {
    H.push(ELIPSE(0.03, 5, 4, PIEL, 0.5, 1, 0.8, sx * 0.15, cy - 0.01, 0.012));                               // orejas
    H.push(ELIPSE(0.028, 5, 4, 0xf2efe8, 1, 0.95, 0.45, sx * 0.058, cy + 0.015, -0.137));                     // ojo blanco
    H.push(ELIPSE(0.016, 4, 3, 0x1a1210, 1, 1.15, 0.45, sx * 0.058, cy + 0.012, -0.145));                     // pupila
    H.push(Zg(new THREE.BoxGeometry(0.056, 0.014, 0.012), PELO, { x: sx * 0.058, y: cy + 0.055, z: -0.134, rz: -sx * 0.14 })); // ceja
    H.push(Zg(new THREE.BoxGeometry(0.04, 0.07, 0.03), PELO, { x: sx * 0.138, y: cy + 0.01, z: -0.045 }));    // patilla
    H.push(Zg(new THREE.BoxGeometry(0.02, 0.01, 0.01), 0x6b2c22, { x: sx * 0.028, y: cy - 0.067, z: -0.134, rz: sx * 0.3 })); // comisura
  }
  H.push(ELIPSE(0.026, 5, 4, PIEL_OSC, 0.95, 1.1, 1.1, 0, cy - 0.024, -0.15));                                // nariz
  H.push(Zg(new THREE.BoxGeometry(0.05, 0.009, 0.01), 0x6b2c22, { y: cy - 0.074, z: -0.133 }));              // boca
  // cabello asomando por los lados y la nuca
  H.push(Zg(new THREE.SphereGeometry(0.158, 10, 4, -0.3, Math.PI + 0.6, Math.PI * 0.34, Math.PI * 0.34), PELO, { sy: 1.1, y: cy }));
  // gorra naranja ERA
  const domo = new THREE.SphereGeometry(0.172, 12, 4, 0, Math.PI * 2, 0, Math.PI * 0.43).scale(1, 1.08, 1.05).rotateX(0.2);
  H.push(pintar(domo.translate(0, cy + 0.005, 0.004), CAP));
  H.push(Zg(new THREE.CylinderGeometry(0.173, 0.175, 0.03, 12, 1, true), 0xd9440f, { sz: 1.05, y: cy + 0.04, z: 0.01, rx: 0.2 })); // banda
  H.push(ELIPSE(0.014, 4, 3, 0xd9440f, 1, 0.8, 1, 0, cy + 0.19, 0.03));                                       // botón
  const vis = new THREE.Shape();
  vis.moveTo(-0.115, 0); vis.lineTo(0.115, 0); vis.lineTo(0.118, -0.1); vis.lineTo(0.07, -0.165); vis.lineTo(0, -0.18); vis.lineTo(-0.07, -0.165); vis.lineTo(-0.118, -0.1);
  H.push(Zg(new THREE.ExtrudeGeometry(vis, { depth: 0.014, bevelEnabled: false }).rotateX(Math.PI / 2).rotateX(-0.1), 0xe0480f, { y: cy + 0.062, z: -0.1 }));
  H.push(Zg(new THREE.BoxGeometry(0.08, 0.052, 0.012), 0xf4e8c8, { y: cy + 0.152, z: -0.128, rx: 0.62 }));     // parche
  H.push(Zg(new THREE.BoxGeometry(0.034, 0.022, 0.006), SUD, { y: cy + 0.155, z: -0.135, rx: 0.62 }));        // logo del parche

  /* ---------- brazos (origen en hombro / codo) ---------- */
  const brazoSup = [Zg(new THREE.SphereGeometry(0.066, 8, 5), SUD, {}),
    Zg(new THREE.CylinderGeometry(0.06, 0.052, 0.27, 8), SUD, { y: -0.135 })];
  const brazoInf = (lado) => {
    const L = [ELIPSE(0.052, 6, 4, SUD, 1, 1, 1, 0, 0, 0),
      Zg(new THREE.CylinderGeometry(0.052, 0.049, 0.16, 8), SUD, { y: -0.08 }),
      Zg(new THREE.CylinderGeometry(0.054, 0.054, 0.05, 8), SUD_OSC, { y: -0.185 }),
      Zg(new THREE.CylinderGeometry(0.056, 0.056, 0.012, 8), CAP, { y: -0.17 }),                          // puño
      Zg(new THREE.CylinderGeometry(0.034, 0.034, 0.03, 6), PIEL, { y: -0.225 }),                              // muñeca
      ELIPSE(0.04, 6, 5, PIEL, 1.05, 1.25, 0.65, 0, -0.275, 0),                                               // palma
      ELIPSE(0.038, 6, 4, PIEL, 1, 1.1, 0.6, 0, -0.318, -0.01, { rx: -0.25 }),                                // dedos
      Zg(new THREE.CylinderGeometry(0.012, 0.015, 0.05, 5), PIEL, { x: -lado * 0.036, y: -0.26, z: -0.022, rz: -lado * 0.35, rx: -0.5 }), // pulgar
      ELIPSE(0.014, 4, 3, PIEL, 1, 1, 1, -lado * 0.047, -0.282, -0.043)];
    return L;
  };
  /* ---------- piernas (origen en cadera / rodilla) ---------- */
  const muslo = [ELIPSE(0.09, 8, 5, JEAN, 1, 1, 1, 0, 0, 0),
    Zg(new THREE.CylinderGeometry(0.09, 0.07, 0.45, 8), JEAN, { y: -0.225 }),
    ELIPSE(0.07, 6, 4, JEAN, 1, 1, 1, 0, -0.45, 0)];
  const espinilla = (lado) => [
    Zg(new THREE.CylinderGeometry(0.068, 0.054, 0.37, 8), JEAN, { y: -0.185 }),
    Zg(new THREE.CylinderGeometry(0.061, 0.061, 0.045, 8), JEAN_CLARO, { y: -0.375 }),                        // dobladillo
    ELIPSE(0.06, 8, 5, BLANCO_T, 1, 0.8, 2.0, 0, -0.43, -0.045),                                              // tenis
    ELIPSE(0.05, 6, 4, BLANCO_T, 1, 0.9, 1.0, 0, -0.415, 0.04),                                                // talón
    ELIPSE(0.062, 8, 4, SUELA, 1, 0.38, 2.35, 0, -0.455, -0.04),                                              // suela
    Zg(new THREE.BoxGeometry(0.05, 0.012, 0.075), 0xd0ccc2, { y: -0.395, z: -0.07, rx: 0.45 }),               // lengüeta
    Zg(new THREE.BoxGeometry(0.01, 0.035, 0.09), CAP, { x: lado * 0.058, y: -0.43, z: -0.03 }),               // acento ERA
    Zg(new THREE.BoxGeometry(0.01, 0.035, 0.09), CAP, { x: -lado * 0.058, y: -0.43, z: -0.03 }),
  ];
  _geoProt = {
    torso: unir(T), cabeza: unir(H), brazoSup: unir(brazoSup),
    brazoInfL: unir(brazoInf(-1)), brazoInfR: unir(brazoInf(1)),
    muslo: unir(muslo), espinillaL: unir(espinilla(-1)), espinillaR: unir(espinilla(1)),
  };
  return _geoProt;
}

export function crearProtagonista() {
  const G = geosProtagonista();
  const M = (g) => { const m = new THREE.Mesh(g, MAT_PROT); return m; };
  const grupo = new THREE.Group();
  grupo.name = 'Protagonista';
  const caderas = new THREE.Group(); caderas.position.y = 0.92; grupo.add(caderas);
  const torsoG = new THREE.Group(); caderas.add(torsoG);
  torsoG.add(M(G.torso));
  const cabezaG = new THREE.Group(); cabezaG.position.set(0, 0.5, 0); cabezaG.scale.setScalar(1.08); torsoG.add(cabezaG); cabezaG.add(M(G.cabeza));
  const brazo = (lado) => {
    const hombro = new THREE.Group(); hombro.position.set(lado * 0.235, 0.455, 0); torsoG.add(hombro);
    hombro.add(M(G.brazoSup));
    const codo = new THREE.Group(); codo.position.y = -0.27; hombro.add(codo);
    codo.add(M(lado < 0 ? G.brazoInfL : G.brazoInfR));
    return { hombro, codo };
  };
  const pierna = (lado) => {
    const cadera = new THREE.Group(); cadera.position.set(lado * 0.095, 0, 0); caderas.add(cadera);
    cadera.add(M(G.muslo));
    const rodilla = new THREE.Group(); rodilla.position.y = -0.45; cadera.add(rodilla);
    rodilla.add(M(lado < 0 ? G.espinillaL : G.espinillaR));
    return { cadera, rodilla };
  };
  const bI = brazo(-1), bD = brazo(1), pI = pierna(-1), pD = pierna(1);

  let fase = 0, t = Math.random() * 10, m = 0, r = 0;
  const ss = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const flexion = (f, kmax) => 0.1 + kmax * Math.pow(Math.max(0, Math.cos(f + 0.3)), 1.4);

  // velocidad: 0 parado, ~4.2 caminando, ~7 corriendo. La fase avanza con la distancia recorrida.
  function animar(dt, velocidad = 0) {
    const v = Math.max(0, velocidad);
    m += (Math.min(1, v / 1.2) - m) * Math.min(1, dt * 7);
    r += (ss((v - 4.8) / 1.8) - r) * Math.min(1, dt * 5);
    const paso = 1.8 + 0.65 * r;                   // longitud de zancada (2 pasos), m
    fase += dt * v * Math.PI * 2 / paso;
    t += dt;
    const sL = Math.sin(fase), sR = -sL;
    const A = (0.5 + 0.22 * r) * m;               // amplitud del muslo
    const kmax = 0.9 + 0.9 * r;
    const thL = A * sL, thR = A * sR;
    const fL = flexion(fase, kmax) * m, fR = flexion(fase + Math.PI, kmax) * m;
    pI.cadera.rotation.x = thL; pI.rodilla.rotation.x = -fL;
    pD.cadera.rotation.x = thR; pD.rodilla.rotation.x = -fR;
    // altura de la cadera: sigue a la pierna de apoyo (mezclado) + rebote al correr
    const alto = (th, f) => 0.45 * Math.cos(th) + 0.4 * Math.cos(th - f);
    const objetivo = Math.max(alto(thL, fL), alto(thR, fR)) + 0.07;
    const respira = Math.sin(t * 1.8) * (1 - m);
    caderas.position.y = 0.92 - 0.6 * (0.92 - objetivo) + r * m * 0.035 * Math.abs(Math.sin(fase)) + respira * 0.004;
    caderas.position.x = Math.sin(t * 0.7) * 0.008 * (1 - m);
    // brazos contra las piernas, codos doblados (a ~90 grados al correr)
    const Aa = (0.45 + 0.45 * r) * m;
    const aL = -Aa * sL, aR = -Aa * sR;
    const base = (0.12 + 1.43 * r) * m + 0.1 * (1 - m);
    bI.hombro.rotation.x = aL; bD.hombro.rotation.x = aR;
    bI.codo.rotation.x = base + 0.35 * m * Math.max(0, aL / (Aa || 1));
    bD.codo.rotation.x = base + 0.35 * m * Math.max(0, aR / (Aa || 1));
    const abre = 0.07 * (1 - r * m) + respira * 0.012;
    bI.hombro.rotation.z = -abre; bD.hombro.rotation.z = abre;
    // torso: inclinación al frente (-Z), contragiro de hombros y cabeza estable
    const lean = 0.04 * m + 0.17 * r * m;
    torsoG.rotation.x = -lean + respira * 0.006;
    const giro = 0.14 * m * sL * (0.6 + 0.4 * r);
    caderas.rotation.y = -giro * 0.33;
    torsoG.rotation.y = giro * 0.66 + Math.sin(t * 0.7) * 0.02 * (1 - m);
    torsoG.rotation.z = Math.sin(t * 0.7) * 0.015 * (1 - m) + Math.sin(fase) * 0.025 * m;
    torsoG.scale.y = 1 + respira * 0.012;
    cabezaG.rotation.x = lean * 0.85 - respira * 0.01;
    cabezaG.rotation.y = -(torsoG.rotation.y + caderas.rotation.y) * 0.85 + Math.sin(t * 0.5) * 0.05 * (1 - m);
    cabezaG.rotation.z = -torsoG.rotation.z * 0.8;
  }
  animar(0, 0);
  return { grupo, animar };
}
