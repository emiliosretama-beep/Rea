import sys,os; from base import *
TX=lambda n:os.path.abspath(f'tex/{n}.png')
def mats():
    pl=dict(rug=.28,coat=.8); 
    for n,t in(('trompa','trompa'),('ponton','ponton'),('lat_d','lat_d'),('lat_i','lat_i'),('placa711','placa')): mat(n,img=TX(t),**pl)
    mat('blanco',(.80,.81,.80),.34,coat=.3); mat('plastico',(.013,.014,.015),.42); mat('llanta',(.011,.011,.012),.62); mat('banda',(.016,.016,.016),.86); mat('oro',(.55,.33,.10),.24,1); mat('oro_osc',(.24,.14,.05),.35,1); mat('acero',(.62,.63,.65),.22,1); mat('cromado',(.80,.81,.83),.08,1); mat('aluminio',(.70,.71,.72),.38,1); mat('fundido',(.46,.47,.48),.48,1); mat('chasis',(.72,.075,.02),.3,coat=.5); mat('barra',(.16,.165,.17),.35,.8); mat('cobre',(.55,.22,.12),.35,1); mat('naranja',(.90,.10,.015),.35); mat('rojo',(.62,.02,.015),.3,coat=.4); mat('azul',(.01,.05,.42),.35); mat('tanque',(.78,.74,.64),.35,coat=.2); mat('asiento',(.33,.34,.34),.45); mat('ante',(.014,.014,.015),.97); mat('cuero',(.70,.69,.66),.6); mat('carbono',(.02,.021,.023),.22,coat=1); mat('cinta',(.50,.515,.53),.42,.45); mat('verde',(.02,.55,.10),.5); mat('panal',img=TX('panal'),rug=.45,metal=.6); mat('marca_rad',img=TX('iame'),rug=.4,metal=.7); mat('pantalla',img=TX('pantalla'),rug=.2,emi=1.4); mat('lente',(.01,.012,.02),.05,coat=1); mat('silenc',(.03,.031,.034),.2,.9); mat('led',(.9,.03,.02),.3,emi=2)
def piel(nom,G,m,uv=None,gr=.003,nivel=1,off=-1,borde=None,inv=False):
    V,F=malla(G,inv=inv); o=obj(nom,V,F,m,uv=None if uv is None else np.asarray(uv).reshape(-1,2)); 
    if borde: o.data.materials.append(MATS[borde])
    mod(o,'SOLIDIFY',thickness=gr,offset=off,**(dict(material_offset_rim=1,material_offset=1) if borde else {})); 
    if nivel: subd(o,nivel)
    return aplica(o)
def rueda(x,y,r,w,nom,del_):
    s=1 if x>0 else -1; h=w/2; ri=.0665; a=lambda q:[(s*u,v) for u,v in q]
    c=.022 if del_ else .026; O=[]
    p=[(h*.80,ri),(h*.93,ri+.004),(h*.985,ri+.013),(h,ri+(r-ri)*.42),(h*.985,ri+(r-ri)*.68),(h*.94,r-c*.62),(h*.875,r-c*.24),(h*.78,r-c*.05),(h*.6,r)]
    q=[(-u,v) for u,v in p]; P=p+[(0,r+.001)]+q[::-1]; e=len(p)
    t=spl(np.arange(len(P)),P,k='p')(np.linspace(0,len(P)-1,(len(P)-1)*3+1)); ca=[1 if v>r-c*.42 else 0 for _,v in t]
    O.append(torno('llanta',a(t),'llanta',lados=96,mats=['llanta','banda'],caras=ca))
    d=.62*h if del_ else -.10*h     # fondo del rin, desde afuera
    f=[(h*.86,ri+.0005),(h*.90,ri+.0035),(h*.93,ri+.0025),(h*.925,ri-.0015),(h*.82,ri-.006),(h*.78,.0555),(h*.55,.0525),(d*.55 if del_ else d,.050),(d*.5 if del_ else d-.004,.040),(d*.5 if del_ else d-.006,.028)]
    O.append(torno('rin',a(f),'oro',lados=72,mats=['oro','oro_osc'],caras=[0]*5+[1 if not del_ else 0]*4)); O.append(torno('rin_dentro',a([(-h*.86,ri),(-h*.92,ri+.002),(-h*.90,ri-.006),(-h*.6,.054),(f[-3][0],.049)]),'oro_osc',lados=64))
    b=f[-1][0]
    if del_:
        O.append(torno('maza',a([(b-.03,.033),(b+.004,.033),(b+.008,.029),(b+.022,.024),(b+.026,.018),(b+.026,.009),(b+.022,.009),(b+.022,0)]),'oro',lados=40)); O.append(torno('tuerca',a([(b+.02,.0095),(b+.036,.0095),(b+.038,.007),(b+.038,0)]),'acero',lados=6,liso=False))
        for i in range(3):
            g=2*math.pi*i/3+.5; O.append(torno('perno',a([(b,.0065),(b+.012,.0065),(b+.013,.004),(b+.013,0)]),'acero',lados=6,liso=False,c=(0,.040*math.cos(g),.040*math.sin(g)))); O.append(caja('lobulo',(s*(b+.002),.034*math.cos(g),.034*math.sin(g)),(.010,.026,.018),'oro',.005,rot=R('X',math.degrees(g))))
    else:
        O.append(torno('eje_punta',a([(b-.02,.025),(b+.030,.025),(b+.031,.021),(b+.0,.021),(b,0)]),'acero',lados=40)); O.append(torno('maza',a([(b-.05,.036),(b+.003,.036),(b+.005,.033),(b+.005,.025)]),'oro_osc',lados=40))
        for i in range(3):
            g=2*math.pi*i/3; O.append(torno('perno',a([(b,.0065),(b+.010,.0065),(b+.011,.004),(b+.011,0)]),'acero',lados=6,liso=False,c=(0,.043*math.cos(g),.043*math.sin(g))))
    for i in range(3):
        g=2*math.pi*i/3+1.1; O.append(torno('perno_borde',a([(h*.80,.003),(h*.835,.003),(h*.84,0)]),'acero',lados=8,c=(0,.0605*math.cos(g),.0605*math.sin(g))))
    e=D.objects.new(nom,None); bpy.context.scene.collection.objects.link(e)
    for o in O: o.parent=e
    e.location=(x,y,r); return e
