#!/usr/bin/env python3
"""Narración con Gemini TTS (capa gratis). La clave la pone el proxy del entorno (Network secret: generativelanguage.googleapis.com, x-goog-api-key); nunca se escribe aquí.
   gemini_voz.py voces [filtro...]                         lista las voces del catálogo (guarda voces_gemini.json en la carpeta actual)
   gemini_voz.py di <voz> <texto.txt> <salida.wav> [estilo.txt]
   Solo voces de catálogo o diseñadas por descripción: no usar la réplica con la voz de otra persona."""
import os,sys,json,base64,time,urllib.request,urllib.error
B='https://generativelanguage.googleapis.com/v1beta/'
def pide(ruta,datos=None):
    for k in range(4):
        q=urllib.request.Request(B+ruta,data=json.dumps(datos).encode() if datos else None,headers={'Content-Type':'application/json','x-goog-api-key':'proxy'})
        try: return json.load(urllib.request.urlopen(q,timeout=300))
        except urllib.error.HTTPError as e:
            m=e.read().decode()[:400]
            if 'per day' in m: sys.exit('CUPO DEL DÍA AGOTADO: '+m)   # esperar no sirve: probar MODELO=gemini-3.8-flash-lite-tts
            if e.code in (429,503) and k<3: print('espera',e.code,flush=True); time.sleep(20*(k+1)); continue
            sys.exit(f'Google respondió {e.code}: {m}')
def voces():
    R=[]; t=''
    while True:
        r=pide('voices?pageSize=200'+(f'&pageToken={t}' if t else '')); R+=r.get('voices',[]); t=r.get('nextPageToken') or r.get('next_page_token')
        if not t: return R
def di(voz,texto,sal,estilo=None,modelo=os.environ.get('MODELO','gemini-3.8-flash-tts')):
    c=dict(type='text',text=texto)
    if estilo: c['annotations']=[dict(type='speech_metadata',style=estilo)]
    r=pide('interactions',dict(model=modelo,input=[dict(type='user_input',content=[c])],response_format=dict(type='audio'),generation_config=dict(speech_config=[dict(voice=voz)])))
    a=[x for s in r.get('steps',[]) if s.get('type')=='model_output' for x in s.get('content',[]) if x.get('type')=='audio']
    if not a: sys.exit('Sin audio: '+json.dumps(r)[:400])
    open(sal,'wb').write(base64.b64decode(a[-1]['data'])); print('ok',voz,sal,flush=True)
if __name__=='__main__':
    if sys.argv[1]=='voces':
        R=voces(); json.dump(R,open('voces_gemini.json','w'),ensure_ascii=False,indent=0); F=[x.lower() for x in sys.argv[2:]]; print(len(R),'voces')
        for v in R:
            s=json.dumps(v,ensure_ascii=False)
            if all(x in s.lower() for x in F): print(s[:300])
    else: v,t,s=sys.argv[2:5]; di(v,open(t).read().strip(),s,open(sys.argv[5]).read().strip() if len(sys.argv)>5 else None)
