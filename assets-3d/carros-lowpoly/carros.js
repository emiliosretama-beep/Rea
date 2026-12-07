// Generador de 3 carros low-poly genéricos para ERAGames (Three.js r160). Versión 2.
// Convención: 1 unidad = 1 metro, Y arriba, frente del carro hacia -Z,
// origen en el suelo, centrado a lo largo y ancho.
// Ruedas: nodos "rueda_DI" (delantera izq.), "rueda_DD", "rueda_TI", "rueda_TD",
// con pivote en el cubo: rotation.x = rodar, rotation.y = girar (delanteras).
//
// Técnica: la carrocería es un "loft": secciones transversales a lo largo del carro
// unidas en una sola malla. Los huecos de las ruedas salen de subir el borde inferior
// cerca de cada eje. La pintura en dos tonos va como color por cara (vertex colors).
import * as THREE from 'three';

// ---------- utilidades ----------
// Interpola una tabla [[s, valor], ...] ordenada por s
function tabla(t, s) {
  if (s <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) {
    if (s <= t[i][0]) {
      const [s0, v0] = t[i - 1], [s1, v1] = t[i];
      return v0 + (v1 - v0) * (s - s0) / (s1 - s0);
    }
  }
  return t[t.length - 1][1];
}
const ordenar = arr => [...new Set(arr.map(v => +v.toFixed(4)))].sort((a, b) => b - a);

const mat = (name, color, extra = {}) =>
  new THREE.MeshStandardMaterial({ name, color, flatShading: true, roughness: 0.6, metalness: 0.05, ...extra });

