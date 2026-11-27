/**
 * KMODELS core: registry, material/geometry caches, build context, animation state,
 * hurt/telegraph tint, instancing helper and disposal.
 *
 * Conventions (match the game):
 *  - world y-up, 1 tile = 2 world units, a human is ~2.0 units tall
 *  - every model stands with its feet / base on y = 0 and faces +Z
 *    (the engine sets root.rotation.y = Math.PI/2 - facingAngle, as in the current game)
 *  - colors are given as sRGB hex and converted with lin() (sRGB -> linear) like the game
 */
import * as THREE from 'three';

export const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ types */

/** Per-frame state passed to model.update(dt, state). All fields optional. */
export interface ModelState {
  /** ground speed in world units / second (human walk ~3, run ~7) */
  speed?: number;
  /** absolute time in seconds; if omitted the model keeps its own clock */
  t?: number;
  /** true = loop the attack animation; number 0..1 = attack progress driven by the engine */
  attacking?: boolean | number;
  /** seconds of hurt flash remaining (>0 = flashing white, like the game's e.flash) */
  hurtFlash?: number;
  /** true = blend into the death pose (and stay there) */
  dead?: boolean;
  /** boss phase 1..3 */
  phase?: number;
  /** 0..1 boss/enemy telegraph glow (red emissive) – use before a big attack */
  telegraph?: number;
  /** props: lever/switch/lantern on, chest/door/gate open, plate down, ore/tree depleted, tree being chopped */
  on?: boolean;
  open?: boolean;
  down?: boolean;
  lit?: boolean;
  night?: boolean;
  depleted?: boolean;
  hit?: boolean;
  /** boss split 0..1 (Koning Stilstand) */
  split?: number;
}

/** Internal animation state handed to builders (read-only for engine code). */
export interface AnimState {
  t: number;
  dt: number;
  /** smoothed speed */
  spd: number;
  /** gait phase (builders advance it) */
  ph: number;
  /** death blend 0..1 */
  dk: number;
  /** attack progress 0..1 (0 = not attacking) */
  atk: number;
  phase: number;
  /** generic blends for props (open/on) 0..1 */
  k: number;
  _ac: number;
  [extra: string]: any;
}

export interface ModelStats { meshes: number; drawCalls: number; triangles: number; lights: number }

export interface KModel<P = Record<string, any>> {
  name: string;
  root: THREE.Group;
  /** named parts the engine may animate (boss arms, lids, ...) */
  parts: P;
  opts: any;
  meta: ModelMeta;
  meshes: THREE.Mesh[];
  st: AnimState;
  update(dt: number, state?: ModelState): void;
  stats(): ModelStats;
  /** re-scan meshes after adding/removing children (e.g. hero tool change) */
  refresh(): void;
  [api: string]: any;
}

export interface BuildResult {
  parts?: Record<string, any>;
  anim?: (dt: number, s: ModelState, st: AnimState, m: KModel) => void;
  /** add extra methods to the model object */
  api?: (m: KModel) => void;
}

export type Builder = (root: THREE.Group, o: any, C: Ctx) => BuildResult | void;

export type Category = 'humanoid' | 'creature' | 'boss' | 'nature' | 'building' | 'prop' | 'dungeon';

export interface ModelMeta {
  cat: Category;
  /** default options merged under the caller's opts */
  defaults?: Record<string, any>;
  /** attack loop duration in seconds when state.attacking === true */
  atkDur?: number;
  /** true for static props that the engine should place with KMODELS.instance() */
  instance?: boolean;
  doc?: string;
  /** names of parts exposed in model.parts */
  partsDoc?: string[];
}

/* ------------------------------------------------------------------ math */

