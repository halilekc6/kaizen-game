/** Demo: small scene + UI. WASD/arrows move, H hides the panel. window.__demo exposes everything for tests. */
import * as THREE from 'three';
import { createAtmosphere } from './index';
import type { WeatherType } from './index';
import { mulberry32 } from './util';

const q = new URLSearchParams(location.search);
const W = +(q.get('w') ?? 0) || innerWidth, Hh = +(q.get('h') ?? 0) || innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(W, Hh);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / Hh, 0.5, 420);

const atmos = createAtmosphere(scene, renderer, { preset: q.get('preset') ?? 'dal', time: +(q.get('t') ?? 0.5), quality: (q.get('q') as 'low') ?? 'high' });

/* ---- terrain (rebuilt on preset change; demo only) ---- */
const N = 120, SIZE = 200;
const tGeo = new THREE.PlaneGeometry(SIZE, SIZE, N, N); tGeo.rotateX(-Math.PI / 2);
const colors = new Float32Array(tGeo.attributes.position.count * 3);
tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
const terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
terrain.receiveShadow = true; scene.add(terrain);
const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2f7fa8, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.92 }));
water.position.y = -0.6; scene.add(water);
const hn = (x: number, z: number) => Math.sin(x * 0.11) * Math.cos(z * 0.09) * 1.6 + Math.sin(x * 0.27 + z * 0.19) * 0.5;
type Pal = { lo: number; hi: number; trees: number; tree: number; shape: (x: number, z: number) => number };
const PAL: Record<string, Pal> = {
  dal: { lo: 0x5b8a3a, hi: 0x86a84a, trees: 55, tree: 0x2f6b2f, shape: hn },
  schemerwoud: { lo: 0x26382a, hi: 0x33442e, trees: 170, tree: 0x1b3a2c, shape: (x, z) => hn(x, z) * 0.6 },
  zoutkust: { lo: 0xd8c690, hi: 0xe6d8a8, trees: 6, tree: 0x4a8a3a, shape: (x, z) => hn(x, z) * 0.35 + Math.min(0, -(x - 14) * 0.12) - 0.1 - (x > 14 ? 0 : 0) },
  klokkenpiek: { lo: 0xdfe6ee, hi: 0xffffff, trees: 30, tree: 0x4c6a5c, shape: (x, z) => hn(x, z) * 0.8 + Math.max(0, Math.hypot(x + 10, z + 55) < 45 ? 14 * (1 - Math.hypot(x + 10, z + 55) / 45) : 0) },
  dungeon: { lo: 0x4a4038, hi: 0x5a4e44, trees: 0, tree: 0x3a3028, shape: () => 0 },
};
const cA = new THREE.Color(), cB = new THREE.Color();
let heightAt: (x: number, z: number) => number = hn;
function buildTerrain(name: string) {
  const p = PAL[name] ?? PAL.dal;
  heightAt = p.shape;
  const pos = tGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = p.shape(x, z);
    pos.setY(i, y);
    const k = Math.min(1, Math.max(0, (y + 1) / 3.5 + Math.sin(x * 1.7) * Math.cos(z * 1.3) * 0.12));
    cA.set(p.lo).lerp(cB.set(p.hi), k);
    if (name === 'zoutkust' && x > 18) cA.set(0xc2b280);
    if (name === 'klokkenpiek' && y < 0.5 && Math.hypot(x + 10, z + 55) > 50) cA.set(0xc4d0dc);
    cA.convertSRGBToLinear();
    colors[i * 3] = cA.r; colors[i * 3 + 1] = cA.g; colors[i * 3 + 2] = cA.b;
  }
  pos.needsUpdate = true; tGeo.attributes.color.needsUpdate = true; tGeo.computeVertexNormals();
  water.visible = name === 'zoutkust'; water.position.y = -0.9;
  trunkM.count = leafM.count = p.trees;
  (leafM.material as THREE.MeshStandardMaterial).color.set(p.tree).convertSRGBToLinear();
  const r = mulberry32(5), m = new THREE.Matrix4(), s = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < 400 && n < p.trees; i++) {
    const x = (r() - 0.5) * 150, z = (r() - 0.5) * 150, sc = 0.8 + r() * 1.1;
    if (Math.hypot(x, z) < 7 || (name === 'zoutkust' && x > 6)) continue;
    const y = p.shape(x, z); if (y < 0) continue;
    m.compose(new THREE.Vector3(x, y + 0.7 * sc, z), new THREE.Quaternion(), s.set(sc, sc, sc)); trunkM.setMatrixAt(n, m);
    m.compose(new THREE.Vector3(x, y + 2.6 * sc, z), new THREE.Quaternion(), s.set(sc, sc, sc)); leafM.setMatrixAt(n, m); n++;
  }
  trunkM.count = leafM.count = n; trunkM.instanceMatrix.needsUpdate = leafM.instanceMatrix.needsUpdate = true;
  house.visible = name !== 'zoutkust' || true;
}
const trunkM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.3, 1.4, 5), new THREE.MeshStandardMaterial({ color: 0x4a3322, flatShading: true }), 220);
const leafM = new THREE.InstancedMesh(new THREE.ConeGeometry(1.4, 3.6, 6), new THREE.MeshStandardMaterial({ color: 0x2f6b2f, flatShading: true }), 220);
for (const m of [trunkM, leafM]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }

