#!/usr/bin/env node
// Cifra el reporte para la copia de la Mac. Uso: node cerrar.cjs <salida de db_list as_file> [hora ISO]
// Escribe mac.txt. Solo usa la llave pública: con ella se cierra, pero no se abre.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const nacl = require('./nacl.min.cjs');
nacl.setPRNG((x, n) => { const b = crypto.randomBytes(n); for (let i = 0; i < n; i++) x[i] = b[i]; });
const agentes = [];
for (const l of fs.readFileSync(process.argv[2], 'utf8').split('\n')) {
  if (!l.trim().startsWith('{')) continue;
  const d = JSON.parse(l);
  if (d.id && d.data && d.data.estado) agentes.push({ id: d.id, data: d.data });
}
if (!agentes.length) { console.error('Sin agentes: no se escribe nada'); process.exit(1); }
const actualizado = process.argv[3] || new Date().toISOString();
if (isNaN(Date.parse(actualizado))) { console.error('Hora inválida'); process.exit(1); }
const claro = Buffer.from(JSON.stringify({ actualizado, agentes }), 'utf8');
const caja = Buffer.alloc(Math.ceil((claro.length + 1) / 8192) * 8192, 32);   // relleno: no delata el tamaño
claro.copy(caja);
const publica = new Uint8Array(Buffer.from(fs.readFileSync(path.join(__dirname, 'llave-publica.txt'), 'utf8').trim(), 'base64'));
const e = nacl.box.keyPair(), nonce = nacl.randomBytes(24);
const cerrado = nacl.box(new Uint8Array(caja), nonce, publica, e.secretKey);
fs.writeFileSync(path.join(__dirname, 'mac.txt'), Buffer.concat([e.publicKey, nonce, cerrado].map(x => Buffer.from(x))).toString('base64') + '\n');
console.log('mac.txt listo:', agentes.length, 'agentes,', actualizado);
