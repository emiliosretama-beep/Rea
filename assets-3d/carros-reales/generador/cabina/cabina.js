// Cabina en primera persona del Fabia RS Rally2 (low-poly). 1 unidad = 1 m, Y arriba, frente -Z, piloto a la izquierda (-X).
// Mismo origen que skoda_fabia_rs_rally2_lowpoly.glb: se ponen los dos en la misma posición y encajan.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PX = -0.36;                                   // centro del asiento del piloto
export const OJO = [PX, 1.08, 0.12];

const MAT = {
  tela: ['#2a2c31', 0, .95], tablero: ['#34363c', 0, .9], plastico: ['#17181b', 0, .55], carbono: ['#33363c', .1, .45],
  metal: ['#b9bec4', .55, .38], chapa: ['#a3a9af', .1, .6], piso: ['#7d838a', .4, .5], vivo: ['#e9eaec', 0, .6],
  amarillo: ['#f2b81c', 0, .5], colores: ['#ffffff', 0, .4], barra: ['#232529', .05, .7],
};
const mats = Object.fromEntries(Object.entries(MAT).map(([n, [c, m, r]]) => [n, Object.assign(new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r, vertexColors: true }), { name: n })]));
mats.chapa.emissive.set('#202326'); mats.tela.emissive.set('#050506'); // un mínimo de luz propia: bajo techo no llega la del cielo

// ---------- acumulador: nodo -> material -> triángulos ----------
const nodos = {}; let nodo = 'cabina', M4 = new THREE.Matrix4();
function pon(mat, geo, color) {
  let g = geo.index ? geo.toNonIndexed() : geo; g = g.clone().applyMatrix4(M4);
  const p = Array.from(g.attributes.position.array); if (M4.determinant() < 0) for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]];
  const d = (nodos[nodo] ??= {})[mat] ??= { p: [], c: [] }, c = new THREE.Color(color || '#ffffff');
  for (const x of p) d.p.push(x); for (let i = 0; i < p.length / 3; i++) d.c.push(c.r, c.g, c.b);
}
function en(n, m, f) { const a = nodo, b = M4; nodo = n ?? a; M4 = m ? b.clone().multiply(m) : b; f(); nodo = a; M4 = b; }
const mueve = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, 1, 1));
function espejo(f) { f(); en(null, new THREE.Matrix4().makeScale(-1, 1, 1), f); }

// ---------- formas ----------
function malla(tris) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flatMap(v => [v.x, v.y, v.z]), 3)); return g; }
function loft(secs, { cerrado = false, tapas = false, inv = false } = {}) {
  const t = [], n = secs[0].length, q = (a, b, c, d) => inv ? t.push(a, c, b, a, d, c) : t.push(a, b, c, a, c, d);
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < (cerrado ? n : n - 1); j++) { const k = (j + 1) % n; q(secs[i][j], secs[i][k], secs[i + 1][k], secs[i + 1][j]); }
  if (tapas) for (const [s, r] of [[secs[0], true], [secs.at(-1), false]]) {
    const u = s[1].clone().sub(s[0]).normalize(), w = V(0, 0, 0); for (let i = 0; i < n; i++) w.add(s[i].clone().cross(s[(i + 1) % n])); w.normalize(); const v = w.clone().cross(u);
    for (const f of THREE.ShapeUtils.triangulateShape(s.map(p => new THREE.Vector2(p.dot(u), p.dot(v))), [])) { const [a, b, c] = f.map(i => s[i]); (r !== inv) ? t.push(a, c, b) : t.push(a, b, c); }
  }
  return malla(t);
}
function caja(w, h, d, b = .006) { // caja con aristas matadas
  const x = w / 2, y = h / 2, z = d / 2, r = Math.min(b, x * .9, y * .9, z * .9), f = (a, c) => [V(-a + r, -c, 0), V(a - r, -c, 0), V(a, -c + r, 0), V(a, c - r, 0), V(a - r, c, 0), V(-a + r, c, 0), V(-a, c - r, 0), V(-a, -c + r, 0)];
  const s = (e, zz) => f(x - e, y - e).map(p => p.setZ(zz)); return loft([s(r, -z), s(0, -z + r), s(0, z - r), s(r, z)], { cerrado: true, tapas: true });
}
function tubo(pts, r, n = 8) {
  pts = pts.map(p => p.isVector3 ? p : V(...p)); const secs = []; let u = null;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)], d1 = pts[i].clone().sub(a).normalize(), d2 = b.clone().sub(pts[i]).normalize(), t = d1.clone().add(d2).normalize();
    u = (u ?? (Math.abs(t.y) > .9 ? V(1, 0, 0) : V(0, 1, 0))).clone(); u.sub(t.clone().multiplyScalar(u.dot(t))).normalize(); const w = t.clone().cross(u);
    const c = i && i < pts.length - 1 ? 1 / Math.max(.6, Math.sqrt((1 + d1.dot(d2)) / 2)) : 1;
    secs.push(Array.from({ length: n }, (_, k) => { const f = k / n * 2 * Math.PI + Math.PI / n; return pts[i].clone().addScaledVector(u, Math.cos(f) * r * c).addScaledVector(w, Math.sin(f) * r * c); }));
  }
  return loft(secs, { cerrado: true, tapas: true });
}
function placa(pts, h, b = 0) { // polígono en XY con grosor h hacia +Z
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, { depth: h - b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 4 });
}
const disco = (r, h, n = 12, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n).rotateX(Math.PI / 2).translate(0, 0, h / 2); // eje +Z
function cinta(pts, ancho, lado = V(1, 0, 0), g = .004) { // correa plana
  pts = pts.map(p => V(...p)); return loft(pts.map((p, i) => { const t = (pts[i + 1] ?? p).clone().sub(pts[i - 1] ?? p).normalize(), l = lado.clone().sub(t.clone().multiplyScalar(lado.dot(t))).normalize().multiplyScalar(ancho / 2), n = t.clone().cross(l).normalize().multiplyScalar(g / 2); return [p.clone().sub(l).sub(n), p.clone().add(l).sub(n), p.clone().add(l).add(n), p.clone().sub(l).add(n)]; }), { cerrado: true, tapas: true });
}

