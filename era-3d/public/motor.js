// Motor de ERA 3D: convierte una lista de piezas (datos) en geometría three.js.
// No ejecuta código que venga de la IA: solo lee números y nombres.
// Ejes: Y arriba, el frente mira hacia -Z, la derecha del modelo es +X. Metros.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
  toCreasedNormals,
} from "three/addons/utils/BufferGeometryUtils.js";

export const CALIDADES = ["ligero", "medio", "alto"];
const Q = {
  ligero: { radial: 12, curva: 6, rejilla: 30 },
  medio: { radial: 24, curva: 12, rejilla: 52 },
  alto: { radial: 40, curva: 20, rejilla: 84 },
};
const rad = Math.PI / 180;
const num = (v, d) => (Number.isFinite(+v) && v !== null && v !== "" ? +v : d);
const vec = (v, d = [0, 0, 0]) =>
  Array.isArray(v) ? d.map((x, i) => num(v[i], x)) : d.slice();
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const euler = (r) => new THREE.Euler(r[0] * rad, r[1] * rad, r[2] * rad, "XYZ");

// ---------- Lista de operaciones -> modelo ----------
export const modeloVacio = () => ({
  nombre: "Modelo sin nombre",
  materiales: {},
  grupos: {},
  piezas: [],
});

/** Aplica una operación y devuelve un modelo nuevo (no modifica el anterior). */
export function aplicar(m, op) {
  const n = {
    nombre: m.nombre,
    materiales: { ...m.materiales },
    grupos: { ...m.grupos },
    piezas: m.piezas.slice(),
  };
  const { op: tipo, ...datos } = op;
  if (tipo === "modelo") n.nombre = String(datos.nombre || n.nombre).slice(0, 60);
  else if (tipo === "material" && datos.id)
    n.materiales[datos.id] = { ...n.materiales[datos.id], ...datos };
  else if (tipo === "grupo" && datos.nombre) n.grupos[datos.nombre] = datos;
  else if (tipo === "pieza" && datos.forma) {
    datos.nombre = String(datos.nombre || `pieza_${n.piezas.length + 1}`);
    const i = n.piezas.findIndex((p) => p.nombre === datos.nombre);
    if (i >= 0) n.piezas[i] = datos;
    else n.piezas.push(datos);
  } else if (tipo === "quita" && datos.nombre)
    n.piezas = n.piezas.filter(
      (p) => p.nombre !== datos.nombre && p.grupo !== datos.nombre,
    );
  else return m;
  return n;
}

/** Lee JSON por líneas mientras llega. Tolera cercas de código y líneas rotas. */
export function lectorDeLineas(alLeer) {
  let hecho = 0;
  const lee = (linea) => {
    const t = linea.trim().replace(/,$/, "");
    if (!t.startsWith("{")) return;
    try {
      alLeer(JSON.parse(t));
    } catch {
      lee.rotas++;
    }
  };
  lee.rotas = 0;
  return {
    texto(todo) {
      let fin;
      while ((fin = todo.indexOf("\n", hecho)) >= 0) {
        lee(todo.slice(hecho, fin));
        hecho = fin + 1;
      }
    },
    fin(todo) {
      this.texto(todo);
      lee(todo.slice(hecho));
      hecho = todo.length;
      return lee.rotas;
    },
  };
}

// ---------- Formas básicas ----------
const v2 = (p) => new THREE.Vector2(num(p?.[0], 0), num(p?.[1], 0));

function contorno(puntos, suave, curva, cerrado) {
  const p = (Array.isArray(puntos) ? puntos : []).map(v2);
  if (p.length < 2) throw new Error("faltan puntos");
  if (!suave) return p;
  const c = new THREE.CatmullRomCurve3(
    p.map((q) => new THREE.Vector3(q.x, q.y, 0)),
    cerrado,
    "centripetal",
  );
  return c
    .getPoints(p.length * Math.max(3, curva >> 1))
    .slice(0, cerrado ? -1 : undefined)
    .map((q) => new THREE.Vector2(q.x, q.y));
}

