// Construye la Coapa del juego a partir de src/mapa-coapa.json (datos de OSM).
// Devuelve: colisiones (rejilla), grafo peatonal, buscador de zona y minimapa base.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as V from './visual.js';

const VIA_RAPIDA = 1;     // códigos 0 y 1: Periférico y vías de acceso controlado
const PEATONAL_MIN = 2;   // los peatones caminan por primarias en adelante (no por vías rápidas ni enlaces)
const ES_ENLACE = 5;

// ---------- utilidades geométricas ----------
function puntosTramo(mapa, t) {
  const [a, b, , , , p] = t, N = mapa.nodos;
  const P = [[N[a * 2], N[a * 2 + 1]]];
  for (let i = 0; i < p.length; i += 2) P.push([p[i], p[i + 1]]);
  P.push([N[b * 2], N[b * 2 + 1]]);
  return P;
}

// Cinta (calle) de ancho fijo sobre una polilínea; esquinas con inglete limitado.
function cinta(P, mitad, y, pos, idx) {
  const base = pos.length / 3;
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    let nx = -dz, nz = dx, k = 1;
    if (i > 0 && i < P.length - 1) {
      // inglete: escala para mantener el ancho en la curva
      const ax = P[i][0] - P[i - 1][0], az = P[i][1] - P[i - 1][1], La = Math.hypot(ax, az) || 1;
      const c = (-az / La) * nx + (ax / La) * nz;
      k = Math.min(2, 1 / Math.max(0.5, c));
    }
    pos.push(P[i][0] + nx * mitad * k, y, P[i][1] + nz * mitad * k, P[i][0] - nx * mitad * k, y, P[i][1] - nz * mitad * k);
  }
  for (let i = 0; i < P.length - 1; i++) {
    const v = base + i * 2;
    idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3);
  }
}

function disco(x, z, r, y, pos, idx, lados = 10) {
  const c = pos.length / 3;
  pos.push(x, y, z);
  for (let i = 0; i < lados; i++) {
    const a = (i / lados) * Math.PI * 2;
    pos.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
  }
  for (let i = 0; i < lados; i++) idx.push(c, c + 1 + ((i + 1) % lados), c + 1 + i);
}

function geometria(pos, idx) {
  const g = new THREE.BufferGeometry();
  geometria.creadas && geometria.creadas.push(g);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // las cintas pueden salir con normales invertidas según el sentido; forzar hacia arriba
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

// Convierte un Group (farol, etc.) en InstancedMesh por cada malla: 1 draw call por pieza.
function instanciarGrupo(grupo, matrices, escena) {
  grupo.updateMatrixWorld(true);
  const m = new THREE.Matrix4();
  grupo.traverse((o) => {
    if (!o.isMesh) return;
    const im = new THREE.InstancedMesh(o.geometry, o.material, matrices.length);
    matrices.forEach((M, i) => im.setMatrixAt(i, m.multiplyMatrices(M, o.matrixWorld)));
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    escena.add(im);
  });
}

// ---------- rejilla de colisión (1 celda = 1 m) ----------
class Rejilla {
  constructor([x0, x1, z0, z1]) {
    this.x0 = x0; this.z0 = z0;
    this.w = Math.ceil(x1 - x0); this.h = Math.ceil(z1 - z0);
    this.c = new Uint8Array(this.w * this.h);
  }
  i(x, z) {
    const cx = Math.floor(x - this.x0), cz = Math.floor(z - this.z0);
    if (cx < 0 || cz < 0 || cx >= this.w || cz >= this.h) return -1;
    return cz * this.w + cx;
  }
  bloqueado(x, z) { const i = this.i(x, z); return i < 0 || this.c[i] === 1; }
  // ¿un círculo de radio r cabe en (x,z)?
  libre(x, z, r) {
    return !this.bloqueado(x + r, z) && !this.bloqueado(x - r, z) && !this.bloqueado(x, z + r) && !this.bloqueado(x, z - r);
  }
  rect(cx, cz, sx, sz, ang) {
    const c = Math.cos(ang), s = Math.sin(ang), R = Math.hypot(sx, sz) / 2;
    for (let z = Math.floor(cz - R); z <= cz + R; z++) {
      for (let x = Math.floor(cx - R); x <= cx + R; x++) {
        const dx = x + 0.5 - cx, dz = z + 0.5 - cz;
        // al marco local del rectángulo (rotación alrededor de Y)
        const lx = dx * c - dz * s, lz = dx * s + dz * c;
        if (Math.abs(lx) <= sx / 2 && Math.abs(lz) <= sz / 2) {
          const i = this.i(x + 0.5, z + 0.5); if (i >= 0) this.c[i] = 1;
        }
      }
    }
  }
  elipse(cx, cz, rx, rz) {
    for (let z = Math.floor(cz - rz); z <= cz + rz; z++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x + 0.5 - cx) / rx, dz = (z + 0.5 - cz) / rz;
        if (dx * dx + dz * dz <= 1) { const i = this.i(x + 0.5, z + 0.5); if (i >= 0) this.c[i] = 1; }
      }
  }
}

