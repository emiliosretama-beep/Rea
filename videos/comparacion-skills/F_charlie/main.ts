import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {buildTerrain, buildWater, buildScenery, buildClouds, H, smooth} from '../E_plane/src/world';
import {buildPath, sample, buildPlane, skyGeo, FOG} from './shared';

const W = 1920, Hh = 1080, FPS = 30;
const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
renderer.setPixelRatio(1); renderer.setSize(W, Hh); document.body.style.margin = '0'; document.body.appendChild(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene(); scene.background = new THREE.Color(FOG); scene.fog = new THREE.Fog(FOG, 90, 1500);
const camera = new THREE.PerspectiveCamera(55, W / Hh, 0.5, 4000);
scene.add(new THREE.HemisphereLight('#B79AE0', '#7A5468', 1.6));
const sun = new THREE.DirectionalLight('#FFB36E', 2.9); sun.position.set(1000, 80, 40); scene.add(sun);
const fill = new THREE.DirectionalLight('#FFC7A2', 1.5); fill.position.set(-700, 260, 220); scene.add(fill);
const vm = (g: THREE.BufferGeometry, extra: any = {}) => new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0, ...extra}));
scene.add(vm(buildTerrain())); scene.add(vm(buildWater(), {roughness: 0.35, metalness: 0.15})); scene.add(vm(buildScenery()));
scene.add(vm(buildClouds(), {roughness: 1, emissive: new THREE.Color('#7A3A55'), emissiveIntensity: 0.55}));
const plane = new THREE.Group(); plane.add(vm(buildPlane(), {roughness: 0.75, metalness: 0.05}));
const prop = new THREE.Group(); prop.position.set(2.95, 0, 0);
const bladeG = new THREE.BoxGeometry(0.08, 2.7, 0.3), bm = new THREE.MeshStandardMaterial({color: '#26252B', flatShading: true});
const b1 = new THREE.Mesh(bladeG, bm), b2 = new THREE.Mesh(bladeG, bm); b2.rotation.x = Math.PI / 2; prop.add(b1, b2); plane.add(prop);
const disc = new THREE.Mesh(new THREE.CircleGeometry(1.35, 24), new THREE.MeshBasicMaterial({color: '#FFD9A8', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide})); disc.position.set(2.93, 0, 0); disc.rotation.y = Math.PI / 2; plane.add(disc);
scene.add(plane);
const skyGroup = new THREE.Group(); const sky = new THREE.Mesh(skyGeo(), new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false})); skyGroup.add(sky);
const sg = new THREE.Group(); const D = new THREE.Vector3(Math.cos(0.075), Math.sin(0.075), 0); sg.position.copy(D.clone().multiplyScalar(2000)); sg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, -0.07, 0).normalize());
const disk = (r: number, col: string, op: number, z: number, add: boolean) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({color: col, transparent: op < 1, opacity: op, fog: false, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending})); m.position.z = z; sg.add(m); };
disk(70, '#FFF4D0', 1, 0, false); disk(210, '#FFB55E', 0.42, -1, true); disk(560, '#FF8A4A', 0.22, -2, true); skyGroup.add(sg); scene.add(skyGroup);

const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, Hh / 2), 0.26, 0.5, 0.93); composer.addPass(bloom); composer.addPass(new OutputPass());

