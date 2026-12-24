# Pintura de la trompa, el pontón delantero y los laterales. Vista desde afuera.
import logos as LG
W='#f4f5f5';K='#101216';C='#1fa9dc';R='#f0452a';Y='#fac412';N='#1c2f9c';P='#c9ced4'
N711='<g transform="scale(.60 1)">'+LG.tx('711',0,0,100,'Kanit','#0e0f12')+'</g>'
def svg(n,w,h,c): open(f'tex/{n}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}"><defs><linearGradient id="pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfcfc"/><stop offset=".6" stop-color="#cfd4d9"/><stop offset="1" stop-color="#7d848c"/></linearGradient><linearGradient id="ng" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#15171b"/><stop offset="1" stop-color="#3a3f46"/></linearGradient></defs>'+''.join(c)+'</svg>')
def suav(P,n=10):
    from base import curva; return [tuple(q) for q in curva(P,True,n)]
# --- trompa: s -1..1 (izquierda del kart a la derecha del lienzo), w 0 labio .. 1 orilla de arriba
def trompa(w=4096,h=1024):
    o=[f'<rect width="{w}" height="{h}" fill="{W}"/>']
    def pol(pts,c,g=1,st='',lados=(1,-1)):
        for s in lados: o.append('<polygon points="'+' '.join(f'{(.5-s*a/2)*w:.1f},{(1-b)*h:.1f}' for a,b in pts)+f'" fill="{c}" {st}/>')
    ln=f'stroke="{K}" stroke-width="9" stroke-linejoin="round"'
    pol(suav([(.395,0),(.42,.10),(.47,.22),(.545,.30)])+[(.50,.36),(.555,.40),(.60,.62),(.635,1),(1,1),(1,0)],K)
    pol([(1,0),(1,.40)]+suav([(1,.40),(.88,.24),(.72,.10),(.56,.0)]),N)
    pol(suav([(1,.78),(.90,.52),(.77,.27),(.64,.10),(.53,.045)])+suav([(.50,.015),(.60,.02),(.72,.10),(.88,.24),(1,.42)]),C)
    pol([(.505,.33),(.60,.27),(.70,.33),(.735,.98),(.655,1),(.615,.62)],C)
    pol([(.655,1),(.72,1),(.735,.80),(.70,.66),(.655,.78)],'url(#pl)'); pol([(.665,.27),(.735,.25),(.80,.52),(.785,.90),(.735,.86),(.70,.42)],R)
    pol([(.79,.50),(.835,.55),(.875,.74),(.855,.98),(.80,.98)],'url(#pl)')
    for s in(1,-1):
        X=lambda a:(.5-s*a/2)*w
        o.append(LG.pon(LG.ovalo_azul(),X(.922),(1-.80)*h,250,210,-s*8)); o.append(LG.pon(LG.equipo(),X(.905),(1-.27)*h,330,250,-s*10))
        for a in(.60,.68): o.append(f'<rect x="{X(a)-26}" y="{(1-.075)*h-9}" width="52" height="18" rx="8" fill="#e8ebee"/>')
    o.append(LG.pon(LG.tx('ERA_KARTING_México',0,0,60,'Russo','#1b1d21')+'<g fill="none" stroke="#1b1d21" stroke-width="6"><rect x="-66" y="-46" width="50" height="50" rx="13"/><path d="M-28 -34 H-52 M-30 -21 H-52 M-28 -8 H-52"/></g>',w/2,(1-.205)*h,840,110))
    # raspones de uso
    import random; random.seed(4)
    for i in range(46):
        x=w/2+random.gauss(60,150); y=(1-.24)*h+random.gauss(0,62); o.append(f'<path d="M{x:.0f} {y:.0f} q{random.gauss(20,30):.0f} {random.gauss(0,18):.0f} {random.gauss(50,40):.0f} {random.gauss(8,18):.0f}" stroke="#565b62" stroke-opacity="{random.uniform(.08,.34):.2f}" stroke-width="{random.uniform(1,5):.1f}" fill="none"/>')
    svg('trompa',w,h,o)
