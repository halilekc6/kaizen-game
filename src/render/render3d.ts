/* Three.js renderer: per-region scene build/dispose, terrain/water/scatter, model views, camera,
   lighting (region ambience + time-of-day hook), particles, projectiles, per-frame sync. Model builders: models.ts. */
import * as THREE from 'three';
import { clamp, rnd, hash, TAU, T, SC, W, H, VW, MAXP, angLerp } from '../core/util';
import { emit } from '../core/events';
import { mouse, cam } from '../core/input';
import { game } from '../state';
import { MODELS, OBJECTS, TIERS, CLASSES, SHOTS, RESOURCES, groundDef } from '../registry';
import type { Region, View, MapObj, Enemy, Hex, MatOpts } from '../types';
import { style, tier } from '../entities';
import { net } from '../net/net';
import { ui } from '../ui/ui';
import { mods, firstNonNull } from '../sys/hooks';

/** Renderer API (filled in below; models.ts adds the humanoid helpers). */
export interface R3 {
  ok: boolean;
  GEO: Record<string, THREE.BufferGeometry>;
  TIERM: THREE.MeshStandardMaterial[]; ORBM: THREE.MeshStandardMaterial[];
  lin(h: Hex): THREE.Color; pcol(s: string): THREE.Color;
  mat(hex: Hex, opt?: MatOpts, uniq?: boolean): THREE.MeshStandardMaterial;
  M(geo: THREE.BufferGeometry, m: THREE.Material, x?: number, y?: number, z?: number, sx?: number, sy?: number, sz?: number, parent?: THREE.Object3D | null, shadow?: boolean): THREE.Mesh;
  init(): boolean; buildRegion(R: Region): void; dropView(v: View | null | undefined): void;
  heroView(clsId: string): View; enemyView(e: Enemy): View; setPlayer(clsId: string): void;
  proj(x: number, y: number, h: number): { x: number; y: number } | null; mouseGround(): { x: number; y: number } | null;
  classHeroX(i: number): THREE.Vector3 | null; updateCamera(dt: number): void; render(dt: number): void; resize(f: number): void;
  stats(): Record<string, number>;
  makeHuman(o: import('../types').HumanLook): View; animHuman(h: View, spd: number, dt: number): void;
  setGear(h: View, style: number, wep: number, arm: number, tool: string | null): void;
  addObjView(o: MapObj): void; points: THREE.PointLight[]; lightMul?: number; scene3(): THREE.Scene; world3(): THREE.Group; relight(): void;
}
export const r3 = { ok: false } as R3;
let fog: THREE.Fog, renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, sun: THREE.DirectionalLight, hemi: THREE.HemisphereLight, world: THREE.Group = null as unknown as THREE.Group, shotGroup: THREE.Group, partGeo: THREE.BufferGeometry, slashMesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>, aimRing: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
let objViews: { o: any; v: View; md: import('../types').ModelDef }[] = [], waters: { mesh: THREE.Mesh; base: Float32Array }[] = [], playerM: View | null = null, classHeroes: View[] = [], frameNo = 0, VPW = VW, tod: number | null = null;
const MC: Record<string, THREE.MeshStandardMaterial> = {}, PCOL: Record<string, THREE.Color> = {}, sharedGeo = new Set<THREE.BufferGeometry>();

