#!/usr/bin/env python3
"""Ajusta el ecualizador hasta que la voz suene clara y cerca del micrófono, sin comprimirla. iguala_sonido.py <color.py> entrada.wav salida.wav [cuerpo presencia brillo]"""
import subprocess,re,sys,os
C,a,b=sys.argv[1:4]; O=[float(x) for x in sys.argv[4:7]] or [1.5,-13.5,-25.5]; H=os.path.dirname(os.path.abspath(__file__)); E=[0.,0.,0.]; mejor=None
for _ in range(7):
    subprocess.run(['bash',H+'/pule_suave.sh',a,b,*['%.1f'%x for x in E]],check=True); c=subprocess.run([sys.executable,C,b],capture_output=True,text=True).stdout; v=[float(re.search(k+r': (\S+)',c)[1]) for k in ('250','4k','10k')]; e=sum(abs(x-y) for x,y in zip(v,O))
    if mejor is None or e<mejor[0]: mejor=(e,E[:],v)
    if e<1.8: break
    E=[max(-12,min(12,x+(o-y)*.75)) for x,o,y in zip(E,O,v)]
subprocess.run(['bash',H+'/pule_suave.sh',a,b,*['%.1f'%x for x in mejor[1]]],check=True); print(b,'ecualizador',[round(x,1) for x in mejor[1]],'queda',mejor[2])