export function clamp(v: number, a: number, b: number) { return v < a ? a : v > b ? b : v; }
export function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
export function sm(t: number) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
/** attack curve: 0 -> windup value w (0..40%) -> strike value s (40..58%) -> back to 0 */
export function kf(p: number, w: number, s: number) {
  if (p <= 0 || p >= 1) return 0;
  if (p < 0.4) return w * sm(p / 0.4);
  if (p < 0.58) return lerp(w, s, sm((p - 0.4) / 0.18));
  return s * (1 - sm((p - 0.58) / 0.42));
}
/** deterministic PRNG */
export function rng(seed: number) {
  let s = (Math.abs(Math.floor(seed * 7919)) % 2147483646) + 1;
  return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/* ------------------------------------------------------------------ colors & materials */

const LC: Record<string, THREE.Color> = {};
/** sRGB hex -> linear THREE.Color (same as the game's lin()) */
export function lin(h: number): THREE.Color { return new THREE.Color(h).convertSRGBToLinear(); }
export function linC(h: number): THREE.Color { return LC[h] || (LC[h] = lin(h)); }

export type ColorIn = number | string | undefined | null;
/** accept 0xRRGGBB, '#rrggbb' or a palette key */
export function col(v: ColorIn, d: number, named?: Record<string, number>): number {
  if (v === undefined || v === null || (v as any) === false) return d;
  if (typeof v === 'number') return v;
  if (named && named[v] !== undefined) return named[v];
  if (v.charAt(0) === '#') return parseInt(v.slice(1), 16);
  return d;
}

export interface MatOpts {
  roughness?: number; metalness?: number; emissive?: number; emissiveIntensity?: number;
  flatShading?: boolean; opacity?: number; transparent?: boolean; side?: THREE.Side; depthWrite?: boolean;
}

const MC: Record<string, THREE.MeshStandardMaterial> = {};
/** shared cached MeshStandardMaterial. Never mutate the result – use ctx.uniq() for per-instance materials. */
export function mat(hex: number, o?: MatOpts): THREE.MeshStandardMaterial {
  o = o || {};
  const key = hex + '|' + (o.roughness ?? '') + '|' + (o.metalness ?? '') + '|' + (o.emissive ?? '') + '|' + (o.emissiveIntensity ?? '') + '|' +
    (o.flatShading ? 1 : 0) + '|' + (o.opacity ?? '') + '|' + (o.transparent ? 1 : 0) + '|' + (o.side ?? '') + '|' + (o.depthWrite === false ? 0 : 1);
  let m = MC[key];
  if (m) return m;
  const p: THREE.MeshStandardMaterialParameters = {
    color: lin(hex), roughness: o.roughness !== undefined ? o.roughness : 0.85, metalness: o.metalness || 0,
  };
  if (o.emissive !== undefined) { p.emissive = lin(o.emissive); p.emissiveIntensity = o.emissiveIntensity !== undefined ? o.emissiveIntensity : 1; }
  if (o.flatShading) p.flatShading = true;
  if (o.opacity !== undefined && o.opacity < 1) { p.transparent = true; p.opacity = o.opacity; }
  if (o.transparent) p.transparent = true;
  if (o.side !== undefined) p.side = o.side;
  if (o.depthWrite === false) p.depthWrite = false;
  m = new THREE.MeshStandardMaterial(p);
  m.userData.kmShared = true;
  MC[key] = m;
  return m;
}

/** common palette (sRGB hex) */
export const PAL = {
  wood: 0x6a4a2c, darkWood: 0x4a3220, plank: 0x8a6440, plankLight: 0xa07a50, bark: 0x4a3424, barkLight: 0x6a4a30,
  stone: 0x7a766e, stoneLight: 0x9a958a, stoneDark: 0x56525a, cobble: 0x6e6a66, dungeon: 0x4e4a54, dungeonLight: 0x625e68,
  moss: 0x5a7a34, leaf: 0x2c5426, leaf2: 0x386630, pine: 0x2a4f28, pine2: 0x3f6c35,
  iron: 0x3a3634, ironLight: 0x5a5a60, gold: 0xe2b33c, straw: 0xd8c48a, thatch: 0xc19a52, cream: 0xd8ccb2,
  roofRed: 0xa8452e, slate: 0x4a5468, snow: 0xeef4fa, ice: 0xbfefff, rope: 0xb89a6a, cloth: 0xc8b89a,
  fireO: 0xff7a1a, fireI: 0xffd27a, window: 0xffd27a,
};

const _hurtC = new THREE.Color(0.9, 0.9, 0.9);
const _teleC = new THREE.Color(0.9, 0.06, 0.04);
const VARIANTS: Record<string, THREE.Material> = {};
function variant(m: THREE.Material, kind: string): THREE.Material {
  const key = m.uuid + kind;
  let v = VARIANTS[key];
  if (!v) {
    const c = (m as THREE.MeshStandardMaterial).clone();
    c.userData = { kmShared: true };
    if ((c as any).emissive) { (c as any).emissive.copy(kind === 'hurt' ? _hurtC : _teleC); (c as any).emissiveIntensity = 1; }
    VARIANTS[key] = v = c;
  }
  return v;
}

/* ------------------------------------------------------------------ geometries */

const GC: Record<string, THREE.BufferGeometry> = {};
/** cached custom geometry by key */
export function geo(key: string, fn: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = GC[key];
  if (!g) { g = GC[key] = fn(); g.userData.kmShared = true; }
  return g;
}

/** unit primitive geometries (radius 1 / size 1, centred unless noted). Shared by every model. */
export const G: Record<string, THREE.BufferGeometry> = {} as any;
function initGeo() {
  const add = (k: string, g: THREE.BufferGeometry) => { g.userData.kmShared = true; GC['G.' + k] = g; G[k] = g; };
  add('box', new THREE.BoxGeometry(1, 1, 1));
  add('sph', new THREE.SphereGeometry(1, 18, 12));
  add('sphLo', new THREE.SphereGeometry(1, 8, 6));
  add('hemi', new THREE.SphereGeometry(1, 14, 6, 0, TAU, 0, Math.PI / 2)); // dome, flat side at y=0 (open)
  add('hull', new THREE.SphereGeometry(1, 14, 6, 0, TAU, Math.PI / 2, Math.PI / 2)); // bowl, open top at y=0
  add('cyl', new THREE.CylinderGeometry(1, 1, 1, 12));
  add('cylLo', new THREE.CylinderGeometry(1, 1, 1, 6));
  add('cyl8', new THREE.CylinderGeometry(1, 1, 1, 8));
  add('tube', new THREE.CylinderGeometry(1, 1, 1, 14, 1, true));
  add('frus', new THREE.CylinderGeometry(0.72, 1, 1, 10));
  add('frusLo', new THREE.CylinderGeometry(0.6, 1, 1, 6));
  add('cone', new THREE.ConeGeometry(1, 1, 10));
  add('coneLo', new THREE.ConeGeometry(1, 1, 5));
  const c4 = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); c4.rotateY(Math.PI / 4); add('pyr', c4); // unit square base pyramid
  add('ico', new THREE.IcosahedronGeometry(1, 0));
  add('dode', new THREE.DodecahedronGeometry(1, 0));
  add('oct', new THREE.OctahedronGeometry(1, 0));
  add('tet', new THREE.TetrahedronGeometry(1, 0));
  add('torus', new THREE.TorusGeometry(1, 0.08, 6, 20));
  add('torusThin', new THREE.TorusGeometry(1, 0.035, 5, 20));
  add('arch', new THREE.TorusGeometry(1, 0.2, 4, 9, Math.PI)); // blocky stone arch (half ring in xy)
  // gable prism: base 1 wide (x) at y=0, apex y=1, ridge along z, length 1 (centred)
  const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.lineTo(0.5, 0); sh.lineTo(0, 1); sh.lineTo(-0.5, 0);
  const gb = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); gb.translate(0, 0, -0.5); add('gable', gb);
  // half cylinder dome along x (chest lids): flat side at y=0
  const hc = new THREE.CylinderGeometry(1, 1, 1, 10, 1, false, 0, Math.PI); hc.rotateZ(Math.PI / 2); add('halfCyl', hc);
  // lily pad: notched disc
  add('pad', new THREE.CylinderGeometry(1, 1, 1, 16, 1, false, 0.35, TAU - 0.7));
  // bat wing shape (from the game)
  const ws = new THREE.Shape(); ws.moveTo(0, 0.05); ws.lineTo(0.95, 0.3); ws.lineTo(0.85, -0.05); ws.lineTo(0.62, -0.2); ws.lineTo(0.4, -0.08); ws.lineTo(0.18, -0.22); ws.lineTo(0, -0.08);
  const wg = new THREE.ShapeGeometry(ws); wg.rotateX(-Math.PI / 2); add('batWing', wg);
}
initGeo();

