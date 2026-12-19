import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { buildWorld, B, rng32, pathX, alt, SPEED, SEG, terrainH } from './world.js';

const W = 1920, H = 1080, DUR = 40, CRED = 37;
const params = new URLSearchParams(location.search);
const RENDER = params.has('render');

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.domElement.id = 'gl'; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, W / H, 0.5, 3200);

// colores linea (sRGB -> lineal via THREE.Color)
const cHor = new THREE.Color('#f0905e'), cMid = new THREE.Color('#d9507a'), cTop = new THREE.Color('#26337F'), cSun = new THREE.Color('#ffc27a'), cLow = new THREE.Color('#c4686a');
scene.fog = new THREE.Fog(cHor.clone().lerp(cMid, 0.12), 110, 560);
const SUN = new THREE.Vector3(-0.53, 0.11, -0.84).normalize();

const SKYGLSL = `
uniform vec3 uSun; uniform vec3 cHor; uniform vec3 cMid; uniform vec3 cTop; uniform vec3 cSun; uniform vec3 cLow;
vec3 skyColor(vec3 d){
  float e=d.y;
  vec3 c=mix(cHor,cMid,smoothstep(0.0,0.2,e));
  c=mix(c,cTop,smoothstep(0.14,0.7,e));
  c=mix(c,cLow,smoothstep(0.0,-0.2,e));
  float s=max(dot(d,uSun),0.0);
  c+=cSun*(pow(s,6.0)*0.22+pow(s,40.0)*0.5+pow(s,300.0)*1.6)*exp(-max(e,0.0)*3.0);
  c+=cSun*smoothstep(0.99935,0.99965,s)*7.0;
  return c;
}`;
const sunU = { uSun: { value: SUN }, cHor: { value: cHor }, cMid: { value: cMid }, cTop: { value: cTop }, cSun: { value: cSun }, cLow: { value: cLow } };

const sky = new THREE.Mesh(new THREE.SphereGeometry(2800, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: sunU,
  vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
  fragmentShader: SKYGLSL + 'varying vec3 vD; void main(){ gl_FragColor=vec4(skyColor(normalize(vD)),1.0);} ',
}));
sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

const water = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: Object.assign({ uT: { value: 0 }, uFog: { value: scene.fog.color }, cDeep: { value: new THREE.Color('#14205e') } }, sunU),
  vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: SKYGLSL + `
  varying vec3 vW; uniform float uT; uniform vec3 uFog; uniform vec3 cDeep;
  float h(vec2 p){ return sin(p.x*0.21+uT*0.9)*0.5+sin(p.y*0.17-uT*0.7+p.x*0.05)*0.5+sin((p.x+p.y)*0.11+uT*0.5)*0.6+sin(p.x*0.43-p.y*0.31+uT*1.3)*0.25; }
  void main(){
    vec2 q=vW.xz;
    float e=0.5; vec2 g=vec2(h(q+vec2(e,0.))-h(q-vec2(e,0.)),h(q+vec2(0.,e))-h(q-vec2(0.,e)));
    vec3 n=normalize(vec3(-g.x*0.55,1.0,-g.y*0.55));
    vec3 V=normalize(cameraPosition-vW); vec3 r=reflect(-V,n); r.y=abs(r.y);
    vec3 refl=skyColor(normalize(r));
    float f=pow(1.0-max(dot(n,V),0.0),2.5)*0.85+0.1;
    vec3 col=mix(cDeep*0.8,refl,f);
    float dist=length(vW-cameraPosition);
    col=mix(col,uFog,smoothstep(110.0,560.0,dist));
    gl_FragColor=vec4(col,1.0);
  }`,
}));
water.frustumCulled = false; scene.add(water);

// luces
const sunL = new THREE.DirectionalLight('#ff9a52', 3.6); sunL.position.copy(SUN).multiplyScalar(-1).multiplyScalar(-100); scene.add(sunL); scene.add(sunL.target);
const hemi = new THREE.HemisphereLight('#9a8ee0', '#7a4a5e', 1.9); scene.add(hemi);
const fill = new THREE.DirectionalLight('#ff6f9c', 0.9); scene.add(fill);

const world = buildWorld(scene);
scene.add(world.terrain, world.land, world.glow, world.clouds);

// ---------- aspas de molino ----------
const bladeGeo = (() => { const b = new B(); const k = new THREE.Color('#f1e8d6'), k2 = new THREE.Color('#7a5a3a'); for (let i = 0; i < 4; i++) { b.push(0, 0, 0, 0, 0, i * Math.PI / 2); b.box(0, 0.4, 0, 0.35, 8.5, 0.18, k2); b.box(0.9, 2, 0, 1.6, 6, 0.1, k); b.pop(); } return b.geo(); })();
const bladeMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, roughness: .9 });
const mills = world.mills.map(m => { const g = new THREE.Mesh(bladeGeo, bladeMat); g.position.set(m.x, m.y, m.z); g.scale.setScalar(m.sc); g.rotation.y = m.ry; scene.add(g); return { g, ph: m.ph }; });