// ---------- helpers shared with models.js ----------
const lin = (h: Hex | string) => new THREE.Color(h).convertSRGBToLinear();
const pcol = (s: string) => PCOL[s] || (PCOL[s] = lin(s));
/** Cached MeshStandardMaterial by colour+options; uniq=true gives a private (disposable, mutable) copy. */
function mat(hex: Hex, opt?: MatOpts, uniq?: boolean): THREE.MeshStandardMaterial {
  const key = hex + '|' + JSON.stringify(opt || {});
  if (!uniq && MC[key]) return MC[key];
  const o: Record<string, any> = Object.assign({ roughness: 0.85, metalness: 0 }, opt || {});
  if (o.emissive !== undefined) o.emissive = lin(o.emissive);
  o.color = lin(hex);
  const m = new THREE.MeshStandardMaterial(o);
  if (!uniq) { m.userData.cached = true; MC[key] = m; }
  return m;
}
/** Mesh helper: position, scale (sx[,sy,sz]), optional parent, shadow casting (default on). */
function M(geo: THREE.BufferGeometry, m: THREE.Material, x?: number, y?: number, z?: number, sx?: number, sy?: number, sz?: number, parent?: THREE.Object3D | null, shadow?: boolean): THREE.Mesh {
  const me = new THREE.Mesh(geo, m); me.position.set(x || 0, y || 0, z || 0);
  if (sx !== undefined) me.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
  me.castShadow = shadow !== false; me.receiveShadow = true;
  if (parent) parent.add(me);
  return me;
}
Object.assign(r3, { lin, pcol, mat, M });

r3.init = function () {
  try { renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('w3') as HTMLCanvasElement, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
  if (!renderer.getContext()) return false;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene = new THREE.Scene();
  fog = new THREE.Fog(0, 40, 100); scene.fog = fog;
  camera = new THREE.PerspectiveCamera(48, VW / H, 0.3, 320);
  hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.75); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 1; sc.far = 120;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  scene.add(sun); scene.add(sun.target);
  shotGroup = new THREE.Group(); scene.add(shotGroup);
  const GEO: Record<string, THREE.BufferGeometry> = r3.GEO = { box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(1, 22, 16), sphLo: new THREE.SphereGeometry(1, 8, 6), cyl: new THREE.CylinderGeometry(1, 1, 1, 10), cone: new THREE.ConeGeometry(1, 1, 10), ico: new THREE.IcosahedronGeometry(1, 0), dode: new THREE.DodecahedronGeometry(1, 0), oct: new THREE.OctahedronGeometry(1, 0) };
  GEO.roof = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); GEO.roof.rotateY(Math.PI / 4);
  for (const k in GEO) sharedGeo.add(GEO[k]);
  r3.TIERM = TIERS.map(t => mat(t.metal[0], t.metal[1]));
  r3.ORBM = TIERS.map(t => mat(t.orb[0], t.orb[1]));
  partGeo = new THREE.BufferGeometry();
  partGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXP * 3), 3));
  partGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAXP * 3), 3));
  const pts = new THREE.Points(partGeo, new THREE.PointsMaterial({ size: 0.2, vertexColors: true, transparent: true, depthWrite: false }));
  pts.frustumCulled = false; scene.add(pts);
  const sg = new THREE.RingGeometry(0.9, 1.95, 24, 1, -1.05, 2.1); sg.rotateX(-Math.PI / 2);
  slashMesh = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  slashMesh.visible = false; scene.add(slashMesh);
  const ag = new THREE.RingGeometry(0.32, 0.46, 28); ag.rotateX(-Math.PI / 2);
  aimRing = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }));
  scene.add(aimRing);
  // constant-count point light pool (r128 recompiles shaders when the light count changes): systems move/dim them
  r3.points = [];
  for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffc070, 0, 10, 2); l.position.set(0, -50, 0); scene.add(l); r3.points.push(l); }
  r3.ok = true;
  return true;
};

// ---------- disposal ----------
function disposeTree(root: THREE.Object3D) {
  root.traverse((o: any) => {
    if (o.geometry && !sharedGeo.has(o.geometry)) o.geometry.dispose();
    const ms: THREE.Material[] = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) if (!m.userData.cached) m.dispose();
    if (o.isInstancedMesh && o.dispose) o.dispose();
  });
}
/** Remove a model view (enemy, remote hero, ...) from the scene and free its private GPU resources. */
r3.dropView = function (v) { if (!v || !v.root) return; if (v.root.parent) v.root.parent.remove(v.root); disposeTree(v.root); };

