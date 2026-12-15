// Calle Sombra 1.0 — ERAGames. Obra de ficción: productos, personajes y organizaciones inventados.
// Ciudad de México estilizada a partir de OpenStreetMap (Coapa, Coyoacán–CU y Centro).
// Three.js va empaquetado dentro del HTML: funciona sin internet.
import * as THREE from 'three';
import * as V from './visual.js';
import { TEXTOS } from './textos.js';
import coapa from './mapas/coapa.json';
import coyoacan from './mapas/coyoacan.json';
import centro from './mapas/centro.json';
import { construirMundo } from './mundo.js';
import { configurarCiudad } from './ciudad.js';
import { crearControles } from './controles.js';
import { audio } from './audio.js';

const VERSION = '1.2';
const GUARDADOS_COMPATIBLES = ['1.0', '1.1', '1.2']; // misma estructura de partida
const CLAVE_GUARDADO = 'calle-sombra:v1';
const CLAVE_AJUSTES = 'calle-sombra:ajustes';
const MAPAS = { coapa, coyoacan, centro };

// ================= reglas (todo el balance está aquí) =================
const REGLAS = {
  dineroInicial: 300, deudaInicial: 15000, diasPlazo: 10, interesDiario: 0.03,
  capacidad: 20, capturasMax: 3,
  segundosPorHora: 30, horaInicio: 19,
  velCaminar: 4.2, velCorrer: 7.0, aguanteGasto: 22, aguanteRecupera: 12,
  velPolicia: 5.6, velPeaton: 1.4,
  autoMax: 19, autoReversa: 6, patrullaMax: 17.5, traficoVel: [8, 12],
  clientesMax: 18, traficoMax: 12, policiasDia: 5, policiasNoche: 3,
  radioInteraccion: 3.5, costoViaje: 80,
  proveedorAbre: 20, proveedorCierra: 5,
};
const PRECIOS = { p1: { compra: 60, venta: 110 }, p2: { compra: 130, venta: 240 }, p3: { compra: 300, venta: 520 } };
const ZONAS = {
  coapa: { venta: 1.0, compra: 1.0, policia: 1.0, clientes: () => TEXTOS.clientes },
  coyoacan: { venta: 1.3, compra: 1.15, policia: 1.2, clientes: () => TEXTOS.clientesZona.coyoacan },
  centro: { venta: 1.6, compra: 1.3, policia: 1.6, clientes: () => TEXTOS.clientesZona.centro },
};
const MOD_PERSONALIDAD = {
  tacaño: -0.2, tacaña: -0.2, nervioso: -0.1, nerviosa: -0.1, amable: 0.1, presumido: 0.15, presumida: 0.15,
  desconfiado: -0.15, desconfiada: -0.15, fiestero: 0.2, fiestera: 0.2,
};
// apariencia de los personajes con nombre
const NPC = {
  pulgas: { estilo: 2, piel: 0x8d5a3b, ropa: 0x1f3d2b, pantalon: 0x222222, cabello: 0x111111, gorra: 0x111111 },
  flaco: { estilo: 2, piel: 0xc68b5e, ropa: 0xe8e2d0, pantalon: 0x2a2a2a, cabello: 0x111111, gorra: null },
  tuercas: { estilo: 0, piel: 0xa86f48, ropa: 0x2f6a3a, pantalon: 0x3b3b3b, cabello: 0x111111, gorra: 0xe0e0e0 },
  maestra: { estilo: 2, piel: 0xc68b5e, ropa: 0x7a2e5a, pantalon: 0x2a2a3a, cabello: 0x6a6a6a, gorra: null },
  cuca: { estilo: 0, piel: 0xa86f48, ropa: 0xd8a33a, pantalon: 0x4a3a5a, cabello: 0x9a9a9a, gorra: null },
  ramiro: { estilo: 2, piel: 0xd9a47a, ropa: 0x1c1c22, pantalon: 0x1c1c22, cabello: 0xbbbbbb, gorra: null },
};
// sitios de cada zona: [id, punto del mapa, color del marcador, personaje, misión en la que aparece]
const SITIOS = {
  coapa: [['escondite', 'escondite', 0x3fa9f5], ['proveedor', 'proveedor', 0x46c46a, 'pulgas'], ['jefe', 'jefe', 0xe0443a, 'flaco'],
    ['parada', 'parada', 0xf0c23a], ['tuercas', 'tuercas', 0xb070ff, 'tuercas', 'entregaEstadio']],
  coyoacan: [['escondite', 'escondite', 0x3fa9f5], ['jefe', 'jefe', 0x46c46a, 'maestra'], ['parada', 'parada', 0xf0c23a],
    ['cuca', 'cuca', 0xb070ff, 'cuca', 'paqueteViveros']],
  centro: [['escondite', 'escondite', 0x3fa9f5], ['jefe', 'jefe', 0xe0443a, 'ramiro'], ['parada', 'parada', 0xf0c23a]],
};

// ================= utilidades =================
const $ = (s) => document.querySelector(s);
const azar = (a) => a[Math.floor(Math.random() * a.length)];
const dinero = (n) => '$' + Math.round(n).toLocaleString('es-MX');
const txt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : ''));
const horaTexto = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
const producto = (id) => TEXTOS.productos.find((p) => p.id === id);
const totalMerca = (m) => m.p1 + m.p2 + m.p3;
const esNoche = (h) => h >= 20 || h < 6;
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const redondear5 = (n) => Math.round(n / 5) * 5;

// ================= render =================
const lienzo = $('#juego');
const dpr = Math.min(window.devicePixelRatio || 1, 2);
// antialias siempre: en GPUs de iPhone (por mosaicos) el MSAA cuesta poco y quita los bordes dentados
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
const ajustes = (() => { try { return { sonido: true, calidad: 'alta', ...JSON.parse(localStorage.getItem(CLAVE_AJUSTES)) }; } catch (e) { return { sonido: true, calidad: 'alta' }; } })();
let calidad = ajustes.calidad === 'baja' ? 1 : dpr;
renderer.setPixelRatio(calidad);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
configurarCiudad({ anisotropia: Math.min(4, renderer.capabilities.getMaxAnisotropy()) });
const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(55, 1, 0.3, 1000);
const minimapa = $('#minimapa');
const ctxMini = minimapa.getContext('2d');
function ajustarTamano() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camara.aspect = w / h; camara.fov = w < h ? 68 : 52; camara.updateProjectionMatrix();
  const lado = Math.min(w, h) < 600 ? (h < 480 ? 84 : 100) : 150;
  minimapa.width = lado * dpr; minimapa.height = lado * dpr;
}
window.addEventListener('resize', ajustarTamano);
ajustarTamano();
V.crearMateriales();
const luces = V.crearLuces(escena);
// sombras: un solo mapa que sigue al jugador
const sol = luces.sol, dirSol = new THREE.Vector3();
sol.castShadow = ajustes.calidad !== 'baja';
sol.shadow.mapSize.set(1024, 1024);
Object.assign(sol.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 260 });
sol.shadow.camera.updateProjectionMatrix();
sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.05;
const cielo = V.crearCielo();
escena.add(cielo.grupo);
const sombra = (o) => { o.traverse((m) => { if (m.isMesh && !m.userData.sinSombra) m.castShadow = true; }); return o; };
audio.fijar(ajustes.sonido);

// ================= personajes =================
const PIELES = [0x8d5a3b, 0xa86f48, 0xc68b5e, 0x6e4630, 0xd9a47a];
const ROPAS = [0x3f6e8c, 0x9a3b3b, 0x4f7a4a, 0xc9a23f, 0x6b4f8a, 0xd06a3a, 0x2f2f38, 0xe0d6c2];
const PANTS = [0x2b3445, 0x3b3b3b, 0x5a4a3a, 0x24324a];
const COLORES_AUTO = [0x9a3b3b, 0x3f6e8c, 0xe0d6c2, 0x2f2f38, 0x4f7a4a, 0xc9a23f, 0x8a8f99];
const personajeAzar = () => V.crearPersonaje({ piel: azar(PIELES), ropa: azar(ROPAS), pantalon: azar(PANTS), cabello: 0x1a1410, gorra: Math.random() < 0.25 ? azar(ROPAS) : null });
const policiaPie = () => V.crearPersonaje({ estilo: 2, piel: azar(PIELES), ropa: 0x1b2a4a, pantalon: 0x141c2e, cabello: 0x111111, gorra: 0x10182b });

const jugador = typeof V.crearProtagonista === 'function' ? V.crearProtagonista() : V.crearPersonaje({ estilo: 1, piel: 0xa86f48, ropa: 0x3d5a80, pantalon: 0x1d2433, cabello: 0x1a1410, gorra: 0xf04e23 });
escena.add(sombra(jugador.grupo));
// sombra suave de contacto bajo los pies (asienta al jugador aunque esté a la sombra de un edificio)
const sombraPies = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(0,0,0,0.5)'); r.addColorStop(0.55, 'rgba(0,0,0,0.22)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2), mat);
  m.renderOrder = 3; escena.add(m); return m;
})();
const vocho = { obj: V.crearAuto('vocho', 0xf04e23), x: 0, z: 0, h: 0, v: 0 };
escena.add(sombra(vocho.obj.grupo));
const baliza = V.crearBaliza(0xf0c23a);
escena.add(baliza.grupo);
const geoRombo = new THREE.OctahedronGeometry(0.22, 0);
const matRombo = new THREE.MeshBasicMaterial({ color: 0xf04e23 });