/* ------------------------------------------------------------------ mesh helpers */

/** create a mesh, position + scale it, cast/receive shadows, add to parent */
export function M(g: THREE.BufferGeometry, m: THREE.Material, x?: number, y?: number, z?: number, sx?: number, sy?: number, sz?: number, parent?: THREE.Object3D, shadow?: boolean): THREE.Mesh {
  const me = new THREE.Mesh(g, m);
  me.position.set(x || 0, y || 0, z || 0);
  if (sx !== undefined) me.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
  me.castShadow = shadow !== false; me.receiveShadow = true;
  if (parent) parent.add(me);
  return me;
}
/** empty group (pivot) */
export function Grp(parent?: THREE.Object3D, x?: number, y?: number, z?: number): THREE.Group {
  const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0);
  if (parent) parent.add(g);
  return g;
}
export function rot<T extends THREE.Object3D>(o: T, x?: number, y?: number, z?: number): T { o.rotation.set(x || 0, y || 0, z || 0); return o; }

const _Y = new THREE.Vector3(0, 1, 0), _va = new THREE.Vector3();
/** a y-axis primitive (cyl/box/cone) stretched from point a to point b with radius/half-width r (cones point at b) */
export function seg(parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, shadow?: boolean, rz?: number): THREE.Mesh {
  _va.set(bx - ax, by - ay, bz - az);
  const len = _va.length() || 1e-4; _va.divideScalar(len);
  const me = M(g, m, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, r, len, rz === undefined ? r : rz, parent, shadow);
  me.quaternion.setFromUnitVectors(_Y, _va);
  return me;
}

