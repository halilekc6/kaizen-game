/** Humanoids: generic `human` (data-driven NPCs), `hero` (class gear + tiers), shared biped rig/animation and hand tools. */
import * as THREE from 'three';
import { def, mat, G, M, Grp, rot, col, clamp, lerp, kf, Ctx, AnimState, ModelState, KModel, setBase, PAL, ColorIn } from './core';

/* ------------------------------------------------------------------ option types */

export type HairStyle = 'short' | 'long' | 'bun' | 'ponytail' | 'spiky' | 'mohawk' | 'bald';
export type HatType = 'none' | 'hood' | 'wizard' | 'helmet' | 'straw' | 'crown' | 'cap';
export type BeardType = 'none' | 'short' | 'long' | 'mustache';
export type ToolName = 'sword' | 'bow' | 'staff' | 'axe' | 'pickaxe' | 'rod' | 'hammer' | 'lantern' | 'book' | 'grapple';
export type AttackStyle = 'slash' | 'chop' | 'thrust' | 'bow' | 'cast' | 'slam' | 'punch';

export interface HumanOptions {
  /** hex or one of SKIN keys: light, fair, tan, olive, brown, dark, green, pale */
  skin?: ColorIn; hair?: ColorIn; hairStyle?: HairStyle;
  shirt?: ColorIn; sleeve?: ColorIn; pants?: ColorIn; boots?: ColorIn; belt?: ColorIn; eye?: ColorIn;
  hat?: HatType; hatColor?: ColorIn; plume?: ColorIn;
  beard?: BeardType; beardColor?: ColorIn;
  /** cape color (falsy = none) */
  cape?: ColorIn;
  /** apron color (falsy = none) */
  apron?: ColorIn;
  /** robe/skirt color or true (= shirt color) */
  robe?: ColorIn | boolean;
  build?: 'normal' | 'stout' | 'slim';
  /** overall scale, e.g. 0.8 child / old, 1.1 big guard */
  height?: number;
  /** item in the right hand */
  held?: ToolName | null;
  heldTier?: number;
  attackStyle?: AttackStyle;
}

export interface HeroOptions {
  cls?: 'krijger' | 'boogschutter' | 'magier';
  /** 0 oefen, 1 brons, 2 ijzer, 3 staal, 4 mithril, 5 sterrenmetaal */
  tier?: number;
  /** armor tier (defaults to tier) */
  armor?: number;
  tool?: ToolName | null;
  skin?: ColorIn; hair?: ColorIn; hairStyle?: HairStyle;
}

export interface BipedRig {
  body: THREE.Group; legL: THREE.Group; legR: THREE.Group; armL: THREE.Group; armR: THREE.Group;
  torso: THREE.Mesh; head: THREE.Group; hand: THREE.Group; handL: THREE.Group; cape?: THREE.Group;
}

export const SKIN: Record<string, number> = { light: 0xf0c8a0, fair: 0xe8b890, tan: 0xd9a87e, olive: 0xb98a5e, brown: 0x8d5a3a, dark: 0x5e3a24, green: 0x8ab06a, pale: 0xe6e1cf };

/* ------------------------------------------------------------------ tiers */

export const TIER_NAMES = ['oefen', 'brons', 'ijzer', 'staal', 'mithril', 'sterrenmetaal'];
const TIER_DEF = [
  { c: 0x9a7a52, m: 0.15, r: 0.75 },
  { c: 0xc0844a, m: 0.85, r: 0.36 },
  { c: 0x8e949c, m: 0.8, r: 0.42 },
  { c: 0xd4d9e0, m: 0.92, r: 0.24 },
  { c: 0x9fe0f0, m: 0.9, r: 0.2, e: 0x1a6a80, ei: 0.6 },
  { c: 0x8a6aff, m: 0.85, r: 0.22, e: 0x5a30d0, ei: 1.0 },
];
const ORB_C = [0xff8a2a, 0xffc84a, 0x7aff6a, 0x8be4ff, 0xe0fbff, 0xd08aff];
const ORB_E = [0xff6a10, 0xffb020, 0x30e040, 0x40c8ff, 0xa0f0ff, 0xa040ff];
const TRIM_C = [0x6a4a2c, 0x8a5a2a, 0x5a5a60, 0xc9a03a, 0x4ac0e0, 0xffd060];
export function tierMat(t: number) { const d = TIER_DEF[clamp(t | 0, 0, 5)]; return mat(d.c, { metalness: d.m, roughness: d.r, emissive: d.e, emissiveIntensity: d.ei }); }
export function orbMat(t: number) { t = clamp(t | 0, 0, 5); return mat(ORB_C[t], { emissive: ORB_E[t], emissiveIntensity: 2.4 }); }
export function trimMat(t: number) { return mat(TRIM_C[clamp(t | 0, 0, 5)], { metalness: t >= 3 ? 0.8 : 0.3, roughness: 0.4, emissive: t >= 4 ? TRIM_C[t] : undefined, emissiveIntensity: t >= 4 ? 0.35 : undefined }); }

