// El próximo carro: los 11 carros formados y un lugar vacío al frente
const C=['lince','r1','lanza','r2','fiera','rayo','lino','centella','coloso','saeta','coyote'],M=[[2204,-1.8],[2196,1.8],[2196,-1.8],[2188,1.8],[2188,-1.8],[2180,1.8],[2180,-1.8],[2172,1.8],[2172,-1.8],[2164,1.8],[2164,-1.8]];
const par=Object.fromEntries(C.map((c,i)=>[c,M[i]])),b={t0:0,foco:'r2',par,hueco:[2204,1.8]};
module.exports={
fila:{...b,n:95,tag:C,tz:.95,cam:{suave:1,fija:[[2171,2219.5],0,[3.4,12]],mira:[[2158,2198],0,.3],fov:.92}},
hueco:{...b,n:95,tag:['lince','r1','lanza'],tz:1.1,cam:{suave:1,fija:[[2214.5,2212],[.4,1.5],[5.2,3.6]],mira:[[2201.5,2203],[.6,1.7],.3],fov:.85}},
};
