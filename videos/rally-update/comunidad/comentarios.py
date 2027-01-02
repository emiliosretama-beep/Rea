#!/usr/bin/env python3
"""Lee los comentarios públicos de los últimos videos de TikTok de @born.to.rally y marca los nuevos. Solo lee: no contesta ni entra a ninguna cuenta.
   python3 comentarios.py [cuántos videos=8] [--todos]     sin --todos enseña solo los nuevos
   Guarda en vistos.json únicamente los números de los comentarios ya enseñados (el repositorio es público: nada de nombres de usuario)."""
import json,os,sys,subprocess,datetime,urllib.request
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__)); V=H+'/vistos.json'; Y=os.path.expanduser('~/.cache/yv'); N=next((int(a) for a in sys.argv[1:] if a.isdigit()),8); TODOS='--todos' in sys.argv; CUENTA='born.to.rally'
if not os.path.exists(Y+'/bin/yt-dlp'): subprocess.run([sys.executable,'-m','venv',Y],check=True); subprocess.run([Y+'/bin/pip','install','-q','yt-dlp','curl_cffi'],check=True)
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36'; MX=datetime.timezone(datetime.timedelta(hours=-6)); hora=lambda t: datetime.datetime.fromtimestamp(t,MX).strftime('%d/%m %H:%M')
r=subprocess.run([Y+'/bin/yt-dlp','--flat-playlist','--playlist-end',str(N),'--print','%(id)s\t%(timestamp)s\t%(view_count)s\t%(like_count)s\t%(comment_count)s\t%(title).90s',f'https://www.tiktok.com/@{CUENTA}'],capture_output=True,text=True,timeout=120)
vid=[l.split('\t') for l in r.stdout.splitlines() if l.count('\t')==5]
if not vid: sys.exit('TikTok no dio la lista de videos: '+r.stderr[-300:])
vistos=set(json.load(open(V))) if os.path.exists(V) else set(); nuevos=0
def lee(x):
    i,co=x[0],x[4]; D={}; err=''
    for n in (30,50,20):  # TikTok repite o se salta comentarios entre páginas: se pide con tres tamaños y se juntan por número
        cur=0
        for _ in range(10):
            q=urllib.request.Request(f'https://www.tiktok.com/api/comment/list/?aid=1988&aweme_id={i}&count={n}&cursor={cur}',headers={'User-Agent':UA,'Referer':f'https://www.tiktok.com/@{CUENTA}/video/{i}'})
            try: d=json.loads(urllib.request.urlopen(q,timeout=25).read() or b'{}')
            except Exception as e: err=str(e)[:80]; break
            for c in d.get('comments') or []: D[c['cid']]=c
            if not d.get('has_more'): break
            cur=d.get('cursor',0)
        if co=='0': break
    return list(D.values()),err
P={}  # persona -> número, solo en pantalla: sirve para no contar dos votos de la misma
with ThreadPoolExecutor(4) as ex: leidos=list(ex.map(lee,vid))
for (i,ts,vi,li,co,ti),(L,err) in zip(vid,leidos):
    v=[c for c in L if TODOS or c['cid'] not in vistos]
    print(f"\n== {ti.strip()} | {hora(int(ts))} | {vi} vistas, {li} me gusta, TikTok marca {co} comentarios, se ven {len(L)}{' | ERROR '+err if err else ''}\n   https://www.tiktok.com/@{CUENTA}/video/{i}")
    for c in sorted(v,key=lambda c:c['create_time']):
        n='NUEVO ' if c['cid'] not in vistos else ''; nuevos+=bool(n); vistos.add(c['cid'])
        print(f"   {n}[{hora(c['create_time'])}] p{P.setdefault(c.get('user',{}).get('uid'),len(P)+1)} {c.get('text')!r} | {c.get('digg_count')} me gusta, {c.get('reply_comment_total') or 0} respuestas{' | TRAE FOTO: '+' '.join(((f.get('origin_url') or f.get('crop_url') or {}).get('url_list') or ['?'])[0] for f in c['image_list']) if c.get('image_list') else ''}{' | trae sticker' if c.get('sticker') else ''}{' | ES DE EMILIO' if c.get('user',{}).get('unique_id')==CUENTA else ''}")
        if c.get('reply_comment_total'):
            q=urllib.request.Request(f"https://www.tiktok.com/api/comment/list/reply/?aid=1988&item_id={i}&comment_id={c['cid']}&count=20&cursor=0",headers={'User-Agent':UA,'Referer':f'https://www.tiktok.com/@{CUENTA}/video/{i}'})
            try: R=json.loads(urllib.request.urlopen(q,timeout=25).read() or b'{}').get('comments') or []
            except Exception as e: R=[]; print('      respuestas: no se pudieron leer',str(e)[:60])
            for x in R: print(f"      -> {'EMILIO' if x.get('user',{}).get('unique_id')==CUENTA else 'otra persona'}: {x.get('text')!r}")
json.dump(sorted(vistos),open(V,'w'),indent=0); print('\nnuevos:',nuevos)
