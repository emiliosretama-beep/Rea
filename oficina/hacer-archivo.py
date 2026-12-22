#!/usr/bin/env python3
"""Arma la oficina en un solo .html que abre con doble clic, sin internet y en Safari viejo.

Uso: python3 hacer-archivo.py three.min.js datos.json salida.html llave-privada.txt
El archivo baja mac.txt (cifrado, lo sube la recepcionista) cada 3 minutos y lo
abre con la llave privada que lleva adentro. Sin internet muestra lo ultimo que supo.
datos.json = {"actualizado": hora ISO, "agentes": [{"id": ..., "data": {...}}]}
La salida lleva datos privados adentro: no se sube al repositorio.
"""
import json, re, sys

three, datos, salida, llave = sys.argv[1:]
URL = "https://raw.githubusercontent.com/emiliosretama-beep/Rea/claude/clever-bohr-cr8oh7/oficina/mac.txt"
s = open(__file__.replace("hacer-archivo.py", "index.html"), encoding="utf-8").read()

# light-dark() y dvh no existen en Safari viejo: colores en variables con prefers-color-scheme
oscuros, n = [], 0
def par(m):
    global n
    n += 1
    oscuros.append(f"--c{n}:{m[2]}")
    claros.append(f"--c{n}:{m[1]}")
    return f"var(--c{n})"
claros = []
s = re.sub(r"light-dark\((#\w+),\s*(#\w+)\)", par, s)
assert "light-dark(" not in s
s = s.replace("<style>", "<style>\n:root{%s}\n@media(prefers-color-scheme:dark){:root{%s}}" % (";".join(claros), ";".join(oscuros)), 1)
s = s.replace("max-height:78dvh", "max-height:78vh")
s = re.sub(r"<link rel=.*?>\n", "", s)

d = json.dumps(json.load(open(datos, encoding="utf-8")), ensure_ascii=False).replace("<", "\\u003c")
nacl = open(__file__.replace("hacer-archivo.py", "nacl.min.cjs"), encoding="utf-8").read()
falso = "<script>" + nacl + """</script>
<script>
// Copia de la Mac: datos iniciales adentro y los nuevos cifrados desde GitHub
(function(){
var D=__DATOS__,LLAVE='__LLAVE__',URL_='__URL__',fA=[],fE=[];
function bytes(t){var b=atob(t.replace(/\\s/g,'')),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function valido(d){return d&&!isNaN(Date.parse(d.actualizado))&&Array.isArray(d.agentes)&&d.agentes.length}
function docs(){return{docs:D.agentes.map(function(a){return{id:a.id,data:function(){return a.data}}}),metadata:{fromCache:false}}}
function estado(){return{data:function(){return{actualizado:D.actualizado}}}}
function tomar(d){if(!valido(d)||Date.parse(d.actualizado)<=Date.parse(D.actualizado))return false;D=d;fA.forEach(function(f){f(docs())});fE.forEach(function(f){f(estado())});return true}
try{tomar(JSON.parse(localStorage.getItem('oficina:mac')))}catch(e){}
function bajar(){var x=new XMLHttpRequest();x.open('GET',URL_+'?t='+Math.floor(Date.now()/6e4));x.timeout=2e4;
x.onload=function(){if(x.status!==200)return;try{var u=bytes(x.responseText),c=nacl.box.open(u.subarray(56),u.subarray(32,56),u.subarray(0,32),bytes(LLAVE));
if(!c)return;var d=JSON.parse(new TextDecoder().decode(c));if(tomar(d))try{localStorage.setItem('oficina:mac',JSON.stringify(d))}catch(e){}}catch(e){console.warn('Datos ilegibles',e)}};x.send()}
var base={collection:function(){return{onSnapshot:function(f){fA.push(f);f(docs())}}},doc:function(){return{onSnapshot:function(f){fE.push(f);f(estado())}}}};
window.claude={use:function(n){return Promise.resolve(n==='db'?base:n==='desktop'?{fs:true}:null)}};
setTimeout(bajar,1500);setInterval(bajar,18e4);
document.addEventListener('visibilitychange',function(){if(!document.hidden)bajar()});
})();
</script>
"""
falso = falso.replace("__LLAVE__", open(llave).read().strip()).replace("__URL__", URL).replace("__DATOS__", d)
libreria = "<script>" + open(three, encoding="utf-8").read().replace("</script", "<\\/script") + "</script>"
etiqueta = re.search(r'<script src="[^"]*three[^"]*"></script>', s)[0]
s = s.replace(etiqueta, falso + libreria)
open(salida, "w", encoding="utf-8").write(s)
print(salida, len(s) // 1024, "KB")