// ---------- region build ----------
function tileColor(R: Region, c: number, r: number) {
  const gd = groundDef(R.ground[r][c]), h = hash(c, r), h2 = hash(r + 11, c + 5);
  const cols = (R.def.groundColors && R.def.groundColors(c, r, gd.id)) || gd.colors;
  const C = new THREE.Color().copy(lin(cols[0])).lerp(lin(cols[1]), h);
  if (gd.speck && h2 < gd.speck[0]) C.lerp(lin(gd.speck[1]), 0.4);
  return C;
}
function buildTerrain(R: Region) {
  const MW = R.w, MH = R.h;
  const geo = new THREE.PlaneGeometry(MW * 2, MH * 2, MW, MH); geo.rotateX(-Math.PI / 2); geo.translate(MW, 0, MH);
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3);
  const tc: THREE.Color[][] = [], liq: boolean[][] = [];
  for (let r = 0; r < MH; r++) { tc.push([]); liq.push([]); for (let c = 0; c < MW; c++) { tc[r].push(tileColor(R, c, r)); liq[r].push(!!groundDef(R.ground[r][c]).liquid); } }
  for (let r = 0; r <= MH; r++) for (let c = 0; c <= MW; c++) {
    const i = r * (MW + 1) + c; let Rr = 0, Gg = 0, B = 0, wat = 0;
    for (const d of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
      const cc = clamp(c + d[0], 0, MW - 1), rr = clamp(r + d[1], 0, MH - 1), col = tc[rr][cc];
      Rr += col.r; Gg += col.g; B += col.b; if (liq[rr][cc]) wat++;
    }
    let y = (hash(c * 3, r * 7) - 0.5) * 0.14;
    if (wat === 4) y = -1.4; else if (wat > 0) y = -0.32 * wat - 0.05;
    pos.setY(i, y);
    cols[i * 3] = Rr / 4; cols[i * 3 + 1] = Gg / 4; cols[i * 3 + 2] = B / 4;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 }));
  m.receiveShadow = true; world.add(m);
}
function buildWater(R: Region) {
  waters = [];
  for (const w of R.def.water || []) {
    const geo = new THREE.PlaneGeometry(w.w, w.d, w.sx || Math.ceil(w.w / 2), w.sz || Math.ceil(w.d / 2)); geo.rotateX(-Math.PI / 2); geo.translate(w.x, -0.3, w.z);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: lin(w.color || 0x2c6688), roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.86 }));
    mesh.receiveShadow = true; world.add(mesh);
    waters.push({ mesh, base: Float32Array.from(geo.attributes.position.array) });
  }
}
function buildScatter(R: Region) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), eu = new THREE.Euler(), col = new THREE.Color();
  const grass: number[][] = [], flowers: number[][] = [], pebbles: number[][] = [], GEO = r3.GEO;
  for (let r = 2; r < R.h - 2; r++) for (let c = 2; c < R.w - 2; c++) {
    if (R.obj[r][c]) continue;
    const sc = groundDef(R.ground[r][c]).scatter; if (!sc) continue;
    if (sc.grass) {
      const n = R.def.sparseGrass && R.def.sparseGrass(c, r) ? 1 : sc.grass;
      for (let i = 0; i < n; i++) grass.push([c, r, i]);
      if (sc.flowers && hash(c + 3, r + 9) < sc.flowers) flowers.push([c, r]);
    } else if (sc.pebbles && hash(c + 1, r + 2) < sc.pebbles) pebbles.push([c, r, sc.color || 0x8a867e]);
  }
  if (grass.length) {
    const gm = new THREE.ConeGeometry(0.07, 0.55, 3); gm.translate(0, 0.27, 0);
    const gi = new THREE.InstancedMesh(gm, mat(0xffffff, { roughness: 0.9 }, true), grass.length);
    grass.forEach(([c, r, i], n) => {
      const h = hash(c * 5 + i, r * 3 - i), x = (c + 0.1 + hash(c + i, r) * 0.8) * 2, z = (r + 0.1 + hash(r + i * 7, c) * 0.8) * 2;
      q.setFromEuler(eu.set((h - 0.5) * 0.5, h * TAU, (hash(i, c) - 0.5) * 0.5));
      m4.compose(p.set(x, 0, z), q, s.set(1, 0.7 + h * 0.9, 1)); gi.setMatrixAt(n, m4);
      col.copy(lin(0x5e8a3c)).lerp(lin(0x8aa64a), h); gi.setColorAt(n, col);
    });
    gi.receiveShadow = true; world.add(gi);
  }
  if (flowers.length) {
    const fi = new THREE.InstancedMesh(GEO.sphLo, mat(0xffffff, { roughness: 0.6 }, true), flowers.length);
    const FC = [0xf2e86d, 0xffffff, 0xb98de0, 0xf08a8a];
    flowers.forEach(([c, r], n) => { const h = hash(c * 9, r * 4); m4.compose(p.set((c + 0.2 + h * 0.6) * 2, 0.12, (r + 0.2 + hash(r, c * 2) * 0.6) * 2), q.identity(), s.set(0.09, 0.07, 0.09)); fi.setMatrixAt(n, m4); fi.setColorAt(n, lin(FC[Math.floor(h * 4) % 4])); });
    world.add(fi);
  }
  if (pebbles.length) {
    const pi = new THREE.InstancedMesh(GEO.dode, mat(0xffffff, { flatShading: true }, true), pebbles.length);
    pebbles.forEach(([c, r, color], n) => { const h = hash(c * 7, r * 5); q.setFromEuler(eu.set(h * 3, h * 5, h * 2)); const sc = 0.12 + h * 0.25; m4.compose(p.set((c + 0.2 + h * 0.6) * 2, sc * 0.4, (r + 0.3 + hash(c, r * 3) * 0.5) * 2), q, s.set(sc, sc * 0.7, sc)); pi.setMatrixAt(n, m4); pi.setColorAt(n, lin(color)); });
    pi.castShadow = true; pi.receiveShadow = true; world.add(pi);
  }
}
function buildObjects(R: Region) {
  objViews = [];
  const batches: Record<string, MapObj[]> = {};
  for (let r = 0; r < R.h; r++) for (let c = 0; c < R.w; c++) {
    const o = R.obj[r][c]; if (!o) continue;
    const d = OBJECTS.get(o.k);
    if (d.batch) { (batches[d.batch] || (batches[d.batch] = [])).push(o); continue; }
    const md = d.model && MODELS[d.model]; if (!md) continue;
    const v = md.build!(o, { X: (c + 0.5) * 2, Z: (r + 0.5) * 2, region: R });
    if (!v) continue;
    world.add(v.root);
    Object.defineProperty(o, '_v', { value: v, writable: true, configurable: true, enumerable: false });
    if (md.update) objViews.push({ o, v, md });
  }
  for (const id in batches) { const root = MODELS[id].batch!(batches[id], R); if (root) world.add(root); }
  for (const b of R.buildings) world.add(MODELS.house.build!(b, {}).root);
  for (const p of R.portals) {
    const md = MODELS[p.model || 'portal']; const v = md.build!(p, { region: R });
    world.add(v.root); if (md.update) objViews.push({ o: p, v, md });
  }
}
/** Tear down the previous region's scene and build region R. */
r3.buildRegion = function (R) {
  if (world) { scene.remove(world); disposeTree(world); }
  for (let i = shotGroup.children.length - 1; i >= 0; i--) shotGroup.remove(shotGroup.children[i]);
  world = new THREE.Group(); scene.add(world);
  buildTerrain(R); buildWater(R); buildScatter(R); buildObjects(R);
  if (!classHeroes.length) classHeroes = CLASSES.order.map(id => { const v = r3.heroView(id); r3.setGear(v, CLASSES.get(id).style || 0, 0, 0, null); return v; });
  const ta = (R.def.title && R.def.title.at) || R.def.spawn || [R.w / 2, R.h / 2], n = classHeroes.length;
  classHeroes.forEach((v, i) => { v.root.position.set(ta[0] * 2 + (i - (n - 1) / 2) * 2.6, 0, ta[1] * 2); v.root.visible = false; });
  applyLight();
};

