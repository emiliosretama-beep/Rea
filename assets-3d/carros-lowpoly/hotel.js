// Hotel ERA: hotel low-poly en corte (casa de muñecas) con habitaciones decoradas y NPCs.
// Convención: 1 unidad = 1 metro, Y arriba, fachada abierta hacia +Z (por ahí se mira).
// Origen en el suelo, centrado. 10 m de ancho, 6 m de fondo, 2 pisos de 3 m.
//
// Datos para el visor (viajan como "extras" del glTF):
//   - Cada zona (lobby y habitaciones) tiene userData.foco = { nombre, camara:[x,y,z], mira:[x,y,z] }.
//   - Cada NPC tiene userData.dice = "frase" y articulaciones con userData.anim = { eje, amp, fase, vel }.
//   - La raíz lleva userData.autoAnimar = true y userData.escala (tamaño de la vista).
import * as THREE from 'three';

// ---------- materiales y texturas ----------
const cacheMat = {};
function mat(name, color, extra = {}) {
  const k = name + color + JSON.stringify(extra);
  return (cacheMat[k] ??= new THREE.MeshStandardMaterial({ name, color, flatShading: true, roughness: 0.75, metalness: 0, ...extra }));
}
const luz = (name, color, intensidad = 1.4) => mat(name, color, { emissive: color, emissiveIntensity: intensidad, roughness: 0.4 });

function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const matTextura = (name, map, extra = {}) => new THREE.MeshStandardMaterial({ name, map, roughness: 0.7, ...extra });