/* ------------------------------------------------------------------ tools (hang along -y from the hand) */

export interface ToolGroup extends THREE.Group { tierMeshes?: THREE.Mesh[]; orb?: THREE.Mesh }

export function buildTool(name: ToolName, tier: number): ToolGroup {
  const t = new THREE.Group() as ToolGroup; t.name = 'tool:' + name; t.tierMeshes = [];
  const wood = mat(PAL.wood), dark = mat(0x2a2420), gold = mat(0xc9a03a, { metalness: 0.8, roughness: 0.35 }), tm = tierMat(tier);
  const T = (me: THREE.Mesh) => { t.tierMeshes!.push(me); return me; };
  switch (name) {
    case 'sword':
      M(G.cyl, dark, 0, -0.02, 0, 0.032, 0.22, 0.032, t);
      M(G.sphLo, gold, 0, 0.1, 0, 0.05, 0.05, 0.05, t);
      M(G.box, gold, 0, -0.14, 0, 0.28, 0.05, 0.08, t);
      T(M(G.box, tm, 0, -0.62, 0, 0.08, 0.92, 0.026, t));
      T(rot(M(G.box, tm, 0, -1.1, 0, 0.056, 0.056, 0.026, t), 0, 0, Math.PI / 4));
      break;
    case 'bow': {
      const arc = M(G.torus, tier >= 3 ? trimMat(tier) : wood, 0, 0, 0, 0.55, 0.55, 0.4, t); arc.rotation.set(0, Math.PI / 2, Math.PI / 2);
      arc.scale.set(0.55, 0.55, 0.45);
      M(G.box, mat(0xdedede), 0, 0, 0, 0.012, 1.1, 0.012, t, false);
      T(M(G.box, tm, 0, 0, 0.02, 0.05, 0.16, 0.06, t));
      break;
    }
    case 'staff': {
      M(G.cyl, wood, 0, 0.25, 0, 0.035, 1.75, 0.035, t);
      T(M(G.cyl, tm, 0, 1.02, 0, 0.05, 0.08, 0.05, t));
      for (const s of [-1, 1]) T(rot(M(G.cone, tm, s * 0.07, 1.16, 0, 0.03, 0.2, 0.03, t), 0, 0, -s * 0.35));
      t.orb = M(G.sph, orbMat(tier), 0, 1.22, 0, 0.12, 0.12, 0.12, t, false);
      break;
    }
    case 'axe':
      M(G.cyl, wood, 0, -0.35, 0, 0.03, 0.85, 0.03, t);
      T(M(G.box, tm, 0.1, -0.72, 0, 0.22, 0.2, 0.04, t));
      T(M(G.box, tm, 0.22, -0.72, 0, 0.05, 0.28, 0.05, t));
      break;
    case 'pickaxe':
      M(G.cyl, wood, 0, -0.35, 0, 0.03, 0.85, 0.03, t);
      T(rot(M(G.cone, tm, 0.18, -0.74, 0, 0.045, 0.36, 0.045, t), 0, 0, -Math.PI / 2 + 0.25));
      T(rot(M(G.cone, tm, -0.18, -0.74, 0, 0.045, 0.36, 0.045, t), 0, 0, Math.PI / 2 - 0.25));
      break;
    case 'hammer':
      M(G.cyl, wood, 0, -0.3, 0, 0.03, 0.7, 0.03, t);
      T(M(G.box, tm, 0, -0.66, 0, 0.3, 0.14, 0.14, t));
      break;
    case 'rod':
      M(G.cyl, wood, 0, -0.95, 0, 0.018, 1.9, 0.018, t);
      M(G.cyl, mat(0xeeeeee), 0, -1.9, 0.0, 0.004, 0.4, 0.004, t, false);
      M(G.sphLo, mat(0xd83a2a), 0, -2.1, 0, 0.04, 0.04, 0.04, t, false);
      break;
    case 'lantern':
      M(G.cyl, dark, 0, -0.08, 0, 0.012, 0.16, 0.012, t, false);
      M(G.box, dark, 0, -0.22, 0, 0.16, 0.03, 0.16, t);
      M(G.box, mat(0xffd27a, { emissive: 0xffb347, emissiveIntensity: 2 }), 0, -0.31, 0, 0.12, 0.16, 0.12, t, false);
      M(G.pyr, dark, 0, -0.18, 0, 0.17, 0.06, 0.17, t);
      break;
    case 'grapple': {
      M(G.cyl, wood, 0, -0.1, 0, 0.035, 0.4, 0.035, t);
      T(M(G.box, tm, 0, -0.34, 0, 0.12, 0.1, 0.12, t));
      for (const s of [-1, 1]) T(rot(M(G.cone, tm, s * 0.09, -0.46, 0, 0.035, 0.2, 0.035, t), 0, 0, -s * 0.5 + Math.PI));
      T(rot(M(G.cone, tm, 0, -0.48, 0, 0.035, 0.2, 0.035, t), Math.PI, 0, 0));
      M(G.torus, mat(PAL.rope), 0, -0.04, 0.05, 0.12, 0.12, 0.12, t, false);
      break;
    }
    case 'book':
      rot(M(G.box, mat(0x7a2a2a), 0, -0.05, 0.08, 0.22, 0.3, 0.06, t), 0.3, 0, 0);
      break;
  }
  return t;
}