def trompa_():
    s=[0,.10,.22,.36,.46,.58,.72,.86,1]
    lab=[(0,1.232),(.075,1.230),(.17,1.219),(.285,1.186),(.37,1.142),(.465,1.066),(.555,.955),(.612,.835),(.632,.722)]
    top=[(0,1.015,.250),(.07,1.012,.249),(.155,1.002,.238),(.255,.985,.188),(.325,.965,.140),(.405,.925,.117),(.490,.862,.145),(.555,.790,.192),(.585,.722,.212)]
    fl=[spl(s,[q[i] for q in lab],k='p') for i in(0,1)]; ft=[spl(s,[q[i] for q in top],k='p') for i in(0,1,2)]
    n=61; S_=np.linspace(-1,1,2*n-1); w=np.array([0,.06,.13,.22,.33,.45,.58,.70,.82,.91,1]); G=[];U=[]
    for q in S_:
        a=abs(q); g=1 if q>=0 else -1; L=np.array([fl[0](a),fl[1](a),.036]); T_=np.array([ft[0](a),ft[1](a),ft[2](a)]); fila=[]
        for k in w:
            # cara vertical abajo, pliegue y subida al borde de arriba
            z0=.100*(1-a**3*.0); f=np.interp(k,[0,.13,.30,1],[0,.012,.075,1]); h=np.interp(k,[0,.13,.30,.62,1],[0,.36,.62,.80,1]) if a<.4 else None
            zf=np.interp(k,[0,.13,.30,1],[.036,.066,.104,ft[2](a)]); ze=.036+(ft[2](a)-.036)*k**(.92); m=np.clip((a-.40)/.35,0,1); m=m*m*(3-2*m); z=zf*(1-m)+ze*m
            fe=k*(.55+.45*k); f=f*(1-m)+fe*m; p=L+(T_-L)*f; p[2]=z; p[:2]+=(np.array([.012,.010]) if a>.5 else np.array([0,.0]))*math.sin(math.pi*k)*m
            fila.append([g*p[0],p[1],p[2]]); 
        G.append(fila); U.append([(.5-q/2,k) for k in w])
    # labio de abajo que regresa y borde superior redondeado
    G=np.array(G); a0=G[:,0]-(0,.055,0.006); a0[:,0]*=.93; b1=G[:,-1]+np.stack([-.012*np.sign(G[:,-1,0])*(abs(S_)>.5),np.full(len(S_),-.016),np.full(len(S_),-.012)],1); G=np.concatenate([a0[:,None],G,b1[:,None]],1); U=np.array(U); U=np.concatenate([U[:,:1]*[1,0],U,U[:,-1:]],1)
    o=piel('trompa',G,'trompa',U,.0035,1,-1,'blanco',inv=True); 
    # rejillas/ojales y soporte
    for g in(1,-1): tubo('soporte_trompa',[(g*.16,.70,.085),(g*.17,.95,.085),(g*.19,1.12,.085)],.010,'cromado',suave=True)
    tubo('soporte_trompa',[(-.20,1.12,.085),(.20,1.12,.085)],.010,'cromado'); return o