// ---------- lighting ----------
const NIGHT_SKY = 0x0b1020;
function applyLight() {
  if (!game.R) return;
  const A = game.R.def.ambience || {}, sky = A.sky === undefined ? 0xa8c8e4 : A.sky, fg = A.fog || [40, 100];
  const hm = A.hemi || [0xdcecff, 0x5a5838, 0.75], sn = A.sun || [0xffecd0, 2.3];
  const day = tod === null ? 1 : clamp(0.5 + 0.5 * Math.cos((tod - 0.5) * TAU), 0, 1);
  const skyC = lin(sky).lerp(lin(A.nightSky || NIGHT_SKY), 1 - day);
  scene.background = skyC; fog.color.copy(skyC); fog.near = fg[0]; fog.far = fg[1];
  const lm = r3.lightMul === undefined ? 1 : r3.lightMul;
  hemi.color.copy(lin(hm[0])); hemi.groundColor.copy(lin(hm[1])); hemi.intensity = hm[2] * (0.3 + 0.7 * day) * lm;
  sun.color.copy(lin(sn[0])); sun.intensity = sn[1] * (0.06 + 0.94 * day) * lm;
  renderer.toneMappingExposure = A.exposure || 1.05;
}
/** Day/night hook: t in [0,1) (0 = midnight, 0.5 = noon) or null for the region's fixed ambience. */
/** Day/night hook: t in [0,1) (0 midnight, 0.5 noon) or null for the region's fixed ambience. */
export function setTimeOfDay(t: number | null) { tod = t === null || t === undefined ? null : ((t % 1) + 1) % 1; if (r3.ok) applyLight(); emit('timeofday', tod); }
export const getTimeOfDay = () => tod;