function cuadro(estilo) {
  return lienzo(256, 192, (g, w, h) => {
    if (estilo === 'atardecer') {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff9a5a'); gr.addColorStop(0.6, '#f04e23'); gr.addColorStop(1, '#2b1d4d');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(w / 2, h * 0.62, 34, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1b1440'; g.fillRect(0, h * 0.7, w, h * 0.3);
    } else if (estilo === 'olas') {
      g.fillStyle = '#7fd3f2'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(200, 40, 22, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 4; i++) { g.fillStyle = ['#1f8fc4', '#1a6fa3', '#155a86', '#f2d49b'][i]; g.fillRect(0, 100 + i * 24, w, 24); }
    } else if (estilo === 'juego') {
      g.fillStyle = '#10132a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2fbf71'; g.fillRect(0, h - 40, w, 40);
      g.fillStyle = '#f04e23'; g.fillRect(60, h - 70, 30, 30);
      g.fillStyle = '#f2c94c'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(120 + i * 25, 90, 7, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#fff'; g.font = 'bold 22px Arial'; g.fillText('NIVEL 3', 12, 30);
    } else if (estilo === 'zen') {
      g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#2d2a26'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, 60, 0.3, Math.PI * 1.85); g.stroke();
    } else {
      g.fillStyle = '#1d2f6f'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f04e23'; g.fillRect(30, 30, 90, 130);
      g.fillStyle = '#f2c94c'; g.beginPath(); g.arc(175, 80, 45, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(140, 140, 90, 20);
    }
    g.strokeStyle = '#1a1208'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
  });
}
function letrero() {
  return lienzo(512, 128, (g, w, h) => {
    g.fillStyle = '#f04e23'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.font = 'bold 82px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('HOTEL ERA', w / 2, h / 2 + 4);
  });
}
function noche() {
  return lienzo(128, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1530'); gr.addColorStop(1, '#2a3f7a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; for (let i = 0; i < 14; i++) g.fillRect((i * 37) % w, (i * 53) % 70, 2, 2);
    g.fillStyle = '#f6e7b0'; g.beginPath(); g.arc(92, 30, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0d1226'; g.fillRect(0, 96, 30, 32); g.fillRect(36, 84, 22, 44); g.fillRect(64, 100, 40, 28);
  });
}

// ---------- piezas ----------
function caja(w, h, d, x, y, z, material, nombre) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  if (nombre) m.name = nombre;
  return m;
}
function cil(rA, rB, h, x, y, z, material, nombre, segs = 8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rA, rB, h, segs), material);
  m.position.set(x, y, z);
  if (nombre) m.name = nombre;
  return m;
}
function grupo(nombre, x = 0, y = 0, z = 0, roty = 0) {
  const g = new THREE.Group();
  g.name = nombre;
  g.position.set(x, y, z);
  g.rotation.y = roty;
  return g;
}
function planta(x, z, alto = 1) {
  const g = grupo('planta', x, 0, z);
  g.add(cil(0.18, 0.14, 0.35, 0, 0.175, 0, mat('maceta', 0xc8643b)));
  const hojas = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 * alto, 0), mat('hojas', 0x2f8f4e));
  hojas.position.y = 0.35 + 0.3 * alto; hojas.scale.y = 1.3;
  const hojas2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 * alto, 0), mat('hojas_claras', 0x4cbf6a));
  hojas2.position.set(0.12, 0.55 + 0.45 * alto, 0.05);
  g.add(hojas, hojas2);
  return g;
}
function lampara(x, y, z, colorPantalla = 0xffe3a3) {
  const g = grupo('lampara', x, y, z);
  g.add(cil(0.1, 0.12, 0.05, 0, 0.025, 0, mat('metal', 0x8a8f96, { metalness: 0.6 })));
  g.add(cil(0.02, 0.02, 0.4, 0, 0.25, 0, mat('metal', 0x8a8f96, { metalness: 0.6 })));
  g.add(cil(0.1, 0.17, 0.2, 0, 0.5, 0, luz('pantalla_lampara', colorPantalla, 0.9)));
  return g;
}
function cama(x, z, ancho, colorCobija, roty = 0) {
  const g = grupo('cama', x, 0, z, roty);
  g.add(caja(ancho, 0.3, 2.0, 0, 0.15, 0, mat('madera', 0x7a4f2e), 'cama_base'));
  g.add(caja(ancho - 0.06, 0.18, 1.94, 0, 0.39, 0, mat('colchon', 0xf3f1ea), 'colchon'));
  g.add(caja(ancho - 0.02, 0.06, 1.3, 0, 0.5, 0.3, mat('cobija', colorCobija), 'cobija'));
  g.add(caja(ancho, 0.9, 0.08, 0, 0.45, -1.0, mat('madera', 0x7a4f2e), 'cabecera'));
  const n = ancho > 1.2 ? 2 : 1;
  for (let i = 0; i < n; i++) g.add(caja(0.55, 0.12, 0.32, n === 1 ? 0 : (i ? 0.38 : -0.38), 0.55, -0.72, mat('almohada', 0xffffff), 'almohada'));
  return g;
}
function cuadroPared(estilo, x, y, z, w = 0.9, h = 0.68, roty = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matTextura('cuadro_' + estilo, cuadro(estilo)));
  m.position.set(x, y, z); m.rotation.y = roty; m.name = 'cuadro';
  return m;
}
function ventana(x, y, z, w = 1.2, h = 1.2) {
  const g = grupo('ventana', x, y, z);
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), matTextura('vista_noche', noche(), { emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0 })));
  g.children[0].material.emissive = new THREE.Color(0x1a2a55);
  const marco = mat('marco_ventana', 0xf3f1ea);
  g.add(caja(w + 0.12, 0.08, 0.06, 0, h / 2, 0.02, marco), caja(w + 0.12, 0.08, 0.06, 0, -h / 2, 0.02, marco));
  g.add(caja(0.08, h, 0.06, -w / 2, 0, 0.02, marco), caja(0.08, h, 0.06, w / 2, 0, 0.02, marco), caja(0.05, h, 0.05, 0, 0, 0.02, marco));
  return g;
}
function tapete(x, z, w, d, color, redondo = false) {
  const m = redondo ? cil(w / 2, w / 2, 0.02, x, 0.01, z, mat('tapete', color), 'tapete', 16) : caja(w, 0.02, d, x, 0.01, z, mat('tapete', color), 'tapete');
  return m;
}

