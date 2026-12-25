#!/usr/bin/env python3
"""Lista de fotos de la carpeta de Instagram. python3 fotos.py fotos.json && node foto.cjs fotos.json raw 4 3   (escala 4 = 2160 px de ancho)"""
import json,sys
c=dict;J=[]
def t(id,st,car,m,cams,w=540,h=720,lib=None,**k): J.append(c(id=id,st=st,car=car,m=m,w=w,h=h,cams=[c(n='',e=e,t=g,f=f,**({'lib':lib} if lib is not None else {})) for e,g,f in cams],**k))
VR=c(season='verano',rev=True);V=c(season='verano');I=c(season='invierno');N=c(season='invierno',night=True,rev=True);P=c(season='primavera');O=c(season='otono')
A=lambda f=1.05,y=1.7,x=3.2:([5.4,x,.6],[0,0,y],f); B=lambda f=1.05,y=1.7:A(f,y,-3.2)
# Grecia
t('gr-ruinas','grecia','r2',1555,[([3.2,6.3,.7],[0,-1.1,2.1],1.1)],o=VR,mud=.25,lib=0,capas=1)
t('gr-horq','grecia','r1',300,[B(1.1,2.0)],o=V,mud=.3,capas=1)
t('gr-salto','grecia','lanza',1664,[([5.4,3.4,-.2],[.2,0,1.6],1.08)],o=VR,mud=.15,capas=1)
t('gr-mina','grecia','r2',1350,[B(1.08,1.9)],o=VR,mud=.35,lib=2,capas=1)
t('gr-pueblo','grecia','lino',860,[A(1.1,2.1)],o=VR,mud=.15,capas=1)
# lo demás
t('mc-noche','montecarlo','r1',900,[([-6.2,-1.6,1.5],[6,0,2.2],1.2)],o=N,ren=90,capas=1)
t('lodo','portugal','r2',1000,[A(1.05,1.8)],o=P,mud=1,lib=0,capas=1)
t('dano','finlandia','r2',1500,[B(1.05,1.8)],o=V,mud=0,destroza=1,lib=0,capas=1)
t('aire','suecia','lanza',838,[([5.2,3.0,-.5],[.2,0,1.6],1.08)],o=I,mud=0,capas=1)
# los seis países del campeonato, en franja
Z=lambda f=.5,y=.9,s=1:[([7.4,5.0*s,1.3],[0,0,y],f)]
t('p-mc','montecarlo','lanza',1420,Z(),540,220,o=I); t('p-se','suecia','r2',1130,Z(),540,220,o=I,mud=.1,lib=2); t('p-pt','portugal','r1',1000,Z(),540,220,o=P,mud=.3)
t('p-fi','finlandia','lino',1500,Z(s=-1),540,220,o=V,mud=.2); t('p-gr','grecia','r2',1575,[([6.4,4.6,1.0],[0,-.6,1.5],.8)],540,220,o=VR,mud=.3,lib=0); t('p-es','vallserena','rayo',900,Z(s=-1),540,220,o=O,lib=1)
# los once carros, para recortar
for k in ('r1','lince','r2','lanza','fiera','lino','rayo','centella','coloso','saeta','coyote'): t('c-'+k,'suecia',k,1130,[([5.6,3.4,1.25],[0,0,.62],.62)],360,220,o=I,mud=0,capas=1,**({'lib':0} if k=='r2' else {}))
# portadas de reel (9:16)
t('r-dano','portugal','r2',1000,[([5.4,3.0,.6],[0,0,1.6],1.25)],540,960,o=P,mud=0,destroza=1,lib=0,capas=1)
t('r-1983','montecarlo','centella',1420,[([5.6,3.4,.7],[0,0,1.8],1.25)],540,960,o=I,mud=0,capas=1)
json.dump(J,open(sys.argv[1],'w')); print(len(J),'fotos')
