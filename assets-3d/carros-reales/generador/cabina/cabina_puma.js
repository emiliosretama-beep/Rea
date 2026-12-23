// Cabina del Ford Puma Rally1. Referencia: cámaras a bordo (videos oktLiPxv3jc, pupKbBESd6Y, HN34sYb1WI0, fmSkwItgJyQ).
import * as THREE from 'three';
import { V, mats, pon, en, mueve, espejo, malla, loft, caja, tubo, placa, disco, cinta, rotulo, era } from './base.js';
import { PX, itp, texto, tablero, casco, asientos, columna, aro, qr, boton, palanca, bases, letreroPuerta, corrediza, fin } from './casco.js';

const OJO = [PX, 1.08, .12], MOR = '#6a55b5', O = [[0, -1.125, .929], [.36, -1.115, .923], [.60, -1.070, .900], [.70, -.86, .885], [.735, -.64, .880]], T = .885;
mats.tablero.color.set('#4a4d52'); mats.panel.color.set('#50545a'); mats.piso.color.set('#6f64a4'); mats.piso.metalness = .1; mats.chapa.color.set('#4b4e54'); mats.tela.color.set('#222428');
const UB = casco({ piso: .205, O, T, puerta: [[.80, 0], [.79, 0], [.775, .55], [.758, .74], [.728, .815], [.708, .855], [.702, .874]], rayos: 13, ct: '#e8791a', rin: 'vivo' });
// tablero liso con joroba frente al piloto y labio ancho que se adelgaza hacia el copiloto
tablero(O, [-.708, -.66, -.56, -.46, -.36, -.24, -.12, .02, .20, .40, .58, .66, .708], (x, f, y) => { const j = x > -.60 && x < -.10 ? Math.cos((x + .36) / .26 * Math.PI / 2) : 0, b = j > 0 ? j : 0, e = Math.abs(x) > .64 ? .02 : 0, l = .040 + .045 * Math.max(0, 1 - Math.abs(x - .28) / .40); return [[f, y], [f + .12, T - e], [-.72, T - e + b * .012], [-.60, T - .012 - e + b * .012], [-.580, T - .034 - e], [-.594, T - .034 - l * .5 - e], [-.63, T - .036 - l - e], [-.90, .79 - e]]; });
pon('carbono', loft([[.08, .012], [.20, .040], [.36, .052], [.52, .038], [.62, .010]].map(([x, h]) => [V(x, .846, -.577), V(x, .846 - h * .5, -.570), V(x, .846 - h, -.590)])));   // rebaje curvo del copiloto
const CV = [PX, .795, -.42], colum = columna(CV);
en('volante', new THREE.Matrix4(), () => {
  aro(.165, .0172); const P = [[-.106, .058], [-.086, .070], [-.052, .046], [.052, .046], [.086, .070], [.106, .058], [.100, .010], [.078, -.034], [.046, -.052], [-.046, -.052], [-.078, -.034], [-.100, .010]];
  en(null, mueve(0, 0, -.010), () => pon('plastico', placa(P.toReversed(), .024, .004)));
  for (const l of [-1, 1]) { en(null, mueve(0, 0, -.020), () => pon('barra', placa([[.080, .030], [.156, .034], [.158, .002], [.082, -.008]].map(([x, y]) => [x * l, y]), .014, .003))); en(null, mueve(0, 0, -.020), () => pon('barra', placa([[.030, -.046], [.062, -.038], [.104, -.118], [.076, -.138]].map(([x, y]) => [x * l, y]), .014, .003))); boton(.088 * l, .055, .014, .012, '#2b2d31'); }
  for (const [x, y, c] of [[-.080, .028, '3fb0c8'], [-.060, .012, 'e0322b'], [-.078, -.004, '8a4fd0'], [-.050, -.012, 'f1f2f4'], [-.020, -.014, '3fae4b'], [.012, -.014, 'f1f2f4'], [.044, -.012, '3fae4b'], [.078, -.004, '2f7de1'], [.060, .012, 'f1f2f4'], [.080, .028, '6fdc3a']]) boton(x, y, .014, .0082, '#' + c);
  for (const [x, c] of [[-.046, '#c93a34'], [0, '#d9a21b'], [.046, '#2f7de1']]) en(null, mueve(x, -.036, .014), () => { pon('colores', disco(.0125, .012, 10, .0105), c); en(null, mueve(0, .005, .0125), () => pon('vivo', caja(.002, .009, .001, .0003))); });
  rotulo('emblema', .062, .015, mueve(0, .036, .0146), (x, w, h) => era(x, w, h, '#f4f5f7', '#17181b'), { px: 160 }); en(null, mueve(0, .014, .014), () => pon('metal', caja(.030, .016, .003, .001))); qr();
});
en(null, mueve(PX, .868, -.545, -.24), () => { // pantalla sobre la columna, con hilera de luces
  pon('plastico', loft([[-.014, .070, .046], [.012, .076, .050], [.016, .070, .044]].map(([z, w, h]) => [[-w, -h], [w, -h], [w + .006, h * .2], [w * .9, h], [-w * .9, h], [-w - .006, h * .2]].map(([x, y]) => V(x, y, z))), { cerrado: true, tapas: true })); for (let i = -4; i < 5; i++) en(null, mueve(i * .013, .041, .016), () => pon('colores', disco(.0036, .003, 6), Math.abs(i) > 2 ? '#e0322b' : Math.abs(i) > 0 ? '#e6d42e' : '#3fae4b'));
  rotulo('pantalla_tablero', .116, .066, mueve(0, -.006, .0166), (x, w, h) => { const b = (a, l, c) => { x.fillStyle = c; x.fillRect(w * a, 0, w * l, h); }; b(0, 1, '#0a0d14'); b(0, .14, '#28c95a'); b(.14, .10, '#d9e021'); b(.76, .10, '#d9e021'); b(.86, .14, '#28c95a'); b(.24, .52, '#10131c'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * .56}px Arial`; x.fillText('N', w / 2, h * .36); x.font = `700 ${h * .14}px Arial`; x.fillText('-0.1  P  -0.1', w / 2, h * .74); x.fillText('0 km/h', w / 2, h * .90); }, { px: 384, luz: 1, rugoso: .8 });
});
en(null, mueve(PX, .815, -.575), () => pon('metal', caja(.05, .06, .03, .004)));
const tv = (p, r = .017) => pon('colores', tubo(p, r, 8), MOR); tv([[-.70, .755, -.76], [.70, .755, -.76]], .022); tv([[-.30, .80, -.66], [.02, .70, -.74], [.24, .755, -.76]]); tv([[-.18, .755, -.76], [-.14, .48, -.86]], .014); tv([[.30, .755, -.76], [.44, .40, -.92]], .014);
{ const p = [[.02, .80, -.66], [.14, .815, -.62], [.26, .800, -.60], [.36, .74, -.62], [.40, .62, -.70], [.40, .50, -.80]]; pon('panel', tubo(p, .034, 9)); for (let i = 0; i < 5; i++) for (const k of [.2, .5, .8]) { const a = V(...p[i]), b = V(...p[i + 1]); pon('barra', tubo([a.clone().lerp(b, k - .04), a.clone().lerp(b, k + .04)], .0375, 9)); } }
espejo(() => { en(null, mueve(-.685, .60, -.12), () => pon('chapa', loft([[-.36, .16], [-.20, .24], [.30, .27], [.40, .25]].map(([z, h]) => [V(-.07, -.30, z), V(.055, -.30, z), V(.050, h - .035, z), V(.035, h, z), V(-.035, h, z)]), { cerrado: true, tapas: true, inv: true }))); });   // bloque de espuma de la puerta
corrediza();
const PIV = { palanca_cambios: [-.118, .335, -.430], freno_mano: [-.020, .325, -.330] }; bases(Object.values(PIV));
palanca('palanca_cambios', [[0, 0, 0], [-.006, .22, .012], [-.014, .37, .022]], .0125, () => pon('plastico', tubo([[-.0135, .345, .021], [-.0165, .400, .0245], [-.019, .455, .028]], .0195, 9)));
palanca('freno_mano', [[0, 0, 0], [.004, .18, .010], [.010, .33, .020]], .0135, () => { pon('colores', tubo([[.0095, .315, .019], [.0145, .445, .027]], .0185, 10), '#dc2f26'); });
en(null, mueve(.040, .360, -.165, .12), () => { pon('plastico', caja(.150, .055, .240, .010)); for (let i = 0; i < 12; i++) en(null, mueve(-.040 + (i % 3) * .040, .028, -.075 + Math.floor(i / 3) * .044, -Math.PI / 2), () => boton(0, 0, 0, .0125, ['#e0322b', '#f1f2f4', '#3fae4b', '#2f7de1'][i % 4])); });
en(null, mueve(.055, .480, -.560, -.50), () => { pon('plastico', caja(.150, .095, .028, .006)); rotulo('pantalla_central', .130, .078, mueve(0, 0, .0146), (x, w, h) => { x.fillStyle = '#0a0d14'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.font = `800 ${h * .17}px Arial`; [['AGUA', '86'], ['ACEITE', '94'], ['PRES', '4.6'], ['BAT', '12.8']].forEach(([a, b], i) => { x.fillStyle = '#9aa3b0'; x.fillText(a, w * .06, h * (.16 + i * .22)); x.fillStyle = '#57f03a'; x.fillText(b, w * .62, h * (.16 + i * .22)); }); }, { px: 256, luz: 1, rugoso: .9 }); });
asientos({ resp: (x, w, h) => era(x, w, h, '#f4f5f7', '#4b3d8f') }); letreroPuerta(.6345, .72, .02, .20, '#d7dade', '#4b4e54');
export const arma = f => fin(f, UB, colum, OJO, 'puma_cabina', PIV);
