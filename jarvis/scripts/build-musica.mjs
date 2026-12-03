// Arma ERA Música (public/musica.html + spotify.js + letras.js + musica.js) en un solo
// archivo, musica/index.html, listo para GitHub Pages. El ícono para la
// pantalla de inicio (musica/icon-180.png) ya está en la carpeta.
//   node scripts/build-musica.mjs
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (file) => readFile(join(root, file), "utf8");
const MODULES = ["public/spotify.js", "public/letras.js", "public/musica.js"];

function stripModuleSyntax(code, file) {
  const out = code
    .replace(/^import\s[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm, "")
    .replace(/^export\s+(?=(async\s+)?function|const|let|class)/gm, "");
  if (/^\s*(import|export)\s/m.test(out)) throw new Error(`Sintaxis de módulo sin convertir en ${file}`);
  return `// ---- ${file} ----\n${out.trim()}\n`;
}

const [template, index, ...modules] = await Promise.all([
  read("public/musica.html"),
  read("public/index.html"),
  ...MODULES.map(read),
]);
const js = modules.map((code, i) => stripModuleSyntax(code, MODULES[i])).join("\n");

// Revisar la sintaxis del JS unido (nombres repetidos, etc.).
const dir = await mkdtemp(join(tmpdir(), "era-musica-"));
try {
  await writeFile(join(dir, "bundle.mjs"), js);
  execFileSync(process.execPath, ["--check", join(dir, "bundle.mjs")], { stdio: "pipe" });
} catch (error) {
  throw new Error(`El JS de ERA Música no es válido:\n${error.stderr ?? error.message}`);
} finally {
  await rm(dir, { recursive: true, force: true });
}

// El logo de ERA (la placa del escritorio en index.html).
const logo = index.match(/<img src="data:image\/png;base64,[^"]+" alt="ERA" width="50" height="24"\s*\/?>/)?.[0];
if (!logo) throw new Error("No encontré el logo de ERA en index.html");

const html = template
  .replace("{{LOGO}}", logo.replace(/\s*\/?>$/, ">"))
  .replace("{{SCRIPT}}", `<script type="module">\n${js.replaceAll("</script", "<\\/script")}\n</script>`);
if (/\{\{[A-Z]+\}\}/.test(html)) throw new Error("Quedó una marca {{…}} sin llenar");

await mkdir(join(root, "musica"), { recursive: true });
await writeFile(join(root, "musica/index.html"), html);
console.log(`musica/index.html · ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`);