function tubo(p, q) {
  const pts = (p.puntos || []).map((a) => new THREE.Vector3(...vec(a)));
  if (pts.length < 2) throw new Error("un tubo necesita 2 puntos o más");
  const curva =
    pts.length === 2
      ? new THREE.LineCurve3(pts[0], pts[1])
      : new THREE.CatmullRomCurve3(pts, !!p.cerrado, "centripetal");
  const n = pts.length === 2 ? 1 : (pts.length - 1) * Math.max(3, q.curva >> 1);
  const lados = Math.round(lim(num(p.lados, Math.max(6, q.radial * 0.6)), 3, 48));
  const radios = (Array.isArray(p.radio) ? p.radio : [p.radio]).map((r) =>
    Math.max(0.0005, num(r, 0.05)),
  );
  const radioEn = (t) => {
    const x = t * (radios.length - 1);
    const i = Math.min(Math.floor(x), radios.length - 2);
    if (radios.length === 1) return radios[0];
    const s = x - i;
    return radios[i] + (radios[i + 1] - radios[i]) * s;
  };
  const marcos = curva.computeFrenetFrames(n, !!p.cerrado);
  const anillos = [];
  const anillo = (centro, i, r) => anillos.push({ centro, i, r });
  const tapa = p.cerrado || p.plano ? 0 : Math.max(2, q.curva >> 2);
  const r0 = radioEn(0);
  const r1 = radioEn(1);
  const a = curva.getPointAt(0);
  const b = curva.getPointAt(1);
  if (!p.cerrado) {
    anillo(a.clone().addScaledVector(marcos.tangents[0], -(tapa ? r0 : 0)), 0, 0);
    for (let k = 1; k < tapa; k++) {
      const g = (k / tapa) * (Math.PI / 2);
      anillo(a.clone().addScaledVector(marcos.tangents[0], -Math.cos(g) * r0), 0, Math.sin(g) * r0);
    }
  }
  for (let i = 0; i <= n; i++) anillo(curva.getPointAt(i / n), i, radioEn(i / n));
  if (!p.cerrado) {
    for (let k = tapa - 1; k > 0; k--) {
      const g = (k / tapa) * (Math.PI / 2);
      anillo(b.clone().addScaledVector(marcos.tangents[n], Math.cos(g) * r1), n, Math.sin(g) * r1);
    }
    anillo(b.clone().addScaledVector(marcos.tangents[n], tapa ? r1 : 0), n, 0);
  }
  const pos = [];
  const idx = [];
  anillos.forEach(({ centro, i, r }, j) => {
    for (let k = 0; k < lados; k++) {
      const t = (k / lados) * Math.PI * 2;
      const d = new THREE.Vector3()
        .addScaledVector(marcos.normals[i], Math.cos(t))
        .addScaledVector(marcos.binormals[i], Math.sin(t));
      pos.push(centro.x + d.x * r, centro.y + d.y * r, centro.z + d.z * r);
      if (j) {
        const c = (j - 1) * lados;
        const s = (k + 1) % lados;
        idx.push(c + k, c + s, c + lados + k, c + s, c + lados + s, c + lados + k);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return toCreasedNormals(sinCeros(g), p.plano || lados < 6 ? 0.6 : 1.1);
}

// Quita triángulos sin área y arregla la orientación si quedó al revés.
function sinCeros(g) {
  const s = g.index ? g.toNonIndexed() : g;
  const p = s.attributes.position.array;
  const out = [];
  let vol = 0;
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2];
    const bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    if (cx * cx + cy * cy + cz * cz < 1e-18) continue;
    vol += p[i] * cx + p[i + 1] * cy + p[i + 2] * cz;
    for (let k = 0; k < 9; k++) out.push(p[i + k]);
  }
  if (vol < 0)
    for (let i = 0; i < out.length; i += 9)
      for (let k = 0; k < 3; k++) {
        const t = out[i + 3 + k];
        out[i + 3 + k] = out[i + 6 + k];
        out[i + 6 + k] = t;
      }
  const r = new THREE.BufferGeometry();
  r.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
  return r;
}

const FORMAS = {
  caja(p, q) {
    const t = vec(p.tam, [1, 1, 1]).map((x) => Math.max(0.001, Math.abs(x)));
    const b = lim(num(p.bisel, 0), 0, Math.min(...t) * 0.499);
    if (b < 0.0005) return new THREE.BoxGeometry(...t);
    const redondo = b > Math.min(...t) * 0.18;
    return new RoundedBoxGeometry(...t, redondo ? Math.max(2, q.curva >> 2) : 1, b);
  },
  cilindro(p, q) {
    const r = Math.max(0.0005, num(p.radio, 0.5));
    const r2 = Math.max(0, num(p.radio2, r));
    const h = Math.max(0.0005, num(p.alto, 1));
    const lados = Math.round(lim(num(p.lados, q.radial), 3, 64));
    const b = lim(num(p.bisel, 0), 0, Math.min(h * 0.49, Math.max(r, r2) * 0.9));
    if (b < 0.0005) {
      const g = new THREE.CylinderGeometry(r2, r, h, lados, 1);
      return lados <= 8 && p.lados ? toCreasedNormals(sinCeros(g), 0.5) : g;
    }
    const perfil = [[0, -h / 2]];
    const k = Math.max(1, q.curva >> 3);
    for (let i = 0; i <= k; i++) {
      const a = (i / k) * (Math.PI / 2);
      perfil.push([Math.max(0, r - b + Math.sin(a) * b), -h / 2 + b - Math.cos(a) * b]);
    }
    for (let i = 0; i <= k; i++) {
      const a = (i / k) * (Math.PI / 2);
      perfil.push([Math.max(0, r2 - b + Math.cos(a) * b), h / 2 - b + Math.sin(a) * b]);
    }
    perfil.push([0, h / 2]);
    return FORMAS.torno({ perfil, lados }, q);
  },
  cono(p, q) {
    return FORMAS.cilindro({ ...p, radio2: num(p.radio2, 0) }, q);
  },
  esfera(p, q) {
    const g = new THREE.SphereGeometry(1, q.radial, Math.max(6, Math.round(q.radial * 0.6)));
    const r = Array.isArray(p.radio) ? vec(p.radio, [0.5, 0.5, 0.5]) : Array(3).fill(num(p.radio, 0.5));
    g.scale(...r.map((x) => Math.max(0.0005, Math.abs(x))));
    return g;
  },
  capsula(p, q) {
    const r = Math.max(0.0005, num(p.radio, 0.25));
    return new THREE.CapsuleGeometry(r, Math.max(0.0005, num(p.alto, 1) - 2 * r), Math.max(3, q.curva >> 1), q.radial);
  },
  toro(p, q) {
    const g = new THREE.TorusGeometry(
      Math.max(0.001, num(p.radio, 0.5)),
      Math.max(0.0005, num(p.grosor, 0.1)),
      Math.max(6, q.radial >> 1),
      Math.round(q.radial * 1.4),
      lim(num(p.arco, 360), 5, 360) * rad,
    );
    return g.rotateX(Math.PI / 2); // acostado: su eje es Y
  },
  torno(p, q) {
    const pts = contorno(p.perfil, p.suave, q.curva, false).map(
      (a) => new THREE.Vector2(Math.max(0, a.x), a.y),
    );
    const lados = Math.round(lim(num(p.lados, q.radial), 3, 64));
    return toCreasedNormals(
      sinCeros(new THREE.LatheGeometry(pts, lados)),
      p.lados && lados <= 8 ? 0.5 : 0.75,
    );
  },
  extruir(p, q) {
    const s = new THREE.Shape(contorno(p.contorno, p.suave, q.curva, true));
    for (const h of p.huecos || [])
      s.holes.push(new THREE.Path(contorno(h, p.suave, q.curva, true)));
    const d = Math.max(0.001, num(p.grosor, 0.1));
    const b = lim(num(p.bisel, 0), 0, d * 0.49);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: d - 2 * b,
      bevelEnabled: b > 0,
      bevelThickness: b,
      bevelSize: b,
      bevelOffset: -b,
      bevelSegments: Math.max(1, q.curva >> 3),
      curveSegments: q.curva,
    });
    g.translate(0, 0, -(d - 2 * b) / 2);
    return toCreasedNormals(sinCeros(g), 0.6);
  },
  tubo,
  fundir,
};

