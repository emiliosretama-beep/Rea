// Banco de pruebas: genera un modelo con Claude (CLI) usando las mismas instrucciones de la app.
// node generar.mjs <id> "<petición>" [estilo] [rondas de revisión]
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { pideCrear, pideRevision } from "../public/prompt.js";
import { renderiza } from "./render.mjs";
const [id, texto, estilo = "detallado", rondas = "1"] = process.argv.slice(2);
const SAL = process.env.SAL || "salida"; mkdirSync(SAL, { recursive: true });
const FOTO = process.env.FOTO;
const pide = (p, img) => new Promise((ok, mal) => {
  const c = spawn("claude", ["-p", "--allowedTools", img ? "Read" : "", ...(process.env.MODELO ? ["--model", process.env.MODELO] : [])], { cwd: SAL });
  let s = ""; c.stdout.on("data", (d) => (s += d)); c.stderr.on("data", (d) => process.stderr.write(d)); c.on("close", () => ok(s)); c.on("error", mal);
  c.stdin.end(img ? `Primero lee con la herramienta Read, en este orden: ${img}. Después responde.\n\n${p}` : p);
});
let t = Date.now(); let ops = await pide(pideCrear({ texto, estilo, conFoto: !!FOTO }), FOTO); writeFileSync(`${SAL}/${id}_0.txt`, ops);
let r = await renderiza([ops], `${SAL}/${id}_0.jpg`); console.log(id, "crear", ((Date.now() - t) / 1000).toFixed(0) + "s", JSON.stringify(r.datos), r.errores, "rotas", r.rotas);
const todo = [ops];
for (let i = 1; i <= +rondas; i++) {
  t = Date.now(); const rev = await pide(pideRevision({ texto, modelo: r.modelo, datos: r.datos, errores: r.errores, conVistas: true, conFoto: !!FOTO }), `${FOTO ? FOTO + " y " : ""}${process.cwd()}/${SAL}/${id}_${i - 1}.jpg`);
  writeFileSync(`${SAL}/${id}_${i}.txt`, rev); todo.push(rev); r = await renderiza(todo, `${SAL}/${id}_${i}.jpg`);
  console.log(id, "revisión", i, ((Date.now() - t) / 1000).toFixed(0) + "s", JSON.stringify(r.datos), r.errores, r.resumen);
}
writeFileSync(`${SAL}/${id}.json`, JSON.stringify(r.modelo));
