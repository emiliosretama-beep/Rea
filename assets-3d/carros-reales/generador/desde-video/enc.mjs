// foto | modelo | encimado, por cada cámara resuelta: node enc.mjs puma [glb]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright'); import { readFileSync, writeFileSync } from 'node:fs'; import { execSync } from 'node:child_process';
const K=process.argv[2],G=process.argv[3]||K+'_blanco.glb',T='node_modules/three';
const cams=JSON.parse(execSync(`python3 -c "
import json,importlib,numpy as np
from cam import cam
M=importlib.import_module('m_${K}'); c=json.load(open('cam_${K}.json'))['cams']; r={}
for k,p in c.items(): f,R,C=cam(np.array(p)); W,H=M.FOTOS[k].get('wh',(1280,720)); r[k]=dict(f=float(f),R=R.tolist(),C=C.tolist(),W=W,H=H,img=M.FOTOS[k]['f'])
print(json.dumps(r))"`).toString());
const html=`<canvas></canvas><script type=importmap>{"imports":{"three":"http://x/build/three.module.js","three/addons/":"http://x/examples/jsm/"}}</script><script type=module>
import * as THREE from 'three';import{GLTFLoader}from'three/addons/loaders/GLTFLoader.js';import{RoomEnvironment}from'three/addons/environments/RoomEnvironment.js';
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});r.toneMapping=THREE.ACESFilmicToneMapping;const sc=new THREE.Scene();sc.environment=new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(),.03).texture;sc.environmentIntensity=.35;const l=new THREE.DirectionalLight(0xffffff,1.9);l.position.set(3,8,-4);sc.add(l);const g=await new GLTFLoader().loadAsync('http://x/m.glb');sc.add(g.scene);const v=a=>new THREE.Vector3(a[0],a[2],-a[1]);
window.go=async(cams,imgs)=>{const o={};const w=760;for(const k in cams){const c=cams[k],h=Math.round(w*c.H/c.W);r.setSize(w,h);r.setClearColor(0x9aa3ad,1);const q=new THREE.PerspectiveCamera(2*Math.atan(c.H/2/c.f)*180/Math.PI,c.W/c.H,.1,90);const m=new THREE.Matrix4();m.makeBasis(v(c.R[0]),v(c.R[1]).negate(),v(c.R[2]).negate());q.quaternion.setFromRotationMatrix(m);q.position.copy(v(c.C));r.render(sc,q);const cv=document.createElement('canvas');cv.width=w*3;cv.height=h;const x=cv.getContext('2d');const im=new Image();im.src=imgs[k];await im.decode();x.drawImage(im,0,0,w,h);x.drawImage(r.domElement,w,0);x.drawImage(im,w*2,0,w,h);x.globalAlpha=.5;x.drawImage(r.domElement,w*2,0);o[k]=cv.toDataURL('image/jpeg',.9);}return o;};window.ok=1</script>`;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('pageerror',e=>console.log(String(e)));
await p.route('http://x/**',r=>{const u=new URL(r.request().url()).pathname;if(u=='/')return r.fulfill({contentType:'text/html',body:html});return r.fulfill({body:readFileSync(u=='/m.glb'?G:T+u),contentType:u.endsWith('.js')?'text/javascript':'application/octet-stream'});});
await p.goto('http://x/');await p.waitForFunction('window.ok');const im={};for(const k in cams)im[k]='data:image/jpeg;base64,'+readFileSync(cams[k].img).toString('base64');const o=await p.evaluate(([c,i])=>go(c,i),[cams,im]);for(const k in o)writeFileSync(`e_${K}_${k}.jpg`,Buffer.from(o[k].split(',')[1],'base64'));await b.close();