// ---------- rótulos y pantallas (texturas) ----------
const planos = []; // {nombre, nodo, m4, w, h, canvas, luz}
function rotulo(nombre, w, h, m, dibuja, { px = 256, luz = 0, redondo = false } = {}) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const x = c.getContext('2d'); dibuja(x, c.width, c.height);
  planos.push({ nombre, nodo, m4: M4.clone().multiply(m), w, h, canvas: c, luz, redondo });
}
const era = (x, w, h, a = '#f4f5f7', fondo = '#202226') => { x.fillStyle = fondo; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * .78}px Arial`; x.fillStyle = a; x.fillText('ERA', w / 2, h * .54, w * .9); };

// ================= VOLANTE =================
const INC = -22 * Math.PI / 180, CV = [PX, .80, -.42], E = .00163;     // E: metros por píxel en la foto, a la altura del volante
const colum = mueve(...CV, INC);
en('volante', new THREE.Matrix4(), () => {                             // en ejes propios: gira en Z
  pon('tela', new THREE.TorusGeometry(.165, .0165, 8, 32));
  pon('amarillo', new THREE.TorusGeometry(.165, .0172, 8, 2, .13).rotateZ(Math.PI / 2 - .065));
  const P = [[-64, 33], [-52, 41], [52, 41], [64, 33], [62, -6], [36, -50], [24, -57], [-24, -57], [-36, -50], [-62, -6]].map(p => [p[0] * E, p[1] * E]);
  en(null, mueve(0, 0, -.012), () => pon('plastico', placa(P.toReversed(), .026, .004)));
  for (const l of [-1, 1]) {                                           // rayos
    const r = [[.085, .032], [.158, .034], [.160, -.030], [.092, -.022]].map(([x, y]) => [x * l, y]); en(null, mueve(0, 0, -.014), () => pon('tela', placa(r, .018, .004)));
    const b = [[.030, -.085], [.062, -.075], [.108, -.118], [.080, -.140], [.036, -.158]].map(([x, y]) => [x * l, y]); en(null, mueve(0, 0, -.014), () => pon('tela', placa(b, .018, .004)));
    en(null, mueve(.034 * l, .046, .013), () => pon('plastico', caja(.020, .034, .016, .004)));   // levas
    en(null, mueve(.098 * l, .050, -.030), () => pon('barra', caja(.05, .045, .005, .002)));     // paletas traseras
  }
  const B = [[-46, 25, 'f2b81c'], [-48, 7, '2f7de1'], [-42, -11, 'f1f2f4'], [-30, -27, '1fa45b'], [48, 26, 'f1f2f4'], [49, 7, 'f07d1a'], [43, -11, 'e0322b'], [29, -27, '2f7de1'], [-2, -17, 'e0322b'], [-15, -42, 'f1f2f4'], [12, -42, 'f2b81c']];
  for (const [x, y, c] of B) en(null, mueve(x * E, y * E, .014), () => { pon('plastico', disco(.0092, .003, 8)); en(null, mueve(0, 0, .003), () => pon('colores', disco(.0066, .008, 8, .0056), '#' + c)); });
  for (const [x, y] of [[-24, 5], [24, 5], [-24, -14], [22, -14]]) en(null, mueve(x * E, y * E, .014), () => pon('metal', disco(.004, .005, 6)));
  en(null, mueve(0, 4 * E, .014), () => { pon('metal', disco(.0215, .003, 16)); rotulo('emblema', .036, .036, mueve(0, 0, .0036), (x, w, h) => { era(x, w, h, '#f04e23', '#0b1530'); }, { px: 128, redondo: true }); });
  en(null, mueve(0, 0, -.045), () => pon('amarillo', disco(.034, .033, 12)));
});
en(null, colum, () => {                                                  // columna fija
  en(null, mueve(0, 0, -.36), () => pon('metal', disco(.019, .315, 10)));
  for (let i = 0; i < 7; i++) en(null, mueve(0, -.004, -.095 - i * .013), () => pon('plastico', new THREE.TorusGeometry(.030, .005, 5, 10)));
});

// ================= TABLERO =================
// ventanas del parabrisas: el frente del tablero sigue la curva del vidrio
const frente = x => -1.005 + .30 * Math.pow(Math.abs(x) / .72, 3.2);
const XS = [-.765, -.70, -.60, -.575, -.5749, -.36, -.1451, -.145, -.12, .16, .30, .45, .60, .70, .765];
const perfil = x => {
  const a = Math.abs(x), f = frente(x), c = a > .7 ? .02 : 0;
  const H = x > -.575 && x < -.145;                                     // nicho del cuadro de instrumentos
  if (H) return [[f, .882], [f + .10, .893], [-.79, .899], [-.785, .884], [-.785, .855], [-.785, .835], [-.785, .800], [-.785, .785], [-.785, .715], [-.785, .672], [-.79, .650], [-.92, .645]].map(([z, y]) => V(x, y, Math.max(z, f)));
  return [[f, .882 - c], [f + .10, .893 - c], [-.665 + c, .899 - c], [-.612 + c, .884 - c], [-.596 + c, .855 - c], [-.622, .835], [-.612, .800], [-.590, .785], [-.590, .715], [-.640, .672], [-.78, .650], [-.92, .645]].map(([z, y]) => V(x, y, Math.max(z, f)));
};
pon('tablero', loft(XS.map(perfil)));
for (const s of [-1, 1]) { const q = perfil(.765 * s), t = []; for (let i = 1; i < q.length - 1; i++) s > 0 ? t.push(q[0], q[i], q[i + 1]) : t.push(q[0], q[i + 1], q[i]); pon('tablero', malla(t)); }
// visera del cuadro: arco con hueco
{
  const arco = (w, t, b, z) => [[-w, b], [-w * 1.02, b + (t - b) * .62], [-w * .80, t - .012], [-w * .42, t], [w * .42, t], [w * .80, t - .012], [w * 1.02, b + (t - b) * .62], [w, b]].map(([x, y]) => V(PX + x, y, z));
  const a0 = arco(.235, .912, .672, -.80), a1 = arco(.225, .926, .668, -.60), a2 = arco(.212, .922, .674, -.545), b2 = arco(.190, .902, .694, -.545), b1 = arco(.168, .880, .708, -.652);
  pon('tablero', loft([a0, a1, a2, b2], { cerrado: true, inv: false })); pon('plastico', loft([b2, b1], { cerrado: true }));
  const t = []; for (let i = 1; i < 7; i++) t.push(b1[0], b1[i + 1], b1[i]); pon('plastico', malla(t));
  en(null, mueve(PX + .012, .826, -.645, -.16), () => {
    en(null, mueve(0, 0, .008), () => pon('plastico', caja(.142, .090, .018, .005)));
    rotulo('pantalla_tablero', .124, .0756, mueve(0, 0, .0176), (x, w, h) => {
      x.fillStyle = '#07090c'; x.fillRect(0, 0, w, h); x.fillStyle = '#f4f5f7'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * .62}px Arial`; x.fillText('N', w * .74, h * .52);
      x.fillStyle = '#f2b81c'; x.font = `800 ${h * .34}px Arial`; x.fillText('0', w * .27, h * .30); x.font = `700 ${h * .11}px Arial`; x.fillText('km/h', w * .27, h * .53);
      ['#1fa45b', '#1fa45b', '#1fa45b', '#1fa45b', '#f2b81c', '#f2b81c', '#e0322b', '#e0322b'].forEach((c, i) => { x.fillStyle = c; x.globalAlpha = i < 2 ? 1 : .28; x.fillRect(w * (.04 + i * .116), h * .03, w * .10, h * .07); }); x.globalAlpha = 1;
      x.textAlign = 'left'; x.font = `700 ${h * .115}px Arial`; [['AGUA', '86', '#6fd08c'], ['ACEITE', '94', '#6fd08c']].forEach(([a, b, c], i) => { x.fillStyle = '#aab2bd'; x.fillText(a, w * .05, h * (.72 + i * .16)); x.fillStyle = c; x.fillText(b, w * .36, h * (.72 + i * .16)); });
    }, { px: 512, luz: 1 });
  });
}
// panel central (donde iría el estéreo) y ranura de ventilación del copiloto
en(null, mueve(.02, .775, -.592, -.10), () => { en(null, mueve(0, 0, .002), () => pon('tablero', placa([[-.150, -.075], [.150, -.075], [.158, .070], [.146, .084], [-.146, .084], [-.158, .070]], .022, .006))); en(null, mueve(0, 0, .0245), () => pon('plastico', placa([[-.136, -.060], [.136, -.060], [.142, .062], [-.142, .062]], .003, .0015))); });
en(null, mueve(.47, .812, -.600), () => { pon('plastico', caja(.46, .020, .03, .004)); for (const x of [-.12, .02, .16]) en(null, mueve(x, 0, .013), () => pon('carbono', caja(.10, .008, .010, .002))); });
// barra bajo el tablero y soportes de aluminio
pon('metal', tubo([[-.72, .665, -.70], [.72, .665, -.70]], .017)); pon('metal', tubo([[-.74, .70, -.57], [-.54, .70, -.555]], .009, 6)); pon('metal', tubo([[-.70, .50, -.72], [-.55, .66, -.66]], .010, 6));