// ---------- NPC ----------
// Persona low-poly de 1.70 m que mira hacia +Z. Articulaciones con nombre (prefijo_*) y userData.anim.
// pose: 'pie' | 'saludo' | 'sentado' | 'brazos_arriba'
function npc(prefijo, { piel = 0xc68c5f, camisa = 0x2f5bd3, pantalon = 0x3a3d46, pelo = 0x3b2416, zapato = 0x1a1a1a, pose = 'pie', escala = 1, gorra = null, dice = '' }) {
  const P = s => prefijo + '_' + s;
  const mPiel = mat('piel', piel), mCamisa = mat('ropa', camisa), mPant = mat('pantalon', pantalon), mPelo = mat('pelo', pelo);
  const seg = (rA, rB, largo, m, nombre, prof = 1) => {
    const g = new THREE.CylinderGeometry(rA, rB, largo, 6);
    g.translate(0, -largo / 2, 0); g.scale(1, 1, prof);
    const me = new THREE.Mesh(g, m); me.name = nombre; return me;
  };
  const bola = (r, m, nombre) => { const me = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), m); me.name = nombre; return me; };
  const piv = (nombre, x, y, z, rot, anim) => {
    const g = new THREE.Group(); g.name = P(nombre); g.position.set(x, y, z); g.rotation.set(...rot);
    if (anim) g.userData.anim = anim; return g;
  };

  const raiz = new THREE.Group();
  raiz.name = 'npc_' + prefijo;
  raiz.scale.setScalar(escala);
  raiz.userData.dice = dice;
  const sentado = pose === 'sentado';
  const cadera = piv('cadera', 0, sentado ? 0.5 : 0.92, 0, [0, 0, 0], { eje: 'y', amp: 0.035, fase: escala * 3, vel: 1.2 });
  raiz.add(cadera);
  const pelvis = seg(0.165, 0.175, 0.2, mPant, P('pelvis'), 0.7); pelvis.position.y = 0.1; cadera.add(pelvis);
  const torso = piv('torso', 0, 0.18, 0, [sentado ? -0.05 : 0, 0, 0], { eje: 'z', amp: 0.04, fase: 1, vel: 1 });
  cadera.add(torso);
  const pecho = seg(0.165, 0.205, 0.46, mCamisa, P('pecho'), 0.64); pecho.rotation.x = Math.PI; torso.add(pecho);
  const cuello = piv('cuello', 0, 0.48, 0, [0, 0, 0], { eje: 'y', amp: 0.3, fase: 2, vel: 0.6 });
  torso.add(cuello);
  const cabeza = new THREE.Group(); cabeza.name = P('cabeza'); cabeza.position.y = 0.17; cuello.add(cabeza);
  const cara = new THREE.Mesh(new THREE.IcosahedronGeometry(0.105, 1), mPiel); cara.scale.set(0.92, 1.12, 1); cara.name = P('cara');
  cabeza.add(cara);
  for (const l of [-1, 1]) { const o = caja(0.02, 0.025, 0.01, l * 0.035, 0.015, 0.1, mat('ojo', 0x141414), P('ojo')); cabeza.add(o); }
  const pel = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.55), gorra != null ? mat('gorra', gorra) : mPelo);
  pel.position.set(0, 0.02, -0.01); pel.name = P(gorra != null ? 'gorra' : 'pelo');
  cabeza.add(pel);
  if (gorra != null) cabeza.add(caja(0.2, 0.02, 0.09, 0, 0.04, 0.11, mat('gorra', gorra), P('visera')));

  const poses = {
    pie: { hD: [0, 0, -0.12], hI: [0, 0, 0.12], cD: [-0.15, 0, 0], cI: [-0.15, 0, 0], aD: { eje: 'x', amp: 0.08, fase: 0, vel: 1 }, aI: { eje: 'x', amp: 0.08, fase: Math.PI, vel: 1 } },
    saludo: { hD: [0, 0, -2.7], hI: [0, 0, 0.12], cD: [0, 0, -0.3], cI: [-0.15, 0, 0], aD: { eje: 'z', amp: 0.35, fase: 0, vel: 6 }, aI: null },
    sentado: { hD: [-0.9, 0, -0.1], hI: [-0.9, 0, 0.1], cD: [-0.6, 0, 0], cI: [-0.6, 0, 0], aD: { eje: 'x', amp: 0.08, fase: 0, vel: 3 }, aI: { eje: 'x', amp: 0.08, fase: 1.5, vel: 3 } },
    brazos_arriba: { hD: [0, 0, -2.9], hI: [0, 0, 2.9], cD: [0, 0, 0], cI: [0, 0, 0], aD: { eje: 'z', amp: 0.2, fase: 0, vel: 1 }, aI: { eje: 'z', amp: 0.2, fase: 0, vel: 1 } },
  }[pose];
  function brazo(L, x, rotH, rotC, anim) {
    const h = piv('hombro_' + L, x, 0.42, 0, rotH, anim);
    h.add(bola(0.072, mCamisa, P('hombro_bola_' + L)), seg(0.068, 0.056, 0.29, mCamisa, P('brazo_' + L)));
    const c = piv('codo_' + L, 0, -0.29, 0, rotC);
    c.add(bola(0.054, mPiel, P('codo_bola_' + L)), seg(0.054, 0.043, 0.26, mPiel, P('antebrazo_' + L)));
    c.add(caja(0.08, 0.1, 0.045, 0, -0.31, 0, mPiel, P('mano_' + L)));
    h.add(c); torso.add(h);
  }
  // Derecha (D) en -X porque la persona mira hacia +Z
  brazo('D', -0.215, poses.hD, poses.cD, poses.aD);
  brazo('I', 0.215, poses.hI, poses.cI, poses.aI);
  function pierna(L, x, rotP, rotR, anim) {
    const p = piv('pierna_' + L, x, 0, 0, rotP, anim);
    p.add(seg(0.098, 0.076, 0.43, mPant, P('muslo_' + L)));
    const r = piv('rodilla_' + L, 0, -0.43, 0, rotR);
    r.add(bola(0.076, mPant, P('rodilla_bola_' + L)), seg(0.073, 0.054, 0.41, mPant, P('espinilla_' + L)));
    r.add(caja(0.1, 0.08, 0.24, 0, -0.44, 0.06, mat('zapato', zapato), P('zapato_' + L)));
    p.add(r); cadera.add(p);
  }
  const rp = sentado ? [-1.5, 0, 0] : [0, 0, 0];
  const rr = sentado ? [1.5, 0, 0] : [0, 0, 0];
  pierna('D', -0.095, rp, rr, sentado ? { eje: 'z', amp: 0.05, fase: 0, vel: 2 } : null);
  pierna('I', 0.095, rp, rr, null);
  return raiz;
}

