// node simplifica.mjs entrada.bin salida.bin objetivo_triangulos error  (posiciones+atributos f32, índices u32)
import { readFileSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const { MeshoptSimplifier: M } = await import(process.env.MESHOPT ?? pathToFileURL(createRequire(import.meta.url).resolve('meshoptimizer')).href); await M.ready;
const [ent, sal, obj, err] = process.argv.slice(2), b = readFileSync(ent), h = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 12)); const [nv, na, ni] = h; let o = b.byteOffset + 12; const cut = (T, n) => { const r = new T(b.buffer.slice(o, o + n * 4)); o += n * 4; return r; };
const P = cut(Float32Array, nv * 3), A = cut(Float32Array, nv * na), W = cut(Float32Array, na), I = cut(Uint32Array, ni);
const [r, e] = M.simplifyWithAttributes(I, P, 3, A, na, [...W], null, Math.min(obj * 3, ni), +err, ['ErrorAbsolute']); writeFileSync(sal, Buffer.from(r.buffer, r.byteOffset, r.byteLength)); console.log(ni / 3, '->', r.length / 3, 'error', (e * 1000).toFixed(1), 'mm');
