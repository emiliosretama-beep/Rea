// Cabina en primera persona del 208 Rally4. Mismo origen que peugeot_208_rally4_lowpoly.glb: van juntas y encajan.
import * as THREE from 'three';
import { V, mats, pon, en, mueve, espejo, malla, loft, caja, tubo, placa, disco, cinta, rotulo, era, asiento, ponForro, construye } from './base.js';

const PX = -0.36, OJO = [PX, 1.13, 0.12];           // centro del asiento del piloto y sus ojos
// interior pintado de blanco y tablero gris, como en las fotos
mats.chapa.color.set('#dcdee1'); mats.chapa.emissive.set('#25272a'); mats.piso.color.set('#b4b8bd'); mats.piso.metalness = .15; mats.tablero.color.set('#55575c'); mats.tela.color.set('#222428');
const NAR = '#f0562a', BLA = '#eceef0';

// ================= VOLANTE (tres rayos, sin marca) =================
const CV = [PX, .845, -.42], E = .000565, colum = mueve(...CV, -22 * Math.PI / 180);   // E: metros por píxel de la foto 4
en('volante', new THREE.Matrix4(), () => {
  pon('tela', new THREE.TorusGeometry(.163, .0175, 8, 32));
  const P = [[-115, 52], [-60, 80], [0, 87], [60, 80], [128, 74], [136, 4], [112, -4], [80, -34], [58, -90], [56, -160], [-6, -164], [-8, -96], [-34, -42], [-72, -16], [-112, -16]].map(([x, y]) => [x * E, y * E]);
  const Y = [[-.066, .030], [-.036, .046], [0, .050], [.036, .046], [.066, .030], [.070, -.006], [.050, -.014], [.030, -.040], [.018, -.066], [.017, -.094], [-.017, -.094], [-.018, -.066], [-.030, -.040], [-.050, -.014], [-.070, -.006]];
  en(null, mueve(0, 0, -.010), () => pon('plastico', placa(Y.toReversed(), .010, .002)));
  for (const l of [-1, 1]) en(null, mueve(0, 0, -.016), () => pon('tela', placa([[.062, .032], [.156, .030], [.158, -.016], [.066, -.008]].map(([x, y]) => [x * l, y]), .020, .004)));
  en(null, mueve(0, 0, -.016), () => pon('tela', placa([[-.018, -.084], [.018, -.084], [.028, -.156], [-.028, -.156]], .020, .004)));
  pon('metal', new THREE.LatheGeometry([[.013, -.008], [.018, -.004], [.021, .006], [.0285, .006], [.0285, -.002]].map(p => new THREE.Vector2(...p)).reverse(), 16).rotateX(Math.PI / 2));
  en(null, mueve(0, 0, -.006), () => pon('barra', disco(.014, .004, 12)));
  for (let i = 0; i < 6; i++) { const f = i * Math.PI / 3 + Math.PI / 2; en(null, mueve(Math.cos(f) * .040, Math.sin(f) * .040, -.001), () => pon('barra', disco(.0052, .003, 6))); }
  rotulo('rotulo_volante', .030, .011, mueve(0, -.060, .0006), (x, w, h) => era(x, w, h, '#f4f5f7', '#17181b'), { px: 128 });
  en(null, mueve(0, 0, -.060), () => pon('metal', disco(.024, .046, 10)));
});
en(null, colum, () => {
  en(null, mueve(0, 0, -.34), () => pon('metal', disco(.020, .285, 10))); en(null, mueve(0, -.012, -.125), () => pon('plastico', caja(.085, .075, .075, .012)));
  for (const l of [-1, 1]) {                                          // palancas de luces y limpiaparabrisas
    pon('plastico', tubo([[.03 * l, .010, -.115], [.105 * l, .022, -.105], [.175 * l, .034, -.088]], .010, 7)); pon('barra', tubo([[.172 * l, .034, -.089], [.225 * l, .042, -.074]], .0145, 8));
  }
});

