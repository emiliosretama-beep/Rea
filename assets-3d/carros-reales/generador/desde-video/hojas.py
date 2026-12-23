import numpy as np,json
from PIL import Image
import sys
B=dict(puma='#10142e',lancia='#f5efe0',fiesta='#ffc914',clio='#f4f6f9'); P=.06; W,H=4096,3200; r={}
for k,b in B.items():
    d=np.load(f'hoja_{k}.npz'); lo,hi=d['lo'],d['hi']; l,a,z=hi[1]-lo[1],hi[0]-lo[0],hi[2]-lo[2]; e=min(W/(l+a+3*P),H/(2*z+a+4*P)); o=dict(d=(P,P),i=(P,2*P+z),a=(P,3*P+2*z),f=(2*P+l,P),t=(2*P+l,2*P+z)); r[k]=dict(e=e,lo=lo.tolist(),hi=hi.tolist(),o={x:[v[0]*e,v[1]*e] for x,v in o.items()},base=b)
json.dump(r,open('hojas.json','w'))