// ================= PISO, TÚNEL Y PEDALES =================
pon('piso', loft([[-.80, -.62], [-.46, -1.02], [.46, -1.02], [.80, -.62]].map(([x, z]) => [V(x, .25, .62), V(x, .25, Math.max(z, -1.02))]), { inv: true }));
pon('chapa', loft([-1, 1].map(l => [V(.80 * l, .25, .62), V(.80 * l, .36, .68), V(.80 * l, .365, .89), V(.50 * l, .37, .90), V(.50 * l, .38, 1.68)])));      // piso trasero, más alto
pon('chapa', loft([[-.80, -.62], [-.49, -1.03], [.49, -1.03], [.80, -.62]].map(([x, z]) => [V(x, .24, z), V(x, .82, z)]), { inv: true }));
pon('plastico', loft([[-.755, -.62], [-.49, -1.03], [.49, -1.03], [.755, -.62]].map(([x, z]) => [V(x, .82, z), V(x, .905, z)]), { inv: true }));   // pared de fuego
pon('piso', loft([-1.02, -.60, -.20, .30, .64].map((z, i) => { const w = [.15, .13, .115, .11, .11][i], h = [.44, .41, .385, .37, .36][i]; return [V(-w - .04, .25, z), V(-w, h - .03, z), V(-w + .03, h, z), V(w - .03, h, z), V(w, h - .03, z), V(w + .04, .25, z)]; })));
for (const z of [-.50, -.05, .40]) for (const s of [-1, 1]) en(null, mueve(.50 * s, .262, z), () => pon('chapa', caja(.44, .025, .035, .006)));
espejo(() => { pon('carbono', loft([[V(-.56, .262, -.60), V(-.17, .262, -.60)], [V(-.56, .275, -.72), V(-.17, .275, -.72)], [V(-.46, .42, -.965), V(-.17, .42, -.965)]])); pon('metal', tubo([[-.56, .272, -.60], [-.17, .272, -.60]], .008, 6)); });
const PED = { pedal_embrague: [-.105, .052, .075], pedal_freno: [0, .066, .072], pedal_acelerador: [.105, .048, .130] };
for (const [n, [dx, w, h]] of Object.entries(PED)) en(n, new THREE.Matrix4(), () => { // pivote arriba: rotation.x empuja
  pon('metal', caja(.016, .22, .018, .004).translate(0, -.11, 0)); en(null, mueve(0, -.225, .012, -.25), () => { pon('metal', caja(w, h, .010, .003)); for (let i = -1; i < 2; i++) en(null, mueve(0, i * h * .28, .006), () => pon('plastico', caja(w * .82, h * .13, .006, .002))); });
});
en(null, mueve(PX, .605, -.90), () => pon('plastico', caja(.30, .10, .10, .012)));