// ================= PANTALLA DEL PILOTO =================
en(null, mueve(PX - .004, .919, -.535, -.20), () => {
  pon('plastico', caja(.172, .112, .034, .007)); en(null, mueve(.092, 0, .001), () => pon('plastico', caja(.012, .104, .050, .003)));
  en(null, mueve(.0845, 0, .0175), () => pon('colores', caja(.003, .092, .003, .001), NAR)); en(null, mueve(-.0805, 0, .0175), () => pon('metal', caja(.003, .060, .003, .001)));
  for (let i = -4; i < 5; i++) en(null, mueve(i * .015, .050, .0165), () => pon('barra', disco(.0025, .002, 5)));
  rotulo('pantalla_tablero', .134, .082, mueve(0, -.004, .0176), (x, w, h) => {
    x.fillStyle = '#0b1220'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
    const arco = (cx, cy, r, a, b, c, g, n) => { x.strokeStyle = c; x.lineWidth = g; for (let i = 0; i <= n; i++) { const f = a + (b - a) * i / n; x.beginPath(); x.moveTo(cx + Math.cos(f) * r, cy + Math.sin(f) * r); x.lineTo(cx + Math.cos(f) * r * .84, cy + Math.sin(f) * r * .84); x.stroke(); } };
    arco(w * .5, h * .50, h * .40, 2.5, 6.0, '#eef2f7', 4, 16); arco(w * .5, h * .50, h * .40, 6.1, 6.9, '#e0322b', 5, 4);
    x.fillStyle = '#ffffff'; x.font = `900 ${h * .40}px Arial`; x.fillText('N', w * .5, h * .47); x.font = `700 ${h * .10}px Arial`; x.fillStyle = '#9fd0ff'; x.fillText('0 km/h', w * .5, h * .74);
    [['OIL', '37', '#7ec3ff', .10, .20], ['OIL', '1.0', '#ff7a5c', .10, .62], ['WAT', '38', '#7ec3ff', .90, .20]].forEach(([a, b, c, u, v]) => { x.fillStyle = '#eef2f7'; x.font = `800 ${h * .11}px Arial`; x.fillText(a, w * u, h * v); x.fillStyle = c; x.font = `800 ${h * .14}px Arial`; x.fillText(b, w * u, h * (v + .15)); });
    [['MAPA 1', .30], ['GRAVA', .70]].forEach(([t, u]) => { x.fillStyle = '#e8df3a'; x.fillRect(w * (u - .11), h * .86, w * .22, h * .11); x.fillStyle = '#0b1220'; x.font = `800 ${h * .09}px Arial`; x.fillText(t, w * u, h * .92); });
  }, { px: 512, luz: 1 });
});