/* ------------------------------------------------------------------ rig */

export function humanRig(root: THREE.Object3D, o: HumanOptions): BipedRig {
  const skin = mat(col(o.skin, 0xd9a87e, SKIN)), shirt = mat(col(o.shirt, 0x3b6ea5)), pants = mat(col(o.pants, 0x3b3026)), boots = mat(col(o.boots, 0x2a2018));
  const sleeve = o.sleeve ? mat(col(o.sleeve, 0)) : shirt;
  const w = o.build === 'stout' ? 1.16 : o.build === 'slim' ? 0.9 : 1;
  const body = Grp(root);
  if (o.height && o.height !== 1) body.scale.setScalar(o.height);
  const legL = Grp(body, -0.14, 0.86, 0), legR = Grp(body, 0.14, 0.86, 0);
  for (const L of [legL, legR]) { M(G.box, pants, 0, -0.35, 0, 0.22, 0.72, 0.24, L); M(G.box, boots, 0, -0.78, 0.03, 0.24, 0.16, 0.3, L); }
  const torso = M(G.box, shirt, 0, 1.2, 0, 0.6 * w, 0.72, 0.34 * w, body);
  M(G.box, mat(col(o.belt, 0x2a2018)), 0, 0.88, 0, 0.62 * w, 0.08, 0.36 * w, body);
  const head = Grp(body, 0, 1.79, 0);
  M(G.box, skin, 0, 0, 0, 0.38, 0.42, 0.38, head);
  M(G.box, skin, 0, -0.03, 0.2, 0.07, 0.09, 0.05, head, false);
  const eye = mat(col(o.eye, 0x1a1410));
  M(G.box, eye, -0.09, 0.04, 0.19, 0.06, 0.06, 0.02, head, false); M(G.box, eye, 0.09, 0.04, 0.19, 0.06, 0.06, 0.02, head, false);
  const ax = 0.3 * w + 0.11;
  const armL = Grp(body, -ax, 1.52, 0), armR = Grp(body, ax, 1.52, 0);
  for (const A of [armL, armR]) { M(G.box, sleeve, 0, -0.24, 0, 0.18, 0.5, 0.2, A); M(G.box, skin, 0, -0.56, 0, 0.15, 0.15, 0.17, A); }
  const hand = Grp(armR, 0, -0.6, 0.02), handL = Grp(armL, 0, -0.6, 0.02);
  return { body, legL, legR, armL, armR, torso, head, hand, handL };
}