// ================= PALANCAS, PANTALLA CENTRAL Y BOTONERA =================
export const PIV = { volante: null, palanca_cambios: [-.062, .43, -.455], freno_mano: [-.004, .42, -.385] };
en('palanca_cambios', new THREE.Matrix4(), () => { pon('barra', loft([[0, .015, .020], [.10, .016, .021], [.36, .018, .020], [.40, .021, .021], [.415, .015, .014]].map(([y, a, b]) => { const x = y * .09, z = y * .06; return [V(x - a, y, z - b), V(x - a, y, z + b), V(x + a, y, z + b), V(x + a, y, z - b)]; }), { cerrado: true, tapas: true })); en(null, mueve(.034, .392, .044), () => pon('metal', disco(.005, .003, 6))); });
en('freno_mano', new THREE.Matrix4(), () => { pon('barra', loft([[0, .017, .024], [.14, .018, .024], [.37, .021, .022], [.415, .024, .023], [.432, .017, .015]].map(([y, a, b]) => { const x = y * .10, z = y * .10; return [V(x - a, y, z - b), V(x - a, y, z + b), V(x + a, y, z + b), V(x + a, y, z - b)]; }), { cerrado: true, tapas: true })); en(null, mueve(.024, .24, .050), () => pon('metal', disco(.005, .003, 6))); });
en(null, mueve(-.032, .405, -.42), () => { pon('plastico', caja(.135, .055, .20, .010)); for (const x of [-.055, .058]) en(null, mueve(x, .04, 0), () => pon('metal', caja(.010, .06, .16, .003))); });
en(null, mueve(-.108, .600, -.575, -.24, -.10), () => {
  pon('plastico', caja(.215, .140, .026, .007)); en(null, mueve(0, -.02, -.06), () => pon('metal', tubo([[0, 0, .05], [0, .02, -.10]], .012, 6)));
  rotulo('pantalla_central', .188, .114, mueve(0, 0, .0136), (x, w, h) => {
    x.fillStyle = '#07090c'; x.fillRect(0, 0, w, h); x.textBaseline = 'middle'; x.textAlign = 'center';
    x.fillStyle = '#f2b81c'; x.font = `800 ${h * .17}px Arial`; x.fillText('0', w * .32, h * .11); [0, 1, 2].forEach(i => { x.fillStyle = '#e4512b'; x.fillRect(w * (.05 + i * .19), h * .22, w * .16, h * .11); });
    [['#2f7de1', '86'], ['#f2d21c', '94'], ['#1fa45b', '3.1'], ['#38b6c9', '4.6'], ['#8a93a0', '12.8']].forEach(([c, t], i) => { const y = h * (.40 + i * .115); x.fillStyle = c; x.fillRect(w * .05, y, w * .34, h * .09); x.fillStyle = '#dfe4ea'; x.fillRect(w * .41, y, w * .20, h * .09); x.fillStyle = '#0a0d12'; x.font = `800 ${h * .085}px Arial`; x.fillText(t, w * .51, y + h * .048); });
    x.fillStyle = '#f4f5f7'; x.font = `900 ${h * .52}px Arial`; x.fillText('N', w * .82, h * .50);
  }, { px: 512, luz: 1 });
});
en(null, mueve(.030, .415, -.115, .16), () => {                        // botonera entre asientos
  pon('plastico', caja(.150, .050, .225, .010)); const C = ['e0322b', '2f7de1', 'f1f2f4', '1fa45b', 'f2b81c', 'e0322b', '2f7de1', 'f07d1a', '1fa45b', 'f1f2f4', '2f7de1', 'e0322b', 'f2b81c', '1fa45b', 'f1f2f4'];
  C.forEach((c, i) => en(null, mueve(-.048 + (i % 3) * .048, .025, -.082 + Math.floor(i / 3) * .041, -Math.PI / 2), () => { pon('carbono', caja(.034, .028, .006, .002)); en(null, mueve(0, 0, .003), () => pon('colores', disco(.0085, .009, 8, .007), '#' + c)); }));
});
en(null, mueve(-.045, .43, -.66), () => { pon('plastico', caja(.16, .09, .12, .01)); en(null, mueve(-.03, .047, .02), () => pon('colores', caja(.06, .012, .05, .003), '#d3261f')); });
for (const x of [-.125, -.215]) en(null, mueve(x + .02, .31, -.70), () => { pon('colores', tubo([[0, -.055, 0], [0, .075, 0]], .036, 10), '#c3201b'); pon('metal', tubo([[0, .075, 0], [0, .10, 0]], .014, 8)); });
pon('plastico', tubo([[-.20, .60, -.70], [-.19, .47, -.60], [-.13, .42, -.55], [-.11, .39, -.48]], .011, 6));
pon('colores', tubo([[-.02, .60, -.72], [-.01, .50, -.62], [.05, .42, -.56], [.06, .39, -.30]], .006, 5), '#c3201b');
// reposapiés de carbono y tablero del copiloto
en(null, mueve(.40, .46, -.90, -.50), () => { pon('carbono', caja(.40, .34, .012, .004)); for (const y of [-.08, .04]) en(null, mueve(0, y, .010), () => pon('metal', caja(.34, .018, .010, .003))); });
en(null, mueve(.36, .640, -.60, -.20), () => pon('plastico', caja(.16, .07, .03, .006)));

