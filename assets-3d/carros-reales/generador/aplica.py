# mete la librea decorada en el GLB con librea y deja la versión para el garaje
import json,struct,io,sys
from PIL import Image
N=dict(hy='hyundai_i20n_rally1',sk='skoda_fabia_rs_rally2',p208='peugeot_208_rally4'); E='salida/'
def png(im,w): b=io.BytesIO(); im.resize((w,w*3200//4096),Image.LANCZOS).quantize(256,dither=0).save(b,'PNG',optimize=True); return b.getvalue()
for k,n in N.items():
    im=Image.open(E+n+'_librea_4096.png').convert('RGB'); im.save(E+n+'_librea_4096.png',optimize=True)
    d=open(f'{k}_librea_ligero.glb','rb').read(); L=struct.unpack_from('<I',d,12)[0]; j=json.loads(d[20:20+L]); b=d[28+L:]; v=j['bufferViews'][j['images'][0]['bufferView']]; assert v is j['bufferViews'][-1]
    p=png(im,2048); b=b[:v['byteOffset']]+p; v['byteLength']=len(p); b+=b'\0'*(-len(b)%4); j['buffers'][0]['byteLength']=len(b); t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4)
    open(f'{k}_librea_ligero.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(t)+len(b))+struct.pack('<II',len(t),0x4E4F534A)+t+struct.pack('<II',len(b),0x004E4942)+b)
    open(f'{k}_librea.png','wb').write(png(im,3072)); print(n,len(p)//1000,'KB')