function materiales() {
  return {
    pintura: new THREE.MeshPhysicalMaterial({ name: 'pintura', color: 0xffffff, vertexColors: true, flatShading: true, roughness: 0.32, metalness: 0.15, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
    vidrio: new THREE.MeshPhysicalMaterial({ name: 'vidrio', color: 0x1c2a3d, flatShading: true, roughness: 0.3, metalness: 0.2, clearcoat: 0.2, envMapIntensity: 0.5 }),
    plastico: mat('plastico_negro', 0x1d1f23, { roughness: 0.75 }),
    llanta: mat('llanta', 0x1f2022, { roughness: 0.95 }),
    metal: mat('metal', 0xa7adb5, { roughness: 0.3, metalness: 0.85 }),
    faro: mat('faro', 0xfff7e0, { emissive: 0xfff0c8, emissiveIntensity: 1.2, roughness: 0.2 }),
    calavera: mat('calavera', 0xc4161c, { emissive: 0x8a0000, emissiveIntensity: 0.9, roughness: 0.3 }),
    ambar: mat('direccional', 0xff9a1f, { emissive: 0x7a3a00, emissiveIntensity: 0.6 }),
  };
}

// Textura de canvas (se incrusta como PNG al exportar el .glb)
function texturaCanvas(w, h, dibujar) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function matNumero(numero, fondo, tinta) {
  const map = texturaCanvas(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = fondo; g.beginPath(); g.arc(w / 2, h / 2, w * 0.47, 0, Math.PI * 2); g.fill();
    g.lineWidth = 10; g.strokeStyle = tinta; g.stroke();
    g.fillStyle = tinta; g.font = 'bold 150px Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(numero, w / 2, h / 2 + 8);
  });
  return new THREE.MeshStandardMaterial({ name: 'numero_' + numero, map, transparent: true, alphaTest: 0.5, roughness: 0.4 });
}
function matParrilla(nombre, base, lineas, tipo) {
  const map = texturaCanvas(256, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.strokeStyle = lineas; g.lineWidth = 6;
    if (tipo === 'barras') for (let y = 14; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    else for (let y = 0; y < h + 20; y += 20) for (let x = (y / 20) % 2 ? 10 : 0; x < w + 20; x += 20) { g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = '#000'; g.lineWidth = 10; g.strokeRect(0, 0, w, h);
  });
  return new THREE.MeshStandardMaterial({ name: nombre, map, roughness: 0.7, metalness: 0.2 });
}

// ---------- loft: secciones -> malla ----------
// estaciones: [{ s, puntos: [[x,y],...] }] con s = posición a lo largo (+ = frente)
// colorDe(centro, normal) -> THREE.Color opcional (pintura por cara)
function loft(estaciones, material, nombre, { colorDe, tapas = true } = {}) {
  const pos = [], col = [];
  const caras = []; // para sacar los vidrios: {i, j, quad:[a,b,c,d]}
  const m = estaciones[0].puntos.length;
  const P = estaciones.map(e => e.puntos.map(([x, y]) => new THREE.Vector3(x, y, -e.s)));
  // Referencia interior para orientar las caras hacia afuera
  const ref = new THREE.Vector3();
  P.flat().forEach(p => ref.add(p));
  ref.divideScalar(P.flat().length);
  const tmp = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();

  function tri(a, b, c, refLocal, k) {
    e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2);
    if (n.lengthSq() < 1e-10) return;
    tmp.copy(a).add(b).add(c).divideScalar(3);
    const r = refLocal || ref;
    if (n.dot(tmp.clone().sub(r)) < 0) [b, c] = [c, b];
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    if (colorDe) for (let q = 0; q < 3; q++) col.push(k.r, k.g, k.b);
  }

  for (let i = 0; i < P.length - 1; i++) {
    for (let j = 0; j < m; j++) {
      const j2 = (j + 1) % m;
      const a = P[i][j], b = P[i][j2], c = P[i + 1][j2], d = P[i + 1][j];
      // referencia local: eje del tramo (evita voltear caras en secciones muy asimétricas)
      const rl = new THREE.Vector3(0, 0, 0);
      [...P[i], ...P[i + 1]].forEach(p => rl.add(p));
      rl.divideScalar(2 * m);
      let k = null;
      if (colorDe) {
        const cq = a.clone().add(b).add(c).add(d).multiplyScalar(0.25);
        const nq = new THREE.Vector3().crossVectors(c.clone().sub(a), d.clone().sub(b)).normalize();
        if (nq.dot(cq.clone().sub(rl)) < 0) nq.negate();
        k = colorDe(cq, nq);
      }
      tri(a, b, c, rl, k); tri(a, c, d, rl, k);
      caras.push({ i, j, quad: [a, b, c, d], ref: rl });
    }
  }
  if (tapas) {
    for (const k of [0, P.length - 1]) {
      const cen = new THREE.Vector3();
      P[k].forEach(p => cen.add(p));
      cen.divideScalar(m);
      // tapas en el color principal (punto "alto" para que no caiga en franjas bajas)
      const kc = colorDe ? colorDe(new THREE.Vector3(0, 99, cen.z), new THREE.Vector3(0, 0, k ? 1 : -1)) : null;
      for (let j = 0; j < m; j++) tri(cen, P[k][j], P[k][(j + 1) % m], null, kc);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (colorDe) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const malla = new THREE.Mesh(g, material);
  malla.name = nombre;
  return { malla, caras };
}

// Vidrio "metido" en una cara del habitáculo: se encoge hacia su centro y se separa 8 mm
function panelVidrio(quad, refLocal, encoger, material, nombre) {
  const pts = [];
  quad.forEach(p => { if (!pts.some(q => q.distanceToSquared(p) < 1e-8)) pts.push(p); });
  if (pts.length < 3) return null;
  const cen = new THREE.Vector3();
  pts.forEach(p => cen.add(p));
  cen.divideScalar(pts.length);
  const n = new THREE.Vector3().crossVectors(pts[1].clone().sub(pts[0]), pts[2].clone().sub(pts[0])).normalize();
  if (n.dot(cen.clone().sub(refLocal)) < 0) n.negate();
  const q = pts.map(p => p.clone().sub(cen).multiplyScalar(encoger).add(cen).addScaledVector(n, 0.008));
  const pos = [];
  for (let k = 1; k < q.length - 1; k++) {
    let [a, b, c] = [q[0], q[k], q[k + 1]];
    const nn = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
    if (nn.dot(n) < 0) [b, c] = [c, b];
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.name = nombre;
  return m;
}

// Sección de carrocería: 12 puntos (piso, panza, costado, hombro, cofre con 3 caras arriba)
function seccionCarroceria({ b, h, w, c = 0.04, linea = 0.6 }) {
  const wl = w - 0.035;
  const medio = Math.max(b + 0.09, h - 0.13);
  const bajo = Math.min(b + 0.08, medio - 0.02);
  const yl = Math.min(Math.max(linea, bajo + 0.01), medio - 0.01); // altura de la franja
  const xl = wl + (w - wl) * (yl - bajo) / (medio - bajo);
  return [
    [-wl * 0.9, b], [wl * 0.9, b], [wl, bajo], [xl, yl], [w, medio], [w * 0.97, h],
    [w * 0.6, h + c * 0.8], [w * 0.2, h + c], [-w * 0.2, h + c], [-w * 0.6, h + c * 0.8],
    [-w * 0.97, h], [-w, medio], [-xl, yl], [-wl, bajo],
  ];
}

// Carrocería con huecos de rueda. perfil(s) -> {h, w, c, piso}
function carroceria({ sFrente, sAtras, ejes, r, R, perfil, colorDe, mats, paso = 0.2 }) {
  let ss = [];
  for (let s = sAtras; s < sFrente; s += paso) ss.push(s);
  ss.push(sFrente);
  for (const e of ejes) {
    ss = ss.filter(s => Math.abs(s - e) > R * 1.03);
    for (const f of [-1.03, -1, -0.92, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 0.92, 1, 1.03]) ss.push(e + f * R);
  }
  ss = ordenar(ss).filter(s => s <= sFrente + 1e-6 && s >= sAtras - 1e-6);
  const est = ss.map(s => {
    const p = perfil(s);
    let b = p.piso;
    for (const e of ejes) {
      const d = Math.abs(s - e);
      if (d <= R * 1.0001) b = Math.max(b, r + Math.sqrt(Math.max(0, R * R - d * d)));
    }
    b = Math.min(b, p.h - 0.06);
    return { s, puntos: seccionCarroceria({ b, h: p.h, w: p.w, c: p.c, linea: p.linea }) };
  });
  return loft(est, mats.pintura, 'carroceria', { colorDe }).malla;
}

// Habitáculo: secciones trapecio {s, y0, top, wb, wt}; devuelve techo/pilares pintados + vidrios
function habitaculo(estaciones, { colorDe, mats, encoger = 0.82 }) {
  const est = estaciones.map(e => ({ s: e.s, puntos: [[-e.wb, e.y0], [e.wb, e.y0], [e.wt, e.top], [-e.wt, e.top]] }));
  const { malla, caras } = loft(est, mats.pintura, 'habitaculo', { colorDe, tapas: true });
  const grupo = new THREE.Group();
  grupo.name = 'habitaculo';
  grupo.add(malla);
  let k = 0;
  for (const cara of caras) {
    const [a, , , d] = cara.quad;
    const lado = cara.j === 1 || cara.j === 3;
    const arriba = cara.j === 2;
    const pendiente = Math.abs(d.y - a.y) / Math.max(1e-6, Math.abs(d.z - a.z));
    if (lado || (arriba && pendiente > 0.3)) {
      const v = panelVidrio(cara.quad, cara.ref, lado ? encoger : 0.86, mats.vidrio, 'vidrio_' + k++);
      if (v) grupo.add(v);
    }
  }
  return grupo;
}

// ---------- piezas ----------
function caja(sx, sy, sz, x, y, z, material, nombre) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  m.position.set(x, y, z);
  if (nombre) m.name = nombre;
  return m;
}
function tubo(r, largo, eje, x, y, z, material, nombre, segs = 8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, largo, segs), material);
  if (eje === 'x') m.rotation.z = Math.PI / 2;
  if (eje === 'z') m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  if (nombre) m.name = nombre;
  return m;
}
// Tubo que une dos puntos (defensas, roll bar)
function barra(a, b, r, material, nombre) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), material);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  if (nombre) m.name = nombre;
  return m;
}
// Moldura sobre el hueco de la rueda (medio toroide)
function moldura(R, grosor, x, z, r, material) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(R + grosor * 0.4, grosor, 4, 12, Math.PI), material);
  m.rotation.y = Math.PI / 2;
  m.position.set(x, r, z);
  m.name = 'moldura_rueda';
  return m;
}
// Faro redondo auxiliar mirando al frente (-Z)
function faroRedondo(r, x, y, z, mats, nombre) {
  const g = new THREE.Group();
  g.name = nombre;
  g.position.set(x, y, z);
  g.add(tubo(r, 0.12, 'z', 0, 0, 0, mats.plastico, nombre + '_caja', 12));
  g.add(tubo(r * 0.82, 0.02, 'z', 0, 0, -0.06, mats.faro, nombre + '_luz', 12));
  return g;
}

