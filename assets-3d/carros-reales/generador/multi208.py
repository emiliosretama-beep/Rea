import numpy as np, json
from scipy.optimize import least_squares
from cam import cam, proj
# fotos (S costado, B 3/4 trasero, J/K/L 3/4 delanteros, F frente) + plano (P costado, Q frente, R atrás, T planta)
WH=dict(S=(588,303),B=(588,330),J=(980,490),K=(588,393),L=(588,393),F=(588,330),P=(370,160),Q=(192,150),R=(192,180),T=(380,200))
OF=dict(P=(90,0),Q=(575,10),R=(575,230),T=(80,230))
O={
'dlo_tras':dict(P=[(381.7,45,-1)],S=[(127,97,1)],L=[(381,236,-1)]),
'dlo_rb':dict(P=[(377.5,56.5,-1)],S=[(131.7,111.7,1)],J=[(188,142,1)],B=[(275,117,1)],L=[(377.5,247.5,-1)]),
'dlo_del':dict(P=[(204,65,-1)],S=[(384,128,1)],J=[(360,177,1)],L=[(221,250,-1)],K=[(422.5,231,-1)]),
'dlo_med':dict(P=[(301,60,-1)],S=[(240.7,119.3,1)],J=[(252,152,1)],B=[(391,129,1)],L=[(320,248,-1)]),
'man_t':dict(P=[(357,76.5,-1)],S=[(158.7,140,1)],B=[(321.7,157,1)],J=[(180,193.5,1)],L=[(367.5,267,-1)]),
'man_d':dict(P=[(283.5,78,-1)],S=[(264.7,144.7,1)],B=[(408.7,158.7,1)],J=[(251.5,205.5,1)],L=[(303,268.5,-1)]),
'para_inf':dict(K=[(207.5,181,1),(410,220,-1)],F=[(81.7,132.7,1),(406.7,66.7,-1)],T=[(188,271,1),(188,392.5,-1)]),
'para_sup':dict(T=[(250,285,1),(250,379,-1)],K=[(258.7,137.5,1)],J=[(352.5,67.5,1),(610,64,-1)]),
'faro_ext':dict(Q=[(592.9,69.3,1),(748.6,69.3,-1)],K=[(161,206,1),(395.5,249,-1)],J=[(430,209,1),(802,210,-1)],S=[(477.7,141.7,1)],P=[(139,74,-1)],L=[(143.7,258,-1)],F=[(71.7,174,1),(440,101.7,-1)],T=[(142,262,1),(142,400.5,-1)]),
'faro_inf':dict(Q=[(613.6,89.5,1),(728.6,89.5,-1)],J=[(535,260,1)],K=[(172.5,239.5,1),(340,274.5,-1)],F=[(130,204,1),(396.7,150.7,-1)]),
'parr_sup':dict(Q=[(624,85,1),(718,85,-1)],J=[(557.5,244,1),(769,242,-1)],K=[(184.5,232.5,1),(320.5,262,-1)],F=[(154,181.7,1),(368.3,141.7,-1)]),
'parr_inf':dict(Q=[(645,121.4,1),(696.4,121.4,-1)],J=[(610,335,1),(732.5,335,-1)],K=[(205,301,1),(285,311,-1)]),
'logo':dict(Q=[(671,90,0)],J=[(670,262.5,0)],K=[(247.5,260,0)],F=[(264,179,0)]),
'tajo':dict(Q=[(606,110,1),(735.5,110,-1)],J=[(512.5,312.5,1),(800,305,-1)],K=[(155.5,269.5,1),(342.5,309,-1)],F=[(126.7,256,1),(421.7,199,-1)]),
'niebla':dict(J=[(533.5,338.5,1),(789,331,-1)],K=[(160.5,286,1),(328,322,-1)],S=[(537.7,210,1)],L=[(83.7,304.5,-1)]),
'garra':dict(Q=[(606,121,1),(733.5,121,-1)],J=[(510,341.5,1)],K=[(341,326.7,-1)],S=[(530,212,1)],L=[(92.5,308.7,-1)],P=[(106.5,119,-1)],F=[(128,282.7,1),(430,221.7,-1)]),
'cal_p':dict(P=[(417.5,59,-1)],S=[(73.3,116.7,1)],B=[(216.7,125,1)],T=[(417,264.5,1),(417,399,-1)]),
'lun_inf':dict(R=[(612,289,-1),(729,289,1)],B=[(163,106,1)]),
'letra':dict(R=[(670.5,303,0)],B=[(95,124,0)]),
'tapa_c':dict(R=[(615,330,-1),(725,330,1)],B=[(128,181.7,1)]),
'aleron':dict(P=[(417,28,0)],S=[(82,72.7,0)]),
'arco_d':dict(P=[(163,82,-1)],S=[(440,151.7,1)]),
'arco_t':dict(P=[(402,80.5,-1)],S=[(95,145,1)],B=[(258,165,1)]),
'espejo':dict(Q=[(581.5,51.5,1),(760,51.5,-1)],T=[(232,243,1),(232,420,-1)],J=[(276.5,147.5,1),(739,142,-1)],K=[(182,168.7,1),(468,220,-1)],F=[(12.3,138,1),(472.3,46.7,-1)]),
'pta_m':dict(P=[(300,125,-1)],S=[(240.7,213.3,1)],B=[(384.3,235,1)]),
'pta_d':dict(P=[(206,127,-1)],S=[(379,217.7,1)]),
'nariz':dict(P=[(94,98,0)],T=[(94,330,0)]),
'cola':dict(P=[(455,97,0)],T=[(455.5,330,0)]),
}
RIN=dict(S=[(1,1,(408,474,181,247)),(-1,1,(61,126,179,244))],P=[(1,-1,(140.4,185,101,146)),(-1,-1,(378.6,423.6,101,146.4))],B=[(-1,1,(215,280.7,228.3,306)),(1,1,(492.7,520,194.7,245))],
 J=[(1,1,(365,384.5,272,392)),(-1,1,(112.5,156,253.5,368.5))],K=[(1,-1,(394.5,418,287.5,363)),(-1,-1,(476.5,491,270,339))],L=[(1,-1,(139.5,194.5,288,342.5)),(-1,-1,(374.5,410,290.5,334.5))])
