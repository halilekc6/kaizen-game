/** Nature / coast / forest props: trees, plants, rocks, ores, shells, tide markers, nets, glowing mushrooms, moth lamps. Static (feet on y=0); small sway/glow animations. */
import * as THREE from 'three';
import { def, mat, G, M, Grp, rot, seg, col, clamp, lerp, sm, setE0, PAL, TAU } from './core';

const fm = (hex: number, o: any = {}) => mat(hex, Object.assign({ flatShading: true }, o));
const glow = (hex: number, i = 2) => mat(hex, { emissive: hex, emissiveIntensity: i });
/** smooth toward a target 0/1 stored in st.k */
export function tk(st: any, target: boolean | undefined, dt: number, rate = 8) { st.k += ((target ? 1 : 0) - st.k) * Math.min(1, dt * rate); return st.k; }

/* ---------------- trees ---------------- */
def('tree', (root, o, C) => {
  const sz = o.size, b = Grp(root); b.scale.setScalar(sz);
  const bark = fm(PAL.bark), lf = [fm(col(o.leaf, PAL.leaf)), fm(col(o.leaf2, PAL.leaf2))];
  const trunkG = Grp(b); M(G.frusLo, bark, 0, 0.7, 0, 0.3, 1.4, 0.3, trunkG);
  for (const a of [0.5, 2.6, 4.4]) rot(M(G.coneLo, bark, Math.sin(a) * 0.2, 0.08, Math.cos(a) * 0.2, 0.1, 0.35, 0.1, trunkG), 0.4 * Math.cos(a), 0, -0.4 * Math.sin(a));
  const can = Grp(b);
  M(G.ico, lf[0], 0, 2.1, 0, 0.95, 0.85, 0.95, can); M(G.ico, lf[1], -0.5, 1.75, 0.3, 0.65, 0.55, 0.65, can); M(G.ico, lf[1], 0.55, 1.85, -0.25, 0.6, 0.55, 0.6, can); M(G.ico, lf[0], 0.1, 2.65, 0.1, 0.55, 0.45, 0.55, can);
  if (o.snow) M(G.hemi, mat(PAL.snow), 0, 2.45, 0, 0.8, 0.45, 0.8, can);
  if (o.apples) for (const [x, y, z] of [[0.7, 2.0, 0.5], [-0.6, 1.8, 0.7], [0.2, 2.4, -0.8]]) M(G.sphLo, mat(0xc83a2a), x, y, z, 0.1, 0.1, 0.1, can, false);
  return {
    parts: { trunk: trunkG, canopy: can },
    anim(dt, s, st) {
      const k = tk(st, s.depleted, dt, 6), hit = s.hit ? 1 : 0, t = st.t;
      can.rotation.z = Math.sin(t * 0.9 + 1) * 0.015 + hit * Math.sin(t * 40) * 0.05; can.rotation.x = Math.sin(t * 0.7) * 0.012;
      can.visible = k < 0.5; trunkG.scale.y = lerp(1, 0.28, sm(k)); trunkG.position.x = hit * Math.sin(t * 40) * 0.02;
    },
  };
}, { cat: 'nature', instance: true, defaults: { size: 1 }, doc: 'Oak/birch-like tree (~3.4 tall). Options: size, leaf, leaf2, snow, apples. state.depleted = stump, state.hit = shake', partsDoc: ['trunk', 'canopy'] });