// ---------- Formas fundidas (campo de distancias + Surface Nets) ----------
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

function compilaParte(e) {
  const p = vec(e.pos);
  const inv = new THREE.Matrix4()
    .compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(euler(vec(e.rot))), new THREE.Vector3(1, 1, 1))
    .invert().elements;
  const local = (x, y, z) => [
    inv[0] * x + inv[4] * y + inv[8] * z + inv[12],
    inv[1] * x + inv[5] * y + inv[9] * z + inv[13],
    inv[2] * x + inv[6] * y + inv[10] * z + inv[14],
  ];
  const t = e.tipo || "esfera";
  if (t === "capsula") {
    const a = vec(e.a), b = vec(e.b, [0, 1, 0]);
    const r1 = num(e.radio, 0.1), r2 = num(e.radio2, r1);
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9;
    return {
      f(x, y, z) {
        const h = lim(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L, 0, 1);
        return Math.hypot(x - a[0] - d[0] * h, y - a[1] - d[1] * h, z - a[2] - d[2] * h) - (r1 + (r2 - r1) * h);
      },
      min: a.map((v, i) => Math.min(v - r1, b[i] - r2)),
      max: a.map((v, i) => Math.max(v + r1, b[i] + r2)),
    };
  }
  let f, R;
  if (t === "caja") {
    const m = vec(e.tam, [0.2, 0.2, 0.2]).map((v) => Math.abs(v) / 2);
    const b = lim(num(e.bisel, Math.min(...m) * 0.3), 0, Math.min(...m));
    R = Math.hypot(...m);
    f = (x, y, z) => {
      const l = local(x, y, z);
      const qx = Math.abs(l[0]) - m[0] + b, qy = Math.abs(l[1]) - m[1] + b, qz = Math.abs(l[2]) - m[2] + b;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - b;
    };
  } else if (t === "toro") {
    const r = num(e.radio, 0.2), g = num(e.grosor, 0.05);
    R = r + g;
    f = (x, y, z) => {
      const l = local(x, y, z);
      return Math.hypot(Math.hypot(l[0], l[2]) - r, l[1]) - g;
    };
  } else {
    const r = Array.isArray(e.radio) ? vec(e.radio, [0.2, 0.2, 0.2]).map((v) => Math.max(0.002, Math.abs(v))) : null;
    if (!r) {
      const s = Math.max(0.002, num(e.radio, 0.2));
      R = s;
      f = (x, y, z) => Math.hypot(x - p[0], y - p[1], z - p[2]) - s;
    } else {
      R = Math.max(...r);
      f = (x, y, z) => {
        const l = local(x, y, z);
        const k0 = Math.hypot(l[0] / r[0], l[1] / r[1], l[2] / r[2]);
        const k1 = Math.hypot(l[0] / r[0] ** 2, l[1] / r[1] ** 2, l[2] / r[2] ** 2);
        return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
      };
    }
  }
  return { f, min: p.map((v) => v - R), max: p.map((v) => v + R) };
}

