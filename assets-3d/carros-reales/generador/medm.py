import json,numpy as np
from cam import cam
from multi import WH
CM=json.load(open('camhy.json'))
def rayo(k,u,s):   # s: signo del lado; devuelve en x>=0
    f,R,C=cam(np.array(CM[k])); W,H=WH[k]; d=R.T@np.array([(u[0]-W/2)/f,(u[1]-H/2)/f,1.]); return C*[s,1,1],d*[s,1,1]
def pl(k,s,eje,v,pts):
    o=[]
    for u in pts: C,d=rayo(k,u,s); t=(v-C[eje])/d[eje]; o.append((C+t*d).round(3))
    return o
