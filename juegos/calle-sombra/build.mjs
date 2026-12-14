// Empaqueta todo (Three.js incluido) en UN solo HTML que funciona sin internet.
// Uso: npm run build  ->  dist/calle-sombra-<version>.html
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const version = JSON.parse(readFileSync('package.json', 'utf8')).version.replace(/\.0$/, '').replace('.0-dev', '-dev');
const res = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: ['safari15'],
  write: false, legalComments: 'eof', loader: { '.json': 'json' },
});
const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync('src/ui.css', 'utf8');
const html = readFileSync('src/index.html', 'utf8')
  .replaceAll('__VERSION__', version)
  .replace('__CSS__', () => css)
  .replace('__JS__', () => js);
mkdirSync('dist', { recursive: true });
const salida = `dist/calle-sombra-${version}.html`;
writeFileSync(salida, html);
console.log(salida, (html.length / 1024).toFixed(0) + ' KB');