// ================= estado =================
let estado = null, mundo = null, colision = null, sitios = {};
const pos = new THREE.Vector3();
let rumbo = 0, aguante = 100, vel = 0, enAuto = false, camYaw = 0;
function estadoNuevo() {
  return {
    version: VERSION, dinero: REGLAS.dineroInicial, deuda: REGLAS.deudaInicial, guardado: 0,
    merca: { p1: 0, p2: 0, p3: 0 }, calor: 0, dia: 1, hora: REGLAS.horaInicio, capturas: 0,
    zona: 'coapa', x: null, z: null, desbloqueadas: ['coapa'], mision: 0, mprog: {}, misionVista: -1,
    auto: null, enAuto: false, lugaresVistos: [],
  };
}
function guardar() {
  if (!estado || estado.fin || !jugando) return;
  estado.x = enAuto ? vocho.x : pos.x; estado.z = enAuto ? vocho.z : pos.z;
  estado.auto = { x: vocho.x, z: vocho.z, h: vocho.h }; estado.enAuto = enAuto;
  try { localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(estado)); } catch (e) { /* modo privado */ }
}
function cargar() {
  try { const s = JSON.parse(localStorage.getItem(CLAVE_GUARDADO)); return s && GUARDADOS_COMPATIBLES.includes(s.version) && !s.fin ? { ...s, version: VERSION } : null; } catch (e) { return null; }
}
const horasTotales = () => estado.dia * 24 + estado.hora;

// ================= zonas =================
const clientes = [], policias = [], trafico = [], patrullas = [];
function vaciarZona() {
  for (const a of [...clientes, ...policias, ...trafico, ...patrullas]) escena.remove(a.g);
  clientes.length = policias.length = trafico.length = patrullas.length = 0;
  for (const s of Object.values(sitios)) { escena.remove(s.marcador.grupo); if (s.pj) escena.remove(s.pj.grupo); if (s.extra) escena.remove(s.extra); }
  sitios = {};
  if (mundo) mundo.destruir();
}
function cargarZona(zona, llegada) {
  vaciarZona();
  const mapa = MAPAS[zona];
  mundo = construirMundo(escena, mapa);
  colision = mundo.colision;
  estado.zona = zona;
  for (const [id, punto, color, npc, mision] of SITIOS[zona]) {
    const P = mapa.puntos[punto];
    const s = { id, npc, mision, x: P.x, z: P.z };
    const m = V.crearMarcador(color); m.grupo.position.set(s.x, 0, s.z); escena.add(m.grupo); s.marcador = m;
    if (npc) { s.pj = V.crearPersonaje(NPC[npc]); s.pj.grupo.position.set(s.x, 0, s.z); escena.add(s.pj.grupo); }
    if (id === 'parada') { s.extra = V.crearParada(TEXTOS.viaje.titulo); s.extra.position.set(s.x, 0, s.z); s.extra.rotation.y = P.r; escena.add(s.extra); }
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const i = colision.i(s.x + dx, s.z + dz); if (i >= 0) colision.c[i] = 0; }
    sitios[id] = s;
  }
  const A = llegada && llegada.auto ? llegada.auto : mapa.puntos.auto;
  vocho.x = A.x; vocho.z = A.z; vocho.h = A.h !== undefined ? A.h : A.r; vocho.v = 0;
  // la ciudad pudo cambiar entre versiones: si el auto guardado quedó dentro de algo, regresa a su lugar
  if (!colision.libre(vocho.x, vocho.z, 1.2)) { const B = mapa.puntos.auto; vocho.x = B.x; vocho.z = B.z; vocho.h = B.r; }
  const P = llegada && llegada.x != null ? llegada : mapa.puntos.inicio;
  pos.set(P.x, 0, P.z);
  if (!colision.libre(pos.x, pos.z, 0.35)) pos.set(mapa.puntos.inicio.x, 0, mapa.puntos.inicio.z);
  actualizarVisibilidadSitios();
  zonaActual = '';
}
function actualizarVisibilidadSitios() {
  const M = misionActual(), id = M && M.id;
  for (const s of Object.values(sitios)) {
    const vis = !s.mision || s.mision === id;
    s.marcador.grupo.visible = vis; if (s.pj) s.pj.grupo.visible = vis;
  }
}
const punto = (zona, p) => ({ zona, ...MAPAS[zona].puntos[p] });
const lugar = (zona, id) => { const l = MAPAS[zona].lugares.find((x) => x.id === id); return { zona, x: l.x, z: l.z, r: Math.max(l.sx, l.sz) / 2 + 12 }; };

