// Escaladora low-poly para ERAGames (Three.js r160).
// Convención: 1 unidad = 1 metro, Y arriba, la persona mira hacia -Z (hacia el muro).
// Origen en el suelo, al pie del muro. Altura de la persona: 1.70 m.
//
// Esqueleto con pivotes en las articulaciones (nodos con nombre, para animar en el juego):
//   cadera > torso > cuello > cabeza
//                  > hombro_I > codo_I > mano_I      (I = izquierda = -X, D = derecha = +X)
//                  > hombro_D > codo_D > mano_D
//          > pierna_I > rodilla_I > pie_I
//          > pierna_D > rodilla_D > pie_D
// Los nodos animables llevan userData.anim = { eje, amp, fase } (el visor lo usa con "Animar").
// El muro va aparte en el nodo "muro" para poder quitarlo.
import * as THREE from 'three';

const mat = (name, color, extra = {}) =>
  new THREE.MeshStandardMaterial({ name, color, flatShading: true, roughness: 0.7, metalness: 0, ...extra });

function malla(geo, material, nombre) {
  const m = new THREE.Mesh(geo, material);
  if (nombre) m.name = nombre;
  return m;
}
// Segmento de extremidad que cuelga del pivote (de y=0 a y=-largo)
function segmento(rArriba, rAbajo, largo, material, nombre, prof = 1) {
  const g = new THREE.CylinderGeometry(rArriba, rAbajo, largo, 6);
  g.translate(0, -largo / 2, 0);
  g.scale(1, 1, prof);
  return malla(g, material, nombre);
}
const bola = (r, material, nombre) => malla(new THREE.IcosahedronGeometry(r, 0), material, nombre);
function pivote(nombre, x, y, z, rot = [0, 0, 0], anim) {
  const g = new THREE.Group();
  g.name = nombre;
  g.position.set(x, y, z);
  g.rotation.set(...rot);
  if (anim) g.userData.anim = anim;
  return g;
}

function texturaMuro() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6b7a99'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(255,255,255,.05)';
  for (let i = 0; i < 40; i++) g.fillRect((i * 97) % 256, (i * 53) % 256, 30, 3);
  g.fillStyle = '#2c3550';
  for (let y = 16; y < 256; y += 32) for (let x = 16; x < 256; x += 32) { g.beginPath(); g.arc(x, y, 3.5, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.6, 3.2);
  return t;
}

// Presa de escalada: piedra low-poly aplastada contra el muro
function presa(r, color, x, y, z, semilla) {
  const g = new THREE.IcosahedronGeometry(r, 0);
  const p = g.attributes.position;
  let s = semilla;
  for (let i = 0; i < p.count; i++) {
    s = (s * 16807) % 2147483647;
    const k = 0.8 + (s / 2147483647) * 0.4;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * 0.55);
  }
  g.computeVertexNormals();
  const m = malla(g, mat('presa', color, { roughness: 0.9 }), 'presa');
  m.position.set(x, y, z);
  return m;
}

