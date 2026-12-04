#!/usr/bin/env node
// Prueba de estabilidad entre semillas, con el MISMO núcleo que usa la página.
// Uso:  node sim/bosque-real/tools/semillas.cjs [pista=pro] [kart=x30] [generaciones=120] [semillas=1,2,3,4,5] [modo=guiado]
// Entrena cada semilla, compara las líneas (desvío lateral medio, en metros) y los vértices por curva.
// Imprime un resumen y escribe semillas-<pista>-<kart>.json junto a este archivo.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const pick = id => html.match(new RegExp(`<script id="${id}"[^>]*>([\\s\\S]*?)</script>`))[1];
const ctx = { Math, Float64Array, Float32Array, Array, Object, JSON }; vm.createContext(ctx);
vm.runInContext(pick('sim-core') + ';this.SIM=SIM;', ctx);
const SIM = ctx.SIM, TRACKS = JSON.parse(pick('tracks-data'));
const [trk = 'pro', kart = 'x30', gens = '120', seedsArg = '1,2,3,4,5', mode = 'guiado'] = process.argv.slice(2);
const WIDTH = { pro: 9, corta: 9, renta: 7 };
const tr = SIM.buildTrack(TRACKS[trk], { width: WIDTH[trk], reverse: false });
const N = tr.N, runs = [];
for (const seed of seedsArg.split(',').map(Number)) {
  const e = new SIM.Evo({ track: tr, physics: SIM.PRESETS[kart], pop: 150, seed, mode });
  const t0 = Date.now();
  while (e.gen <= +gens) while (!e.step());
  const rec = SIM.record(e.bestGenome, tr, e.D, e.ref.v, e.dt, mode), line = SIM.byIndex(rec.pts, tr);
  runs.push({ seed, lap: rec.lap, d: line.map(o => o ? o.d : null), v: line.map(o => o ? o.v : null), marks: SIM.marks(tr, i => line[i]), genome: Array.from(e.bestGenome), ref: e.ref });
  console.log(`semilla ${seed}: vuelta ${rec.lap ? rec.lap.toFixed(2) + ' s' : 'sin completar'} (${((Date.now() - t0) / 1000).toFixed(0)} s de cálculo)`);
}
const dev = (a, b) => { let s = 0, n = 0; a.forEach((v, i) => { if (v != null && b[i] != null) { s += Math.abs(v - b[i]); n++; } }); return s / n; };
const ref = runs[0].ref, refD = Array.from(ref.off), refIdx = SIM.refByIndex(ref), refMarks = SIM.marks(tr, i => refIdx[i]);
console.log(`\nreferencia (mínima curvatura): ${ref.time.toFixed(2)} s · centro de pista: ${ref.centerTime.toFixed(2)} s`);
runs.forEach(a => console.log(`semilla ${a.seed}: desvío vs semilla ${runs[0].seed} ${dev(a.d, runs[0].d).toFixed(2)} m · vs referencia ${dev(a.d, refD).toFixed(2)} m`));
const circ = d => (d > N / 2 ? d - N : d < -N / 2 ? d + N : d);
const corners = tr.corners.map((c, j) => {
  const ap = runs.map(r => r.marks[j].apex), rel = ap.map(a => circ(a - ap[0])), m = rel.reduce((x, y) => x + y) / rel.length;
  const sd = Math.sqrt(rel.reduce((x, y) => x + (y - m) ** 2, 0) / rel.length);
  const vs = runs.map(r => r.v[r.marks[j].apex] * 3.6), bk = runs.map(r => r.marks[j].brake != null ? circ(r.marks[j].apex - r.marks[j].brake) : null);
  return { id: c.id, dir: c.dir, after: c.after, apexSD: +sd.toFixed(1), refShift: Math.round(circ(refMarks[j].apex - (ap[0] + m))), vApex: vs.map(Math.round), brake: bk };
});
corners.forEach(c => console.log(`T${c.id} ${c.dir} vértice ±${c.apexSD} m · ref ${c.refShift > 0 ? '+' : ''}${c.refShift} m · v ${c.vApex.join('/')} · frena ${c.brake.map(b => b == null ? '-' : b).join('/')}`));
const out = { date: new Date().toISOString().slice(0, 10), track: trk, kart, gens: +gens, ref: +ref.time.toFixed(2),
  rows: runs.map(a => ({ seed: a.seed, lap: a.lap && +a.lap.toFixed(2), dev: +dev(a.d, runs[0].d).toFixed(2), devRef: +dev(a.d, refD).toFixed(2) })),
  corners, best: runs.slice().sort((a, b) => (a.lap || 1e9) - (b.lap || 1e9))[0].seed, genomes: Object.fromEntries(runs.map(r => [r.seed, r.genome])) };
fs.writeFileSync(path.join(__dirname, `semillas-${trk}-${kart}.json`), JSON.stringify(out));
