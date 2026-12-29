import sys,re,io,concurrent.futures as cf
from PIL import Image
RIN=dict(yr_nopal='#3a3d43',yr_turquesa='#3a3d43',yr_arcoiris='#eceef0',yr_roja='#4a4e55',yr_clasica='#f1f2f4',yr_montana='#e4e7ea',yr_verde='#2b2d31',yr_blanca='#4a4e55',im_98='#c8a047',im_roja='#cfa648',im_2004='#b8903f',im_99='#c8a047',im_95='#c39a44',l0_martini='#d9dcdf',l0_totip='#f1f2f4',l0_grifone='#b9a56a',l0_pioneer='#f1f2f4',st_alitalia='#f2b61c',st_chardonnet='#f2b61c',st_munari75='#c9a24a',st_jolly='#f2b61c',pq_rothmans='#f4f5f6',pq_safari='#d2d5d8',pq_gitanes='#b79a63',pq_belga='#f4f5f6',s1_sanremo='#f4f5f6',s1_pikes='#f4f5f6',s1_83='#f4f5f6',s1_rojo='#d9dcdf',po_marino='#2b2d31',po_blanco='#33363b',po_plata='#f1f2f4',po_noche='#8ee000')
CAR=dict(yr='yar2',im='impreza',l0='037',st='stratos',pq='p911',s1='quattro',po='polo')
def uno(q):
    # corre en su propio proceso: carga el motor una vez por auto
    import subprocess; return subprocess.run([sys.executable,'lp4.py',CAR[q[:2]]],cwd='../n4/lp',env={**__import__('os').environ,'LIB':f'../../leg/{q}.png','SAL':f'../../leg/g_{q}.glb','RINC':RIN[q]},capture_output=True,text=True).stderr[-300:]
if __name__=='__main__':
    L=sys.argv[1].split(',') if len(sys.argv)>1 else list(RIN)
    for q in L: Image.open(f'l_{q}.png').convert('RGB').resize((2048,1600),Image.LANCZOS).save(f'{q}.png',optimize=True)
    with cf.ThreadPoolExecutor(4) as e: print([x for x in e.map(uno,L) if x])
