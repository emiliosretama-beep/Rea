// Luces compartidas y la lámina de cuatro vistas (lo que la IA ve para corregirse) y la miniatura.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export function preparaEscena(renderer) {
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.35;
  const escena = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.85;
  pm.dispose();
  const sol = new THREE.DirectionalLight(0xfff1de, 2.3);
  const relleno = new THREE.DirectionalLight(0xbfd2ff, 0.7);
  escena.add(sol, sol.target, relleno);
  const acomoda = (caja) => {
    const c = caja.getCenter(new THREE.Vector3());
    const r = Math.max(0.05, caja.getSize(new THREE.Vector3()).length() / 2);
    sol.position.set(c.x + r * 1.4, c.y + r * 2.4, c.z - r * 1.7);
    sol.target.position.copy(c);
    relleno.position.set(c.x - r * 2, c.y + r, c.z + r * 1.6);
    const s = sol.shadow.camera;
    s.left = s.bottom = -r * 1.5;
    s.right = s.top = r * 1.5;
    s.near = r * 0.2;
    s.far = r * 7;
    s.updateProjectionMatrix();
    sol.shadow.normalBias = r * 0.012;
    sol.shadow.bias = -0.0004;
  };
  return { escena, sol, acomoda };
}

const VISTAS = [
  ["3/4 de frente", [0.75, 0.5, -1]],
  ["Frente", [0, 0.12, -1]],
  ["Lado derecho", [1, 0.12, 0]],
  ["3/4 de atrás", [-0.8, 0.7, 1]],
];
let taller;
function abreTaller() {
  if (taller) return taller;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  const e = preparaEscena(renderer);
  e.escena.background = new THREE.Color("#c9cdd6");
  return (taller = { renderer, ...e, camara: new THREE.PerspectiveCamera(28, 1, 0.01, 1000) });
}

function encuadra(camara, caja, dir, aspecto, aire = 1.08) {
  const c = caja.getCenter(new THREE.Vector3());
  const d = new THREE.Vector3(...dir).normalize();
  camara.aspect = aspecto;
  camara.position.copy(c).add(d);
  camara.lookAt(c);
  camara.updateMatrixWorld();
  // distancia mínima para que las 8 esquinas quepan
  const inv = camara.matrixWorldInverse.copy(camara.matrixWorld).invert();
  const tv = Math.tan((camara.fov * Math.PI) / 360);
  let lejos = 0;
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Vector3(i & 1 ? caja.max.x : caja.min.x, i & 2 ? caja.max.y : caja.min.y, i & 4 ? caja.max.z : caja.min.z).applyMatrix4(inv);
    const z = p.z + 1;
    lejos = Math.max(lejos, Math.abs(p.y) / tv + z, Math.abs(p.x) / (tv * aspecto) + z);
  }
  camara.position.copy(c).addScaledVector(d, lejos * aire);
  camara.near = Math.max(lejos * 0.02, 0.001);
  camara.far = lejos * 6;
  camara.updateProjectionMatrix();
  camara.updateMatrixWorld();
}
export { encuadra };

function dibuja(raiz, ancho, alto, vistas, columnas) {
  const t = abreTaller();
  const padre = raiz.parent;
  t.escena.add(raiz);
  const caja = new THREE.Box3().setFromObject(raiz);
  t.acomoda(caja);
  t.renderer.setSize(ancho, alto, false);
  t.renderer.setScissorTest(true);
  const filas = Math.ceil(vistas.length / columnas);
  const w = ancho / columnas, h = alto / filas;
  vistas.forEach(([, dir], i) => {
    const x = (i % columnas) * w, y = alto - h - Math.floor(i / columnas) * h;
    t.renderer.setViewport(x, y, w, h);
    t.renderer.setScissor(x, y, w, h);
    encuadra(t.camara, caja, dir, w / h);
    t.renderer.render(t.escena, t.camara);
  });
  if (padre) padre.add(raiz);
  else t.escena.remove(raiz);
  return t.renderer.domElement;
}

const aBlob = (c, tipo, q) => new Promise((ok) => c.toBlob(ok, tipo, q));

/** Lámina con cuatro vistas rotuladas, en JPG. */
export async function lamina(raiz, lado = 1080) {
  const gl = dibuja(raiz, lado, lado, VISTAS, 2);
  const c = Object.assign(document.createElement("canvas"), { width: lado, height: lado });
  const x = c.getContext("2d");
  x.drawImage(gl, 0, 0);
  x.font = "600 20px sans-serif";
  x.fillStyle = "#101a33";
  VISTAS.forEach(([n], i) => x.fillText(n, (i % 2) * (lado / 2) + 14, Math.floor(i / 2) * (lado / 2) + 28));
  x.fillRect(lado / 2 - 1, 0, 2, lado);
  x.fillRect(0, lado / 2 - 1, lado, 2);
  return aBlob(c, "image/jpeg", 0.88);
}

/** Miniatura pequeña para la biblioteca, como data URI. */
export function miniatura(raiz, lado = 200) {
  const gl = dibuja(raiz, lado, lado, [VISTAS[0]], 1);
  const c = Object.assign(document.createElement("canvas"), { width: lado, height: lado });
  c.getContext("2d").drawImage(gl, 0, 0);
  return c.toDataURL("image/jpeg", 0.72);
}