/* ---- lantern post + glowing house (registerLight / registerNightGlow) ---- */
const house = new THREE.Group();
const walls = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 4), new THREE.MeshStandardMaterial({ color: 0xc9b79a, flatShading: true }));
walls.position.y = 1.5; walls.castShadow = walls.receiveShadow = true;
const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2, 4), new THREE.MeshStandardMaterial({ color: 0x8a3b2a, flatShading: true }));
roof.position.y = 4; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
const winMat = new THREE.MeshStandardMaterial({ color: 0x302010, emissive: 0xffb347, emissiveIntensity: 1.5 });
const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), winMat); win.position.set(0, 1.7, 2.02);
house.add(walls, roof, win);
house.position.set(9, 0, 8); scene.add(house);
const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0x222222 }));
post.position.set(4.5, 1.3, 6); post.castShadow = true;
const lampMat = new THREE.MeshStandardMaterial({ color: 0x221a10, emissive: 0xffc060, emissiveIntensity: 3 });
const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), lampMat); lamp.position.set(4.5, 2.75, 6);
const lampLight = new THREE.PointLight(0xffb060, 3.5, 14, 1.6); lampLight.position.set(4.5, 2.8, 6);
scene.add(post, lamp, lampLight);
atmos.registerLight(lampLight, { nightOnly: true, flicker: 0.12 });
atmos.registerNightGlow(lampMat); atmos.registerNightGlow(winMat);

/* ---- player ---- */
const hero = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 1.7, 8), new THREE.MeshStandardMaterial({ color: 0xd04a3a, flatShading: true }));
hero.castShadow = true; scene.add(hero);
const pos = { x: 0, z: 0 }; const keys: Record<string, boolean> = {};
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if (e.key === 'h') ui.classList.toggle('hide'); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

/* ---- UI ---- */
const ui = document.getElementById('ui')!;
const row = (label: string, el: HTMLElement) => { const l = document.createElement('label'); l.textContent = label; ui.append(l, el); return el; };
const sel = (opts: string[], val: string, fn: (v: string) => void) => { const s = document.createElement('select'); for (const o of opts) s.add(new Option(o, o)); s.value = val; s.onchange = () => fn(s.value); return s; };
const presetSel = row('preset', sel(Object.keys(PAL), atmos.getPreset(), v => setPreset(v))) as HTMLSelectElement;
const timeIn = row('time', Object.assign(document.createElement('input'), { type: 'range', min: '0', max: '1', step: '0.001', value: String(atmos.getTime()), oninput() { atmos.setTime(+timeIn.value); } })) as HTMLInputElement;
const wSel = row('weather', sel(['clear', 'rain', 'storm', 'snow', 'fog', 'fireflies', 'ash'], 'clear', v => atmos.setWeather(v as WeatherType, +wInt.value))) as HTMLSelectElement;
const wInt = row('intensity', Object.assign(document.createElement('input'), { type: 'range', min: '0', max: '1', step: '0.05', value: '1', oninput() { atmos.setWeather(wSel.value as WeatherType, +wInt.value); } })) as HTMLInputElement;
row('day s', Object.assign(document.createElement('input'), { type: 'number', value: '1440', onchange(this: HTMLInputElement) { atmos.setDayLength(+this.value); } }));
row('quality', sel(['auto', 'low', 'medium', 'high'], q.get('q') ?? 'high', v => atmos.setQuality(v as 'low')));
const pb = row('clock', Object.assign(document.createElement('button'), { textContent: 'pause', onclick() { atmos.pause(!atmos.isPaused()); pb.textContent = atmos.isPaused() ? 'resume' : 'pause'; } }));
const stats = document.createElement('div'); stats.id = 'stats'; ui.append(stats);

function setPreset(n: string, blend = 2) { atmos.setPreset(n, { blend }); buildTerrain(n); presetSel.value = n; }
buildTerrain(atmos.getPreset());

/* ---- loop ---- */
let last = performance.now(), frames = 0, camYaw = 2.9;
const clock = { fixed: q.has('step') ? +q.get('step')! : 0 };
function frame(now: number) {
  const dt = clock.fixed || Math.min(0.1, (now - last) / 1000); last = now;
  const mx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), mz = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  pos.x += mx * 6 * dt; pos.z += mz * 6 * dt;
  if (!q.has('still')) camYaw += (keys.q ? -1 : 0) * dt + (keys.e ? 1 : 0) * dt;
  const gy = Math.max(heightAt(pos.x, pos.z), -0.5);
  hero.position.set(pos.x, gy + 0.85, pos.z);
  const cd = +(q.get('cd') ?? 15), ch = +(q.get('ch') ?? 5.5);
  camera.position.set(pos.x + Math.sin(camYaw) * cd, gy + ch, pos.z + Math.cos(camYaw) * cd);
  camera.lookAt(pos.x, gy + (+(q.get('look') ?? 5)), pos.z);
  atmos.update(dt, { x: pos.x, z: pos.z, y: gy }, camera);
  renderer.render(scene, camera);
  if ((frames++ & 15) === 0) {
    const i = renderer.info, m = atmos.getTime() * 24;
    stats.textContent = `${atmos.getPreset()} ${atmos.getPhase()} ${String(Math.floor(m)).padStart(2, '0')}:${String(Math.floor(m % 1 * 60)).padStart(2, '0')} q=${atmos.getQuality()}\ncalls ${i.render.calls} tris ${i.render.triangles} geo ${i.memory.geometries} tex ${i.memory.textures} prg ${i.programs?.length}`;
    if (!atmos.isPaused()) timeIn.value = String(atmos.getTime());
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
const initW = q.get('weather'); if (initW) atmos.setWeather(initW as WeatherType, +(q.get('i') ?? 1), { blend: 0 });
if (q.has('frozen')) atmos.setFrozen(+q.get('frozen')!);
if (q.has('pause')) atmos.pause(true);
if (q.has('hide')) ui.classList.add('hide');
if (q.has('px')) { pos.x = +q.get('px')!; pos.z = +(q.get('pz') ?? 0); }
(window as unknown as Record<string, unknown>).__demo = { atmos, renderer, setPreset, scene, camera, clock, frames: () => frames };