// ================= PUERTAS =================
espejo(() => {
  const S = [[-.80, .30], [-.62, .27], [.14, .27], [.24, .30]];
  const f = (z, b) => [V(-.795, b, z), V(-.772, b + .06, z), V(-.752, .56, z), V(-.768, .70, z), V(-.745, .80, z), V(-.752, .855, z), V(-.775, .872, z)];
  pon('tablero', loft(S.map(([z, b]) => f(z, b)))); const c = f(.24, .30); pon('tablero', malla(c.slice(1, -1).flatMap((p, i) => [c[0], c[i + 2], p])));
  en(null, mueve(-.738, .770, -.42, 0, 0, .04), () => { pon('plastico', caja(.022, .045, .15, .006)); en(null, mueve(.016, 0, .01), () => pon('metal', caja(.010, .016, .10, .004))); });
  pon('carbono', tubo([[-.700, .66, -.62], [-.700, .30, .38]], .026)); pon('metal', tubo([[-.715, .30, -.62], [-.700, .66, .40]], .018)); // equis de la jaula en la puerta
  en(null, mueve(-.655, .40, .17), () => pon('carbono', loft([[-.24, .20], [-.10, .27], [.14, .30], [.22, .28]].map(([z, h]) => [V(-.05, -.15, z), V(.035, -.15, z), V(.03, h - .20, z), V(.005, h - .16, z), V(-.035, h - .16, z), V(-.05, h - .19, z)]), { cerrado: true, tapas: true, inv: true })));
});

