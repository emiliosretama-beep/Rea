// Cabina en primera persona del Fabia RS Rally2. Mismo origen que skoda_fabia_rs_rally2_lowpoly.glb: van juntas y encajan.
import * as THREE from 'three';
import { V, mats, pon, en, mueve, espejo, malla, loft, caja, tubo, placa, disco, cinta, rotulo, era, asiento, ponForro, construye } from './base.js';

const PX = -0.36, OJO = [PX, 1.08, 0.12];           // centro del asiento del piloto y sus ojos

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
const PIV = { volante: null, palanca_cambios: [-.062, .43, -.455], freno_mano: [-.004, .42, -.385] };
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

asiento(PX); asiento(-PX);

// ================= PARTE TRASERA =================
en(null, mueve(0, .455, 1.22, -Math.PI / 2 + .10), () => {                 // llanta de refacción
  pon('plastico', new THREE.LatheGeometry([[.215, -.09], [.285, -.10], [.318, -.075], [.322, .075], [.285, .10], [.215, .09], [.205, .05]].map(p => new THREE.Vector2(...p)), 18).rotateX(Math.PI / 2));
  pon('barra', new THREE.LatheGeometry([[.206, .06], [.19, .03], [.185, -.04]].map(p => new THREE.Vector2(...p)).reverse(), 18).rotateX(Math.PI / 2)); pon('barra', disco(.05, .06, 10));
  for (let i = 0; i < 10; i++) en(null, mueve(0, 0, .03, 0, 0, i * Math.PI / 5), () => pon('barra', caja(.022, .16, .022, .005).translate(0, .115, 0)));
});
for (const s of [-1, 1]) pon('colores', cinta([[.30 * s, .40, 1.05], [.12 * s, .575, 1.16], [0, .56, 1.24], [0, .545, 1.52]], .03), s > 0 ? '#2fae4d' : '#d3261f');

export function arma(forro) {
  ponForro(forro);
  const UB = { volante: colum, palanca_cambios: mueve(...PIV.palanca_cambios), freno_mano: mueve(...PIV.freno_mano), ...Object.fromEntries(Object.entries(PED).map(([n, [dx]]) => [n, mueve(PX + dx, .575, -.90, .10)])) };
  return construye({ UB, colum, ojo: OJO, nombre: 'fabia_cabina' });
}