// ================= caminantes y tráfico sobre el grafo de calles reales =================
function rutaDesplazada(Pts, off) {
  return Pts.map((p, i) => {
    const a = Pts[Math.max(0, i - 1)], b = Pts[Math.min(Pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [p[0] + (dz / L) * off, p[1] - (dx / L) * off];
  });
}
function siguienteTramo(ag) {
  const ops = ag.ady[ag.nodo];
  if (!ops || !ops.length) { ag.ruta = null; return; }
  let o = azar(ops);
  if (ops.length > 1 && o.hacia === ag.previo) o = azar(ops);
  ag.previo = ag.nodo; ag.nodo = o.hacia;
  const hw = o.tramo[3] / 2;
  // peatones por la banqueta; autos por el carril derecho (en México se maneja por la derecha)
  ag.ruta = rutaDesplazada(o.P, ag.auto ? -hw * 0.5 : (hw + 1.3) * ag.lado); ag.i = 1;
}
function avanzarRuta(ag, dt, velocidad) {
  if (!ag.ruta) return 0;
  const [tx, tz] = ag.ruta[ag.i];
  const dx = tx - ag.g.position.x, dz = tz - ag.g.position.z, L = Math.hypot(dx, dz);
  if (L < (ag.auto ? 1.2 : 0.5)) { ag.i++; if (ag.i >= ag.ruta.length) siguienteTramo(ag); return velocidad; }
  const paso = Math.min(L, velocidad * dt);
  ag.g.position.x += (dx / L) * paso; ag.g.position.z += (dz / L) * paso;
  girarHacia(ag.g, dx, dz, dt, ag.auto ? 5 : 10);
  return velocidad;
}
function girarHacia(g, dx, dz, dt, k = 10) {
  const d = ang(Math.atan2(-dx, -dz) - g.rotation.y);
  g.rotation.y += d * Math.min(1, dt * k);
}
function nuevoAgente(n, obj, ady, esAuto) {
  const ag = { obj, g: obj.grupo, ady, auto: esAuto, nodo: n, previo: -1, lado: Math.random() < 0.5 ? 1 : -1, ruta: null, i: 0 };
  ag.g.position.set(mundo.nodos[n * 2], 0, mundo.nodos[n * 2 + 1]);
  siguienteTramo(ag);
  if (ag.ruta) {
    ag.g.position.set(ag.ruta[0][0], 0, ag.ruta[0][1]);
    const r = ag.ruta[Math.min(1, ag.ruta.length - 1)];
    ag.g.rotation.y = Math.atan2(-(r[0] - ag.ruta[0][0]), -(r[1] - ag.ruta[0][1]));
  }
  escena.add(ag.g);
  return ag;
}
const quitar = (ag) => escena.remove(ag.g);
const distJ = (g) => Math.hypot(g.position.x - pos.x, g.position.z - pos.z);

function poblar() {
  const Z = ZONAS[estado.zona];
  for (let i = clientes.length - 1; i >= 0; i--) if (distJ(clientes[i].g) > 200) { quitar(clientes[i]); clientes.splice(i, 1); }
  for (let k = 0; k < 3 && clientes.length < REGLAS.clientesMax; k++) {
    const ns = mundo.nodosEnAnillo(pos.x, pos.z, 45, 150).filter((n) => mundo.adyacencia[n].length);
    if (!ns.length) break;
    const ag = nuevoAgente(azar(ns), personajeAzar(), mundo.adyacencia, false);
    ag.datos = azar(Z.clientes()); ag.interesado = Math.random() < 0.47;
    ag.quiere = azar(['p1', 'p1', 'p2', 'p2', 'p3']); ag.atendido = false;
    if (ag.interesado) { ag.rombo = new THREE.Mesh(geoRombo, matRombo); ag.rombo.position.y = 2.3; ag.g.add(ag.rombo); }
    clientes.push(ag);
  }
  const meta = Math.round((esNoche(estado.hora) ? REGLAS.policiasNoche : REGLAS.policiasDia) * Z.policia);
  for (let i = policias.length - 1; i >= 0; i--) if (!policias[i].persigue && distJ(policias[i].g) > 230) { quitar(policias[i]); policias.splice(i, 1); }
  if (policias.length < meta) {
    const ns = mundo.nodosEnAnillo(pos.x, pos.z, 70, 180).filter((n) => mundo.adyacencia[n].length);
    if (ns.length) { const ag = nuevoAgente(azar(ns), policiaPie(), mundo.adyacencia, false); ag.persigue = false; ag.atorado = 0; ag.desvio = null; policias.push(ag); }
  }
  for (let i = trafico.length - 1; i >= 0; i--) if (distJ(trafico[i].g) > 220) { quitar(trafico[i]); trafico.splice(i, 1); }
  if (trafico.length < REGLAS.traficoMax) {
    const ns = mundo.nodosEnAnillo(pos.x, pos.z, 70, 190).filter((n) => mundo.adyVehicular[n].length);
    if (ns.length) {
      const tipo = Math.random() < 0.4 ? 'taxi' : 'sedan';
      const ag = nuevoAgente(azar(ns), V.crearAuto(tipo, azar(COLORES_AUTO)), mundo.adyVehicular, true);
      ag.velMax = REGLAS.traficoVel[0] + Math.random() * (REGLAS.traficoVel[1] - REGLAS.traficoVel[0]); ag.vel = ag.velMax;
      sombra(ag.g); trafico.push(ag);
    }
  }
  // patrullas en auto: solo cuando te persiguen y vas manejando
  if (persecucion && enAuto && patrullas.length < (estado.zona === 'centro' ? 3 : 2)) {
    const ns = mundo.nodosEnAnillo(pos.x, pos.z, 60, 140).filter((n) => mundo.adyVehicular[n].length);
    if (ns.length) {
      const n = azar(ns), obj = V.crearAuto('patrulla');
      const p = { obj, g: obj.grupo, x: mundo.nodos[n * 2], z: mundo.nodos[n * 2 + 1], h: 0, v: 0, atorado: 0, desvio: null };
      p.h = Math.atan2(-(pos.x - p.x), -(pos.z - p.z));
      escena.add(sombra(p.g)); patrullas.push(p);
    }
  }
}

// ================= interfaz =================
const ui = {
  dinero: $('#st-dinero b'), deuda: $('#st-deuda b'), merca: $('#st-merca b'),
  dia: $('#st-hora .et'), hora: $('#st-hora b'), calor: $('#calor .barra i'), zona: $('#zona'),
  mensajes: $('#mensajes'), panel: $('#panel'), btnAccion: $('#btn-accion'), btnCorrer: $('#btn-correr'),
  mision: $('#mision'), mEt: $('#mision .et'), mTit: $('#mision .titulo'), mObj: $('#mision .objetivo'), mTiempo: $('#mision .tiempo'),
  velo: $('#velocimetro'), veloB: $('#velocimetro b'),
};
function aviso(texto, tipo = '') {
  const d = document.createElement('div'); d.className = 'toast ' + tipo; d.textContent = texto;
  ui.mensajes.appendChild(d);
  while (ui.mensajes.children.length > 2) ui.mensajes.firstChild.remove();
  setTimeout(() => d.remove(), tipo === 'mision' ? 4200 : 3200);
}
let panelAbierto = false, pausado = false;
const colaPaneles = [];
function abrirPanel(titulo, texto, opciones) {
  panelAbierto = true; controles.soltarTodo();
  ui.panel.querySelector('.panel-titulo').textContent = titulo;
  ui.panel.querySelector('.panel-texto').textContent = texto;
  const cont = ui.panel.querySelector('.panel-opciones'); cont.innerHTML = '';
  for (const op of opciones) {
    const b = document.createElement('button'); b.textContent = op.texto;
    if (op.desactivado) b.disabled = true;
    if (op.sec) b.className = 'sec';
    b.addEventListener('click', () => { audio.efecto('puerta'); const r = op.accion && op.accion(); if (r !== 'seguir') cerrarPanel(); });
    cont.appendChild(b);
  }
  ui.panel.classList.remove('oculto');
}
function cerrarPanel() {
  panelAbierto = false; ui.panel.classList.add('oculto'); actualizarHUD(); guardar();
  if (colaPaneles.length && !estado.fin) setTimeout(() => { if (colaPaneles.length && !panelAbierto) colaPaneles.shift()(); }, 250);
}
function enCola(fn) { if (panelAbierto) colaPaneles.push(fn); else fn(); }
function actualizarHUD() {
  ui.dinero.textContent = dinero(estado.dinero) + (estado.guardado ? ` (+${dinero(estado.guardado)})` : '');
  ui.deuda.textContent = dinero(estado.deuda);
  ui.merca.textContent = `${totalMerca(estado.merca)}/${REGLAS.capacidad}`;
  ui.dia.textContent = `Día ${estado.dia} de ${REGLAS.diasPlazo}`;
  ui.hora.textContent = horaTexto(estado.hora);
  ui.calor.style.width = Math.round(estado.calor) + '%';
  document.documentElement.style.setProperty('--calor', (estado.calor / 100).toFixed(2));
}

// ================= comercio =================
const TIENDAS = {
  pulgas: () => ({ nombre: TEXTOS.proveedor.nombre, saludo: TEXTOS.proveedor.saludo, compra: TEXTOS.proveedor.compra, sinDinero: TEXTOS.proveedor.sinDinero, horario: true }),
  maestra: () => ({ ...TEXTOS.personajes.maestra }),
  ramiro: () => ({ nombre: TEXTOS.personajes.ramiro.nombre, saludo: TEXTOS.personajes.ramiro.saludo, compra: TEXTOS.personajes.ramiro.compra, sinDinero: TEXTOS.proveedor.sinDinero }),
};
function tienda(id, extra = []) {
  const T = TIENDAS[id](), h = estado.hora, mult = ZONAS[estado.zona].compra;
  if (T.horario && !(h >= REGLAS.proveedorAbre || h < REGLAS.proveedorCierra))
    return abrirPanel(T.nombre, `${TEXTOS.proveedor.cerrado}\n(Atiende de ${REGLAS.proveedorAbre}:00 a 0${REGLAS.proveedorCierra}:00)`, [{ texto: 'Ok' }]);
  const libres = REGLAS.capacidad - totalMerca(estado.merca);
  const ops = TEXTOS.productos.map((p) => {
    const precio = redondear5(PRECIOS[p.id].compra * mult), n = Math.min(5, libres, Math.floor(estado.dinero / precio));
    return {
      texto: n > 0 ? `${n} × ${p.nombre} (${dinero(n * precio)})` : `${p.nombre} · ${dinero(precio)} c/u`,
      desactivado: n <= 0,
      accion: () => {
        estado.dinero -= n * precio; estado.merca[p.id] += n;
        audio.efecto('compra'); aviso(txt(azar(T.compra), { producto: p.nombre, dinero: dinero(n * precio) }), 'exito');
        actualizarHUD();
        if (evento('compra', { n })) return; // la misión avanzó: cerrar la tienda
        tienda(id, extra); return 'seguir';
      },
    };
  });
  let texto = azar(T.saludo);
  if (libres <= 0) texto = TEXTOS.avisos.inventarioLleno;
  else if (estado.dinero < redondear5(PRECIOS.p1.compra * mult)) texto = azar(T.sinDinero);
  abrirPanel(T.nombre, texto, [...ops, ...extra, { texto: 'Listo', sec: true }]);
}
function pagarDeuda(nombre, saludos, lineasPago) {
  const F = TEXTOS.flaco;
  if (estado.deuda <= 0) return abrirPanel(nombre, azar(F.pagoTotal), [{ texto: 'Ok' }]);
  if (estado.dinero <= 0) return abrirPanel(nombre, azar(F.sinDinero), [{ texto: 'Ya me voy' }]);
  const pagar = (m) => () => {
    m = Math.min(m, estado.dinero, estado.deuda);
    estado.dinero -= m; estado.deuda -= m; audio.efecto('pago');
    if (estado.deuda <= 0) { estado.deuda = 0; aviso(azar(F.pagoTotal), 'exito'); } else aviso(azar(lineasPago));
    evento('pago', { monto: m });
  };
  abrirPanel(nombre, `${azar(saludos)}\nDeuda: ${dinero(estado.deuda)}`, [
    { texto: `Abonar ${dinero(Math.min(1000, estado.dinero, estado.deuda))}`, accion: pagar(1000) },
    { texto: `Dar todo (${dinero(Math.min(estado.dinero, estado.deuda))})`, accion: pagar(Infinity) },
    { texto: 'Luego', sec: true },
  ]);
}
function usarEscondite() {
  const nombre = TEXTOS.escondites[estado.zona], E = TEXTOS.escondite, noche = esNoche(estado.hora);
  abrirPanel(nombre, `Guardado: ${dinero(estado.guardado)}. Aquí la policía no te encuentra.`, [
    { texto: `Guardar ${dinero(estado.dinero)}`, desactivado: estado.dinero <= 0, accion: () => { estado.guardado += estado.dinero; estado.dinero = 0; aviso(E.guardar, 'exito'); } },
    { texto: `Sacar ${dinero(estado.guardado)}`, desactivado: estado.guardado <= 0, accion: () => { estado.dinero += estado.guardado; estado.guardado = 0; aviso(E.sacar); } },
    { texto: noche ? 'Dormir hasta las 08:00' : 'Dormir hasta las 20:00', accion: () => { avanzarHoras((((noche ? 8 : 20) - estado.hora + 24) % 24) || 24); estado.calor = 0; aviso(E.descanso); } },
    { texto: 'Salir', sec: true },
  ]);
}
const ORDEN_ZONAS = ['coapa', 'coyoacan', 'centro'];
function menuViaje() {
  const T = TEXTOS.viaje;
  const ops = ORDEN_ZONAS.filter((z) => z !== estado.zona).map((z) => {
    const abierta = estado.desbloqueadas.includes(z);
    return {
      texto: abierta ? `${TEXTOS.zonas[z].nombre} (${dinero(REGLAS.costoViaje)})` : `${TEXTOS.zonas[z].nombre} · cerrado`,
      desactivado: !abierta || estado.dinero < REGLAS.costoViaje,
      accion: () => viajar(z),
    };
  });
  const hayCerrada = ORDEN_ZONAS.some((z) => !estado.desbloqueadas.includes(z));
  abrirPanel(T.titulo, txt(T.costo, { dinero: dinero(REGLAS.costoViaje) }) + (hayCerrada ? `\n${T.bloqueado}` : ''), [...ops, { texto: 'Mejor no', sec: true }]);
}
function viajar(z) {
  estado.dinero -= REGLAS.costoViaje;
  if (enAuto) bajarAuto();
  if (persecucion) terminarPersecucion(false);
  const ov = $('#viaje'); ov.querySelector('.destino').textContent = TEXTOS.zonas[z].nombre; ov.querySelector('.sub').textContent = TEXTOS.zonas[z].llegada;
  ov.classList.remove('oculto'); pausado = true;
  setTimeout(() => {
    cargarZona(z, null);
    avanzarHoras(1);
    estado.calor = Math.max(0, estado.calor - 30);
    camYaw = 0; controles.fijarGiro(0);
    camara.position.set(pos.x, 7, pos.z + 11);
    guardar();
    setTimeout(() => {
      ov.classList.add('saliendo'); pausado = false; aviso(TEXTOS.zonas[z].llegada); evento('viaje', { zona: z });
      setTimeout(() => { ov.classList.add('oculto'); ov.classList.remove('saliendo'); }, 450);
    }, 900);
  }, 700);
}
function venderA(ag) {
  const C = ag.datos, Z = ZONAS[estado.zona];
  ag.atendido = true; if (ag.rombo) { ag.g.remove(ag.rombo); ag.rombo = null; }
  if (!ag.interesado) { estado.calor = Math.min(100, estado.calor + 2); return abrirPanel(C.apodo, C.rechaza, [{ texto: 'Ni modo' }]); }
  const pid = estado.merca[ag.quiere] > 0 ? ag.quiere : ['p3', 'p2', 'p1'].find((p) => estado.merca[p] > 0);
  if (!pid) return abrirPanel(C.apodo, `${C.saludo}\n${TEXTOS.avisos.noTienesMerca}`, [{ texto: 'Ok' }]);
  const base = PRECIOS[pid].venta * Z.venta, prod = producto(pid);
  const mod = (MOD_PERSONALIDAD[C.personalidad] || 0) + (esNoche(estado.hora) ? 0.1 : 0) + (pid !== ag.quiere ? -0.15 : 0);
  const cerrar = (precio, calor) => {
    estado.merca[pid]--; estado.dinero += precio;
    estado.calor = Math.min(100, estado.calor + calor);
    audio.efecto('venta');
    testigos();
    evento('venta', { zona: estado.zona });
  };
  const intentar = (factor, prob) => () => {
    const precio = redondear5(base * factor);
    if (Math.random() < prob + mod) { aviso(`${C.acepta} (+${dinero(precio)})`, 'exito'); cerrar(precio, esNoche(estado.hora) ? 5 : 8); }
    else if (factor > 1.2 && /taca/.test(C.personalidad)) {
      const contra = redondear5(base * 0.9);
      abrirPanel(C.apodo, C.regatea, [
        { texto: `Va, ${dinero(contra)}`, accion: () => { aviso(TEXTOS.avisos.ventaHecha, 'exito'); cerrar(contra, 6); } },
        { texto: 'No', sec: true },
      ]);
      return 'seguir';
    } else { audio.efecto('error'); aviso(C.rechaza); }
  };
  abrirPanel(`${C.apodo} · ${C.personalidad}`, `${C.saludo}\nQuiere: ${producto(ag.quiere).nombre}${pid !== ag.quiere ? ` (le ofreces ${prod.nombre})` : ''}`, [
    { texto: `Barato ${dinero(redondear5(base * 0.8))}`, accion: intentar(0.8, 0.95) },
    { texto: `Justo ${dinero(redondear5(base))}`, accion: intentar(1, 0.72) },
    { texto: `Caro ${dinero(redondear5(base * 1.35))}`, accion: intentar(1.35, 0.42) },
    { texto: 'Mejor no', sec: true },
  ]);
}
function testigos() {
  for (const p of policias) if (distJ(p.g) < 24) { estado.calor = Math.min(100, estado.calor + 25); iniciarPersecucion(); return; }
  if (estado.calor >= 70) aviso(TEXTOS.avisos.calorAlto, 'alerta');
}

// ================= misiones (historia de 12 partes) =================
const venderEn = (zona, n) => ({
  inicio: (p) => { p.n = 0; }, meta: () => null, progreso: (p) => `${p.n}/${n} vendidas`,
  on: { venta: (p, d) => d.zona === zona && ++p.n >= n },
});
const MISIONES = [
  { id: 'primerTrato', meta: () => punto('coapa', 'proveedor'), on: { compra: () => true } },
  { id: 'calleSombra', ...venderEn('coapa', 5) },
  { id: 'primerAbono', inicio: (p) => { p.n = 0; }, meta: () => punto('coapa', 'jefe'), progreso: (p) => `${dinero(p.n)} de $1,000`, on: { pago: (p, d) => (p.n += d.monto) >= 1000 } },
  {
    id: 'entregaEstadio', limite: 4, meta: () => punto('coapa', 'tuercas'),
    on: {
      hablar: (p, d) => {
        if (d.npc !== 'tuercas') return false;
        if (totalMerca(estado.merca) < 3) { abrirPanel(TEXTOS.personajes.tuercas.nombre, `${azar(TEXTOS.personajes.tuercas.saludo)}\n${TEXTOS.avisos.noTienesMerca}`, [{ texto: 'Ok' }]); return 'consumido'; }
        for (let k = 0; k < 3; k++) { const q = ['p1', 'p2', 'p3'].find((x) => estado.merca[x] > 0); estado.merca[q]--; }
        estado.dinero += 900; aviso('+$900', 'exito'); return true;
      },
    },
  },
  {
    id: 'elVocho', meta: () => (enAuto ? lugar('coapa', 'plazaCoapa') : { zona: 'coapa', x: vocho.x, z: vocho.z }),
    tick: () => { if (!enAuto || estado.zona !== 'coapa') return false; const l = lugar('coapa', 'plazaCoapa'); return Math.hypot(l.x - pos.x, l.z - pos.z) < l.r; },
    inicio: () => setTimeout(() => aviso(TEXTOS.auto.aviso), 1500),
  },
  { id: 'nuevosRumbos', inicio: () => desbloquear('coyoacan'), meta: () => punto('coyoacan', 'jefe'), on: { hablar: (p, d) => d.npc === 'maestra' } },
  { id: 'universitarios', ...venderEn('coyoacan', 8) },
  {
    id: 'soplon', meta: () => null, inicio: (p) => { p.t = 4; },
    tick: (p, dt) => { if (!persecucion && p.t != null) { p.t -= dt; if (p.t <= 0) { p.t = null; estado.calor = 85; forzarPersecucion(); } } return false; },
    on: { escape: () => true, captura: (p) => { p.t = 20; return false; } },
  },
  {
    id: 'paqueteViveros', meta: (p) => (p.sobre ? punto('coapa', 'jefe') : punto('coyoacan', 'cuca')),
    progreso: (p) => (p.sobre ? 'Llevas el sobre' : ''),
    on: {
      hablar: (p, d) => {
        if (d.npc === 'cuca' && !p.sobre) { p.sobre = true; abrirPanel(TEXTOS.personajes.cuca.nombre, TEXTOS.personajes.cuca.saludo.join('\n'), [{ texto: 'Va' }]); return 'consumido'; }
        if (d.npc === 'flaco' && p.sobre) { estado.deuda = Math.max(0, estado.deuda - 2000); aviso('Deuda −$2,000', 'exito'); return true; }
        return false;
      },
    },
  },
  { id: 'alCentro', inicio: () => desbloquear('centro'), meta: () => punto('centro', 'jefe'), on: { hablar: (p, d) => d.npc === 'ramiro' } },
  { id: 'granVenta', ...venderEn('centro', 10) },
  {
    id: 'salirDeLaSombra',
    meta: () => (estado.deuda > 0 ? (estado.zona === 'coapa' ? punto('coapa', 'jefe') : punto('centro', 'jefe')) : lugar('centro', 'angel')),
    progreso: () => (estado.deuda > 0 ? `Debes ${dinero(estado.deuda)}` : 'Deuda saldada'),
    tick: () => { if (estado.deuda > 0 || estado.zona !== 'centro') return false; const l = lugar('centro', 'angel'); return Math.hypot(l.x - pos.x, l.z - pos.z) < 22; },
  },
];
const misionActual = () => (estado && estado.mision < MISIONES.length ? MISIONES[estado.mision] : null);
function desbloquear(z) { if (!estado.desbloqueadas.includes(z)) estado.desbloqueadas.push(z); }
function presentarMision() {
  const M = misionActual(); if (!M || !jugando) return;
  const T = TEXTOS.misiones[M.id];
  if (estado.misionVista !== estado.mision) {
    estado.misionVista = estado.mision;
    estado.mprog = {}; if (M.inicio) M.inicio(estado.mprog);
    if (M.limite) estado.mprog.t0 = horasTotales();
    enCola(() => abrirPanel(`Misión ${estado.mision + 1}/${MISIONES.length} · ${T.titulo}`, T.intro.join('\n'), [{ texto: 'Va' }]));
  }
  actualizarVisibilidadSitios();
  dibujarMision();
}
function completarMision() {
  const M = misionActual(), T = TEXTOS.misiones[M.id];
  audio.efecto('mision'); aviso(T.exito, 'mision');
  ui.mision.classList.add('completa'); setTimeout(() => ui.mision.classList.remove('completa'), 900);
  estado.mision++;
  guardar();
  if (estado.mision >= MISIONES.length) { setTimeout(() => terminar('victoria'), 1500); return; }
  setTimeout(presentarMision, 2200);
}
// devuelve true si la misión se quedó con el evento (para no abrir el diálogo normal)
function evento(tipo, datos = {}) {
  const M = misionActual();
  if (!M || estado.misionVista !== estado.mision || !M.on || !M.on[tipo]) return false;
  const r = M.on[tipo](estado.mprog, datos);
  if (r === true) { completarMision(); return true; }
  return r === 'consumido';
}
function tickMision(dt) {
  const M = misionActual();
  if (!M || estado.misionVista !== estado.mision) return;
  if (M.tick && M.tick(estado.mprog, dt)) { completarMision(); return; }
  if (M.limite && horasTotales() - estado.mprog.t0 >= M.limite) {
    aviso('Se acabó el tiempo. Inténtalo otra vez.', 'alerta'); audio.efecto('error'); estado.mprog.t0 = horasTotales();
  }
}
function dibujarMision() {
  const M = misionActual();
  if (!M || estado.misionVista !== estado.mision) { ui.mision.classList.add('oculto'); return; }
  ui.mision.classList.remove('oculto');
  const T = TEXTOS.misiones[M.id];
  ui.mEt.textContent = `Misión ${estado.mision + 1}/${MISIONES.length}`;
  ui.mTit.textContent = T.titulo;
  const extra = M.progreso ? M.progreso(estado.mprog) : '';
  const m = M.meta && M.meta(estado.mprog);
  const viaje = m && m.zona !== estado.zona ? ` · Viaja a ${TEXTOS.zonas[m.zona].nombre}` : '';
  ui.mObj.textContent = T.objetivo + (extra ? ` · ${extra}` : '') + viaje;
  if (M.limite && estado.mprog.t0 != null) {
    const r = Math.max(0, M.limite - (horasTotales() - estado.mprog.t0));
    ui.mTiempo.textContent = `${Math.floor(r)}:${String(Math.floor((r % 1) * 60)).padStart(2, '0')} h`;
  } else ui.mTiempo.textContent = '';
}
// a dónde apunta la baliza: el objetivo si está en esta zona, si no la parada
function metaActual() {
  const M = misionActual(); if (!M || !M.meta || estado.misionVista !== estado.mision) return null;
  const m = M.meta(estado.mprog); if (!m) return null;
  if (m.zona !== estado.zona) return { x: sitios.parada.x, z: sitios.parada.z, viaje: true };
  return m;
}

// ================= policía =================
let persecucion = false, tiempoLejos = 0, atrapando = 0;
function iniciarPersecucion() {
  if (persecucion) return;
  persecucion = true; tiempoLejos = 0;
  document.body.classList.add('persecucion');
  aviso(azar(TEXTOS.policia.alerta), 'alerta'); audio.efecto('alerta'); audio.sirena(true);
  for (const p of policias) if (distJ(p.g) < 90) p.persigue = true;
}
function forzarPersecucion() {
  // la misión del soplón: aparecen policías cerca aunque no hubiera
  const ns = mundo.nodosEnAnillo(pos.x, pos.z, 30, 60).filter((n) => mundo.adyacencia[n].length);
  for (let k = 0; k < 2 && ns.length; k++) { const ag = nuevoAgente(azar(ns), policiaPie(), mundo.adyacencia, false); ag.atorado = 0; ag.desvio = null; policias.push(ag); }
  aviso(azar(TEXTOS.personajes.rubio.gritos), 'alerta');
  iniciarPersecucion();
}
function terminarPersecucion(escapaste) {
  if (!persecucion) return;
  persecucion = false; atrapando = 0; document.body.classList.remove('persecucion'); audio.sirena(false);
  for (const p of policias) { p.persigue = false; p.desvio = null; }
  for (const p of patrullas) p.retirada = true;
  if (escapaste) { estado.calor = Math.max(0, estado.calor - 20); aviso(azar(TEXTOS.policia.perdido), 'exito'); evento('escape'); }
}
function capturado() {
  terminarPersecucion(false);
  if (enAuto) bajarAuto();
  estado.capturas++;
  const perdido = Math.round(estado.dinero * 0.5);
  estado.dinero -= perdido; estado.merca = { p1: 0, p2: 0, p3: 0 }; estado.calor = 0;
  pos.set(sitios.escondite.x, 0, sitios.escondite.z);
  for (const p of [...policias, ...patrullas]) quitar(p);
  policias.length = 0; patrullas.length = 0;
  evento('captura');
  if (estado.capturas >= REGLAS.capturasMax) { terminar('derrotaPolicia'); return; }
  abrirPanel('Te atraparon', `${TEXTOS.policia.atrapado}\nPerdiste tu mercancía y ${dinero(perdido)}. Capturas: ${estado.capturas}/${REGLAS.capturasMax}.`, [{ texto: 'Seguir' }]);
}
function rodear(gx, gz) {
  // atorado contra un edificio: ir al cruce más cercano y de ahí hacia el jugador
  const n = mundo.nodoCercano(gx, gz, 0, 80);
  if (n < 0) return null;
  const nx = mundo.nodos[n * 2], nz = mundo.nodos[n * 2 + 1];
  if (Math.hypot(nx - gx, nz - gz) > 2) return [nx, nz];
  let mejor = null, dm = 1e9;
  for (const o of mundo.adyVehicular[n]) { const q = o.P[Math.min(2, o.P.length - 1)], dd = Math.hypot(q[0] - pos.x, q[1] - pos.z); if (dd < dm) { dm = dd; mejor = q; } }
  return mejor;
}
function moverConColision(p, dx, dz, r) {
  if (colision.libre(p.x + dx, p.z + dz, r)) { p.x += dx; p.z += dz; return true; }
  if (colision.libre(p.x + dx, p.z, r)) { p.x += dx; return true; }
  if (colision.libre(p.x, p.z + dz, r)) { p.z += dz; return true; }
  return false;
}
function actualizarPolicias(dt) {
  for (const p of policias) {
    const g = p.g, d = distJ(g);
    if (!persecucion && (d < 10 && estado.calor >= 25 || d < 20 && estado.calor >= 55)) iniciarPersecucion();
    if (p.persigue) {
      let tx = pos.x, tz = pos.z;
      if (p.desvio) { tx = p.desvio[0]; tz = p.desvio[1]; p.desvioT -= dt; if (p.desvioT <= 0 || Math.hypot(tx - g.position.x, tz - g.position.z) < 1) p.desvio = null; }
      const dx = tx - g.position.x, dz = tz - g.position.z, L = Math.hypot(dx, dz) || 1, paso = REGLAS.velPolicia * dt;
      const ax = g.position.x, az = g.position.z;
      moverConColision(g.position, (dx / L) * paso, (dz / L) * paso, 0.35);
      if (Math.hypot(g.position.x - ax, g.position.z - az) < paso * 0.3) {
        p.atorado += dt;
        if (p.atorado > 0.5 && !p.desvio) { p.desvio = rodear(g.position.x, g.position.z); p.desvioT = 3; p.atorado = 0; }
      } else p.atorado = 0;
      girarHacia(g, dx, dz, dt); p.obj.animar(dt, REGLAS.velPolicia);
      if (!enAuto && d < 1.3) { capturado(); return; }
    } else p.obj.animar(dt, avanzarRuta(p, dt, REGLAS.velPeaton));
  }
  for (let i = patrullas.length - 1; i >= 0; i--) {
    const p = patrullas[i], d = Math.hypot(p.x - pos.x, p.z - pos.z);
    if ((p.retirada && d > 35) || d > 90) { quitar(p); patrullas.splice(i, 1); continue; }
    let tx = pos.x, tz = pos.z;
    if (p.desvio) { tx = p.desvio[0]; tz = p.desvio[1]; p.desvioT -= dt; if (p.desvioT <= 0 || Math.hypot(tx - p.x, tz - p.z) < 3) p.desvio = null; }
    if (p.retirada) { tx = p.x * 2 - pos.x; tz = p.z * 2 - pos.z; }
    const dx = tx - p.x, dz = tz - p.z, L = Math.hypot(dx, dz) || 1;
    const choco = conducir(p, dx / L, dz / L, d < 8 && !p.retirada ? 0.5 : 1, false, dt, REGLAS.patrullaMax);
    if (choco) { p.atorado += dt; if (p.atorado > 0.4 && !p.desvio) { p.desvio = rodear(p.x, p.z); p.desvioT = 3; p.atorado = 0; } } else p.atorado = Math.max(0, p.atorado - dt);
    p.g.position.set(p.x, 0, p.z); p.g.rotation.y = p.h;
    p.obj.animar(dt, p.v, persecucion);
    if (persecucion && !p.retirada && d < (enAuto ? 5 : 2.5) && (!enAuto || Math.abs(vocho.v) < 3)) {
      atrapando += dt; if (atrapando > 1.2) { capturado(); return; }
    }
  }
  if (persecucion) {
    const cerca = policias.some((p) => p.persigue && distJ(p.g) < 45) || patrullas.some((p) => !p.retirada && Math.hypot(p.x - pos.x, p.z - pos.z) < 70);
    tiempoLejos = cerca ? 0 : tiempoLejos + dt;
    if (!cerca) atrapando = 0;
    if (tiempoLejos > 5) terminarPersecucion(true);
  }
}

// ================= vehículos =================
// Física arcade: el joystick apunta hacia dónde quieres ir (relativo a la cámara) y el auto gira hacia allá.
function conducir(car, dirX, dirZ, mag, frenar, dt, vmax) {
  let quiere = 0;
  if (mag > 0.15) {
    let d = ang(Math.atan2(-dirX, -dirZ) - car.h);
    if (Math.abs(d) < 2.3) quiere = vmax * mag;
    else { quiere = -REGLAS.autoReversa * mag; d = ang(d + Math.PI); }
    const tasa = 2.3 * dt * Math.min(1, Math.abs(car.v) / 4 + 0.3);
    car.h = ang(car.h + Math.sign(d) * Math.min(Math.abs(d), tasa));
  }
  if (frenar) car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 18 * dt);
  else {
    const acelera = Math.abs(quiere) > Math.abs(car.v) && Math.sign(quiere) === Math.sign(car.v || quiere);
    const acc = acelera ? 7 : 12;
    car.v += Math.max(-acc * dt, Math.min(acc * dt, quiere - car.v));
  }
  const fx = -Math.sin(car.h), fz = -Math.cos(car.h), paso = car.v * dt;
  const nx = car.x + fx * paso, nz = car.z + fz * paso, s = Math.sign(car.v) || 1;
  if (colision.libre(nx, nz, 1.0) && colision.libre(nx + fx * 1.7 * s, nz + fz * 1.7 * s, 0.6)) { car.x = nx; car.z = nz; return false; }
  car.v *= -0.3; return true;
}
function subirAuto() {
  enAuto = true; jugador.grupo.visible = false; document.body.classList.add('manejando'); ui.velo.classList.remove('oculto');
  ui.btnCorrer.textContent = 'Frenar'; camYaw = vocho.h; controles.fijarGiro(camYaw); audio.efecto('puerta');
}
function bajarAuto() {
  enAuto = false; vocho.v = 0; jugador.grupo.visible = true; document.body.classList.remove('manejando'); ui.velo.classList.add('oculto');
  ui.btnCorrer.textContent = 'Correr';
  audio.motor(false); audio.efecto('puerta');
  // bajar por un costado, donde haya espacio
  const c = Math.cos(vocho.h), s = Math.sin(vocho.h);
  for (const [ox, oz] of [[-c * 2.2, s * 2.2], [c * 2.2, -s * 2.2], [s * 3.5, c * 3.5]]) {
    if (colision.libre(vocho.x + ox, vocho.z + oz, 0.35)) { pos.set(vocho.x + ox, 0, vocho.z + oz); return; }
  }
  pos.set(vocho.x, 0, vocho.z);
}
function actualizarTrafico(dt) {
  for (const t of trafico) {
    const g = t.g, fx = -Math.sin(g.rotation.y), fz = -Math.cos(g.rotation.y);
    // frenar si hay alguien enfrente (jugador, su auto u otro coche)
    let alto = false;
    const revisar = (ox, oz) => {
      const dx = ox - g.position.x, dz = oz - g.position.z, adel = dx * fx + dz * fz;
      if (adel > 0 && adel < 8 && Math.abs(dx * fz - dz * fx) < 2.2) alto = true;
    };
    revisar(pos.x, pos.z);
    if (!enAuto) revisar(vocho.x, vocho.z);
    for (const o of trafico) if (o !== t && !alto) revisar(o.g.position.x, o.g.position.z);
    t.vel += ((alto ? 0 : t.velMax) - t.vel) * Math.min(1, dt * (alto ? 6 : 1.5));
    avanzarRuta(t, dt, t.vel);
    t.obj.animar(dt, t.vel, false);
  }
}
function choquesAuto() {
  // empujar peatones fuera del camino (en este juego no hay atropellos) y rebotar contra otros autos
  if (Math.abs(vocho.v) > 2) {
    for (const a of [...clientes, ...policias]) {
      const dx = a.g.position.x - vocho.x, dz = a.g.position.z - vocho.z, d = Math.hypot(dx, dz);
      if (d < 2) {
        const k = (2.4 - d) / (d || 1);
        if (colision.libre(a.g.position.x + dx * k, a.g.position.z + dz * k, 0.35)) { a.g.position.x += dx * k; a.g.position.z += dz * k; }
        const esPoli = policias.includes(a);
        estado.calor = Math.min(100, estado.calor + (esPoli ? 12 : 3));
        if (esPoli && !persecucion) iniciarPersecucion();
      }
    }
  }
  const otros = [...trafico.map((t) => t.g.position), ...patrullas];
  for (const P of otros) {
    const dx = vocho.x - P.x, dz = vocho.z - P.z, d = Math.hypot(dx, dz);
    if (d < 3.4 && d > 0.01) {
      const k = (3.4 - d) / d;
      if (colision.libre(vocho.x + dx * k, vocho.z + dz * k, 1)) { vocho.x += dx * k; vocho.z += dz * k; }
      vocho.v *= 0.4;
    }
  }
}

// ================= tiempo =================
function avanzarHoras(h) {
  while (h > 0) {
    const paso = Math.min(h, 0.25), antes = estado.hora;
    estado.hora += paso; h -= paso;
    if (estado.hora >= 24) { estado.hora -= 24; estado.dia++; }
    if ((antes < 6 && estado.hora >= 6) || (antes > estado.hora && estado.hora >= 6)) amanecer();
    if (antes < 20 && estado.hora >= 20) aviso(TEXTOS.avisos.anochecer);
    if (estado.fin) return;
  }
}
function amanecer() {
  if (estado.dia > REGLAS.diasPlazo && estado.deuda > 0) { terminar('derrotaDeuda'); return; }
  if (estado.deuda > 0) estado.deuda = Math.round(estado.deuda * (1 + REGLAS.interesDiario) / 10) * 10;
  aviso(TEXTOS.avisos.amanecer);
  if (estado.deuda > 0) aviso(txt(azar(TEXTOS.flaco.recordatorio), { dias: Math.max(0, REGLAS.diasPlazo - estado.dia + 1) }), 'alerta');
  guardar();
}

// ================= fin =================
function terminar(tipo) {
  estado.fin = tipo; jugando = false;
  audio.sirena(false); audio.motor(false);
  try { localStorage.removeItem(CLAVE_GUARDADO); } catch (e) { /* nada */ }
  const F = TEXTOS.fin[tipo], pf = $('#pantalla-fin');
  pf.querySelector('h2').textContent = F.titulo;
  pf.querySelector('p').textContent = tipo === 'victoria' && F.epilogo ? F.epilogo.join('\n\n') : (tipo === 'derrotaDeuda' ? TEXTOS.flaco.plazoVencido + ' ' : '') + F.texto;
  pf.classList.toggle('victoria', tipo === 'victoria');
  pf.classList.remove('oculto');
  document.body.classList.remove('persecucion', 'manejando');
  if (tipo === 'victoria') audio.efecto('mision');
}

// ================= interacción =================
const ETIQUETA = {
  escondite: 'Escondite', proveedor: 'Comprar', parada: () => TEXTOS.viaje.boton, cliente: 'Vender',
  auto: () => TEXTOS.auto.subir, bajar: () => TEXTOS.auto.bajar,
  jefe: () => (estado.zona === 'coapa' ? 'Pagar' : 'Hablar'), tuercas: 'Hablar', cuca: 'Hablar',
};
const etiqueta = (t) => { const e = ETIQUETA[t]; return typeof e === 'function' ? e() : e; };
function interactuable() {
  if (enAuto) return Math.abs(vocho.v) < 2 ? { tipo: 'bajar' } : null;
  const R = REGLAS.radioInteraccion, M = misionActual();
  for (const s of Object.values(sitios)) {
    if (s.mision && (!M || M.id !== s.mision)) continue;
    if (Math.hypot(s.x - pos.x, s.z - pos.z) < R) return { tipo: s.id, s };
  }
  let mejor = null, dm = 3;
  for (const c of clientes) { if (c.atendido) continue; const d = distJ(c.g); if (d < dm) { dm = d; mejor = c; } }
  if (mejor) return { tipo: 'cliente', ag: mejor };
  if (Math.hypot(vocho.x - pos.x, vocho.z - pos.z) < 3.2) return { tipo: 'auto' };
  return null;
}
function interactuar(it) {
  switch (it.tipo) {
    case 'escondite': usarEscondite(); break;
    case 'proveedor': tienda('pulgas'); break;
    case 'parada': menuViaje(); break;
    case 'cliente': venderA(it.ag); break;
    case 'auto': subirAuto(); break;
    case 'bajar': bajarAuto(); break;
    case 'tuercas': case 'cuca':
      if (!evento('hablar', { npc: it.tipo })) abrirPanel(TEXTOS.personajes[it.tipo].nombre, azar(TEXTOS.personajes[it.tipo].saludo), [{ texto: 'Ok' }]);
      break;
    case 'jefe': {
      const npc = it.s.npc;
      if (evento('hablar', { npc })) break;
      if (npc === 'flaco') pagarDeuda(TEXTOS.flaco.nombre, TEXTOS.flaco.saludo, TEXTOS.flaco.pagoParcial);
      else if (npc === 'maestra') tienda('maestra');
      else if (npc === 'ramiro') {
        tienda('ramiro', [{ texto: 'Pagar deuda', accion: () => { setTimeout(() => pagarDeuda(TEXTOS.personajes.ramiro.nombre, TEXTOS.personajes.ramiro.saludo, TEXTOS.personajes.ramiro.pago), 60); } }]);
      }
      break;
    }
  }
}

// ================= minimapa =================
const COLOR_SITIO = { escondite: '#3fa9f5', proveedor: '#46c46a', jefe: '#e0443a', parada: '#f0c23a' };
function dibujarMinimapa(yaw, meta) {
  const W = minimapa.width, H = minimapa.height, mm = mundo.minimapa, radio = enAuto ? 190 : 130, k = W / (radio * 2), c = ctxMini;
  c.save(); c.clearRect(0, 0, W, H);
  c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); c.clip();
  c.fillStyle = '#141a26'; c.fillRect(0, 0, W, H);
  c.translate(W / 2, H / 2); c.rotate(yaw);
  c.drawImage(mm.canvas, (pos.x - mm.x0 - radio * 1.5) * mm.escala, (pos.z - mm.z0 - radio * 1.5) * mm.escala, radio * 3 * mm.escala, radio * 3 * mm.escala,
    -radio * 1.5 * k, -radio * 1.5 * k, radio * 3 * k, radio * 3 * k);
  const marca = (x, z, color, r, estrella) => {
    let dx = (x - pos.x) * k, dz = (z - pos.z) * k; const L = Math.hypot(dx, dz), max = W / 2 - r - 2;
    if (L > max) { dx *= max / L; dz *= max / L; }
    c.fillStyle = color; c.beginPath();
    if (estrella) { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - yaw, rr = i % 2 ? r * 0.45 : r; c.lineTo(dx + Math.sin(a) * rr, dz - Math.cos(a) * rr); } c.closePath(); }
    else c.arc(dx, dz, r, 0, Math.PI * 2);
    c.fill();
  };
  for (const cl of clientes) if (cl.interesado && !cl.atendido) marca(cl.g.position.x, cl.g.position.z, '#f0b43a', 2 * dpr);
  const parp = (performance.now() / 250) % 2 < 1;
  for (const p of policias) marca(p.g.position.x, p.g.position.z, p.persigue && parp ? '#ff3b3b' : '#4a8cff', 2.6 * dpr);
  for (const p of patrullas) marca(p.x, p.z, parp ? '#ff3b3b' : '#4a8cff', 3.4 * dpr);
  for (const s of Object.values(sitios)) if (s.marcador.grupo.visible) marca(s.x, s.z, COLOR_SITIO[s.id] || '#b070ff', 3.6 * dpr);
  if (!enAuto) marca(vocho.x, vocho.z, '#f04e23', 3 * dpr);
  if (meta) marca(meta.x, meta.z, '#ffd84a', 6 * dpr, true);
  c.rotate(-yaw);
  c.rotate(-(enAuto ? vocho.h : rumbo) + yaw); c.fillStyle = '#ffffff';
  c.beginPath(); c.moveTo(0, -6 * dpr); c.lineTo(4 * dpr, 5 * dpr); c.lineTo(-4 * dpr, 5 * dpr); c.closePath(); c.fill();
  c.restore();
}

