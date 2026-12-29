// Herramientas comunes de las cabinas low-poly: formas, materiales, asiento, forro, sombra ambiental y armado.
// 1 unidad = 1 m, Y arriba, frente -Z, piloto a la izquierda (-X).
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const MAT = {
  tela: ['#2a2c31', 0, .95], tablero: ['#34363c', 0, .9], plastico: ['#17181b', 0, .55], carbono: ['#33363c', .1, .45],
  metal: ['#b9bec4', .55, .38], chapa: ['#a3a9af', .1, .6], piso: ['#7d838a', .4, .5], vivo: ['#e9eaec', 0, .6],
  panel: ['#4b4e53', 0, .9], amarillo: ['#f2b81c', 0, .5], colores: ['#ffffff', 0, .4], barra: ['#232529', .05, .7],
};
export const mats = Object.fromEntries(Object.entries(MAT).map(([n, [c, m, r]]) => [n, Object.assign(new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: r, vertexColors: true }), { name: n })]));
mats.chapa.emissive.set('#202326'); mats.tela.emissive.set('#050506'); // un mínimo de luz propia: bajo techo no llega la del cielo

// ---------- acumulador: nodo -> material -> triángulos ----------
const nodos = {}; let nodo = 'cabina', M4 = new THREE.Matrix4();
export function pon(mat, geo, color) {
  let g = geo.index ? geo.toNonIndexed() : geo; g = g.clone().applyMatrix4(M4);
  const p = Array.from(g.attributes.position.array); if (M4.determinant() < 0) for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]];
  const d = (nodos[nodo] ??= {})[mat] ??= { p: [], c: [] }, c = new THREE.Color(color || '#ffffff');
  for (const x of p) d.p.push(x); for (let i = 0; i < p.length / 3; i++) d.c.push(c.r, c.g, c.b);
}
export function en(n, m, f) { const a = nodo, b = M4; nodo = n ?? a; M4 = m ? b.clone().multiply(m) : b; f(); nodo = a; M4 = b; }
export function libre(f) { const b = M4; M4 = new THREE.Matrix4(); f(); M4 = b; }
export const mueve = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, 1, 1));
export function espejo(f) { f(); en(null, new THREE.Matrix4().makeScale(-1, 1, 1), f); }

// ---------- formas ----------
export function malla(tris) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flatMap(v => [v.x, v.y, v.z]), 3)); return g; }
export function loft(secs, { cerrado = false, tapas = false, inv = false } = {}) {
  const t = [], n = secs[0].length, q = (a, b, c, d) => inv ? t.push(a, c, b, a, d, c) : t.push(a, b, c, a, c, d);
  for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < (cerrado ? n : n - 1); j++) { const k = (j + 1) % n; q(secs[i][j], secs[i][k], secs[i + 1][k], secs[i + 1][j]); }
  if (tapas) for (const [s, r] of [[secs[0], true], [secs.at(-1), false]]) {
    const u = s[1].clone().sub(s[0]).normalize(), w = V(0, 0, 0); for (let i = 0; i < n; i++) w.add(s[i].clone().cross(s[(i + 1) % n])); w.normalize(); const v = w.clone().cross(u);
    for (const f of THREE.ShapeUtils.triangulateShape(s.map(p => new THREE.Vector2(p.dot(u), p.dot(v))), [])) { const [a, b, c] = f.map(i => s[i]); (r !== inv) ? t.push(a, c, b) : t.push(a, b, c); }
  }
  return malla(t);
}
export function caja(w, h, d, b = .006) { // caja con aristas matadas
  const x = w / 2, y = h / 2, z = d / 2, r = Math.min(b, x * .9, y * .9, z * .9), f = (a, c) => [V(-a + r, -c, 0), V(a - r, -c, 0), V(a, -c + r, 0), V(a, c - r, 0), V(a - r, c, 0), V(-a + r, c, 0), V(-a, c - r, 0), V(-a, -c + r, 0)];
  const s = (e, zz) => f(x - e, y - e).map(p => p.setZ(zz)); return loft([s(r, -z), s(0, -z + r), s(0, z - r), s(r, z)], { cerrado: true, tapas: true });
}
export function tubo(pts, r, n = 8) {
  pts = pts.map(p => p.isVector3 ? p : V(...p)); const secs = []; let u = null;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)], d1 = pts[i].clone().sub(a).normalize(), d2 = b.clone().sub(pts[i]).normalize(), t = d1.clone().add(d2).normalize();
    u = (u ?? (Math.abs(t.y) > .9 ? V(1, 0, 0) : V(0, 1, 0))).clone(); u.sub(t.clone().multiplyScalar(u.dot(t))).normalize(); const w = t.clone().cross(u);
    const c = i && i < pts.length - 1 ? 1 / Math.max(.6, Math.sqrt((1 + d1.dot(d2)) / 2)) : 1;
    secs.push(Array.from({ length: n }, (_, k) => { const f = k / n * 2 * Math.PI + Math.PI / n; return pts[i].clone().addScaledVector(u, Math.cos(f) * r * c).addScaledVector(w, Math.sin(f) * r * c); }));
  }
  return loft(secs, { cerrado: true, tapas: true });
}
export function placa(pts, h, b = 0) { // polígono en XY con grosor h hacia +Z
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, { depth: h - b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 4 });
}
export const disco = (r, h, n = 12, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n).rotateX(Math.PI / 2).translate(0, 0, h / 2); // eje +Z
export function cinta(pts, ancho, lado = V(1, 0, 0), g = .004) { // correa plana
  pts = pts.map(p => V(...p)); return loft(pts.map((p, i) => { const t = (pts[i + 1] ?? p).clone().sub(pts[i - 1] ?? p).normalize(), l = lado.clone().sub(t.clone().multiplyScalar(lado.dot(t))).normalize().multiplyScalar(ancho / 2), n = t.clone().cross(l).normalize().multiplyScalar(g / 2); return [p.clone().sub(l).sub(n), p.clone().add(l).sub(n), p.clone().add(l).add(n), p.clone().sub(l).add(n)]; }), { cerrado: true, tapas: true });
}

