// Generador de 3 carros low-poly genéricos para ERAGames (Three.js r160).
// Convención: 1 unidad = 1 metro, Y arriba, frente del carro hacia -Z,
// origen en el suelo, centrado entre los ejes.
// Ruedas: nodos "rueda_DI" (delantera izq.), "rueda_DD", "rueda_TI", "rueda_TD".
// Cada nodo está en el centro del cubo: rotation.x = rodar, rotation.y = girar (solo delanteras).
import * as THREE from 'three';

const mat = (name, color, extra = {}) =>
  new THREE.MeshStandardMaterial({ name, color, flatShading: true, roughness: 0.6, metalness: 0.1, ...extra });

function paleta(pintura, acento) {
  return {
    pintura: mat('pintura', pintura, { roughness: 0.35, metalness: 0.2 }),
    acento: mat('acento', acento, { roughness: 0.4 }),
    vidrio: mat('vidrio', 0x1b2635, { roughness: 0.1, metalness: 0.5 }),
    negro: mat('negro', 0x16181c, { roughness: 0.8 }),
    llanta: mat('llanta', 0x202124, { roughness: 0.95 }),
    rin: mat('rin', 0xc9ccd1, { roughness: 0.3, metalness: 0.7 }),
    faro: mat('faro', 0xfff6d8, { emissive: 0xfff1c0, emissiveIntensity: 0.8 }),
    calavera: mat('calavera', 0xd01818, { emissive: 0x900000, emissiveIntensity: 0.6 }),
    metal: mat('metal', 0x8a8f96, { roughness: 0.4, metalness: 0.8 }),
  };
}

// Silueta lateral (x = largo, + = frente; y = alto) extruida a lo ancho.
function perfil(puntos, ancho, material, nombre) {
  const s = new THREE.Shape(puntos.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: ancho, bevelEnabled: false });
  g.translate(0, 0, -ancho / 2);
  g.rotateY(Math.PI / 2); // frente (+x) pasa a -z
  const m = new THREE.Mesh(g, material);
  m.name = nombre;
  return m;
}

function caja(sx, sy, sz, x, y, z, material, nombre) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  m.position.set(x, y, z);
  if (nombre) m.name = nombre;
  return m;
}

function tubo(r, largo, eje, x, y, z, material, nombre, segs = 8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, largo, segs), material);
  if (eje === 'x') m.rotation.z = Math.PI / 2;
  if (eje === 'z') m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  if (nombre) m.name = nombre;
  return m;
}

function rueda(nombre, r, ancho, x, z, m, rinColor) {
  const nodo = new THREE.Group();
  nodo.name = nombre;
  nodo.position.set(x, r, z);
  const lado = Math.sign(x);
  const llanta = tubo(r, ancho, 'x', 0, 0, 0, m.llanta, nombre + '_llanta', 12);
  const rin = tubo(r * 0.62, ancho + 0.02, 'x', 0.01 * lado, 0, 0, rinColor || m.rin, nombre + '_rin', 8);
  const cubo = tubo(r * 0.18, ancho + 0.05, 'x', 0.02 * lado, 0, 0, m.negro, nombre + '_cubo', 6);
  nodo.add(llanta, rin, cubo);
  return nodo;
}

function ruedas(grupo, r, ancho, via, ejeDel, ejeTras, m, rinColor) {
  grupo.add(
    rueda('rueda_DI', r, ancho, -via, -ejeDel, m, rinColor),
    rueda('rueda_DD', r, ancho, via, -ejeDel, m, rinColor),
    rueda('rueda_TI', r, ancho, -via, ejeTras, m, rinColor),
    rueda('rueda_TD', r, ancho, via, ejeTras, m, rinColor),
  );
}