// ================= TABLERO =================
const frente = x => -1.045 + .33 * Math.pow(Math.abs(x) / .72, 3.4);
const XS = [-.755, -.70, -.62, -.585, -.5849, -.36, -.1351, -.135, -.05, .10, .18, .30, .45, .60, .70, .755];
const perfil = x => {
  const f = frente(x), c = Math.abs(x) > .69 ? .022 : 0;
  if (x > -.585 && x < -.135) return [[f, .966], [f + .10, .974], [-.76, .976], [-.755, .960], [-.755, .925], [-.755, .905], [-.755, .880], [-.755, .850], [-.755, .800], [-.755, .760], [-.78, .735], [-.95, .720]].map(([z, y]) => V(x, y, Math.max(z, f)));
  return [[f, .966 - c], [f + .10, .974 - c], [-.70, .972 - c], [-.635, .955 - c], [-.612, .925 - c], [-.640, .905 - c], [-.628, .880], [-.604, .868], [-.612, .800], [-.655, .755], [-.78, .735], [-.95, .720]].map(([z, y]) => V(x, y, Math.max(z, f)));
};
pon('tablero', loft(XS.map(perfil)));
for (const s of [-1, 1]) { const q = perfil(.755 * s), t = []; for (let i = 1; i < q.length - 1; i++) s > 0 ? t.push(q[0], q[i], q[i + 1]) : t.push(q[0], q[i + 1], q[i]); pon('tablero', malla(t)); }
{ // visera alta con el panel ciego de carbono detrás de la pantalla
  const arco = (w, t, b, z) => [[-w, b], [-w * 1.01, b + (t - b) * .55], [-w * .86, t - .008], [-w * .45, t], [w * .45, t], [w * .86, t - .008], [w * 1.01, b + (t - b) * .55], [w, b]].map(([x, y]) => V(PX + x, y, z));
  const a0 = arco(.236, .985, .860, -.80), a1 = arco(.232, 1.000, .852, -.64), a2 = arco(.216, .995, .858, -.600), b2 = arco(.200, .980, .872, -.602), b1 = arco(.186, .968, .880, -.655);
  pon('tablero', loft([a0, a1, a2, b2], { cerrado: true })); pon('plastico', loft([b2, b1], { cerrado: true })); const t = []; for (let i = 1; i < 7; i++) t.push(b1[0], b1[i + 1], b1[i]); pon('carbono', malla(t));
  pon('tablero', loft([-.590, -.36, -.130].map(x => [V(x, .862, -.62), V(x, .850, -.604), V(x, .800, -.612), V(x, .755, -.655), V(x, .735, -.78)])));   // faldón bajo la visera
}
// consola central: caja que sobresale, con la botonera hacia el piloto
en(null, mueve(-.005, .905, -.600, -.13, -.10), () => {
  const S = (z, w, a, b, r = .012) => [[-w + r, b], [w - r, b], [w, b + r], [w, a - r], [w - r * 2, a], [-w + r * 2, a], [-w, a - r], [-w, b + r]].map(([x, y]) => V(x, y, z));
  pon('tablero', loft([S(-.22, .150, .050, -.050), S(-.05, .160, .058, -.066), S(.030, .158, .030, -.074), S(.038, .150, .024, -.068)], { cerrado: true, tapas: true }));
  en(null, mueve(0, -.022, .0385), () => { pon('plastico', placa([[-.140, -.040], [.140, -.040], [.146, -.034], [.146, .034], [.140, .040], [-.140, .040], [-.146, .034], [-.146, -.034]], .004, .0015));
    const marco = (x, y, w, h, c) => { en(null, mueve(x, y, .0040), () => { pon('colores', caja(w, h, .0028, .001), c); en(null, mueve(0, 0, .0008), () => pon('plastico', caja(w - .005, h - .005, .0036, .001))); en(null, mueve(0, 0, .0030), () => pon('colores', caja(w * .32, h * .22, .0014, .0004), c)); }); };
    marco(-.126, 0, .018, .058, BLA); marco(.126, 0, .018, .058, BLA);
    [['d8342c', -.084, .022], ['d8342c', -.084, -.002], ['d8342c', -.084, -.026], ['e9ebee', -.042, .014], ['e6d42e', -.042, -.018], ['3fae4b', 0, .014], ['3fae4b', 0, -.018], ['f0a02a', .044, .024], ['f0a02a', .044, 0], ['3f9fe0', .048, -.024]].forEach(([c, x, y]) => marco(x, y, .028, .019, '#' + c));
    en(null, mueve(-.084, .022, .005), () => pon('metal', tubo([[0, 0, 0], [.002, .006, .016]], .0028, 6))); en(null, mueve(-.024, .030, .004), () => pon('colores', disco(.004, .003, 8), '#ff3b2e'));
  });
  en(null, mueve(-.178, -.012, .012), () => { pon('plastico', caja(.028, .070, .030, .004)); for (const y of [.018, -.004]) en(null, mueve(0, y, .015), () => pon('metal', disco(.0055, .004, 8))); en(null, mueve(0, -.024, .015), () => pon('colores', disco(.0065, .005, 8), '#d8342c')); });
});
// lado del copiloto: hueco redondeado y salidas de aire en las puntas
en(null, mueve(.46, .905, -.608), () => { pon('barra', placa([[-.17, -.018], [-.13, -.030], [.13, -.030], [.17, -.018], [.17, .010], [.14, .022], [-.14, .022], [-.17, .010]], .010, .003)); });
espejo(() => en(null, mueve(-.665, .915, -.600), () => { pon('plastico', caja(.090, .050, .030, .008)); for (const y of [-.012, 0, .012]) en(null, mueve(0, y, .014), () => pon('barra', caja(.074, .005, .008, .001))); }));
pon('metal', tubo([[-.70, .745, -.72], [.70, .745, -.72]], .016)); pon('barra', tubo([[-.70, .74, -.60], [-.42, .74, -.60]], .010, 6));
pon('colores', tubo([[.18, .72, -.70], [.30, .69, -.66], [.46, .70, -.66], [.62, .68, -.72]], .024, 8), '#b9ab86');   // manguera de aire

