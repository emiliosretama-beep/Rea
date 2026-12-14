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
// h, cielo, niebla, hemiCielo, hemiSuelo, hemiInt, solColor, solInt, nieblaCerca, nieblaLejos
const K = (h, cielo, niebla, hs, hg, hi, sc, si, nc, nl) => ({
  h, cielo: C(cielo), niebla: C(niebla), hs: C(hs), hg: C(hg), hi, sc: C(sc), si, nc, nl,
});
const CLAVES = [
  K(0, PALETA.cieloNoche, PALETA.nieblaNoche, 0x3a4c92, 0x141a33, 0.62, 0x8aa4ff, 0.28, 30, 210),
  K(5, PALETA.cieloNoche, PALETA.nieblaNoche, 0x3a4c92, 0x141a33, 0.62, 0x8aa4ff, 0.28, 30, 210),
  K(6.2, 0xf0a08a, 0xf2b49c, 0xffc9a8, 0x5b4a62, 0.78, 0xffa070, 0.75, 45, 300),
  K(8, PALETA.cieloDia, PALETA.nieblaDia, 0xbfe3ff, 0x6b7a5a, 0.95, 0xfff0d2, 1.05, 70, 420),
  K(12, PALETA.cieloDia, PALETA.nieblaDia, 0xcfeaff, 0x7a8a62, 1.0, 0xffffff, 1.2, 80, 450),
  K(16.5, 0x86bfe0, 0xcfd9e0, 0xc8e2f5, 0x7a7a60, 0.98, 0xffefcf, 1.1, 70, 420),
  K(18, PALETA.cieloTarde, 0xf7aa7c, 0xffc08a, 0x6e4c58, 0.82, 0xff8a40, 1.0, 55, 340),
  K(19.4, 0x7a3a70, 0x6c3b6e, 0xd08a9a, 0x3a2a48, 0.6, 0xff5a3c, 0.4, 40, 260),
  K(21, PALETA.cieloNoche, PALETA.nieblaNoche, 0x3a4c92, 0x141a33, 0.62, 0x8aa4ff, 0.28, 30, 210),
  K(24, PALETA.cieloNoche, PALETA.nieblaNoche, 0x3a4c92, 0x141a33, 0.62, 0x8aa4ff, 0.28, 30, 210),
];

const suave = (t) => t * t * (3 - 2 * t);

export function factorNoche(hora) {
  const h = ((hora % 24) + 24) % 24;
  if (h <= 5.5) return 1;
  if (h < 7) return 1 - suave((h - 5.5) / 1.5);
  if (h < 18) return 0;
  if (h < 20.5) return suave((h - 18) / 2.5);
  return 1;
}

export function crearLuces(scene) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
  const sol = new THREE.DirectionalLight(0xffffff, 1);
  sol.castShadow = false;
  scene.add(hemi, sol, sol.target);
  const fondo = new THREE.Color(PALETA.cieloDia);
  scene.background = fondo;
  scene.fog = new THREE.Fog(PALETA.nieblaDia, 70, 420);
  const tmp = new THREE.Color();

  function actualizar(hora) {
    const h = ((hora % 24) + 24) % 24;
    let i = 0;
    while (i < CLAVES.length - 2 && h >= CLAVES[i + 1].h) i++;
    const a = CLAVES[i], b = CLAVES[i + 1];
    const t = suave(Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h))));

    fondo.copy(a.cielo).lerp(b.cielo, t);
    scene.background = fondo;
    scene.fog.color.copy(a.niebla).lerp(b.niebla, t);
    scene.fog.near = a.nc + (b.nc - a.nc) * t;
    scene.fog.far = a.nl + (b.nl - a.nl) * t;
    hemi.color.copy(a.hs).lerp(b.hs, t);
    hemi.groundColor.copy(a.hg).lerp(b.hg, t);
    hemi.intensity = (a.hi + (b.hi - a.hi) * t) * 1.45; // director: más luz para pantallas de teléfono
    sol.color.copy(a.sc).lerp(b.sc, t);
    sol.intensity = (a.si + (b.si - a.si) * t) * 1.6;

    // Posición: sol de 6 a 18, luna el resto (misma trayectoria).
    const dia = h >= 6 && h <= 18;
    const fase = dia ? (h - 6) / 12 : ((h >= 18 ? h - 18 : h + 6) / 12);
    const ang = fase * Math.PI;
    const elev = Math.max(Math.sin(ang), 0.18);
    sol.position.set(Math.cos(ang) * 150, elev * 150, 60);

    // Que los edificios enciendan sus ventanas con la noche.
    if (_materiales) _materiales.edificio.userData.setNoche(factorNoche(h) * 1.0);
    return tmp;
  }
  actualizar(12);
  return { actualizar, factorNoche, hemi, sol };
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