function addHair(h: BipedRig, style: HairStyle, hex: number) {
  if (style === 'bald') return;
  const hm = mat(hex), hd = h.head;
  M(G.box, hm, 0, 0.19, -0.02, 0.41, 0.1, 0.41, hd);
  if (style !== 'mohawk') M(G.box, hm, 0, 0.05, -0.19, 0.41, 0.3, 0.05, hd);
  switch (style) {
    case 'long':
      M(G.box, hm, 0, -0.12, -0.21, 0.42, 0.56, 0.06, hd);
      M(G.box, hm, -0.2, -0.02, -0.06, 0.05, 0.4, 0.28, hd); M(G.box, hm, 0.2, -0.02, -0.06, 0.05, 0.4, 0.28, hd);
      break;
    case 'bun': M(G.sph, hm, 0, 0.2, -0.24, 0.12, 0.12, 0.12, hd); break;
    case 'ponytail': rot(M(G.box, hm, 0, -0.12, -0.27, 0.1, 0.38, 0.1, hd), 0.35, 0, 0); break;
    case 'spiky':
      for (let i = 0; i < 4; i++) rot(M(G.coneLo, hm, -0.14 + i * 0.095, 0.3, -0.04 - (i % 2) * 0.08, 0.07, 0.2, 0.07, hd), -0.3, 0, (i - 1.5) * 0.25);
      break;
    case 'mohawk': M(G.box, hm, 0, 0.3, -0.02, 0.08, 0.18, 0.44, hd); break;
  }
}

function addBeard(h: BipedRig, type: BeardType, hex: number) {
  const bm = mat(hex), hd = h.head;
  if (type === 'short') { M(G.box, bm, 0, -0.16, 0.19, 0.38, 0.12, 0.05, hd); M(G.box, bm, 0, -0.09, 0.215, 0.2, 0.04, 0.03, hd, false); }
  else if (type === 'long') { M(G.box, bm, 0, -0.27, 0.18, 0.34, 0.34, 0.08, hd); M(G.box, bm, 0, -0.09, 0.215, 0.22, 0.05, 0.03, hd, false); }
  else if (type === 'mustache') M(G.box, bm, 0, -0.09, 0.215, 0.24, 0.05, 0.03, hd, false);
}