// ---------- habitaciones ----------
const H = 3, FONDO = 6, Z0 = -FONDO / 2;
function cuarto(nombre, etiqueta, x0, x1, piso, colorPared, colorPiso) {
  const ancho = x1 - x0, cx = (x0 + x1) / 2, y0 = piso * H;
  const g = grupo(nombre, cx, y0, 0);
  g.userData.foco = { nombre: etiqueta, camara: [cx, y0 + 1.7, 3.9], mira: [cx, y0 + 0.95, -1.2] };
  g.add(caja(ancho, 0.1, FONDO, 0, 0.05, 0, mat('piso', colorPiso), 'piso'));
  g.add(caja(ancho, H, 0.12, 0, H / 2, Z0 + 0.06, mat('pared', colorPared), 'pared_fondo'));
  g.add(caja(ancho, 0.12, 0.04, 0, 0.16, Z0 + 0.14, mat('zoclo', 0xf3f1ea), 'zoclo'));
  return { g, ancho, suelo: 0.1 };
}

export function crearHotel() {
  const raiz = new THREE.Group();
  raiz.name = 'hotel';
  raiz.userData = { nombre: 'Hotel ERA', autoAnimar: true, escala: 2.1 };
  const fachada = mat('fachada', 0xe8e1d3), acento = mat('acento', 0xf04e23), oscuro = mat('oscuro', 0x2a3045);

  // ===== Planta baja: Lobby (x -5..1) =====
  {
    const { g } = cuarto('lobby', 'Lobby', -5, 1, 0, 0xcfe3e8, 0xd9c7a6);
    g.add(tapete(0.2, 0.6, 2.6, 1.8, 0x1d2f6f));
    // Recepción
    g.add(caja(2.4, 1.05, 0.6, -0.6, 0.62, -1.6, mat('madera', 0x7a4f2e), 'recepcion'));
    g.add(caja(2.5, 0.06, 0.7, -0.6, 1.17, -1.6, mat('marmol', 0xf3f1ea), 'recepcion_cubierta'));
    g.add(caja(1.6, 0.18, 0.02, -0.6, 0.75, -1.29, acento, 'recepcion_franja'));
    g.add(cil(0.04, 0.04, 0.06, -0.1, 1.23, -1.5, luz('timbre', 0xf2c94c, 0.4), 'timbre'));
    g.add(caja(0.35, 0.25, 0.03, -1.2, 1.32, -1.75, mat('monitor', 0x15171b), 'monitor'));
    g.add(caja(1.6, 0.5, 0.04, -0.6, 2.25, Z0 + 0.14, mat('llaves', 0x5b3a22), 'tablero_llaves'));
    for (let i = 0; i < 8; i++) g.add(caja(0.06, 0.1, 0.02, -1.25 + i * 0.18, 2.25, Z0 + 0.17, mat('llave', 0xf2c94c, { metalness: 0.6 })));
    const recep = npc('recepcionista', { camisa: 0x1d2f6f, pantalon: 0x1b1b22, pelo: 0x1a1210, piel: 0x8d5a3b, dice: '¡Bienvenido al Hotel ERA! ¿Tiene reservación?' });
    recep.position.set(-0.6, 0.1, -2.25);
    g.add(recep);
    // Elevador y escalera
    g.add(caja(1.1, 2.2, 0.05, 1.7, 1.2, Z0 + 0.15, mat('elevador', 0xa7adb5, { metalness: 0.7, roughness: 0.3 }), 'elevador'));
    g.add(caja(0.02, 2.2, 0.06, 1.7, 1.2, Z0 + 0.18, oscuro));
    g.add(caja(0.4, 0.12, 0.03, 1.7, 2.45, Z0 + 0.16, luz('indicador', 0xf04e23, 1), 'indicador_piso'));
    for (let i = 0; i < 9; i++) g.add(caja(0.9, 0.2, 0.45, -2.45, 0.2 + i * 0.32, Z0 + 0.4 + i * 0.32, mat('escalon', 0xb7a27e), 'escalon'));
    // Sala de espera
    const sofa = grupo('sofa', 1.0, 0.1, 0.0, 0);
    sofa.add(caja(1.8, 0.4, 0.8, 0, 0.2, 0, mat('sofa', 0xf04e23)), caja(1.8, 0.6, 0.2, 0, 0.5, -0.3, mat('sofa', 0xf04e23)));
    sofa.add(caja(0.18, 0.55, 0.8, -0.9, 0.3, 0, mat('sofa_brazo', 0xd2401b)), caja(0.18, 0.55, 0.8, 0.9, 0.3, 0, mat('sofa_brazo', 0xd2401b)));
    g.add(sofa);
    g.add(caja(1.0, 0.06, 0.55, 1.0, 0.45, 1.0, mat('vidrio_mesa', 0x9fd0e0, { transparent: true, opacity: 0.6 }), 'mesa_centro'));
    for (const [x, z] of [[0.6, 0.82], [1.4, 0.82], [0.6, 1.18], [1.4, 1.18]]) g.add(cil(0.025, 0.025, 0.35, x, 0.27, z, mat('metal', 0x8a8f96, { metalness: 0.6 })));
    g.add(cil(0.05, 0.04, 0.1, 0.8, 0.53, 1.0, mat('taza', 0xffffff)));
    const huesped = npc('huesped_lobby', { camisa: 0x2fbf71, pantalon: 0x2d3a5a, pelo: 0xb5651d, pose: 'sentado', dice: 'El café del lobby es el mejor de la ciudad.' });
    huesped.position.set(1.3, 0.0, 0.05);
    g.add(huesped);
    // Botones con carrito de maletas
    const carrito = grupo('carrito_maletas', -2.0, 0.1, 1.4, 0.3);
    carrito.add(caja(1.0, 0.05, 0.55, 0, 0.18, 0, mat('dorado', 0xd4a73a, { metalness: 0.7, roughness: 0.3 })));
    for (const x of [-0.45, 0.45]) carrito.add(cil(0.02, 0.02, 1.4, x, 0.9, -0.2, mat('dorado', 0xd4a73a, { metalness: 0.7, roughness: 0.3 })));
    carrito.add(cil(0.02, 0.02, 0.92, 0, 1.6, -0.2, mat('dorado', 0xd4a73a, { metalness: 0.7, roughness: 0.3 })).rotateZ(Math.PI / 2));
    carrito.add(caja(0.5, 0.65, 0.25, -0.2, 0.53, 0, mat('maleta', 0x2f5bd3)), caja(0.4, 0.45, 0.22, 0.25, 0.43, 0.05, mat('maleta', 0xf2c94c)), caja(0.35, 0.3, 0.2, -0.15, 1.0, 0.02, mat('maleta', 0x9b5de5)));
    for (const x of [-0.4, 0.4]) carrito.add(cil(0.07, 0.07, 0.05, x, 0.07, 0.2, oscuro).rotateZ(Math.PI / 2));
    g.add(carrito);
    const botones = npc('botones', { camisa: 0xc0392b, pantalon: 0x1b1b22, gorra: 0xc0392b, piel: 0xe0ac7e, pose: 'saludo', dice: 'Le llevo sus maletas a la habitación.' });
    botones.position.set(-1.1, 0.1, 1.9); botones.rotation.y = -0.3;
    g.add(botones);
    g.add(planta(-2.6, 2.4, 1.2), planta(2.6, -2.4, 1));
    g.add(cuadroPared('abstracto', 0.68, 2.0, Z0 + 0.13, 0.75, 0.6));
    // Candil
    g.add(cil(0.015, 0.015, 0.6, -0.6, 2.6, 0.3, oscuro));
    g.add(cil(0.45, 0.25, 0.25, -0.6, 2.2, 0.3, luz('candil', 0xffe3a3, 1.2), 'candil', 8));
    raiz.add(g);
  }

  // ===== Planta baja: 101 Suite (x 1..5) =====
  {
    const { g, ancho } = cuarto('habitacion_101', 'Hab. 101 · Suite', 1, 5, 0, 0x5b3f6e, 0x8a5a3c);
    g.add(tapete(0, 0.3, 2.4, 2.0, 0xc9a227));
    g.add(cama(0, -1.6, 1.8, 0x7b2d8e));
    g.add(caja(0.45, 0.5, 0.4, -1.3, 0.35, -2.4, mat('madera', 0x7a4f2e)), caja(0.45, 0.5, 0.4, 1.3, 0.35, -2.4, mat('madera', 0x7a4f2e)));
    g.add(lampara(-1.3, 0.6, -2.4), lampara(1.3, 0.6, -2.4));
    g.add(cuadroPared('atardecer', 0, 2.1, Z0 + 0.13, 1.3, 0.8));
    g.add(ventana(1.4, 1.75, Z0 + 0.13, 0.7, 1.0));
    const sillon = grupo('sillon', 1.35, 0.1, 1.2, -0.6);
    sillon.add(caja(0.8, 0.4, 0.8, 0, 0.2, 0, mat('terciopelo', 0xc9a227)), caja(0.8, 0.7, 0.18, 0, 0.55, -0.32, mat('terciopelo', 0xc9a227)));
    g.add(sillon);
    const lector = npc('huesped_101', { camisa: 0xf2f2f2, pantalon: 0x5b3f6e, pelo: 0x6e6e6e, pose: 'sentado', dice: 'Shh... estoy en la mejor parte del libro.' });
    lector.position.set(-0.4, 0.0, -0.85);
    lector.add(caja(0.22, 0.03, 0.16, 0, 0.82, 0.42, mat('libro', 0x2f5bd3), 'libro'));
    g.add(lector);
    g.add(planta(-ancho / 2 + 0.4, 2.3, 0.9));
    raiz.add(g);
  }

  // ===== Primer piso: 201 Playera, 202 Gamer, 203 Spa =====
  const t = 10 / 3;
  {
    const { g } = cuarto('habitacion_201', 'Hab. 201 · Playera', -5, -5 + t, 1, 0xbfe9f5, 0xf2d49b);
    g.add(cama(-0.75, -1.6, 1.0, 0x1f8fc4), cama(0.75, -1.6, 1.0, 0xf2c94c));
    g.add(caja(0.4, 0.45, 0.4, 0, 0.32, -2.4, mat('madera_clara', 0xd9b382)), lampara(0, 0.55, -2.4, 0xbff3ff));
    g.add(cuadroPared('olas', -0.75, 2.1, Z0 + 0.13, 0.9, 0.6), ventana(0.85, 1.9, Z0 + 0.13, 0.8, 0.9));
    const tabla = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.4, 2, 8), mat('tabla_surf', 0xf04e23));
    tabla.scale.z = 0.15; tabla.position.set(-1.45, 1.3, -1.2); tabla.rotation.z = 0.08; tabla.name = 'tabla_surf';
    g.add(tabla);
    g.add(tapete(0, 0.7, 1.4, 1.4, 0xf2c94c, true));
    g.add(cil(0.16, 0.16, 0.35, 1.2, 0.28, 1.5, mat('cubeta', 0x2f8fd3)), cil(0.05, 0.05, 0.4, 1.2, 0.55, 1.5, mat('pala', 0xf2c94c)));
    const nino = npc('nino_201', { camisa: 0xf2c94c, pantalon: 0x1f8fc4, pelo: 0x2a1a10, piel: 0xd9a074, pose: 'saludo', escala: 0.72, dice: '¡Mañana vamos a la playa!' });
    nino.position.set(0.1, 0.1, 0.8);
    g.add(nino);
    raiz.add(g);
  }
  {
    const { g } = cuarto('habitacion_202', 'Hab. 202 · Gamer', -5 + t, -5 + 2 * t, 1, 0x1d2240, 0x2a2f45);
    g.add(caja(t, 0.05, 0.03, 0, 2.8, Z0 + 0.14, luz('led', 0x9b5de5, 2), 'tira_led'));
    g.add(cama(1.0, -1.6, 1.0, 0x9b5de5));
    const escritorio = grupo('escritorio', -0.7, 0, -2.3);
    escritorio.add(caja(1.5, 0.06, 0.7, 0, 0.82, 0, mat('negro_mate', 0x15171b)));
    for (const x of [-0.7, 0.7]) escritorio.add(caja(0.05, 0.8, 0.6, x, 0.42, 0, mat('negro_mate', 0x15171b)));
    escritorio.add(caja(0.9, 0.52, 0.04, 0, 1.2, -0.15, matTextura('pantalla_juego', cuadro('juego'), { emissive: 0xffffff, emissiveIntensity: 0.25 }), 'monitor'));
    escritorio.children[escritorio.children.length - 1].material.emissiveMap = escritorio.children[escritorio.children.length - 1].material.map;
    escritorio.add(caja(0.5, 0.03, 0.16, 0, 0.86, 0.15, luz('teclado', 0x2fbf71, 0.5)));
    escritorio.add(caja(0.25, 0.5, 0.45, 0.55, 1.1, -0.05, luz('pc', 0x9b5de5, 0.4)));
    g.add(escritorio);
    const silla = grupo('silla_gamer', -0.7, 0.1, -1.55);
    silla.add(caja(0.55, 0.1, 0.55, 0, 0.45, 0, mat('silla', 0xf04e23)), caja(0.55, 0.8, 0.1, 0, 0.9, 0.27, mat('silla', 0xf04e23)), cil(0.04, 0.04, 0.4, 0, 0.2, 0, oscuro));
    g.add(silla);
    const gamer = npc('gamer_202', { camisa: 0x15171b, pantalon: 0x3a3d46, pelo: 0x0e0e10, piel: 0xa8714a, pose: 'sentado', dice: 'Un nivel más y me duermo...' });
    gamer.position.set(-0.7, 0.1, -1.6); gamer.rotation.y = Math.PI;
    g.add(gamer);
    g.add(caja(0.6, 0.8, 0.02, 1.0, 2.0, Z0 + 0.13, matTextura('poster', cuadro('juego')), 'poster'));
    const puf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), mat('puf', 0x2fbf71)); puf.scale.y = 0.6; puf.position.set(1.0, 0.32, 1.3); puf.name = 'puf';
    g.add(puf);
    raiz.add(g);
  }
  {
    const { g } = cuarto('habitacion_203', 'Hab. 203 · Spa', -5 + 2 * t, 5, 1, 0xe8efe3, 0xb7a27e);
    // Tina
    const tina = grupo('tina', 0.75, 0.1, -1.9);
    tina.add(caja(1.6, 0.55, 0.85, 0, 0.28, 0, mat('ceramica', 0xffffff)));
    tina.add(caja(1.4, 0.05, 0.65, 0, 0.5, 0, mat('agua', 0x7fd3f2, { roughness: 0.1, metalness: 0.2 })));
    tina.add(cil(0.03, 0.03, 0.4, -0.7, 0.75, 0, mat('metal', 0x8a8f96, { metalness: 0.6 })));
    g.add(tina);
    g.add(cuadroPared('zen', -0.9, 2.0, Z0 + 0.13, 0.8, 0.6));
    g.add(planta(-1.35, -2.3, 1.3), planta(1.4, 1.8, 0.8), planta(-1.4, 2.2, 0.7));
    g.add(tapete(-0.3, 0.6, 1.8, 0.8, 0x6ba37a));
    for (let i = 0; i < 3; i++) g.add(cil(0.04, 0.04, 0.12, -0.2 + i * 0.12, 0.66, -2.3, luz('vela', 0xffd27a, 1)));
    g.add(caja(0.6, 0.5, 0.35, -0.1, 0.35, -2.35, mat('madera_clara', 0xd9b382)));
    g.add(lampara(1.1, 0.1, -0.3, 0xffd9a8));
    const yoga = npc('yoga_203', { camisa: 0xff70a6, pantalon: 0x2d3a5a, pelo: 0x101010, piel: 0xf0c8a0, pose: 'brazos_arriba', dice: 'Respira... el spa abre a las 9.' });
    yoga.position.set(-0.3, 0.12, 0.6);
    g.add(yoga);
    raiz.add(g);
  }

  // ===== Estructura: losas, muros laterales, columnas, azotea y letrero =====
  const est = grupo('estructura');
  est.add(caja(10.4, 0.2, FONDO + 0.2, 0, H + 0.0, 0, fachada, 'losa_1'));
  est.add(caja(10.4, 0.25, FONDO + 0.2, 0, 2 * H + 0.12, 0, fachada, 'azotea'));
  est.add(caja(10.6, 0.15, FONDO + 0.6, 0, -0.06, 0.2, mat('banqueta', 0x9aa0a8), 'banqueta'));
  for (const x of [-5.12, 5.12]) est.add(caja(0.24, 2 * H + 0.25, FONDO + 0.2, x, H, 0, fachada, 'muro_lateral'));
  // Divisiones entre cuartos
  est.add(caja(0.12, H - 0.1, FONDO, 1, H / 2 + 0.05, 0, fachada, 'division'));
  for (const x of [-5 + t, -5 + 2 * t]) est.add(caja(0.12, H - 0.1, FONDO, x, H + H / 2 + 0.05, 0, fachada, 'division'));
  // Marco frontal (vigas y columnas naranjas)
  for (const y of [H, 2 * H + 0.12]) est.add(caja(10.5, 0.24, 0.18, 0, y, FONDO / 2 + 0.05, acento, 'viga_frontal'));
  for (const x of [-5.12, 1, 5.12]) est.add(caja(0.22, H, 0.2, x, H / 2, FONDO / 2 + 0.05, acento, 'columna'));
  for (const x of [-5.12, -5 + t, -5 + 2 * t, 5.12]) est.add(caja(0.22, H, 0.2, x, H + H / 2, FONDO / 2 + 0.05, acento, 'columna'));
  // Azotea: pretil y letrero
  est.add(caja(10.4, 0.4, 0.15, 0, 2 * H + 0.45, -FONDO / 2, fachada), caja(0.15, 0.4, FONDO, -5.15, 2 * H + 0.45, 0, fachada), caja(0.15, 0.4, FONDO, 5.15, 2 * H + 0.45, 0, fachada));
  const cartel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 0.12), [oscuro, oscuro, oscuro, oscuro,
    matTextura('letrero', letrero(), { emissive: 0xffffff, emissiveIntensity: 0.35 }), oscuro]);
  cartel.material[4].emissiveMap = cartel.material[4].map;
  cartel.position.set(0, 2 * H + 1.05, 1.6); cartel.name = 'letrero';
  est.add(cartel);
  for (const x of [-1.6, 1.6]) est.add(caja(0.1, 0.6, 0.1, x, 2 * H + 0.45, 1.6, oscuro));
  // Toldo de la entrada y faroles
  est.add(caja(2.4, 0.08, 1.0, -2.0, 2.6, 3.45, acento, 'toldo'));
  for (const x of [-4.6, 4.6]) { est.add(cil(0.04, 0.05, 2.2, x, 1.1, 3.4, oscuro)); est.add(cil(0.12, 0.09, 0.25, x, 2.3, 3.4, luz('farol', 0xffe3a3, 1.3))); }
  raiz.add(est);

  raiz.userData.zonas = ['lobby', 'habitacion_101', 'habitacion_201', 'habitacion_202', 'habitacion_203'];
  return raiz;
}

export const HOTEL = [{ id: 'hotel', nombre: 'Hotel ERA', crear: crearHotel }];