// Rueda: llanta con hombros redondeados (lathe) + rin de 5 rayos
function rueda(nombre, { r, ancho, rinColor, rayos = 5 }, x, z, mats) {
  const nodo = new THREE.Group();
  nodo.name = nombre;
  nodo.position.set(x, r, z);
  const lado = Math.sign(x);
  const a = ancho / 2;
  const perfil = [
    [r * 0.66, -a], [r * 0.9, -a], [r * 0.98, -a + 0.025], [r, -a * 0.4], [r, a * 0.4], [r * 0.98, a - 0.025], [r * 0.9, a], [r * 0.66, a],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const lg = new THREE.LatheGeometry(perfil, 18);
  lg.rotateZ(Math.PI / 2);
  const llanta = new THREE.Mesh(lg, mats.llanta);
  llanta.name = nombre + '_llanta';
  nodo.add(llanta);
  const rinMat = mat('rin', rinColor, { roughness: 0.25, metalness: 0.75 });
  const plato = tubo(r * 0.67, ancho * 0.7, 'x', -lado * 0.01, 0, 0, mats.plastico, nombre + '_plato', 18);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(r * 0.64, 0.018, 4, 18), rinMat);
  aro.rotation.y = Math.PI / 2;
  aro.position.x = lado * ancho * 0.36;
  nodo.add(plato, aro);
  for (let i = 0; i < rayos; i++) {
    const ang = (i / rayos) * Math.PI * 2;
    const rayo = caja(0.03, r * 0.6, 0.065, lado * ancho * 0.36, 0, 0, rinMat, nombre + '_rayo');
    rayo.rotation.x = ang;
    rayo.position.set(lado * ancho * 0.36, Math.cos(ang) * r * 0.3, Math.sin(ang) * r * 0.3);
    nodo.add(rayo);
  }
  nodo.add(tubo(r * 0.14, 0.04, 'x', lado * ancho * 0.37, 0, 0, rinMat, nombre + '_centro', 8));
  return nodo;
}
function ruedas(g, spec, via, sDel, sTras, mats) {
  g.add(
    rueda('rueda_DI', spec, -via, -sDel, mats), rueda('rueda_DD', spec, via, -sDel, mats),
    rueda('rueda_TI', spec, -via, -sTras, mats), rueda('rueda_TD', spec, via, -sTras, mats),
  );
}
function espejos(g, x, y, z, color) {
  for (const l of [-1, 1]) {
    g.add(caja(0.06, 0.03, 0.06, l * (x - 0.04), y, z, color, 'espejo_brazo'));
    g.add(caja(0.05, 0.1, 0.15, l * (x + 0.02), y + 0.02, z, color, 'espejo'));
  }
}
const C = hex => new THREE.Color(hex);