// ================= bucle =================
const controles = crearControles({ joystick: $('#joystick'), perilla: $('#joystick .perilla'), btnAccion: $('#btn-accion'), btnCorrer: $('#btn-correr'), lienzo });
let ultimo = performance.now(), t = 0, tPoblar = 0, tZona = 0, tGuardar = 0, tMini = 0, tHud = 0, zonaActual = '', jugando = false;
let promFrame = 16, tCalidad = 0;
const camPos = new THREE.Vector3(), mira = new THREE.Vector3();

function cuadro() {
  requestAnimationFrame(cuadro);
  const ahora = performance.now(), dt = Math.min((ahora - ultimo) / 1000, 0.1); ultimo = ahora;
  t += dt;
  if (jugando && !panelAbierto && !pausado && !estado.fin) logica(dt);
  if (!estado || !mundo) return;
  if (!jugando) camYaw += dt * 0.05; // menú: la cámara gira despacio sobre Coapa
  const ox = enAuto ? vocho.x : pos.x, oz = enAuto ? vocho.z : pos.z;
  const D0 = !jugando ? 30 : enAuto ? 10 : 7.4;
  let D = D0, H = !jugando ? 13 : enAuto ? 4.4 : 3.4;
  // Si hay un muro entre el jugador y la cámara, acercarla para no ver el interior del edificio.
  if (jugando) {
    const sx = Math.sin(camYaw), sz = Math.cos(camYaw);
    for (let d = 1.5; d <= D; d += 1) {
      if (colision.muro(ox + sx * d, oz + sz * d)) { D = Math.max(2.4, d - 1); H = Math.max(2.3, H * (0.45 + 0.55 * D / D0)); break; }
    }
  }
  camPos.set(ox + Math.sin(camYaw) * D, H, oz + Math.cos(camYaw) * D);
  camara.position.lerp(camPos, Math.min(1, dt * 6));
  mira.set(ox - Math.sin(camYaw) * 5, !jugando ? 3 : enAuto ? 1.7 : 1.9, oz - Math.cos(camYaw) * 5);
  camara.lookAt(mira);
  luces.actualizar(estado.hora);
  const noche = V.factorNoche(estado.hora);
  mundo.ciudad.actualizar(camara.position.x, camara.position.z, noche);
  cielo.actualizar(estado.hora, camara.position.x, camara.position.z);
  if (sol.castShadow) {
    dirSol.copy(sol.position).normalize(); // crearLuces lo coloca relativo al origen en cada cuadro
    sol.target.position.set(ox, 0, oz);
    sol.position.set(ox + dirSol.x * 120, dirSol.y * 120, oz + dirSol.z * 120);
    sol.target.updateMatrixWorld();
  }
  for (const s of Object.values(sitios)) { s.marcador.animar(t); if (s.pj) s.pj.animar(dt, 0); }
  for (const c of clientes) if (c.rombo) c.rombo.rotation.y = t * 2;
  vocho.obj.grupo.position.set(vocho.x, 0, vocho.z); vocho.obj.grupo.rotation.y = vocho.h;
  sombraPies.visible = !enAuto && jugador.grupo.visible; sombraPies.position.set(pos.x, 0.1, pos.z);
  const meta = jugando ? metaActual() : null;
  // la baliza se apaga cuando ya estás encima del objetivo, para no tapar la vista
  baliza.grupo.visible = !!meta && Math.hypot(meta.x - ox, meta.z - oz) > 14;
  if (meta) { baliza.grupo.position.set(meta.x, 0, meta.z); baliza.animar(t); }
  renderer.render(escena, camara);
  tMini -= dt; if (tMini <= 0 && jugando) { tMini = 1 / 20; dibujarMinimapa(camYaw, meta); }
  promFrame = promFrame * 0.95 + dt * 1000 * 0.05; tCalidad += dt;
  if (tCalidad > 3 && promFrame > 24 && calidad > 1) { calidad = Math.max(1, calidad - 0.25); renderer.setPixelRatio(calidad); ajustarTamano(); tCalidad = 0; }
}

