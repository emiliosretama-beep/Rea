// Cabinas de Rally Legend: mismo casco que las modernas, encogido a cada auto, con tablero de relojes de aguja.
import * as THREE from 'three';
import { V, mats, pon, en, mueve, espejo, malla, loft, caja, tubo, placa, disco, cinta, rotulo, era } from './base.js';
import { itp, texto, tablero, casco, asientos, columna, aro, boton, palanca, bases, fin } from './casco.js';
const TAU = Math.PI * 2;
// relojes: [x, y, r, tipo, max, rojo desde]; se pintan todos en una sola textura y encima llevan aro
function cara(x, cx, cy, r, tipo, max, rojo) {
  x.fillStyle = '#0c0d0f'; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); const a0 = Math.PI * .75, b = Math.PI * 1.5; x.lineCap = 'butt';
  if (rojo < max) { x.strokeStyle = '#e0322b'; x.lineWidth = r * .10; x.beginPath(); x.arc(cx, cy, r * .86, a0 + b * rojo / max, a0 + b); x.stroke(); }
  for (let i = 0; i <= max; i++) { const a = a0 + b * i / max, g = r > 40; x.strokeStyle = '#f2f3ee'; x.lineWidth = r * .045; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * .74, cy + Math.sin(a) * r * .74); x.lineTo(cx + Math.cos(a) * r * .92, cy + Math.sin(a) * r * .92); x.stroke(); if (g && !(tipo === 'km/h' && i % 2)) { x.fillStyle = '#f2f3ee'; x.font = `700 ${r * .23}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tipo === 'km/h' ? i * 20 : i, cx + Math.cos(a) * r * .56, cy + Math.sin(a) * r * .56); } }
  x.fillStyle = '#aeb2b5'; x.font = `700 ${r * .20}px Arial`; x.textAlign = 'center'; x.fillText(tipo, cx, cy + r * .50);
  if (r <= 40 || !['RPM', 'km/h'].includes(tipo)) { const a = a0 + b * .45; x.strokeStyle = '#f0a02a'; x.lineWidth = r * .07; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r * .72, cy + Math.sin(a) * r * .72); x.stroke(); x.fillStyle = '#222'; x.beginPath(); x.arc(cx, cy, r * .12, 0, TAU); x.fill(); }
}
export function leyenda(c) {
  const { esc: [sx, sy, sz, dz], piso, O, T, puerta, PX, OJO, cv, inc = -20, colores: k = {}, relojes, zd, wP, hP, cP, tilt = -.16 } = c;
  for (const [n, v] of Object.entries(k)) mats[n].color.set(v);
  const y0 = .21, M = new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(0, piso - y0 * sy, dz), iy = y => (y - piso) / sy + y0, iz = z => (z - dz) / sz;
  let UB; en(null, M, () => { UB = casco({ piso: y0, O: O.map(([x, z, y]) => [x / sx, iz(z), iy(y)]), T: iy(T), puerta: puerta.map(([x, y], i) => [x / sx, i < 2 ? y : iy(y)]), cinta: c.cinta ?? '#c62828', rayos: 5, rin: 'metal', zaga: c.zaga ?? false, dyT: c.dyT ?? 0, dyA: c.dyA ?? 0, dzA: c.dzA ?? 0, jaula: c.jaula ?? 'metal', atras: c.jaula ?? 'metal', muro: 'barra', tunel: c.tunel ?? 'panel', yPed: .52, travesano: false }); });
  for (const n in UB) { const p = new THREE.Vector3().setFromMatrixPosition(UB[n]).applyMatrix4(M); UB[n] = mueve(p.x + (PX + .36 * sx), p.y, p.z, .10); }
  // pared detrás de los asientos (motor o depósito)
  const zw = c.zw, ym = c.yw; pon('panel', loft([-1, -.7, .7, 1].map(l => [V(.70 * sx * l, piso, zw + .02), V(.70 * sx * l, ym - .10, zw + .06), V(.66 * sx * l, ym, zw + .12), V(.62 * sx * l, ym, zw + .30)]), {})); pon('panel', loft([-1, -.7, .7, 1].map(l => [V(.70 * sx * l, piso, zw + .02), V(.70 * sx * l, ym - .10, zw + .06), V(.66 * sx * l, ym, zw + .12), V(.62 * sx * l, ym, zw + .30)]), { inv: true }));
  const w = O.at(-1)[0] - .03; c.tab(O, w, T, zd);
  // tablero de relojes
  en(null, mueve(cP[0], cP[1], zd + .006, tilt), () => {
    pon('plastico', caja(wP + .02, hP + .016, .012, .005));
    rotulo('pantalla_tablero', wP, hP, mueve(0, 0, .0066), (x, W, H) => { x.fillStyle = c.fondo ?? '#1b1c1f'; x.fillRect(0, 0, W, H); const e = W / wP; for (const [a, b, r, t, m, ro] of relojes) cara(x, W / 2 + a * e, H / 2 - b * e, r * e, t, m, ro); c.pinta?.(x, W, H, e); }, { px: 1024, luz: .55, rugoso: .7 });
    for (const [a, b, r] of relojes) en(null, mueve(a, b, .008), () => pon(c.aroReloj ?? 'metal', new THREE.TorusGeometry(r, Math.max(.0022, r * .06), 5, 20)));
  });
  const giro = mueve(cP[0], cP[1], zd + .006, tilt);
  for (const [a, b, r, t] of relojes) if (t === 'RPM' || t === 'km/h') { const n = t === 'RPM' ? 'aguja_rpm' : 'aguja_velocidad'; en(n, new THREE.Matrix4(), () => { pon('colores', malla([V(-r * .05, -r * .16, 0), V(r * .05, -r * .16, 0), V(0, r * .80, 0)]), '#f0641e'); en(null, mueve(0, 0, .0012), () => pon('plastico', disco(r * .12, .003, 10))); }); UB[n] = giro.clone().multiply(mueve(a, b, .0125, 0, 0, Math.PI * .75)); }
  const colum = columna(cv, inc);
  en('volante', new THREE.Matrix4(), () => { const R = c.R ?? .172; aro(R, .0145, c.marcas ?? [[Math.PI / 2, .10]], '#e8e4d8');
    for (const a of [0, Math.PI, -Math.PI / 2]) en(null, mueve(0, 0, -.020, 0, 0, a), () => { pon(c.rayo ?? 'metal', placa([[.030, -.022], [R - .006, -.015], [R - .006, .015], [.030, .022]], .006, .001)); for (const q of [.075, .105, .133]) en(null, mueve(q, 0, .0035), () => pon('plastico', disco(.0075 - q * .02, .001, 8))); });
    en(null, mueve(0, 0, -.022), () => pon(c.rayo ?? 'metal', disco(.050, .008, 14))); en(null, mueve(0, 0, -.014), () => pon('plastico', disco(.030, .016, 14))); rotulo('emblema', .042, .021, mueve(0, 0, .0026), (x, W, H) => era(x, W, H, '#f4f5f7', c.boton ?? '#c62828'), { px: 128 }); });
  c.extra?.({ PX, T, zd });
  const [xp, zp] = c.pal, PIV = { palanca_cambios: [xp, piso + .125, zp], freno_mano: [xp + .115, piso + .125, zp + .14] }; bases(Object.values(PIV));
  palanca('palanca_cambios', [[0, 0, 0], [-.004, .13, .012], [-.008, .24, .020]], .0095, () => en(null, mueve(-.008, .262, .021), () => pon('plastico', new THREE.SphereGeometry(.026, 10, 7))));
  palanca('freno_mano', [[0, 0, 0], [.002, .12, .008], [.006, .25, .014]], .0115, () => pon('colores', tubo([[.0055, .235, .0135], [.009, .34, .018]], .0155, 10), '#d63a30'));
  en(null, M, () => asientos({ fondo: '#1b1c1f', letra: '#f4f5f7', resp: (x, W, H) => era(x, W, H, '#f4f5f7', c.asiento ?? '#c62828') }));
  if (c.puertaColor) espejo(() => en(null, mueve(-puerta[2][0] - .012, piso + .36, .02, 0, Math.PI / 2), () => pon('colores', caja(.62, .20, .020, .008), c.puertaColor)));
  return f => fin(f, UB, colum, OJO, c.nombre, PIV, c.mirada ?? -.14);
}
// tablero recto con repisa
export const recto = (al = .20, caida = .02) => (O, w, T, zd) => tablero(O, [-w, -w * .97, -w * .8, -w * .4, 0, w * .4, w * .8, w * .97, w], (x, f, y) => { const e = Math.abs(x) > w * .9 ? .014 : 0; return [[f, y], [Math.min(f + .10, zd - .04), T - e], [zd - .022, T - e], [zd + .004, T - caida - e], [zd, T - al], [zd - .05, T - al - .03], [zd - .24, T - al - .035]]; });
export const visera = (cx, w, y, zd, h = .03, fondo = .09) => { const m = (W, t, b, z) => [[-W, b], [-W, t - .022], [-W * .9, t], [W * .9, t], [W, t - .022], [W, b]].map(([a, q]) => V(cx + a, q, z)); pon('tablero', loft([m(w, y, y - .05, zd - .05), m(w, y + h * .2, y - .05, zd + fondo), m(w - .014, y + h * .2 - .014, y - .05, zd + fondo), m(w - .020, y - .016, y - .05, zd)], {})); };
export const digito = (x, y, z, w, t, c = '#ff3b1f', rx = -.16) => en(null, mueve(x, y, z, rx), () => { pon('plastico', caja(w, w * .42, .03, .004)); rotulo('rotulo_digital_' + t.replace('.', '_'), w * .86, w * .28, mueve(0, 0, .0156), texto(t, '#120504', c), { px: 128, luz: 1 }); });
export const teclas = (cx, cy, z, nx, ny, dx, dy, r, cs, rx = -.16) => en(null, mueve(cx, cy, z, rx), () => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) boton((i - (nx - 1) / 2) * dx, ((ny - 1) / 2 - j) * dy, 0, r, '#26282c', cs[(j * nx + i) % cs.length]); });
export { mats, pon, en, mueve, espejo, caja, tubo, placa, disco, rotulo, texto, V, loft, boton };