def('pine', (root, o) => {
  const sz = o.size, b = Grp(root); b.scale.setScalar(sz);
  M(G.cylLo, fm(PAL.bark), 0, 0.5, 0, 0.18, 1.0, 0.18, b);
  const g1 = fm(col(o.leaf, PAL.pine)), g2 = fm(col(o.leaf2, PAL.pine2));
  const can = Grp(b);
  for (let i = 0; i < 4; i++) {
    M(G.coneLo, i % 2 ? g2 : g1, 0, 1.2 + i * 0.7, 0, 1.0 - i * 0.2, 1.1, 1.0 - i * 0.2, can);
    if (o.snow) M(G.coneLo, mat(PAL.snow), 0, 1.38 + i * 0.7, 0, 0.84 - i * 0.18, 0.8, 0.84 - i * 0.18, can, false);
  }
  return { parts: { canopy: can }, anim(dt, s, st) { can.rotation.z = Math.sin(st.t * 1.1 + b.id) * 0.012 + (s.hit ? Math.sin(st.t * 40) * 0.04 : 0); b.scale.y = sz * (s.depleted ? 0.3 : 1); can.visible = !s.depleted; } };
}, { cat: 'nature', instance: true, defaults: { size: 1 }, doc: 'Pine (~4 tall). Options: size, leaf, leaf2, snow (Klokkenpiek)', partsDoc: ['canopy'] });

def('darkTree', (root, o, C) => {
  const sz = o.size, b = Grp(root); b.scale.setScalar(sz);
  const bark = fm(0x2e2630);
  seg(b, G.cylLo, bark, 0, 0, 0, 0.25, 1.2, 0.1, 0.22); seg(b, G.cylLo, bark, 0.25, 1.2, 0.1, -0.1, 2.3, -0.1, 0.16);
  seg(b, G.cylLo, bark, 0.15, 1.5, 0.1, 0.9, 2.2, 0.3, 0.07); seg(b, G.cylLo, bark, -0.05, 2.0, -0.1, -0.8, 2.7, -0.2, 0.07);
  const can = Grp(b), lf = fm(col(o.leaf, 0x2a2a4a)), lf2 = fm(0x3a2e5a);
  M(G.ico, lf, -0.1, 2.9, 0, 1.0, 0.7, 1.0, can); M(G.ico, lf2, 0.7, 2.5, 0.3, 0.55, 0.4, 0.55, can); M(G.ico, lf2, -0.9, 2.5, -0.1, 0.5, 0.4, 0.5, can);
  const gl = C.uniq(mat(0xb08aff, { emissive: 0x9060ff, emissiveIntensity: 1.5 })), orbs: THREE.Mesh[] = [];
  for (const [x, y, z] of [[0.5, 2.1, 0.6], [-0.6, 2.2, 0.4], [0.1, 1.9, -0.7]]) { M(G.cyl, fm(0x5a6a50), x, y + 0.25, z, 0.01, 0.4, 0.01, can, false); orbs.push(M(G.sphLo, gl, x, y, z, 0.1, 0.1, 0.1, can, false)); }
  return { parts: { canopy: can, orbs }, anim(dt, s, st) { can.rotation.z = Math.sin(st.t * 0.8) * 0.02; gl.emissiveIntensity = 1.2 + Math.sin(st.t * 2) * 0.5; orbs.forEach((m, i) => m.position.y = 2.1 + Math.sin(st.t * 1.5 + i) * 0.04); } };
}, { cat: 'nature', instance: true, defaults: { size: 1 }, doc: 'Twisted dark-forest tree with violet glow-fruit (Schemerwoud). Options: size, leaf', partsDoc: ['canopy', 'orbs'] });

def('deadTree', (root, o) => {
  const b = Grp(root); b.scale.setScalar(o.size); const bark = fm(o.snow ? 0x4a4048 : 0x4a3e36);
  seg(b, G.cylLo, bark, 0, 0, 0, 0.1, 1.6, 0, 0.2); seg(b, G.cylLo, bark, 0.1, 1.2, 0, 0.9, 2.1, 0.2, 0.08); seg(b, G.cylLo, bark, 0.1, 1.5, 0, -0.7, 2.3, -0.2, 0.08); seg(b, G.cylLo, bark, 0.1, 1.6, 0, 0.1, 2.5, -0.3, 0.07); seg(b, G.cylLo, bark, 0.6, 1.8, 0.15, 0.9, 2.6, 0.3, 0.04);
  if (o.snow) for (const [x, y] of [[0.1, 1.65], [0.5, 1.85]]) M(G.hemi, mat(PAL.snow), x, y, 0, 0.2, 0.1, 0.2, b, false);
  return {};
}, { cat: 'nature', instance: true, defaults: { size: 1 }, doc: 'Bare dead tree. Options: size, snow', partsDoc: [] });