// ---------- 1. Rally: hatchback compacto ----------
export function crearRally() {
  const m = paleta(0xf3f4f6, 0xf04e23);
  const g = new THREE.Group();
  g.name = 'carro_rally';
  const L = 4.0;
  // Carrocería baja (hasta la línea de ventanas)
  g.add(perfil([[-2.0, 0.34], [1.95, 0.34], [2.05, 0.5], [2.0, 0.78], [0.85, 0.96], [-1.85, 0.98], [-2.02, 0.78], [-2.05, 0.45]], 1.74, m.pintura, 'carroceria'));
  // Habitáculo (vidrio) y techo
  g.add(perfil([[0.85, 0.95], [-1.85, 0.97], [-1.62, 1.38], [-0.05, 1.42]], 1.5, m.vidrio, 'cabina'));
  g.add(perfil([[-0.02, 1.38], [-1.65, 1.36], [-1.6, 1.44], [-0.08, 1.46]], 1.54, m.pintura, 'techo'));
  // Franja ERA naranja sobre cofre, techo y costados
  g.add(caja(0.36, 0.02, 1.2, 0, 0.95, -1.35, m.acento, 'franja_cofre'));
  g.add(caja(0.36, 0.02, 1.5, 0, 1.465, 0.82, m.acento, 'franja_techo'));
  g.add(caja(1.76, 0.12, 3.2, 0, 0.62, 0, m.acento, 'franja_lateral'));
  // Salpicaderas anchas (look rally)
  for (const [x, z] of [[-0.86, -1.3], [0.86, -1.3], [-0.86, 1.25], [0.86, 1.25]]) {
    g.add(caja(0.16, 0.14, 0.95, x, 0.78, z, m.pintura, 'salpicadera'));
  }
  // Alerón trasero sobre el portón
  g.add(caja(1.5, 0.05, 0.38, 0, 1.5, 1.72, m.negro, 'aleron'));
  g.add(caja(0.06, 0.12, 0.2, -0.6, 1.43, 1.66, m.negro), caja(0.06, 0.12, 0.2, 0.6, 1.43, 1.66, m.negro));
  // Toma de aire en techo
  g.add(caja(0.3, 0.08, 0.35, 0, 1.5, -0.1, m.negro, 'toma_techo'));
  // Faros normales, calaveras y faros extra en el cofre (barra con 4)
  g.add(caja(0.34, 0.12, 0.05, -0.62, 0.68, -2.03, m.faro, 'faro'), caja(0.34, 0.12, 0.05, 0.62, 0.68, -2.03, m.faro, 'faro'));
  g.add(caja(0.3, 0.12, 0.04, -0.66, 0.82, 2.02, m.calavera, 'calavera'), caja(0.3, 0.12, 0.04, 0.66, 0.82, 2.02, m.calavera, 'calavera'));
  g.add(caja(1.3, 0.05, 0.06, 0, 0.98, -1.88, m.negro, 'barra_faros'));
  for (const x of [-0.48, -0.16, 0.16, 0.48]) {
    const f = tubo(0.11, 0.1, 'z', x, 1.08, -1.9, m.negro, 'faro_extra_caja', 10);
    const v = tubo(0.085, 0.02, 'z', x, 1.08, -1.96, m.faro, 'faro_extra', 10);
    g.add(f, v);
  }
  // Defensas, loderas, escape
  g.add(caja(1.78, 0.18, 0.14, 0, 0.42, -2.02, m.negro, 'defensa_del'), caja(1.78, 0.16, 0.12, 0, 0.42, 2.02, m.negro, 'defensa_tras'));
  g.add(caja(0.3, 0.26, 0.02, -0.82, 0.22, 1.62, m.acento, 'lodera'), caja(0.3, 0.26, 0.02, 0.82, 0.22, 1.62, m.acento, 'lodera'));
  g.add(tubo(0.05, 0.25, 'z', 0.5, 0.32, 2.08, m.metal, 'escape'));
  g.add(caja(0.08, 0.07, 0.22, -0.92, 1.02, -0.85, m.negro, 'espejo'), caja(0.08, 0.07, 0.22, 0.92, 1.02, -0.85, m.negro, 'espejo'));
  ruedas(g, 0.36, 0.3, 0.8, 1.3, 1.25, m, mat('rin', 0xf2c94c, { roughness: 0.3, metalness: 0.5 }));
  g.userData = { nombre: 'Rally hatchback', largo: L };
  return g;
}