// ---------- rótulos y pantallas (texturas) ----------
const planos = []; // {nombre, nodo, m4, w, h, canvas, luz}
export function rotulo(nombre, w, h, m, dibuja, { px = 256, luz = 0, redondo = false, rugoso = .3 } = {}) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const x = c.getContext('2d'); dibuja(x, c.width, c.height);
  planos.push({ nombre, nodo, m4: M4.clone().multiply(m), w, h, canvas: c, luz, redondo, rugoso });
}
export const era = (x, w, h, a = '#f4f5f7', fondo = '#202226') => { x.fillStyle = fondo; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * .78}px Arial`; x.fillStyle = a; x.fillText('ERA', w / 2, h * .54, w * .9); };

// ================= ASIENTOS =================
export function asiento(cx, { y = 0, vivo = true, frente = null, respaldo = null, extra = null, arnes = null } = {}) {
  en(null, mueve(cx, y, 0), () => {
    // sección en U: ancho interior w, alto del costado h, grosor g; o = origen, a = hacia arriba del cojín
    const U = (o, a, w, W, h, g) => [[-W, -g], [W, -g], [W + .012, h * .7], [W - .012, h], [w + .012, h * .92], [w, .018], [0, 0], [-w, .018], [-w - .012, h * .92], [-W + .012, h], [-W - .012, h * .7]].map(([x, y]) => V(x, o[1] + a[1] * y, o[2] + a[2] * y));
    const n = (y, z) => { const l = Math.hypot(y, z); return [0, y / l, z / l]; };
    const coj = [[[0, .455, -.335], n(1, -.9), .135, .185, .05, .05], [[0, .475, -.30], n(1, -.25), .145, .200, .085, .07], [[0, .450, -.12], n(1, .05), .150, .215, .125, .09], [[0, .405, .10], n(1, .15), .150, .222, .185, .09], [[0, .395, .20], n(1, -.5), .150, .222, .200, .09]].map(s => U(...s));
    pon('tela', loft(coj, { cerrado: true, tapas: true }));
    const resp = [[[0, .40, .205], n(.35, -1), .145, .220, .20, .07], [[0, .60, .275], n(.25, -1), .155, .232, .19, .07], [[0, .80, .335], n(.22, -1), .175, .250, .135, .06], [[0, .925, .370], n(.18, -1), .170, .245, .110, .06], [[0, 1.0, .388], n(.15, -1), .120, .185, .055, .05]].map(s => U(...s));
    pon('tela', loft(resp, { cerrado: true, tapas: true }));
    const cab = [[[0, .985, .385], n(.1, -1), .115, .175, .06, .045], [[0, 1.045, .392], n(.05, -1), .125, .195, .21, .045], [[0, 1.135, .398], n(0, -1), .125, .195, .225, .045], [[0, 1.190, .398], n(-.1, -1), .110, .170, .10, .035]].map(s => U(...s));
    pon('tela', loft(cab, { cerrado: true, tapas: true }));
    if (vivo) for (const l of [3, 9]) { pon('vivo', tubo(coj.slice(1).map(s => s[l].clone().add(V(0, .002, -.001))), .0036, 5)); pon('vivo', tubo(resp.slice(0, 4).map(s => s[l].clone().add(V(0, .001, -.003))), .0036, 5)); }
    if (vivo) pon('vivo', tubo([5, 7].flatMap(i => [coj[1][i].clone().add(V(0, .003, 0))]), .003, 5));
    for (const s of [-1, 1]) { en(null, mueve(.062 * s, .945, .368 - .045, -.16), () => pon('plastico', caja(.052, .075, .06, .010))); // paso del cinturón
      pon(arnes ? 'colores' : 'barra', cinta([[.062 * s, .955, .30], [.075 * s, .85, .295], [.070 * s, .70, .255], [.045 * s, .55, .195], [.012 * s, .475, .115]], .048), arnes ?? undefined);
      pon(arnes ? 'colores' : 'barra', cinta([[.062 * s, .955, .30], [.062 * s, .97, .36], [.07 * s, .86, .47]], .048), arnes ?? undefined); pon('metal', caja(.056, .03, .010, .003).translate(.071 * s, .72, .255));
      pon(arnes ? 'colores' : 'barra', cinta([[.175 * s, .50, .16], [.10 * s, .485, .09], [.02 * s, .470, .085]], .045, V(0, .4, -1)), arnes ?? undefined); }
    en(null, mueve(0, .478, .095, -1.2), () => pon('metal', disco(.030, .018, 8, .024)));
    rotulo('rotulo_asiento', .115, .044, mueve(0, .4905, -.255, -1.45 + .10), frente ?? ((x, w, h) => era(x, w, h, '#202226', '#f1f2f4')), { px: 192 });
    rotulo('rotulo_respaldo', .10, .034, mueve(0, .845, .3445, -.23), respaldo ?? ((x, w, h) => era(x, w, h, '#f04e23', '#1b1c1f')), { px: 160 });
    extra?.();
    for (const s of [-1, 1]) { en(null, mueve(.205 * s, .315, -.03), () => pon('metal', caja(.012, .10, .42, .003))); }
  });
}
// ================= FORRO (sale de la carrocería, volteado) =================
export function ponForro(f) { nodo = 'forro'; const a = [], b = []; for (let i = 0; i < f.alto.length; i++) (f.plas[i] ? b : a).push(...f.pos.slice(i * 9, i * 9 + 9)); for (const [m, p] of [['chapa', a], ['plastico', b]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); pon(m, g); } nodo = 'cabina'; }

// ---------- sombra ambiental por vértice (se guarda en COLOR_0) ----------
export function construye({ UB, colum, ojo, nombre, mirada = -.13 }) {
  const todo = [], I = new THREE.Matrix4();
  for (const [n, ms] of Object.entries(nodos)) for (const d of Object.values(ms)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.applyMatrix4(UB[n] ?? I); d.w = g.attributes.position.array; for (const x of d.w) todo.push(x); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(todo, 3)); const bvh = new MeshBVH(g), R = 40, dirs = Array.from({ length: R }, (_, k) => { const y = 1 - 2 * (k + .5) / R, r = Math.sqrt(1 - y * y), f = k * 2.399963; return V(Math.cos(f) * r, y, Math.sin(f) * r); });
  const raiz = new THREE.Group(); raiz.name = nombre; const cabina = new THREE.Group(); cabina.name = 'cabina'; raiz.add(cabina); const grupos = { cabina }; let tris = 0; const cuenta = {};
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
  for (const r of planos) { const t = new THREE.CanvasTexture(r.canvas); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial(r.luz ? { color: '#000000', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1, roughness: r.rugoso } : { map: t, roughness: .8 }); m.name = r.nombre; const o = new THREE.Mesh(r.redondo ? new THREE.CircleGeometry(r.w / 2, 16) : new THREE.PlaneGeometry(r.w, r.h), m); o.name = r.nombre; r.m4.decompose(o.position, o.quaternion, o.scale); grupos[r.nodo].add(o); tris += 2; }
  const cam = new THREE.Object3D(); cam.name = 'camara_piloto'; cam.position.set(...ojo); cam.rotation.x = mirada; raiz.add(cam);
  raiz.userData = { triangulos: tris }; return { raiz, tris, cuenta };
}