function logica(dt) {
  const c = controles.leer();
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
  let mx = rx * c.x + fx * -c.y, mz = rz * c.x + fz * -c.y;
  const L = Math.hypot(mx, mz), mag = Math.min(1, L);
  if (L > 0.001) { mx /= L; mz /= L; }
  if (enAuto) {
    const choco = conducir(vocho, mx, mz, mag, c.correr, dt, REGLAS.autoMax);
    if (choco && Math.abs(vocho.v) > 4) audio.efecto('error');
    // la cámara se acomoda sola detrás del auto
    if (Math.abs(vocho.v) > 1) camYaw += ang(vocho.h - camYaw) * Math.min(1, dt * 2.2);
    controles.fijarGiro(camYaw);
    choquesAuto();
    pos.set(vocho.x, 0, vocho.z);
    vocho.obj.animar(dt, vocho.v, false);
    audio.motor(true, vocho.v);
    tHud -= dt; if (tHud <= 0) { tHud = 0.15; ui.veloB.textContent = Math.round(Math.abs(vocho.v) * 3.6); }
  } else {
    camYaw = c.giro;
    const correr = c.correr && aguante > 1 && mag > 0.1;
    aguante = Math.max(0, Math.min(100, aguante + (correr ? -REGLAS.aguanteGasto : REGLAS.aguanteRecupera) * dt));
    vel = mag * (correr ? REGLAS.velCorrer : REGLAS.velCaminar);
    if (mag > 0.05) {
      moverConColision(pos, mx * vel * dt, mz * vel * dt, 0.35);
      rumbo = Math.atan2(-mx, -mz);
      jugador.grupo.rotation.y += ang(rumbo - jugador.grupo.rotation.y) * Math.min(1, dt * 12);
    }
    jugador.grupo.position.copy(pos);
    jugador.animar(dt, vel);
    ui.btnCorrer.style.setProperty('--aguante', (aguante / 100).toFixed(2));
  }

  avanzarHoras(dt / REGLAS.segundosPorHora);
  if (estado.fin) return;
  if (!persecucion) estado.calor = Math.max(0, estado.calor - dt * 0.6);

  tPoblar -= dt; if (tPoblar <= 0) { tPoblar = 0.7; poblar(); }
  for (const cl of clientes) cl.obj.animar(dt, cl.atendido && distJ(cl.g) < 4 ? 0 : avanzarRuta(cl, dt, REGLAS.velPeaton));
  actualizarTrafico(dt);
  actualizarPolicias(dt);
  if (estado.fin || panelAbierto) return;
  tickMision(dt);
  if (estado.fin || panelAbierto) return;

  if (persecucion && !enAuto && Math.hypot(sitios.escondite.x - pos.x, sitios.escondite.z - pos.z) < 3 &&
    !policias.some((p) => p.persigue && distJ(p.g) < 15)) terminarPersecucion(true);

  const it = interactuable();
  ui.btnAccion.textContent = it ? etiqueta(it.tipo) : '';
  ui.btnAccion.classList.toggle('activo', !!it);
  if (c.accion && it) {
    if (persecucion && it.tipo !== 'auto' && it.tipo !== 'bajar') aviso(azar(TEXTOS.policia.persecucion), 'alerta');
    else interactuar(it);
  }

  tZona -= dt;
  if (tZona <= 0) {
    tZona = 0.5;
    const z = mundo.zonaEn(pos.x, pos.z);
    const nombre = z.nombre || TEXTOS.zonas[estado.zona].nombre;
    if (nombre !== zonaActual) { zonaActual = nombre; ui.zona.textContent = nombre; }
    const clave = z.lugar || (/Periférico/.test(z.nombre) ? 'periferico' : /Tlalpan/.test(z.nombre) ? 'tlalpan' : /Hueso/.test(z.nombre) ? 'hueso' : /Reforma/.test(z.nombre) ? 'reforma' : null);
    if (clave && TEXTOS.lugares[clave] && !estado.lugaresVistos.includes(clave)) { estado.lugaresVistos.push(clave); aviso(TEXTOS.lugares[clave]); }
    dibujarMision();
  }
  tGuardar -= dt; if (tGuardar <= 0) { tGuardar = 30; guardar(); }
  actualizarHUD();
}

