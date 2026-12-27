// Casco común de las cabinas: piso, pared de fuego, repisa, tablero base, pedales, puertas, jaula, asientos y zaga, ajustados al hueco de cada auto.
import * as THREE from 'three';
import { V, mats, pon, en, mueve, espejo, malla, loft, caja, tubo, placa, disco, cinta, rotulo, era, asiento, ponForro, libre, construye } from './base.js';
export const PX = -0.36;
export const itp = (x, t) => { x = Math.abs(x); const q = [...t].sort((a, b) => a[0] - b[0]); if (x <= q[0][0]) return q[0].slice(1); for (let i = 1; i < q.length; i++) if (x <= q[i][0]) { const k = (x - q[i - 1][0]) / (q[i][0] - q[i - 1][0]); return q[i].slice(1).map((v, j) => q[i - 1][j + 1] + k * (v - q[i - 1][j + 1])); } return q.at(-1).slice(1); };
export const texto = (t, f, c) => (x, w, h) => { x.fillStyle = f; x.fillRect(0, 0, w, h); x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * .84}px Arial`; x.fillText(t, w / 2, h * .54, w * .94); };
// O: borde del parabrisas [x, z, y]; perfil(x, frente, yFrente) -> [[z, y]...] de adelante hacia el piloto y abajo
export function tablero(O, XS, perfil, mat = 'tablero') {
  const P = XS.map(x => { const [z, y] = itp(x, O); return perfil(x, z + .02, y - .012).map(([a, b]) => V(x, b, Math.max(a, z + .02))); }); pon(mat, loft(P));
  for (const q of [P[0], P.at(-1)]) { const s = q[0].x > 0, t = []; for (let i = 1; i < q.length - 1; i++) s ? t.push(q[0], q[i], q[i + 1]) : t.push(q[0], q[i + 1], q[i]); pon(mat, malla(t)); }
}
export function casco({ piso = .215, O, T, puerta, dyT = 0, dyA = 0, dzA = 0, jaula = 'barra', atras = 'barra', ped = [-.105, 0, .105], yPed = .54, muro = 'barra', tunel = 'piso', rayos = 12, cinta: ct = '#e2402a', yAs = 0, rin = 'barra', zaga = true, travesano = true }) {
  const o = [...O].sort((a, b) => b[0] - a[0]), L = [...o.map(([x, z, y]) => [-x, z, y]), ...o.slice(0, -1).reverse()];
  pon('piso', loft([[-.76, -.62], [-.49, -1.05], [.49, -1.05], [.76, -.62]].map(([x, z]) => [V(x, piso, .62), V(x, piso, z)]), { inv: true }));
  if (zaga) pon('piso', loft([-1, 1].map(l => [V(.755 * l, piso, .62), V(.755 * l, piso + .12, .68), V(.755 * l, piso + .125, .86), V(.485 * l, piso + .13, .87), V(.485 * l, piso + .14, 1.52)])));
  pon(muro, loft([[-.74, -.62], [-.48, -1.04], [.48, -1.04], [.74, -.62]].map(([x, z]) => [V(x, piso - .01, z), V(x, T - .10, z)]), { inv: true }));
  pon('barra', loft([[-.695, -.62], [-.61, -.88], [-.46, -1.04], [.46, -1.04], [.61, -.88], [.695, -.62]].map(([x, z]) => [V(x, T - .10, z), V(x, T - .022, z)]), { inv: true }));
  pon('barra', loft([L.map(([x, z, y]) => V(x * .95, y - .035, z + .07)), L.map(([x, z, y]) => V(x, y - .004, z)), L.map(([x, z, y]) => V(x, y + .008, z - .030))]));   // con burlete hacia el cofre
  pon(tunel, loft([-1.03, -.60, -.20, .30, .64].map((z, i) => { const w = [.15, .135, .12, .115, .115][i], h = piso + [.19, .16, .125, .12, .12][i]; return [V(-w - .04, piso, z), V(-w, h - .03, z), V(-w + .03, h, z), V(w - .03, h, z), V(w, h - .03, z), V(w + .04, piso, z)]; })));
  const PED = { pedal_embrague: [ped[0], .052, .070], pedal_freno: [ped[1], .070, .070], pedal_acelerador: [ped[2], .046, .120] };
  libre(() => {for (const [n, [, w, h]] of Object.entries(PED)) en(n, new THREE.Matrix4(), () => { pon('barra', caja(.016, .22, .018, .004).translate(0, -.11, 0)); en(null, mueve(0, -.225, .012, -.25), () => { pon('metal', caja(w, h, .010, .003)); for (let i = -1; i < 2; i++) en(null, mueve(0, i * h * .28, .006), () => pon('plastico', caja(w * .82, h * .13, .006, .002))); }); }); });
  en(null, mueve(PX, yPed + .03, -.90), () => pon('plastico', caja(.30, .10, .10, .012)));
  espejo(() => { // puertas
    const S = [[-.78, .06], [-.62, .02], [.14, .02], [.26, .06]], f = (z, b) => puerta.map(([x, y], i) => V(-x, i < 2 ? piso + b + i * .06 : y, z));
    pon('panel', loft(S.map(([z, b]) => f(z, b)))); const c = f(.26, .06); pon('panel', malla(c.slice(1, -1).flatMap((p, i) => [c[0], c[i + 2], p])));
  });
  const HZ = .44, h = y => y > .8 ? y + dyT : y, a = y => y > .84 ? y + dyA : y;
  pon(atras, tubo([[-.700, piso, HZ], [-.700, .80, HZ], [-.640, h(1.06), HZ], [-.565, h(1.235), HZ], [-.48, h(1.300), HZ], [.48, h(1.300), HZ], [.565, h(1.235), HZ], [.640, h(1.06), HZ], [.700, .80, HZ], [.700, piso, HZ]], .021));
  const A = V(-.552, a(1.165), -.350 + dzA);
  espejo(() => {
    pon(jaula, tubo([[-.560, h(1.255), HZ], [-.550, h(1.265), .05], [-.520, a(1.240), -.185 + dzA], A, [-.585, a(1.075), -.560 + dzA], [-.630, a(.925), -.785 + dzA], [-.650, Math.min(a(.845), T - .05), -.820 + dzA], [-.680, .58, -.745], [-.690, piso, -.68]], .022));
    pon(jaula, tubo([A, [-.612, a(1.010), -.430 + dzA], [-.665, a(.850), -.530 + dzA], [-.690, .58, -.61]], .0195)); const q = [A.clone(), V(-.578, a(1.095), -.515 + dzA), V(-.590, a(1.075), -.400 + dzA)]; pon(jaula, malla([...q, q[0], q[2], q[1]]));
    pon(atras, tubo([[-.50, h(1.290), HZ], [-.55, .80, .98], [-.46, piso + .16, 1.42]], .020)); pon(atras, tubo([[-.46, h(1.290), HZ + .01], [0, .98, .72], [.50, .60, 1.00]], .018));
    pon(jaula, tubo([[-.700, .30, -.60], [-.698, .60, .40]], .021)); pon(jaula, tubo([[-.690, .58, -.66], [-.698, .28, .38]], .021));
  });
  if (travesano) pon(jaula, tubo([[-.515, a(1.240), -.185], [.515, a(1.240), -.185]], .019)); if (travesano) { pon(jaula, tubo([[-.48, h(1.288), HZ - .02], [.48, h(1.252), -.13]], .016)); pon(jaula, tubo([[.48, h(1.288), HZ - .02], [-.48, h(1.252), -.13]], .016)); } pon(atras, tubo([[-.68, .82, HZ + .03], [.68, .82, HZ + .03]], .019));
  if (zaga) {
  // zaga: sin referencia, genérica
  en(null, mueve(0, piso + .26, .84), () => pon('panel', caja(.94, .26, .10, .015)));
  en(null, mueve(0, piso + .235, 1.19, -Math.PI / 2 + .06), () => { pon('plastico', new THREE.LatheGeometry([[.215, -.09], [.285, -.10], [.312, -.075], [.316, .075], [.285, .10], [.215, .09], [.205, .05]].map(p => new THREE.Vector2(...p)), 18).rotateX(Math.PI / 2)); pon(rin, new THREE.LatheGeometry([[.212, .085], [.198, .070], [.188, .02], [.185, -.04]].map(p => new THREE.Vector2(...p)).reverse(), 18).rotateX(Math.PI / 2)); pon(rin, disco(.050, .055, 10)); for (let i = 0; i < rayos; i++) en(null, mueve(0, 0, .035, 0, 0, i * 2 * Math.PI / rayos), () => pon(rin, caja(.020, .16, .022, .004).translate(0, .115, 0))); });
  pon('colores', cinta([[0, piso + .155, .88], [0, piso + .340, .93], [0, piso + .350, 1.19], [0, piso + .335, 1.44], [0, piso + .18, 1.49]], .036), ct);
  }
  return Object.fromEntries(Object.entries(PED).map(([n, [dx]]) => [n, mueve(PX + dx, yPed, -.90, .10)]));
}
export function asientos({ y = 0, fondo = '#25272c', letra = '#f4f5f7', resp = null, marca = 'ERA', arnes = null } = {}) {
  const e = (a, b) => (x, w, h) => era(x, w, h, a, b), hombro = () => { for (const s of [-1, 1]) en(null, mueve(.2105 * s, 1.105, .262, 0, Math.PI / 2 * s), () => rotulo('rotulo_cabecera', .075, .028, new THREE.Matrix4(), e(letra, fondo), { px: 128 })); };
  for (const s of [1, -1]) asiento(PX * s, { y, arnes, vivo: false, extra: hombro, frente: e(letra, fondo), respaldo: resp ?? e(letra, fondo) });
}
export function columna(cv, inc = -22) {
  const m = mueve(...cv, inc * Math.PI / 180);
  en(null, m, () => { en(null, mueve(0, 0, -.35), () => pon('metal', disco(.019, .270, 10))); for (let i = 0; i < 6; i++) en(null, mueve(0, -.004, -.175 - i * .013), () => pon('plastico', new THREE.TorusGeometry(.029, .005, 5, 10))); }); return m;
}
export const aro = (r = .165, g = .017, marcas = [], c = '#f2b81c') => { pon('tela', new THREE.TorusGeometry(r, g, 8, 32)); for (const [f, a] of marcas) pon('colores', new THREE.TorusGeometry(r, g + .0007, 8, 2, a).rotateZ(f - a / 2), c); };
export const qr = (c = '#d9a21b') => { pon('colores', new THREE.LatheGeometry([[.022, -.028], [.055, -.040], [.055, -.052], [.038, -.068], [.022, -.072]].map(p => new THREE.Vector2(...p)).reverse(), 16).rotateX(Math.PI / 2), c); en(null, mueve(0, 0, -.034), () => pon('barra', disco(.026, .026, 10))); };
export const boton = (x, y, z, r, c, aroC = null) => en(null, mueve(x, y, z), () => { pon(aroC ? 'colores' : 'barra', disco(r, .003, 9), aroC ?? undefined); en(null, mueve(0, 0, .003), () => pon('colores', disco(r * .68, .004, 9, r * .58), c)); });
export const palanca = (n, pts, r, empuna) => en(n, new THREE.Matrix4(), () => { pon('barra', tubo(pts, r, 8)); empuna(); });
export const bases = (L) => { for (const [x, y, z] of L) for (const s of [-1, 1]) en(null, mueve(x + .026 * s, y - .02, z, 0, Math.PI / 2), () => pon('metal', placa([[-.065, -.012], [.065, -.012], [.022, .048], [-.022, .048]], .004))); };
export const letreroPuerta = (x, y, z, w, c, f) => { for (const l of [-1, 1]) en(null, mueve(x * l, y, z, 0, -Math.PI / 2 * l, 0), () => rotulo('rotulo_puerta', w, w * .2, new THREE.Matrix4(), texto('ERAGAMES', f, c))); };
export const corrediza = (dy = 0) => espejo(() => { pon('metal', tubo([[-.680, .945 + dy, -.42], [-.685, .945 + dy, -.02], [-.645, 1.070 + dy, -.02], [-.625, 1.070 + dy, -.33], [-.680, .945 + dy, -.42]], .0045, 5)); pon('metal', tubo([[-.685, .945 + dy, -.24], [-.637, 1.070 + dy, -.20]], .0038, 5)); });
export const fin = (forro, UB, colum, ojo, nombre, PIV, mirada = -.14) => { ponForro(forro); return construye({ UB: { volante: colum, palanca_cambios: mueve(...PIV.palanca_cambios), freno_mano: mueve(...PIV.freno_mano), ...UB }, colum, ojo, nombre, mirada }); };