def('palm', (root, o) => {
  const b = Grp(root); b.scale.setScalar(o.size); const bark = fm(0x8a6a44), lf = fm(0x4a8a4a);
  const pts = [[0, 0, 0], [0.1, 0.9, 0], [0.35, 1.7, 0], [0.75, 2.4, 0]];
  for (let i = 0; i < 3; i++) seg(b, G.cylLo, bark, pts[i][0], pts[i][1], 0, pts[i + 1][0], pts[i + 1][1], 0, 0.14 - i * 0.02);
  const crown = Grp(b, 0.75, 2.4, 0), fr: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) { const g = Grp(crown); g.rotation.y = i / 7 * TAU; fr.push(g); M(G.box, lf, 0, 0, 0.55, 0.28, 0.03, 1.1, g).rotation.x = 0.5; }
  for (const [x, z] of [[0.05, 0.1], [-0.07, -0.05]]) M(G.sphLo, fm(0x6a4a2a), x, -0.1, z, 0.1, 0.1, 0.1, crown);
  return { parts: { crown, fronds: fr }, anim(dt, s, st) { fr.forEach((g, i) => g.rotation.x = Math.sin(st.t * 1.3 + i) * 0.05); } };
}, { cat: 'nature', instance: true, defaults: { size: 1 }, doc: 'Coast palm (~3.2 tall). Options: size', partsDoc: ['crown', 'fronds'] });

/* ---------------- plants ---------------- */
def('bush', (root, o) => {
  const l = fm(col(o.leaf, PAL.leaf2)), l2 = fm(col(o.leaf2, PAL.moss)), b = Grp(root); b.scale.setScalar(o.size);
  M(G.ico, l, 0, 0.4, 0, 0.55, 0.42, 0.5, b); M(G.ico, l2, 0.4, 0.3, 0.2, 0.35, 0.3, 0.35, b); M(G.ico, l2, -0.35, 0.3, -0.2, 0.32, 0.28, 0.32, b);
  if (o.berries) for (const [x, y, z] of [[0.3, 0.55, 0.4], [-0.3, 0.5, 0.35], [0.05, 0.75, 0.1], [0.5, 0.35, -0.1]]) M(G.sphLo, mat(col(o.berries, 0xc02a4a)), x, y, z, 0.07, 0.07, 0.07, b, false);
  if (o.snow) M(G.hemi, mat(PAL.snow), 0, 0.7, 0, 0.4, 0.15, 0.36, b, false);
  return {};
}, { cat: 'nature', instance: true, defaults: { size: 1 }, doc: 'Bush. Options: size, leaf, leaf2, berries (color hex => berry bush), snow', partsDoc: [] });

def('flowers', (root, o) => {
  const cols = [0xf0d040, 0xe05a8a, 0xf0f0f0, 0x6a8aff], st = fm(0x4a7a30);
  const g = Grp(root); g.scale.setScalar(o.size);
  for (let i = 0; i < 5; i++) { const a = i * 1.7, r = 0.1 + (i % 3) * 0.12, x = Math.sin(a) * r, z = Math.cos(a) * r, h = 0.3 + (i % 2) * 0.12; M(G.cyl, st, x, h / 2, z, 0.012, h, 0.012, g, false); M(G.oct, mat(col(o.color, cols[i % 4])), x, h + 0.03, z, 0.06, 0.04, 0.06, g, false); }
  M(G.ico, st, 0, 0.06, 0, 0.3, 0.07, 0.3, g, false);
  return { anim(dt, s, st2) { g.rotation.z = Math.sin(st2.t * 1.5) * 0.03; } };
}, { cat: 'nature', instance: true, defaults: { size: 1 }, doc: 'Flower patch. Options: color, size', partsDoc: [] });

