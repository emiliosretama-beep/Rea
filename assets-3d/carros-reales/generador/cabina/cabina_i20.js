// Cabina en primera persona del i20 N Rally1. Mismo origen que hyundai_i20n_rally1_lowpoly.glb: van juntas y encajan.
// Referencia: cámaras a bordo del Rally1 (2022-2025). La placa del volante y la botonera central toman detalles del video "Every Control Explained" (probable Rally2).
import * as THREE from 'three';
import { V, mats, pon, en, mueve, espejo, malla, loft, caja, tubo, placa, disco, cinta, rotulo, era, asiento, ponForro, construye } from './base.js';

const PX = -0.36, OJO = [PX, 1.08, 0.12], ROJ = '#e2402a';
mats.tablero.color.set('#80858b'); mats.chapa.color.set('#5d6167'); mats.chapa.emissive.set('#0d0e10'); mats.piso.color.set('#575b61'); mats.piso.metalness = .15; mats.tela.color.set('#25272c'); mats.metal.color.set('#a4a9af'); mats.panel.color.set('#6c7076');

// ================= VOLANTE =================
const CV = [PX, .785, -.42], colum = mueve(...CV, -22 * Math.PI / 180);
en('volante', new THREE.Matrix4(), () => {
  pon('tela', new THREE.TorusGeometry(.165, .0170, 8, 32));
  for (const [f, a] of [[Math.PI / 2, .15], [.12, .20], [Math.PI - .12, .20]]) pon('colores', new THREE.TorusGeometry(.165, .0177, 8, 2, a).rotateZ(f - a / 2), ROJ);
  const P = [[-.090, .044], [-.074, .060], [.074, .060], [.090, .044], [.086, -.022], [.054, -.074], [.034, -.086], [-.034, -.086], [-.054, -.074], [-.086, -.022]];
  en(null, mueve(0, 0, -.012), () => pon('plastico', placa(P.toReversed(), .024, .004)));
  for (const l of [-1, 1]) {
    en(null, mueve(0, 0, -.018), () => pon('plastico', placa([[.080, .040], [.156, .036], [.158, -.006], [.082, -.012]].map(([x, y]) => [x * l, y]), .014, .003)));
    en(null, mueve(0, 0, -.018), () => pon('plastico', placa([[.026, -.080], [.050, -.070], [.092, -.130], [.062, -.148]].map(([x, y]) => [x * l, y]), .014, .003)));
    en(null, mueve(.054 * l, .036, .012), () => { pon('barra', disco(.0145, .014, 10, .012)); en(null, mueve(0, .006, .0145), () => pon('vivo', caja(.0025, .010, .001, .0003))); for (let i = -2; i < 3; i++) { const f = Math.PI / 2 + i * .55; en(null, mueve(Math.cos(f) * .020, Math.sin(f) * .020, .0005), () => pon('colores', caja(.003, .003, .001, .0003), i < 1 ? '#3fae4b' : '#e6d42e')); } });
  }
  const B = [[-.074, .012, 'f1f2f4'], [-.050, .010, 'f2a7ad'], [-.026, .014, 'e0322b'], [0, .034, 'f1f2f4'], [.026, .014, 'f1f2f4'], [.050, .010, 'f2a7ad'], [.074, .012, 'e0322b'], [-.066, -.016, 'f1f2f4'], [-.042, -.020, 'f1f2f4'], [.042, -.020, 'f1f2f4'], [.066, -.016, 'f1f2f4'], [-.048, -.046, 'f1f2f4'], [.048, -.046, '3fae4b'], [-.022, -.070, 'f1f2f4'], [.022, -.070, 'f1f2f4']];
  for (const [x, y, c] of B) en(null, mueve(x, y, .012), () => { pon('barra', disco(.0082, .003, 8)); en(null, mueve(0, 0, .003), () => pon('colores', disco(.0056, .004, 8, .0048), '#' + c)); });
  rotulo('emblema', .050, .020, mueve(0, -.028, .0126), (x, w, h) => era(x, w, h, '#f4f5f7', '#17181b'), { px: 128 });
  pon('amarillo', new THREE.LatheGeometry([[.022, -.030], [.062, -.044], [.062, -.054], [.040, -.072], [.022, -.076]].map(p => new THREE.Vector2(...p)).reverse(), 16).rotateX(Math.PI / 2));   // disco dorado de desmontaje
  en(null, mueve(0, 0, -.034), () => pon('barra', disco(.026, .024, 10)));
});
en(null, colum, () => {
  en(null, mueve(0, 0, -.36), () => pon('metal', disco(.019, .286, 10)));
  en(null, mueve(.028, .002, -.150), () => { pon('metal', caja(.095, .062, .034, .006)); en(null, mueve(.036, .030, .006), () => pon('barra', caja(.022, .070, .030, .004))); });
  for (let i = 0; i < 6; i++) en(null, mueve(-.005, -.004, -.185 - i * .013), () => pon('plastico', new THREE.TorusGeometry(.029, .005, 5, 10)));
});
pon('metal', tubo([[-.285, .818, -.540], [-.030, .842, -.650]], .0135, 8)); pon('barra', disco(.019, .030, 8).applyMatrix4(mueve(-.030, .842, -.662)));                          // tubo de la columna al centro
en(null, mueve(-.600, .735, -.615, 0, .30), () => { pon('metal', caja(.155, .150, .006, .002)); for (const [x, y, r] of [[-.045, .04, .012], [.045, .04, .012], [0, -.01, .024], [-.045, -.05, .010], [.045, -.05, .010]]) en(null, mueve(x, y, .0032), () => pon('barra', disco(r, .001, 9))); });
pon('metal', tubo([[-.715, .715, -.66], [-.40, .735, -.60]], .012, 6));