// ---------- índice de segmentos para "¿en qué calle estoy?" ----------
class IndiceCalles {
  constructor() { this.celdas = new Map(); this.segs = []; }
  clave(cx, cz) { return cx * 100000 + cz; }
  agregar(a, b, hw, nombre, tipo) {
    const s = this.segs.length; this.segs.push({ a, b, hw, nombre, tipo });
    const C = 40;
    for (let cx = Math.floor(Math.min(a[0], b[0]) / C); cx <= Math.floor(Math.max(a[0], b[0]) / C); cx++)
      for (let cz = Math.floor(Math.min(a[1], b[1]) / C); cz <= Math.floor(Math.max(a[1], b[1]) / C); cz++) {
        const k = this.clave(cx, cz);
        if (!this.celdas.has(k)) this.celdas.set(k, []);
        this.celdas.get(k).push(s);
      }
  }
  cercana(x, z) {
    const C = 40, lista = this.celdas.get(this.clave(Math.floor(x / C), Math.floor(z / C))) || [];
    let mejor = null, dm = 1e9;
    for (const s of lista) {
      const { a, b, hw, nombre } = this.segs[s];
      if (!nombre) continue;
      const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
      const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
      const d = Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz) - hw;
      if (d < dm) { dm = d; mejor = this.segs[s]; }
    }
    return dm < 14 ? mejor : null;
  }
}

// Qué modelo de visual.js corresponde a cada tipo de lugar del mapa.
const CONSTRUCTORES = {
  estadio: () => V.crearEstadio(),
  plaza: (l) => V.crearPlazaComercial({ ancho: l.sx, fondo: l.sz, nombre: l.nombre }),
  zocalo: () => V.crearZocalo(), catedral: () => V.crearCatedral(), palacio: () => V.crearPalacioNacional(),
  torreLatino: () => V.crearTorreLatino(), bellasArtes: () => V.crearBellasArtes(), angel: () => V.crearAngel(),
  castillo: () => V.crearCastillo(), piramide: () => V.crearPiramide(), rectoria: () => V.crearRectoria(),
  biblioteca: () => V.crearBibliotecaCentral(), olimpico: () => V.crearEstadioOlimpico(), parroquia: () => V.crearParroquia(),
};