// faro: haz giratorio
const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.62, 0.22), transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
const beams = new THREE.Group(); const bcone = new THREE.Mesh(new THREE.ConeGeometry(4, 150, 10, 1, true).translate(0, -85, 0).rotateZ(Math.PI / 2).rotateZ(Math.PI), beamMat);
bcone.rotation.set(0, 0, 0); beams.add(bcone); const bcone2 = bcone.clone(); bcone2.rotation.y = Math.PI; beams.add(bcone2);
beams.position.set(world.faro.x, world.faro.y, world.faro.z); scene.add(beams);

// globos aerostaticos
const balloons = [];
{
  const cols = [new THREE.Color('#F04E23'), new THREE.Color('#F5F3EE'), new THREE.Color('#26337F'), new THREE.Color('#e8b04a')];
  const pat = [[0, 1], [2, 1, 3, 1], [0, 2]];
  const spots = [[1010, 85, 54], [1090, 110, 62], [1240, 58, 48]];
  spots.forEach((s, bi) => {
    const g = new THREE.IcosahedronGeometry(7, 1).toNonIndexed(); const p = g.attributes.position; const col = [];
    g.scale(1, 1.25, 1);
    for (let f = 0; f < p.count; f += 3) { const cx = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, cz = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3; const a = Math.atan2(cz, cx); const k = cols[pat[bi][Math.floor((a + Math.PI) / (Math.PI * 2) * 8) % pat[bi].length]]; for (let v = 0; v < 3; v++) col.push(k.r, k.g, k.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8 }));
    const basket = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 2).translate(0, -10.6, 0), new THREE.MeshStandardMaterial({ color: '#7a4a2a', flatShading: true }));
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 5).translate(0, -7.2, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.6, .8) }));
    const grp = new THREE.Group(); grp.add(m, basket, flame); const x = pathX(s[0]) + s[1]; grp.userData = { x, z: -s[0], y: s[2], ph: bi * 2 }; scene.add(grp); balloons.push(grp);
  });
}

