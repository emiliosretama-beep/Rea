import json,struct,io,sys,concurrent.futures as cf
from PIL import Image
B=dict(hy='../rc/hy_librea_polo.glb',pu='../n4/lp/puma_librea.glb',la='../n4/lp/lancia_librea.glb',fi='../n4/lp/fiesta_librea.glb',cl='../n4/lp/clio_librea.glb',sk='../rc/sk_librea_polo.glb',pe='../rc/p208_librea_polo.glb')
W,K='#f4f5f6','#1b1c20'
RIN=dict(hy_naranja='#f4511e',hy_ondas=K,hy_hielo='#4b4e57',hy_remolino=W,pu_celeste=W,pu_roja='#cfd2d4',pu_verde=W,pu_camuflaje='#dfe6ec',la_crugnola=K,la_gonay='#d5d9db',la_verde7=W,sk_solberg='#27c878',sk_mikkelsen=W,sk_lappi=K,sk_kajetanowicz=K,fi_armstrong=K,fi_virves=K,fi_turkkan=K,fi_joona=K,pe_palomo=W,pe_antunes='#c9ced1',pe_kramer=W,pe_maior=W,cl_mabellini=K,cl_pieri=K,cl_21belga=K,cl_tsjoen=K,cl_era28='#2b2d31')
lin=lambda c:[(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in(int(c[i:i+2],16)/255 for i in(1,3,5))]+[1]
def uno(q):
    im=Image.open(f'l_{q}.png').convert('RGB'); b=io.BytesIO(); im.resize((2048,1600),Image.LANCZOS).save(b,'PNG',optimize=True); p=b.getvalue()
    d=open(B[q[:2]],'rb').read(); L=struct.unpack_from('<I',d,12)[0]; j=json.loads(d[20:20+L]); bb=d[28+L:]; v=j['bufferViews'][j['images'][0]['bufferView']]
    assert v['byteOffset']+v['byteLength']>=len(bb)-4,'imagen no al final'; bb=bb[:v['byteOffset']]+p; v['byteLength']=len(p); bb+=b'\0'*(-len(bb)%4); j['buffers'][0]['byteLength']=len(bb)
    for m in j['materials']:
        if m['name'] in('rin','rin_tras'): m['pbrMetallicRoughness']['baseColorFactor']=lin(RIN[q])
    t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4); open(f'g_{q}.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(t)+len(bb))+struct.pack('<II',len(t),0x4E4F534A)+t+struct.pack('<II',len(bb),0x004E4942)+bb); return q
if __name__=='__main__':
    L=sys.argv[1].split(',') if len(sys.argv)>1 else list(RIN)
    with cf.ProcessPoolExecutor(4) as e: print(len(list(e.map(uno,L))))
