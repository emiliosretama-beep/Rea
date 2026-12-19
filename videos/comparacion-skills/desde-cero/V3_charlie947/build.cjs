const esbuild = require('esbuild'); const fs = require('fs');
const r = esbuild.buildSync({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const tpl = fs.readFileSync('src/template.html', 'utf8');
fs.writeFileSync('index.html', tpl.replace('/*BUNDLE*/', () => js));
console.log('index.html', (fs.statSync('index.html').size / 1024).toFixed(0), 'KB');
