// Súbito Imperio: los 11 carros formados y el 12 ocupando el lugar que estaba vacío en «¿Qué carro agregamos?»   (GAME=<index.html de la 27.12-C>)
const C=['lince','r1','lanza','r2','fiera','rayo','lino','centella','coloso','saeta','coyote'],M=[[2204,-1.8],[2196,1.8],[2196,-1.8],[2188,1.8],[2188,-1.8],[2180,1.8],[2180,-1.8],[2172,1.8],[2172,-1.8],[2164,1.8],[2164,-1.8]];
const par=Object.fromEntries(C.map((c,i)=>[c,M[i]])),b={t0:0,foco:'subito',par:{...par,subito:[2204,1.8]}};
module.exports={
lugar:{...b,n:60,tag:[],cam:{suave:1,fija:[[2213.5,2211.5],[.2,.9],[2.6,1.5]],mira:[[2201.5,2203],[.9,1.7],.6],fov:.8}},
frente:{...b,n:60,tag:[],cam:{suave:1,fija:[[2210.5,2210],[4.6,3.4],[1.1,.9]],mira:[2203.6,1.8,.55],fov:.72}},
};