function geosPersonaje() {
  if (_geoPers) return _geoPers;
  const multi = (listas) => fusionarSlots(listas);
  // Cabeza (centro en origen): piel(0), pelo/gorra(1), ojos(2)
  const base = caja(0.22, 0.24, 0.22);
  const ojos = [caja(0.04, 0.04, 0.02, -0.055, 0.01, -0.111), caja(0.04, 0.04, 0.02, 0.055, 0.01, -0.111)];
  const cabezaPelo = multi([
    [base],
    [caja(0.245, 0.08, 0.245, 0, 0.1, 0), caja(0.245, 0.17, 0.07, 0, 0.03, 0.09), caja(0.04, 0.09, 0.23, -0.115, 0.03, 0), caja(0.04, 0.09, 0.23, 0.115, 0.03, 0)],
    ojos,
  ]);
  const cabezaGorra = multi([
    [base],
    [caja(0.25, 0.09, 0.25, 0, 0.1, 0), caja(0.25, 0.07, 0.07, 0, 0.065, 0.09), caja(0.2, 0.02, 0.13, 0, 0.065, -0.165)],
    ojos,
  ]);
  // Torso: ropa(0), cinturón/pantalón(1)
  const torso = multi([[caja(0.44, 0.6, 0.24)], [caja(0.45, 0.09, 0.25, 0, -0.255, 0)]]);
  // Brazo con pivote en el hombro: ropa(0), mano piel(1)
  const brazo = multi([[caja(0.11, 0.5, 0.12, 0, -0.25, 0)], [caja(0.1, 0.11, 0.1, 0, -0.555, 0)]]);
  // Pierna con pivote en la cadera: pantalón(0), zapato(1)
  const pierna = multi([[caja(0.18, 0.75, 0.2, 0, -0.375, 0)], [caja(0.2, 0.1, 0.29, 0, -0.79, -0.045)]]);
  _geoPers = { cabezaPelo, cabezaGorra, torso, brazo, pierna };
  return _geoPers;
}

