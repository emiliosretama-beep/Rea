// Lector y escritor mínimo de MP4/M4A (ISO BMFF) para cortar audios largos
// SIN recodificar: se copian los paquetes de audio tal cual y la descripción
// del códec (stsd) del archivo original. Funciona con AAC (Notas de Voz),
// ALAC y la pista de audio de videos .mp4/.mov.
//
// El archivo se lee por pedazos (File.slice): un audio de 90 min nunca se
// carga entero en memoria.

const MAC_EPOCH_S = 2082844800; // segundos entre 1904-01-01 y 1970-01-01

export async function readRange(file, start, end) {
  return new Uint8Array(await file.slice(start, end).arrayBuffer());
}

const type4 = (u8, off) => String.fromCharCode(u8[off], u8[off + 1], u8[off + 2], u8[off + 3]);
const isType = (t) => /^[\x20-\x7e]{4}$/.test(t);

/** Recorre las cajas de primer nivel leyendo solo sus cabeceras. null si no es ISO BMFF. */
export async function scanTopLevel(file) {
  const boxes = [];
  let off = 0;
  while (off + 8 <= file.size) {
    const hdr = await readRange(file, off, Math.min(off + 16, file.size));
    const dv = new DataView(hdr.buffer);
    let size = dv.getUint32(0);
    const type = type4(hdr, 4);
    let hs = 8;
    if (size === 1) {
      if (hdr.length < 16) return null;
      size = Number(dv.getBigUint64(8));
      hs = 16;
    } else if (size === 0) {
      size = file.size - off;
    }
    if (!isType(type) || size < hs) return null;
    boxes.push({ type, start: off, size, hs });
    off += size;
    if (boxes.length > 100000) return null;
  }
  return boxes.length ? boxes : null;
}

function children(u8, start, end) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const out = [];
  let off = start;
  while (off + 8 <= end) {
    let size = dv.getUint32(off);
    const type = type4(u8, off + 4);
    let hs = 8;
    if (size === 1) { size = Number(dv.getBigUint64(off + 8)); hs = 16; } else if (size === 0) size = end - off;
    if (size < hs || off + size > end || !isType(type)) break;
    out.push({ type, start: off, end: off + size, body: off + hs });
    off += size;
  }
  return out;
}
const child = (u8, box, type) => (box ? children(u8, box.body, box.end).find((b) => b.type === type) : undefined);

export class Mp4Error extends Error {}

/**
 * Lee la estructura del archivo. Devuelve:
 * { kind: 'not-iso' } | { kind: 'no-audio' } | { kind: 'fragmented', ... } |
 * { kind: 'ok', track: {...tablas de muestras}, creationMs, durationMs, codec }
 */