function addHat(h: BipedRig, hat: HatType, hex: number, plume?: number) {
  const hd = h.head;
  switch (hat) {
    case 'hood': {
      const hm = mat(hex); M(G.cone, hm, 0, 0.24, -0.05, 0.28, 0.5, 0.29, hd); M(G.box, hm, 0, 0, -0.21, 0.43, 0.42, 0.06, hd);
      M(G.box, hm, -0.205, -0.02, -0.04, 0.04, 0.4, 0.32, hd); M(G.box, hm, 0.205, -0.02, -0.04, 0.04, 0.4, 0.32, hd);
      break;
    }
    case 'wizard': {
      const hm = mat(hex); M(G.cyl, hm, 0, 0.22, 0, 0.44, 0.04, 0.44, hd);
      rot(M(G.cone, hm, 0, 0.57, -0.04, 0.25, 0.7, 0.25, hd), -0.2, 0, 0);
      M(G.cyl, mat(0xe2b33c, { metalness: 0.7, roughness: 0.35 }), 0, 0.27, 0, 0.255, 0.06, 0.255, hd);
      break;
    }
    case 'helmet': {
      const hm = mat(hex, { metalness: 0.85, roughness: 0.35 });
      M(G.box, hm, 0, 0.17, 0, 0.45, 0.2, 0.45, hd); M(G.box, hm, 0, 0.0, 0.215, 0.06, 0.2, 0.04, hd, false);
      if (plume !== undefined) M(G.box, mat(plume), 0, 0.33, -0.04, 0.07, 0.16, 0.34, hd);
      break;
    }
    case 'straw': {
      const hm = mat(hex); M(G.cyl, hm, 0, 0.22, 0, 0.42, 0.04, 0.42, hd); M(G.cyl, hm, 0, 0.32, 0, 0.24, 0.18, 0.24, hd);
      M(G.cyl, mat(0x7a3a22), 0, 0.27, 0, 0.245, 0.05, 0.245, hd);
      break;
    }
    case 'crown': {
      const gm = mat(0xe2b33c, { metalness: 0.9, roughness: 0.3 });
      M(G.cyl, gm, 0, 0.27, 0, 0.22, 0.1, 0.22, hd);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; M(G.coneLo, gm, Math.sin(a) * 0.19, 0.38, Math.cos(a) * 0.19, 0.05, 0.14, 0.05, hd); }
      M(G.oct, mat(0xd02a3a, { emissive: 0x801020, emissiveIntensity: 0.8, roughness: 0.2 }), 0, 0.27, 0.225, 0.05, 0.06, 0.03, hd, false);
      break;
    }
    case 'cap': rot(M(G.sph, mat(hex), 0.02, 0.22, -0.02, 0.25, 0.09, 0.25, hd), 0, 0, -0.15); break;
  }
}

function addCape(h: BipedRig, hex: number) {
  const cp = Grp(h.body, 0, 1.56, -0.19);
  M(G.box, mat(hex), 0, -0.5, -0.01, 0.56, 1.0, 0.04, cp);
  h.cape = cp;
}

/* ------------------------------------------------------------------ biped animation */

export function animBiped(h: BipedRig, dt: number, st: AnimState, s: ModelState, style: AttackStyle, rate?: number, fallFwd?: boolean) {
  const amt = clamp(st.spd / 6.5, 0, 1.3);
  if (amt > 0.03) st.ph += dt * (4.5 + st.spd * 0.8) * (rate || 1);
  const sn = Math.sin(st.ph), t = st.t, idle = 1 - clamp(amt * 4, 0, 1);
  h.legL.rotation.x = sn * 0.75 * amt; h.legR.rotation.x = -sn * 0.75 * amt;
  h.armL.rotation.set(-sn * 0.55 * amt, 0, -0.07 * idle - Math.sin(t * 1.7) * 0.02 * idle);
  h.armR.rotation.set(sn * 0.55 * amt, 0, 0.07 * idle + Math.sin(t * 1.7) * 0.02 * idle);
  h.body.position.y = Math.abs(Math.cos(st.ph)) * 0.06 * amt + Math.sin(t * 2.2) * 0.01 * idle;
  h.body.rotation.set(amt * 0.07, 0, 0);
  h.head.rotation.set(0, Math.sin(t * 0.6) * 0.18 * idle, 0);
  if (h.cape) h.cape.rotation.x = 0.06 + amt * 0.45 + Math.sin(t * 3 + st.ph) * 0.04;
  const p = st.atk;
  if (p > 0) {
    switch (style) {
      case 'slash': h.armR.rotation.x += kf(p, -2.6, 0.2); h.armR.rotation.z += kf(p, -0.5, 0.7); h.body.rotation.y = kf(p, 0.35, -0.45); break;
      case 'chop': h.armR.rotation.x += kf(p, -2.9, -0.4); h.body.rotation.x += kf(p, -0.12, 0.22); break;
      case 'thrust': h.armR.rotation.x += kf(p, -0.7, -1.6); h.body.rotation.y = kf(p, 0.3, -0.25); h.body.position.z = kf(p, -0.05, 0.15); break;
      case 'bow': {
        const hold = p < 0.75 ? clamp(p / 0.15, 0, 1) : 1 - (p - 0.75) / 0.25;
        h.armR.rotation.set(-1.5 * hold, 0, 0); h.armL.rotation.set(-1.4 * hold, 0, 0.3 * hold * (p < 0.5 ? 1 : 0.2));
        h.body.rotation.y = -0.15 * hold;
        break;
      }
      case 'cast': h.armR.rotation.x += kf(p, -2.9, -1.3); h.armL.rotation.x += kf(p, -0.9, -1.3); h.body.rotation.x += kf(p, -0.1, 0.1); break;
      case 'slam': h.armR.rotation.x += kf(p, -3.0, -0.7); h.armL.rotation.x += kf(p, -3.0, -0.7); h.body.rotation.x += kf(p, -0.2, 0.35); break;
      case 'punch': h.armR.rotation.x += kf(p, -0.4, -1.55); h.armL.rotation.x += kf(p, 0.3, 0.1); h.body.rotation.y = kf(p, 0.4, -0.35); break;
    }
  }
  const hf = s.hurtFlash || 0;
  if (hf > 0) h.body.rotation.x -= 0.2 * clamp(hf / 0.12, 0, 1);
  const d = st.dk;
  if (d > 0.002) {
    h.body.rotation.x = lerp(h.body.rotation.x, fallFwd ? 1.42 : -1.45, d);
    h.body.position.y = lerp(h.body.position.y, fallFwd ? 0.2 : 0.12, d);
    h.legL.rotation.x *= 1 - d; h.legR.rotation.x = lerp(h.legR.rotation.x, 0.15, d);
    h.armL.rotation.x = lerp(h.armL.rotation.x, -0.3, d); h.armL.rotation.z = lerp(h.armL.rotation.z, -1.0, d);
    h.armR.rotation.x = lerp(h.armR.rotation.x, -0.3, d); h.armR.rotation.z = lerp(h.armR.rotation.z, 1.0, d);
    h.head.rotation.y = lerp(h.head.rotation.y, 0.5, d);
  }
}