// ---------- 2. Pickup 4x4 ----------
export function crearPickup() {
  const m = paleta(0x5d6b33, 0xe8a33d);
  const g = new THREE.Group();
  g.name = 'carro_pickup4x4';
  const ys = 0.62; // suspensión alta: piso de la carrocería
  // Chasis visible
  g.add(caja(0.18, 0.16, 4.1, -0.5, ys - 0.06, 0, m.negro, 'chasis'), caja(0.18, 0.16, 4.1, 0.5, ys - 0.06, 0, m.negro, 'chasis'));
  for (const z of [-1.45, 1.4]) {
    g.add(tubo(0.06, 1.6, 'x', 0, 0.44, z, m.metal, 'eje'));
    g.add(tubo(0.05, 0.38, 'y', -0.62, 0.62, z, m.acento, 'amortiguador'), tubo(0.05, 0.38, 'y', 0.62, 0.62, z, m.acento, 'amortiguador'));
  }
  // Cabina y cofre (cabina sencilla larga)
  g.add(perfil([[2.25, ys], [2.28, ys + 0.55], [1.05, ys + 0.68], [-0.75, ys + 0.68], [-0.75, ys]], 1.84, m.pintura, 'carroceria'));
  g.add(perfil([[1.05, ys + 0.66], [-0.75, ys + 0.66], [-0.72, ys + 1.22], [0.45, ys + 1.22]], 1.66, m.vidrio, 'cabina'));
  g.add(caja(1.7, 0.08, 1.22, 0, ys + 1.25, -0.14, m.pintura, 'techo'));
  // Caja trasera: piso + 3 paredes
  const zc = -1.5, lc = 1.5; // centro z (hacia atrás es +z) y largo
  const zb = 1.5;
  g.add(caja(1.84, 0.12, lc, 0, ys + 0.06, zb, m.pintura, 'caja_piso'));
  g.add(caja(0.08, 0.55, lc, -0.88, ys + 0.38, zb, m.pintura, 'caja_lado'), caja(0.08, 0.55, lc, 0.88, ys + 0.38, zb, m.pintura, 'caja_lado'));
  g.add(caja(1.84, 0.55, 0.08, 0, ys + 0.38, zb + lc / 2 - 0.04, m.pintura, 'caja_puerta'));
  g.add(caja(1.84, 0.62, 0.06, 0, ys + 0.38, 0.73, m.pintura, 'caja_frente'));
  // Llanta de refacción en la caja
  const ref = tubo(0.36, 0.26, 'y', 0, ys + 0.26, zb + 0.05, m.llanta, 'refaccion', 12);
  g.add(ref, tubo(0.2, 0.28, 'y', 0, ys + 0.26, zb + 0.05, m.rin, 'refaccion_rin', 6));
  // Roll bar con barra de luces
  g.add(tubo(0.045, 0.75, 'y', -0.78, ys + 0.95, 0.85, m.negro), tubo(0.045, 0.75, 'y', 0.78, ys + 0.95, 0.85, m.negro));
  g.add(tubo(0.045, 1.6, 'x', 0, ys + 1.32, 0.85, m.negro, 'roll_bar'));
  g.add(caja(1.2, 0.1, 0.1, 0, ys + 1.38, -0.62, m.negro, 'barra_luces'));
  for (const x of [-0.45, -0.15, 0.15, 0.45]) g.add(caja(0.2, 0.06, 0.02, x, ys + 1.38, -0.68, m.faro, 'luz_techo'));
  // Defensa tubular frontal
  g.add(tubo(0.05, 1.7, 'x', 0, ys + 0.12, -2.36, m.metal, 'defensa_tubo'), tubo(0.05, 1.3, 'x', 0, ys + 0.5, -2.34, m.metal, 'defensa_tubo'));
  g.add(tubo(0.05, 0.42, 'y', -0.5, ys + 0.31, -2.36, m.metal), tubo(0.05, 0.42, 'y', 0.5, ys + 0.31, -2.36, m.metal));
  g.add(caja(0.4, 0.2, 0.06, 0, ys + 0.3, -2.3, m.negro, 'malacate'));
  // Faros, parrilla, calaveras, salpicaderas
  g.add(caja(1.2, 0.26, 0.04, 0, ys + 0.36, -2.27, m.negro, 'parrilla'));
  g.add(caja(0.22, 0.2, 0.05, -0.74, ys + 0.38, -2.28, m.faro, 'faro'), caja(0.22, 0.2, 0.05, 0.74, ys + 0.38, -2.28, m.faro, 'faro'));
  g.add(caja(0.1, 0.25, 0.04, -0.86, ys + 0.48, 2.26, m.calavera, 'calavera'), caja(0.1, 0.25, 0.04, 0.86, ys + 0.48, 2.26, m.calavera, 'calavera'));
  g.add(caja(1.86, 0.14, 0.14, 0, ys + 0.02, 2.3, m.negro, 'defensa_tras'));
  for (const [x, z] of [[-0.98, -1.45], [0.98, -1.45], [-0.98, 1.4], [0.98, 1.4]]) {
    g.add(caja(0.2, 0.08, 1.05, x, ys + 0.42, z, m.negro, 'salpicadera'));
  }
  g.add(caja(0.08, 0.14, 0.2, -0.98, ys + 0.85, -0.6, m.negro, 'espejo'), caja(0.08, 0.14, 0.2, 0.98, ys + 0.85, -0.6, m.negro, 'espejo'));
  g.add(caja(0.1, 0.08, 1.7, -0.98, ys - 0.05, -0.05, m.negro, 'estribo'), caja(0.1, 0.08, 1.7, 0.98, ys - 0.05, -0.05, m.negro, 'estribo'));
  ruedas(g, 0.44, 0.36, 0.92, 1.45, 1.4, m, mat('rin', 0x8a9099, { roughness: 0.45, metalness: 0.6 }));
  g.userData = { nombre: 'Pickup 4x4', largo: 4.6 };
  void zc;
  return g;
}