// ---------- views ----------
r3.heroView = function (clsId) { const v = MODELS.hero.build!({ cls: clsId }, {}); scene.add(v.root); return v; };
r3.enemyView = function (e) { const v = MODELS[e.def.model].build!(e, {}); world.add(v.root); return v; };
r3.setPlayer = function (clsId) { if (playerM) r3.dropView(playerM); playerM = r3.heroView(clsId); };

// ---------- projection ----------
const _v = new THREE.Vector3();
/** World px (x,y) at height h (3D units) -> overlay coords, or null when behind the camera. */
r3.proj = function (x, y, h) {
  _v.set(x * SC, h, y * SC).project(camera);
  if (_v.z > 1 || _v.z < -1) return null;
  return { x: (_v.x + 1) / 2 * VPW, y: (1 - _v.y) / 2 * H };
};
/** Ground point (world px) under the mouse, or null. */
r3.mouseGround = function () {
  if (!camera) return null;
  _v.set((mouse.x / VPW) * 2 - 1, -(mouse.y / H) * 2 + 1, 0.5).unproject(camera);
  const cp = camera.position, dx = _v.x - cp.x, dy = _v.y - cp.y, dz = _v.z - cp.z;
  if (dy >= -1e-4) return null;
  const t = -cp.y / dy;
  return { x: (cp.x + dx * t) / SC, y: (cp.z + dz * t) / SC };
};
r3.classHeroX = i => classHeroes[i] ? classHeroes[i].root.position : null;