/* ------------------------------------------------------------------ build context */

export interface FlameRec { g: THREE.Group; f1: THREE.Mesh; f2: THREE.Mesh; ph: number; s: number }
export interface LightRec { l: THREE.PointLight; base: number; ph: number }

export class Ctx {
  root: THREE.Group;
  o: any;
  own: THREE.Material[] = [];
  ownGeo: THREE.BufferGeometry[] = [];
  flames: FlameRec[] = [];
  lights: LightRec[] = [];
  rand: () => number;
  constructor(root: THREE.Group, o: any) { this.root = root; this.o = o; this.rand = rng(o.seed || 1); }
  /** per-instance material clone (safe to recolor / fade). Its emissive base is userData.e0 – change that, not .emissive */
  uniq(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
    const c = m.clone();
    c.userData = { kmOwn: true, e0: c.emissive.clone() };
    this.own.push(c);
    return c;
  }
  /** two-cone flickering flame; base at (x,y,z). Animated automatically by the core. */
  flame(parent: THREE.Object3D, x: number, y: number, z: number, s?: number): THREE.Group {
    const g = Grp(parent, x, y, z); s = s || 1; g.scale.setScalar(s);
    const f1 = M(G.cone, mat(PAL.fireO, { emissive: 0xff4a00, emissiveIntensity: 2.5, opacity: 0.9 }), 0, 0.3, 0, 0.3, 0.75, 0.3, g, false);
    const f2 = M(G.cone, mat(PAL.fireI, { emissive: 0xffc040, emissiveIntensity: 3, opacity: 0.95 }), 0, 0.22, 0, 0.16, 0.48, 0.16, g, false);
    this.flames.push({ g, f1, f2, ph: this.rand() * 6, s });
    return g;
  }
  /** point light – only created when opts.light === true (lights are expensive; the engine budgets them) */
  light(parent: THREE.Object3D, hex: number, intensity: number, dist: number, x: number, y: number, z: number): THREE.PointLight | null {
    if (!this.o.light) return null;
    const l = new THREE.PointLight(lin(hex), intensity, dist, 2);
    l.position.set(x, y, z); parent.add(l);
    this.lights.push({ l, base: intensity, ph: this.rand() * 6 });
    return l;
  }
}

