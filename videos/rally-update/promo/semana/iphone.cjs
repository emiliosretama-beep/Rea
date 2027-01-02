// Marco de iPhone (sin logo) para poner dentro la interfaz grabada con graba_ui.cjs. node iphone.cjs <carpeta>  -> iphone.png (marco e isla, pantalla transparente) y iphone_sombra.png
// Medidas en puntos: pantalla 393x852 con esquinas de 55, bisel de 12 y canto de titanio de 5. Se dibuja a 3x; la pantalla empieza en (57,57) puntos del lienzo de 507x966.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:507,height:966},deviceScaleFactor:3});const O=process.argv[2];
const boton=(x,y,h)=>`<div style="position:absolute;left:${x}px;top:${y}px;width:5px;height:${h}px;border-radius:2px;background:linear-gradient(90deg,#4b4a47,#a19d95 50%,#5c5a56)"></div>`;
await p.setContent(`<body style="margin:0;background:transparent">${boton(37.5,215,32)}${boton(37.5,272,62)}${boton(37.5,350,62)}${boton(464.5,292,98)}
<svg width="507" height="966" style="position:absolute;left:0;top:0"><defs><linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8d4cb"/><stop offset=".18" stop-color="#8f8b83"/><stop offset=".5" stop-color="#b9b5ac"/><stop offset=".82" stop-color="#77746d"/><stop offset="1" stop-color="#cbc7be"/></linearGradient>
<mask id="m"><rect width="507" height="966" fill="#fff"/><rect x="57" y="57" width="393" height="852" rx="55" fill="#000"/></mask></defs>
<g mask="url(#m)"><rect x="40" y="40" width="427" height="886" rx="72" fill="url(#t)"/><rect x="42" y="42" width="423" height="882" rx="70" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"/><rect x="44.5" y="44.5" width="418" height="877" rx="67.5" fill="#050506"/></g>
<rect x="190.5" y="68" width="126" height="37" rx="18.5" fill="#000"/><circle cx="298" cy="86.5" r="6" fill="#0b0d16"/><circle cx="298" cy="86.5" r="2.4" fill="#1c2440"/></svg></body>`);
await p.screenshot({path:O+'/iphone.png',omitBackground:true});await b.close();})();