function fundir(p, q, ctx) {
  const lista = [];
  for (const e of p.partes || []) {
    lista.push(e);
    if (e.espejo) {
      const m = (v) => (Array.isArray(v) ? [-v[0], v[1], v[2]] : v);
      const r = vec(e.rot);
      lista.push({ ...e, pos: m(vec(e.pos)), a: m(e.a), b: m(e.b), rot: [r[0], -r[1], -r[2]] });
    }
  }
  if (!lista.some((e) => !e.resta)) throw new Error("fundir necesita al menos una parte");
  if (lista.length > 90) lista.length = 90;
  const partes = lista.map((e) => ({ ...compilaParte(e), resta: !!e.resta, k: e.k, mat: e.mat }));
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  for (const e of partes)
    if (!e.resta) for (let i = 0; i < 3; i++) (min[i] = Math.min(min[i], e.min[i])), (max[i] = Math.max(max[i], e.max[i]));
  const lado = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  const k0 = Math.max(num(p.fusion, lado * 0.04), 1e-4);
  const h = (lado + k0) / (q.rejilla * lim(num(p.detalle, 1), 0.5, 1.8));
  const o = min.map((v) => v - 2 * h - k0 * 0.3);
  const N = max.map((v, i) => Math.ceil((v + 2 * h + k0 * 0.3 - o[i]) / h) + 1);
  const campo = (x, y, z) => {
    let d = 1e9;
    for (const e of partes) {
      const k = Math.max(num(e.k, k0), 1e-5);
      d = e.resta ? -smin(-d, e.f(x, y, z), k) : d > 1e8 ? e.f(x, y, z) : smin(d, e.f(x, y, z), k);
    }
    return d;
  };
  const [nx, ny, nz] = N;
  const F = new Float32Array(nx * ny * nz);
  const at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) F[at(i, j, k)] = campo(o[0] + i * h, o[1] + j * h, o[2] + k * h);
  // Surface Nets: un vértice por celda que cruza la superficie
  const V = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let s = 0;
        for (let b = 0; b < 8; b++) {
          c[b] = F[at(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))];
          if (c[b] < 0) s |= 1 << b;
        }
        if (s === 0 || s === 255) continue;
        let x = 0, y = 0, z = 0, n = 0;
        for (const [a, b] of E) {
          if (c[a] < 0 === c[b] < 0) continue;
          const t = c[a] / (c[a] - c[b]);
          x += (a & 1) + t * ((b & 1) - (a & 1));
          y += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1));
          z += (a >> 2) + t * ((b >> 2) - (a >> 2));
          n++;
        }
        V[at(i, j, k)] = pos.length / 3;
        pos.push(o[0] + (i + x / n) * h, o[1] + (j + y / n) * h, o[2] + (k + z / n) * h);
      }
  if (!pos.length) throw new Error("la forma fundida quedó vacía");
  const idx = [];
  const cara = (a, b, d, e, inv) => {
    if (a < 0 || b < 0 || d < 0 || e < 0) return;
    if (inv) idx.push(a, d, b, a, e, d);
    else idx.push(a, b, d, a, d, e);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const d = F[at(i, j, k)] < 0;
        if (d !== F[at(i + 1, j, k)] < 0) cara(V[at(i, j - 1, k - 1)], V[at(i, j, k - 1)], V[at(i, j, k)], V[at(i, j - 1, k)], !d);
        if (d !== F[at(i, j + 1, k)] < 0) cara(V[at(i - 1, j, k - 1)], V[at(i - 1, j, k)], V[at(i, j, k)], V[at(i, j, k - 1)], !d);
        if (d !== F[at(i, j, k + 1)] < 0) cara(V[at(i - 1, j - 1, k)], V[at(i, j - 1, k)], V[at(i, j, k)], V[at(i - 1, j, k)], !d);
      }
  const nor = [];
  const col = [];
  const e = h * 0.5;
  const base = ctx.color(p.mat);
  const cols = partes.map((x) => (x.mat ? ctx.color(x.mat) : base));
  const varios = partes.some((x) => x.mat && x.mat !== p.mat && !x.resta);
  const w = Math.max(k0 * 0.35, h * 0.6);
  for (let i = 0; i < pos.length; i += 3) {
    let gx, gy, gz;
    for (let paso = 0; paso < 2; paso++) {
      const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
      gx = campo(x + e, y, z) - campo(x - e, y, z);
      gy = campo(x, y + e, z) - campo(x, y - e, z);
      gz = campo(x, y, z + e) - campo(x, y, z - e);
      const L = Math.hypot(gx, gy, gz) || 1;
      gx /= L; gy /= L; gz /= L;
      if (paso === 0) {
        const d = lim(campo(x, y, z), -h * 0.5, h * 0.5);
        pos[i] -= gx * d; pos[i + 1] -= gy * d; pos[i + 2] -= gz * d;
      }
    }
    nor.push(gx, gy, gz);
    if (varios) {
      let r = 0, g = 0, b = 0, t = 0;
      const ds = partes.map((x) => (x.resta ? 1e9 : x.f(pos[i], pos[i + 1], pos[i + 2])));
      const dm = Math.min(...ds);
      ds.forEach((d, j) => {
        const m = Math.exp(-(d - dm) / w);
        if (m < 0.01) return;
        r += cols[j].r * m; g += cols[j].g * m; b += cols[j].b * m; t += m;
      });
      col.push(r / t, g / t, b / t);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  if (varios) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

// ---------- Modificadores ----------
function ruido3(x, y, z) {
  const f = (a) => a - Math.floor(a);
  const r = (i, j, k) => f(Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453);
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const s = (t) => t * t * (3 - 2 * t);
  const [u, v, w] = [s(x - i), s(y - j), s(z - k)];
  const m = (a, b, t) => a + (b - a) * t;
  return (
    m(
      m(m(r(i, j, k), r(i + 1, j, k), u), m(r(i, j + 1, k), r(i + 1, j + 1, k), u), v),
      m(m(r(i, j, k + 1), r(i + 1, j, k + 1), u), m(r(i, j + 1, k + 1), r(i + 1, j + 1, k + 1), u), v),
      w,
    ) * 2 - 1
  );
}

function modificar(g, p) {
  const a = g.attributes.position;
  if (Array.isArray(p.afilar) || Number.isFinite(p.afilar)) {
    const [sx, sz] = Array.isArray(p.afilar) ? [num(p.afilar[0], 1), num(p.afilar[1], 1)] : [p.afilar, p.afilar];
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    for (let i = 0; i < a.count; i++) {
      const t = (a.getY(i) - min.y) / (max.y - min.y || 1);
      a.setX(i, a.getX(i) * (1 + (sx - 1) * t));
      a.setZ(i, a.getZ(i) * (1 + (sz - 1) * t));
    }
    g = toCreasedNormals(sinCeros(g), 0.7);
  }
  if (p.ruido) {
    const amp = num(p.ruido.fuerza, 0.03);
    const esc = 1 / Math.max(0.001, num(p.ruido.tam, 0.3));
    g.deleteAttribute("uv");
    g = g.index ? g : mergeVertices(soloPos(g), 1e-4);
    const c = g.attributes.color;
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.normal, b = g.attributes.position;
    for (let i = 0; i < b.count; i++) {
      const [x, y, z] = [b.getX(i), b.getY(i), b.getZ(i)];
      const d = amp * (ruido3(x * esc + 7, y * esc, z * esc) + 0.5 * ruido3(x * esc * 2.1, y * esc * 2.1 + 3, z * esc * 2.1));
      b.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
    }
    g.computeVertexNormals();
    if (c) g.setAttribute("color", c);
    if (p.facetas) g = toCreasedNormals(g, 0.01);
  } else if (p.facetas) g = toCreasedNormals(g, 0.01);
  return g;
}
const soloPos = (g) => {
  const r = new THREE.BufferGeometry();
  r.setAttribute("position", g.attributes.position.clone());
  return r;
};

// UV por caja en metros: la veta sigue el lado más largo de la pieza
function uvCaja(g, escala) {
  g = g.index ? g.toNonIndexed() : g;
  g.computeBoundingBox();
  const t = g.boundingBox.getSize(new THREE.Vector3()).toArray();
  const largo = t.indexOf(Math.max(...t));
  const p = g.attributes.position.array, n = g.attributes.normal.array;
  const uv = new Float32Array((p.length / 3) * 2);
  for (let f = 0; f < p.length / 9; f++) {
    const m = [0, 1, 2].map((k) => Math.abs(n[f * 9 + k] + n[f * 9 + 3 + k] + n[f * 9 + 6 + k]));
    const eje = m.indexOf(Math.max(...m));
    let [u, v] = [0, 1, 2].filter((k) => k !== eje);
    if (v === largo) [u, v] = [v, u];
    for (let c = 0; c < 3; c++) {
      const i = f * 3 + c;
      uv[i * 2] = p[i * 3 + u] / escala;
      uv[i * 2 + 1] = p[i * 3 + v] / escala;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

// ---------- Texturas dibujadas por el motor ----------
const TX = 256;
const PATRONES = {
  // cada una: (x, y en 0..1) -> [altura 0..1, brillo 0.6..1.05]
  madera(x, y) {
    const v = Math.sin((y * 9 + 0.6 * per(x * 2, y * 5, 2, 5) + 0.15 * Math.sin(x * 6.283)) * 6.283);
    const f = per(x * 6, y * 64, 6, 64);
    return [0.5 + v * 0.18 + f * 0.2, 0.86 + v * 0.07 + f * 0.09];
  },
  tablones(x, y) {
    const n = 4, t = y * n, i = Math.floor(t), s = t - i;
    const borde = Math.min(s, 1 - s) < 0.035;
    const m = PATRONES.madera(x + i * 0.37, (y + i * 0.21) % 1);
    return borde ? [0, 0.42] : [m[0] * 0.4 + 0.6, m[1] * (0.9 + 0.12 * ((i * 7) % 3) * 0.5)];
  },
  ladrillo(x, y) {
    const t = y * 8, i = Math.floor(t), u = x * 4 + (i % 2) * 0.5, j = Math.floor(u);
    const a = Math.min(t - i, 1 - t + i) < 0.09 || Math.min(u - j, 1 - u + j) < 0.05;
    const r = per(x * 32, y * 32, 32, 32);
    return a ? [0.1, 1.05] : [0.75 + r * 0.15, 0.78 + 0.12 * Math.abs(Math.sin((j % 4) * 12.9 + i * 78.2)) + r * 0.06];
  },
  piedra(x, y) {
    let a = 9, b = 9;
    const n = 5, i = Math.floor(x * n), j = Math.floor(y * n);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        const ci = (i + dx + n) % n, cj = (j + dy + n) % n;
        const px = i + dx + 0.5 + 0.36 * Math.sin(ci * 41.3 + cj * 17.7), py = j + dy + 0.5 + 0.36 * Math.cos(ci * 23.1 + cj * 51.9);
        const d = Math.hypot(x * n - px, y * n - py);
        if (d < a) (b = a), (a = d);
        else if (d < b) b = d;
      }
    const e = b - a, r = per(x * 24, y * 24, 24, 24);
    return e < 0.09 ? [0.05, 0.62] : [0.6 + Math.min(e, 0.5) * 0.4 + r * 0.12, 0.88 + r * 0.1];
  },
  metal(x, y) {
    const r = per(x * 3, y * 120, 3, 120);
    return [0.5 + r * 0.1, 0.93 + r * 0.06];
  },
  tela(x, y) {
    const a = Math.sin(x * 6.283 * 32), b = Math.sin(y * 6.283 * 32);
    const h = (Math.floor(x * 32) + Math.floor(y * 32)) % 2 ? Math.abs(a) : Math.abs(b);
    return [h, 0.84 + h * 0.14];
  },
  escamas(x, y) {
    let h = 0;
    const n = 8;
    for (let f = 0; f < 2; f++) {
      const t = y * n + f * 0.5, i = Math.floor(t), u = x * n + f * 0.5, j = Math.floor(u);
      const d = Math.hypot((u - j - 0.5) * 1.6, t - i - 0.9);
      if (d < 0.86) h = Math.max(h, 1 - d);
    }
    return [h, 0.72 + h * 0.36];
  },
  pasto(x, y) {
    const a = per(x * 40, y * 40, 40, 40), b = per(x * 8, y * 8, 8, 8);
    return [0.5 + a * 0.4, 0.84 + a * 0.12 + b * 0.09];
  },
  tierra(x, y) {
    const a = per(x * 10, y * 10, 10, 10), b = per(x * 40, y * 40, 40, 40);
    return [0.5 + a * 0.3 + b * 0.2, 0.86 + a * 0.08 + b * 0.07];
  },
};
export const NOMBRES_PATRON = Object.keys(PATRONES);
function per(x, y, px, py) {
  // ruido suave que se repite sin costura
  const f = (a) => a - Math.floor(a), m = (a, n) => ((a % n) + n) % n;
  const r = (i, j) => f(Math.sin(m(i, px) * 127.1 + m(j, py) * 311.7) * 43758.5453) * 2 - 1;
  const i = Math.floor(x), j = Math.floor(y), s = (t) => t * t * (3 - 2 * t);
  const u = s(x - i), v = s(y - j);
  return (r(i, j) * (1 - u) + r(i + 1, j) * u) * (1 - v) + (r(i, j + 1) * (1 - u) + r(i + 1, j + 1) * u) * v;
}
const cacheTx = {};
function texturas(nombre) {
  if (cacheTx[nombre]) return cacheTx[nombre];
  const f = PATRONES[nombre];
  const H = new Float32Array(TX * TX);
  const lienzo = () => Object.assign(document.createElement("canvas"), { width: TX, height: TX });
  const ca = lienzo(), cn = lienzo();
  const xa = ca.getContext("2d"), xn = cn.getContext("2d");
  const A = xa.createImageData(TX, TX), N = xn.createImageData(TX, TX);
  for (let y = 0; y < TX; y++)
    for (let x = 0; x < TX; x++) {
      const i = y * TX + x, [h, b] = f(x / TX, y / TX);
      H[i] = h;
      const c = lim(b * 245, 0, 255);
      A.data.set([c, c, c, 255], i * 4);
    }
  for (let y = 0; y < TX; y++)
    for (let x = 0; x < TX; x++) {
      const g = (a, b) => H[((b + TX) % TX) * TX + ((a + TX) % TX)];
      const dx = (g(x - 1, y) - g(x + 1, y)) * 2.2, dy = (g(x, y - 1) - g(x, y + 1)) * 2.2;
      const L = Math.hypot(dx, dy, 1);
      N.data.set([(dx / L * 0.5 + 0.5) * 255, (-dy / L * 0.5 + 0.5) * 255, (1 / L * 0.5 + 0.5) * 255, 255], (y * TX + x) * 4);
    }
  xa.putImageData(A, 0, 0);
  xn.putImageData(N, 0, 0);
  const t = (c, srgb) => {
    const r = new THREE.CanvasTexture(c);
    r.wrapS = r.wrapT = THREE.RepeatWrapping;
    r.anisotropy = 4;
    if (srgb) r.colorSpace = THREE.SRGBColorSpace;
    return r;
  };
  return (cacheTx[nombre] = { map: t(ca, true), normalMap: t(cn, false) });
}

// ---------- Construcción ----------
const GRIS = { color: "#b9bcc4", rugosidad: 0.7 };
function material(d = GRIS, conColor = false) {
  const m = new THREE.MeshPhysicalMaterial({
    color: conColor ? "#ffffff" : colorSeguro(d.color),
    roughness: lim(num(d.rugosidad, 0.7), 0.03, 1),
    metalness: lim(num(d.metal, 0), 0, 1),
    vertexColors: conColor,
  });
  if (num(d.brilla, 0) > 0) {
    m.emissive = colorSeguro(d.color);
    m.emissiveIntensity = lim(d.brilla, 0, 4);
  }
  const op = num(d.opacidad, 1);
  if (op < 1) {
    m.transparent = true;
    m.opacity = lim(op, 0.05, 1);
    m.depthWrite = op > 0.6;
  }
  if (num(d.laca, 0) > 0) {
    m.clearcoat = lim(d.laca, 0, 1);
    m.clearcoatRoughness = 0.12;
  }
  if (PATRONES[d.patron]) {
    Object.assign(m, texturas(d.patron));
    m.normalScale.setScalar(lim(num(d.relieve, 0.7), 0, 2));
  }
  m.name = d.id || "material";
  return m;
}
function colorSeguro(c) {
  const ok = typeof c === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c.trim());
  return new THREE.Color(ok ? c.trim() : GRIS.color);
}

const cacheGeo = new Map();
function geometria(p, calidad, mats) {
  const d = mats[p.mat];
  const usados = p.forma === "fundir" ? (p.partes || []).map((e) => mats[e.mat]?.color) : 0;
  const { pos, rot, esc, espejo, repetir, grupo, nombre, ...forma } = p;
  const clave = JSON.stringify([forma, calidad, d?.patron, d?.escala, usados && d?.color, usados]);
  if (cacheGeo.has(clave)) return cacheGeo.get(clave);
  const f = Object.hasOwn(FORMAS, p.forma) && FORMAS[p.forma];
  if (!f) throw new Error(`no existe la forma "${p.forma}"`);
  let g = f(p, Q[calidad], { color: (id) => colorSeguro(mats[id]?.color) });
  g = modificar(g, p);
  if (PATRONES[d?.patron]) g = uvCaja(g, Math.max(0.01, num(d.escala, 0.5)));
  else g.deleteAttribute("uv");
  g.computeBoundingBox();
  const b = g.boundingBox;
  if (![...b.min.toArray(), ...b.max.toArray()].every(Number.isFinite)) throw new Error("medidas inválidas");
  if (cacheGeo.size > 600) cacheGeo.clear();
  cacheGeo.set(clave, g);
  return g;
}

function copias(p) {
  const base = new THREE.Matrix4().compose(
    new THREE.Vector3(...vec(p.pos)),
    new THREE.Quaternion().setFromEuler(euler(vec(p.rot))),
    new THREE.Vector3(...(Array.isArray(p.esc) ? vec(p.esc, [1, 1, 1]) : Array(3).fill(num(p.esc, 1)))),
  );
  let L = [base];
  const r = p.repetir;
  if (r) {
    const n = Math.round(lim(num(r.n, 1), 1, 200));
    L = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Matrix4();
      if (r.eje) {
        const c = new THREE.Vector3(...vec(r.centro));
        const arco = num(r.arco, 360);
        const a = (arco >= 360 ? (i / n) * 360 : n > 1 ? (i / (n - 1)) * arco : 0) * rad;
        const eje = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[r.eje] || [0, 1, 0];
        m.makeTranslation(c.x, c.y, c.z)
          .multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...eje), a))
          .multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
      } else m.makeTranslation(...vec(r.paso).map((v) => v * i));
      L.push(m.multiply(base));
    }
  }
  if (p.espejo) {
    const e = new THREE.Matrix4().makeScale(-1, 1, 1);
    L = L.concat(L.map((m) => e.clone().multiply(m)));
  }
  return L;
}

