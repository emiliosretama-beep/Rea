// GLB (dentro de un .zip: claude.ai no permite descargar .glb suelto) y STL.
import * as THREE from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import { paraExportar } from "./motor.js";

export const nombreArchivo = (n) =>
  n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "modelo";

export async function hazGlb(raiz) {
  const buf = await new GLTFExporter().parseAsync(paraExportar(raiz), { binary: true });
  return new Uint8Array(buf);
}

export function hazStl(raiz, altoMm) {
  const g = new THREE.Group();
  const copia = raiz.clone(true);
  const c = new THREE.Box3().setFromObject(copia);
  const s = altoMm / Math.max(1e-6, c.max.y - c.min.y);
  copia.position.set(-(c.min.x + c.max.x) / 2, -c.min.y, -(c.min.z + c.max.z) / 2);
  g.add(copia);
  g.scale.setScalar(s);
  g.rotation.x = Math.PI / 2; // en impresión la altura es Z
  g.updateMatrixWorld(true);
  const v = new STLExporter().parse(g, { binary: true });
  return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
}

const TABLA = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
function crc(b) {
  let c = -1;
  for (let i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
/** ZIP sin compresión. archivos = [[nombre, Uint8Array]] */
export function hazZip(archivos) {
  const partes = [], central = [];
  let pos = 0;
  const enc = new TextEncoder();
  const f = new Date();
  const hora = (f.getHours() << 11) | (f.getMinutes() << 5) | (f.getSeconds() >> 1);
  const dia = ((f.getFullYear() - 1980) << 9) | ((f.getMonth() + 1) << 5) | f.getDate();
  for (const [nombre, datos] of archivos) {
    const n = enc.encode(nombre), c = crc(datos);
    const comun = (v, o) => {
      v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 4, 0, true);
      v.setUint16(o + 6, hora, true); v.setUint16(o + 8, dia, true); v.setUint32(o + 10, c, true);
      v.setUint32(o + 14, datos.length, true); v.setUint32(o + 18, datos.length, true); v.setUint16(o + 22, n.length, true);
    };
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); comun(h, 4);
    const d = new DataView(new ArrayBuffer(46));
    d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); comun(d, 6); d.setUint32(42, pos, true);
    partes.push(h.buffer, n, datos);
    central.push(d.buffer, n);
    pos += 30 + n.length + datos.length;
  }
  const tam = central.reduce((s, x) => s + x.byteLength, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, archivos.length, true); e.setUint16(10, archivos.length, true);
  e.setUint32(12, tam, true); e.setUint32(16, pos, true);
  return new Blob([...partes, ...central, e.buffer], { type: "application/zip" });
}

/** Guarda un archivo con el permiso de claude.ai o, fuera de ahí, con un enlace normal. */
export async function guardaArchivo(downloads, filename, data) {
  if (downloads) {
    try {
      await downloads.save({ filename, data });
      return "Listo, revisa tus descargas.";
    } catch (e) {
      if (e?.code === "declined") return "Cancelaste la descarga.";
      if (e?.code === "rate_limited") return "Ya hay una descarga abierta. Espera un momento y vuelve a tocar.";
      return "Esta vista no deja guardar archivos. Abre ERA 3D en Safari desde claude.ai.";
    }
  }
  if (window.claude) return "Esta vista no deja guardar archivos. Abre ERA 3D en Safari desde claude.ai.";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data]));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return "Listo.";
}