// ================= PISO, TÚNEL Y PEDALES =================
pon('piso', loft([[-.78, -.61], [-.49, -1.07], [.49, -1.07], [.78, -.61]].map(([x, z]) => [V(x, .24, .62), V(x, .24, z)]), { inv: true }));
pon('chapa', loft([-1, 1].map(l => [V(.78 * l, .24, .62), V(.78 * l, .35, .68), V(.78 * l, .355, .86), V(.50 * l, .36, .87), V(.50 * l, .37, 1.55)])));
pon('chapa', loft([[-.77, -.62], [-.485, -1.06], [.485, -1.06], [.77, -.62]].map(([x, z]) => [V(x, .23, z), V(x, .50, z)]), { inv: true }));
pon('barra', loft([[-.77, -.62], [-.485, -1.06], [.485, -1.06], [.77, -.62]].map(([x, z]) => [V(x, .50, z), V(x, .90, z)]), { inv: true }));   // detrás del tablero va oscuro
en(null, mueve(.14, .62, -.86), () => pon('plastico', caja(.26, .20, .22, .03))); en(null, mueve(.52, .50, -.80), () => pon('plastico', disco(.075, .10, 12).rotateX(Math.PI / 2)));
for (const [x, y] of [[-.12, .60], [.04, .56], [.30, .60]]) pon('plastico', tubo([[x, .73, -.74], [x + .04, y, -.72], [x + .12, y - .04, -.78], [x + .10, .46, -.90]], .009, 6));
pon('plastico', loft([[-.735, -.62], [-.485, -1.06], [.485, -1.06], [.735, -.62]].map(([x, z]) => [V(x, .90, z), V(x * (Math.abs(x) > .6 ? .97 : 1), .975 - (Math.abs(x) > .6 ? .045 : 0), z + .004)]), { inv: true }));
// repisa entre el tablero y la base del parabrisas (tapa el hueco hacia las salpicaderas)
{ const o = [[-.755, -.70, .945], [-.68, -.985, .956], [-.52, -1.090, .970], [-.36, -1.100, .977], [0, -1.110, .985], [.36, -1.100, .977], [.52, -1.090, .970], [.68, -.985, .956], [.755, -.70, .945]];
  pon('barra', loft([o.map(([x, z, y]) => V(x * .95, y - .022, z + .07)), o.map(([x, z, y]) => V(x, y, z))])); }