/** set an own (ctx.uniq) material's base emissive */
export function setE0(m: THREE.MeshStandardMaterial, hex: number | THREE.Color, intensity?: number) {
  const e0: THREE.Color = m.userData.e0;
  if (typeof hex === 'number') e0.copy(linC(hex)); else e0.copy(hex);
  if (intensity !== undefined) m.emissiveIntensity = intensity;
}

/* ------------------------------------------------------------------ registry */

interface Def { name: string; build: Builder; meta: ModelMeta }
const DEFS: Record<string, Def> = {};
const ORDER: string[] = [];

/** register a model builder */
export function def(name: string, build: Builder, meta?: ModelMeta) {
  if (!DEFS[name]) ORDER.push(name);
  DEFS[name] = { name, build, meta: meta || { cat: 'prop' } };
}
/** register `name` as a copy of `base` with different default options / meta */
export function alias(name: string, base: string, defaults?: Record<string, any>, meta?: Partial<ModelMeta>) {
  const b = DEFS[base]; if (!b) throw new Error('alias: unknown base ' + base);
  def(name, b.build, Object.assign({}, b.meta, meta || {}, { defaults: Object.assign({}, b.meta.defaults || {}, defaults || {}) }));
}
/** register `name` = `base` builder plus extra parts/animation (post(root,o,C,res) may return a replacement/extended result) */
export function extend(name: string, base: string, defaults: Record<string, any>, meta: Partial<ModelMeta>, post: (root: THREE.Group, o: any, C: Ctx, res: BuildResult) => BuildResult | void) {
  const b = DEFS[base]; if (!b) throw new Error('extend: unknown base ' + base);
  def(name, (root, o, C) => { const r = (b.build(root, o, C) || {}) as BuildResult; return post(root, o, C, r) || r; },
    Object.assign({}, b.meta, meta, { defaults: Object.assign({}, b.meta.defaults || {}, defaults) }));
}
/** list model names, optionally filtered by category */
export function list(cat?: Category): string[] { return ORDER.filter(n => !cat || DEFS[n].meta.cat === cat); }
export function meta(name: string): ModelMeta { return DEFS[name] && DEFS[name].meta; }
export function has(name: string) { return !!DEFS[name]; }

const NOSTATE: ModelState = {};

function scanMeshes(root: THREE.Object3D, out: THREE.Mesh[]) {
  out.length = 0;
  root.traverse(o => { if ((o as THREE.Mesh).isMesh) { const me = o as THREE.Mesh; if (!me.userData.km0) me.userData.km0 = me.material; out.push(me); } });
}