/* ------------------------------------------------------------------ human */

export function buildHuman(root: THREE.Object3D, o: HumanOptions): BipedRig {
  const h = humanRig(root, o);
  const shirtHex = col(o.shirt, 0x3b6ea5);
  if (o.robe) { const rc = o.robe === true ? shirtHex : col(o.robe as ColorIn, shirtHex); M(G.frus, mat(rc), 0, 0.5, 0, 0.43, 0.84, 0.43, h.body); }
  if (o.apron) M(G.box, mat(col(o.apron, 0x3b2f25)), 0, 1.03, 0.185, 0.5, 0.82, 0.03, h.body);
  if (o.hair !== undefined && o.hair !== null) addHair(h, o.hairStyle || 'short', col(o.hair, 0x3a2a1a));
  if (o.beard && o.beard !== 'none') addBeard(h, o.beard, col(o.beardColor, col(o.hair, 0x5a4a3a)));
  if (o.hat && o.hat !== 'none') {
    const dflt = o.hat === 'straw' ? PAL.straw : o.hat === 'helmet' ? 0x9ea4ab : o.hat === 'wizard' ? 0x29246a : 0x4a3a5a;
    addHat(h, o.hat, col(o.hatColor, dflt), o.plume !== undefined ? col(o.plume, 0xa8281f) : undefined);
  }
  if (o.cape) addCape(h, col(o.cape, 0x6a1e18));
  if (o.held) h.hand.add(buildTool(o.held, o.heldTier || 0));
  return h;
}

function heldStyle(tool?: string | null): AttackStyle {
  switch (tool) {
    case 'sword': return 'slash';
    case 'bow': return 'bow';
    case 'staff': case 'book': case 'lantern': return 'cast';
    case 'axe': case 'pickaxe': case 'hammer': return 'chop';
    case 'rod': case 'grapple': return 'cast';
    default: return 'punch';
  }
}