# --- pontón: u -1..1, t 0 abajo .. 1 arriba
def ponton(w=2048,h=4096):
    o=[f'<rect width="{w}" height="{h}" fill="{W}"/>']; XY=lambda u,t:((.5-u/2)*w,(1-t)*h)
    def pol(pts,c,st='',lados=(1,-1)):
        for s in lados: o.append('<polygon points="'+' '.join('%.1f,%.1f'%XY(s*a,b) for a,b in pts)+f'" fill="{c}" {st}/>')
    # media luna negra de los costados
    pol(suav([(1.02,.12),(.93,.16),(.80,.235),(.70,.30),(.74,.37),(.84,.44),(.93,.52),(1.02,.565)]),K)
    # rojo, negro y azul junto al volante
    pol([(1.02,.60),(1.02,.79)]+suav([(1.02,.79),(.90,.745),(.76,.66),(.60,.575),(.56,.555)])+suav([(.56,.545),(.74,.545),(.90,.575),(1.02,.60)]),R)
    pol(suav([(1.02,.835),(.90,.775),(.74,.67),(.58,.575)])+suav([(.60,.570),(.76,.655),(.90,.74),(1.02,.79)]),K)
    pol(suav([(1.02,.835),(.92,.785),(.80,.71),(.70,.645)])+[(.60,.665),(.52,.72)]+suav([(.52,.72),(.70,.735),(.86,.79),(1.02,.895)]),C)
    pol(suav([(1.02,.895),(.86,.79),(.70,.735)])+suav([(.70,.742),(.84,.805),(.93,.86),(1.02,.93)]),K)
    # placa amarilla
    z=[(0,.520),(.10,.507),(.20,.522),(.30,.510),(.42,.530),(.56,.548),(.66,.60),(.80,.668),(.66,.672),(.58,.695),(.74,.745),(.50,.742),(.30,.765),(0,.775)]
    pol(z+[(-a,b) for a,b in z[::-1]],Y,lados=(1,)); 
    x,y=XY(0,.645); o.append(LG.pon(N711,x,y,1000,820))
    x,y=XY(.12,.528); o.append(LG.pon(LG.tx('ERA KART',0,0,30,'Russo','#8a6a10'),x,y,250,40))
    pol([(.07,.835),(.40,.822),(.46,.90),(.10,.925)],N); 
    for s in(1,-1): o.append('<path d="M%.0f %.0f L%.0f %.0f" stroke="#b9bfc6" stroke-width="10"/>'%(*XY(s*.03,.80),*XY(s*.03,.96)))
    # calcomanías: la lectura sigue el costado
    A=lambda h,u,t,a,b,r:o.append(LG.pon(h,*XY(u,t),a,b,r))
    A(LG.relampo(),.80,.475,540,190,62); A(LG.nopalub(),.62,.385,440,160,55); A(LG.garrazo(),-.77,.492,520,170,-60); A(LG.gravazul(),-.60,.385,320,240,-38)
    A('<rect width="230" height="58" fill="#17191d"/>'+LG.tx('ERA RACING PARTS',12,38,20,'Russo','#e9ebee'),-.10,.232,330,90,0)
    A(LG.equipo(),0,.135,1130,470,0)
    svg('ponton',w,h,o)
# --- laterales: y (adelante a la izquierda en el lado izquierdo) y arco v
def lateral(lado,w=3072,h=1408):
    # u 0 atrás .. 1 adelante; v 0 abajo .. 1 arriba (dobla hacia dentro desde .72)
    o=[f'<rect width="{w}" height="{h}" fill="{W}"/>']; X=lambda u:(u if lado>0 else 1-u)*w; Yy=lambda v:(1-v)*h
    pol=lambda pts,c,st='':o.append('<polygon points="'+' '.join(f'{X(a):.1f},{Yy(b):.1f}' for a,b in pts)+f'" fill="{c}" {st}/>')
    b=lambda P:[(x,.575+(y-.64)*.93) for x,y in P]
    pol(b([(.30,.70),(.40,.655),(.90,.64),(.95,.70),(.95,.84),(.90,1.0),(.30,1.0)]),K); pol([(0,.86),(.31,.86),(.31,1),(0,1)],N)
    pol(b([(.355,.93),(.395,.735),(.565,.70),(.545,.93)]),C); pol(b([(.575,.90),(.60,.70),(.77,.675),(.735,.80),(.66,.92)]),R); 
    pol(suav([(.30,.055),(.46,.075),(.66,.055),(.80,.03)])+[(.80,0),(.24,0),(.26,.17)],K); pol([(.262,.165),(.29,.02),(.56,.0),(.60,.045),(.49,.115)],R)
    pl=[(-.01,.02),(.215,.02),(.275,.36),(.205,.86),(-.01,.86)]; pol([(-.01,-.02),(.232,-.02),(.298,.36),(.222,.90),(-.01,.90)],K); pol([(-.01,0),(.225,0),(.288,.36),(.215,.88),(-.01,.88)],N); pol(pl,Y)
    o.append(LG.pon(N711,X(.115),Yy(.42),w*.205,h*1.0)); o.append(LG.pon(LG.equipo(),X(.575),Yy(.315),w*.25,h*.37))
    o.append(LG.pon(LG.tx('ERA Karting México',0,0,40,'Kanit','#e8ebee'),X(.80),Yy(.70),w*.12,h*.05))
    svg('lat_'+('d' if lado>0 else 'i'),w,h,o)
def varios():
    svg('placa',512,448,[f'<rect width="512" height="448" rx="46" fill="{Y}"/>',LG.pon(N711,256,224,430,560)])
    svg('pantalla',512,300,['<rect width="512" height="300" fill="#7fe9dc"/>',LG.tx('711',24,70,58,'Orb','#0c3a38'),LG.tx('10350',300,70,44,'Orb','#0c3a38'),LG.tx('58.42',90,190,92,'Orb','#0c3a38'),LG.tx('BEST 58.17',90,262,46,'Orb','#0c3a38')])
    svg('panal',512,512,['<rect width="512" height="512" fill="#0c0d0e"/>']+[f'<rect x="{x}" width="5" height="512" fill="#5b5f63"/>' for x in range(0,512,26)]+[f'<path d="M0 {y} '+' '.join(f'l13 {6 if i%2 else -6}' for i in range(40))+'" stroke="#2f3235" stroke-width="3" fill="none"/>' for y in range(0,512,11)])
    svg('iame',512,128,[LG.pon(LG.tx('ERA',0,0,60,'Aud','#7d8186'),256,64,330,90)])
if __name__=='__main__':
    trompa();ponton();lateral(1);lateral(-1);varios()
