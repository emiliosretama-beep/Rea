// Ciudad viva: fachadas con ventanas y tiendas, banquetas, cruces, postes con cables,
// autos estacionados, puestos, tinacos y luz de faroles de noche.
// Todo se agrupa en "bloques" de CHUNK metros para dibujar solo lo cercano (rendimiento en iPhone).
import * as THREE from 'three';
import * as V from './visual.js';

const CHUNK = 160;
const VIS_EDIF = 300;   // distancia a la que se dibujan los edificios
const VIS_PROPS = 120;  // objetos chicos de calle
const ALTO_CABLE = 8.25; // punto de amarre de cables en el poste (V.POSTE_CABLE_Y)
const PISO = 3.2;

// ---------- azar determinista ----------
function semilla(n) {
  let s = n | 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- texturas compartidas entre zonas ----------
let _tex = null, _aniso = 4;
export function configurarCiudad({ anisotropia = 4 } = {}) { _aniso = anisotropia; }

function texCanvas(canvas, srgb, repetir = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = _aniso;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

function texturas() {
  if (_tex) return _tex;
  const A = V.crearAtlasFachadas();
  const S = V.crearTexturasSuelo();
  _tex = {
    fach: texCanvas(A.color, true, false), vent: texCanvas(A.ventanas, false, false),
    asfalto: texCanvas(S.asfalto, true), banqueta: texCanvas(S.banqueta, true), cebra: texCanvas(S.cebra, true),
    charco: texCanvas(V.crearTexturaCharco(), true, false),
    props: V.crearProps(),
  };
  return _tex;
}

// ---------- materiales ----------
const uNoche = { value: 0 };
let _mats = null;
function materiales() {
  if (_mats) return _mats;
  const T = texturas();
  const fachada = new THREE.MeshLambertMaterial({ color: 0xffffff });
  fachada.onBeforeCompile = (sh) => {
    sh.uniforms.uFach = { value: T.fach }; sh.uniforms.uVent = { value: T.vent }; sh.uniforms.uNoche = uNoche;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aEstilo;
attribute float aSemilla;
varying vec2 vFach;
varying float vTecho;
flat varying float vEstilo, vSemilla, vAlto;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  bool frente = abs(normal.z) > 0.5;
  float W = frente ? sc.x : sc.z;
  float ul = (frente ? position.x * sign(normal.z) : -position.z * sign(normal.x)) * W + W * 0.5;
  float nb = max(1.0, floor(W / 3.0 + 0.5));
  vFach = vec2(ul * nb / W, position.y * sc.y);
  vTecho = normal.y; vEstilo = aEstilo; vSemilla = aSemilla; vAlto = sc.y;
}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uFach;
uniform sampler2D uVent;
uniform float uNoche;
varying vec2 vFach;
varying float vTecho;
flat varying float vEstilo, vSemilla, vAlto;
float hs(vec2 p) { p = mod(p, 97.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`)
      .replace('#include <map_fragment>', `float luzVentana = 0.0;
// derivadas fuera de cualquier if (en flujo no uniforme no están definidas)
vec2 cont = vec2(vFach.x / 8.0, vFach.y / (${PISO.toFixed(1)} * 4.0));
vec2 gx = dFdx(cont) * vec2(2048.0, 1024.0), gy = dFdy(cont) * vec2(2048.0, 1024.0);
float lod = clamp(0.5 * log2(max(max(dot(gx, gx), dot(gy, gy)), 1.0)) - 0.25, 0.0, 5.0);
if (vTecho > 0.5) {
  float r = hs(vec2(vSemilla, 3.7));
  diffuseColor.rgb *= r < 0.5 ? vec3(0.66, 0.32, 0.22) : (r < 0.85 ? vec3(0.7, 0.69, 0.66) : vec3(0.5, 0.52, 0.56));
} else if (vTecho > -0.5) {
  float piso = floor(vFach.y / ${PISO.toFixed(1)});
  float bahia = floor(vFach.x);
  float pret = step(vAlto - 0.6, vFach.y);
  float fila = piso < 0.5 ? (hs(vec2(vSemilla * 7.0, bahia)) < 0.55 ? 2.0 : 3.0)
                          : (hs(vec2(vSemilla + piso * 3.1, bahia * 1.7)) < 0.5 ? 0.0 : 1.0);
  vec2 f = vec2(fract(vFach.x), fract(vFach.y / ${PISO.toFixed(1)}));
  f = mix(f, vec2(0.012, 0.5), pret);
  vec2 uvA = vec2((vEstilo + f.x) / 8.0, 1.0 - (fila + 1.0 - f.y) / 4.0);
  vec4 tx = textureLod(uFach, uvA, lod);
  float variacion = 0.88 + 0.2 * hs(vec2(vSemilla, 1.3));
  float contacto = 0.7 + 0.3 * smoothstep(0.0, 1.8, vFach.y);
  diffuseColor.rgb *= tx.rgb * variacion * contacto;
  float vent = textureLod(uVent, uvA, lod).r * (1.0 - pret);
  float encendida = piso < 0.5 ? 1.0 : step(0.58, hs(vec2(vSemilla * 3.3 + piso, bahia + 5.0)));
  luzVentana = vent * encendida;
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(1.0, 0.7, 0.38) * luzVentana * uNoche * 0.9;`);
  };
  fachada.customProgramCacheKey = () => 'fachada-cs-1';

  const asfalto = new THREE.MeshLambertMaterial({ map: T.asfalto });
  const asfaltoVia = new THREE.MeshLambertMaterial({ map: T.asfalto, color: 0xb8bcc4 });
  const banqueta = new THREE.MeshLambertMaterial({ map: T.banqueta });
  const marcas = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const cebra = new THREE.MeshLambertMaterial({ map: T.cebra, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const props = new THREE.MeshLambertMaterial({ vertexColors: true });
  const charco = new THREE.MeshBasicMaterial({ map: T.charco, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffc070, opacity: 0, fog: true, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  const cable = new THREE.LineBasicMaterial({ color: 0x1c1c22 });
  _mats = { fachada, asfalto, asfaltoVia, banqueta, marcas, cebra, props, charco, cable };
  return _mats;
}

// ---------- utilidades de malla ----------
class Malla {
  constructor() { this.pos = []; this.col = []; this.uv = []; this.idx = []; }
  quad(a, b, c, d, color, uvs) { // a,b,c,d en sentido antihorario visto desde arriba
    const v = this.pos.length / 3;
    for (const p of [a, b, c, d]) { this.pos.push(p[0], p[1], p[2]); if (color) this.col.push(color.r, color.g, color.b); }
    if (uvs) for (const u of uvs) this.uv.push(u[0], u[1]);
    this.idx.push(v, v + 2, v + 1, v, v + 3, v + 2);
  }
  geometria() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    if (this.col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    const n = new Float32Array(this.pos.length); for (let i = 1; i < n.length; i += 3) n[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    g.computeBoundingSphere();
    return g;
  }
}

// recorre una polilínea a intervalos; cb(x, z, dx, dz, d) con (dx,dz) unitario
function recorrer(P, desde, hasta, paso, cb) {
  let acum = 0, d = desde;
  for (let i = 0; i < P.length - 1; i++) {
    const ax = P[i][0], az = P[i][1], L = Math.hypot(P[i + 1][0] - ax, P[i + 1][1] - az);
    if (L < 1e-3) continue;
    const dx = (P[i + 1][0] - ax) / L, dz = (P[i + 1][1] - az) / L;
    while (d <= acum + L && d <= hasta) { const u = d - acum; cb(ax + dx * u, az + dz * u, dx, dz, d); d += typeof paso === 'function' ? paso() : paso; }
    acum += L;
  }
}
const largo = (P) => { let L = 0; for (let i = 0; i < P.length - 1; i++) L += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); return L; };

// ---------- construcción ----------
export function construirCiudad(escena, mapa, { col, radioNodo, puntosTramo, propias }) {
  const M = materiales(), T = texturas(), PR = T.props;
  const [x0, x1, z0, z1] = mapa.limites;
  const bloques = new Map();
  const bloque = (x, z) => {
    const cx = Math.floor(x / CHUNK), cz = Math.floor(z / CHUNK), k = cx * 10000 + cz;
    let b = bloques.get(k);
    if (!b) {
      b = { x: (cx + 0.5) * CHUNK, z: (cz + 0.5) * CHUNK, edif: new THREE.Group(), props: new THREE.Group(), listas: {} };
      escena.add(b.edif, b.props); bloques.set(k, b);
    }
    return b;
  };
  const agregar = (tipo, x, z, dato) => { const b = bloque(x, z); (b.listas[tipo] || (b.listas[tipo] = [])).push(dato); };
  const cerca = (x, z, r) => Object.values(mapa.puntos).some((p) => Math.hypot(p.x - x, p.z - z) < r);
  const color = new THREE.Color();

  // ---- edificios ----
  const E = mapa.edificios, nE = E.length / 7;
  for (let i = 0; i < nE; i++) {
    const [x, z, sx, sz, h, a, c] = E.slice(i * 7, i * 7 + 7);
    agregar('edif', x, z, i);
    col.rect(x, z, sx + 0.6, sz + 0.6, a);
    // azotea: tinacos y antenas
    const r = semilla(i * 7919 + 13);
    const ca = Math.cos(a), sa = Math.sin(a);
    const enTecho = (u, v) => [x + u * ca + v * sa, z - u * sa + v * ca];
    if (sx > 3 && sz > 3) {
      const nt = r() < 0.55 ? (r() < 0.15 ? 2 : 1) : 0;
      for (let k = 0; k < nt; k++) {
        const [tx, tz] = enTecho((r() - 0.5) * (sx - 2.2), (r() - 0.5) * (sz - 2.2));
        agregar('tinaco', tx, tz, { x: tx, y: h, z: tz, ry: r() * 6.28, s: 0.9 + r() * 0.25 });
      }
      if (r() < 0.14) {
        const [tx, tz] = enTecho((r() - 0.5) * (sx - 1.5), (r() - 0.5) * (sz - 1.5));
        agregar('antena', tx, tz, { x: tx, y: h, z: tz, ry: r() * 6.28, s: 1 });
      }
    }
  }

  // ---- suelo: banquetas, guarniciones, pasos de cebra, rayas de carril ----
  const marcas = new Malla(), cebras = new Malla();
  const cGuarn = new THREE.Color(0xd9d5cb), cAmarilla = new THREE.Color(0xe6c43a), cBlanca = new THREE.Color(0xf2f0ea);
  const grado = new Uint8Array(mapa.nodos.length / 2);
  for (const t of mapa.tramos) { grado[t[0]]++; grado[t[1]]++; }

  const lineaDesplazada = (P, off) => P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return [p[0] - (dz / L) * off, p[1] + (dx / L) * off];
  });
  // tira plana de ancho w a lo largo de la polilínea, recortada [d0, d1]
  const tira = (malla, P, w, y, d0, d1, colr) => {
    let acum = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const ax = P[i][0], az = P[i][1], L = Math.hypot(P[i + 1][0] - ax, P[i + 1][1] - az);
      const s0 = Math.max(d0, acum), s1 = Math.min(d1, acum + L);
      if (L > 1e-3 && s1 > s0) {
        const dx = (P[i + 1][0] - ax) / L, dz = (P[i + 1][1] - az) / L, nx = -dz * w / 2, nz = dx * w / 2;
        const p0 = [ax + dx * (s0 - acum), az + dz * (s0 - acum)], p1 = [ax + dx * (s1 - acum), az + dz * (s1 - acum)];
        malla.quad([p0[0] - nx, y, p0[1] - nz], [p1[0] - nx, y, p1[1] - nz], [p1[0] + nx, y, p1[1] + nz], [p0[0] + nx, y, p0[1] + nz], colr);
      }
      acum += L;
    }
  };

  mapa.tramos.forEach((t, ti) => {
    const [a, b, tipo, w] = t;
    const P = puntosTramo(mapa, t), L = largo(P), hw = w / 2;
    const r = semilla(ti * 104729 + 7);
    const ra = radioNodo[a] + 0.6, rb = radioNodo[b] + 0.6;
    if (L - ra - rb < 2) return;
    // guarniciones (algunas pintadas de amarillo: prohibido estacionarse)
    if (tipo !== 7) {
      const amarilla = r() < 0.18;
      for (const s of [1, -1]) tira(marcas, lineaDesplazada(P, s * (hw + 0.17)), 0.34, 0.075, ra, L - rb, amarilla ? cAmarilla : cGuarn);
    }
    // rayas de carril discontinuas en avenidas
    if (tipo <= 4 && w >= 9) {
      for (const s of [1, -1]) {
        const Q = lineaDesplazada(P, s * hw * 0.5);
        recorrer(Q, ra + 2, L - rb - 2, 9, (x, z, dx, dz) => {
          const nx = -dz * 0.07, nz = dx * 0.07, ex = dx * 1.5, ez = dz * 1.5;
          marcas.quad([x - ex - nx, 0.07, z - ez - nz], [x + ex - nx, 0.07, z + ez - nz], [x + ex + nx, 0.07, z + ez + nz], [x - ex + nx, 0.07, z - ez + nz], cBlanca);
        });
      }
    }
    // pasos de cebra en cruces de 3 o más calles
    if (tipo >= 2 && tipo !== 5 && tipo !== 7) {
      for (const [nodo, Pd, rn] of [[a, P, radioNodo[a]], [b, P.slice().reverse(), radioNodo[b]]]) {
        if (grado[nodo] < 3 || largo(Pd) < rn + 6) continue;
        const dx0 = Pd[1][0] - Pd[0][0], dz0 = Pd[1][1] - Pd[0][1], l = Math.hypot(dx0, dz0) || 1, dx = dx0 / l, dz = dz0 / l;
        const c0 = rn + 0.8, c1 = c0 + 3;
        const nx = -dz * hw, nz = dx * hw, px = Pd[0][0], pz = Pd[0][1];
        const A0 = [px + dx * c0, pz + dz * c0], A1 = [px + dx * c1, pz + dz * c1], ru = w / 4;
        cebras.quad([A0[0] - nx, 0.08, A0[1] - nz], [A1[0] - nx, 0.08, A1[1] - nz], [A1[0] + nx, 0.08, A1[1] + nz], [A0[0] + nx, 0.08, A0[1] + nz], null,
          [[0, 0], [0, 1], [ru, 1], [ru, 0]]);
      }
    }

    // ---- objetos de calle ----
    if (tipo === 5 || tipo === 7) return;
    const avenida = tipo <= 4 && w >= 9;
    // postes con cables (un lado de la calle)
    if (tipo >= 2) {
      const lado = r() < 0.5 ? 1 : -1, off = hw + 0.45, postes = [];
      recorrer(P, ra + 4, L - rb - 4, () => 22 + r() * 8, (x, z, dx, dz) => {
        const px = x - dz * off * lado, pz = z + dx * off * lado;
        if (col.bloqueado(px, pz) || cerca(px, pz, 5)) { postes.push(null); return; }
        // hacia la calle: (dz, -dx)·lado. El farol mira a +Z; el poste tiene el brazo hacia +X.
        const ry = avenida ? Math.atan2(dz * lado, -dx * lado) : Math.atan2(dx * lado, dz * lado);
        agregar(avenida ? 'farol' : 'poste', px, pz, { x: px, y: 0, z: pz, ry, s: 1 });
        agregar('charco', px, pz, { x: px + dz * lado * 2.2, y: 0.09, z: pz - dx * lado * 2.2, ry: 0, s: avenida ? 13 : 10 });
        col.rect(px, pz, 1, 1, 0, 2);
        postes.push([px, pz]);
        if (!avenida && r() < 0.35) agregar('cable', px, pz, [[px, ALTO_CABLE - 0.6, pz], [x + dz * (hw + 2.6) * lado, 5.6, z - dx * (hw + 2.6) * lado]]);
      });
      if (!avenida) for (let i = 0; i < postes.length - 1; i++) {
        const p = postes[i], q = postes[i + 1];
        if (p && q) agregar('cable', p[0], p[1], [[p[0], ALTO_CABLE, p[1]], [q[0], ALTO_CABLE, q[1]]]);
      }
    }
    // autos estacionados: en la orilla de avenidas anchas; en calles angostas, medio subidos a la banqueta
    const offAuto = w >= 12 ? hw - 1.15 : hw + 0.2;
    if (tipo >= 2 && (w >= 12 || w <= 7)) {
      for (const s of [1, -1]) {
        if (r() < 0.35) continue;
        recorrer(P, ra + 5, L - rb - 5, 5.6, (x, z, dx, dz) => {
          if (r() > 0.4) return;
          const px = x - dz * offAuto * s, pz = z + dx * offAuto * s;
          if (col.bloqueado(px, pz) || cerca(px, pz, 12)) return;
          const ry = Math.atan2(dx, dz) + (r() < 0.5 ? 0 : Math.PI);
          agregar('auto', px, pz, { x: px, y: 0, z: pz, ry, s: 1, c: COLORES_AUTO[Math.floor(r() * COLORES_AUTO.length)] });
          col.rect(px, pz, 4.1, 1.9, Math.atan2(-dz, dx), 2);
        });
      }
    }
    // avenidas: puestos cerca de las esquinas, bancas y botes
    if (avenida) {
      const offP = hw + 2.3;
      for (const [nodo, Pd] of [[a, P], [b, P.slice().reverse()]]) {
        if (grado[nodo] < 3 || r() > 0.25) continue;
        const s = r() < 0.5 ? 1 : -1, n = 2 + Math.floor(r() * 3);
        recorrer(Pd, radioNodo[nodo] + 5, radioNodo[nodo] + 5 + n * 2.4, 2.4, (x, z, dx, dz) => {
          const px = x - dz * offP * s, pz = z + dx * offP * s;
          if (col.bloqueado(px, pz) || cerca(px, pz, 8)) return;
          agregar('puesto', px, pz, { x: px, y: 0, z: pz, ry: Math.atan2(dz * s, -dx * s), s: 1, c: LONAS[Math.floor(r() * LONAS.length)] });
          col.rect(px, pz, 2.2, 2.2, 0, 2);
        });
      }
      recorrer(P, ra + 10, L - rb - 10, () => 28 + r() * 20, (x, z, dx, dz) => {
        const s = r() < 0.5 ? 1 : -1, px = x - dz * (hw + 2.6) * s, pz = z + dx * (hw + 2.6) * s;
        if (col.bloqueado(px, pz) || cerca(px, pz, 6)) return;
        agregar(r() < 0.5 ? 'banca' : 'bote', px, pz, { x: px, y: 0, z: pz, ry: Math.atan2(dz * s, -dx * s), s: 1 });
        col.rect(px, pz, 1, 1, 0, 2);
      });
    } else if (tipo === 6) {
      recorrer(P, ra + 3, L - rb - 3, () => 9 + r() * 14, (x, z, dx, dz) => {
        if (r() > 0.35) return;
        const s = r() < 0.5 ? 1 : -1, px = x - dz * (hw + 0.55) * s, pz = z + dx * (hw + 0.55) * s;
        if (col.bloqueado(px, pz) || cerca(px, pz, 6)) return;
        agregar(r() < 0.75 ? 'arbusto' : 'bote', px, pz, { x: px, y: 0, z: pz, ry: r() * 6.28, s: 0.9 + r() * 0.3 });
        col.rect(px, pz, 1, 1, 0, 2);
      });
    }
  });

  const gMarcas = marcas.geometria(), gCebras = cebras.geometria();
  propias.push(gMarcas, gCebras);
  const mMarcas = new THREE.Mesh(gMarcas, M.marcas), mCebras = new THREE.Mesh(gCebras, M.cebra);
  mMarcas.receiveShadow = mCebras.receiveShadow = true;
  mCebras.renderOrder = 1;
  escena.add(mMarcas, mCebras);

  // ---- instancias por bloque ----
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eje = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const farol = V.crearFarol(); farol.updateMatrixWorld(true);
  const piezasFarol = []; farol.traverse((o) => { if (o.isMesh) piezasFarol.push(o); });
  const instanciar = (grupo, geo, mat, items, sombra = false, matrizPieza = null) => {
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach((it, i) => {
      q.setFromAxisAngle(eje, it.ry || 0);
      m4.compose(v3.set(it.x, it.y || 0, it.z), q, s3.setScalar(it.s || 1));
      if (matrizPieza) m4.multiply(matrizPieza);
      im.setMatrixAt(i, m4);
      if (it.c !== undefined) im.setColorAt(i, color.setHex(it.c));
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = sombra; im.receiveShadow = true;
    im.computeBoundingSphere();
    grupo.add(im);
    return im;
  };

  const caja = new THREE.BoxGeometry(1, 1, 1); caja.translate(0, 0.5, 0);
  propias.push(caja);
  for (const b of bloques.values()) {
    const L = b.listas;
    if (L.edif) {
      const g = caja.clone(); propias.push(g);
      const est = new Float32Array(L.edif.length), sem = new Float32Array(L.edif.length);
      const im = new THREE.InstancedMesh(g, M.fachada, L.edif.length);
      L.edif.forEach((i, k) => {
        const [x, z, sx, sz, h, a, c] = E.slice(i * 7, i * 7 + 7);
        q.setFromAxisAngle(eje, a);
        m4.compose(v3.set(x, 0, z), q, s3.set(sx, h, sz));
        im.setMatrixAt(k, m4);
        est[k] = c % 8; sem[k] = ((i * 0.6180339) % 1) * 100;
      });
      g.setAttribute('aEstilo', new THREE.InstancedBufferAttribute(est, 1));
      g.setAttribute('aSemilla', new THREE.InstancedBufferAttribute(sem, 1));
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = im.receiveShadow = true;
      im.computeBoundingSphere();
      b.edif.add(im);
    }
    if (L.tinaco) instanciar(b.props, PR.tinaco, M.props, L.tinaco);
    if (L.antena) instanciar(b.props, PR.antena, M.props, L.antena);
    if (L.auto) instanciar(b.props, PR.auto, M.props, L.auto, true);
    if (L.poste) instanciar(b.props, PR.poste, M.props, L.poste, true);
    if (L.puesto) instanciar(b.props, PR.puesto, M.props, L.puesto, true);
    if (L.banca) instanciar(b.props, PR.banca, M.props, L.banca);
    if (L.bote) instanciar(b.props, PR.bote, M.props, L.bote);
    if (L.arbusto) instanciar(b.props, PR.arbusto, M.props, L.arbusto);
    if (L.farol) for (const pz of piezasFarol) instanciar(b.props, pz.geometry, pz.material, L.farol, false, pz.matrixWorld);
    if (L.charco) {
      const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); propias.push(g);
      const im = instanciar(b.props, g, M.charco, L.charco); im.renderOrder = 2; b.charcos = im;
    }
    if (L.cable) {
      const p = [];
      for (const [A, B] of L.cable) {
        const mx = (A[0] + B[0]) / 2, mz = (A[2] + B[2]) / 2, my = Math.min(A[1], B[1]) - 0.35 - Math.hypot(B[0] - A[0], B[2] - A[2]) * 0.02;
        p.push(...A, mx, my, mz, mx, my, mz, ...B);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); propias.push(g);
      b.props.add(new THREE.LineSegments(g, M.cable));
    }
    b.listas = null;
  }

  // ---- materiales de suelo (texturas en coordenadas de mundo) ----
  function actualizar(cx, cz, noche) {
    uNoche.value = noche;
    M.charco.opacity = noche * 0.55;
    for (const b of bloques.values()) {
      const d = Math.hypot(b.x - cx, b.z - cz);
      b.edif.visible = d < VIS_EDIF + CHUNK * 0.71;
      b.props.visible = d < VIS_PROPS + CHUNK * 0.71;
      if (b.charcos) b.charcos.visible = noche > 0.05;
    }
  }
  function destruir() { for (const b of bloques.values()) escena.remove(b.edif, b.props); }
  return { actualizar, destruir, materiales: M, bloques };
}

export function materialesSuelo() { const M = materiales(); return { asfalto: M.asfalto, asfaltoVia: M.asfaltoVia, banqueta: M.banqueta }; }

const COLORES_AUTO = [0xe8e8e8, 0xd8d8dc, 0x9aa0a8, 0x2a2c33, 0x8c2f2f, 0x2f4f7a, 0x5a6a4a, 0xc9a23f, 0x6d2f4f, 0xe8e8e8, 0xb9bcc2];
const LONAS = [0xe4157c, 0x1f6fd1, 0xf08a24, 0x2aa86a, 0xe8c12a, 0xe4157c, 0x1f6fd1];