N=list(O); V=list(WH); nv=7*len(V); RK=list(RIN); h=np.pi/2
P0=dict(dlo_rb=(.76,-1.02,1.0),dlo_tras=(.70,-1.05,1.12),dlo_del=(.78,.83,.93),dlo_med=(.76,-.2,.98),man_t=(.86,-.79,.80),man_d=(.86,0,.79),para_inf=(.65,1.0,1.),para_sup=(.52,.35,1.36),faro_ext=(.75,1.5,.83),faro_inf=(.58,1.85,.66),parr_sup=(.47,1.95,.70),parr_inf=(.26,2.03,.33),logo=(0,2.05,.65),tajo=(.65,1.9,.45),niebla=(.62,1.95,.38),garra=(.65,1.86,.36),cal_p=(.72,-1.45,.98),lun_inf=(.58,-1.6,1.05),letra=(0,-1.85,.95),tapa_c=(.55,-1.9,.67),aleron=(0,-1.42,1.32),arco_d=(.86,1.27,.75),arco_t=(.86,-1.27,.76),espejo=(.98,.60,1.06),pta_m=(.86,-.18,.29),pta_d=(.86,.8,.27),nariz=(0,2.095,.58),cola=(0,-1.96,.6))
L=np.log
def c0(f,az,el,d,ro=0): return (L(f),az,el,ro,L(d),0,0)
C0=dict(S=c0(1500,h,.03,11),B=c0(560,2.45,.12,5.5),J=c0(1500,.62,.12,8),K=c0(1500,-.5,.25,17,-.2),L=c0(1500,-1.1,.12,16),F=c0(1500,.1,.12,8,.2),P=c0(1500,-h,.03,16),Q=c0(1900,0,.02,19),R=c0(1900,np.pi,.02,19),T=c0(1500,-h,1.55,16))
nr=len(RK)
V0=np.r_[np.concatenate([C0[k] for k in V]),np.concatenate([P0[n] for n in N]),.83,.83,np.full(nr,.232),np.zeros(2*nr),0,0,0]
FP=dict(S=1500,B=560,J=2500,K=1500,L=700,F=1500,P=1500,Q=1900,R=1900,T=1500); FW=dict(S=2,B=2,J=30,K=15,L=2,F=15,P=1,Q=2,R=2,T=1)
a=np.linspace(0,2*h*2,40,endpoint=False)
def des(v):
    i=nv+3*len(N); return {k:v[7*j:7*j+7] for j,k in enumerate(V)},v[nv:i].reshape(-1,3),v[i:i+2],v[i+2:i+2+nr],v[i+2+nr:i+2+3*nr].reshape(-1,2),v[-3:]