// ---------- 3. Deportivo de carreras ----------
export function crearDeportivo() {
  const m = paleta(0x1d6fe0, 0xf04e23);
  const g = new THREE.Group();
  g.name = 'carro_deportivo';
  g.add(perfil([[-2.15, 0.2], [2.1, 0.2], [2.22, 0.34], [2.12, 0.52], [0.7, 0.72], [-1.55, 0.86], [-2.18, 0.84], [-2.22, 0.4]], 1.94, m.pintura, 'carroceria'));
  g.add(perfil([[0.72, 0.7], [-1.45, 0.84], [-0.95, 1.12], [0.0, 1.14]], 1.5, m.vidrio, 'cabina'));
  g.add(perfil([[0.02, 1.1], [-0.92, 1.09], [-0.9, 1.15], [0.0, 1.16]], 1.46, m.pintura, 'techo'));
  // Franjas de carreras
  g.add(caja(0.18, 0.02, 1.5, -0.16, 0.7, -1.35, m.acento, 'franja'), caja(0.18, 0.02, 1.5, 0.16, 0.7, -1.35, m.acento, 'franja'));
  g.add(caja(1.96, 0.08, 2.6, 0, 0.36, -0.1, m.negro, 'faldon'));
  // Splitter, difusor
  g.add(caja(2.0, 0.04, 0.3, 0, 0.18, -2.15, m.negro, 'splitter'));
  g.add(caja(1.7, 0.16, 0.2, 0, 0.27, 2.16, m.negro, 'difusor'));
  // Alerón trasero grande
  g.add(caja(1.9, 0.05, 0.42, 0, 1.18, 1.95, m.negro, 'aleron'));
  g.add(caja(0.04, 0.16, 0.42, -0.95, 1.18, 1.95, m.acento, 'aleron_placa'), caja(0.04, 0.16, 0.42, 0.95, 1.18, 1.95, m.acento, 'aleron_placa'));
  g.add(caja(0.06, 0.34, 0.12, -0.55, 0.99, 1.95, m.negro), caja(0.06, 0.34, 0.12, 0.55, 0.99, 1.95, m.negro));
  // Faros afilados y calavera en barra
  g.add(caja(0.42, 0.06, 0.08, -0.65, 0.48, -2.1, m.faro, 'faro'), caja(0.42, 0.06, 0.08, 0.65, 0.48, -2.1, m.faro, 'faro'));
  g.add(caja(1.7, 0.06, 0.04, 0, 0.72, 2.2, m.calavera, 'calavera'));
  g.add(caja(0.9, 0.12, 0.04, 0, 0.34, -2.21, m.negro, 'toma_aire'));
  g.add(tubo(0.06, 0.2, 'z', -0.3, 0.3, 2.22, m.metal, 'escape'), tubo(0.06, 0.2, 'z', 0.3, 0.3, 2.22, m.metal, 'escape'));
  g.add(caja(0.08, 0.06, 0.18, -0.85, 0.82, -0.6, m.pintura, 'espejo'), caja(0.08, 0.06, 0.18, 0.85, 0.82, -0.6, m.pintura, 'espejo'));
  // Tomas laterales
  g.add(caja(0.02, 0.16, 0.5, -0.98, 0.55, 0.8, m.negro, 'toma_lateral'), caja(0.02, 0.16, 0.5, 0.98, 0.55, 0.8, m.negro, 'toma_lateral'));
  ruedas(g, 0.34, 0.32, 0.88, 1.38, 1.32, m, mat('rin', 0xb8bec6, { roughness: 0.3, metalness: 0.7 }));
  g.userData = { nombre: 'Deportivo', largo: 4.44 };
  return g;
}

export const CARROS = [
  { id: 'rally', nombre: 'Rally', crear: crearRally },
  { id: 'pickup', nombre: 'Pickup 4x4', crear: crearPickup },
  { id: 'deportivo', nombre: 'Deportivo', crear: crearDeportivo },
];
