// Carrera con ventaja. t0 = segundo de carrera (0 = sale el Titán). Meta en el m 2261.8.
const Q=['lino','r2','coloso','r1'],M=2261.8;
module.exports={
par:{t0:0,n:225,foco:'r2',tag:Q,tz:1.25,pre:{lino:'LINO +17 s',r2:'NOPAL +8 s',coloso:'COLOSO +3 s',r1:'TITÁN: 0'},par:{lino:[2206,-1.75],r2:[2206,1.75],coloso:[2197.2,-1.75],r1:[2197.2,1.75]},cam:{fija:[2217.5,0,8.2,.8],mira:[2201.6,0,.2]}},
h1:{t0:92.3,n:100,foco:'coloso',tag:Q,cam:{via:[-15,0,6,16]}},
h2:{t0:95.3,n:66,foco:'lino',cam:{via:[11,.3,1.6,-12]}},
s_lino:{t0:-16.95,n:95,foco:'lino',tag:Q,cam:{fija:[31,3.2,1.1,.95]}},
s_r2:{t0:-7.9,n:90,foco:'r2',tag:Q,cam:{fija:[33,-3.2,1.0,.95]}},
s_col:{t0:-2.9,n:50,foco:'coloso',tag:Q,cam:{fija:[31,3.0,1.0,.9]}},
s_r1a:{t0:-1.95,n:65,foco:'r1',tag:Q,cam:{at:[-6.2,-5],la:[2.2,1.6],al:.9,ade:.4,fov:.85}},
s_r1b:{t0:-.1,n:100,foco:'r1',tag:Q,cam:{at:[5.6,6.6],la:[-1.8,-1],al:1.5,ade:5,fov:1.0}},
p1:{t0:28.6,n:40,foco:'r1',tag:Q,cam:{at:7.4,la:2.2,al:2.4,ade:9}},
p2:{t0:55.5,n:40,foco:'r1',tag:Q,cam:{at:7.4,la:-2.2,al:2.6,ade:9}},
p3:{t0:74.5,n:40,foco:'r1',tag:Q,cam:{via:[-14,0,5,16]}},
r_a:{t0:80.3,n:50,foco:'r1',tag:Q,cam:{at:10.5,la:1.2,al:3.2,ade:7,fov:1.05}},
r_b:{t0:86.9,n:70,foco:'coloso',tag:Q,cam:{via:[13.5,.5,2.1,-8],fov:1.05}},
f1:{t0:93.95,n:105,foco:'coloso',tag:Q,cam:{via:[-15,0,5.6,15],fov:1.08}},
f2:{t0:94.95,n:85,foco:'lino',tag:['lino','r2'],cam:{via:[[13,8.5],.2,1.5,-10],fov:[.95,.8]}},
m1:{t0:97.47,n:80,vel:.1,foco:'r2',tag:Q,cam:{fija:[M+9.5,-.3,2.0,.85],mira:[M-3,0,.9]}},
m2:{t0:97.47,n:80,vel:.1,foco:'r2',tag:Q,cam:{fija:[M-1,0,11,.95],mira:[M+.4,0,0]}},
t1:{t0:97.62,n:75,vel:.2,foco:'r1',tag:['r1'],cam:{at:[-7.5,-6],la:[2.6,1.8],al:1.1,ade:.4,fov:.85}},
t2:{t0:61,n:110,foco:'r1',cam:{at:[-6.4,-5.6],la:[2.6,1.4],al:1.0,ade:.6,fov:.9}},
g1:{t0:94.6,n:90,foco:'lino',cam:{via:[13,-.4,3.4,-12]}},
};