// ================= TABLERO: una sola pieza lisa con filo =================
const frente = x => -1.085 + .30 * Math.pow(Math.abs(x) / .70, 3.0), XS = [-.735, -.68, -.58, -.46, -.30, -.10, .10, .30, .46, .58, .68, .735];
const perfil = x => { const f = frente(x), a = Math.abs(x), c = a > .65 ? .022 : 0, k = .020 * (a / .73) ** 2; return [[f, .868 - c], [f + .10, .882 - c], [-.70 + k, .890 - c], [-.640 + k, .884 - c], [-.622 + k, .868 - c], [-.622 + k, .842 - c], [-.655, .826 - c], [-.90, .812 - c]].map(([z, y]) => V(x, y, Math.max(z, f))); };
pon('tablero', loft(XS.map(perfil)));
for (const s of [-1, 1]) { const q = perfil(.735 * s), t = []; for (let i = 1; i < q.length - 1; i++) s > 0 ? t.push(q[0], q[i], q[i + 1]) : t.push(q[0], q[i + 1], q[i]); pon('tablero', malla(t)); }
// cajita con la marcha, sobre un pie
en(null, mueve(-.262, .895, -.690), () => pon('plastico', caja(.060, .030, .030, .004)));
en(null, mueve(-.262, .933, -.672, -.06, -.06), () => {
  pon('plastico', loft([[-.045, .058, .030], [-.010, .064, .036], [.026, .064, .034], [.026, .056, .028], [-.002, .054, .026]].map(([z, w, h]) => [[-w, -.030], [w, -.030], [w, h * .55], [w * .82, h], [-w * .82, h], [-w, h * .55]].map(([x, y]) => V(x, y, z))), { cerrado: true, tapas: true }));
  rotulo('pantalla_tablero', .098, .050, mueve(0, -.002, .0012), (x, w, h) => {
    x.fillStyle = '#05070a'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#57f03a'; x.font = `900 ${h * .82}px Arial`; x.fillText('N', w * .5, h * .50);
    x.fillStyle = '#eef2f7'; x.font = `700 ${h * .17}px Arial`; [['T', .10, .30], ['86', .10, .56], ['P', .90, .30], ['4.6', .89, .56]].forEach(([t, u, v]) => x.fillText(t, w * u, h * v)); x.fillRect(w * .40, h * .93, w * .20, h * .04);
  }, { px: 384, luz: 1 });
});
en(null, mueve(-.010, .902, -.650, -.10), () => { pon('plastico', caja(.082, .052, .050, .012)); en(null, mueve(0, -.004, .0245), () => pon('barra', caja(.055, .030, .003, .001))); });
en(null, mueve(-.005, .8935, -.745, -1.52), () => pon('vivo', caja(.055, .040, .002, .0008)));
en(null, mueve(-.470, .8935, -.760, -1.52), () => pon('panel', caja(.090, .012, .002, .0008)));
en(null, mueve(.110, .853, -.618, .02), () => rotulo('rotulo_tablero', .135, .026, new THREE.Matrix4(), (x, w, h) => { x.fillStyle = '#eceef0'; x.fillRect(0, 0, w, h); x.fillStyle = '#17181b'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * .82}px Arial`; x.fillText('ERAGAMES', w / 2, h * .54, w * .9); }));
// debajo del tablero todo va a la vista: travesaño, caja de aire, manguera y cables
pon('barra', tubo([[-.715, .755, -.76], [.715, .755, -.76]], .024)); en(null, mueve(.20, .755, -.70, .05), () => { pon('plastico', caja(.34, .075, .12, .018)); en(null, mueve(-.05, .010, .061), () => pon('vivo', caja(.036, .020, .001, .0003))); en(null, mueve(0, .046, .02), () => pon('barra', caja(.26, .018, .05, .004))); });
pon('plastico', tubo([[.36, .75, -.70], [.47, .745, -.68], [.60, .70, -.70], [.68, .62, -.74]], .038, 9)); pon('colores', tubo([[.395, .750, -.695], [.475, .744, -.679]], .0415, 9), '#a86a3c');
for (const [x, y, c] of [[-.10, .60, 0], [-.02, .56, 0], [.10, .60, 1], [.42, .56, 0]]) pon(c ? 'colores' : 'plastico', tubo([[x, .75, -.76], [x + .03, y + .04, -.74], [x + .09, y - .02, -.80], [x + .06, .42, -.92]], .009, 6), c ? '#e0b21c' : undefined);
en(null, mueve(-.075, .640, -.715), () => { pon('metal', caja(.012, .22, .05, .003)); en(null, mueve(.075, 0, 0), () => pon('metal', caja(.012, .22, .05, .003))); en(null, mueve(.038, .02, -.01), () => pon('barra', caja(.062, .16, .05, .006))); });
for (const [x, y] of [[-.02, .60], [.00, .585], [-.03, .57]]) en(null, mueve(x, y, -.675), () => pon('colores', disco(.007, .010, 6), '#e6d42e'));
en(null, mueve(.36, .555, -.86, -.20), () => { pon('plastico', disco(.085, .06, 14)); en(null, mueve(0, 0, .06), () => { pon('barra', disco(.070, .006, 14)); en(null, mueve(0, 0, .006), () => pon('panel', disco(.022, .004, 10))); }); });

// ================= PISO, TÚNEL Y PEDALES =================
pon('piso', loft([[-.79, -.62], [-.49, -1.07], [.49, -1.07], [.79, -.62]].map(([x, z]) => [V(x, .205, .62), V(x, .205, z)]), { inv: true }));
pon('piso', loft([-1, 1].map(l => [V(.78 * l, .205, .62), V(.78 * l, .33, .68), V(.78 * l, .335, .90), V(.49 * l, .34, .91), V(.49 * l, .35, 1.60)])));
pon('barra', loft([[-.77, -.62], [-.485, -1.06], [.485, -1.06], [.77, -.62]].map(([x, z]) => [V(x, .195, z), V(x, .80, z)]), { inv: true }));
pon('barra', loft([[-.72, -.62], [-.62, -.90], [-.46, -1.07], [.46, -1.07], [.62, -.90], [.72, -.62]].map(([x, z]) => [V(x, .80, z), V(x, .868, z)]), { inv: true }));
{ const o = [[-.735, -.68, .872], [-.665, -.955, .876], [-.55, -1.045, .884], [-.35, -1.080, .908], [0, -1.115, .905], [.35, -1.080, .908], [.55, -1.045, .884], [.665, -.955, .876], [.735, -.68, .872]];
  pon('barra', loft([o.map(([x, z, y]) => V(x * .95, .858, z + .07)), o.map(([x, z, y]) => V(x, y, z))])); }   // repisa hasta la base del parabrisas
pon('piso', loft([-1.06, -.60, -.20, .30, .64].map((z, i) => { const w = [.16, .14, .125, .12, .12][i], h = [.40, .37, .335, .33, .33][i]; return [V(-w - .04, .205, z), V(-w, h - .03, z), V(-w + .03, h, z), V(w - .03, h, z), V(w, h - .03, z), V(w + .04, .205, z)]; })));
espejo(() => { pon('carbono', loft([[V(-.55, .215, -.60), V(-.19, .215, -.60)], [V(-.55, .228, -.72), V(-.19, .228, -.72)], [V(-.46, .40, -.985), V(-.19, .40, -.985)]])); pon('metal', tubo([[-.55, .225, -.60], [-.19, .225, -.60]], .007, 6)); });
const PED = { pedal_embrague: [-.105, .052, .070], pedal_freno: [0, .066, .072], pedal_acelerador: [.105, .046, .125] };
for (const [n, [dx, w, h]] of Object.entries(PED)) en(n, new THREE.Matrix4(), () => {
  pon('metal', caja(.016, .22, .018, .004).translate(0, -.11, 0)); en(null, mueve(0, -.225, .012, -.25), () => { pon('metal', caja(w, h, .010, .003)); for (let i = -1; i < 2; i++) en(null, mueve(0, i * h * .28, .006), () => pon('plastico', caja(w * .82, h * .13, .006, .002))); });
});
en(null, mueve(PX, .565, -.90), () => pon('plastico', caja(.30, .10, .10, .012)));
for (const x of [.32, .42]) en(null, mueve(x, .34, -.865, -.95), () => { pon('barra', disco(.016, .010, 8)); en(null, mueve(0, 0, .010), () => pon('colores', disco(.011, .008, 8), '#d3261f')); });   // botones de pie del copiloto

// ================= PALANCAS, PANTALLA DE DATOS Y BOTONERA =================
const PIV = { palanca_cambios: [-.112, .345, -.425], freno_mano: [-.008, .335, -.330] };
en('palanca_cambios', new THREE.Matrix4(), () => {
  pon('barra', tubo([[0, 0, 0], [-.004, .20, .008], [-.010, .36, .016]], .0125, 8));
  pon('plastico', loft([[.335, .013, .013], [.355, .021, .021], [.40, .025, .027], [.445, .024, .026], [.475, .020, .021], [.485, .015, .015]].map(([y, a, b]) => Array.from({ length: 10 }, (_, k) => { const f = -k * Math.PI / 5; return V(-.010 - (y - .36) * .03 + Math.cos(f) * a, y, .016 + (y - .36) * .05 + Math.sin(f) * b); })), { cerrado: true, tapas: true }));
  en(null, mueve(-.0137, .4855, .0222, -Math.PI / 2), () => pon('metal', new THREE.TorusGeometry(.011, .0022, 4, 10)));
});
en('freno_mano', new THREE.Matrix4(), () => { pon('barra', tubo([[0, 0, 0], [.002, .18, .006], [.005, .33, .010]], .0130, 8)); pon('colores', tubo([[.005, .32, .010], [.007, .455, .014]], .0185, 10), ROJ); en(null, mueve(.007, .4555, .014, -Math.PI / 2), () => { pon('metal', new THREE.TorusGeometry(.0165, .0022, 4, 12)); pon('barra', disco(.0145, .001, 10)); }); });
for (const [x, y, z] of Object.values(PIV)) for (const s of [-1, 1]) en(null, mueve(x + .026 * s, y - .02, z, 0, Math.PI / 2), () => pon('metal', placa([[-.070, -.012], [.070, -.012], [.022, .050], [-.022, .050]], .004)));
en(null, mueve(.055, .490, -.545, -.55, -.10), () => {
  pon('plastico', caja(.192, .122, .030, .008)); en(null, mueve(0, -.02, -.05), () => pon('barra', tubo([[0, 0, .04], [0, -.03, -.05]], .012, 6)));
  rotulo('pantalla_central', .168, .100, mueve(0, 0, .0156), (x, w, h) => {
    x.fillStyle = '#0a0c10'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; const t = (s, u, v, k, c) => { x.fillStyle = c; x.font = `800 ${h * k}px Arial`; x.fillText(s, w * u, h * v); };
    ['MOTOR', 'TRAMO', 'TEMP', 'DIF', 'RADIO'].forEach((s, i) => t(s, .10 + i * .20, .06, .065, i == 1 ? '#f4f5f7' : '#8a93a0')); x.fillStyle = '#5b626c'; x.fillRect(0, h * .115, w, h * .008);
    t('A META', .13, .20, .075, '#f07d1a'); t('0.00', .38, .22, .15, '#f07d1a'); t('00:00.0', .38, .36, .10, '#f4f5f7');
    x.strokeStyle = '#8a93a0'; x.lineWidth = 2; x.strokeRect(w * .03, h * .46, w * .42, h * .48); t('N', .13, .70, .34, '#57f03a'); t('0', .30, .64, .26, '#f4f5f7'); t('km/h', .32, .85, .08, '#aab2bd');
    [['86', '#2f7de1'], ['94', '#3fae4b'], ['4.6', '#3fae4b'], ['12.8', '#e6d42e']].forEach(([s, c], i) => { const u = .52 + (i % 2) * .16, v = .22 + Math.floor(i / 2) * .17; x.fillStyle = c; x.fillRect(w * u, h * v, w * .14, h * .13); t(s, u + .07, v + .07, .09, '#0a0c10'); });
    for (let i = 0; i < 4; i++) { x.strokeStyle = '#dfe4ea'; x.strokeRect(w * (.52 + (i % 2) * .16), h * (.62 + Math.floor(i / 2) * .17), w * .14, h * .13); } x.fillStyle = '#f0a02a'; x.fillRect(w * .86, h * .62, w * .11, h * .30); t('MAPA', .915, .72, .06, '#0a0c10'); t('1', .915, .84, .13, '#0a0c10');
  }, { px: 512, luz: 1, rugoso: .95 });
});
en(null, mueve(.040, .372, -.175, .12), () => {   // botonera entre asientos
  pon('plastico', caja(.150, .055, .250, .010)); pon('carbono', caja(.124, .058, .180, .004));
  for (let i = 0; i < 15; i++) en(null, mueve(-.040 + (i % 3) * .040, .029, -.070 + Math.floor(i / 3) * .035, -Math.PI / 2), () => { pon('barra', disco(.0142, .005, 10)); en(null, mueve(0, 0, .005), () => { pon(i == 2 ? 'colores' : 'panel', disco(.0112, .003, 10), i == 2 ? '#3fe06a' : undefined); en(null, mueve(0, 0, .003), () => { pon('barra', disco(.0092, .001, 10)); en(null, mueve(0, 0, .001), () => pon('vivo', caja(.007, .004, .0006, .0002))); }); }); });
  en(null, mueve(.045, .034, -.110), () => { pon('vivo', caja(.045, .016, .024, .003)); en(null, mueve(.012, .010, 0), () => pon('metal', tubo([[0, 0, 0], [.004, .016, -.006]], .003, 6))); });
  for (const x of [-.050, -.024]) en(null, mueve(x, .038, .108), () => { pon('barra', caja(.018, .022, .020, .003)); pon('colores', caja(.013, .012, .030, .003).rotateX(-.5).translate(0, .015, -.002), '#d3261f'); });
});

// ================= PUERTAS: panel alto y liso =================
espejo(() => {
  const S = [[-.80, .28], [-.62, .23], [.14, .23], [.26, .28]], f = (z, b) => [V(-.800, b, z), V(-.785, b + .06, z), V(-.768, .55, z), V(-.752, .74, z), V(-.738, .815, z), V(-.725, .852, z), V(-.722, .868, z)];
  pon('panel', loft(S.map(([z, b]) => f(z, b)))); const c = f(.26, .28); pon('panel', malla(c.slice(1, -1).flatMap((p, i) => [c[0], c[i + 2], p])));
  en(null, mueve(-.752, .755, -.44, 0, Math.PI / 2, 0), () => { pon('barra', placa([[-.055, -.030], [.055, -.030], [.045, .030], [-.045, .030]], .010, .003)); en(null, mueve(0, 0, .012), () => pon('metal', caja(.065, .010, .008, .002))); });
  pon('barra', tubo([[-.712, .30, -.62], [-.700, .60, .40]], .021)); pon('barra', tubo([[-.702, .58, -.68], [-.700, .28, .38]], .021));
  pon('metal', tubo([[-.695, .935, -.44], [-.700, .935, -.02], [-.660, 1.075, -.02], [-.640, 1.075, -.33], [-.695, .935, -.44]], .0045, 5)); pon('metal', tubo([[-.700, .935, -.24], [-.652, 1.075, -.20]], .0038, 5));   // marco de la ventanilla corrediza
  en(null, mueve(-.655, .36, .15), () => pon('panel', loft([[-.24, .20], [-.10, .27], [.14, .30], [.22, .28]].map(([z, h]) => [V(-.05, -.14, z), V(.035, -.14, z), V(.03, h - .20, z), V(.005, h - .16, z), V(-.035, h - .16, z), V(-.05, h - .19, z)]), { cerrado: true, tapas: true, inv: true })));
});

// ================= JAULA =================
const HZ = .44, A = V(-.552, 1.165, -.350), P1 = V(-.632, .925, -.785);
pon('barra', tubo([[-.700, .22, HZ], [-.700, .80, HZ], [-.640, 1.06, HZ], [-.565, 1.235, HZ], [-.48, 1.300, HZ], [.48, 1.300, HZ], [.565, 1.235, HZ], [.640, 1.06, HZ], [.700, .80, HZ], [.700, .22, HZ]], .021));
espejo(() => {
  pon('barra', tubo([[-.560, 1.255, HZ], [-.552, 1.272, .05], [-.522, 1.245, -.185], A, [-.585, 1.075, -.560], P1, [-.655, .845, -.830], [-.690, .60, -.76], [-.700, .22, -.70]], .022));
  pon('barra', tubo([A, [-.612, 1.010, -.430], [-.672, .845, -.530], [-.700, .58, -.62]], .0195));                                       // segunda pata: forma el triángulo
  const q = [A.clone(), V(-.578, 1.095, -.515), V(-.590, 1.075, -.400)]; pon('barra', malla([...q, q[0], q[2], q[1]]));                    // cartela
  pon('barra', tubo([[-.50, 1.290, HZ], [-.55, .80, .98], [-.46, .38, 1.45]], .020)); pon('barra', tubo([[-.46, 1.290, HZ + .01], [0, .98, .72], [.50, .60, 1.00]], .018));
});
for (const s of [-1, 1]) { // letrero sobre el refuerzo del pilar, mirando al piloto
  const a = A.clone(), b = P1.clone(); a.x *= -s; b.x *= -s; const c = a.clone().lerp(b, .46), ex = s < 0 ? a.clone().sub(b).negate() : b.clone().sub(a).negate(); ex.normalize(); if (ex.x < 0 && s > 0) ex.negate();
  let ez = V(...OJO).sub(c); ez.sub(ex.clone().multiplyScalar(ez.dot(ex))).normalize(); let ey = ez.clone().cross(ex); if (ey.y < 0) { ex.negate(); ey.negate(); } c.addScaledVector(ez, .0235);
  const m = new THREE.Matrix4().makeBasis(ex, ey, ez).setPosition(c); en(null, m, () => { pon('barra', caja(.250, .046, .006, .002)); rotulo('rotulo_pilar', .215, .032, mueve(0, 0, .0036), (x, w, h) => { x.fillStyle = '#0b0c0e'; x.fillRect(0, 0, w, h); x.fillStyle = '#b9bdc2'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * .86}px Arial`; x.fillText('ERAGAMES', w / 2, h * .54, w * .96); }, { luz: 1, rugoso: .95 }); });
}
pon('barra', tubo([[-.515, 1.245, -.185], [.515, 1.245, -.185]], .019)); pon('barra', tubo([[-.48, 1.288, HZ - .02], [.48, 1.262, -.16]], .016)); pon('barra', tubo([[.48, 1.288, HZ - .02], [-.48, 1.262, -.16]], .016));
pon('barra', tubo([[-.68, .82, HZ + .03], [.68, .82, HZ + .03]], .019));
en(null, mueve(-.19, 1.262, -.130, .25), () => { pon('vivo', caja(.170, .042, .050, .008)); for (const x of [-.045, .010]) en(null, mueve(x, 0, .0252), () => pon('panel', caja(.020, .020, .001, .0003))); });   // radio del techo

