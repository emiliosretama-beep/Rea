// Calle Sombra v0.2 DEV — ERAGames. Obra de ficción.
// Coapa (CDMX) estilizada a partir de OpenStreetMap. Three.js empaquetado en el HTML (funciona sin internet).
import * as THREE from 'three';
import * as V from './visual.js';
import { TEXTOS } from './textos.js';
import mapa from './mapa-coapa.json';
import { construirMundo } from './mundo.js';
import { crearControles } from './controles.js';

const VERSION = '0.2-dev';
const CLAVE_GUARDADO = 'calle-sombra:v02';

// ---------- reglas del juego (todo ajustable aquí) ----------
const REGLAS = {
  dineroInicial: 300, deudaInicial: 5000, diasPlazo: 7, interesDiario: 0.03,
  capacidad: 15, capturasMax: 3,
  segundosPorHora: 30, horaInicio: 19,
  velCaminar: 4.2, velCorrer: 7.0, aguanteGasto: 22, aguanteRecupera: 12,
  velPolicia: 5.6, velPeaton: 1.4,
  clientesMax: 16, policiasDia: 5, policiasNoche: 3,
  radioInteraccion: 3.5,
  proveedorAbre: 20, proveedorCierra: 5,
};
const PRECIOS = { p1: { compra: 60, venta: 110 }, p2: { compra: 130, venta: 240 }, p3: { compra: 300, venta: 520 } };
const MOD_PERSONALIDAD = {
  tacaño: -0.2, tacaña: -0.2, nervioso: -0.1, nerviosa: -0.1, amable: 0.1, presumido: 0.15, presumida: 0.15,
  desconfiado: -0.15, desconfiada: -0.15, fiestero: 0.2, fiestera: 0.2,
};

// ---------- utilidades ----------
const $ = (s) => document.querySelector(s);
const azar = (a) => a[Math.floor(Math.random() * a.length)];
const dinero = (n) => '$' + Math.round(n).toLocaleString('es-MX');
const txt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : ''));
const horaTexto = (h) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
const producto = (id) => TEXTOS.productos.find((p) => p.id === id);
const totalMerca = (m) => m.p1 + m.p2 + m.p3;
const esNoche = (h) => h >= 20 || h < 6;

// ---------- render ----------
const lienzo = $('#juego');
const dpr = Math.min(window.devicePixelRatio || 1, 2);
const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: dpr < 2, powerPreference: 'high-performance' });
let calidad = dpr;
renderer.setPixelRatio(calidad);
const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(55, 1, 0.5, 340);
function ajustarTamano() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix();
  const lado = Math.round(Math.min(w, h) < 600 ? 120 : 160);
  minimapa.width = lado * dpr; minimapa.height = lado * dpr;
}
const minimapa = $('#minimapa');
const ctxMini = minimapa.getContext('2d');
window.addEventListener('resize', ajustarTamano);
ajustarTamano();

const luces = V.crearLuces(escena);
const mundo = construirMundo(escena, mapa);
const { colision } = mundo;

// ---------- personajes ----------
const PIELES = [0x8d5a3b, 0xa86f48, 0xc68b5e, 0x6e4630, 0xd9a47a];
const ROPAS = [0x3f6e8c, 0x9a3b3b, 0x4f7a4a, 0xc9a23f, 0x6b4f8a, 0xd06a3a, 0x2f2f38, 0xe0d6c2];
const PANTS = [0x2b3445, 0x3b3b3b, 0x5a4a3a, 0x24324a];
function personajeAzar(extra = {}) {
  return V.crearPersonaje({ piel: azar(PIELES), ropa: azar(ROPAS), pantalon: azar(PANTS), cabello: 0x1a1410, gorra: Math.random() < 0.25 ? azar(ROPAS) : null, ...extra });
}

const jugador = V.crearPersonaje({ piel: 0xa86f48, ropa: 0x3d5a80, pantalon: 0x1d2433, cabello: 0x1a1410, gorra: 0xf04e23 });
escena.add(jugador.grupo);

// marcador del cliente interesado (rombo naranja compartido)
const geoRombo = new THREE.OctahedronGeometry(0.22, 0);
const matRombo = new THREE.MeshBasicMaterial({ color: 0xf04e23 });