// =====================================================================
// 1. RALLY — hatchback compacto (ref. tamaño hatch del segmento B/C)
//    4.00 × 1.78 × 1.45 m, distancia entre ejes 2.50 m, rueda Ø 0.66 m
// =====================================================================
export function crearRally() {
  const mats = materiales();
  const g = new THREE.Group();
  g.name = 'carro_rally';
  const r = 0.33, R = 0.385, sDel = 1.25, sTras = -1.25, W = 0.89;
  const blanco = C(0xf2f3f5), naranja = C(0xf04e23), negro = C(0x24262b);
  const colorDe = (p, n) => {
    const s = -p.z;
    if (n.y < -0.5) return negro;                                       // piso
    if (n.y > 0.6 && Math.abs(p.x) < 0.2 && s > -1.7) return naranja;   // franja central
    if (p.y < 0.6 && Math.abs(n.x) > 0.3) return naranja;               // franja baja lateral
    return blanco;
  };
  g.add(carroceria({
    sFrente: 2.0, sAtras: -2.0, ejes: [sDel, sTras], r, R, mats, colorDe,
    perfil: s => ({
      h: tabla([[-2.0, 0.84], [-1.9, 0.97], [-1.3, 1.0], [0.55, 0.97], [1.55, 0.86], [1.92, 0.74], [2.0, 0.6]], s),
      w: tabla([[-2.0, 0.82], [-1.88, W], [1.7, W], [1.93, 0.84], [2.0, 0.76]], s),
      piso: tabla([[-2.0, 0.42], [-1.88, 0.27], [1.86, 0.27], [2.0, 0.4]], s),
      c: 0.05, linea: 0.6,
    }),
  }));
  g.add(habitaculo([
    { s: 0.62, y0: 0.96, top: 0.96, wb: 0.84, wt: 0.84 },
    { s: -0.1, y0: 0.99, top: 1.41, wb: 0.84, wt: 0.66 },
    { s: -0.85, y0: 1.0, top: 1.44, wb: 0.85, wt: 0.67 },
    { s: -1.55, y0: 0.99, top: 1.42, wb: 0.84, wt: 0.65 },
    { s: -1.9, y0: 0.97, top: 0.98, wb: 0.84, wt: 0.82 },
  ], { mats, colorDe: (p, n) => (n.y > 0.92 && Math.abs(p.x) < 0.2 ? naranja : blanco) }));
  // Alerón de techo
  g.add(caja(1.36, 0.04, 0.34, 0, 1.47, 1.66, mats.plastico, 'aleron'));
  g.add(caja(0.04, 0.1, 0.3, -0.66, 1.42, 1.66, mats.plastico), caja(0.04, 0.1, 0.3, 0.66, 1.42, 1.66, mats.plastico));
  g.add(caja(0.34, 0.06, 0.4, 0, 1.46, 0.15, mats.plastico, 'toma_techo'));
  // Molduras anchas de salpicadera
  for (const [x, s] of [[-1, sDel], [1, sDel], [-1, sTras], [1, sTras]]) g.add(moldura(R, 0.05, x * (W - 0.02), -s, r, mats.plastico));
  // Barra con 4 faros auxiliares delante del cofre
  g.add(caja(1.2, 0.04, 0.05, 0, 0.8, -1.95, mats.plastico, 'barra_faros'));
  [-0.45, -0.15, 0.15, 0.45].forEach((x, i) => g.add(faroRedondo(0.085, x, 0.9, -1.97, mats, 'faro_extra_' + i)));
  // Faros, parrilla, calaveras
  for (const l of [-1, 1]) {
    g.add(caja(0.3, 0.1, 0.04, l * 0.56, 0.66, -1.975, mats.faro, 'faro'));
    g.add(caja(0.08, 0.05, 0.04, l * 0.78, 0.55, -1.985, mats.ambar, 'direccional'));
    g.add(caja(0.26, 0.1, 0.04, l * 0.6, 0.86, 1.99, mats.calavera, 'calavera'));
  }
  g.add(caja(0.66, 0.12, 0.03, 0, 0.6, -1.985, matParrilla('parrilla', '#1b1d22', '#444a55', 'panal'), 'parrilla'));
  g.add(caja(1.62, 0.16, 0.12, 0, 0.36, -1.97, mats.plastico, 'defensa_del'), caja(1.62, 0.14, 0.1, 0, 0.42, 1.98, mats.plastico, 'defensa_tras'));
  // Loderas, escape, espejos, números
  for (const l of [-1, 1]) g.add(caja(0.26, 0.22, 0.015, l * 0.72, 0.2, 1.68, mats.plastico, 'lodera'));
  g.add(tubo(0.045, 0.2, 'z', 0.5, 0.3, 2.04, mats.metal, 'escape'));
  espejos(g, W, 1.0, -0.55, mats.plastico);
  const num = matNumero('7', '#ffffff', '#14244d');
  for (const l of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), num);
    p.position.set(l * (W + 0.006), 0.8, -0.15);
    p.rotation.y = l * Math.PI / 2;
    p.name = 'numero';
    g.add(p);
  }
  ruedas(g, { r, ancho: 0.22, rinColor: 0xf2c94c }, 0.76, sDel, sTras, mats);
  g.userData = { nombre: 'Rally hatchback' };
  return g;
}