for (const l of [-1, 1]) en(null, mueve(-.7585 * -l, .625, -.30, 0, -Math.PI / 2 * l, 0), () => en(null, mueve(0, 0, .012, -.02, 0, .45 * l), () => rotulo('rotulo_puerta', .30, .062, new THREE.Matrix4(), (x, w, h) => { x.fillStyle = '#34363c'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9eaec'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * .9}px Arial`; x.fillText('ERAGAMES', w / 2, h * .54, w * .96); })));

// ================= JAULA =================
const HZ = .44;
pon('metal', tubo([[-.70, .27, HZ], [-.695, .82, HZ], [-.625, 1.08, HZ], [-.55, 1.245, HZ], [-.47, 1.285, HZ], [.47, 1.285, HZ], [.55, 1.245, HZ], [.625, 1.08, HZ], [.695, .82, HZ], [.70, .27, HZ]], .021));
espejo(() => {
  pon('barra', tubo([[-.55, 1.25, HZ], [-.545, 1.262, .05], [-.522, 1.250, -.225], [-.575, 1.120, -.43], [-.635, .985, -.590], [-.668, .885, -.700], [-.690, .60, -.735], [-.70, .27, -.70]], .024));   // larguero y montante A, forrados de negro
  pon('metal', tubo([[-.52, 1.255, HZ], [-.50, .92, 1.02], [-.48, .42, 1.52]], .020));                             // tirantes traseros
  pon('metal', tubo([[-.52, 1.24, HZ + .01], [.10, .66, .92], [.46, .44, 1.40]], .018));                         // equis trasera
  pon('metal', tubo([[-.69, .80, HZ], [.60, .30, HZ]], .017));
});
pon('barra', tubo([[-.515, 1.247, -.225], [.515, 1.247, -.225]], .020)); pon('metal', tubo([[-.50, 1.270, HZ - .02], [.50, 1.262, -.20]], .016)); pon('metal', tubo([[.50, 1.270, HZ - .02], [-.50, 1.262, -.20]], .016));
pon('metal', tubo([[-.68, .84, HZ + .03], [.68, .84, HZ + .03]], .019));
pon('metal', placa([[-.07, -.05], [.07, -.05], [.05, .05], [-.05, .05]], .008).translate(0, .75, HZ + .30));

// ================= ASIENTOS =================
function asiento(cx, piloto) {
  en(null, mueve(cx, 0, 0), () => {
    // sección en U: ancho interior w, alto del costado h, grosor g; o = origen, a = hacia arriba del cojín
    const U = (o, a, w, W, h, g) => [[-W, -g], [W, -g], [W + .012, h * .7], [W - .012, h], [w + .012, h * .92], [w, .018], [0, 0], [-w, .018], [-w - .012, h * .92], [-W + .012, h], [-W - .012, h * .7]].map(([x, y]) => V(x, o[1] + a[1] * y, o[2] + a[2] * y));
    const n = (y, z) => { const l = Math.hypot(y, z); return [0, y / l, z / l]; };
    const coj = [[[0, .455, -.335], n(1, -.9), .135, .185, .05, .05], [[0, .475, -.30], n(1, -.25), .145, .200, .085, .07], [[0, .450, -.12], n(1, .05), .150, .215, .125, .09], [[0, .405, .10], n(1, .15), .150, .222, .185, .09], [[0, .395, .20], n(1, -.5), .150, .222, .200, .09]].map(s => U(...s));
    pon('tela', loft(coj, { cerrado: true, tapas: true }));
    const resp = [[[0, .40, .205], n(.35, -1), .145, .220, .20, .07], [[0, .60, .275], n(.25, -1), .155, .232, .19, .07], [[0, .80, .335], n(.22, -1), .175, .250, .135, .06], [[0, .925, .370], n(.18, -1), .170, .245, .110, .06], [[0, 1.0, .388], n(.15, -1), .120, .185, .055, .05]].map(s => U(...s));
    pon('tela', loft(resp, { cerrado: true, tapas: true }));
    const cab = [[[0, .985, .385], n(.1, -1), .115, .175, .06, .045], [[0, 1.045, .392], n(.05, -1), .125, .195, .21, .045], [[0, 1.135, .398], n(0, -1), .125, .195, .225, .045], [[0, 1.190, .398], n(-.1, -1), .110, .170, .10, .035]].map(s => U(...s));
    pon('tela', loft(cab, { cerrado: true, tapas: true }));
    for (const l of [3, 9]) { pon('vivo', tubo(coj.slice(1).map(s => s[l].clone().add(V(0, .002, -.001))), .0036, 5)); pon('vivo', tubo(resp.slice(0, 4).map(s => s[l].clone().add(V(0, .001, -.003))), .0036, 5)); }
    pon('vivo', tubo([5, 7].flatMap(i => [coj[1][i].clone().add(V(0, .003, 0))]), .003, 5));
    for (const s of [-1, 1]) { en(null, mueve(.062 * s, .945, .368 - .045, -.16), () => pon('plastico', caja(.052, .075, .06, .010))); // paso del cinturón
      pon('barra', cinta([[.062 * s, .955, .30], [.075 * s, .85, .295], [.070 * s, .70, .255], [.045 * s, .55, .195], [.012 * s, .475, .115]], .048));
      pon('barra', cinta([[.062 * s, .955, .30], [.062 * s, .97, .36], [.07 * s, .86, .47]], .048)); pon('metal', caja(.056, .03, .010, .003).translate(.071 * s, .72, .255));
      pon('barra', cinta([[.175 * s, .50, .16], [.10 * s, .485, .09], [.02 * s, .470, .085]], .045, V(0, .4, -1))); }
    en(null, mueve(0, .478, .095, -1.2), () => pon('metal', disco(.030, .018, 8, .024)));
    rotulo('rotulo_asiento', .115, .044, mueve(0, .4905, -.255, -1.45 + .10), (x, w, h) => era(x, w, h, '#202226', '#f1f2f4'), { px: 192 });
    rotulo('rotulo_respaldo', .10, .034, mueve(0, .845, .3445, -.23), (x, w, h) => era(x, w, h, '#f04e23', '#1b1c1f'), { px: 160 });
    for (const s of [-1, 1]) { en(null, mueve(.205 * s, .315, -.03), () => pon('metal', caja(.012, .10, .42, .003))); }
  });
}
asiento(PX, true); asiento(-PX, false);

// ================= PARTE TRASERA =================
en(null, mueve(0, .455, 1.22, -Math.PI / 2 + .10), () => {                 // llanta de refacción
  pon('plastico', new THREE.LatheGeometry([[.215, -.09], [.285, -.10], [.318, -.075], [.322, .075], [.285, .10], [.215, .09], [.205, .05]].map(p => new THREE.Vector2(...p)), 18).rotateX(Math.PI / 2));
  pon('barra', new THREE.LatheGeometry([[.206, .06], [.19, .03], [.185, -.04]].map(p => new THREE.Vector2(...p)).reverse(), 18).rotateX(Math.PI / 2)); pon('barra', disco(.05, .06, 10));
  for (let i = 0; i < 10; i++) en(null, mueve(0, 0, .03, 0, 0, i * Math.PI / 5), () => pon('barra', caja(.022, .16, .022, .005).translate(0, .115, 0)));
});
for (const s of [-1, 1]) pon('colores', cinta([[.30 * s, .40, 1.05], [.12 * s, .575, 1.16], [0, .56, 1.24], [0, .545, 1.52]], .03), s > 0 ? '#2fae4d' : '#d3261f');

// ================= FORRO (sale de la carrocería, volteado) =================
export function ponForro(f) { nodo = 'forro'; const a = [], b = []; for (let i = 0; i < f.alto.length; i++) (f.plas[i] ? b : a).push(...f.pos.slice(i * 9, i * 9 + 9)); for (const [m, p] of [['chapa', a], ['plastico', b]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); pon(m, g); } nodo = 'cabina'; }

// ---------- sombra ambiental por vértice (se guarda en COLOR_0) ----------
const UB = { volante: colum, palanca_cambios: mueve(...PIV.palanca_cambios), freno_mano: mueve(...PIV.freno_mano), ...Object.fromEntries(Object.entries(PED).map(([n, [dx]]) => [n, mueve(PX + dx, .575, -.90, .10)])) };
export function construye() {
  const todo = [], I = new THREE.Matrix4();
  for (const [n, ms] of Object.entries(nodos)) for (const d of Object.values(ms)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.applyMatrix4(UB[n] ?? I); d.w = g.attributes.position.array; for (const x of d.w) todo.push(x); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(todo, 3)); const bvh = new MeshBVH(g), R = 40, dirs = Array.from({ length: R }, (_, k) => { const y = 1 - 2 * (k + .5) / R, r = Math.sqrt(1 - y * y), f = k * 2.399963; return V(Math.cos(f) * r, y, Math.sin(f) * r); });
  const raiz = new THREE.Group(); raiz.name = 'fabia_cabina'; const cabina = new THREE.Group(); cabina.name = 'cabina'; raiz.add(cabina); const grupos = { cabina }; let tris = 0; const cuenta = {};
  const col = new THREE.Group(); col.name = 'columna'; colum.decompose(col.position, col.quaternion, col.scale); raiz.add(col);
  for (const n of Object.keys(nodos)) if (n === 'forro') { grupos.forro = new THREE.Group(); grupos.forro.name = 'forro'; raiz.add(grupos.forro); } else if (n !== 'cabina') { const o = grupos[n] = new THREE.Group(); o.name = n; if (n === 'volante') col.add(o); else { UB[n].decompose(o.position, o.quaternion, o.scale); const p = new THREE.Group(); p.name = 'base_' + n; p.position.copy(o.position); p.quaternion.copy(o.quaternion); o.position.set(0, 0, 0); o.quaternion.identity(); p.add(o); raiz.add(p); } }
  const ray = new THREE.Ray(), A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), N = V(0, 0, 0), P = V(0, 0, 0);
  for (const [n, ms] of Object.entries(nodos)) for (const [m, d] of Object.entries(ms)) {
    const col = new Float32Array(d.c);
    for (let i = 0; i < d.w.length; i += 9) {
      A.fromArray(d.w, i); B.fromArray(d.w, i + 3); C.fromArray(d.w, i + 6); N.copy(B).sub(A).cross(P.copy(C).sub(A)).normalize(); const G = A.clone().add(B).add(C).divideScalar(3);
      [A, B, C].forEach((v, k) => { P.copy(v).lerp(G, .12).addScaledVector(N, .003); let s = 0, t = 0; for (const D of dirs) { const c = D.dot(N); if (c < .05) continue; t += c; ray.set(P, D); const h = bvh.raycastFirst(ray, THREE.DoubleSide); s += c * (h ? Math.min(1, h.distance / .55) * .75 : 1); } const ao = .48 + .52 * (t ? s / t : 1); for (let q = 0; q < 3; q++) col[i + k * 3 + q] *= ao; });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.computeVertexNormals(); const c8 = new Uint8Array(d.p.length / 3 * 4); for (let i = 0; i < c8.length / 4; i++) { for (let q = 0; q < 3; q++) c8[i * 4 + q] = Math.round(col[i * 3 + q] * 255); c8[i * 4 + 3] = 255; } g.setAttribute('color', new THREE.BufferAttribute(c8, 4, true)); const o = new THREE.Mesh(mergeVertices(g, 1e-5), mats[m]); o.name = `${n}_${m}`; grupos[n].add(o); tris += d.p.length / 9; cuenta[n] = (cuenta[n] || 0) + d.p.length / 9;
  }
  for (const r of planos) { const t = new THREE.CanvasTexture(r.canvas); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial(r.luz ? { color: '#000000', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1, roughness: .3 } : { map: t, roughness: .8 }); m.name = r.nombre; const o = new THREE.Mesh(r.redondo ? new THREE.CircleGeometry(r.w / 2, 16) : new THREE.PlaneGeometry(r.w, r.h), m); o.name = r.nombre; r.m4.decompose(o.position, o.quaternion, o.scale); grupos[r.nodo].add(o); tris += 2; }
  const cam = new THREE.Object3D(); cam.name = 'camara_piloto'; cam.position.set(...OJO); cam.rotation.x = -.13; raiz.add(cam);
  raiz.userData = { triangulos: tris }; return { raiz, tris, cuenta };
}