// ================= ASIENTOS =================
const hombro = () => { for (const s of [-1, 1]) en(null, mueve(.2105 * s, 1.105, .262, 0, Math.PI / 2 * s), () => rotulo('rotulo_cabecera', .075, .028, new THREE.Matrix4(), (x, a, b) => era(x, a, b, '#f4f5f7', '#25272c'), { px: 128 })); };
for (const s of [1, -1]) asiento(PX * s, { vivo: false, extra: hombro, frente: (x, w, h) => era(x, w, h, '#f4f5f7', '#25272c'), respaldo: (x, w, h) => era(x, w, h, '#f4f5f7', '#c2321f') });

// ================= PARTE TRASERA (sin referencia: genérica) =================
en(null, mueve(0, .47, .84), () => pon('panel', caja(.98, .26, .10, .015)));
en(null, mueve(0, .44, 1.20, -Math.PI / 2 + .06), () => {
  pon('plastico', new THREE.LatheGeometry([[.215, -.09], [.285, -.10], [.318, -.075], [.322, .075], [.285, .10], [.215, .09], [.205, .05]].map(p => new THREE.Vector2(...p)), 18).rotateX(Math.PI / 2));
  pon('barra', new THREE.LatheGeometry([[.212, .085], [.198, .070], [.188, .02], [.185, -.04]].map(p => new THREE.Vector2(...p)).reverse(), 18).rotateX(Math.PI / 2)); pon('barra', disco(.050, .055, 10));
  for (let i = 0; i < 16; i++) en(null, mueve(0, 0, .035, 0, 0, i * Math.PI / 8), () => pon('barra', caja(.016, .16, .022, .004).translate(0, .115, 0)));
});
pon('colores', cinta([[0, .37, .88], [0, .548, .93], [0, .556, 1.20], [0, .540, 1.48], [0, .38, 1.53]], .036), ROJ);

export function arma(forro) {
  ponForro(forro);
  const UB = { volante: colum, palanca_cambios: mueve(...PIV.palanca_cambios), freno_mano: mueve(...PIV.freno_mano), ...Object.fromEntries(Object.entries(PED).map(([n, [dx]]) => [n, mueve(PX + dx, .535, -.90, .10)])) };
  return construye({ UB, colum, ojo: OJO, nombre: 'i20_cabina' });
}