// ================= pausa =================
function pausar(p) {
  pausado = p; $('#menu-pausa').classList.toggle('oculto', !p); audio.pausar(p);
  if (p) { controles.soltarTodo(); guardar(); }
}
$('#btn-pausa').addEventListener('click', () => { if (jugando && !estado.fin) pausar(!pausado); });
$('#mp-seguir').addEventListener('click', () => pausar(false));
const btnSonido = $('#mp-sonido'), btnCalidad = $('#mp-calidad');
const pintarAjustes = () => { btnSonido.textContent = `Sonido: ${ajustes.sonido ? 'sí' : 'no'}`; btnCalidad.textContent = `Calidad: ${ajustes.calidad}`; };
const guardarAjustes = () => { try { localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(ajustes)); } catch (e) { /* nada */ } };
btnSonido.addEventListener('click', () => { ajustes.sonido = audio.alternar(); pintarAjustes(); guardarAjustes(); });
btnCalidad.addEventListener('click', () => {
  ajustes.calidad = ajustes.calidad === 'alta' ? 'baja' : 'alta';
  calidad = ajustes.calidad === 'baja' ? 1 : dpr; renderer.setPixelRatio(calidad); sol.castShadow = ajustes.calidad !== 'baja'; ajustarTamano(); pintarAjustes(); guardarAjustes();
});
$('#mp-ayuda').addEventListener('click', () => { const a = $('#menu-pausa .ayuda'); a.textContent = TEXTOS.ayuda.join('\n'); a.classList.toggle('oculto'); });
$('#mp-reiniciar').addEventListener('click', () => { pausar(false); empezar(null); });
pintarAjustes();
document.addEventListener('visibilitychange', () => { if (document.hidden && jugando && !estado.fin) pausar(true); });