export function crearEscaladora() {
  const piel = mat('piel', 0xc68c5f);
  const playera = mat('playera', 0x2f5bd3);
  const pantalon = mat('pantalon', 0x3a3d46);
  const casco = mat('casco', 0xf04e23, { roughness: 0.4 });
  const arnes = mat('arnes', 0x15171b);
  const arnesAcento = mat('arnes_acento', 0xf2c94c);
  const zapato = mat('zapato', 0xf2c94c, { roughness: 0.6 });
  const suela = mat('suela', 0x1a1a1a);
  const pelo = mat('pelo', 0x3b2416);
  const ojo = mat('ojo', 0x141414);
  const tiza = mat('bolsa_tiza', 0xeeeeee);

  const raiz = new THREE.Group();
  raiz.name = 'escaladora';

  // ---------- muro con presas ----------
  const muro = new THREE.Group();
  muro.name = 'muro';
  const panel = malla(new THREE.BoxGeometry(2.6, 3.2, 0.14), new THREE.MeshStandardMaterial({ name: 'muro', map: texturaMuro(), roughness: 0.9 }), 'panel');
  panel.position.set(0, 1.6, -0.07);
  muro.add(panel);
  muro.add(malla(new THREE.BoxGeometry(2.7, 0.1, 0.2), mat('marco', 0x2a3045), 'remate'));
  muro.children[1].position.set(0, 3.22, -0.07);
  const colores = [0xf04e23, 0xf2c94c, 0x2fbf71, 0x9b5de5, 0x00b4d8, 0xff70a6];
  let s = 7;
  for (let i = 0; i < 26; i++) {
    s = (s * 16807) % 2147483647; const x = -1.15 + (s / 2147483647) * 2.3;
    s = (s * 16807) % 2147483647; const y = 0.35 + (s / 2147483647) * 2.7;
    s = (s * 16807) % 2147483647; const r = 0.035 + (s / 2147483647) * 0.04;
    muro.add(presa(r, colores[i % colores.length], x, y, 0.02, s));
  }
  raiz.add(muro);

  // ---------- cuerpo ----------
  // Pelvis a 1.42 m del suelo (pies en presas), 0.27 m separada del muro
  const cadera = pivote('cadera', 0.05, 1.42, 0.27, [0.12, 0, 0.05], { eje: 'y', amp: 0.04, fase: 0 });
  raiz.add(cadera);
  const pelvis = segmento(0.165, 0.175, 0.2, pantalon, 'pelvis', 0.7);
  pelvis.position.y = 0.1;
  cadera.add(pelvis);
  // Arnés: cinturón y perneras
  const cinturon = malla(new THREE.TorusGeometry(0.175, 0.028, 4, 10), arnes, 'arnes_cinturon');
  cinturon.rotation.x = Math.PI / 2; cinturon.scale.set(1, 0.7, 1); cinturon.position.y = 0.06;
  cadera.add(cinturon);
  const anillo = malla(new THREE.TorusGeometry(0.03, 0.01, 4, 8), arnesAcento, 'anillo_arnes');
  anillo.position.set(0, -0.02, -0.12);
  cadera.add(anillo);
  const bolsa = segmento(0.06, 0.055, 0.11, tiza, 'bolsa_tiza');
  bolsa.position.set(0, 0.07, 0.14);
  cadera.add(bolsa);

  // Torso (se inclina hacia el muro)
  const torso = pivote('torso', 0, 0.18, 0, [0.1, 0, -0.04], { eje: 'z', amp: 0.05, fase: 1 });
  cadera.add(torso);
  const pecho = segmento(0.165, 0.205, 0.46, playera, 'pecho', 0.64);
  pecho.rotation.x = Math.PI; // ancho arriba (hombros)
  pecho.position.y = 0;
  torso.add(pecho);

  const cuello = pivote('cuello', 0, 0.48, 0, [-0.35, 0.25, 0], { eje: 'y', amp: 0.12, fase: 2 });
  torso.add(cuello);
  cuello.add(segmento(0.045, 0.05, 0.08, piel, 'cuello_malla').translateY(0.08));
  const cabeza = new THREE.Group();
  cabeza.name = 'cabeza';
  cabeza.position.y = 0.17;
  cuello.add(cabeza);
  const craneo = bola(0.105, piel, 'cara');
  craneo.geometry = new THREE.IcosahedronGeometry(0.105, 1);
  craneo.scale.set(0.92, 1.12, 1);
  cabeza.add(craneo);
  for (const l of [-1, 1]) {
    const o = malla(new THREE.BoxGeometry(0.02, 0.025, 0.01), ojo, 'ojo');
    o.position.set(l * 0.035, 0.015, -0.1);
    cabeza.add(o);
  }
  const nariz = malla(new THREE.ConeGeometry(0.016, 0.035, 4), piel, 'nariz');
  nariz.rotation.x = -Math.PI / 2; nariz.position.set(0, -0.01, -0.11);
  cabeza.add(nariz);
  const cascoMalla = malla(new THREE.SphereGeometry(0.122, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), casco, 'casco');
  cascoMalla.position.y = 0.025; cascoMalla.scale.set(1, 1.05, 1.08);
  cabeza.add(cascoMalla);
  const visera = malla(new THREE.BoxGeometry(0.2, 0.015, 0.05), casco, 'casco_visera');
  visera.position.set(0, 0.03, -0.12);
  cabeza.add(visera);
  const coleta = malla(new THREE.ConeGeometry(0.045, 0.2, 5), pelo, 'coleta');
  coleta.position.set(0, -0.04, 0.13); coleta.rotation.x = -2.5;
  cabeza.add(coleta);

  // Brazos: hombro (pivote) > brazo > codo > antebrazo > mano
  function brazo(lado, rotHombro, rotCodo, anim) {
    const L = lado < 0 ? 'I' : 'D';
    const hombro = pivote('hombro_' + L, lado * 0.215, 0.42, 0, rotHombro, anim);
    hombro.add(bola(0.075, playera, 'hombro_bola_' + L));
    hombro.add(segmento(0.07, 0.058, 0.29, playera, 'brazo_' + L));
    const codo = pivote('codo_' + L, 0, -0.29, 0, rotCodo, { eje: 'x', amp: 0.15, fase: lado });
    codo.add(bola(0.056, piel, 'codo_bola_' + L));
    codo.add(segmento(0.056, 0.044, 0.26, piel, 'antebrazo_' + L));
    const mano = new THREE.Group();
    mano.name = 'mano_' + L;
    mano.position.y = -0.26;
    const palma = malla(new THREE.BoxGeometry(0.085, 0.1, 0.045), piel, 'palma_' + L);
    palma.position.y = -0.045;
    mano.add(palma);
    codo.add(mano);
    hombro.add(codo);
    torso.add(hombro);
    return mano;
  }
  // Derecha estirada hacia arriba; izquierda doblada a la altura de la cabeza
  const manoD = brazo(1, [0.35, 0, 2.75], [0.15, 0, 0.1], { eje: 'z', amp: 0.12, fase: 0 });
  const manoI = brazo(-1, [0.5, 0, -2.05], [0.2, 0, -0.75], { eje: 'z', amp: 0.12, fase: Math.PI });

  // Piernas: pierna (pivote cadera) > muslo > rodilla > espinilla > pie
  function pierna(lado, rotCadera, rotRodilla, rotPie, anim) {
    const L = lado < 0 ? 'I' : 'D';
    const p = pivote('pierna_' + L, lado * 0.095, 0, 0, rotCadera, anim);
    p.add(segmento(0.1, 0.078, 0.43, pantalon, 'muslo_' + L));
    const rodilla = pivote('rodilla_' + L, 0, -0.43, 0, rotRodilla, { eje: 'x', amp: 0.2, fase: lado * 2 });
    rodilla.add(bola(0.078, pantalon, 'rodilla_bola_' + L));
    rodilla.add(segmento(0.075, 0.055, 0.41, pantalon, 'espinilla_' + L));
    const pie = pivote('pie_' + L, 0, -0.41, 0, rotPie);
    const zap = malla(new THREE.BoxGeometry(0.1, 0.09, 0.26), zapato, 'zapato_' + L);
    zap.position.set(0, -0.035, -0.07);
    const sue = malla(new THREE.BoxGeometry(0.095, 0.02, 0.26), suela, 'suela_' + L);
    sue.position.set(0, -0.08, -0.07);
    pie.add(zap, sue);
    rodilla.add(pie);
    p.add(rodilla);
    cadera.add(p);
    return pie;
  }
  // Izquierda subida en "rana" a una presa alta; derecha casi recta en una presa baja
  const pieI = pierna(-1, [0.55, 0, -1.0], [-1.55, 0, 0], [0.9, 0, 0.3], { eje: 'z', amp: 0.1, fase: 0.5 });
  const pieD = pierna(1, [0.15, 0, 0.32], [-0.35, 0, 0], [0.2, 0, 0], { eje: 'z', amp: 0.06, fase: 2.5 });

  // Presas justo donde están manos y pies (calculadas con la pose)
  raiz.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  const sujetas = [[manoD, 0xf04e23, -0.09], [manoI, 0x2fbf71, -0.09], [pieI, 0xf2c94c, -0.1], [pieD, 0x9b5de5, -0.1]];
  sujetas.forEach(([n, color, dy], i) => {
    n.localToWorld(v.set(0, dy, -0.05));
    muro.add(presa(0.06, color, v.x, v.y, 0.03, 101 + i * 13));
  });

  // Cuerda: del anillo del arnés al suelo, y enrollada sobre el piso
  anillo.updateMatrixWorld(true);
  const a = anillo.getWorldPosition(new THREE.Vector3());
  const curva = new THREE.CatmullRomCurve3([
    a, new THREE.Vector3(a.x + 0.05, a.y - 0.3, a.z + 0.04), new THREE.Vector3(a.x + 0.2, 0.45, 0.45),
    new THREE.Vector3(0.45, 0.24, 0.7), new THREE.Vector3(0.9, 0.24, 0.75), new THREE.Vector3(1.0, 0.24, 0.45),
  ]);
  raiz.add(malla(new THREE.TubeGeometry(curva, 40, 0.012, 5), mat('cuerda', 0xe63946, { roughness: 0.8 }), 'cuerda'));
  // Colchoneta
  const colchon = malla(new THREE.BoxGeometry(2.2, 0.22, 1.1), mat('colchoneta', 0x1b2a5c, { roughness: 0.95 }), 'colchoneta');
  colchon.position.set(0, 0.11, 0.62);
  raiz.add(colchon);

  raiz.userData = { nombre: 'Escaladora', altura: 1.7 };
  return raiz;
}

export const PERSONAS = [{ id: 'escaladora', nombre: 'Escaladora', crear: crearEscaladora }];
