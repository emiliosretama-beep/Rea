# Transcribe en español (Whisper small) y compara con el guion: python3 oye_es.py archivo.wav "texto" [...]
import sys,re,difflib,unicodedata,numpy as np,soundfile as sf,sherpa_onnx
from scipy.signal import resample_poly
from math import gcd
import os; W=os.environ.get('VIDEOS_TMP','/home/user/videos-tmp')+'/whisper/sherpa-onnx-whisper-small/'
R=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=W+'small-encoder.int8.onnx',decoder=W+'small-decoder.int8.onnx',tokens=W+'small-tokens.txt',language='es',task='transcribe',num_threads=2)
N={'1983':'mil novecientos ochenta y tres','10':'diez','12':'doce','300':'trescientos','4x4':'cuatro por cuatro','4':'cuatro','2':'dos','1':'uno','290':'doscientos noventa'}
def lim(s): s=''.join(c for c in unicodedata.normalize('NFD',s.lower()) if unicodedata.category(c)!='Mn'); s=re.sub(r'[^a-z0-9 ]',' ',s); return ' '.join(N.get(w,w) for w in s.split()).split()
def oye(f):
    a,sr=sf.read(f,dtype='float32'); a=a.mean(1) if a.ndim>1 else a; g=gcd(sr,16000); a=resample_poly(a,16000//g,sr//g).astype(np.float32); s=R.create_stream(); s.accept_waveform(16000,np.r_[np.zeros(4800,np.float32),a,np.zeros(8000,np.float32)]); R.decode_stream(s); return s.result.text.strip()
def nota(f,t): x=oye(f); return round(difflib.SequenceMatcher(None,lim(t),lim(x)).ratio(),2),x
if __name__=='__main__':
    for f,t in zip(sys.argv[1::2],sys.argv[2::2]): print(f.split('/')[-1],*nota(f,t))
