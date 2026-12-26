#!/usr/bin/env python3
"""Narración completa en UNA sola toma con ElevenLabs, con el tiempo exacto de cada palabra.
   eleven.py <es|en> <historia.json> <carpeta>      La clave la pone el proxy del entorno (host api.elevenlabs.io, encabezado xi-api-key): nunca se escribe aquí.
   Requiere plan con licencia comercial. Una llamada gasta créditos: no repetir sin motivo."""
import sys,os,json,base64,urllib.request,urllib.error
VOZ=dict(es=('HfvB83WfJmz9muzlBPPN','Rodrigo - Spanish Commercial'),en=('dtSEyYGNJqjrtBArPCVZ','Titan'))
def pide(texto,voz):
    q=urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{voz}/with-timestamps?output_format=mp3_44100_128',method='POST',headers={'Content-Type':'application/json','xi-api-key':'proxy'},data=json.dumps(dict(text=texto,model_id='eleven_multilingual_v2',voice_settings=dict(stability=.45,similarity_boost=.8,style=.2,use_speaker_boost=True))).encode())
    try: return json.load(urllib.request.urlopen(q,timeout=120))
    except urllib.error.HTTPError as e: sys.exit(f'ElevenLabs respondió {e.code}: {e.read().decode()[:300]}')
if __name__=='__main__':
    l,HF,O=sys.argv[1:4]; os.makedirs(O,exist_ok=True); B=json.load(open(HF)); T='\n\n'.join(' '.join(x for _,x in b['f']) for b in B); print(VOZ[l][1],len(T),'letras'); r=pide(T,VOZ[l][0]); open(f'{O}/completa.mp3','wb').write(base64.b64decode(r['audio_base64'])); a=r['alignment']; P=[]; w='';t0=0
    for c,s in zip(a['characters'],a['character_start_times_seconds']):
        if c.isspace():
            if w: P.append([w,round(t0,3)]); w=''
        else:
            if not w: t0=s
            w+=c
    if w: P.append([w,round(t0,3)])
    json.dump(P,open(f'{O}/palabras.json','w'),ensure_ascii=False); print('listo',len(P),'palabras')