// =====================================================================
// 2. PICKUP 4x4 — cabina sencilla, levantada
//    4.90 × 1.90 × 1.88 m, entre ejes 3.00 m, rueda Ø 0.80 m
// =====================================================================
export function crearPickup() {
  const mats = materiales();
  const g = new THREE.Group();
  g.name = 'carro_pickup4x4';
  const r = 0.4, R = 0.47, sDel = 1.55, sTras = -1.45, W = 0.95;
  const oliva = C(0x5f6e34), negro = C(0x26282c);
  const colorDe = (p, n) => {
    if (p.y < 0.86 && n.y < 0.5) return negro;          // revestimiento bajo
    return oliva;
  };
  const sCab = -0.42; // trasera de la cabina
  g.add(carroceria({
    sFrente: 2.45, sAtras: -2.45, ejes: [sDel, sTras], r, R, mats, colorDe,
    perfil: s => ({
      h: tabla([[-2.45, 1.12], [sCab - 0.06, 1.12], [sCab, 1.22], [1.0, 1.24], [2.3, 1.18], [2.45, 1.04]], s),
      w: tabla([[-2.45, W - 0.02], [2.3, W], [2.45, W - 0.06]], s),
      piso: tabla([[-2.45, 0.66], [2.45, 0.66]], s),
      c: 0.035, linea: 0.86,
    }),
  }));
  g.add(habitaculo([
    { s: 1.0, y0: 1.23, top: 1.23, wb: 0.9, wt: 0.9 },
    { s: 0.36, y0: 1.23, top: 1.86, wb: 0.9, wt: 0.78 },
    { s: -0.36, y0: 1.22, top: 1.88, wb: 0.9, wt: 0.78 },
    { s: sCab, y0: 1.22, top: 1.84, wb: 0.9, wt: 0.8 },
  ], { mats, encoger: 0.8, colorDe: () => oliva }));
  // Caja trasera: paredes sobre la carrocería, piso interior oscuro
  const zIni = -sCab + 0.04, zFin = 2.45, largo = zFin - zIni, zc = (zIni + zFin) / 2;
  const paredMat = new THREE.MeshPhysicalMaterial({ name: 'pintura_caja', color: oliva, flatShading: true, roughness: 0.32, clearcoat: 0.8 });
  g.add(caja(1.78, 0.03, largo - 0.12, 0, 1.125, zc, matParrilla('piso_caja', '#202226', '#2e3138', 'barras'), 'caja_piso'));
  for (const l of [-1, 1]) g.add(caja(0.07, 0.36, largo, l * (W - 0.05), 1.3, zc, paredMat, 'caja_lado'));
  g.add(caja(1.9, 0.36, 0.07, 0, 1.3, zFin - 0.035, paredMat, 'caja_puerta'));
  g.add(caja(1.9, 0.36, 0.07, 0, 1.3, zIni + 0.035, paredMat, 'caja_frente'));
  for (const l of [-1, 1]) g.add(caja(0.09, 0.03, largo, l * (W - 0.05), 1.495, zc, mats.plastico, 'caja_borde'));
  // Refacción acostada en la caja
  g.add(tubo(0.36, 0.24, 'y', 0, 1.26, zc + 0.4, mats.llanta, 'refaccion', 16), tubo(0.22, 0.26, 'y', 0, 1.26, zc + 0.4, mats.metal, 'refaccion_rin', 8));
  // Roll bar con barra de luces
  for (const l of [-1, 1]) g.add(barra([l * 0.82, 1.48, zIni + 0.2], [l * 0.78, 2.0, zIni + 0.1], 0.04, mats.plastico));
  g.add(barra([-0.78, 2.0, zIni + 0.1], [0.78, 2.0, zIni + 0.1], 0.04, mats.plastico, 'roll_bar'));
  g.add(caja(1.1, 0.09, 0.09, 0, 1.92, -0.15, mats.plastico, 'barra_luces'));
  [-0.4, -0.13, 0.13, 0.4].forEach(x => g.add(caja(0.22, 0.05, 0.02, x, 1.92, -0.2, mats.faro, 'luz_techo')));
  // Defensa tubular frontal con malacate
  const zD = -2.58;
  g.add(barra([-0.88, 0.82, zD + 0.06], [0.88, 0.82, zD + 0.06], 0.045, mats.metal, 'defensa_tubo'));
  g.add(barra([-0.55, 1.12, zD], [0.55, 1.12, zD], 0.04, mats.metal, 'defensa_tubo_alto'));
  for (const l of [-1, 1]) {
    g.add(barra([l * 0.55, 1.12, zD], [l * 0.6, 0.82, zD + 0.06], 0.04, mats.metal));
    g.add(barra([l * 0.55, 1.12, zD], [l * 0.55, 1.12, -2.44], 0.035, mats.metal));
  }
  g.add(caja(0.42, 0.2, 0.18, 0, 0.88, -2.5, mats.plastico, 'malacate'));
  // Frente: parrilla de barras y faros cuadrados
  g.add(caja(1.1, 0.26, 0.03, 0, 1.04, -2.455, matParrilla('parrilla', '#16181c', '#5b6170', 'barras'), 'parrilla'));
  for (const l of [-1, 1]) {
    g.add(caja(0.24, 0.18, 0.04, l * 0.72, 1.04, -2.45, mats.faro, 'faro'));
    g.add(caja(0.08, 0.3, 0.04, l * 0.86, 1.3, 2.47, mats.calavera, 'calavera'));
  }
  g.add(caja(1.9, 0.16, 0.16, 0, 0.74, 2.5, mats.plastico, 'defensa_tras'));
  // Salpicaderas de plástico, estribos, espejos
  for (const [x, s] of [[-1, sDel], [1, sDel], [-1, sTras], [1, sTras]]) g.add(moldura(R, 0.07, x * (W + 0.01), -s, r, mats.plastico));
  for (const l of [-1, 1]) g.add(caja(0.14, 0.05, 1.6, l * (W + 0.02), 0.6, -0.55, mats.plastico, 'estribo'));
  espejos(g, W, 1.38, -0.92, mats.plastico);
  // Chasis, ejes y amortiguadores (se ven por la suspensión alta)
  for (const l of [-1, 1]) g.add(caja(0.12, 0.14, 4.3, l * 0.48, 0.58, 0, mats.plastico, 'chasis'));
  for (const s of [sDel, sTras]) {
    g.add(tubo(0.06, 1.5, 'x', 0, r, -s, mats.metal, 'eje'));
    for (const l of [-1, 1]) g.add(barra([l * 0.6, r + 0.04, -s + 0.1], [l * 0.55, 0.78, -s + 0.2], 0.04, mats.ambar, 'amortiguador'));
  }
  ruedas(g, { r, ancho: 0.29, rinColor: 0x9aa0a8, rayos: 6 }, 0.8, sDel, sTras, mats);
  g.userData = { nombre: 'Pickup 4x4' };
  return g;
}