r3.updateCamera = function (dt) {
  const st = game.state, full = st === 'title' || st === 'class', vw = full ? W : VW, R = game.R;
  if (VPW !== vw || camera.aspect !== vw / H) { VPW = vw; camera.aspect = vw / H; camera.updateProjectionMatrix(); }
  const ta = (R.def.title && R.def.title.at) || R.def.spawn || [R.w / 2, R.h / 2];
  const inPlay = st === 'play' || st === 'dead' || st === 'win';
  if (st === 'class') {
    camera.position.set(ta[0] * 2, 1.55, ta[1] * 2 + 7.4); camera.lookAt(ta[0] * 2, 0.78, ta[1] * 2);
  } else {
    let yaw = cam.yaw, pitch = cam.pitch, d = cam.dist;
    const P = game.P;
    if (st === 'title' || !P) { cam.tx = ta[0] * T; cam.ty = ta[1] * T; yaw = game.time * 0.05; pitch = 0.55; d = 30; }
    else { const f = Math.min(1, dt * 9), ct = firstNonNull(mods.camTarget) || P; cam.tx += (ct.x - cam.tx) * f; cam.ty += (ct.y - cam.ty) * f; }
    const X = cam.tx * SC, Z = cam.ty * SC, sh = game.fx.shake;
    let sx = 0, sy = 0; if (sh > 0) { sx = rnd(-1, 1) * sh * 0.012; sy = rnd(-1, 1) * sh * 0.012; }
    camera.position.set(X + Math.sin(yaw) * Math.cos(pitch) * d + sx, Math.sin(pitch) * d + 1.2 + sy, Z + Math.cos(yaw) * Math.cos(pitch) * d);
    camera.lookAt(X, 1.2, Z);
  }
  camera.updateMatrixWorld();
  const X = camera.position.x, Z = camera.position.z, lx = inPlay ? cam.tx * SC : X, lz = inPlay ? cam.ty * SC : Z - 8;
  sun.position.set(lx + 22, 36, lz + 14); sun.target.position.set(lx, 0, lz); sun.target.updateMatrixWorld();
};