// ---------- puntos del juego ----------
const P = mapa.puntos;
const sitios = {};
function crearSitio(id, color, conPersonaje) {
  const s = { id, x: P[id].x, z: P[id].z, calle: P[id].calle };
  const m = V.crearMarcador(color); m.grupo.position.set(s.x, 0, s.z); escena.add(m.grupo); s.marcador = m;
  if (conPersonaje) {
    s.pj = conPersonaje(); s.pj.grupo.position.set(s.x, 0, s.z); escena.add(s.pj.grupo);
  }
  sitios[id] = s;
}
crearSitio('escondite', 0x3fa9f5, null);
crearSitio('proveedor', 0x46c46a, () => V.crearPersonaje({ piel: 0x8d5a3b, ropa: 0x1f3d2b, pantalon: 0x222222, cabello: 0x111111, gorra: 0x111111 }));
crearSitio('flaco', 0xe0443a, () => V.crearPersonaje({ piel: 0xc68b5e, ropa: 0xe8e2d0, pantalon: 0x2a2a2a, cabello: 0x111111, gorra: null }));
// que los NPC fijos queden libres de colisión
for (const s of Object.values(sitios)) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
  const i = colision.i(s.x + dx, s.z + dz); if (i >= 0) colision.c[i] = 0;
}

// ---------- estado ----------
let estado = null;
function estadoNuevo() {
  return {
    version: VERSION, dinero: REGLAS.dineroInicial, deuda: REGLAS.deudaInicial, guardado: 0,
    merca: { p1: 0, p2: 0, p3: 0 }, calor: 0, dia: 1, hora: REGLAS.horaInicio, capturas: 0,
    x: P.inicio.x, z: P.inicio.z, lugaresVistos: [],
  };
}
function guardar() {
  if (!estado || estado.fin) return;
  try { localStorage.setItem(CLAVE_GUARDADO, JSON.stringify({ ...estado, x: pos.x, z: pos.z })); } catch (e) { /* modo privado */ }
}
function cargar() {
  try { const s = JSON.parse(localStorage.getItem(CLAVE_GUARDADO)); return s && s.version === VERSION && !s.fin ? s : null; } catch (e) { return null; }
}

// ---------- jugador ----------
const pos = new THREE.Vector3();
let rumbo = 0, aguante = 100, vel = 0;

function moverConColision(p, dx, dz, r) {
  // deslizamiento por ejes: si choca en X, intenta solo Z y viceversa
  if (colision.libre(p.x + dx, p.z + dz, r)) { p.x += dx; p.z += dz; return true; }
  if (colision.libre(p.x + dx, p.z, r)) { p.x += dx; return true; }
  if (colision.libre(p.x, p.z + dz, r)) { p.z += dz; return true; }
  return false;
}