// =====================================================================
// 3. DEPORTIVO — coupé de motor central, bajo y ancho
//    4.45 × 1.95 × 1.18 m, entre ejes 2.65 m, rueda Ø 0.67 m
// =====================================================================
export function crearDeportivo() {
  const mats = materiales();
  const g = new THREE.Group();
  g.name = 'carro_deportivo';
  const r = 0.335, R = 0.38, sDel = 1.38, sTras = -1.27, W = 0.975;
  const azul = C(0x1f5fd6), naranja = C(0xf04e23), negro = C(0x1e2024);
  const colorDe = (p, n) => {
    if (p.y < 0.3 && n.y < 0.5) return negro;
    if (n.y > 0.55 && Math.abs(p.x) < 0.22) return naranja;
    return azul;
  };
  g.add(carroceria({
    sFrente: 2.22, sAtras: -2.22, ejes: [sDel, sTras], r, R, mats, colorDe, paso: 0.18,
    perfil: s => ({
      h: tabla([[-2.22, 0.66], [-2.1, 0.8], [-1.3, 0.84], [-0.3, 0.8], [0.5, 0.72], [1.6, 0.6], [2.1, 0.48], [2.22, 0.36]], s),
      w: tabla([[-2.22, 0.88], [-2.08, W], [-1.0, W], [-0.3, 0.93], [0.6, 0.93], [1.5, W], [2.1, 0.9], [2.22, 0.8]], s),
      piso: tabla([[-2.22, 0.3], [-2.08, 0.14], [2.08, 0.13], [2.22, 0.22]], s),
      c: 0.06, linea: 0.3,
    }),
  }));
  g.add(habitaculo([
    { s: 0.55, y0: 0.71, top: 0.71, wb: 0.86, wt: 0.86 },
    { s: -0.2, y0: 0.79, top: 1.17, wb: 0.86, wt: 0.6 },
    { s: -0.8, y0: 0.81, top: 1.18, wb: 0.87, wt: 0.6 },
    { s: -1.75, y0: 0.84, top: 0.86, wb: 0.86, wt: 0.82 },
  ], { mats, colorDe: (p, n) => (n.y > 0.92 && Math.abs(p.x) < 0.22 ? naranja : azul) }));
  // Alerón trasero de carreras
  g.add(caja(1.86, 0.04, 0.36, 0, 1.12, 2.0, mats.plastico, 'aleron'));
  for (const l of [-1, 1]) {
    g.add(caja(0.03, 0.18, 0.42, l * 0.94, 1.1, 2.0, matPlaca(), 'aleron_placa'));
    g.add(barra([l * 0.5, 0.84, 1.92], [l * 0.5, 1.1, 2.0], 0.03, mats.plastico, 'aleron_poste'));
  }
  // Splitter, difusor, faldones, tomas laterales
  g.add(caja(1.84, 0.03, 0.22, 0, 0.12, -2.2, mats.plastico, 'splitter'));
  g.add(caja(1.6, 0.14, 0.16, 0, 0.26, 2.18, mats.plastico, 'difusor'));
  for (const l of [-1, 1]) {
    g.add(caja(0.06, 0.08, 1.7, l * (W - 0.02), 0.16, 0.0, mats.plastico, 'faldon'));
    g.add(caja(0.03, 0.14, 0.42, l * (W - 0.03), 0.52, 0.72, matParrilla('toma_lateral', '#121316', '#2c2f36', 'barras'), 'toma_lateral'));
  }
  // Faros afilados, calavera corrida, toma frontal, escapes
  for (const l of [-1, 1]) g.add(caja(0.38, 0.05, 0.05, l * 0.62, 0.5, -2.12, mats.faro, 'faro'));
  g.add(caja(1.6, 0.05, 0.04, 0, 0.72, 2.205, mats.calavera, 'calavera'));
  g.add(caja(0.9, 0.12, 0.03, 0, 0.3, -2.215, matParrilla('toma_aire', '#121316', '#30343c', 'panal'), 'toma_aire'));
  for (const x of [-0.22, 0.22]) g.add(tubo(0.05, 0.16, 'z', x, 0.36, 2.24, mats.metal, 'escape', 10));
  espejos(g, 0.93, 0.86, -0.4, mats.plastico);
  const num = matNumero('27', '#ffffff', '#1f5fd6');
  for (const l of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), num);
    p.position.set(l * (0.935), 0.55, -0.15);
    p.rotation.y = l * Math.PI / 2;
    p.name = 'numero';
    g.add(p);
  }
  ruedas(g, { r, ancho: 0.27, rinColor: 0x2b2e33, rayos: 5 }, 0.83, sDel, sTras, mats);
  g.userData = { nombre: 'Deportivo' };
  return g;
}
function matPlaca() {
  return new THREE.MeshPhysicalMaterial({ name: 'aleron_placa', color: 0xf04e23, flatShading: true, roughness: 0.35, clearcoat: 0.8 });
}

export const CARROS = [
  { id: 'rally', nombre: 'Rally', crear: crearRally },
  { id: 'pickup', nombre: 'Pickup 4x4', crear: crearPickup },
  { id: 'deportivo', nombre: 'Deportivo', crear: crearDeportivo },
];