def res(v,rep=False):
    C,P,xr,rr,dz,ex=des(v); e=[]; r={}; p=lambda n:P[N.index(n)]
    for i,n in enumerate(N):
        for k,obs in O[n].items():
            of=OF.get(k,(0,0)); w=dict(P=2,Q=2,R=2,T=2,S=1.5,J=.8).get(k,1)
            for u,vv,s in obs:
                q=proj(C[k],P[i]*[s,1,1],*WH[k])[0]+of-[u,vv]; e+=list(q*w); r.setdefault(n,{}).setdefault(k,[]).append(round(float(np.hypot(*q)),1))
        if 0 in [o[2] for ob in O[n].values() for o in ob]: e.append(P[i][0]*50)
    for j,k in enumerate(RK):
        of=np.array(OF.get(k,(0,0)))
        for d,s,b in RIN[k]:
            t=0 if d>0 else 1; st=dict(J=ex[0],B=ex[1],K=ex[2]).get(k,0) if d>0 else 0
            X=np.array([s*xr[t],d*1.27,.312+dz[j,t]]); q=proj(C[k],np.c_[-np.sin(st)*np.cos(a)*rr[j],np.cos(st)*np.cos(a)*rr[j],np.sin(a)*rr[j]]+X,*WH[k])+of
            w=1 if k in'PS' else .5; e+=[w*(q[:,0].min()-b[0]),w*(q[:,0].max()-b[1]),w*(q[:,1].min()-b[2]),w*(q[:,1].max()-b[3])]
    D=(v[:nv]-V0[:nv]).reshape(-1,7); S=lambda k:C[k]
    e+=list(dz[RK.index('S')]*400)+list(dz.ravel()*8)+list((rr-.232)*60)+list((xr-.835)*60)+list(ex*4)
    e+=[(p('nariz')[1]-2.095)*300,(p('cola')[1]+1.96)*300,(p('espejo')[0]-.98)*200,(p('man_t')[0]-.865)*40,(p('man_d')[0]-.865)*40,(p('arco_d')[0]-.87)*200,(p('arco_t')[0]-.87)*200]
    for j,k in enumerate(V): e+=[(v[7*j]-L(FP[k]))*FW[k],v[7*j+3]*(2 if k in'KFLB' else 20)]
    e+=[(S('P')[2]-.015)*400,(S('Q')[2]-.02)*60,(S('R')[2]-.02)*60,(S('T')[2]-1.55)*60,(S('Q')[1])*150,(S('R')[1]-np.pi)*150,(S('P')[1]+h)*150,(S('T')[1]+h)*60,(S('S')[1]-h)*10,(S('S')[2]-.03)*400]
    return r if rep else np.array(e)
