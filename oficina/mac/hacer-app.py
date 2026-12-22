#!/usr/bin/env python3
"""Arma "Oficina de agentes.app" (Intel, macOS 10.13+) desde Linux y la deja en un .zip.

Uso: python3 hacer-app.py zig oficina.html icono.png salida.zip
zig: compilador de `pip install ziglang==0.11.0`. oficina.html: salida de ../hacer-archivo.py.
La app lleva la llave privada adentro: no se sube al repositorio.
"""
import io, os, plistlib, struct, subprocess, sys, tempfile, zipfile
from PIL import Image, ImageDraw

zig, html, icono, salida = sys.argv[1:]
aqui = os.path.dirname(os.path.abspath(__file__))
binario = os.path.join(tempfile.mkdtemp(), "Oficina")
subprocess.run([zig, "cc", "-target", "x86_64-macos.11.0", "-Os", "-Wall", "-Wextra", "-Werror", "-o", binario, os.path.join(aqui, "main.c")], check=True)

# El compilador solo enlaza para 11+, pero el programa no usa nada nuevo: se baja la version minima a 10.13
b = bytearray(open(binario, "rb").read()); o = 32; vistos = set()
for _ in range(struct.unpack_from("<I", b, 16)[0]):
    c, t = struct.unpack_from("<II", b, o); vistos.add(c)
    if c == 0x32: struct.pack_into("<I", b, o + 12, 0x0A0D00)
    o += t
assert 0x32 in vistos and 0x1D not in vistos, "sin version o con firma (parchar romperia la firma)"
assert 0x80000034 not in vistos, "chained fixups: no abre en macOS viejo"
open(binario, "wb").write(b)

# Icono de Mac: cuadro redondeado con margen
g = Image.open(icono).convert("RGB").resize((824, 824), Image.LANCZOS)
m = Image.new("L", (1648, 1648), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 1647, 1647), 370, fill=255)
lienzo = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0)); lienzo.paste(g, (100, 100), m.resize((824, 824), Image.LANCZOS))
icns = io.BytesIO(); lienzo.save(icns, "ICNS")

info = plistlib.dumps({
    "CFBundleName": "Oficina", "CFBundleDisplayName": "Oficina de agentes", "CFBundleIdentifier": "mx.eragames.oficina",
    "CFBundleExecutable": "Oficina", "CFBundleIconFile": "icono", "CFBundlePackageType": "APPL", "CFBundleShortVersionString": "1.0", "CFBundleVersion": "1",
    "CFBundleInfoDictionaryVersion": "6.0", "CFBundleDevelopmentRegion": "es", "LSMinimumSystemVersion": "10.13", "NSHighResolutionCapable": True, "NSPrincipalClass": "NSApplication"})
with zipfile.ZipFile(salida, "w", zipfile.ZIP_DEFLATED) as z:
    def mete(ruta, datos, modo):
        i = zipfile.ZipInfo("Oficina de agentes.app/Contents/" + ruta, (2026, 1, 1, 0, 0, 0)); i.create_system = 3; i.external_attr = (0o100000 | modo) << 16; i.compress_type = zipfile.ZIP_DEFLATED
        z.writestr(i, datos)
    mete("Info.plist", info, 0o644); mete("PkgInfo", b"APPL????", 0o644)
    mete("MacOS/Oficina", open(binario, "rb").read(), 0o755)
    mete("Resources/icono.icns", icns.getvalue(), 0o644); mete("Resources/oficina.html", open(html, "rb").read(), 0o644)
print(salida, os.path.getsize(salida) // 1024, "KB")