// ---------- per frame ----------
function syncWorld(dt: number) {
  const tG = game.time, P = game.P, S = game.S, st = game.state;
  for (const w of waters) {
    const wp = w.mesh.geometry.attributes.position as THREE.BufferAttribute, b = w.base, arr = wp.array as Float32Array;
    for (let i = 0; i < wp.count; i++) { const x = b[i * 3], z = b[i * 3 + 2]; arr[i * 3 + 1] = b[i * 3 + 1] + Math.sin(x * 0.7 + tG * 1.3) * 0.05 + Math.cos(z * 0.55 + tG * 1.7) * 0.05; }
    wp.needsUpdate = true; w.mesh.geometry.computeVertexNormals();
  }
  for (const ov of objViews) { ov.v.root.visible = !ov.o.hidden; if (!ov.o.hidden) ov.md.update!(ov.v, ov.o, dt); }
  const cls = st === 'class', hv = cls ? ui.hoverCard() : -1;
  classHeroes.forEach((h, i) => {
    h.root.visible = cls; if (!cls) return;
    r3.animHuman(h, 0, dt);
    h.root.rotation.y = angLerp(h.root.rotation.y, hv === i ? Math.sin(tG * 1.5) * 0.5 : 0, Math.min(1, dt * 6));
    if (hv === i) { const s = (tG * 1.6) % 1; h.armR.rotation.x = s < 0.35 ? -2.4 + s * 5 : -0.65 * (1 - s); }
  });
  if (playerM) {
    const on = !!P && st !== 'title' && st !== 'class';
    playerM.root.visible = on && !(P.inv > 0 && st === 'play' && Math.floor(tG * 20) % 2 === 0);
    if (on) {
      const A = P.action, tool = A && A.kind === 'gather' ? RESOURCES.get(A.o!.k).tool : null;
      r3.setGear(playerM, S.style, S.gear.wep, S.gear.arm, tool);
      playerM.root.position.set(P.x * SC, 0, P.y * SC);
      playerM.root.rotation.y = Math.PI / 2 - P.face;
      r3.animHuman(playerM, st === 'play' ? P.spd : 0, dt);
      const ar = playerM.armR, al = playerM.armL, tl = style().tool;
      if (P.swing > 0) {
        const t = 1 - P.swing / 0.28;
        if (tl === 'sword') { ar.rotation.x = -2.7 + t * 2.3; ar.rotation.z = -0.9 + t * 1.4; }
        else if (tl === 'bow') { ar.rotation.x = -1.5; al.rotation.x = -1.4; al.rotation.z = 0.3; }
        else ar.rotation.x = -1.9 + t * 0.6;
      } else if (tool && A) {
        const ph = A.t / A.dur;
        if (tool === 'rod') ar.rotation.x = -2.2 + Math.sin(ph * TAU) * 0.08;
        else ar.rotation.x = -2.6 + 2.2 * Math.pow(Math.sin(ph * Math.PI), 2);
      } else if (A && A.kind === 'craft') ar.rotation.x = -1.0 - Math.abs(Math.sin(A.t * 6)) * 0.8;
      playerM.body.rotation.x += ((st === 'dead' ? -1.45 : 0) - playerM.body.rotation.x) * Math.min(1, dt * 6);
    }
  }
  for (const r of net.remote.values()) {
    const h = r.m; if (!h) continue;
    h.root.visible = !!P && Math.abs(r.x - P.x) < 1500 && Math.abs(r.y - P.y) < 1200;
    if (!h.root.visible) continue;
    const tool = r.tool && r.tool !== 'craft' ? r.tool : null, tl = style(r.st).tool;
    r3.setGear(h, r.st, r.w, r.a, tool);
    h.root.position.set(r.x * SC, 0, r.y * SC); h.root.rotation.y = Math.PI / 2 - r.face;
    r3.animHuman(h, r.dd ? 0 : r.spd, dt);
    if (r.swing > 0) { const t = 1 - r.swing / 0.28; if (tl === 'sword') { h.armR.rotation.x = -2.7 + t * 2.3; h.armR.rotation.z = -0.9 + t * 1.4; } else if (tl === 'bow') { h.armR.rotation.x = -1.5; h.armL.rotation.x = -1.4; } else h.armR.rotation.x = -1.9 + t * 0.6; }
    else if (tool === 'rod') h.armR.rotation.x = -2.2;
    else if (tool) h.armR.rotation.x = -2.6 + 2.2 * Math.pow(Math.sin(tG * Math.PI / 1.2), 2);
    else if (r.tool === 'craft') h.armR.rotation.x = -1.0 - Math.abs(Math.sin(tG * 6)) * 0.8;
    h.body.rotation.x += ((r.dd ? -1.45 : 0) - h.body.rotation.x) * Math.min(1, dt * 6);
  }
  for (const e of game.enemies) {
    const md = e.m; if (!md) continue;
    md.root.visible = !e.dead && !!P && Math.abs(e.x - P.x) < 1500 && Math.abs(e.y - P.y) < 1200;
    if (!md.root.visible) continue;
    const mv = Math.hypot(e.x - e.lx, e.y - e.ly); e.spd = dt > 0 ? mv / dt : 0;
    if (e.mode === 'chase') e.fa = angLerp(e.fa, Math.atan2(P.y - e.y, P.x - e.x), Math.min(1, dt * 8));
    else if (mv > 0.3) e.fa = angLerp(e.fa, Math.atan2(e.y - e.ly, e.x - e.lx), Math.min(1, dt * 6));
    e.lx = e.x; e.ly = e.y;
    md.root.position.set(e.x * SC, 0, e.y * SC); md.root.rotation.y = Math.PI / 2 - e.fa;
    const fl = e.flash > 0 ? 0.9 : 0, tn = e.tint as number[] | undefined;
    for (const m of md.mats) { if (tn && !fl) m.emissive.setRGB(tn[0], tn[1], tn[2]); else m.emissive.setRGB(fl, fl, fl); }
    const mm = MODELS[e.def.model]; if (mm.update) mm.update(md, e, dt);
  }
  frameNo++;
  for (const list of [game.shots, game.eshots]) for (const s of list) {
    const sd = SHOTS.map[s.kind];
    const m = s.m || (s.m = MODELS['shot:' + s.kind].build!(s, {}).root as THREE.Object3D);
    if (!m.parent) shotGroup.add(m);
    m.position.set(s.x * SC, sd && sd.h || 1.15, s.y * SC); m.rotation.y = -s.ang;
    if (sd && sd.spin) m.rotation.x = tG * sd.spin;
    m.userData.f = frameNo;
  }
  for (let i = shotGroup.children.length - 1; i >= 0; i--) { const c = shotGroup.children[i]; if (c.userData.f !== frameNo) shotGroup.remove(c); }
  const pa = (partGeo.attributes.position as THREE.BufferAttribute).array as Float32Array, ca = (partGeo.attributes.color as THREE.BufferAttribute).array as Float32Array; let n = 0;
  for (const p of game.parts) {
    if (n >= MAXP) break;
    pa[n * 3] = p.x * SC; pa[n * 3 + 1] = p.h; pa[n * 3 + 2] = p.y * SC;
    const c = pcol(p.color), a = 0.35 + 0.65 * clamp(p.life / p.max, 0, 1);
    ca[n * 3] = c.r * a; ca[n * 3 + 1] = c.g * a; ca[n * 3 + 2] = c.b * a; n++;
  }
  partGeo.setDrawRange(0, n); partGeo.attributes.position.needsUpdate = true; partGeo.attributes.color.needsUpdate = true;
  const sl = game.fx.slash;
  if (sl && P) { slashMesh.visible = true; slashMesh.position.set(P.x * SC, 1.0, P.y * SC); slashMesh.rotation.y = -sl.ang; slashMesh.material.opacity = 0.75 * sl.t / 0.16; slashMesh.material.color.copy(pcol(tier(S.gear.wep).color)).lerp(pcol('#ffffff'), 0.5); }
  else slashMesh.visible = false;
  const ap = game.aimPt;
  aimRing.visible = st === 'play' && !!ap && !ui.dlg && !ui.win;
  if (ap && aimRing.visible) { aimRing.position.set(ap.x * SC, 0.08, ap.y * SC); const s = 1 + 0.08 * Math.sin(tG * 6); aimRing.scale.set(s, 1, s); }
}
r3.render = function (dt) {
  syncWorld(dt);
  for (const f of mods.render) f(dt);
  r3.updateCamera(dt);
  renderer.setViewport(0, 0, VPW, H);
  renderer.render(scene, camera);
};
r3.resize = function (f) { if (renderer) { renderer.setPixelRatio(Math.min(f, 2)); renderer.setSize(W, H, false); } };
/** Debug/test stats. */
/** Build and track a view for an object created after the region was built (dynamic NPCs, spawned chests). */
r3.addObjView = function (o: MapObj) {
  if (!r3.ok || !world) return;
  const d = OBJECTS.get(o.k), md = d.model && MODELS[d.model]; if (!md || !md.build) return;
  const v = md.build(o, { X: (o.c + 0.5) * 2, Z: (o.r + 0.5) * 2, region: game.R }); if (!v) return;
  world.add(v.root); Object.defineProperty(o, '_v', { value: v, writable: true, configurable: true, enumerable: false });
  if (md.update) objViews.push({ o, v, md });
};
/** Scene / current region group (systems add pooled meshes to scene, region-scoped meshes to world). */
r3.scene3 = () => scene;
r3.world3 = () => world;
/** Re-apply ambience lighting (after changing r3.lightMul). */
r3.relight = () => { if (r3.ok) applyLight(); };
r3.stats = () => ({ geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, calls: renderer.info.render.calls, worldChildren: world ? world.children.length : 0 });