def('reeds', (root, o) => {
  const g = Grp(root), s = fm(col(o.color, 0x7a9a4a)), br = mat(0x6a4a2a), blades: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) { const a = i * 2.1, r = 0.05 + (i % 4) * 0.08, h = 0.9 + (i % 3) * 0.3; const m = M(G.cylLo, s, Math.sin(a) * r, h / 2, Math.cos(a) * r, 0.02, h, 0.02, g, false); blades.push(m); if (i % 2) M(G.cylLo, br, Math.sin(a) * r, h, Math.cos(a) * r, 0.045, 0.2, 0.045, g, false); }
  return { anim(dt, s2, st) { g.rotation.z = Math.sin(st.t * 1.2) * 0.04; } };
}, { cat: 'nature', instance: true, doc: 'Reeds / cattails (bog, coast). Options: color' });

def('tallGrass', (root, o) => {
  const g = Grp(root), s = fm(col(o.color, 0x6aa040)), s2 = fm(col(o.color2, 0x8ac050));
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.08 + (i % 3) * 0.1; const m = rot(M(G.coneLo, i % 2 ? s : s2, Math.sin(a) * r, 0.25, Math.cos(a) * r, 0.05, 0.5 + (i % 3) * 0.1, 0.02, g, false), Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2); m.rotation.y = a; }
  return { anim(dt, s3, st) { g.rotation.z = Math.sin(st.t * 1.8) * 0.05; } };
}, { cat: 'nature', instance: true, doc: 'Tall grass tuft. Options: color, color2' });

/* ---------------- rocks & ores ---------------- */
def('rock', (root, o) => {
  const c = col(o.color, PAL.stone), m = fm(c), m2 = fm(col(o.color2, PAL.stoneLight)), b = Grp(root); b.scale.setScalar(o.size);
  rot(M(G.dode, m, 0, 0.35, 0, 0.7, 0.5, 0.6, b), 0.2, 0.5, 0.1); rot(M(G.ico, m2, 0.55, 0.2, 0.25, 0.35, 0.26, 0.32, b), 0, 1, 0); rot(M(G.ico, m, -0.5, 0.18, -0.2, 0.3, 0.22, 0.28, b), 0.3, 2, 0);
  if (o.moss) M(G.hemi, fm(PAL.moss), 0, 0.68, 0, 0.45, 0.14, 0.4, b, false);
  if (o.snow) M(G.hemi, mat(PAL.snow), 0, 0.72, 0, 0.5, 0.2, 0.44, b, false);
  return {};
}, { cat: 'nature', instance: true, defaults: { size: 1 }, doc: 'Rock cluster (~0.9 tall). Options: size (2 = boulder), color, color2, moss, snow', partsDoc: [] });

