#!/usr/bin/env python3
"""Arma la oficina en un solo .html que abre con doble clic, sin internet y en Safari viejo.

Uso: python3 hacer-archivo.py three.min.js datos.json salida.html
datos.json = {"actualizado": hora ISO, "agentes": [{"id": ..., "data": {...}}]}
La salida lleva datos privados adentro: no se sube al repositorio.
"""
import json, re, sys

three, datos, salida = sys.argv[1:]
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
falso = """<script>
// Datos guardados en este archivo: es una foto del ultimo reporte, no se actualiza sola
(function(){var D=%s;
var docs=D.agentes.map(function(a){return{id:a.id,data:function(){return a.data}}});
var base={collection:function(){return{onSnapshot:function(f){f({docs:docs,metadata:{fromCache:false}})}}},
doc:function(){return{onSnapshot:function(f){f({data:function(){return{actualizado:D.actualizado}}})}}}};
window.claude={use:function(n){return Promise.resolve(n==='db'?base:n==='desktop'?{fs:true}:null)}};})();
</script>
""" % d
libreria = "<script>" + open(three, encoding="utf-8").read().replace("</script", "<\\/script") + "</script>"
etiqueta = re.search(r'<script src="[^"]*three[^"]*"></script>', s)[0]
s = s.replace(etiqueta, falso + libreria)
open(salida, "w", encoding="utf-8").write(s)
print(salida, len(s) // 1024, "KB")