pon('piso', loft([-1.05, -.60, -.20, .30, .64].map((z, i) => { const w = [.15, .13, .115, .11, .11][i], h = [.40, .37, .345, .34, .34][i]; return [V(-w - .04, .24, z), V(-w, h - .03, z), V(-w + .03, h, z), V(w - .03, h, z), V(w, h - .03, z), V(w + .04, .24, z)]; })));
for (const z of [-.42, -.02, .40]) for (const s of [-1, 1]) en(null, mueve(.48 * s, .252, z), () => pon('chapa', caja(.44, .025, .035, .006)));
en(null, mueve(PX + .02, .262, -.62), () => { pon('barra', caja(.32, .040, .17, .006)); en(null, mueve(0, -.012, 0), () => pon('colores', caja(.335, .018, .185, .003), '#7a4a26')); });   // taco de talones
const PED = { pedal_embrague: [-.095, .050, .062], pedal_freno: [0, .082, .066], pedal_acelerador: [.112, .042, .100] };
for (const [n, [dx, w, h]] of Object.entries(PED)) en(n, new THREE.Matrix4(), () => { // pivote arriba: rotation.x + pisa
  pon('barra', loft([[0, -.010], [-.10, -.018], [-.20, .004]].map(([y, z]) => [V(-.008, y, z - .010), V(-.008, y, z + .010), V(.008, y, z + .010), V(.008, y, z - .010)]), { cerrado: true, tapas: true, inv: true }));
  en(null, mueve(0, -.225, .012, -.30), () => { pon('plastico', caja(w, h, .012, .004)); for (let i = -1; i < 2; i++) en(null, mueve(0, i * h * .28, .007), () => pon('barra', caja(w * .82, h * .10, .004, .001))); });
});
en(null, mueve(PX, .625, -.93), () => pon('plastico', caja(.32, .10, .10, .012)));
const agujeros = (w, h, l) => { pon('metal', caja(w, h, .006, .002)); for (const [x, y] of l) en(null, mueve(x, y, .0032), () => pon('barra', disco(.022, .001, 10))); };
en(null, mueve(-.625, .37, -.76, -.62, .25), () => agujeros(.12, .30, [[0, .10], [0, .035], [0, -.03], [0, -.095]]));       // reposapiés perforado
en(null, mueve(.35, .385, -.84, -.72), () => { pon('metal', caja(.38, .34, .008, .003)); for (const [x, y] of [[-.18, .16], [.18, .16], [-.18, -.16], [.18, -.16]]) en(null, mueve(x, y, .004), () => pon('barra', disco(.008, .003, 6))); });
pon('plastico', tubo([[-.20, .74, -.72], [-.17, .55, -.70], [-.15, .39, -.56], [-.14, .36, -.20], [-.12, .345, .30]], .010, 6));   // arnés de cables
pon('barra', tubo([[PX + .06, .66, -.66], [-.17, .50, -.52], [-.10, .42, -.42]], .010, 7));                                       // varilla de cambios

// ================= PALANCAS Y TECLADO =================
const PIV = { palanca_cambios: [-.105, .375, -.395], freno_mano: [-.012, .365, -.300] };
en('palanca_cambios', new THREE.Matrix4(), () => { pon('barra', tubo([[0, 0, 0], [-.004, .22, .012], [-.010, .515, .020]], .0115, 8)); pon('plastico', tubo([[-.0075, .405, .018], [-.010, .525, .0205]], .0185, 8)); pon('colores', tubo([[-.010, .525, .0205], [-.0101, .529, .0206]], .015, 8), '#d8342c'); });
en('freno_mano', new THREE.Matrix4(), () => { pon('barra', tubo([[0, 0, 0], [.002, .22, .010], [.006, .475, .016]], .0125, 8)); pon('colores', tubo([[.0055, .470, .016], [.0066, .540, .018]], .0135, 8), NAR); });
for (const [x, y, z] of [PIV.palanca_cambios, PIV.freno_mano]) for (const s of [-1, 1]) en(null, mueve(x + .024 * s - .002, y - .03, z, 0, Math.PI / 2), () => pon('metal', placa([[-.085, -.012], [.075, -.012], [.022, .052], [-.022, .052]], .004)));
en(null, mueve(-.045, .347, -.345), () => pon('metal', caja(.17, .010, .24, .002)));
pon('plastico', tubo([[-.075, .35, -.60], [-.085, .42, -.585], [-.095, .47, -.560]], .007, 6));
en(null, mueve(-.100, .490, -.552, -.62, -.18), () => { pon('metal', caja(.105, .070, .014, .006)); ['3f9fe0', '3fae4b', 'd8342c', 'e9ebee', 'd8342c', 'e9ebee', '3fae4b', '3f9fe0'].forEach((c, i) => en(null, mueve(-.036 + (i % 4) * .024, i < 4 ? .016 : -.016, .007), () => pon('colores', disco(.0085, .004, 8, .007), '#' + c))); });
en(null, mueve(.045, .375, -.10), () => { pon('plastico', caja(.12, .055, .14, .008)); en(null, mueve(0, .029, 0), () => pon('colores', caja(.085, .004, .10, .001), NAR)); en(null, mueve(0, .032, .02), () => pon('barra', disco(.012, .003, 8).rotateX(-Math.PI / 2))); });