// ---------- avioneta ----------
const plane = new THREE.Group(); let prop, propDisc, beacon;
{
  const b = new B(), g = new B();
  const cream = new THREE.Color('#F5F3EE'), orange = new THREE.Color('#F04E23'), blue = new THREE.Color('#26337F'), dark = new THREE.Color('#10163a'), glass = new THREE.Color('#2b4a8a');
  // fuselaje (a lo largo de -z). frustum local +y -> -z con rx=-90deg
  b.push(0, 0, 3.4, -Math.PI / 2, 0, 0);
  b.frustum(0, 0, 0, 0.18, 0.56, 1.6, 8, cream);          // cono de cola
  b.frustum(0, 1.6, 0, 0.56, 0.78, 1.6, 8, cream);
  b.frustum(0, 3.2, 0, 0.78, 0.74, 1.6, 8, cream);
  b.frustum(0, 2.3, 0, 0.79, 0.79, 0.45, 8, orange);         // franja
  b.frustum(0, 4.8, 0, 0.74, 0.58, 1.4, 8, blue);        // capó
  b.frustum(0, 6.2, 0, 0.58, 0.0, 0.5, 8, orange);       // spinner
  b.pop();
  // cabina
  b.box(0, 0.5, -0.4, 1.0, 0.65, 1.6, glass); b.frustum(0, 1.1, -0.4, 0.55, 0.25, 0.25, 4, glass, Math.PI / 4);
  // alas altas
  for (const s of [-1, 1]) {
    b.box(s * 1.9, 1.2, -0.2, 3.8, 0.26, 2.3, cream); b.box(s * 4.6, 1.2, -0.0, 1.6, 0.22, 1.7, cream); b.box(s * 5.55, 1.25, 0.05, 0.4, 0.15, 1.0, blue);
    b.box(s * 1.9, 1.27, -0.75, 3.8, 0.04, 0.12, orange);
    b.beam([s * 0.5, 0.2, 0.0], [s * 2.6, 1.2, -0.1], 0.1, cream);
    b.box(s * 1.2, -0.85, -1.05, 0.14, 0.7, 0.14, dark); b.box(s * 1.2, -1.15, -1.0, 0.45, 0.45, 0.2, dark);
    b.box(s * 1.45, 0.32, 3.1, 1.7, 0.1, 0.9, blue);
  }
  b.box(0, 0.1, 3.0, 0.1, 1.5, 1.0, blue); b.box(0, 1.2, 3.25, 0.12, 0.35, 0.6, orange);
  b.box(0, -0.7, -1.9, 0.12, 0.45, 0.12, dark);
  // hélice
  const pg = new B(); const pc = new THREE.Color('#2a2a38');
  pg.box(0, 0.1, 0, 0.2, 1.7, 0.06, pc); pg.box(0, -1.8, 0, 0.2, 1.7, 0.06, pc);
  prop = new THREE.Mesh(pg.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }));
  prop.position.set(0, 0, -3.45);
  propDisc = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), new THREE.MeshBasicMaterial({ color: '#f5f3ee', transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  propDisc.position.set(0, 0, -3.5);
  // luces
  g.box(-5.75, 1.15, 0.05, 0.3, 0.3, 0.3, new THREE.Color(5, .3, .3)); g.box(5.75, 1.15, 0.05, 0.3, 0.3, 0.3, new THREE.Color(.3, 5, .6));
  const body = new THREE.Mesh(b.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide }));
  const lights = new THREE.Mesh(g.geo(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 6) })); beacon.position.set(0, 1.65, 3.25);
  // propeller rota alrededor de z
  plane.add(body, lights, prop, propDisc, beacon);
  plane.scale.setScalar(1.35);
}
scene.add(plane);
// estela luminosa
const NT = 22; const trailGeo = new THREE.BufferGeometry(); const tpos = new Float32Array(NT * 2 * 3 * 2), tcol = new Float32Array(NT * 2 * 3 * 2);
const tidx = []; for (let s = 0; s < 2; s++) for (let i = 0; i < NT - 1; i++) { const a = s * NT * 2 + i * 2; tidx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
trailGeo.setAttribute('position', new THREE.BufferAttribute(tpos, 3)); trailGeo.setAttribute('color', new THREE.BufferAttribute(tcol, 3)); trailGeo.setIndex(tidx);
const trail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
trail.frustumCulled = false; scene.add(trail);

// ---------- pose ----------
const P = (t) => new THREE.Vector3(pathX(SPEED * t), alt(t), -SPEED * t);
function pose(t, outQ) {
  const a = P(t - 0.06), b = P(t + 0.06), f = b.clone().sub(a).normalize();
  const psi = Math.atan2(-f.x, -f.z), th = Math.asin(f.y);
  const ps2 = (tt) => { const q = P(tt - 0.06), r = P(tt + 0.06), d = r.sub(q).normalize(); return Math.atan2(-d.x, -d.z); };
  const rate = (ps2(t + 0.25) - ps2(t - 0.25)) / 0.5;
  const roll = Math.max(-0.28, Math.min(0.28, rate * 3 + 0.05 * Math.sin(t * 0.9)));
  outQ.setFromEuler(new THREE.Euler(th, psi, roll, 'YXZ'));
  return P(t);
}
const _q = new THREE.Quaternion();

// ---------- post ----------
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(1); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.42, 0.7, 0.92); composer.addPass(bloom);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
composer.addPass(new OutputPass());
const finish = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uSeed: { value: 0 }, uFade: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uSeed; uniform float uFade; varying vec2 vUv;
  float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+uSeed)*43758.5453); }
  void main(){
    vec4 c=texture2D(tDiffuse,vUv); vec3 col=c.rgb;
    col=mix(col,col*col*(3.0-2.0*col),0.35);
    float l=dot(col,vec3(0.299,0.587,0.114)); col=mix(vec3(l),col,1.12);
    col*=vec3(1.04,1.0,0.97);
    vec2 q=vUv-0.5; float v=1.0-smoothstep(0.35,0.95,length(q*vec2(1.0,0.9)))*0.5; col*=v;
    col+=(hs(vUv*vec2(1920.0,1080.0))-0.5)*0.025;
    col=mix(col,vec3(0.06,0.09,0.25),uFade);
    gl_FragColor=vec4(col,1.0);
  }`,
}); composer.addPass(finish);

// ---------- overlay ----------
const $ = (id) => document.getElementById(id);
const NAMES = ['MÓNACO', 'ITALIA', 'FRANCIA', 'ESPAÑA', 'PORTUGAL'];
const TAGS = [['El principado de ', 'LUJO'], ['Ruinas, torres y ', 'TERRACOTA'], ['Hierro, lavanda y ', 'LUZ'], ['Molinos sobre tierra ', 'ROJA'], ['Faros frente al ', 'ATLÁNTICO']];
const eo = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const routeEls = [...document.querySelectorAll('#route span')];
function overlay(t) {
  const ci = Math.min(4, Math.floor(t / 7.4)), ts = ci * 7.4 + 0.35, te = ci * 7.4 + (ci === 4 ? 6.8 : 5.4);
  const tt = $('title');
  if (tt.dataset.i != ci) { tt.dataset.i = ci; $('name').textContent = NAMES[ci]; $('tag').innerHTML = TAGS[ci][0] + '<b>' + TAGS[ci][1] + '</b>'; $('kick').textContent = 'PAÍS 0' + (ci + 1) + ' / 05'; }
  const a = t - ts, o = Math.min(1, Math.max(0, (te - t) / 0.4)), inn = (d) => eo((a - d) / 0.55);
  const vis = t >= ts && t <= te + 0.01 && t < CRED;
  tt.style.opacity = vis ? 1 : 0;
  const s = (el, d) => { const k = inn(d) * o; el.style.opacity = k; el.style.transform = `translateX(${(1 - inn(d)) * -70}px)`; };
  s($('kick'), 0); $('name').style.opacity = inn(0.08) * o; $('name').style.transform = `translateX(${(1 - inn(0.08)) * -90}px) scaleX(0.8)`; s($('tag'), 0.2);
  $('scrim').style.opacity = vis ? Math.min(1, Math.max(0, a / 0.5)) * o : 0;
  routeEls.forEach((e, i) => e.className = i === ci ? 'on' : (i < ci ? 'done' : ''));
  $('route').style.opacity = Math.min(1, t / 0.6) * (t < CRED ? 1 : 0);
  const ca = (t - CRED) / 0.4; $('credits').style.opacity = Math.min(1, Math.max(0, ca));
  const items = [...document.querySelectorAll('#credits .it')]; items.forEach((e, i) => { const k = eo((t - CRED - 0.2 - i * 0.18) / 0.4); e.style.opacity = k; e.style.transform = `translateY(${(1 - k) * 24}px)`; });
  finish.uniforms.uFade.value = Math.min(0.86, Math.max(0, ca) * 0.86);
}

// ---------- seek ----------
const camPos = new THREE.Vector3(), tgt = new THREE.Vector3();
window.seek = function (t) {
  t = Math.max(0, Math.min(DUR, t));
  const pp = pose(t, _q); plane.position.copy(pp); plane.quaternion.copy(_q);
  prop.rotation.z = t * 63; beacon.visible = (Math.floor(t * 1.5) % 2) === 0 || (t * 1.5 % 1) < 0.15;
  // camara: dolly lento y constante
  const k = t / DUR, cb = P(t - 0.3);
  camPos.set(cb.x + 6.5 - 1.5 * k, cb.y + 8.0 - 1.5 * k, cb.z + 17 - 4 * k);
  const pt = P(t + 0.3); tgt.set(pt.x - 3.0, pt.y - 0.5, pt.z - 12);
  camera.position.copy(camPos); camera.lookAt(tgt);
  sky.position.copy(camPos); water.position.set(camPos.x, 0, camPos.z); water.material.uniforms.uT.value = t;
  // atardecer: el sol baja muy poco
  const e = 0.125 - 0.05 * k; SUN.set(-0.53, e, -0.84).normalize(); sunL.position.copy(SUN).multiplyScalar(100); sunL.target.position.set(0, 0, 0);
  fill.position.set(60, 40, 80);
  hemi.intensity = 1.9 - 0.25 * k;
  mills.forEach(m => m.g.rotation.z = t * 0.9 + m.ph);
  beams.rotation.y = t * 1.6; beams.visible = true;
  balloons.forEach(b => { const u = b.userData; b.position.set(u.x, u.y + Math.sin(t * 0.5 + u.ph) * 1.2, u.z); b.rotation.y = t * 0.1 + u.ph; });
  // estela
  for (let s = 0; s < 2; s++) for (let i = 0; i < NT; i++) {
    const tt2 = t - i * 0.03, qq = new THREE.Quaternion(), p0 = pose(Math.max(0, tt2), qq); const tip = new THREE.Vector3((s ? 1 : -1) * 5.75 * 1.35, 2.0, 0.08).applyQuaternion(qq).add(p0);
    const up = new THREE.Vector3(0, 0.05, 0).applyQuaternion(qq); const idx = (s * NT + i) * 2;
    tpos.set([tip.x + up.x, tip.y + up.y, tip.z + up.z, tip.x - up.x, tip.y - up.y, tip.z - up.z], idx * 3);
    const f = Math.pow(1 - i / NT, 2) * 0.55, c = s ? [0.2, 1.4, 0.7] : [1.6, 0.35, 0.3]; for (let v = 0; v < 2; v++) { tcol[(idx + v) * 3] = c[0] * f; tcol[(idx + v) * 3 + 1] = c[1] * f; tcol[(idx + v) * 3 + 2] = c[2] * f; }
  }
  trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true;
  finish.uniforms.uSeed.value = Math.floor(t * 30) * 0.37;
  overlay(t);
  composer.render();
};
window.__ready = true;
if (!RENDER) { const t0 = performance.now(); const loop = () => { window.seek(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); }; document.fonts.ready.then(loop); }
else { document.fonts.ready.then(() => { window.seek(0); window.__fonts = true; }); }