// Optimización (director): cada parte del personaje usa UNA sola malla con colores
// por vértice en vez de un arreglo de materiales -> 6 draw calls por personaje en vez de 13.
const MAT_PERS_VC = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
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
  const G = geosPersonaje();
  const mPiel = matPers(co.piel), mRopa = matPers(co.ropa), mPant = matPers(co.pantalon);
  const tieneGorra = co.gorra !== null && co.gorra !== undefined;
  const mPelo = matPers(tieneGorra ? co.gorra : co.cabello);

  const grupo = new THREE.Group();
  const cuerpo = new THREE.Group(); // torso, cabeza y brazos (para el balanceo)
  grupo.add(cuerpo);

  const cabeza = malla(tieneGorra ? G.cabezaGorra : G.cabezaPelo, [mPiel, mPelo, MAT_OJO]);
  cabeza.position.set(0, 1.58, 0);
  const torso = malla(G.torso, [mRopa, mPant]);
  torso.position.set(0, 1.14, 0);
  const brazoI = malla(G.brazo, [mRopa, mPiel]);
  brazoI.position.set(-0.275, 1.4, 0);
  const brazoD = malla(G.brazo, [mRopa, mPiel]);
  brazoD.position.set(0.275, 1.4, 0);
  cuerpo.add(cabeza, torso, brazoI, brazoD);

  const piernaI = malla(G.pierna, [mPant, MAT_ZAPATO]);
  piernaI.position.set(-0.1, 0.84, 0);
  const piernaD = malla(G.pierna, [mPant, MAT_ZAPATO]);
  piernaD.position.set(0.1, 0.84, 0);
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
export function crearEstadio() {
  const M = materialesEstadio();
  if (!_geoEst) {
    const K = 1.125; // proporción Z/X (90/80)
    const el = (g) => { g.scale(1, 1, K); return g; };
    const anillo = (rBase, rTope, y0, y1, seg = 40) =>
      el(new THREE.CylinderGeometry(rTope, rBase, y1 - y0, seg, 1, true).translate(0, (y0 + y1) / 2, 0));
    const ang = (x, z) => Math.atan2(z / K, x);
    const L = [];
    L.push(pintar(anillo(38.5, 38.5, 1.5, 15.6), 0x7b7e88));                  // muro (sombra entre columnas)
    L.push(pintar(anillo(39.3, 39.3, 0, 1.6), 0xa8a498));                     // zócalo
    L.push(pintar(anillo(39.4, 39.4, 15.5, 15.9), 0xd6d0c2));                 // cornisa
    L.push(pintarCaras(anillo(38.8, 38.8, 15.8, 19.4), (x, y, z) => (Math.floor((ang(x, z) + Math.PI) / (Math.PI / 20)) % 2 ? 0x2f58b8 : 0xeeeadf)));
    L.push(pintar(anillo(28, 40, 17.6, 20.2), 0xefebe0));                     // techo
    L.push(pintar(anillo(40, 40, 19.4, 21), PALETA.acento));                  // visera / borde
    L.push(pintar(anillo(37.5, 40, 16.8, 17.6), 0xcfc9bb));                   // vuelo bajo la marquesina
    L.push(pintarCaras(anillo(21, 29.5, 0.6, 8), (x, y, z) => ((Math.floor((ang(x, z) + Math.PI) / (Math.PI / 12)) % 2) ? 0x2f58b8 : 0x3a6bd0)));
    L.push(pintarCaras(anillo(31, 37.5, 10, 18), (x, y, z) => ((Math.floor((ang(x, z) + Math.PI) / (Math.PI / 12)) % 2) ? 0xe3b53a : 0xf0c850)));
    L.push(pintar(anillo(30, 30, 8, 10), 0x23304f));
    L.push(pintar(el(new THREE.CircleGeometry(21, 40).rotateX(-Math.PI / 2).translate(0, 0.45, 0)), 0x2d6a33));
    // columnas exteriores
    const N = 48;
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2;
      const x = 38.9 * Math.cos(a), z = K * 38.9 * Math.sin(a);
      if (Math.abs(x) < 14.5 && Math.abs(z) > 20) continue; // huecos para los portales
      const th = Math.atan2(Math.cos(a), Math.sin(a) / K);
      L.push(Bx(0xeae4d6, 0.95, 14, 0.8, x, 1.5, z, th));
    }
    // portales con letrero (+Z y -Z)
    for (const s of [-1, 1]) {
      L.push(Bx(0x1b2a5a, 26, 9, 3.6, 0, 10.4, s * 42.2));
      L.push(Bx(0xd6d0c2, 16, 10.4, 2.4, 0, 0, s * 42.3));
      L.push(Bx(0x0b1230, 8, 6.5, 0.2, 0, 0, s * 43.55));
    }
    // rampas laterales (cuñas) en 4 puntos, inclinadas hacia el muro
    const perfil = new THREE.Shape();
    perfil.moveTo(0, 0); perfil.lineTo(8, 0); perfil.lineTo(0, 7.5); perfil.closePath();
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const a = 35 * Math.PI / 180;
      const x = 38.5 * Math.cos(a) * sx, z = K * 38.5 * Math.sin(a) * sz;
      const nx = (x / (38.5 * 38.5)), nz = (z / (43.3 * 43.3));
      const th = Math.atan2(nx, nz);
      // perfil en (z = alejándose del muro, y); extruido 4.4 en X
      const g = new THREE.ExtrudeGeometry(perfil, { depth: 4.4, bevelEnabled: false }).translate(0, 0, -2.2).rotateY(-Math.PI / 2);
      // tras rotateY(-PI/2): x_perfil -> +z local (alejarse del muro), cuña alta junto al origen.
      L.push(pintar(g.rotateY(th).translate(x, 0, z), 0xc9c3b4));
      const g2 = new THREE.BoxGeometry(0.25, 0.7, 8.4).translate(0, 0, 0);
      g2.rotateX(Math.atan2(7.5, 8)).translate(2.1, 4.0, 4.0).rotateY(th).translate(x, 0, z);
      L.push(pintar(g2, 0x8d919a));
    }
    // torres de luz
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.push(Cy(0x8d919a, 0.45, 0.7, 27, 6, sx * 34, 0, sz * 40));
    _geoEst = {
      estructura: unir(L),
      cancha: new THREE.PlaneGeometry(30, 44).rotateX(-Math.PI / 2).translate(0, 0.7, 0),
      luces: (() => {
        const l = [];
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const x = sx * 34, z = sz * 40, an = Math.atan2(-x, -z);
          l.push(new THREE.BoxGeometry(6, 2.6, 0.5).rotateY(an).translate(x, 27.6, z));
        }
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
