// Construye una respuesta en un navegador real y guarda la lámina. THREE = carpeta de three r160 local.
import { createRequire } from "node:module"; import { readFileSync, writeFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"); const PUB = fileURLToPath(new URL("../public/", import.meta.url)), T = process.env.THREE_DIR;
const html = `<script type=importmap>{"imports":{"three":"/t/build/three.module.js","three/addons/":"/t/examples/jsm/"}}</script><script type=module>
import * as M from "/motor.js"; import { lamina } from "/estudio.js";
window.haz = async (textos, calidad) => { let m = M.modeloVacio(), resumen = "", rotas = 0; for (const t of textos) { const l = M.lectorDeLineas((o) => { if (o.op === "fin") resumen = o.resumen; else m = M.aplicar(m, o); }); rotas += l.fin(t); }
const t0 = performance.now(); const { raiz, errores } = M.construir(m, { calidad }); const ms = Math.round(performance.now() - t0); const datos = { ...M.diagnostico(raiz), ms }; const b = await lamina(raiz); const u = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); return { modelo: m, errores, datos, resumen, rotas, u }; }; window.listo = 1;
</script>`;
export async function renderiza(textos, salida, calidad = "medio") {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage(); p.on("pageerror", (e) => console.log("ERROR", String(e)));
    await p.route("http://x/**", (r) => { const u = new URL(r.request().url()).pathname; if (u === "/") return r.fulfill({ contentType: "text/html", body: html }); return r.fulfill({ contentType: "text/javascript", body: readFileSync(u.startsWith("/t/") ? T + u.slice(2) : PUB + u) }); });
    await p.goto("http://x/"); await p.waitForFunction("window.listo", null, { timeout: 20000 });
    const { u, ...r } = await p.evaluate(([t, c]) => haz(t, c), [textos, calidad]); writeFileSync(salida, Buffer.from(u.split(",")[1], "base64")); return r;
  } finally { await b.close(); }
}