/** build a model instance: { root, parts, update(dt, state), stats(), ... } */
export function make<P = Record<string, any>>(name: string, opts?: Record<string, any>): KModel<P> {
  const d = DEFS[name];
  if (!d) throw new Error('KMODELS: unknown model "' + name + '"');
  const o = Object.assign({}, d.meta.defaults || {}, opts || {});
  const root = new THREE.Group(); root.name = name;
  const C = new Ctx(root, o);
  const r = (d.build(root, o, C) || {}) as BuildResult;
  const st: AnimState = { t: 0, dt: 0, spd: 0, ph: 0, dk: 0, atk: 0, phase: 1, k: 0, _ac: 0 };
  const meshes: THREE.Mesh[] = [];
  scanMeshes(root, meshes);
  const own = C.own, flames = C.flames, lights = C.lights;
  const atkDur = d.meta.atkDur || 0.8;
  let tint: string | null = null;
  const anim = r.anim;
  const model: KModel<P> = {
    name, root, parts: (r.parts || {}) as P, opts: o, meta: d.meta, meshes, st,
    refresh() { scanMeshes(root, meshes); tint = '__'; },
    update(dt: number, s?: ModelState) {
      s = s || NOSTATE;
      dt = Math.min(dt || 0, 0.1);
      st.dt = dt;
      st.t = s.t !== undefined ? s.t : st.t + dt;
      const sp = s.speed || 0;
      st.spd += (sp - st.spd) * Math.min(1, dt * 10);
      st.dk += ((s.dead ? 1 : 0) - st.dk) * Math.min(1, dt * (s.dead ? 3.5 : 8));
      if (typeof s.attacking === 'number') { st.atk = clamp(s.attacking, 0, 1); st._ac = 0; }
      else if (s.attacking && !s.dead) { st._ac = (st._ac + dt / atkDur) % 1; st.atk = st._ac; }
      else { st._ac = 0; st.atk = 0; }
      st.phase = s.phase || 1;
      if (anim) anim(dt, s, st, model);
      // flames & lights flicker (no allocation)
      for (let i = 0; i < flames.length; i++) {
        const f = flames[i], q = 1 + 0.12 * Math.sin(st.t * 17 + f.ph) + 0.05 * Math.sin(st.t * 31 + f.ph * 2);
        f.f1.scale.set(0.3 * q, 0.75 * (2 - q), 0.3 * q); f.f2.scale.set(0.16, 0.48 * q, 0.16); f.f1.rotation.y = st.t * 2 + f.ph;
      }
      for (let i = 0; i < lights.length; i++) {
        const L = lights[i]; if (L.l.visible) L.l.intensity = L.base * (0.82 + 0.18 * Math.sin(st.t * 13 + L.ph) + 0.08 * Math.sin(st.t * 29 + L.ph * 3));
      }
      // tint: hurt (white) wins over telegraph (red)
      const want = (s.hurtFlash || 0) > 0 ? 'hurt' : (s.telegraph || 0) > 0.05 ? 'tele' : null;
      if (want !== tint) {
        for (let i = 0; i < meshes.length; i++) {
          const me = meshes[i], base = me.userData.km0 as THREE.Material;
          if (!base || base.userData.kmOwn || (base as any).isMeshStandardMaterial !== true) continue;
          me.material = want ? variant(base, want) : base;
        }
        tint = want;
      }
      for (let i = 0; i < own.length; i++) {
        const m = own[i] as THREE.MeshStandardMaterial;
        if (want === 'hurt') m.emissive.copy(_hurtC);
        else if (want === 'tele') m.emissive.copy(m.userData.e0).lerp(_teleC, clamp(s.telegraph || 0, 0, 1));
        else m.emissive.copy(m.userData.e0);
      }
    },
    stats() { return stats(model); },
  };
  (model as any)._ctx = C;
  if (r.api) r.api(model as any);
  return model;
}

/** replace a mesh's base material at runtime (keeps hurt/telegraph tint working) */
export function setBase(me: THREE.Mesh, m: THREE.Material) { me.userData.km0 = m; me.material = m; }