const ORE_C: Record<string, number> = { koper: 0xc9774a, ijzer: 0xa8a0a8, steen: 0x9a958a, zilver: 0xcfe0f0, maanzilver: 0x9fe0f0, vonkstaal: 0xb08aff, zout: 0xf0f0f0 };
def('ore', (root, o, C) => {
  const kind = ORE_C[o.kind] !== undefined ? o.kind : 'koper', c = ORE_C[kind], emi = kind === 'maanzilver' || kind === 'vonkstaal';
  const b = Grp(root); b.scale.setScalar(o.size);
  const rk = fm(0x6a6660), dull = fm(0x56524e);
  const body = M(G.dode, rk, 0, 0.4, 0, 0.7, 0.55, 0.62, b); rot(body, 0.1, 0.6, 0);
  rot(M(G.ico, rk, 0.5, 0.2, 0.3, 0.3, 0.25, 0.3, b), 0, 1, 0);
  const nug = C.uniq(mat(c, { flatShading: true, metalness: kind === 'zout' ? 0 : 0.6, roughness: 0.4, emissive: emi ? c : undefined, emissiveIntensity: emi ? 0.8 : undefined })), ng: THREE.Mesh[] = [];
  for (const [x, y, z, s] of [[0.3, 0.72, 0.3, 0.2], [-0.35, 0.5, 0.4, 0.17], [0.1, 0.35, 0.55, 0.15], [-0.4, 0.75, -0.1, 0.16], [0.5, 0.45, -0.1, 0.14]]) ng.push(rot(M(G.oct, nug, x, y, z, s, s * 1.3, s, b), 0.3, x * 3, 0));
  return { parts: { nuggets: ng, mat: nug }, anim(dt, s, st) { const k = tk(st, s.depleted, dt, 6); ng.forEach(m => m.visible = k < 0.5); b.scale.setScalar(o.size * (1 - 0.15 * k)); if (emi) setE0(nug, c, (0.6 + Math.sin(st.t * 2) * 0.25) * (1 - k)); const hit = s.hit ? Math.sin(st.t * 45) * 0.02 : 0; b.position.x = hit; } };
}, { cat: 'nature', instance: true, defaults: { size: 1, kind: 'koper' }, doc: 'Ore rock. Options: kind koper|ijzer|steen|zilver|maanzilver|vonkstaal|zout, size. state.depleted = nuggets gone, state.hit = shake', partsDoc: ['nuggets'] });

def('iceRock', (root, o, C) => {
  const b = Grp(root); b.scale.setScalar(o.size);
  const im = C.uniq(mat(0xbfefff, { flatShading: true, roughness: 0.15, opacity: 0.85, emissive: 0x4a9aff, emissiveIntensity: 0.3 }));
  rot(M(G.oct, im, 0, 0.6, 0, 0.45, 0.9, 0.45, b), 0.1, 0.4, 0.1); rot(M(G.oct, im, 0.5, 0.35, 0.2, 0.28, 0.6, 0.28, b), 0, 1, -0.2); rot(M(G.oct, im, -0.45, 0.3, -0.1, 0.25, 0.5, 0.25, b), 0.1, 2, 0.3);
  M(G.hemi, mat(PAL.snow), 0, 0.0, 0, 0.9, 0.12, 0.9, b, false);
  return { anim(dt, s, st) { im.emissiveIntensity = 0.3 + Math.sin(st.t * 1.5) * 0.12; } };
}, { cat: 'nature', instance: true, defaults: { size: 1 }, doc: 'Ice crystal cluster (Klokkenpiek). Options: size' });

def('saltCrystal', (root, o, C) => {
  const b = Grp(root); b.scale.setScalar(o.size);
  const sm2 = mat(0xf4f4f0, { flatShading: true, roughness: 0.25, opacity: 0.92 });
  for (const [x, z, h, rx, rz] of [[0, 0, 0.9, 0.1, 0], [0.3, 0.1, 0.6, -0.3, 0.3], [-0.28, 0.05, 0.5, 0.2, -0.4], [0.05, -0.3, 0.55, -0.4, 0.1]]) rot(M(G.cylLo, sm2, x, h / 2, z, 0.12, h, 0.12, b), rx, 0, rz);
  M(G.dode, fm(0x9a8f80), 0, 0.1, 0, 0.5, 0.15, 0.45, b);
  return {};
}, { cat: 'nature', instance: true, defaults: { size: 1 }, doc: 'Salt crystals (Zoutkust)' });

/* ---------------- Zoutkust ---------------- */
def('shell', (root, o) => {
  const b = Grp(root); b.scale.setScalar(o.size); const c = col(o.color, 0xf0b8a8), m = mat(c, { flatShading: true, roughness: 0.4 }), m2 = mat(0xfff0e0, { flatShading: true });
  const f = Grp(b, 0, 0.05, 0);
  rot(M(G.hemi, m, 0, 0.0, 0, 0.3, 0.2, 0.26, f), 0.3, 0, 0);
  for (let i = -2; i <= 2; i++) rot(M(G.box, m2, i * 0.1, 0.12, 0.0, 0.015, 0.02, 0.26, f, false), 0.3, i * 0.2, 0);
  if (o.glow) { const g = glow(0x7affd8, 1.2); M(G.sphLo, g, 0, 0.35, 0, 0.07, 0.07, 0.07, b, false); }
  return {};
}, { cat: 'nature', instance: true, defaults: { size: 1 }, doc: 'Seashell. Options: color, size, glow (herinneringsschelp)' });

