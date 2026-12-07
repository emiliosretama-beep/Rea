"""Convierte cada glb/*.glb en artifact/modelos/<id>.json (glTF con el buffer en base64).
claude.ai no sirve .glb, pero sí .json; GLTFLoader carga ambos igual."""
import base64, json, pathlib, struct, sys
raiz = pathlib.Path(__file__).resolve().parent.parent
for glb in sorted((raiz / 'glb').glob('*.glb')):
    d = glb.read_bytes()
    magic, ver, total = struct.unpack_from('<4sII', d, 0)
    assert magic == b'glTF' and ver == 2, glb
    off, js, binario = 12, None, b''
    while off < total:
        n, tipo = struct.unpack_from('<II', d, off)
        chunk = d[off + 8: off + 8 + n]
        if tipo == 0x4E4F534A: js = json.loads(chunk.rstrip(b' \0').decode())
        elif tipo == 0x004E4942: binario = chunk
        off += 8 + n
    js['buffers'][0]['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(binario).decode()
    destino = raiz / 'artifact' / 'modelos' / (glb.stem + '.json')
    destino.write_text(json.dumps(js, separators=(',', ':')))
    print(destino.name, destino.stat().st_size)