export function stats(model: KModel): ModelStats {
  let meshes = 0, draw = 0, tris = 0, lights = 0;
  model.root.traverse(o => {
    if ((o as THREE.Light).isLight) { lights++; return; }
    if (!(o as THREE.Mesh).isMesh) return;
    meshes++;
    let vis = true; for (let p: THREE.Object3D | null = o; p; p = p.parent) { if (!p.visible) { vis = false; break; } if (p === model.root) break; }
    if (!vis) return;
    draw++;
    const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry;
    tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  return { meshes, drawCalls: draw, triangles: Math.round(tris), lights };
}

/** remove the model from its parent and free per-instance resources (shared caches stay alive) */
export function dispose(model: KModel) {
  if (!model || !model.root) return;
  if (model.root.parent) model.root.parent.remove(model.root);
  const C: Ctx = (model as any)._ctx;
  if (C) { C.own.forEach(m => m.dispose()); C.ownGeo.forEach(g => g.dispose()); C.own.length = 0; }
  model.root.traverse(o => { if ((o as THREE.PointLight).isLight && (o as any).shadow && (o as any).shadow.map) (o as any).shadow.map.dispose(); });
}

/** free ALL cached materials & geometries (only on full teardown) */
export function disposeAll() {
  for (const k in MC) { MC[k].dispose(); delete MC[k]; }
  for (const k in VARIANTS) { VARIANTS[k].dispose(); delete VARIANTS[k]; }
  for (const k in GC) { if (k.indexOf('G.') !== 0) { GC[k].dispose(); delete GC[k]; } }
}

/* ------------------------------------------------------------------ instancing */

export interface InstanceXform { x: number; y?: number; z: number; ry?: number; s?: number; sy?: number }
export interface InstanceOpts { jitter?: number; seed?: number; shadows?: boolean }

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
/**
 * Bake a static model into InstancedMeshes: one InstancedMesh per unique (geometry, material) pair,
 * so N trees of type 'oak' cost ~2-3 draw calls total. Returns a Group to add to the scene.
 * items: [{x, y?, z, ry?, s?, sy?}] or THREE.Matrix4[]. Instances are static (no per-instance animation);
 * flames/lights inside the model are baked as static meshes / skipped.
 */
export function instance(name: string, opts: Record<string, any> | null, items: Array<InstanceXform | THREE.Matrix4>, io?: InstanceOpts): THREE.Group {
  io = io || {};
  const md = make(name, Object.assign({}, opts || {}, { light: false }));
  md.update(0, { t: 0 });
  md.root.updateMatrixWorld(true);
  const groups: Record<string, { g: THREE.BufferGeometry; m: THREE.Material; mats: THREE.Matrix4[]; cast: boolean }> = {};
  const keys: string[] = [];
  md.root.traverse(o => {
    if (!(o as THREE.Mesh).isMesh) return;
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return;
    const me = o as THREE.Mesh, m = me.material as THREE.Material;
    const k = me.geometry.uuid + '|' + m.uuid;
    if (!groups[k]) { groups[k] = { g: me.geometry, m, mats: [], cast: me.castShadow }; keys.push(k); }
    groups[k].mats.push(me.matrixWorld.clone());
  });
  const out = new THREE.Group(); out.name = name + '#instanced';
  const R = rng(io.seed || 7);
  const N = items.length;
  const xf: THREE.Matrix4[] = [];
  const tint: number[] = [];
  for (let i = 0; i < N; i++) {
    const it = items[i] as any;
    if (it.isMatrix4) xf.push(it);
    else {
      _q.setFromEuler(_e.set(0, it.ry || 0, 0)); const sc = it.s || 1;
      xf.push(new THREE.Matrix4().compose(_p.set(it.x, it.y || 0, it.z), _q, _s.set(sc, sc * (it.sy || 1), sc)));
    }
    tint.push(io.jitter ? 1 - io.jitter * R() : 1);
  }
  keys.forEach(k => {
    const gr = groups[k], n = gr.mats.length * N;
    const im = new THREE.InstancedMesh(gr.g, gr.m, n);
    let idx = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < gr.mats.length; j++) {
      _m4.multiplyMatrices(xf[i], gr.mats[j]); im.setMatrixAt(idx, _m4);
      if (io.jitter) { _c.setRGB(tint[i], tint[i], tint[i]); im.setColorAt(idx, _c); }
      idx++;
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = io.shadows !== false && gr.cast; im.receiveShadow = true;
    im.frustumCulled = false; // r128 does not compute per-instance bounds
    out.add(im);
  });
  dispose(md);
  return out;
}
