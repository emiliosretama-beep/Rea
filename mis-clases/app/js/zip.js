// ZIP sin compresión (el audio ya viene comprimido) y lector de ZIP por partes,
// sin cargar el archivo entero en memoria. Sin librerías.
// Formato: PKWARE APPNOTE (encabezado local, directorio central, fin de directorio).

const TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(data) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const dosTime = (d) => ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff;
const dosDate = (d) => (((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
const enc = new TextEncoder();
const MAX = 0xffffffff;

/** entries: [{ name, data: Uint8Array, date? }] → Blob application/zip */
export function makeZip(entries) {
  if (entries.length > 0xffff) throw new Error('Demasiados archivos para un respaldo. Haz uno por materia.');
  const parts = [];
  const central = [];
  let offset = 0;
  for (const e of entries) {
    const name = enc.encode(e.name);
    const data = e.data;
    const crc = crc32(data);
    const d = e.date || new Date();
    if (offset + 30 + name.length + data.length > MAX) throw new Error('El respaldo pasa de 4 GB. Haz uno por materia o sin audio.');
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true);
    lh.setUint16(4, 20, true);
    lh.setUint16(6, 0x0800, true); // nombres en UTF-8
    lh.setUint16(8, 0, true); // sin compresión
    lh.setUint16(10, dosTime(d), true);
    lh.setUint16(12, dosDate(d), true);
    lh.setUint32(14, crc, true);
    lh.setUint32(18, data.length, true);
    lh.setUint32(22, data.length, true);
    lh.setUint16(26, name.length, true);
    lh.setUint16(28, 0, true);
    parts.push(lh.buffer, name, data);

    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true);
    ch.setUint16(4, 20, true);
    ch.setUint16(6, 20, true);
    ch.setUint16(8, 0x0800, true);
    ch.setUint16(10, 0, true);
    ch.setUint16(12, dosTime(d), true);
    ch.setUint16(14, dosDate(d), true);
    ch.setUint32(16, crc, true);
    ch.setUint32(20, data.length, true);
    ch.setUint32(24, data.length, true);
    ch.setUint16(28, name.length, true);
    ch.setUint32(42, offset, true);
    central.push(ch.buffer, name);
    offset += 30 + name.length + data.length;
  }
  const cdSize = central.reduce((n, p) => n + p.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, cdSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
}

const bad = (msg = 'Este archivo no es un respaldo de Mis Clases (no es un .zip válido).') => Object.assign(new Error(msg), { kind: 'invalid' });

/** Lee el índice del ZIP (sin cargar los archivos). */
export async function readZip(blob) {
  if (blob.size < 22) throw bad();
  const tailLen = Math.min(blob.size, 22 + 0xffff);
  const tail = new DataView(await blob.slice(blob.size - tailLen).arrayBuffer());
  let eocd = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw bad();
  const count = tail.getUint16(eocd + 10, true);
  const cdSize = tail.getUint32(eocd + 12, true);
  const cdOff = tail.getUint32(eocd + 16, true);
  if (cdOff + cdSize > blob.size) throw bad();
  const cd = new DataView(await blob.slice(cdOff, cdOff + cdSize).arrayBuffer());
  const dec = new TextDecoder();
  const entries = [];
  let p = 0;
  for (let i = 0; i < count; i++) {
    if (p + 46 > cd.byteLength || cd.getUint32(p, true) !== 0x02014b50) throw bad('El respaldo está dañado (índice incompleto).');
    const nlen = cd.getUint16(p + 28, true);
    entries.push({
      name: dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nlen)),
      method: cd.getUint16(p + 10, true),
      crc: cd.getUint32(p + 16, true),
      csize: cd.getUint32(p + 20, true),
      size: cd.getUint32(p + 24, true),
      offset: cd.getUint32(p + 42, true),
    });
    p += 46 + nlen + cd.getUint16(p + 30, true) + cd.getUint16(p + 32, true);
  }
  return entries;
}

/** Lee un archivo del ZIP y comprueba su CRC. Acepta "deflate" si alguien lo volvió a comprimir. */
export async function readEntry(blob, e) {
  const lh = new DataView(await blob.slice(e.offset, e.offset + 30).arrayBuffer());
  if (lh.byteLength < 30 || lh.getUint32(0, true) !== 0x04034b50) throw bad('El respaldo está dañado.');
  const start = e.offset + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
  const raw = new Uint8Array(await blob.slice(start, start + e.csize).arrayBuffer());
  let data;
  if (e.method === 0) data = raw;
  else if (e.method === 8 && typeof DecompressionStream === 'function') {
    data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  } else throw bad(`No se puede leer "${e.name}" (compresión no compatible).`);
  if (data.length !== e.size || crc32(data) !== e.crc) throw bad(`"${e.name}" está dañado dentro del respaldo.`);
  return data;
}
