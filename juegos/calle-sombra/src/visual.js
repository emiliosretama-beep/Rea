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
let _matsEst = null;
function materialesEstadio() {
  if (_matsEst) return _matsEst;
  const m = crearMateriales();
  const doble = { side: THREE.DoubleSide };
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
    slots: [
      lambert(0xbdb5a8, doble), // 0 muro exterior
      lambert(0xe8e4dc, doble), // 1 techo
      lambert(PALETA.acento, doble), // 2 visera/borde
      lambert(0x2f58b8, doble), // 3 gradas bajas
      lambert(0xe3b53a, doble), // 4 gradas altas
      lambert(0x23304f, doble), // 5 palcos
      lambert(0x2d6a33, doble), // 6 base del campo
      lambert(0x8d919a, doble), // 7 torres
    ],
    lampara: new THREE.MeshBasicMaterial({ color: 0xfff1c4 }),
    _m: m,
  };
  return _matsEst;
}

export function crearEstadio() {
  const M = materialesEstadio();
  const K = 1.125; // proporción Z/X (90/80)
  const el = (g) => { g.scale(1, 1, K); return g; };
  // Tronco de cono abierto, base en y0, radios en X.
  const anillo = (rBase, rTope, y0, y1) =>
    el(new THREE.CylinderGeometry(rTope, rBase, y1 - y0, 40, 1, true).translate(0, (y0 + y1) / 2, 0));

  const muro = [anillo(38.5, 38.5, 0, 19.2)];
  const techo = [anillo(28, 40, 17.6, 20.2)];
  const visera = [anillo(40, 40, 19.4, 21)];
  const bajas = [anillo(21, 29.5, 0.6, 8)];
  const altas = [anillo(31, 37.5, 10, 18)];
  const palcos = [anillo(30, 30, 8, 10)];
  const base = [el(new THREE.CircleGeometry(21, 40).rotateX(-Math.PI / 2).translate(0, 0.45, 0))];
  // Torres de luz en las esquinas (dentro del bounding 80x90 usando x:±34, z:±40)
  const torres = [];
  const lamparas = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x = sx * 34, z = sz * 40;
      torres.push(cil(0.45, 0.7, 27, 6, x, 13.5, z));
      const ang = Math.atan2(-x, -z);
      lamparas.push(new THREE.BoxGeometry(6, 2.6, 0.5).rotateY(ang).translate(x, 27.6, z));
    }
  }
  const estructura = new THREE.Mesh(
    fusionarSlots([muro, techo, visera, bajas, altas, palcos, base, torres]),
    M.slots,
  );
  const cancha = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 44).rotateX(-Math.PI / 2).translate(0, 0.7, 0),
    M.cancha,
  );
  const luces = new THREE.Mesh(fusionar(lamparas), M.lampara);
  const grupo = new THREE.Group();
  grupo.name = 'EstadioAzteca';
  grupo.add(estructura, cancha, luces);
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
