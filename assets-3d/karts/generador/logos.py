# Marcas inventadas, dibujadas en el lugar de las reales
def tx(t,x,y,s,f,c,ex=''): return f'<text x="{x}" y="{y}" font-family="{f}" font-size="{s}" fill="{c}" {ex}>{t}</text>'
def pon(h,x,y,w,al,r=0): return f'<g data-caja="{x:.1f},{y:.1f},{w:.1f},{al:.1f},{r}">{h}</g>'
def ovalo_era(txt='ERA',sub='KARTING'):   # óvalo blanco con letras rojas (casco)
    return f'<ellipse cx="0" cy="0" rx="100" ry="62" fill="#fff" stroke="#1a1a1a" stroke-width="5"/>'+f'<text x="0" y="20" text-anchor="middle" font-family="Russo" font-size="68" fill="#d9232e" stroke="#1a1a1a" stroke-width="2.5">{txt}</text>'+f'<text x="0" y="44" text-anchor="middle" font-family="Russo" font-size="19" fill="#1a1a1a">{sub}</text>'
def equipo():   # óvalo verde y rojo del equipo
    return ('<ellipse cx="0" cy="0" rx="152" ry="72" fill="#fff"/><path d="M-52 -66 C-128 -56 -160 -8 -134 26 C-112 54 -66 66 -14 68 C-74 56 -112 36 -118 8 C-122 -22 -96 -50 -52 -66Z" fill="#17b24a"/>'
     '<path d="M52 -66 C128 -56 160 -8 134 26 C112 54 66 66 14 68 C74 56 112 36 118 8 C122 -22 96 -50 52 -66Z" fill="#ee3b2b"/>'
     +tx('E',-88,8,72,'Kanit','#16181c')+tx('R',-40,8,80,'Kanit','#ee3b2b')+tx('A',18,8,72,'Kanit','#16181c')+tx('Karting',-78,38,34,'Russo','#16181c')+'<rect x="-46" y="46" width="34" height="9" fill="#17b24a"/><rect x="26" y="46" width="34" height="9" fill="#ee3b2b"/>'+tx('MÉXICO',-9,55,10,'Russo','#16181c','textLength="32"'))
def ovalo_azul(): return '<ellipse cx="0" cy="0" rx="112" ry="62" fill="#e9f6fc"/><ellipse cx="0" cy="0" rx="106" ry="56" fill="#22a6da"/><g fill="#0d3f66"><path d="M-34 -14 v-24 l16 -6 v24z M-10 -20 v-24 l16 -4 v24z M14 -20 v-22 l16 2 v24z"/></g>'+'<text x="0" y="24" text-anchor="middle" font-family="Kanit" font-size="42" fill="#fff" stroke="#0d3f66" stroke-width="1.5">ERAGames</text>'
def relampo(a='#17191d'): return tx('RELAMPO',0,0,60,'Kanit',a)+f'<path d="M4 12 H150 l-6 8 H0z" fill="{a}"/>'
def garrazo(): return '<rect x="0" y="-44" width="52" height="46" fill="#d9232e"/>'+tx('G',8,-4,46,'Russo','#fff')+tx('ARRAZO',58,-2,52,'Russo','#17191d')+tx('LLANTAS',112,22,20,'Russo','#17191d')
def gravazul(): return '<rect x="0" y="0" width="180" height="58" fill="#8fc7e8"/><rect x="0" y="52" width="180" height="56" fill="#f0b4c3"/>'+tx('grava',22,46,56,'Russo','#fff')+tx('series',18,96,54,'Russo','#c23a55')
def nopalub(): return '<path d="M180 -48 C196 -28 204 -16 204 0 A24 24 0 0 1 156 0 C156 -16 164 -28 180 -48Z" fill="#d9232e"/>'+'<text x="0" y="14" font-family="Kanit" font-size="56" fill="#fff" stroke="#17191d" stroke-width="4" paint-order="stroke">nopalub</text>'
def frenazzo(c='#e9ebee'): return f'<rect x="-6" y="-52" width="190" height="7" fill="{c}"/><rect x="-6" y="10" width="190" height="7" fill="{c}"/>'+tx('ERA',22,0,52,'Kanit',c)+tx('G',120,0,52,'Kanit',c)