def('human', (root, o: HumanOptions) => {
  const h = buildHuman(root, o);
  const style = o.attackStyle || heldStyle(o.held);
  return {
    parts: h,
    anim(dt, s, st) { animBiped(h, dt, st, s, style); },
  };
}, {
  cat: 'humanoid', atkDur: 0.7,
  defaults: { skin: 'tan', hair: 0x3a2a1a, hairStyle: 'short', shirt: 0x3b6ea5, pants: 0x3b3026, hat: 'none', beard: 'none' },
  doc: 'Generic NPC. Options: skin, hair, hairStyle, shirt, sleeve, pants, boots, belt, eye, hat, hatColor, plume, beard, beardColor, cape, apron, robe, build, height, held, heldTier, attackStyle',
  partsDoc: ['body', 'legL', 'legR', 'armL', 'armR', 'torso', 'head', 'hand', 'handL', 'cape?'],
});

/* ------------------------------------------------------------------ hero */

const CLS = {
  krijger: { shirt: 0x7a2b24, pants: 0x34343a, tool: 'sword' as ToolName },
  boogschutter: { shirt: 0x2f5a36, pants: 0x4a3a28, tool: 'bow' as ToolName },
  magier: { shirt: 0x35307e, pants: 0x272453, tool: 'staff' as ToolName },
};