def('tideMarker', (root, o, C) => {
  const b = Grp(root), post = mat(0x5a4a38), band = [0x3a7ac0, 0x3a9ac0, 0xe0c040, 0xc0402a];
  M(G.cylLo, post, 0, 1.25, 0, 0.1, 2.5, 0.1, b); M(G.box, mat(0x6a5a48), 0, 0.05, 0, 0.5, 0.1, 0.5, b);
  for (let i = 0; i < 4; i++) { M(G.box, mat(band[i]), 0, 0.55 + i * 0.5, 0.1, 0.2, 0.12, 0.04, b, false); M(G.box, mat(0xf0f0f0), 0.0, 0.55 + i * 0.5, 0.125, 0.12, 0.02, 0.02, b, false); }
  const ptr = Grp(b, 0, 0.5, 0.14), pm = C.uniq(mat(0x70e0ff, { emissive: 0x30b0e0, emissiveIntensity: 1.2 }));
  M(G.pyr, pm, 0.0, 0, 0.0, 0.2, 0.18, 0.06, ptr, false).rotation.z = -Math.PI / 2;
  return { parts: { pointer: ptr }, anim(dt, s, st) { const lv = o.level !== undefined ? o.level : (s as any).level || 0; ptr.position.y = lerp(ptr.position.y, 0.5 + clamp(lv, 0, 3) * 0.5, Math.min(1, dt * 4)); } };
}, { cat: 'nature', instance: false, defaults: { level: 0 }, doc: 'Tide level post, 4 coloured bands. parts.pointer moves with option/state level 0..3 (pass state.level)', partsDoc: ['pointer'] });

def('net', (root, o) => {
  const b = Grp(root), wood = mat(PAL.wood), rope = mat(PAL.rope), twine = mat(0xc8b888, { opacity: 0.8 });
  for (const x of [-1.2, 1.2]) M(G.cylLo, wood, x, 0.9, 0, 0.06, 1.8, 0.06, b);
  M(G.cylLo, wood, 0, 1.7, 0, 0.03, 2.4, 0.03, b).rotation.z = Math.PI / 2;
  const sag = Grp(b);
  for (let i = 0; i < 7; i++) { const x = -1.0 + i * 0.33; M(G.box, twine, x, 1.0 - Math.sin(i / 6 * Math.PI) * -0.0, 0, 0.015, 1.4 - Math.sin(i / 6 * Math.PI) * 0.15, 0.015, sag, false).position.y = 0.95; }
  for (let j = 0; j < 4; j++) M(G.box, twine, 0, 0.5 + j * 0.3, 0, 2.2, 0.015, 0.015, sag, false);
  for (const [x, y] of [[-0.6, 0.45], [0.4, 0.5], [0.9, 0.7]]) M(G.sphLo, mat(0xd8c8a0), x, y, 0.02, 0.06, 0.06, 0.06, sag, false);
  M(G.sphLo, mat(0xd04a2a), -0.9, 0.5, 0.03, 0.08, 0.08, 0.08, sag, false);
  return { parts: { sag }, anim(dt, s, st) { sag.rotation.z = Math.sin(st.t * 1.1) * 0.02; sag.rotation.x = Math.sin(st.t * 0.9) * 0.03; } };
}, { cat: 'prop', instance: false, doc: 'Fishing net drying between two poles (2.4 wide)', partsDoc: ['sag'] });

