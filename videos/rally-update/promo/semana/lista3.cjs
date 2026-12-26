// Horquilla con la voz 4: las mismas cámaras de lista.cjs, pero a velocidad real (q 4) y más largas para que ninguna se estire ni se congele
const PT={season:'primavera'},MAL="(i,m,c)=>m>512?({...i,gas:1,brake:0,hand:0}):i",FIJA={fija:[556,9,2.2,1.0],mira:[538,0,.6]},b={st:'portugal',car:'r2',q:4,o:PT};
module.exports={
'h_ent':{...b,m0:425,n:95,ver:['pace'],cab:1},
'h_rapido':{...b,m0:462,n:45,cam:{at:[6.4,5.2],la:[.6,-.6],al:1.0,fov:.95,ade:4},manos:MAL},
'h_mal':{...b,m0:492,n:85,cam:FIJA,manos:MAL,cada:"f=>{if(S.hits&&!window.HH){window.HH=1;setTimeout(()=>{throw Error('GOLPE en el cuadro '+f)})}}"},
'h_freno':{...b,m0:470,n:90,cam:{at:[4.6,4.0],la:[-1.6,-1.2],al:.75,fov:.85,ade:1.5}},
'h_arriba':{...b,m0:528,n:75,cam:{fija:[560,4.5,10.5,.8],mira:[553,-.5,0]}},
'h_mano':{...b,m0:536,n:80,cam:{at:[1.8,2.8],la:[-3.6,-3.2],al:.8,fov:.9,ade:-.4}},
'h_gas':{...b,m0:558,n:75,cam:{at:[-5.6,-5],la:[2,-1.4],al:.8,fov:.85,ade:.3}},
'h_bien':{...b,m0:490,n:130,cam:FIJA},
};