function voltea(g) {
  g = g.index ? g.toNonIndexed() : g;
  for (const a of Object.values(g.attributes)) {
    const s = a.itemSize, v = a.array;
    for (let i = 0; i < a.count; i += 3)
      for (let k = 0; k < s; k++) {
        const t = v[(i + 1) * s + k];
        v[(i + 1) * s + k] = v[(i + 2) * s + k];
        v[(i + 2) * s + k] = t;
      }
  }
  return g;
}

/** Arma el modelo. Cada pieza es una malla con su nombre; los grupos giran sobre su pivote. */
export function construir(modelo, { calidad = "medio" } = {}) {
  const raiz = new THREE.Group();
  raiz.name = modelo.nombre;
  const errores = [];
  const nodos = {};
  for (const [n, d] of Object.entries(modelo.grupos)) {
    const g = (nodos[n] = new THREE.Group());
    g.name = n;
    g.position.set(...vec(d.pivote));
    g.userData.pivote = vec(d.pivote);
    if (d.giro) g.userData.giro = { eje: ["x", "y", "z"].includes(d.giro.eje) ? d.giro.eje : "y", vel: num(d.giro.vel, 2), amplitud: num(d.giro.amplitud, 0) };
  }
  for (const [n, d] of Object.entries(modelo.grupos)) {
    const padre = d.padre !== n && nodos[d.padre];
    if (padre && !esAncestro(nodos[n], padre)) {
      padre.add(nodos[n]);
      nodos[n].position.sub(new THREE.Vector3(...padre.userData.pivote));
    } else raiz.add(nodos[n]);
  }
  const mats = {};
  for (const p of modelo.piezas) {
    try {
      const g = geometria(p, calidad, modelo.materiales);
      const conColor = !!g.attributes.color;
      const id = (p.mat || "gris") + (conColor ? "*" : "");
      mats[id] ??= material(modelo.materiales[p.mat], conColor);
      const partes = copias(p).map((m) => {
        const c = g.clone().applyMatrix4(m);
        return m.determinant() < 0 ? voltea(c) : c;
      });
      let u = partes[0];
      if (partes.length > 1) {
        const mezcla = partes.some((x) => !x.index) ? partes.map((x) => (x.index ? x.toNonIndexed() : x)) : partes;
        u = mergeGeometries(mezcla, false);
      }
      const nodo = nodos[p.grupo] || raiz;
      if (nodo !== raiz) u.translate(...nodo.userData.pivote.map((v) => -v));
      const malla = new THREE.Mesh(u, mats[id]);
      malla.name = p.nombre;
      malla.userData.pieza = p.nombre;
      malla.castShadow = malla.receiveShadow = true;
      nodo.add(malla);
    } catch (e) {
      errores.push(`${p.nombre}: ${e.message}`);
    }
  }
  raiz.updateMatrixWorld(true);
  return { raiz, errores };
}
const esAncestro = (a, b) => {
  for (let n = b; n; n = n.parent) if (n === a) return true;
  return false;
};