// ================= inicio =================
function empezar(partida) {
  audio.activar();
  jugando = false;
  estado = partida || estadoNuevo();
  enAuto = false; jugador.grupo.visible = true; document.body.classList.remove('manejando', 'persecucion');
  ui.velo.classList.add('oculto'); ui.btnCorrer.textContent = 'Correr';
  persecucion = false; audio.sirena(false); colaPaneles.length = 0;
  cargarZona(estado.zona, partida ? { x: estado.x, z: estado.z, auto: estado.auto } : null);
  if (partida && estado.enAuto && colision.libre(estado.auto.x, estado.auto.z, 1.2)) { vocho.x = estado.auto.x; vocho.z = estado.auto.z; pos.set(vocho.x, 0, vocho.z); subirAuto(); }
  camYaw = enAuto ? vocho.h : 0; controles.fijarGiro(camYaw);
  camara.position.set(pos.x, 7, pos.z + 11);
  $('#pantalla-inicio').classList.add('oculto'); $('#pantalla-fin').classList.add('oculto');
  jugando = true; pausado = false; actualizarHUD(); poblar(); dibujarMision();
  if (partida) { estado.misionVista = Math.min(estado.misionVista, estado.mision); presentarMision(); return; }
  TEXTOS.intro.forEach((m, i) => setTimeout(() => aviso(m), 400 + i * 3400));
  setTimeout(presentarMision, 400 + TEXTOS.intro.length * 3400);
}
$('#pantalla-inicio .sub').textContent = TEXTOS.subtitulo;
$('#pantalla-inicio .nota').textContent = TEXTOS.notaInicio;
$('#btn-jugar').addEventListener('click', () => empezar(null));
const previa = cargar();
const btnCont = $('#btn-continuar');
if (previa) btnCont.addEventListener('click', () => empezar(previa)); else btnCont.classList.add('oculto');
$('#btn-reiniciar').addEventListener('click', () => empezar(null));
// fondo del menú: Coapa al anochecer
estado = estadoNuevo(); estado.hora = 20.5; cargarZona('coapa', null);
jugador.grupo.position.copy(pos);
window.__calleSombra = { jugador, // para las pruebas automáticas
  get estado() { return estado; }, pos, vocho, get mundo() { return mundo; }, renderer, camara, escena, clientes, policias, trafico, patrullas,
  get enAuto() { return enAuto; }, misiones: MISIONES, evento, cargarZona, viajar, subirAuto, version: VERSION, fijarYaw: (y) => { camYaw = y; controles.fijarGiro(y); },
  punto: (z, id) => MAPAS[z].puntos[id], lugar,
};
cuadro();