def resuelve(v0,it=250,res=None):
    res=res or globals()['res']
    # jacobiano por grupos: las columnas que no comparten residuos se perturban a la vez
    from scipy.optimize._numdiff import group_columns, approx_derivative
    from scipy.sparse import csr_matrix
    rng=np.random.default_rng(1); m=0
    for _ in range(2): m=m|(np.abs(approx_derivative(res,v0+rng.normal(0,1e-3,len(v0)),method='2-point'))>1e-9)
    sp=csr_matrix(m); g=group_columns(sp); print('grupos',g.max()+1,'de',len(v0),flush=True)
    jac=lambda v:approx_derivative(res,v,method='2-point',sparsity=(sp,g)).toarray()
    return least_squares(res,v0,jac=jac,loss='soft_l1',f_scale=2,x_scale='jac',max_nfev=it,ftol=1e-6)
def arranca():
    # 1) puntos solo con plano + costado (triangulación);  2) cada foto sola, varias salidas;  luego todo junto
    global O,RIN
    O0,R0=O,RIN; fijas='PQRTS'; O={n:{k:v for k,v in ob.items() if k in fijas} for n,ob in O.items()}; RIN={k:(R0[k] if k in fijas else []) for k in R0}
    v=V0.copy(); base=res
    prior=np.r_[np.zeros(nv),np.full(3*len(N),1.)]
    f=lambda w:np.r_[base(w),(w[nv:nv+3*len(N)]-V0[nv:nv+3*len(N)])*6]
    from scipy.optimize import least_squares as ls
    v=resuelve(v,25,f).x; O,RIN=O0,R0
    C,P,*_=des(v)
    for k,az0 in dict(B=2.45,J=.62,K=-.5,L=-1.1,F=.1).items():
        if k in fijas: continue
        X=[];Y=[]
        for i,n in enumerate(N):
            for u,w,s in O[n].get(k,[]): X.append(P[i]*[s,1,1]); Y.append((u,w))
        X=np.array(X); Y=np.array(Y); best=None
        for ff in(600,1200,2200):
            for ro in((-.2,0,.2) if k in'KFL' else (0,)):
                for el in(.08,.25):
                    d=ff*4/(np.ptp(Y[:,0])+60); q0=np.r_[L(ff),az0,el,ro,L(d),0,0]
                    o=ls(lambda q:np.r_[(proj(q,X,*WH[k])-Y).ravel(),(q[0]-L(FP[k]))*FW[k]*2],q0,loss='soft_l1',f_scale=4,max_nfev=40)
                    if best is None or o.cost<best.cost: best=o
        print(k,'sola',round(best.cost),np.degrees(best.x[1:4]).round(1),'f %.0f d %.1f'%tuple(np.exp(best.x[[0,4]])),flush=True)
        j=V.index(k); v[7*j:7*j+7]=best.x; V0[7*j:7*j+7]=best.x
    return v
if __name__=='__main__':
    import sys
    if len(sys.argv)>1: v0=np.load('v208.npy'); o=resuelve(v0,120)
    else: o=resuelve(arranca())
    np.save('v208.npy',o.x); C,P,xr,rr,dz,ex=des(o.x); r=res(o.x,True); print('costo',round(o.cost,1),o.nfev,'giro',np.degrees(ex).round(1),'x rin',xr.round(3),dict(zip(RK,rr.round(3))),dict(zip(RK,dz.round(3).tolist())))
    for k in V: f,_,c=cam(C[k]); print(k,'f=%.0f'%f,c.round(2),'az %.1f el %.1f ro %.1f'%tuple(np.degrees(C[k][1:4])))
    for n,p in zip(N,P): print('%-9s x=%.3f y=%.3f z=%.3f'%(n,*p),r[n])
    json.dump({k:list(map(float,C[k])) for k in V},open('cam208.json','w')); json.dump(dict(dz=dict(zip(RK,dz.tolist()))),open('dz208.json','w'))