def ponton_():
    t=[0,.05,.13,.27,.42,.56,.70,.84,.94,1]
    C=[(1.128,.205),(1.121,.238),(1.098,.292),(1.032,.382),(.944,.455),(.846,.512),(.735,.556),(.615,.587),(.530,.601),(.488,.603)]
    H=[.060,.118,.150,.157,.151,.152,.163,.170,.168,.160]
    E=[(1.128,.200),(1.112,.222),(1.080,.250),(1.004,.300),(.915,.352),(.818,.392),(.705,.420),(.585,.447),(.505,.478),(.472,.505)]
    fc=[spl(t,[q[i] for q in C],k='c') for i in(0,1)]; fe=[spl(t,[q[i] for q in E],k='p') for i in(0,1)]; fh=spl(t,H,k='p')
    T_=np.linspace(0,1,130); Uu=np.linspace(-1,1,81); G=[];UV=[]
    for q in T_:
        fila=[]
        for u in Uu:
            a=abs(u); c=np.array([fc[0](q),fc[1](q)]); e=np.array([fe[0](q),fe[1](q)]); ang=a*math.pi/2; x=fh(q)*math.sin(ang)**.92; d=1-math.cos(ang)**.95; p=c+(e-c)*d
            y,z=p
            # nervaduras bajo la placa, placa realzada y tapa con costillas
            k=np.exp(-((q-.445)/.055)**2) if q<.445 else float(q<.525)*np.clip((.530-q)/.02,0,1); r=0
            for cx in(.10,.29,.47): r+=np.exp(-((a-cx-.35*(q-.45))/.050)**4)
            z+=.0085*k*r; 
            if .525<q<.77: z+=.0035*np.clip((q-.525)/.010,0,1)*np.clip((.77-q)/.010,0,1)*np.clip((.70-a)/.05,0,1)
            if q>.79: z+=.0035*np.exp(-((a-.27)/.17)**6)*np.clip((q-.79)/.02,0,1)*np.clip((.965-q)/.02,0,1)
            fila.append((math.copysign(x,u),y,z)); UV.append((.5-u/2,q))
        G.append(fila)
    o=piel('ponton',G,'ponton',UV,.003,0,-1,'blanco')
    for g in(1,-1): torno('perno_ponton',[(-.004,.007),(.003,.007),(.005,.004),(.005,0)],'cromado','x',16,(g*.166,.565,.452),rot=Vector((g,0,.35)).to_track_quat('X','Z').to_matrix())
    torno('perno_ponton',[(-.004,.008),(.003,.008),(.005,.005),(.005,0)],'cromado','x',16,(0,1.075,.340),rot=Vector((0,.6,.8)).to_track_quat('X','Z').to_matrix())
    for g in(1,-1):   # tirantes cromados
        tubo('tirante',[(g*.075,.585,.545),(g*.10,.70,.33),(g*.12,.80,.12)],.0085,'cromado',suave=False,lados=20); caja('abrazadera',(g*.08,.60,.515),(.03,.03,.022),'plastico',.005)
    return o
def lateral_(g):
    y0,y1=-.352,.292; n=64; Yn=y0+(y1-y0)*np.linspace(0,1,n); 
    # sección exterior: (fracción de alto, entrante)
    sec=[(0,.045),(0.0,.018),(.05,.003),(.16,0),(.34,.0),(.52,.003),(.70,.009),(.84,.018),(.935,.034),(.985,.062),(1.0,.095),(1.0,.150)]; Ls=np.r_[0,np.cumsum([math.hypot((b[0]-a[0])*.185,b[1]-a[1]) for a,b in zip(sec,sec[1:])])]; Ls/=Ls[-1]; f=spl(Ls,sec); vs=np.linspace(0,1,34); G=[];U=[]
    for y in Yn:
        d=max(0,(y-(y1-.095))/.095); e=math.sqrt(max(0,1-d**2.4)); xo=np.interp(y,[y0,y0+.18,y1],[.672,.655,.618]); zc=.118; hh=.094; q=[]
        for v in vs:
            a,b=f(v); z=zc+(a*2-1)*hh*(.16+.84*e); x=xo-b-(1-e)*.075; q.append((g*x,y,z)); U.append(((y-y0)/(y1-y0) if g>0 else 1-(y-y0)/(y1-y0),v))
        G.append(q)
    piel(f'lateral{g}',G,'lat_d' if g>0 else 'lat_i',U,.0035,1,-1,'blanco',inv=g<0)
    for y in(-.24,.10): tubo('barra_lat',[(g*.30,y,.055),(g*.60,y,.075)],.010,'barra')
    tubo('barra_lat',[(g*.585,-.28,.085),(g*.585,.20,.085)],.010,'barra')