// ================= PUERTAS =================
espejo(() => {
  const S = [[-.78, .30], [-.62, .26], [.14, .26], [.24, .30]], f = (z, b) => [V(-.800, b, z), V(-.790, b + .06, z), V(-.782, .60, z), V(-.790, .78, z), V(-.772, .875, z), V(-.758, .915, z), V(-.762, .930, z)];
  pon('tablero', loft(S.map(([z, b]) => f(z, b)))); const c = f(.24, .30); pon('tablero', malla(c.slice(1, -1).flatMap((p, i) => [c[0], c[i + 2], p])));
  en(null, mueve(-.779, .800, -.36, 0, Math.PI / 2), () => { pon('barra', placa([[-.090, .040], [-.060, .062], [.085, -.020], [.075, -.045], [-.070, -.030]], .008, .002)); en(null, mueve(-.02, .012, .008), () => pon('metal', caja(.075, .010, .010, .002))); });
  pon('barra', cinta([[-.765, .835, -.31], [-.760, .74, -.305], [-.766, .66, -.31]], .022, V(0, 0, 1)));
  pon('barra', tubo([[-.700, .72, -.70], [-.715, .60, -.50]], .021)); pon('vivo', tubo([[-.715, .60, -.50], [-.722, .515, -.28], [-.722, .500, .10], [-.700, .62, .44]], .024));   // barra curva de la jaula
  pon('barra', tubo([[-.705, .32, -.68], [-.715, .335, -.40]], .019)); pon('vivo', tubo([[-.715, .335, -.40], [-.700, .38, .44]], .021));
});
for (const l of [-1, 1]) en(null, mueve(.7745 * l, .665, .02, 0, -Math.PI / 2 * l, 0), () => rotulo('rotulo_puerta', .22, .045, new THREE.Matrix4(), (x, w, h) => { x.fillStyle = '#55575c'; x.fillRect(0, 0, w, h); x.fillStyle = '#eceef0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * .9}px Arial`; x.fillText('ERAGAMES', w / 2, h * .54, w * .96); }));

// ================= JAULA (negra adelante, blanca atrás) =================
const HZ = .44;
pon('vivo', tubo([[-.705, .25, HZ], [-.700, .86, HZ], [-.660, 1.09, HZ], [-.590, 1.270, HZ], [-.50, 1.335, HZ], [.50, 1.335, HZ], [.590, 1.270, HZ], [.660, 1.09, HZ], [.700, .86, HZ], [.705, .25, HZ]], .021));
espejo(() => {
  pon('barra', tubo([[-.585, 1.290, HZ], [-.572, 1.305, .05], [-.548, 1.290, -.235], [-.575, 1.215, -.400], [-.615, 1.100, -.565], [-.655, .985, -.680], [-.685, .860, -.735], [-.700, .60, -.745], [-.700, .25, -.70]], .022));
  pon('barra', tubo([[-.690, .84, -.735], [-.640, .50, -.72], [-.60, .26, -.66]], .017));
  pon('vivo', tubo([[-.52, 1.325, HZ], [-.58, .80, .92], [-.48, .40, 1.40]], .020)); pon('vivo', tubo([[-.46, 1.325, HZ + .01], [0, 1.02, .70], [.52, .66, .96]], .018));
});
en(null, mueve(0, 1.02, .722, .85), () => pon('vivo', placa([[-.06, -.045], [.06, -.045], [.075, .045], [-.075, .045]], .006)));
pon('barra', tubo([[-.542, 1.288, -.235], [.542, 1.288, -.235]], .018)); pon('vivo', tubo([[-.50, 1.325, HZ - .02], [.50, 1.303, -.20]], .015)); pon('vivo', tubo([[.50, 1.325, HZ - .02], [-.50, 1.303, -.20]], .015));
pon('vivo', tubo([[-.62, .80, .74], [.62, .80, .74]], .019));
for (const x of [-.44, -.30, .30, .44]) { pon('barra', cinta([[x, .99, .42], [x, .90, .56], [x, .822, .73], [x, .800, .762], [x, .62, .764]], .044)); en(null, mueve(x, .80, .74), () => pon('barra', caja(.05, .046, .046, .008))); }

// ================= ASIENTOS =================
const hombro = () => { for (const s of [-1, 1]) for (const [y, w] of [[1.105, .080]]) en(null, mueve(.2105 * s, y, .262, 0, Math.PI / 2 * s), () => rotulo('rotulo_cabecera', w, .028, new THREE.Matrix4(), (x, a, b) => era(x, a, b, '#f4f5f7', '#222428'), { px: 128 })); };
for (const s of [1, -1]) asiento(PX * s, { y: .035, vivo: false, extra: hombro, frente: (x, w, h) => era(x, w, h, '#f4f5f7', '#222428'),
  respaldo: (x, w, h) => { era(x, w, h * .86, '#f4f5f7', '#222428'); x.fillStyle = '#222428'; x.fillRect(0, h * .80, w, h * .2); x.strokeStyle = '#2aa7e0'; x.lineWidth = h * .09; x.beginPath(); x.moveTo(w * .04, h * .62); x.lineTo(w * .14, h * .88); x.lineTo(w * .86, h * .88); x.lineTo(w * .96, h * .62); x.stroke(); } });

// ================= PARTE TRASERA =================
en(null, mueve(0, .50, .80), () => pon('chapa', caja(1.00, .28, .16, .02)));                                                       // cajón blanco
en(null, mueve(0, .455, 1.16, -Math.PI / 2 + .06), () => {
  pon('plastico', new THREE.LatheGeometry([[.215, -.09], [.285, -.10], [.308, -.075], [.312, .075], [.285, .10], [.215, .09], [.205, .05]].map(p => new THREE.Vector2(...p)), 18).rotateX(Math.PI / 2));
  pon('vivo', new THREE.LatheGeometry([[.212, .085], [.198, .070], [.188, .02], [.185, -.04]].map(p => new THREE.Vector2(...p)).reverse(), 18).rotateX(Math.PI / 2)); pon('vivo', disco(.050, .055, 10));
  for (let i = 0; i < 11; i++) en(null, mueve(0, 0, .035, 0, 0, i * 2 * Math.PI / 11), () => pon('vivo', caja(.030, .16, .022, .005).translate(0, .115, 0)));
});
pon('colores', cinta([[0, .38, .85], [0, .562, .90], [0, .570, 1.16], [0, .555, 1.44], [0, .40, 1.49]], .036), '#e0482a');

export function arma(forro) {
  ponForro(forro);
  const UB = { volante: colum, palanca_cambios: mueve(...PIV.palanca_cambios), freno_mano: mueve(...PIV.freno_mano), ...Object.fromEntries(Object.entries(PED).map(([n, [dx]]) => [n, mueve(PX + dx, .600, -.93, .10)])) };
  return construye({ UB, colum, ojo: OJO, nombre: 'p208_cabina', mirada: -.15 });
}