def('crate', (root, o) => {
  const b = Grp(root), w = mat(col(o.color, PAL.plank)), d = mat(PAL.darkWood);
  M(G.box, w, 0, 0.35, 0, 0.7, 0.7, 0.7, b);
  for (const [x, z] of [[-0.33, -0.33], [0.33, -0.33], [-0.33, 0.33], [0.33, 0.33]]) M(G.box, d, x, 0.35, z, 0.06, 0.72, 0.06, b, false);
  M(G.box, d, 0, 0.35, 0.36, 0.7, 0.06, 0.02, b, false).rotation.z = 0.7;
  return {};
}, { cat: 'prop', instance: true, doc: 'Wooden crate (0.7). Options: color' });
def('barrel', (root, o) => {
  const b = Grp(root), w = mat(col(o.color, PAL.plank)), h = mat(PAL.iron, { metalness: 0.6 });
  M(G.cyl8, w, 0, 0.4, 0, 0.32, 0.8, 0.32, b); M(G.cyl8, w, 0, 0.4, 0, 0.36, 0.5, 0.36, b);
  for (const y of [0.15, 0.65]) M(G.cyl8, h, 0, y, 0, 0.35, 0.05, 0.35, b, false);
  return {};
}, { cat: 'prop', instance: true, doc: 'Barrel' });
def('buoy', (root, o) => {
  const b = Grp(root, 0, 0, 0), f = Grp(b, 0, 0.25, 0); M(G.sph, mat(0xd8402a), 0, 0.15, 0, 0.3, 0.3, 0.3, f); M(G.cyl, mat(0xf0f0f0), 0, 0.15, 0, 0.31, 0.1, 0.31, f); M(G.cylLo, mat(0x3a3a3a), 0, 0.6, 0, 0.03, 0.4, 0.03, f); M(G.sphLo, glow(0xffd070, 1.5), 0, 0.85, 0, 0.07, 0.07, 0.07, f, false);
  return { anim(dt, s, st) { f.position.y = 0.25 + Math.sin(st.t * 1.6) * 0.05; f.rotation.z = Math.sin(st.t * 1.1) * 0.08; } };
}, { cat: 'prop', doc: 'Bobbing buoy with lamp' });

/* ---------------- Schemerwoud ---------------- */
def('glowShroom', (root, o, C) => {
  const c = col(o.color, 0x6affc8), cm = C.uniq(mat(c, { emissive: c, emissiveIntensity: 0.7, flatShading: true, roughness: 0.6 })), st = fm(0xd8d0c0), b = Grp(root), caps: THREE.Mesh[] = [];
  b.scale.setScalar(o.size);
  [[0, 0, 0.7, 0.42], [0.45, 0.2, 0.4, 0.28], [-0.35, 0.3, 0.3, 0.22]].forEach(([x, z, h, r]) => { M(G.cylLo, st, x, h / 2, z, r * 0.25, h, r * 0.25, b); caps.push(M(G.hemi, cm, x, h - 0.02, z, r, r * 0.7, r, b)); });
  C.light(b, c, 0.8, 5, 0, 0.8, 0);
  for (const [x, z] of [[0.15, 0.3], [-0.2, -0.2]]) M(G.sphLo, cm, x, 0.07, z, 0.05, 0.05, 0.05, b, false);
  return { parts: { caps, glow: cm }, anim(dt, s, st2) { const k = 1 + Math.sin(st2.t * 1.7) * 0.25; cm.emissiveIntensity = 0.7 * k * (s.depleted ? 0.15 : 1); } };
}, { cat: 'nature', instance: false, defaults: { size: 1 }, doc: 'Glowing mushroom cluster (emissive, pulses). Options: color, size, light:true adds PointLight. state.depleted = dim (picked)', partsDoc: ['caps', 'glow'] });