def('hero', (root, o: HeroOptions) => {
  const cls = (CLS as any)[o.cls || 'krijger'] ? (o.cls || 'krijger') : 'krijger';
  const C = (CLS as any)[cls];
  const h = buildHuman(root, { shirt: C.shirt, pants: C.pants, hair: o.hair !== undefined ? o.hair : 0x2a1c12, hairStyle: o.hairStyle || 'short', skin: o.skin || 'tan' });
  const tierMeshes: THREE.Mesh[] = [];   // swap to tierMat(armor)
  const trimMeshes: THREE.Mesh[] = [];   // swap to trimMat(armor)
  const armorOnly: THREE.Object3D[] = []; // visible only for armor >= 1
  const leatherOnly: THREE.Object3D[] = []; // visible only for armor 0
  const TM = (me: THREE.Mesh) => { tierMeshes.push(me); return me; };
  const TR = (me: THREE.Mesh) => { trimMeshes.push(me); return me; };
  const t0 = tierMat(0);
  const leather = mat(0x5a3a22);
  if (cls === 'krijger') {
    leatherOnly.push(M(G.box, leather, 0, 1.25, 0, 0.64, 0.5, 0.38, h.body));
    armorOnly.push(TM(M(G.box, t0, 0, 1.28, 0, 0.66, 0.52, 0.4, h.body)));
    armorOnly.push(TR(M(G.box, t0, 0, 1.28, 0.205, 0.12, 0.4, 0.02, h.body, false)));
    for (const A of [h.armL, h.armR]) armorOnly.push(TM(M(G.box, t0, 0, -0.04, 0, 0.27, 0.18, 0.28, A)));
    // helmet + crest
    TM(M(G.box, t0, 0, 0.17, 0, 0.45, 0.2, 0.45, h.head));
    TM(M(G.box, t0, 0, 0.0, 0.215, 0.06, 0.2, 0.04, h.head, false));
    TR(M(G.box, t0, 0, 0.33, -0.04, 0.07, 0.16, 0.32, h.head));
    M(G.box, mat(0x6a1e18), 0, 1.08, -0.2, 0.56, 0.98, 0.04, h.body); // tabard back
    // shield on left arm
    const sh = Grp(h.armL, -0.12, -0.38, 0.02); sh.rotation.set(0, -Math.PI / 2, 0);
    rot(TM(M(G.cyl, t0, 0, 0, 0, 0.3, 0.05, 0.3, sh)), Math.PI / 2, 0, 0);
    rot(TR(M(G.cyl, t0, 0, 0, 0.03, 0.09, 0.04, 0.09, sh)), Math.PI / 2, 0, 0);
  } else if (cls === 'boogschutter') {
    const hm = mat(0x24472a);
    M(G.cone, hm, 0, 0.24, -0.05, 0.28, 0.5, 0.29, h.head); M(G.box, hm, 0, 0, -0.21, 0.43, 0.42, 0.06, h.head);
    M(G.box, hm, -0.205, -0.02, -0.04, 0.04, 0.4, 0.32, h.head); M(G.box, hm, 0.205, -0.02, -0.04, 0.04, 0.4, 0.32, h.head);
    rot(M(G.box, leather, 0, 1.22, 0, 0.62, 0.08, 0.37, h.body), 0, 0, 0.7); // strap
    const qv = Grp(h.body, 0.14, 1.3, -0.25); qv.rotation.z = 0.35;
    M(G.cyl, mat(0x5a3a22), 0, 0, 0, 0.09, 0.62, 0.09, qv);
    M(G.box, mat(0xd8d0c0), 0, 0.36, 0, 0.1, 0.1, 0.06, qv);
    for (const A of [h.armL, h.armR]) TM(M(G.box, t0, 0, -0.42, 0, 0.21, 0.16, 0.23, A));
    armorOnly.push(TM(M(G.box, t0, -0.14, 1.34, 0.18, 0.24, 0.3, 0.04, h.body)));
    armorOnly.push(TM(M(G.box, t0, 0, -0.04, 0, 0.25, 0.16, 0.26, h.armL)));
  } else {
    const hm = mat(0x29246a);
    M(G.cyl, hm, 0, 0.22, 0, 0.44, 0.04, 0.44, h.head);
    rot(M(G.cone, hm, 0, 0.57, -0.04, 0.25, 0.7, 0.25, h.head), -0.2, 0, 0);
    TR(M(G.cyl, t0, 0, 0.27, 0, 0.255, 0.06, 0.255, h.head));
    M(G.frus, mat(C.shirt), 0, 0.5, 0, 0.43, 0.84, 0.43, h.body);
    TR(M(G.cyl, t0, 0, 0.1, 0, 0.44, 0.05, 0.44, h.body));
    armorOnly.push(TM(M(G.box, t0, 0, 1.5, 0, 0.7, 0.1, 0.4, h.body)));
    TR(M(G.oct, t0, 0, 0.88, 0.19, 0.06, 0.06, 0.03, h.body, false));
  }
  const tools: Record<string, ToolGroup> = {};
  let curTool: string | null = null, curTier = -1, curArmor = -1;
  let style: AttackStyle = heldStyle(C.tool);
  return {
    parts: Object.assign({ tools }, h),
    api(m: KModel) {
      m.setGear = function (tier: number, tool?: ToolName | null, armor?: number) {
        tier = clamp(tier | 0, 0, 5); armor = armor === undefined ? tier : clamp(armor | 0, 0, 5);
        const want = tool === undefined ? C.tool : tool;
        if (want && !tools[want]) { tools[want] = buildTool(want, tier); tools[want].visible = false; h.hand.add(tools[want]); m.refresh(); }
        for (const k in tools) tools[k].visible = k === want;
        if (tier !== curTier) {
          for (const k in tools) { const tg = tools[k]; tg.tierMeshes!.forEach(me => setBase(me, tierMat(tier))); if (tg.orb) setBase(tg.orb, orbMat(tier)); }
          curTier = tier;
        }
        if (armor !== curArmor) {
          tierMeshes.forEach(me => setBase(me, tierMat(armor!)));
          trimMeshes.forEach(me => setBase(me, trimMat(armor!)));
          armorOnly.forEach(x => (x.visible = armor! >= 1));
          leatherOnly.forEach(x => (x.visible = armor! < 1));
          curArmor = armor;
        }
        curTool = want; style = heldStyle(want);
        if (m.parts) (m.parts as any).tool = want ? tools[want] : null;
        m._tint = null;
      };
      m.getGear = () => ({ tier: curTier, armor: curArmor, tool: curTool });
      m.setGear(o.tier || 0, o.tool === undefined ? C.tool : o.tool, o.armor);
    },
    anim(dt, s, st) { animBiped(h, dt, st, s, style); },
  };
}, {
  cat: 'humanoid', atkDur: 0.6,
  defaults: { cls: 'krijger', tier: 0 },
  doc: 'Player hero. Options: cls (krijger|boogschutter|magier), tier 0-5, armor 0-5, tool, skin, hair, hairStyle. API: model.setGear(tier, tool?, armor?), model.getGear()',
  partsDoc: ['body', 'legL', 'legR', 'armL', 'armR', 'head', 'hand', 'handL', 'cape?', 'tools', 'tool'],
});

export { CLS as HERO_CLASSES };
