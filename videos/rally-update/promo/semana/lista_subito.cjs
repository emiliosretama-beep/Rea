// Súbito Imperio: los 11 carros y el lugar vacío, y luego el 12 en su sitio   (carrera.cjs con pista13.json = pista12 + subito; GAME=<index.html de la 27.12-C>)
const C=['lince','r1','lanza','r2','fiera','rayo','lino','centella','coloso','saeta','coyote'],M=[[2204,-1.8],[2196,1.8],[2196,-1.8],[2188,1.8],[2188,-1.8],[2180,1.8],[2180,-1.8],[2172,1.8],[2172,-1.8],[2164,1.8],[2164,-1.8]];
const par=Object.fromEntries(C.map((c,i)=>[c,M[i]])),v={t0:0,foco:'r2',alza:.25,par:{...par,subito:[1500,40]},hueco:[2204,1.8],tag:[]},b={t0:0,foco:'subito',alza:.25,par:{...par,subito:[2204,1.8]},tag:[]};
module.exports={
fila:{...v,n:66,cam:{suave:1,fija:[[2174,2212],0,[3.4,9]],mira:[[2160,2197],0,.3],fov:.92}},
hueco:{...v,n:240,cam:{suave:1,fija:[[2215.5,2210.5],[.3,1.6],[5.4,3.0]],mira:[[2200.5,2203],[.5,1.7],.3],fov:.85}},
lugar:{...b,n:80,cam:{suave:1,fija:[[2210.5,2212.5],[4.2,1.2],[1.0,1.7]],mira:[[2203.4,2202],[1.6,.9],.75],fov:.86}},
};
