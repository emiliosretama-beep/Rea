# ¿Qué voz del catálogo público suena como la del reel? Solo para saber su nombre y poder contratarla.
import sys,json,glob,os,subprocess,numpy as np,torch,librosa; from pathlib import Path; from safetensors.torch import load_file; from huggingface_hub import hf_hub_download; from chatterbox.models.voice_encoder import VoiceEncoder
torch.set_num_threads(4); d=Path(hf_hub_download('ResembleAI/chatterbox','ve.safetensors',local_files_only=True)); ve=VoiceEncoder(); ve.load_state_dict(load_file(d)); ve.eval(); S='/tmp/claude-0/s/909459313920/scratchpad/'
def lee(f): 
    x=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-t','30','-f','f32le','-'],capture_output=True).stdout; return np.frombuffer(x,np.float32)
def emb(x): e=ve.embeds_from_wavs([x],sample_rate=16000).mean(0); return e/np.linalg.norm(e)
REF={k:lee(S+f'voces3/m_{k}.wav') for k in ('corvette','12palabras','karting')}; E={k:emb(x) for k,x in REF.items()}; c=REF['corvette']; h=len(c)//2; print('corvette consigo mismo (mitad y mitad): %.3f'%(emb(c[:h])@emb(c[h:])))
R={r['id']:r for r in json.load(open(S+'catalogo/lista.json'))}; Q=[]
for f in glob.glob(S+'catalogo/mp3/*.mp3'):
    x=lee(f)
    if len(x)<16000: continue
    try: e=emb(x)
    except Exception: continue
    Q.append((os.path.basename(f)[:-4],{k:float(e@E[k]) for k in E}))
for k in E:
    Q.sort(key=lambda q:-q[1][k]); print('==',k)
    for i,s in Q[:7 if k=='corvette' else 4]: print('  %.3f'%s[k],R[i]['nombre'],'|',R[i]['info'][len(R[i]['nombre']):][:150],'|',i)
json.dump(Q,open(S+'catalogo/parecidos.json','w'))