export async function parseIso(file) {
  const top = await scanTopLevel(file);
  if (!top || !top.some((b) => b.type === 'ftyp' || b.type === 'moov')) return { kind: 'not-iso' };
  const moovBox = top.find((b) => b.type === 'moov');
  if (!moovBox) return { kind: 'not-iso' };
  const fragmented = top.some((b) => b.type === 'moof');
  if (moovBox.size > 64 * 1024 * 1024) throw new Mp4Error('El índice del archivo es demasiado grande.');

  const u8 = await readRange(file, moovBox.start, moovBox.start + moovBox.size);
  const dv = new DataView(u8.buffer);
  const moov = { body: moovBox.hs, end: u8.length };

  let creationMs = null;
  const mvhd = child(u8, moov, 'mvhd');
  if (mvhd) {
    const t = u8[mvhd.body] === 1 ? Number(dv.getBigUint64(mvhd.body + 4)) : dv.getUint32(mvhd.body + 4);
    if (t > MAC_EPOCH_S) creationMs = (t - MAC_EPOCH_S) * 1000;
  }

  let mdia = null;
  for (const trak of children(u8, moov.body, moov.end).filter((b) => b.type === 'trak')) {
    const m = child(u8, trak, 'mdia');
    const hdlr = child(u8, m, 'hdlr');
    if (hdlr && type4(u8, hdlr.body + 8) === 'soun') { mdia = m; break; }
  }
  if (!mdia) return { kind: 'no-audio' };

  const mdhd = child(u8, mdia, 'mdhd');
  const v1 = u8[mdhd.body] === 1;
  const timescale = dv.getUint32(mdhd.body + (v1 ? 20 : 12));
  const stbl = child(u8, child(u8, mdia, 'minf'), 'stbl');
  const stsd = child(u8, stbl, 'stsd');
  if (!timescale || !stbl || !stsd) throw new Mp4Error('El archivo de audio está incompleto o dañado.');
  const entry = children(u8, stsd.body + 8, stsd.end)[0];
  if (!entry) throw new Mp4Error('No se encontró la descripción del audio.');
  const sampleEntry = u8.slice(entry.start, entry.end);
  const codec = entry.type;

  // --- Tamaños (stsz o stz2) ---
  let sizes;
  const stsz = child(u8, stbl, 'stsz');
  const stz2 = child(u8, stbl, 'stz2');
  if (stsz) {
    const constant = dv.getUint32(stsz.body + 4);
    const count = dv.getUint32(stsz.body + 8);
    sizes = new Uint32Array(count);
    for (let i = 0; i < count; i++) sizes[i] = constant || dv.getUint32(stsz.body + 12 + i * 4);
  } else if (stz2) {
    const field = u8[stz2.body + 7];
    const count = dv.getUint32(stz2.body + 8);
    sizes = new Uint32Array(count);
    const base = stz2.body + 12;
    for (let i = 0; i < count; i++) {
      if (field === 16) sizes[i] = dv.getUint16(base + i * 2);
      else if (field === 8) sizes[i] = u8[base + i];
      else sizes[i] = (u8[base + (i >> 1)] >> ((i & 1) ? 0 : 4)) & 0xf;
    }
  } else {
    sizes = new Uint32Array(0);
  }
  const n = sizes.length;
  if (n === 0) {
    return fragmented ? { kind: 'fragmented', creationMs } : { kind: 'no-audio' };
  }

  // --- Duraciones (stts) ---
  const stts = child(u8, stbl, 'stts');
  const durations = new Uint32Array(n);
  {
    const count = dv.getUint32(stts.body + 4);
    let s = 0;
    for (let e = 0; e < count && s < n; e++) {
      const c = dv.getUint32(stts.body + 8 + e * 8);
      const d = dv.getUint32(stts.body + 12 + e * 8);
      for (let k = 0; k < c && s < n; k++) durations[s++] = d;
    }
    if (s < n) throw new Mp4Error('Las tablas de tiempo del archivo no cuadran.');
  }

  // --- Posiciones (stsc + stco/co64) ---
  const stco = child(u8, stbl, 'stco');
  const co64 = child(u8, stbl, 'co64');
  const coBox = stco || co64;
  const chunkCount = dv.getUint32(coBox.body + 4);
  const chunkOffsets = new Float64Array(chunkCount);
  for (let c = 0; c < chunkCount; c++) {
    chunkOffsets[c] = stco ? dv.getUint32(stco.body + 8 + c * 4) : Number(dv.getBigUint64(co64.body + 8 + c * 8));
  }
  const stsc = child(u8, stbl, 'stsc');
  const stscCount = dv.getUint32(stsc.body + 4);
  const offsets = new Float64Array(n);
  {
    let s = 0;
    for (let e = 0; e < stscCount; e++) {
      const first = dv.getUint32(stsc.body + 8 + e * 12) - 1;
      const spc = dv.getUint32(stsc.body + 12 + e * 12);
      const next = e + 1 < stscCount ? dv.getUint32(stsc.body + 8 + (e + 1) * 12) - 1 : chunkCount;
      for (let c = first; c < next && s < n; c++) {
        let off = chunkOffsets[c];
        for (let k = 0; k < spc && s < n; k++) { offsets[s] = off; off += sizes[s]; s++; }
      }
    }
    if (s < n) throw new Mp4Error('Las posiciones del audio no cuadran.');
  }
  for (let i = 0; i < n; i++) {
    if (offsets[i] + sizes[i] > file.size) throw new Mp4Error('El archivo está cortado: falta parte del audio.');
  }

  let totalTicks = 0;
  for (let i = 0; i < n; i++) totalTicks += durations[i];
  return {
    kind: 'ok',
    creationMs,
    codec,
    durationMs: (totalTicks / timescale) * 1000,
    track: { timescale, sampleEntry, sizes, durations, offsets, creationRaw: creationMs ? creationMs / 1000 + MAC_EPOCH_S : 0 },
  };
}

/**
 * Decide dónde cortar: partes de ~targetSec segundos y nunca más de
 * maxBytes de audio. Una última parte muy corta se une a la anterior.
 */
export function planParts(track, { targetSec = 600, maxBytes = 20 * 1024 * 1024, minLastSec = 60 } = {}) {
  const { sizes, durations, timescale } = track;
  const n = sizes.length;
  const target = targetSec * timescale;
  const parts = [];
  let start = 0;
  let ticks = 0;
  let bytes = 0;
  for (let i = 0; i < n; i++) {
    if (i > start && (ticks >= target || bytes + sizes[i] > maxBytes)) {
      parts.push({ start, end: i, ticks, bytes });
      start = i; ticks = 0; bytes = 0;
    }
    ticks += durations[i];
    bytes += sizes[i];
  }
  parts.push({ start, end: n, ticks, bytes });
  const last = parts[parts.length - 1];
  const prev = parts[parts.length - 2];
  if (prev && last.ticks < minLastSec * timescale && prev.bytes + last.bytes <= maxBytes) {
    parts.splice(-2, 2, { start: prev.start, end: last.end, ticks: prev.ticks + last.ticks, bytes: prev.bytes + last.bytes });
  }
  let t = 0;
  for (const p of parts) {
    p.startMs = (t / timescale) * 1000;
    p.durationMs = (p.ticks / timescale) * 1000;
    t += p.ticks;
  }
  return parts;
}

