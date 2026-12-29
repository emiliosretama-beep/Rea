# deja en la hoja solo las zonas que usa el auto y reduce colores: pesa mucho menos y se ve igual
import json,struct,numpy as np; from PIL import Image,ImageDraw,ImageFilter
def mascara(glb,W=2048,H=1600,m=9):
    b=open(glb,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[28+n:]; M=Image.new('L',(W,H)); d=ImageDraw.Draw(M)
    def acc(i): a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; return np.frombuffer(B,{5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']],a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
    for me in j['meshes']:
        for p in me['primitives']:
            if 'TEXCOORD_0' in p['attributes'] and j['materials'][p['material']]['name']=='pintura':
                u=acc(p['attributes']['TEXCOORD_0']); u=u[acc(p['indices'])[:,0]] if 'indices' in p else u
                for t in (u*[W,H]).reshape(-1,3,2): d.polygon([tuple(x) for x in t],fill=255)
    return M.filter(ImageFilter.MaxFilter(m*2+1))
def ligera(im,M,n=24):
    import io
    s=im.resize(M.size,Image.LANCZOS); f=Image.new('RGB',M.size,s.resize((1,1)).getpixel((0,0))); f.paste(s,(0,0),M); R=[]
    for k in(s,f): q=k.quantize(n,dither=0,kmeans=3); b=io.BytesIO(); q.save(b,'PNG',optimize=True); R.append((b.tell(),q))
    return min(R,key=lambda r:r[0])[1]