def arma():
    mats()
    rueda(.548,.525,.128,.135,'rueda_DD',1); rueda(-.548,.525,.128,.135,'rueda_DI',1); rueda(.592,-.525,.139,.213,'rueda_TD',0); rueda(-.592,-.525,.139,.213,'rueda_TI',0)
    trompa_(); ponton_(); lateral_(1); lateral_(-1)
    # defensa trasera de plástico, con canal, tornillos y placa
    n=60; xs=np.linspace(-.69,.69,n); sec=[(-.715,.075),(-.715,.176),(-.728,.190),(-.812,.190),(-.826,.178),(-.826,.160),(-.812,.152),(-.812,.110),(-.826,.102),(-.826,.080),(-.812,.066),(-.728,.066)]; G=[]
    for x in xs:
        a=abs(x)/.69; e=math.sqrt(max(0,1-max(0,(a-.93)/.07)**2)); k=.045*a**4; G.append([(x,(y+.77)*(.35+.65*e)-.77+k,(z-.128)*(.75+.25*e)+.128) for y,z in sec])
    V,F=malla(G,cv=True); m=len(sec); F+= [tuple(range(m)),tuple(range(n*m-1,(n-1)*m-1,-1))]; o=obj('defensa_tras',V,F,'plastico'); mod(o,'BEVEL',width=.003,segments=3,limit_method='ANGLE',angle_limit=.6); suave(aplica(o),35)
    for x in(-.60,-.55,-.36,-.33,-.16,.16,.33,.36,.55,.60): torno('perno_def',[(-.004,.0085),(.003,.0085),(.0045,.006),(.0045,.003),(.002,0)],'aluminio','x',18,(x,-.812+.045*(abs(x)/.69)**4,.131),rot=R('Z',-90))
    pw,ph=.205,.178; q=[]; 
    for cx,cz,a in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for t in np.linspace(0,90,8): q.append((cx*(pw/2-.018)+.018*math.cos(math.radians(a+t)),cz*(ph/2-.018)+.018*math.sin(math.radians(a+t))))
    o=obj('placa_tras',[(x,-.836,z+.132) for x,z in q],[tuple(range(len(q)))],'placa711',uv=[(x/pw+.5,z/ph+.5) for x,z in q]); mod(o,'SOLIDIFY',thickness=.003,offset=-1); aplica(o)
    for g in(1,-1): tubo('barra_def',[(g*.30,-.55,.075),(g*.30,-.70,.10),(g*.30,-.75,.125)],.014,'barra')
    # chasis y piso
    for g in(1,-1):
        tubo('larguero',[(g*.15,.78,.055),(g*.20,.62,.052),(g*.32,.45,.048),(g*.335,.10,.046),(g*.33,-.30,.046),(g*.30,-.60,.055)],.015,'chasis'); tubo('mangueta',[(g*.31,.50,.052),(g*.40,.525,.10),(g*.45,.525,.128)],.015,'chasis')
        torno('perno_rey',[(-.040,.012),(.040,.012),(.042,0)],'acero','z',20,(g*.455,.525,.128)); torno('eje_del',[(0,.0085),(.09*g,.0085)],'acero','x',20,(g*.46,.525,.128)); caja('brazo_dir',(g*.435,.465,.105),(.018,.12,.012),'aluminio',.004); tubo('barra_dir',[(g*.435,.42,.110),(g*.05,.445,.118)],.007,'aluminio',lados=14)
    for y,x in((.78,.15),(.40,.325),(-.02,.335),(-.45,.31)): tubo('travesano',[(-x,y,.050),(x,y,.050)],.014,'chasis')
    o=obj('charola',[(-.14,.90,.030),(.14,.90,.030),(.32,.45,.030),(.32,-.02,.030),(-.32,-.02,.030),(-.32,.45,.030)],[(0,5,4,3,2,1)],'aluminio',liso=False); mod(o,'SOLIDIFY',thickness=.003); aplica(o)
    torno('eje_tras',[(-.56,0),(-.56,.025),(.56,.025),(.56,0)],'acero','x',40,(0,-.525,.139)); 
    for x in(-.30,.02,.30): torno('rodamiento',[(-.016,.026),(-.016,.044),(.016,.044),(.016,.026)],'aluminio','x',40,(x,-.525,.139)); caja('porta_rod',(x,-.515,.092),(.030,.10,.07),'fundido',.006)
    torno('disco',[(-.005,.045),(-.005,.095),(.005,.095),(.005,.045)],'acero','x',60,(-.15,-.525,.139)); caja('mordaza',(-.15,-.445,.165),(.058,.07,.055),'rojo',.012)
    torno('corona',[(-.0025,.03),(-.0025,.092),(.0025,.092),(.0025,.03)],'oro','x',72,(.19,-.525,.139)); 
    # asiento de fibra
    kk=np.linspace(0,1,40); C_=curva([(0,.245,.128),(0,.12,.072),(0,-.02,.062),(0,-.13,.090),(0,-.215,.185),(0,-.265,.310),(0,-.300,.435)],True,8); C_=np.stack([np.interp(kk,np.linspace(0,1,len(C_)),C_[:,i]) for i in range(3)],1); T_=np.gradient(C_,axis=0); T_/=np.linalg.norm(T_,axis=1)[:,None]; N_=np.stack([0*T_[:,0],-T_[:,2],T_[:,1]],1)*-1; G=[]
    al=np.interp(kk,[0,.15,.4,.6,.8,.93,1],[.055,.085,.145,.200,.175,.10,.035]); an=np.interp(kk,[0,.2,.5,.75,1],[.165,.180,.190,.187,.165])
    for i in range(40):
        q=[]
        for u in np.linspace(-1,1,33): a=abs(u); q.append(C_[i]+np.array([math.copysign(an[i]*math.sin(min(a*1.25,1)*math.pi/2)**.9 +max(0,a-.8)*.05,u),0,0])-N_[i]*al[i]*(a**3.0))
        G.append(q)
    G=np.array(G); piel('asiento',G,'asiento',None,.006,1,1)
    # tanque con tapa
    q=[(.245,.16),(.30,.215),(.40,.262),(.50,.270),(.60,.235),(.665,.15),(.66,.075),(.30,.075)]; sec=curva([(y,z) for y,z in q],True,6,True); G=[]
    for x in np.linspace(-1,1,31): e=(1-abs(x)**4.5)**(1/2.6); c=sec.mean(0); G.append([(x*.135,*(c+(p-c)*(.30+.70*e))) for p in sec])
    V,F=malla(G,cv=True); m=len(sec); obj('tanque',V,F+[tuple(range(m)),tuple(range(31*m-1,30*m-1,-1))],'tanque'); 
    torno('tapa',[(0,.036),(.016,.036),(.020,.032),(.020,.0)],'rojo','z',32,(-.045,.455,.262)); torno('cuello',[(0,.029),(.03,.029)],'plastico','z',28,(-.045,.455,.245))
    # columna y volante
    ce=np.array([0,.365,.487]); eje=np.array([0,.25,-.145]); eje/=np.linalg.norm(eje); dn=-eje; up=np.array([0,-dn[2],dn[1]])*1.; up=up if up[2]>0 else -up; ex=np.array([1,0,0.])
    tubo('columna',[ce+eje*.02,(0,.76,.125)],.010,'aluminio',suave=False,lados=24); tubo('columna_sop',[(-.09,.62,.06),(-.03,.60,.335),(.03,.60,.335),(.09,.62,.06)],.010,'cromado'); 
    Q=lambda r,a,b=0:ce+ex*r*math.sin(a)+up*r*math.cos(a)+dn*b
    def rim(a0,a1,m,r=.0155,n=40):
        P=[]; 
        for a in np.linspace(a0,a1,n):
            c=math.cos(a); rr=.150; p=Q(rr,a); lim=.112
            if c*rr>lim: p=ce+ex*rr*math.sin(a)+up*(lim+(c*rr-lim)*.35)
            P.append(p)
        return tubo('aro',P,r,m,20,False)
    V_=[rim(math.radians(28),math.radians(142),'ante'),rim(math.radians(-142),math.radians(-28),'ante'),rim(math.radians(-29),math.radians(29),'cuero',.0158),rim(math.radians(141),math.radians(219),'cuero',.0158)]
    RM=Matrix((ex,up,dn)).transposed(); 
    for a in(80,-80,180):
        t=math.radians(a); V_.append(caja('rayo',tuple(Q(.082,t,-.014)),(.030,.120,.0045),'rojo' if a!=180 else 'plastico',.002,rot=RM@Matrix.Rotation(-t,3,'Z')))
        for k in(-.007,.007): V_.append(caja('rayo_ranura',tuple(Q(.085,t,-.0112)+ex*k*math.cos(t)-up*k*math.sin(t)),(.0035,.072,.0012),'plastico',.0005,rot=RM@Matrix.Rotation(-t,3,'Z')))
    V_.append(torno('maza_vol',[(-.035,.024),(-.012,.034),(-.004,.034),(0,.028),(0,0)],'plastico','x',36,tuple(ce),rot=Vector(dn).to_track_quat('X','Z').to_matrix()))
    ct=Q(.052,0,.020); V_.append(caja('tablero',tuple(ct),(.142,.092,.026),'plastico',.011,rot=RM)); 
    pn=lambda a,b,c:tuple(ct+ex*a+up*b+dn*c); V_.append(obj('pantalla',[pn(-.050,-.016,.0138),(pn(.050,-.016,.0138)),pn(.050,.036,.0138),pn(-.050,.036,.0138)],[(0,1,2,3)],'pantalla',uv=[(0,0),(1,0),(1,1),(0,1)]))
    for a in(-.045,-.015,.015,.045): V_.append(caja('boton',pn(a,-.030,.0135),(.016,.009,.004),'fundido',.002,rot=RM))
    e=D.objects.new('volante',None); bpy.context.scene.collection.objects.link(e)
    for o in V_: o.parent=e
    # pedales
    for g in(1,-1): tubo('pedal',[(g*.10,.80,.055),(g*.125,.84,.12),(g*.13,.885,.205),(g*.175,.888,.212)],.0075,'cromado'); tubo('pedal_apoyo',[(g*.10,.888,.205),(g*.185,.888,.205)],.0075,'cromado')
    tubo('talon',[(-.20,.79,.085),(-.10,.775,.055),(.10,.775,.055),(.20,.79,.085)],.009,'oro')
    # radiador con cinta, a la izquierda
    az=math.radians(47); nr=Vector((-math.sin(az),math.cos(az),0)); la=Vector((-math.cos(az),-math.sin(az),0)); ti=math.radians(31); ar=(Vector((0,0,1))*math.cos(ti)-nr*math.sin(ti)); nr=(nr*math.cos(ti)+Vector((0,0,1))*math.sin(ti)); M=Matrix((la,ar,nr)).transposed(); c0=Vector((-.385,-.115,.325)); P=lambda a,b,c:tuple(c0+la*a+ar*b+nr*c)
    caja('rad_nucleo',P(0,0,0),(.205,.240,.034),'plastico',.002,rot=M)
    for g in(1,-1): obj('rad_panal',[P(-.1025,-.12,g*.0175),P(.1025,-.12,g*.0175),P(.1025,.12,g*.0175),P(-.1025,.12,g*.0175)],[(0,1,2,3) if g>0 else (3,2,1,0)],'panal',uv=[(0,0),(2.4,0),(2.4,2.8),(0,2.8)])
    caja('rad_tanque',P(0,.140,0),(.245,.040,.048),'aluminio',.010,rot=M); caja('rad_tanque',P(0,-.138,0),(.245,.036,.048),'aluminio',.010,rot=M)
    for g in(1,-1): caja('rad_lado',P(g*.112,0,0),(.020,.262,.046),'aluminio',.004,rot=M)
    obj('rad_marca',[P(.108,-.07,.0236),P(.120,-.07,.0236),P(.120,.07,.0236),P(.108,.07,.0236)],[(0,1,2,3)],'marca_rad',uv=[(0,0),(0,1),(1,1),(1,0)])
    caja('cinta',P(-.004,.075,0),(.236,.055,.0475),'cinta',.003,rot=M); caja('cinta',P(-.058,-.068,0),(.120,.034,.0365),'cinta',.002,rot=M); torno('tapon_rad',[(0,.016),(.014,.016),(.018,.012),(.018,0)],'plastico','z',24,P(.075,.158,0))
    caja('camara',P(-.01,.203,.004),(.062,.046,.030),'plastico',.006,rot=M@R('Y',8)); torno('lente',[(0,.014),(.006,.014),(.007,.011),(.007,0)],'lente','x',28,P(-.026,.208,.020),rot=nr.to_track_quat('X','Z').to_matrix()); caja('camara_base',P(0,.170,0),(.028,.022,.022),'plastico',.004,rot=M); tubo('cincho',[P(.03,.165,.026),P(.012,.178,.010),P(.03,.165,-.024)],.004,'verde',10); caja('led',P(.022,.217,.0195),(.005,.003,.001),'led',0,rot=M)
    tubo('manguera_azul',[P(.02,-.155,-.01),(-.30,-.23,.24),(-.10,-.335,.315),(.12,-.335,.34),(.285,-.27,.405)],.0135,'azul'); tubo('manguera_azul',[P(-.06,.145,-.03),(-.24,-.31,.40),(.05,-.34,.375),(.27,-.24,.435)],.0135,'azul')
    for g in(1,-1): tubo('soporte_rad',[P(g*.06,-.155,0),(-.36+g*.05,-.10,.055)],.008,'barra')
    # motor, a la derecha: cárter, cilindro con aletas, culata, bujía, carburador, caja de aire
    x,y=.345,-.165
    caja('carter',(x-.005,y,.125),(.125,.165,.135),'fundido',.026); caja('carter_base',(x-.01,y,.060),(.10,.23,.020),'aluminio',.005); caja('carter_cuello',(x,y,.200),(.110,.120,.030),'fundido',.014)
    # tapa del clutch, negra y ranurada, hacia afuera
    tc=lambda p,m,n,c=(0,0,0),**k:torno(n,p,m,'x',56,(x+.055+c[0],y+.012+c[1],.137+c[2]),**k)
    tc([(0,.080),(.026,.080),(.036,.073),(.040,.062),(.040,.030),(.036,.026),(.030,.026)],'plastico','tapa_clutch'); tc([(.028,.027),(.0285,0)],'acero','clutch_centro'); tc([(.028,.009),(.044,.009),(.045,0)],'acero','clutch_eje')
    for k in range(14): g=2*math.pi*k/14; caja('ranura',(x+.0945,y+.012+.050*math.cos(g),.137+.050*math.sin(g)),(.0025,.026,.0062),'llanta',.001,rot=R('X',math.degrees(g)))
    for k in range(5): g=2*math.pi*k/5+.4; torno('perno_tapa',[(0,.0055),(.006,.0055),(.007,0)],'acero','x',6,(x+.078,y+.012+.081*math.cos(g),.137+.081*math.sin(g)),liso=False)
    torno('marcha',[(-.055,.0),(-.055,.026),(.045,.026),(.050,.020),(.050,0)],'plastico','y',32,(x-.055,y+.115,.105))
    # cilindro cuadrado con aletas verticales, culata y tornillos negros
    caja('cilindro',(x,y,.268),(.094,.100,.125),'aluminio',.024); torno('brida',[(.206,.0),(.206,.062),(.216,.062),(.216,0)],'aluminio','z',48,(x,y,0))
    for q in np.linspace(-.042,.042,9):
        caja('aleta_m',(x+q,y-.053,.300),(.0042,.020,.150),'aluminio',.0018); caja('aleta_m',(x+q,y+.052,.322),(.0042,.018,.105),'aluminio',.0018)
    for q in np.linspace(-.040,.040,8): caja('aleta_m',(x-.049,y+q,.300),(.018,.0042,.150),'aluminio',.0018)
    caja('culata',(x,y,.352),(.118,.124,.042),'aluminio',.017); caja('culata_t',(x,y,.378),(.092,.098,.022),'aluminio',.010); caja('rotulo_m',(x+.055,y+.004,.292),(.012,.100,.030),'aluminio',.004,rot=R('X',10))
    txt=D.curves.new('t','FONT'); txt.body='ERA'; txt.size=.030; txt.extrude=.0015; txt.align_x='CENTER'; txt.align_y='CENTER'; o=D.objects.new('letras_motor',txt); bpy.context.scene.collection.objects.link(o); o.rotation_euler=(math.radians(90),0,math.radians(90)); o.location=(x+.0625,y+.004,.292); bpy.context.view_layer.update(); me=D.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(o.matrix_world); D.objects.remove(o); me.materials.clear(); me.materials.append(MATS['acero']); o=D.objects.new('letras_motor',me); bpy.context.scene.collection.objects.link(o)
    for a,b in((.040,.043),(-.040,.043),(.040,-.043),(-.040,-.043)): torno('perno_cul',[(.36,.0085),(.384,.0085),(.386,.006),(.386,.003),(.382,0)],'plastico','z',16,(x+a,y+b,0))
    torno('bujia',[(.385,.013),(.400,.013),(.402,.0095),(.436,.009),(.439,0)],'plastico','z',20,(x,y,0)); torno('salida_agua',[(0,.013),(.03,.013),(.034,.016),(.040,.016)],'azul','x',24,(x-.095,y+.02,.372))
    tubo('cable_bujia',[(x,y,.435),(x-.01,y-.03,.470),(x-.07,y-.10,.43),(x-.10,y-.13,.33),(x-.08,y-.10,.16)],.0045,'plastico',10); caja('bobina',(x-.095,y-.115,.33),(.03,.055,.04),'plastico',.006)
    caja('junta_carb',(x,y+.088,.185),(.066,.004,.050),'cobre',.001); torno('carb',[(0,.022),(.03,.026),(.034,.034),(.075,.034),(.079,.026),(.10,.026)],'plastico','y',32,(x,y+.088,.190)); caja('carb_cuerpo',(x,y+.142,.190),(.070,.052,.068),'plastico',.010); torno('aguja_carb',[(0,.006),(.028,.006),(.03,.004),(.03,0)],'oro','z',14,(x+.018,y+.145,.222)); tubo('gasolina',[(x-.02,y+.145,.225),(x-.10,y+.20,.26),(.13,.20,.15),(.05,.34,.12)],.0038,'cinta',10)
    # caja de admisión grande con dos trompetas
    caja('caja_aire',(x+.002,y+.285,.225),(.140,.205,.120),'plastico',.034); caja('caja_aire_t',(x+.002,y+.262,.272),(.120,.130,.060),'plastico',.026)
    for g in(-.032,.032): torno('trompeta',[(-.02,.022),(.050,.022),(.066,.029),(.070,.030),(.070,.025),(.03,.017),(.0,.017)],'plastico','x',28,(x+.002+g,y+.350,.262),rot=Vector((0,.62,.78)).to_track_quat('X','Z').to_matrix())
    # escape: panza que sale del cilindro, da la vuelta y termina en el bote con abrazaderas
    tubo('panza',[(x,y-.062,.255),(x+.004,y-.115,.262),(x-.004,y-.180,.300),(x-.050,y-.232,.335),(x-.130,y-.258,.350),(x-.215,y-.268,.350),(x-.265,y-.273,.349)],[.024,.027,.040,.058,.068,.066,.050,.036],'silenc',36,n=10)
    A=np.array([.110,-.437,.349]); B_=np.array([-.250,-.462,.345]); v=B_-A; torno('escape',[(-.03,.034),(-.004,.036),(.0,.050),(.004,.054),(.055,.054),(.056,.058),(.070,.058),(.071,.054),(.150,.054),(.151,.058),(.165,.058),(.166,.054),(.262,.054),(.268,.050),(.270,.026),(.300,.024),(.302,.019),(.285,.0)],'silenc','x',64,tuple(A),rot=Vector(v).to_track_quat('X','Z').to_matrix())
    for x_ in(.06,-.08): tubo('sop_escape',[(x_,-.45,.30),(x_+.02,-.47,.20),(x_+.03,-.46,.07)],.008,'barra')
    for g in(.03,-.03):
        P=[(x-.02+g+.004*math.sin(k*1.9),y-.075-k*.0045,.262+.004*math.cos(k*1.9)) for k in range(14)]; tubo('resorte',P,.0014,'acero',6)
    # mangueras naranjas y tirantes del asiento
    tubo('manguera_nar',[(-.04,.455,.285),(-.10,.42,.36),(-.085,.50,.43),(-.03,.56,.42),(.03,.545,.33),(.05,.47,.27)],.0065,'naranja'); tubo('manguera_nar',[(-.055,.45,.285),(-.13,.46,.34),(-.12,.53,.40),(-.06,.57,.40)],.0065,'naranja'); caja('grapa_nar',(-.055,.545,.385),(.045,.055,.035),'naranja',.010); caja('grapa_nar',(.05,.545,.36),(.03,.05,.045),'naranja',.010)
    tubo('manguera_roja',[(-.28,-.02,.19),(-.31,-.10,.24),(-.27,-.20,.20)],.012,'rojo'); 
    for g in(1,-1): tubo('tirante_asiento',[(g*.19,-.20,.27),(g*.25,-.36,.17),(g*.29,-.44,.075)],.009,'acero'); tubo('tirante_asiento',[(g*.19,-.20,.25),(g*.30,-.05,.05)],.009,'acero'); torno('perno_asiento',[(0,.018),(.004,.018),(.005,.008),(.010,.008),(.010,0)] if g>0 else [(0,.018),(-.004,.018),(-.005,.008),(-.010,.008),(-.010,0)],'acero','x',24,(g*.195,-.195,.26))
    caja('protector_cadena',(.19,-.40,.215),(.030,.24,.10),'plastico',.012); 
if __name__=='__main__':
    limpia(); arma(); estudio(900,560,12,fondo=(.42,.45,.5))
    V={'1':((-1.9,3.1,.95),(-.05,.22,.27),58),'2':((-4.2,.05,.45),(0,.17,.28),70),'3':((4.0,1.1,.5),(0,.20,.28),64),'4':((-1.9,-2.9,1.0),(0,.15,.25),56),'5':((0,3.8,1.0),(0,.3,.26),80),'6':((.6,.3,4.2),(0,.17,0),56)}
    for k in(sys.argv[1] if len(sys.argv)>1 else '123456'): camara(*V[k]); foto(os.path.abspath(f'out/k{k}.png'))