export function construirMundo(escenaPadre, mapa) {
  const M = V.crearMateriales();
  // todo lo de la zona cuelga de esta raíz para poder descargarla al viajar
  const escena = new THREE.Group();
  escenaPadre.add(escena);
  const propias = []; // geometrías creadas aquí (las de visual.js son compartidas y no se liberan)
  geometria.creadas = propias;
  const [x0, x1, z0, z1] = mapa.limites;
  const ancho = x1 - x0, fondo = z1 - z0;

  // suelo de la ciudad (banqueta/concreto) y un borde de tierra alrededor
  const gSuelo = new THREE.PlaneGeometry(ancho + 400, fondo + 400), gCiudad = new THREE.PlaneGeometry(ancho, fondo);
  propias.push(gSuelo, gCiudad);
  const suelo = new THREE.Mesh(gSuelo, M.tierra);
  suelo.rotation.x = -Math.PI / 2; suelo.position.y = -0.05;
  escena.add(suelo);
  const ciudad = new THREE.Mesh(gCiudad, M.banqueta);
  ciudad.rotation.x = -Math.PI / 2; ciudad.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  escena.add(ciudad);

  // parques (polígonos reales de OSM)
  const geosParque = [];
  for (const pq of mapa.parques) {
    const s = new THREE.Shape();
    for (let i = 0; i < pq.p.length; i += 2) (i ? s.lineTo : s.moveTo).call(s, pq.p[i], -pq.p[i + 1]);
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2); g.translate(0, 0.02, 0);
    geosParque.push(g);
  }
  if (geosParque.length) {
    const g = mergeGeometries(geosParque); propias.push(g); geosParque.forEach((x) => x.dispose());
    escena.add(new THREE.Mesh(g, M.parque));
  }

  // calles: dos mallas (vías rápidas y normales) + líneas centrales
  const rap = { pos: [], idx: [] }, nor = { pos: [], idx: [] }, lin = { pos: [], idx: [] };
  const radioNodo = new Float32Array(mapa.nodos.length / 2);
  const indice = new IndiceCalles();
  const adyacencia = Array.from({ length: mapa.nodos.length / 2 }, () => []);
  const adyVehicular = Array.from({ length: mapa.nodos.length / 2 }, () => []);
  for (const t of mapa.tramos) {
    const [a, b, tipo, w, n] = t;
    const P = puntosTramo(mapa, t);
    const dst = tipo <= VIA_RAPIDA ? rap : nor;
    cinta(P, w / 2, tipo <= VIA_RAPIDA ? 0.06 : 0.05, dst.pos, dst.idx);
    if (tipo >= 2 && tipo <= 4) cinta(P, 0.15, 0.07, lin.pos, lin.idx);
    radioNodo[a] = Math.max(radioNodo[a], w / 2); radioNodo[b] = Math.max(radioNodo[b], w / 2);
    for (let i = 0; i < P.length - 1; i++) indice.agregar(P[i], P[i + 1], w / 2, n >= 0 ? mapa.nombres[n] : null, tipo);
    if (tipo !== 7) {
      adyVehicular[a].push({ tramo: t, hacia: b, P });
      adyVehicular[b].push({ tramo: t, hacia: a, P: P.slice().reverse() });
    }
    if (tipo >= PEATONAL_MIN && tipo !== ES_ENLACE) {
      adyacencia[a].push({ tramo: t, hacia: b, P });
      adyacencia[b].push({ tramo: t, hacia: a, P: P.slice().reverse() });
    }
  }
  for (let i = 0; i < radioNodo.length; i++)
    if (radioNodo[i] > 0) disco(mapa.nodos[i * 2], mapa.nodos[i * 2 + 1], radioNodo[i], 0.05, nor.pos, nor.idx);
  escena.add(new THREE.Mesh(geometria(nor.pos, nor.idx), M.asfalto));
  escena.add(new THREE.Mesh(geometria(rap.pos, rap.idx), M.asfaltoVia));
  escena.add(new THREE.Mesh(geometria(lin.pos, lin.idx), M.linea));

  // Tren Ligero: balasto + dos rieles
  const bal = { pos: [], idx: [] }, rie = { pos: [], idx: [] };
  for (const L of mapa.tren) {
    const P = []; for (let i = 0; i < L.length; i += 2) P.push([L[i], L[i + 1]]);
    cinta(P, 2.6, 0.08, bal.pos, bal.idx);
    for (const off of [-0.75, 0.75]) {
      const Q = P.map((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
        return [p[0] - (dz / l) * off, p[1] + (dx / l) * off];
      });
      cinta(Q, 0.1, 0.16, rie.pos, rie.idx);
    }
  }
  escena.add(new THREE.Mesh(geometria(bal.pos, bal.idx), M.tierra));
  escena.add(new THREE.Mesh(geometria(rie.pos, rie.idx), M.riel));

  // edificios: una sola InstancedMesh
  const col = new Rejilla(mapa.limites);
  const E = mapa.edificios, nE = E.length / 7;
  const caja = new THREE.BoxGeometry(1, 1, 1); caja.translate(0, 0.5, 0); propias.push(caja);
  const edif = new THREE.InstancedMesh(caja, M.edificio, nE);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eje = new THREE.Vector3(0, 1, 0), color = new THREE.Color();
  for (let i = 0; i < nE; i++) {
    const [x, z, sx, sz, h, ang, c] = E.slice(i * 7, i * 7 + 7);
    q.setFromAxisAngle(eje, ang);
    m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(sx, h, sz));
    edif.setMatrixAt(i, m4);
    edif.setColorAt(i, color.setHex(V.PALETA.edificios[c % V.PALETA.edificios.length]));
    col.rect(x, z, sx + 0.6, sz + 0.6, ang);
  }
  edif.instanceMatrix.needsUpdate = true; if (edif.instanceColor) edif.instanceColor.needsUpdate = true;
  edif.computeBoundingSphere();
  escena.add(edif);

  // árboles
  const A = mapa.arboles, nA = A.length / 2;
  if (nA) {
    const ga = V.geometriasArbol();
    const tronco = new THREE.InstancedMesh(ga.tronco, ga.materialTronco, nA);
    const copa = new THREE.InstancedMesh(ga.copa, ga.materialCopa, nA);
    const verdes = [0x5d8a3a, 0x6f9a44, 0x4f7d35, 0x8a6bbf]; // el último: jacaranda
    for (let i = 0; i < nA; i++) {
      const s = 0.8 + ((i * 37) % 10) / 20;
      q.setFromAxisAngle(eje, i * 1.7);
      m4.compose(new THREE.Vector3(A[i * 2], 0, A[i * 2 + 1]), q, new THREE.Vector3(s, s, s));
      tronco.setMatrixAt(i, m4); copa.setMatrixAt(i, m4);
      copa.setColorAt(i, color.setHex(verdes[i % 7 === 0 ? 3 : i % 3]));
    }
    for (const im of [tronco, copa]) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); escena.add(im); }
    if (copa.instanceColor) copa.instanceColor.needsUpdate = true;
  }

  // faroles en avenidas (instanciados)
  const mats = [];
  for (const t of mapa.tramos) {
    if (t[2] < 2 || t[2] > 4) continue;
    const P = puntosTramo(mapa, t);
    for (let i = 0; i < P.length - 1; i++) {
      const [a, b] = [P[i], P[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let d = 15; d < L; d += 45) {
        const u = d / L, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
        const x = a[0] + dx * d + -dz * (t[3] / 2 + 0.8), z = a[1] + dz * d + dx * (t[3] / 2 + 0.8);
        if (col.bloqueado(x, z) || u > 1) continue;
        q.setFromAxisAngle(eje, Math.atan2(dx, dz) + Math.PI / 2);
        mats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, 1, 1)));
      }
    }
  }
  if (mats.length) instanciarGrupo(V.crearFarol(), mats.slice(0, 600), escena);

  // lugares reconocibles
  const zonasLugar = [];
  for (const l of mapa.lugares) {
    let g = null, radio = 0;
    if (l.tipo === 'estacion') {
      g = V.crearEstacionTren(l.nombre.replace(/^(Tren Ligero|Estación) /, ''));
      g.rotation.y = l.r; radio = 30;
    } else if (l.tipo === 'letrero') {
      g = V.crearLetreroVia(l.nombre);
      g.rotation.y = l.r;
      const off = l.sx / 2 + 2.5; // a un costado de la vía para no estorbar
      g.position.set(Math.cos(l.r) * off, 0, -Math.sin(l.r) * off);
    } else if (l.tipo === 'parque') {
      radio = Math.max(l.sx, l.sz) / 2;
    } else if (CONSTRUCTORES[l.tipo]) {
      g = CONSTRUCTORES[l.tipo](l);
      g.rotation.y = l.r || 0;
      radio = Math.max(l.sx, l.sz) / 2 + 25;
    }
    if (l.col === 'rect') col.rect(l.x, l.z, l.sx, l.sz, 0);
    else if (l.col === 'elipse') col.elipse(l.x, l.z, l.sx / 2, l.sz / 2);
    if (l.tipo === 'zocalo') col.rect(l.x, l.z, 2, 2, 0); // asta bandera
    if (g) { g.position.x += l.x; g.position.z += l.z; escena.add(g); }
    if (radio) zonasLugar.push({ id: l.id, nombre: l.nombre, x: l.x, z: l.z, r: radio });
  }

  // bordes del mapa
  const B = col;
  for (let x = 0; x < B.w; x++) { B.c[x] = 1; B.c[(B.h - 1) * B.w + x] = 1; }
  for (let z = 0; z < B.h; z++) { B.c[z * B.w] = 1; B.c[z * B.w + B.w - 1] = 1; }

  // grafo peatonal: nodo más cercano (búsqueda lineal acotada por rejilla gruesa)
  const nodosPorCelda = new Map();
  for (let i = 0; i < adyacencia.length; i++) {
    if (!adyacencia[i].length) continue;
    const k = Math.floor(mapa.nodos[i * 2] / 50) * 100000 + Math.floor(mapa.nodos[i * 2 + 1] / 50);
    if (!nodosPorCelda.has(k)) nodosPorCelda.set(k, []);
    nodosPorCelda.get(k).push(i);
  }
  function nodoCercano(x, z, rmin = 0, rmax = 1e9) {
    let mejor = -1, dm = 1e18;
    const cx = Math.floor(x / 50), cz = Math.floor(z / 50), R = Math.min(6, Math.ceil(rmax / 50) + 1);
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      for (const n of nodosPorCelda.get((cx + i) * 100000 + cz + j) || []) {
        const d = Math.hypot(mapa.nodos[n * 2] - x, mapa.nodos[n * 2 + 1] - z);
        if (d >= rmin && d <= rmax && d < dm) { dm = d; mejor = n; }
      }
    }
    return mejor;
  }
  function nodosEnAnillo(x, z, rmin, rmax) {
    const res = [], cx = Math.floor(x / 50), cz = Math.floor(z / 50), R = Math.ceil(rmax / 50) + 1;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++)
      for (const n of nodosPorCelda.get((cx + i) * 100000 + cz + j) || []) {
        const d = Math.hypot(mapa.nodos[n * 2] - x, mapa.nodos[n * 2 + 1] - z);
        if (d >= rmin && d <= rmax) res.push(n);
      }
    return res;
  }

  // ---------- minimapa base (pre-dibujado una sola vez) ----------
  const ESC_MINI = 0.5; // px por metro
  const mini = document.createElement('canvas');
  mini.width = Math.ceil(ancho * ESC_MINI); mini.height = Math.ceil(fondo * ESC_MINI);
  const cx2 = mini.getContext('2d');
  cx2.fillStyle = '#1c2230'; cx2.fillRect(0, 0, mini.width, mini.height);
  const aMini = (x, z) => [(x - x0) * ESC_MINI, (z - z0) * ESC_MINI];
  cx2.fillStyle = '#2f5a3a';
  for (const pq of mapa.parques) {
    cx2.beginPath();
    for (let i = 0; i < pq.p.length; i += 2) cx2.lineTo(...aMini(pq.p[i], pq.p[i + 1]));
    cx2.fill();
  }
  cx2.lineCap = 'round'; cx2.lineJoin = 'round';
  const capas = [[6, '#59606e', 3], [5, '#8a8f99', 5], [2, '#c9b48a', 7], [0, '#f0a04b', 10]];
  for (const [tmin, colr, ancho2] of capas) {
    cx2.strokeStyle = colr; cx2.lineWidth = ancho2 * ESC_MINI * 1.6;
    cx2.beginPath();
    for (const t of mapa.tramos) {
      const tipo = t[2];
      const enCapa = tmin === 6 ? tipo >= 6 : tmin === 5 ? (tipo === 5 || tipo === 4) : tmin === 2 ? (tipo === 2 || tipo === 3) : tipo <= 1;
      if (!enCapa) continue;
      puntosTramo(mapa, t).forEach((p, i) => (i ? cx2.lineTo : cx2.moveTo).call(cx2, ...aMini(p[0], p[1])));
    }
    cx2.stroke();
  }
  cx2.strokeStyle = '#d65a9a'; cx2.lineWidth = 2.5; cx2.setLineDash([4, 3]);
  for (const L of mapa.tren) { cx2.beginPath(); for (let i = 0; i < L.length; i += 2) cx2.lineTo(...aMini(L[i], L[i + 1])); cx2.stroke(); }
  cx2.setLineDash([]);
  cx2.fillStyle = '#e8e2d0';
  for (const l of mapa.lugares) if (l.tipo === 'estadio' || l.tipo === 'plaza') {
    const [a, b] = aMini(l.x - l.sx / 2, l.z - l.sz / 2); cx2.fillRect(a, b, l.sx * ESC_MINI, l.sz * ESC_MINI);
  }

  function zonaEn(x, z) {
    for (const l of zonasLugar) if (Math.hypot(l.x - x, l.z - z) < l.r) return { lugar: l.id, nombre: l.nombre };
    const s = indice.cercana(x, z);
    return s ? { lugar: null, nombre: s.nombre, tipo: s.tipo } : { lugar: null, nombre: '' };
  }

  function destruir() {
    escenaPadre.remove(escena);
    for (const g of propias) g.dispose();
    escena.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
  }

  return {
    raiz: escena, destruir, lugares: zonasLugar, adyVehicular,
    materiales: M, colision: col, adyacencia, nodos: mapa.nodos,
    nodoCercano, nodosEnAnillo, zonaEn,
    minimapa: { canvas: mini, escala: ESC_MINI, x0, z0 },
  };
}
