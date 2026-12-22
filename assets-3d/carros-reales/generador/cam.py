import numpy as np, json
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
# y adelante, z arriba, x derecha del carro. s = lado visible
D={
'hy':dict(W=516,H=387,s=-1,wb=2.63,half=.9375,rr=.235,r=.325,
  F=(293.5,348,211,307),Fc=(317,257),R=(484,507.5,137,201),Rc=(494.5,168),
  pairs=dict(parr_sup=((138,222),(38,199)),parr_inf=((143,295),(37,257)),para_inf=((322,134),(153,112)),para_sup=((357,64),(236,50)),ranura=((164,187),(66,164)),tapa=((214,183),(69,151))),
  cen=dict(logo=(73.5,221),toma=(95,192),para_c=(240,122))),
'sk':dict(W=588,H=441,s=-1,wb=2.569,half=.91,rr=.235,r=.325,
  F=(320,376.5,231,330),Fc=(346.5,280),R=(541.5,573.5,218.5,291.5),Rc=(554.5,254),
  pairs=dict(parr_sup=((183,214),(71,210)),parr_med=((190,234),(62,224)),parr_inf=((168,261),(77,253)),para_inf=((352,163),(163,162)),para_sup=((397,101),(262,102)),labio=((182,311),(62,298))),
  cen=dict(logo=(117,205),parr_c=(116,219))),
'pe':dict(W=588,H=330,s=1,wb=2.468,half=.885,rr=.235,r=.322,
  F=(189,235.5,181.5,278),Fc=(211.5,230),R=(24,54.5,176,251),Rc=(40,213),
  pairs=dict(faro_int=((380,194),(476,192)),faro_ext=((275,157),(498,156)),para_inf=((213,121),(417,124)),para_sup=((193,71),(346,72)),pin=((328,127),(396,128)),toma=((344,219),(520,218)),labio=((250,265),(531,256))),
  cen=dict(logo=(431,190),toma_b=(420,257))),
}
def cam(p):
    f=np.exp(p[0]); az,el,ro,d=p[1],p[2],p[3],np.exp(p[4]); tx,ty=p[5],p[6]
    fwd=-np.array([np.sin(az)*np.cos(el),np.cos(az)*np.cos(el),np.sin(el)])
    right=np.cross(fwd,[0,0,1]); right/=np.linalg.norm(right); up=np.cross(right,fwd)
    r2=np.cos(ro)*right+np.sin(ro)*up; u2=-np.sin(ro)*right+np.cos(ro)*up
    Rm=np.array([r2,-u2,fwd]); C=np.array([0,0,.6])-fwd*d+r2*tx+u2*ty
    return f,Rm,C
def proj(p,X,W,H):
    f,R,C=cam(p); q=(np.atleast_2d(X)-C)@R.T
    return np.c_[W/2+f*q[:,0]/q[:,2],H/2+f*q[:,1]/q[:,2]]
def fit(k):
    c=D[k]; s=c['s']; np_=len(c['pairs']); nc=len(c['cen']); W,H=c['W'],c['H']
    a=np.linspace(0,2*np.pi,48,endpoint=False)
    def split(v): return v[:7],v[7],v[8],v[9:9+3*np_].reshape(-1,3),v[9+3*np_:9+3*np_+2*nc].reshape(-1,2),v[-1]
    def res(v,full=False):
        p,tF,tR,P,Q,st=split(v); e=[]
        for yy,t,b,cc,ang in((c['wb']/2,tF,c['F'],c['Fc'],st),(-c['wb']/2,tR,c['R'],c['Rc'],0)):
            circ=np.c_[-np.sin(ang)*np.cos(a)*c['rr'],np.cos(ang)*np.cos(a)*c['rr'],np.sin(a)*c['rr']]+[s*t,yy,c['r']]
            q=proj(p,circ,W,H); e+=[q[:,0].min()-b[0],q[:,0].max()-b[1],q[:,1].min()-b[2],q[:,1].max()-b[3]]
            m=proj(p,[s*(t-.05),yy,c['r']],W,H)[0]; e+=list((m-cc)*.3)
        for (n,f_),X in zip(c['pairs'].values(),P):
            e+=list(proj(p,X*[s,1,1],W,H)[0]-n)+list(proj(p,X*[-s,1,1],W,H)[0]-f_)
        for q_,X in zip(c['cen'].values(),Q): e+=list(proj(p,[0,*X],W,H)[0]-q_)
        e+=[(tF-c['half']+.03)*60,(tR-c['half']+.03)*60,st*15,p[3]*20,(p[0]-6.6)*.5]
        return np.array(e)
    best=None
    for az in(.5,.8):
      for lf in(6.2,6.9):
        P0=np.array([[.6,1.5,.8]]*np_); Q0=np.array([[1.8,.8]]*nc)
        v0=np.r_[lf,s*az,.15,0,np.log(np.exp(lf)*4/ W/.9),0,0,c['half'],c['half'],P0.ravel(),Q0.ravel(),0]
        o=least_squares(res,v0,loss='soft_l1',f_scale=2,max_nfev=400)
        if best is None or o.cost<best.cost: best=o
    p,tF,tR,P,Q,st=split(best.x); f,R,C=cam(p)
    print(k,'costo %.1f f=%.0f fov=%.0f az=%.0f el=%.0f cam=%s vía=%.3f/%.3f giro=%.1f°'%(best.cost,f,np.degrees(2*np.arctan(W/2/f)),np.degrees(p[1]),np.degrees(p[2]),C.round(2),tF,tR,np.degrees(st)))
    e=res(best.x); print('  err px ruedas',e[:12].round(1)); 
    for n,X in zip(c['pairs'],P): print('  %-10s x=%.3f y=%.3f z=%.3f'%(n,*X))
    for n,X in zip(c['cen'],Q): print('  %-10s x=0     y=%.3f z=%.3f'%(n,*X))
    return list(map(float,p))
if __name__=='__main__':
    json.dump({k:fit(k) for k in D},open('cam.json','w'))