/** Lee los paquetes de una parte (en tramos contiguos) y arma un .m4a independiente. */
export async function buildPart(file, track, part) {
  const { sizes, offsets } = track;
  const payload = new Uint8Array(part.bytes);
  let w = 0;
  let i = part.start;
  while (i < part.end) {
    let j = i + 1;
    let runEnd = offsets[i] + sizes[i];
    while (j < part.end && offsets[j] === runEnd && runEnd - offsets[i] < 8 * 1024 * 1024) { runEnd += sizes[j]; j++; }
    const bytes = await readRange(file, offsets[i], runEnd);
    payload.set(bytes, w);
    w += bytes.length;
    i = j;
  }
  return muxM4a(track, part, payload);
}

// ---------- Escritura ----------
function concat(parts) {
  const len = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
function num(bytes, value) {
  const out = new Uint8Array(bytes);
  const dv = new DataView(out.buffer);
  if (bytes === 1) dv.setUint8(0, value);
  else if (bytes === 2) dv.setUint16(0, value);
  else dv.setUint32(0, value >>> 0);
  return out;
}
const u8s = (...v) => new Uint8Array(v);
const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const zeros = (n) => new Uint8Array(n);
function box(type, ...body) {
  const content = concat(body);
  return concat([num(4, 8 + content.length), ascii(type), content]);
}
const fullbox = (type, version, flags, ...body) => box(type, u8s(version, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255), ...body);
const MATRIX = concat([0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000].map((v) => num(4, v)));

function muxM4a(track, part, payload) {
  const { timescale, sampleEntry, sizes, durations } = track;
  const n = part.end - part.start;
  const duration = part.ticks;
  const created = Math.floor(track.creationRaw || 0);

  // stts comprimido por tramos de igual duración
  const runs = [];
  for (let i = part.start; i < part.end; i++) {
    const d = durations[i];
    if (runs.length && runs[runs.length - 1][1] === d) runs[runs.length - 1][0]++;
    else runs.push([1, d]);
  }
  const stts = fullbox('stts', 0, 0, num(4, runs.length), ...runs.flatMap(([c, d]) => [num(4, c), num(4, d)]));
  const sizeTable = new Uint8Array(n * 4);
  const sdv = new DataView(sizeTable.buffer);
  for (let i = 0; i < n; i++) sdv.setUint32(i * 4, sizes[part.start + i]);
  const stsz = fullbox('stsz', 0, 0, num(4, 0), num(4, n), sizeTable);
  const stsc = fullbox('stsc', 0, 0, num(4, 1), num(4, 1), num(4, n), num(4, 1));
  const stsd = fullbox('stsd', 0, 0, num(4, 1), sampleEntry);

  const buildMoov = (dataOffset) => box('moov',
    fullbox('mvhd', 0, 0, num(4, created), num(4, created), num(4, timescale), num(4, duration),
      num(4, 0x00010000), num(2, 0x0100), zeros(2), zeros(8), MATRIX, zeros(24), num(4, 2)),
    box('trak',
      fullbox('tkhd', 0, 3, num(4, created), num(4, created), num(4, 1), zeros(4), num(4, duration),
        zeros(8), num(2, 0), num(2, 0), num(2, 0x0100), zeros(2), MATRIX, num(4, 0), num(4, 0)),
      box('mdia',
        fullbox('mdhd', 0, 0, num(4, created), num(4, created), num(4, timescale), num(4, duration), num(2, 0x55c4), num(2, 0)),
        fullbox('hdlr', 0, 0, num(4, 0), ascii('soun'), zeros(12), ascii('SoundHandler\0')),
        box('minf',
          fullbox('smhd', 0, 0, num(2, 0), num(2, 0)),
          box('dinf', fullbox('dref', 0, 0, num(4, 1), fullbox('url ', 0, 1))),
          box('stbl', stsd, stts, stsc, stsz, fullbox('stco', 0, 0, num(4, 1), num(4, dataOffset)))))));

  const ftyp = box('ftyp', ascii('M4A '), num(4, 0), ascii('M4A '), ascii('isom'), ascii('mp42'));
  const moovLen = buildMoov(0).length; // el tamaño no depende del valor del offset
  const moov = buildMoov(ftyp.length + moovLen + 8);
  return concat([ftyp, moov, num(4, 8 + payload.length), ascii('mdat'), payload]);
}