def('mothLamp', (root, o, C) => {
  const b = Grp(root), iron = mat(PAL.iron, { metalness: 0.5 });
  M(G.cylLo, iron, 0, 1.2, 0, 0.05, 2.4, 0.05, b); M(G.box, iron, 0, 0.05, 0, 0.3, 0.1, 0.3, b); rot(M(G.cylLo, iron, 0.28, 2.35, 0, 0.03, 0.6, 0.03, b), 0, 0, 1.2);
  const lamp = Grp(b, 0.5, 2.1, 0);
  const lm = C.uniq(mat(0xffe2a0, { emissive: 0xffc860, emissiveIntensity: 2.2 }));
  M(G.cyl, iron, 0, 0.17, 0, 0.14, 0.04, 0.14, lamp); M(G.box, lm, 0, 0, 0, 0.2, 0.26, 0.2, lamp, false); M(G.pyr, iron, 0, 0.17, 0, 0.3, 0.14, 0.3, lamp);
  C.light(b, 0xffd070, 1.2, 8, 0.5, 2.1, 0);
  const moths: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) { const g = Grp(lamp); moths.push(g); M(G.box, mat(0xe8dcc0), -0.04, 0, 0, 0.07, 0.01, 0.05, g, false); M(G.box, mat(0xe8dcc0), 0.04, 0, 0, 0.07, 0.01, 0.05, g, false); }
  return { parts: { lamp, moths, lampMat: lm }, anim(dt, s, st) {
    const on = s.lit === false ? 0 : 1; lm.emissiveIntensity = (1.8 + Math.sin(st.t * 9) * 0.2) * on; lamp.rotation.z = Math.sin(st.t * 1.3) * 0.03;
    moths.forEach((g, i) => { const a = st.t * (1.6 + i * 0.5) + i * 2.1, r = 0.3 + i * 0.06; g.position.set(Math.cos(a) * r, 0.1 + Math.sin(a * 1.7) * 0.2, Math.sin(a) * r); g.rotation.z = Math.sin(st.t * 30 + i) * 0.5; g.rotation.y = -a; });
  } };
}, { cat: 'prop', instance: false, doc: 'Lamp post with orbiting moths (Schemerwoud). Options: light. state.lit=false snuffs it', partsDoc: ['lamp', 'moths', 'lampMat'] });

def('lanternPost', (root, o, C) => {
  const b = Grp(root), iron = mat(PAL.iron, { metalness: 0.5, roughness: 0.5 }), lm = C.uniq(mat(0xffe2a0, { emissive: 0xffb347, emissiveIntensity: 2 }));
  M(G.cyl8, iron, 0, 0.1, 0, 0.16, 0.2, 0.16, b); M(G.cyl8, iron, 0, 1.2, 0, 0.055, 2.2, 0.055, b);
  const lamp = Grp(b, 0, 2.3, 0); M(G.box, iron, 0, 0.0, 0, 0.3, 0.05, 0.3, lamp); M(G.box, lm, 0, 0.2, 0, 0.22, 0.32, 0.22, lamp, false); M(G.pyr, iron, 0, 0.42, 0, 0.34, 0.16, 0.34, lamp); M(G.sphLo, iron, 0, 0.55, 0, 0.04, 0.04, 0.04, lamp, false);
  for (const [x, z] of [[-0.11, -0.11], [0.11, -0.11], [-0.11, 0.11], [0.11, 0.11]]) M(G.box, iron, x, 0.2, z, 0.025, 0.34, 0.025, lamp, false);
  C.light(b, 0xffd27a, 1.4, 9, 0, 2.5, 0);
  return { parts: { lamp, lampMat: lm }, anim(dt, s, st) { const k = tk(st, s.lit !== false && (s.night !== false), dt, 5); lm.emissiveIntensity = (0.1 + 2.2 * k) * (1 + Math.sin(st.t * 11) * 0.04); setE0(lm, 0xffb347, lm.emissiveIntensity); } };
}, { cat: 'prop', instance: false, doc: 'Street lantern post (emissive). Options: light:true adds PointLight. state.lit/night false = dim', partsDoc: ['lamp', 'lampMat'] });