const path = buildPath();
// charlie947 MOTION.md: white title, ONE key word in orange per title (the landmark), lower left
const titles = [['MÓNACO', 'MONTE ', 'CARLO', 0.9, 5.2], ['ITALIA', 'EL ', 'COLISEO', 9.4, 13.6], ['FRANCIA', 'LA TORRE ', 'EIFFEL', 17.4, 21.6], ['ESPAÑA', 'LA ', 'SAGRADA', ' FAMILIA', 25.4, 29.6], ['PORTUGAL', 'PUENTE ', '25 DE ABRIL', 31.9, 36.6]].map((r) => r.length === 5 ? [r[0], r[1], r[2], '', r[3], r[4]] : r) as [string, string, string, string, number, number][];
const el = document.createElement('div'); el.style.cssText = 'position:absolute;left:130px;bottom:140px;font-family:"DejaVu Sans Condensed","DejaVu Sans",sans-serif;font-weight:700;color:#F5F3EE;text-transform:uppercase;pointer-events:none';
const l1 = document.createElement('div'); l1.style.cssText = 'font-size:150px;line-height:.95;letter-spacing:3px;text-shadow:0 3px 24px rgba(40,10,40,.5)'; const l2 = document.createElement('div'); l2.style.cssText = 'font-size:60px;letter-spacing:6px;color:#F5F3EE;margin-top:16px;text-shadow:0 2px 16px rgba(40,10,40,.55)';
const k0 = document.createElement('span'), k1 = document.createElement('span'), k2 = document.createElement('span'); k1.style.color = '#F04E23'; l2.append(k0, k1, k2);
// title-sequence-3d rule: keep what is under the title dark enough -> soft scrim lower left, tied to the title opacity
const scrim = document.createElement('div'); scrim.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse 62% 48% at 12% 92%, rgba(30,10,36,.62) 0%, rgba(30,10,36,.32) 45%, rgba(30,10,36,0) 75%)'; document.body.appendChild(scrim);
el.append(l1, l2); document.body.appendChild(el);
const veil = document.createElement('div'); veil.style.cssText = 'position:absolute;inset:0;background:#14081E;pointer-events:none'; document.body.appendChild(veil);
const cred = document.createElement('div'); cred.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding-left:150px;font-family:"DejaVu Sans Condensed","DejaVu Sans",sans-serif;color:#F5F3EE;pointer-events:none;opacity:0;background:rgba(20,8,30,.82)';
cred.innerHTML = '<div style="font-size:34px;letter-spacing:6px;font-weight:700;color:#F04E23">SKILL USADA</div><div style="font-size:80px;font-weight:700;margin-top:6px">charlie947/<span style="color:#F04E23">motion-graphics</span>-skills</div>'
  + '<div style="margin-top:30px;font-size:38px;line-height:1.5;color:#FFE2C2">· title-sequence-3d: una sola cámara lenta y constante, sin cortes<br>· Bloom sutil (UnrealBloomPass 0.26) y window.seek por tiempo<br>· Títulos abajo a la izquierda, palabra clave en naranja (MOTION.md)<br>· Música escrita en código: base grave, golpe por país, subida final</div>';
document.body.appendChild(cred);
const eo = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

(window as any).seek = (t: number) => {
  const pl = sample(path, t), w = smooth(3.0, 5.0, t);
  const f = new THREE.Vector3(Math.cos(pl.th), 0, Math.sin(pl.th)), r = new THREE.Vector3(-Math.sin(pl.th), 0, Math.cos(pl.th)), up = new THREE.Vector3(0, 1, 0);
  const loc = (a: number, b: number, c: number) => new THREE.Vector3(pl.x, pl.y, pl.z).addScaledVector(f, a).addScaledVector(up, b).addScaledVector(r, c);
  // one steady dolly: slow drift in distance and side, never a cut
  const drift = Math.sin(t * 0.16);
  const chase = loc(-21 - 3 * drift, 5.2 + 1.0 * Math.sin(t * 0.11), 9.5 + 4.5 * (0.5 + 0.5 * Math.sin(t * 0.2 - 1)));
  const fixed = new THREE.Vector3(64, 9, 38);
  const pos = fixed.clone().lerp(chase, w); pos.y = Math.max(pos.y, H(pos.x, pos.z) + 3);
  const tgt = new THREE.Vector3(pl.x, pl.y + 0.5, pl.z).lerp(loc(8, 3.2, -1.5), w);
  camera.position.copy(pos); camera.lookAt(tgt); camera.updateProjectionMatrix();
  plane.position.set(pl.x, pl.y, pl.z); plane.rotation.set(pl.roll, pl.yaw, pl.pitch, 'YZX'); prop.rotation.x = t * 30 * 1.37;
  skyGroup.position.copy(pos);
  composer.render();
  // titles: lower left, white + orange key line
  let shown = false;
  for (const [n, s0, kw, s1, a, b] of titles) if (t >= a && t <= b) { shown = true; const i = eo((t - a) / 0.9), o = Math.min(1, (b - t) / 0.6);
    l1.textContent = n; k0.textContent = s0; k1.textContent = kw; k2.textContent = s1; el.style.opacity = String(Math.min(i, o)); l1.style.transform = `translateY(${(1 - i) * 36}px)`; l2.style.transform = `translateY(${(1 - eo((t - a - 0.3) / 0.9)) * 24}px)`; }
  if (!shown) el.style.opacity = '0';
  scrim.style.opacity = el.style.opacity;
  cred.style.opacity = String(Math.min(1, Math.max(0, (t - 37) / 0.7)));
  veil.style.opacity = String(Math.max(1 - Math.min(1, t / 0.8), Math.min(1, Math.max(0, (t - 38.7) / 1.3))));
};
(window as any).ready = true;