// ---------- caminantes (clientes y patrullas) sobre el grafo real de calles ----------
function rutaBanqueta(Pts, lado, hw) {
  const off = hw + 1.3;
  return Pts.map((p, i) => {
    const a = Pts[Math.max(0, i - 1)], b = Pts[Math.min(Pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [p[0] + (dz / L) * off * lado, p[1] - (dx / L) * off * lado];
  });
}
function siguienteTramo(ag) {
  const ops = mundo.adyacencia[ag.nodo];
  if (!ops || !ops.length) { ag.ruta = null; return; }
  let o = azar(ops);
  if (ops.length > 1 && o.hacia === ag.previo) o = azar(ops);
  ag.previo = ag.nodo; ag.nodo = o.hacia;
  ag.ruta = rutaBanqueta(o.P, ag.lado, o.tramo[3] / 2); ag.i = 1;
}
function moverCaminante(ag, dt, velocidad) {
  if (!ag.ruta) return 0;
  const [tx, tz] = ag.ruta[ag.i];
  const dx = tx - ag.pj.grupo.position.x, dz = tz - ag.pj.grupo.position.z, L = Math.hypot(dx, dz);
  if (L < 0.5) { ag.i++; if (ag.i >= ag.ruta.length) siguienteTramo(ag); return velocidad; }
  const paso = Math.min(L, velocidad * dt);
  ag.pj.grupo.position.x += (dx / L) * paso; ag.pj.grupo.position.z += (dz / L) * paso;
  girarHacia(ag.pj.grupo, dx, dz, dt);
  return velocidad;
}
function girarHacia(g, dx, dz, dt) {
  const obj = Math.atan2(-dx, -dz);
  let d = obj - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
  g.rotation.y += d * Math.min(1, dt * 10);
}
function nuevoCaminante(n, pj) {
  const ag = { pj, nodo: n, previo: -1, lado: Math.random() < 0.5 ? 1 : -1, ruta: null, i: 0 };
  pj.grupo.position.set(mundo.nodos[n * 2], 0, mundo.nodos[n * 2 + 1]);
  siguienteTramo(ag);
  if (ag.ruta) pj.grupo.position.set(ag.ruta[0][0], 0, ag.ruta[0][1]);
  escena.add(pj.grupo);
  return ag;
}
function quitar(ag) { escena.remove(ag.pj.grupo); }

const clientes = [], policias = [];
function poblar() {
  // clientes: aparecen fuera de la vista inmediata y desaparecen lejos
  for (let i = clientes.length - 1; i >= 0; i--)
    if (clientes[i].pj.grupo.position.distanceTo(pos) > 200) { quitar(clientes[i]); clientes.splice(i, 1); }
  let intentos = 3;
  while (clientes.length < REGLAS.clientesMax && intentos--) {
    const ns = mundo.nodosEnAnillo(pos.x, pos.z, 45, 150).filter((n) => mundo.adyacencia[n].length);
    if (!ns.length) break;
    const ag = nuevoCaminante(azar(ns), personajeAzar());
    ag.datos = azar(TEXTOS.clientes);
    ag.interesado = Math.random() < 0.6;
    ag.quiere = azar(['p1', 'p1', 'p2', 'p2', 'p3']);
    ag.atendido = false;
    if (ag.interesado) { ag.rombo = new THREE.Mesh(geoRombo, matRombo); ag.rombo.position.y = 2.3; ag.pj.grupo.add(ag.rombo); }
    clientes.push(ag);
  }
  const meta = esNoche(estado.hora) ? REGLAS.policiasNoche : REGLAS.policiasDia;
  for (let i = policias.length - 1; i >= 0; i--)
    if (!policias[i].persigue && policias[i].pj.grupo.position.distanceTo(pos) > 230) { quitar(policias[i]); policias.splice(i, 1); }
  if (policias.length < meta) {
    const ns = mundo.nodosEnAnillo(pos.x, pos.z, 70, 180).filter((n) => mundo.adyacencia[n].length);
    if (ns.length) {
      const ag = nuevoCaminante(azar(ns), V.crearPersonaje({ piel: azar(PIELES), ropa: 0x1b2a4a, pantalon: 0x141c2e, cabello: 0x111111, gorra: 0x10182b }));
      ag.persigue = false; ag.atorado = 0; ag.desvio = null;
      policias.push(ag);
    }
  }
}

// ---------- interfaz ----------
const ui = {
  dinero: $('#st-dinero b'), deuda: $('#st-deuda b'), merca: $('#st-merca b'),
  dia: $('#st-hora .et'), hora: $('#st-hora b'), calor: $('#calor .barra i'), zona: $('#zona'),
  mensajes: $('#mensajes'), panel: $('#panel'), btnAccion: $('#btn-accion'),
};
function aviso(texto, tipo = '') {
  const d = document.createElement('div'); d.className = 'toast ' + tipo; d.textContent = texto;
  ui.mensajes.appendChild(d);
  while (ui.mensajes.children.length > 2) ui.mensajes.firstChild.remove();
  setTimeout(() => d.remove(), 3200);
}
let panelAbierto = false;
function abrirPanel(titulo, texto, opciones) {
  panelAbierto = true; controles.soltarTodo();
  ui.panel.querySelector('.panel-titulo').textContent = titulo;
  ui.panel.querySelector('.panel-texto').textContent = texto;
  const cont = ui.panel.querySelector('.panel-opciones'); cont.innerHTML = '';
  for (const op of opciones) {
    const b = document.createElement('button'); b.textContent = op.texto;
    if (op.desactivado) b.disabled = true;
    if (op.sec) b.className = 'sec';
    b.addEventListener('click', () => { const r = op.accion && op.accion(); if (r !== 'seguir') cerrarPanel(); });
    cont.appendChild(b);
  }
  ui.panel.classList.remove('oculto');
}
function cerrarPanel() { panelAbierto = false; ui.panel.classList.add('oculto'); actualizarHUD(); guardar(); }
function actualizarHUD() {
  ui.dinero.textContent = dinero(estado.dinero) + (estado.guardado ? ` (+${dinero(estado.guardado)})` : '');
  ui.deuda.textContent = dinero(estado.deuda);
  ui.merca.textContent = `${totalMerca(estado.merca)}/${REGLAS.capacidad}`;
  ui.dia.textContent = `Día ${estado.dia} de ${REGLAS.diasPlazo}`;
  ui.hora.textContent = horaTexto(estado.hora);
  ui.calor.style.width = Math.round(estado.calor) + '%';
  document.documentElement.style.setProperty('--calor', (estado.calor / 100).toFixed(2));
}

// ---------- tratos ----------
function hablarFlaco() {
  const F = TEXTOS.flaco;
  if (estado.dinero <= 0) return abrirPanel(F.nombre, azar(F.sinDinero), [{ texto: 'Ya me voy' }]);
  const pagar = (m) => () => {
    m = Math.min(m, estado.dinero, estado.deuda);
    estado.dinero -= m; estado.deuda -= m;
    if (estado.deuda <= 0) { estado.deuda = 0; aviso(azar(F.pagoTotal), 'exito'); setTimeout(() => terminar('victoria'), 1800); }
    else aviso(azar(F.pagoParcial));
  };
  abrirPanel(F.nombre, `${azar(F.saludo)}\nDeuda: ${dinero(estado.deuda)}`, [
    { texto: `Abonar ${dinero(Math.min(500, estado.dinero, estado.deuda))}`, accion: pagar(500) },
    { texto: `Dar todo (${dinero(Math.min(estado.dinero, estado.deuda))})`, accion: pagar(Infinity) },
    { texto: 'Luego', sec: true },
  ]);
}
function hablarProveedor() {
  const Pv = TEXTOS.proveedor;
  const h = estado.hora;
  if (!(h >= REGLAS.proveedorAbre || h < REGLAS.proveedorCierra))
    return abrirPanel(Pv.nombre, `${Pv.cerrado}\n(Atiende de ${REGLAS.proveedorAbre}:00 a 0${REGLAS.proveedorCierra}:00)`, [{ texto: 'Ok' }]);
  const libres = REGLAS.capacidad - totalMerca(estado.merca);
  const ops = TEXTOS.productos.map((p) => {
    const precio = PRECIOS[p.id].compra, n = Math.min(5, libres, Math.floor(estado.dinero / precio));
    return {
      texto: n > 0 ? `${n} × ${p.nombre} (${dinero(n * precio)})` : `${p.nombre} — ${dinero(precio)} c/u`,
      desactivado: n <= 0,
      accion: () => {
        estado.dinero -= n * precio; estado.merca[p.id] += n;
        aviso(txt(azar(Pv.compra), { producto: p.nombre, dinero: dinero(n * precio) }), 'exito');
        actualizarHUD(); hablarProveedor(); return 'seguir';
      },
    };
  });
  let texto = azar(Pv.saludo);
  if (libres <= 0) texto = TEXTOS.avisos.inventarioLleno;
  else if (estado.dinero < PRECIOS.p1.compra) texto = azar(Pv.sinDinero);
  abrirPanel(Pv.nombre, texto, [...ops, { texto: 'Listo', sec: true }]);
}
function usarEscondite() {
  const E = TEXTOS.escondite, noche = esNoche(estado.hora);
  abrirPanel(E.nombre, `Guardado: ${dinero(estado.guardado)}. Aquí la policía no te encuentra.`, [
    { texto: `Guardar ${dinero(estado.dinero)}`, desactivado: estado.dinero <= 0, accion: () => { estado.guardado += estado.dinero; estado.dinero = 0; aviso(E.guardar, 'exito'); } },
    { texto: `Sacar ${dinero(estado.guardado)}`, desactivado: estado.guardado <= 0, accion: () => { estado.dinero += estado.guardado; estado.guardado = 0; aviso(E.sacar); } },
    {
      texto: noche ? 'Dormir hasta las 08:00' : 'Dormir hasta las 20:00',
      accion: () => {
        const meta = noche ? 8 : 20;
        let h = (meta - estado.hora + 24) % 24 || 24;
        avanzarHoras(h); estado.calor = 0; aviso(E.descanso);
      },
    },
    { texto: 'Salir', sec: true },
  ]);
}
function venderA(ag) {
  const C = ag.datos;
  ag.atendido = true; if (ag.rombo) { ag.pj.grupo.remove(ag.rombo); ag.rombo = null; }
  if (!ag.interesado) { estado.calor = Math.min(100, estado.calor + 2); return abrirPanel(`${C.apodo}`, C.rechaza, [{ texto: 'Ni modo' }]); }
  const pid = estado.merca[ag.quiere] > 0 ? ag.quiere : ['p3', 'p2', 'p1'].find((p) => estado.merca[p] > 0);
  if (!pid) return abrirPanel(C.apodo, `${C.saludo}\n${TEXTOS.avisos.noTienesMerca}`, [{ texto: 'Ok' }]);
  const base = PRECIOS[pid].venta, prod = producto(pid);
  const mod = (MOD_PERSONALIDAD[C.personalidad] || 0) + (esNoche(estado.hora) ? 0.1 : 0) + (pid !== ag.quiere ? -0.15 : 0);
  const intentar = (factor, prob) => () => {
    if (Math.random() < prob + mod) {
      const precio = Math.round(base * factor / 5) * 5;
      estado.merca[pid]--; estado.dinero += precio;
      const subeCalor = esNoche(estado.hora) ? 5 : 8;
      estado.calor = Math.min(100, estado.calor + subeCalor);
      aviso(`${C.acepta} (+${dinero(precio)})`, 'exito');
      testigos();
    } else if (factor > 1.2 && /taca/.test(C.personalidad)) {
      const contra = Math.round(base * 0.9 / 5) * 5;
      abrirPanel(C.apodo, C.regatea, [
        { texto: `Va, ${dinero(contra)}`, accion: () => { estado.merca[pid]--; estado.dinero += contra; estado.calor = Math.min(100, estado.calor + 6); aviso(TEXTOS.avisos.ventaHecha, 'exito'); testigos(); } },
        { texto: 'No', sec: true },
      ]);
      return 'seguir';
    } else aviso(C.rechaza);
  };
  abrirPanel(`${C.apodo} · ${C.personalidad}`, `${C.saludo}\nQuiere: ${producto(ag.quiere).nombre}${pid !== ag.quiere ? ` (le ofreces ${prod.nombre})` : ''}`, [
    { texto: `Barato ${dinero(Math.round(base * 0.8 / 5) * 5)}`, accion: intentar(0.8, 0.95) },
    { texto: `Justo ${dinero(base)}`, accion: intentar(1, 0.72) },
    { texto: `Caro ${dinero(Math.round(base * 1.35 / 5) * 5)}`, accion: intentar(1.35, 0.42) },
    { texto: 'Mejor no', sec: true },
  ]);
}
// si un policía está cerca durante una venta, te ve
function testigos() {
  for (const p of policias) if (p.pj.grupo.position.distanceTo(pos) < 24) {
    estado.calor = Math.min(100, estado.calor + 25); iniciarPersecucion(); return;
  }
  if (estado.calor >= 70) aviso(TEXTOS.avisos.calorAlto, 'alerta');
}

// ---------- policía ----------
let persecucion = false, tiempoLejos = 0;
function iniciarPersecucion() {
  if (persecucion) return;
  persecucion = true; tiempoLejos = 0;
  document.body.classList.add('persecucion');
  aviso(azar(TEXTOS.policia.alerta), 'alerta');
  for (const p of policias) if (p.pj.grupo.position.distanceTo(pos) < 90) p.persigue = true;
}
function terminarPersecucion(escapaste) {
  persecucion = false; document.body.classList.remove('persecucion');
  for (const p of policias) { p.persigue = false; p.desvio = null; }
  if (escapaste) { estado.calor = Math.max(0, estado.calor - 20); aviso(azar(TEXTOS.policia.perdido), 'exito'); }
}
function capturado() {
  terminarPersecucion(false);
  estado.capturas++;
  const perdido = Math.round(estado.dinero * 0.5);
  estado.dinero -= perdido; estado.merca = { p1: 0, p2: 0, p3: 0 }; estado.calor = 0;
  pos.set(sitios.escondite.x, 0, sitios.escondite.z);
  for (const p of policias) quitar(p); policias.length = 0;
  if (estado.capturas >= REGLAS.capturasMax) return terminar('derrotaPolicia');
  abrirPanel('Te atraparon', `${TEXTOS.policia.atrapado}\nPerdiste tu mercancía y ${dinero(perdido)}. Capturas: ${estado.capturas}/${REGLAS.capturasMax}.`, [{ texto: 'Seguir' }]);
}
function actualizarPolicias(dt) {
  for (const p of policias) {
    const g = p.pj.grupo;
    const d = g.position.distanceTo(pos);
    if (!persecucion && (d < 10 && estado.calor >= 25 || d < 20 && estado.calor >= 55)) iniciarPersecucion();
    if (p.persigue) {
      let tx = pos.x, tz = pos.z;
      if (p.desvio) { tx = p.desvio[0]; tz = p.desvio[1]; p.desvioT -= dt; if (p.desvioT <= 0 || Math.hypot(tx - g.position.x, tz - g.position.z) < 1) p.desvio = null; }
      const dx = tx - g.position.x, dz = tz - g.position.z, L = Math.hypot(dx, dz) || 1;
      const paso = REGLAS.velPolicia * dt;
      const antes = g.position.clone();
      moverConColision(g.position, (dx / L) * paso, (dz / L) * paso, 0.35);
      if (g.position.distanceTo(antes) < paso * 0.3) {
        p.atorado += dt;
        if (p.atorado > 0.5 && !p.desvio) {
          // atorado contra un edificio: rodear por la calle más cercana hacia el jugador
          const n = mundo.nodoCercano(g.position.x, g.position.z, 0, 80);
          if (n >= 0) {
            let mejor = null, dm = 1e9;
            for (const o of mundo.adyacencia[n]) {
              const q = o.P[Math.min(1, o.P.length - 1)], dd = Math.hypot(q[0] - pos.x, q[1] - pos.z);
              if (dd < dm) { dm = dd; mejor = q; }
            }
            const nx = mundo.nodos[n * 2], nz = mundo.nodos[n * 2 + 1];
            p.desvio = Math.hypot(nx - g.position.x, nz - g.position.z) > 2 ? [nx, nz] : mejor; p.desvioT = 3;
          }
          p.atorado = 0;
        }
      } else p.atorado = 0;
      girarHacia(g, dx, dz, dt);
      p.pj.animar(dt, REGLAS.velPolicia);
      if (d < 1.3) return capturado();
    } else {
      p.pj.animar(dt, moverCaminante(p, dt, REGLAS.velPeaton));
    }
  }
  if (persecucion) {
    const cerca = policias.some((p) => p.persigue && p.pj.grupo.position.distanceTo(pos) < 45);
    tiempoLejos = cerca ? 0 : tiempoLejos + dt;
    if (tiempoLejos > 5 || !policias.some((p) => p.persigue)) terminarPersecucion(true);
  }
}

// ---------- tiempo ----------
function avanzarHoras(h) {
  while (h > 0) {
    const paso = Math.min(h, 0.25), antes = estado.hora;
    estado.hora += paso; h -= paso;
    if (estado.hora >= 24) { estado.hora -= 24; estado.dia++; }
    if (antes < 6 && estado.hora >= 6 || antes > estado.hora && estado.hora >= 6) amanecer();
    if (antes < 20 && estado.hora >= 20) aviso(TEXTOS.avisos.anochecer);
    if (estado.fin) return;
  }
}
function amanecer() {
  if (estado.dia > REGLAS.diasPlazo && estado.deuda > 0) return terminar('derrotaDeuda');
  estado.deuda = Math.round(estado.deuda * (1 + REGLAS.interesDiario) / 10) * 10;
  const dias = REGLAS.diasPlazo - estado.dia + 1;
  aviso(TEXTOS.avisos.amanecer);
  aviso(txt(azar(TEXTOS.flaco.recordatorio), { dias }), 'alerta');
  guardar();
}

// ---------- fin ----------
function terminar(tipo) {
  estado.fin = tipo;
  try { localStorage.removeItem(CLAVE_GUARDADO); } catch (e) { /* nada */ }
  const F = TEXTOS.fin[tipo];
  $('#pantalla-fin h2').textContent = F.titulo;
  $('#pantalla-fin p').textContent = tipo === 'derrotaDeuda' ? TEXTOS.flaco.plazoVencido + ' ' + F.texto : F.texto;
  $('#pantalla-fin').classList.remove('oculto');
  document.body.classList.remove('persecucion');
}

// ---------- interacción ----------
function interactuable() {
  const R = REGLAS.radioInteraccion;
  for (const id of ['flaco', 'proveedor', 'escondite']) {
    const s = sitios[id]; if (Math.hypot(s.x - pos.x, s.z - pos.z) < R) return { tipo: id };
  }
  let mejor = null, dm = 3;
  for (const c of clientes) {
    if (c.atendido) continue;
    const d = c.pj.grupo.position.distanceTo(pos); if (d < dm) { dm = d; mejor = c; }
  }
  return mejor ? { tipo: 'cliente', ag: mejor } : null;
}
const ETIQUETA = { flaco: 'Pagar', proveedor: 'Comprar', escondite: 'Escondite', cliente: 'Vender' };

// ---------- minimapa ----------
function dibujarMinimapa(yaw) {
  const W = minimapa.width, H = minimapa.height, mm = mundo.minimapa;
  const radio = 130, k = W / (radio * 2);
  const c = ctxMini;
  c.save(); c.clearRect(0, 0, W, H);
  c.beginPath(); c.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); c.clip();
  c.fillStyle = '#141a26'; c.fillRect(0, 0, W, H);
  c.translate(W / 2, H / 2); c.rotate(yaw);
  c.drawImage(mm.canvas, (pos.x - mm.x0 - radio * 1.5) * mm.escala, (pos.z - mm.z0 - radio * 1.5) * mm.escala, radio * 3 * mm.escala, radio * 3 * mm.escala,
    -radio * 1.5 * k, -radio * 1.5 * k, radio * 3 * k, radio * 3 * k);
  const punto = (x, z, color, r) => {
    let dx = (x - pos.x) * k, dz = (z - pos.z) * k; const L = Math.hypot(dx, dz), max = W / 2 - r - 2;
    if (L > max) { dx *= max / L; dz *= max / L; }
    c.fillStyle = color; c.beginPath(); c.arc(dx, dz, r, 0, Math.PI * 2); c.fill();
  };
  for (const cl of clientes) if (cl.interesado && !cl.atendido) punto(cl.pj.grupo.position.x, cl.pj.grupo.position.z, '#f0b43a', 2 * dpr);
  const parp = (performance.now() / 250) % 2 < 1;
  for (const p of policias) punto(p.pj.grupo.position.x, p.pj.grupo.position.z, p.persigue && parp ? '#ff3b3b' : '#4a8cff', 2.6 * dpr);
  punto(sitios.escondite.x, sitios.escondite.z, '#3fa9f5', 4 * dpr);
  punto(sitios.proveedor.x, sitios.proveedor.z, '#46c46a', 4 * dpr);
  punto(sitios.flaco.x, sitios.flaco.z, '#e0443a', 4 * dpr);
  c.rotate(-yaw);
  // jugador: flecha al centro apuntando hacia donde mira
  c.rotate(-rumbo + yaw); c.fillStyle = '#ffffff';
  c.beginPath(); c.moveTo(0, -6 * dpr); c.lineTo(4 * dpr, 5 * dpr); c.lineTo(-4 * dpr, 5 * dpr); c.closePath(); c.fill();
  c.restore();
}

// ---------- bucle ----------
const controles = crearControles({ joystick: $('#joystick'), perilla: $('#joystick .perilla'), btnAccion: $('#btn-accion'), btnCorrer: $('#btn-correr'), lienzo });
let ultimo = performance.now();
let t = 0, tPoblar = 0, tZona = 0, tGuardar = 0, tMini = 0, zonaActual = '', jugando = false;
let promFrame = 16, tCalidad = 0;
const camPos = new THREE.Vector3(), mira = new THREE.Vector3();

function cuadro() {
  requestAnimationFrame(cuadro);
  const ahora = performance.now(), dt = Math.min((ahora - ultimo) / 1000, 0.1); ultimo = ahora;
  t += dt;
  if (jugando && !panelAbierto && !estado.fin) logica(dt);
  // cámara (sigue aunque haya panel)
  const yaw = camYaw;
  // cámara en tercera persona, baja para ver el horizonte y los lugares
  camPos.set(pos.x + Math.sin(yaw) * 11, 7, pos.z + Math.cos(yaw) * 11);
  camara.position.lerp(camPos, Math.min(1, dt * 6));
  mira.set(pos.x - Math.sin(yaw) * 6, 2.2, pos.z - Math.cos(yaw) * 6);
  camara.lookAt(mira);
  luces.actualizar(estado ? estado.hora : 19);
  for (const s of Object.values(sitios)) { s.marcador.animar(t); if (s.pj) s.pj.animar(dt, 0); }
  for (const c of clientes) if (c.rombo) c.rombo.rotation.y = t * 2;
  renderer.render(escena, camara);
  tMini -= dt; if (tMini <= 0 && estado) { tMini = 1 / 20; dibujarMinimapa(camYaw); }
  // calidad adaptable: si va lento, bajar resolución
  promFrame = promFrame * 0.95 + dt * 1000 * 0.05; tCalidad += dt;
  if (tCalidad > 3 && promFrame > 24 && calidad > 1) { calidad = Math.max(1, calidad - 0.25); renderer.setPixelRatio(calidad); ajustarTamano(); tCalidad = 0; }
}
let camYaw = 0;

function logica(dt) {
  const c = controles.leer();
  camYaw = c.giro;
  // movimiento relativo a la cámara
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
  let mx = rx * c.x + fx * -c.y, mz = rz * c.x + fz * -c.y;
  const mag = Math.min(1, Math.hypot(mx, mz));
  const correr = c.correr && aguante > 1 && mag > 0.1;
  aguante = Math.max(0, Math.min(100, aguante + (correr ? -REGLAS.aguanteGasto : REGLAS.aguanteRecupera) * dt));
  vel = mag * (correr ? REGLAS.velCorrer : REGLAS.velCaminar);
  if (mag > 0.05) {
    const L = Math.hypot(mx, mz); mx /= L; mz /= L;
    moverConColision(pos, mx * vel * dt, mz * vel * dt, 0.35);
    rumbo = Math.atan2(-mx, -mz);
    let d = rumbo - jugador.grupo.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    jugador.grupo.rotation.y += d * Math.min(1, dt * 12);
  }
  jugador.grupo.position.copy(pos);
  jugador.animar(dt, vel);
  $('#btn-correr').style.setProperty('--aguante', (aguante / 100).toFixed(2));

  // tiempo y calor
  avanzarHoras(dt / REGLAS.segundosPorHora);
  if (estado.fin) return;
  if (!persecucion) estado.calor = Math.max(0, estado.calor - dt * 0.6);

  // gente
  tPoblar -= dt; if (tPoblar <= 0) { tPoblar = 0.7; poblar(); }
  for (const cl of clientes) cl.pj.animar(dt, cl.atendido && cl.pj.grupo.position.distanceTo(pos) < 4 ? 0 : moverCaminante(cl, dt, REGLAS.velPeaton));
  actualizarPolicias(dt);
  if (estado.fin || panelAbierto) return;

  // escondite durante persecución: si llegas sin policía a 15 m, te pierden
  if (persecucion && Math.hypot(sitios.escondite.x - pos.x, sitios.escondite.z - pos.z) < 3 &&
    !policias.some((p) => p.persigue && p.pj.grupo.position.distanceTo(pos) < 15)) terminarPersecucion(true);

  // interacción
  const it = interactuable();
  ui.btnAccion.textContent = it ? ETIQUETA[it.tipo] : '';
  ui.btnAccion.classList.toggle('activo', !!it);
  if (c.accion && it && !persecucion) {
    if (it.tipo === 'flaco') hablarFlaco();
    else if (it.tipo === 'proveedor') hablarProveedor();
    else if (it.tipo === 'escondite') usarEscondite();
    else venderA(it.ag);
  } else if (c.accion && it && persecucion) aviso(azar(TEXTOS.policia.persecucion), 'alerta');

  // zona actual
  tZona -= dt;
  if (tZona <= 0) {
    tZona = 0.5;
    const z = mundo.zonaEn(pos.x, pos.z);
    if (z.nombre !== zonaActual) { zonaActual = z.nombre; ui.zona.textContent = z.nombre; }
    const clave = z.lugar || (/Periférico/.test(z.nombre) ? 'periferico' : /Tlalpan/.test(z.nombre) ? 'tlalpan' : /Hueso/.test(z.nombre) ? 'hueso' : null);
    if (clave && TEXTOS.lugares[clave] && !estado.lugaresVistos.includes(clave)) { estado.lugaresVistos.push(clave); aviso(TEXTOS.lugares[clave]); }
  }
  tGuardar -= dt; if (tGuardar <= 0) { tGuardar = 30; guardar(); }
  actualizarHUD();
}

// ---------- inicio ----------
function empezar(partida) {
  estado = partida || estadoNuevo();
  pos.set(estado.x, 0, estado.z);
  if (!colision.libre(pos.x, pos.z, 0.35)) pos.set(P.inicio.x, 0, P.inicio.z);
  camara.position.set(pos.x, 7, pos.z + 11);
  for (const a of [...clientes, ...policias]) quitar(a);
  clientes.length = 0; policias.length = 0;
  terminarPersecucion(false); persecucion = false;
  $('#pantalla-inicio').classList.add('oculto'); $('#pantalla-fin').classList.add('oculto');
  jugando = true; actualizarHUD(); poblar();
  if (!partida) TEXTOS.intro.forEach((m, i) => setTimeout(() => aviso(m), 600 + i * 3800));
}
$('.sub').textContent = TEXTOS.subtitulo;
$('.nota').textContent = TEXTOS.notaInicio;
$('#btn-jugar').addEventListener('click', () => empezar(null));
const previa = cargar();
const btnCont = $('#btn-continuar');
if (previa) btnCont.addEventListener('click', () => empezar(previa)); else btnCont.classList.add('oculto');
$('#btn-reiniciar').addEventListener('click', () => empezar(null));
document.addEventListener('visibilitychange', () => { if (document.hidden) { guardar(); controles.soltarTodo(); } });
estado = null;
pos.set(P.inicio.x, 0, P.inicio.z);
jugador.grupo.position.copy(pos);
window.__calleSombra = { get estado() { return estado; }, pos, mundo, renderer, camara, escena, clientes, policias, version: VERSION }; // para pruebas
cuadro();