/** Medidas y problemas objetivos: tamaño, triángulos, piezas sueltas, altura del suelo. */
export function diagnostico(raiz) {
  const caja = new THREE.Box3().setFromObject(raiz);
  if (caja.isEmpty()) return { vacio: true, triangulos: 0, tam: [0, 0, 0], suelo: 0, sueltas: [], piezas: 0 };
  const t = caja.getSize(new THREE.Vector3());
  const holgura = Math.max(t.x, t.y, t.z) * 0.006;
  let tri = 0;
  const cajas = [];
  raiz.traverse((o) => {
    if (!o.isMesh) return;
    tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    cajas.push([o.name, new THREE.Box3().setFromObject(o).expandByScalar(holgura)]);
  });
  // piezas que no se tocan con el resto: se recorre por contacto desde lo que toca el suelo
  const vistas = new Set();
  const cola = cajas.filter((c) => c[1].min.y <= caja.min.y + holgura);
  while (cola.length) {
    const c = cola.pop();
    if (vistas.has(c)) continue;
    vistas.add(c);
    for (const o of cajas) if (!vistas.has(o) && o[1].intersectsBox(c[1])) cola.push(o);
  }
  return {
    triangulos: Math.round(tri),
    tam: t.toArray().map((v) => +v.toFixed(3)),
    suelo: +caja.min.y.toFixed(3),
    sueltas: cajas.filter((c) => !vistas.has(c)).map((c) => c[0]),
    piezas: cajas.length,
  };
}

/** Une las mallas por material dentro de cada grupo: menos llamadas de dibujo en el juego. */
export function paraExportar(raiz) {
  const copia = new THREE.Group();
  copia.name = raiz.name;
  const pasa = (de, a) => {
    const porMat = new Map();
    for (const o of de.children) {
      if (o.isMesh) {
        if (!porMat.has(o.material)) porMat.set(o.material, []);
        porMat.get(o.material).push(o.geometry);
      } else {
        const g = new THREE.Group();
        g.name = o.name;
        g.position.copy(o.position);
        a.add(g);
        pasa(o, g);
      }
    }
    for (const [mat, L] of porMat) {
      const igual = L.map((g) => (g.index ? g.toNonIndexed() : g));
      const nombres = Object.keys(igual[0].attributes);
      const u = mergeVertices(mergeGeometries(igual.map((g) => soloAtributos(g, nombres)), false), 1e-5);
      const m = new THREE.Mesh(u, mat);
      m.name = `${a.name}_${mat.name}`;
      a.add(m);
    }
  };
  pasa(raiz, copia);
  return copia;
}
function soloAtributos(g, nombres) {
  const r = new THREE.BufferGeometry();
  for (const n of nombres) r.setAttribute(n, g.attributes[n]);
  return r;
}
