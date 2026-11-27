/* 3D model builders (defModel) for the base content, plus humanoid helpers content can reuse:
   r3.makeHuman(look), r3.animHuman(view, speed, dt), r3.setGear(heroView, style, wepTier, armTier, tool).
   Builders run while a region is built, so r3.GEO / mat / M are available. Views must expose .root.
   External model libraries (e.g. a KMODELS pack) plug in by calling defModel with the same ids. */
import * as THREE from 'three';
import { clamp, hash, TAU, SC, T, angLerp } from '../core/util';
import { game } from '../state';
import { defModel, MODELS, NPCS, CLASSES, TIERS, RESOURCES, groundDef } from '../registry';
import type { View, MapObj, Region, Enemy, HumanLook, ClassDef, Building, Portal, Hex, MatOpts } from '../types';
import { style } from '../entities';
import { flag } from '../quests';
import { r3 } from './render3d';
const G = () => r3.GEO;
const mat = (h: Hex, o?: MatOpts, u?: boolean) => r3.mat(h, o, u);
const M: typeof r3.M = (...a) => r3.M(...a);

// ---------- humanoids ----------
/** Box-style humanoid. look: {shirt, pants, skin, boots, belt, eye, hair, uniq (private materials for flash)} */
r3.makeHuman = function (o: HumanLook): View {
  const GEO = G(), um = !!o.uniq, mats: THREE.MeshStandardMaterial[] = [];
  const mm = (hex: Hex, opt?: MatOpts) => { const m = mat(hex, opt || {}, um); if (um) mats.push(m); return m; };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = mm(o.skin || 0xd9a87e), shirt = mm(o.shirt), pants = mm(o.pants || 0x3b3026), boots = mm(o.boots || 0x2a2018);
  const piv = (px: number, py: number) => { const p = new THREE.Group(); p.position.set(px, py, 0); body.add(p); return p; };
  const legL = piv(-0.14, 0.86), legR = piv(0.14, 0.86);
  for (const L of [legL, legR]) { M(GEO.box, pants, 0, -0.35, 0, 0.22, 0.72, 0.24, L); M(GEO.box, boots, 0, -0.78, 0.03, 0.24, 0.16, 0.3, L); }
  const torso = M(GEO.box, shirt, 0, 1.2, 0, 0.6, 0.72, 0.34, body);
  M(GEO.box, mm(o.belt || 0x2a2018), 0, 0.88, 0, 0.62, 0.08, 0.36, body);
  const head = new THREE.Group(); head.position.set(0, 1.79, 0); body.add(head);
  M(GEO.box, skin, 0, 0, 0, 0.38, 0.42, 0.38, head);
  const eye = mm(o.eye || 0x1a1410);
  M(GEO.box, eye, -0.09, 0.03, 0.19, 0.06, 0.06, 0.02, head, false); M(GEO.box, eye, 0.09, 0.03, 0.19, 0.06, 0.06, 0.02, head, false);
  if (o.hair !== undefined) { const hm = mm(o.hair); M(GEO.box, hm, 0, 0.19, -0.02, 0.41, 0.1, 0.41, head); M(GEO.box, hm, 0, 0.05, -0.19, 0.41, 0.3, 0.05, head); }
  const armL = piv(-0.41, 1.52), armR = piv(0.41, 1.52);
  for (const A of [armL, armR]) { M(GEO.box, shirt, 0, -0.24, 0, 0.18, 0.5, 0.2, A); M(GEO.box, skin, 0, -0.56, 0, 0.15, 0.15, 0.17, A); }
  const hand = new THREE.Group(); hand.position.set(0, -0.6, 0.02); armR.add(hand);
  return { root, body, legL, legR, armL, armR, torso, head, hand, phase: 0, mats };
};
r3.animHuman = function (h: View, spd: number, dt: number) {
  const amt = clamp(spd / 170, 0, 1.3);
  if (amt > 0.05) h.phase += dt * (5 + spd * 0.03);
  const s = Math.sin(h.phase), t = Math.min(1, dt * 14);
  const L = (o: THREE.Object3D, v: number) => { o.rotation.x += (v - o.rotation.x) * t; };
  L(h.legL, s * 0.75 * amt); L(h.legR, -s * 0.75 * amt); L(h.armL, -s * 0.55 * amt); L(h.armR, s * 0.55 * amt);
  h.armR.rotation.z += (0 - h.armR.rotation.z) * t; h.armL.rotation.z += (0 - h.armL.rotation.z) * t;
  h.body.position.y = Math.abs(Math.cos(h.phase)) * 0.05 * amt + (amt < 0.05 ? Math.sin(game.time * 2 + h.phase) * 0.008 : 0);
};
/** Show the held item (style tool or gathering tool) and armour tier on a hero view. */
r3.setGear = function (h: View, st: number, wep: number, arm: number, tool: string | null) {
  const want = tool || style(st).tool;
  for (const k in h.tools) h.tools[k].visible = k === want;
  h.tools.sword.blade.material = r3.TIERM[wep]; h.tools.staff.orb.material = r3.ORBM[wep];
  for (let t = 1; t < h.arm.length; t++) for (const p of h.arm[t]) p.visible = arm === t;
};

/** Class-specific headgear/cloak. Add 'heroGear:<classId>' models for new classes. */
defModel('heroGear:krijger', (h: View) => {
  M(G().box, mat(0x9ea4ab, { metalness: 0.85, roughness: 0.35 }), 0, 0.17, 0, 0.45, 0.2, 0.45, h.head);
  M(G().box, mat(0xa8281f), 0, 0.33, -0.04, 0.07, 0.16, 0.32, h.head);
  M(G().box, mat(0x6a1e18), 0, 1.08, -0.2, 0.56, 0.98, 0.04, h.body);
});
defModel('heroGear:boog', (h: View) => {
  const hm = mat(0x24472a); M(G().cone, hm, 0, 0.24, -0.05, 0.28, 0.5, 0.29, h.head); M(G().box, hm, 0, 0, -0.21, 0.43, 0.42, 0.06, h.head);
  const qv = M(G().cyl, mat(0x5a3a22), 0.14, 1.3, -0.25, 0.08, 0.62, 0.08, h.body); qv.rotation.z = 0.35;
});
defModel('heroGear:magier', (h: View, cl: ClassDef) => {
  const hm = mat(0x29246a); M(G().cyl, hm, 0, 0.22, 0, 0.44, 0.04, 0.44, h.head); const hat = M(G().cone, hm, 0, 0.57, -0.04, 0.25, 0.7, 0.25, h.head); hat.rotation.x = -0.2;
  M(new THREE.CylinderGeometry(0.31, 0.43, 0.8, 12), mat(cl.look.shirt), 0, 0.52, 0, 1, 1, 1, h.body);
});
defModel('hero', ({ cls }: { cls: string }) => {
  const cl = CLASSES.get(cls), GEO = G();
  const h = r3.makeHuman(cl.look);
  const gear = MODELS['heroGear:' + cls]; if (gear) gear.build!(h, cl);
  h.arm = [[]];
  for (let t = 1; t < TIERS.length; t++) { const m = r3.TIERM[t]; h.arm[t] = [M(GEO.box, m, 0, 1.28, 0.01, 0.66, 0.5, 0.39, h.body), M(GEO.box, m, 0, -0.05, 0, 0.25, 0.16, 0.27, h.armL), M(GEO.box, m, 0, -0.05, 0, 0.25, 0.16, 0.27, h.armR)]; for (const p of h.arm[t]) p.visible = false; }
  const wood = mat(0x6a4a2c), dark = mat(0x2a2420), gold = mat(0xc9a03a, { metalness: 0.8, roughness: 0.35 }), tools: Record<string, any> = {};
  let t: any = new THREE.Group(); M(GEO.cyl, dark, 0, -0.02, 0, 0.03, 0.22, 0.03, t); M(GEO.box, gold, 0, -0.14, 0, 0.26, 0.05, 0.07, t); t.blade = M(GEO.box, r3.TIERM[0], 0, -0.62, 0, 0.075, 0.92, 0.025, t); tools.sword = t;
  t = new THREE.Group(); const arc = M(new THREE.TorusGeometry(0.55, 0.028, 6, 18, Math.PI), wood, 0, 0, 0, 1, 1, 1, t); arc.rotation.set(0, Math.PI / 2, Math.PI / 2); M(GEO.box, mat(0xdedede), 0, 0, 0, 0.01, 1.1, 0.01, t, false); tools.bow = t;
  t = new THREE.Group(); M(GEO.cyl, wood, 0, 0.25, 0, 0.035, 1.75, 0.035, t); t.orb = M(GEO.sph, r3.ORBM[0], 0, 1.2, 0, 0.12, 0.12, 0.12, t, false); tools.staff = t;
  t = new THREE.Group(); M(GEO.cyl, wood, 0, -0.35, 0, 0.03, 0.85, 0.03, t); M(GEO.box, r3.TIERM[2], 0.1, -0.72, 0, 0.24, 0.2, 0.04, t); tools.axe = t;
  t = new THREE.Group(); M(GEO.cyl, wood, 0, -0.35, 0, 0.03, 0.85, 0.03, t); M(GEO.box, r3.TIERM[2], 0, -0.76, 0, 0.6, 0.07, 0.07, t); tools.pick = t;
  t = new THREE.Group(); M(GEO.cyl, wood, 0, -0.95, 0, 0.018, 1.9, 0.018, t); tools.rod = t;
  for (const k in tools) { tools[k].visible = false; h.hand.add(tools[k]); }
  h.tools = tools; return h;
});

// ---------- NPCs ----------
/** Map object 'npc': builds the npc's own model ('npc:<id>' by default), animates idle and turns to the player. */
defModel('npc', {
  build(o: MapObj, at: { X: number; Z: number }) {
    const n = NPCS.get(o.id), h = MODELS[n.model].build!(n, {});
    h.root.position.set(at.X, 0, at.Z); return h;
  },
  update(h: View, o: MapObj, dt: number) {
    const ox = o.px === undefined ? (o.c + 0.5) * T : o.px, oy = o.py === undefined ? (o.r + 0.5) * T : o.py;
    h.root.position.set(ox * SC, 0, oy * SC);
    r3.animHuman(h, o.walk ? 70 : 0, dt);
    const P = game.P; let tgt = 0;
    if (o.walk) tgt = Math.PI / 2 - o.walk;
    else if (P && game.state !== 'class') { const dx = P.x - ox, dy = P.y - oy; if (Math.hypot(dx, dy) < 260) tgt = Math.PI / 2 - Math.atan2(dy, dx); }
    h.root.rotation.y = angLerp(h.root.rotation.y, tgt, Math.min(1, dt * 5));
  }
});
defModel('npc:sato', () => {
  const h = r3.makeHuman({ shirt: 0xe6e0d0, pants: 0xd8d0bc, skin: 0xd6a47a, hair: 0xd0d0d0, belt: 0x8a2b2b });
  M(G().cone, mat(0xc9b07a), 0, 0.3, 0, 0.42, 0.22, 0.42, h.head); M(G().box, mat(0xe0e0e0), 0, -0.17, 0.19, 0.24, 0.2, 0.04, h.head); M(G().cyl, mat(0x6a4a2c), 0.05, 0.2, 0, 0.035, 1.7, 0.035, h.hand);
  return h;
});
defModel('npc:greta', () => {
  const h = r3.makeHuman({ shirt: 0x7a4a2a, pants: 0x3a2c22, hair: 0xa8401c }), metal = mat(0x3a3634, { metalness: 0.6, roughness: 0.4 });
  M(G().box, mat(0x3b2f25), 0, 1.05, 0.18, 0.5, 0.85, 0.03, h.body);
  M(G().cyl, metal, 0, -0.2, 0, 0.03, 0.5, 0.03, h.hand); M(G().box, metal, 0, -0.45, 0, 0.22, 0.12, 0.12, h.hand);
  return h;
});
defModel('npc:wout', () => {
  const h = r3.makeHuman({ shirt: 0x3b6ea5, pants: 0x3a3a3a, hair: 0x5a3a22 });
  M(G().cyl, mat(0xd8c48a), 0, 0.22, 0, 0.42, 0.04, 0.42, h.head); M(G().cyl, mat(0xd8c48a), 0, 0.32, 0, 0.24, 0.18, 0.24, h.head);
  return h;
});

// ---------- enemies (view.mats get the white hit flash) ----------
function blob(e: Enemy, opts: { body: Hex; core: Hex }): View {
  const root = new THREE.Group(), md: View = { root, mats: [] }, r = e.def.r * SC, GEO = G();
  md.r = r;
  md.bodyMat = mat(opts.body, { roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.86 }, true); md.mats!.push(md.bodyMat);
  md.body = M(GEO.sph, md.bodyMat, 0, r * 0.85, 0, r, r * 0.85, r, root);
  md.core = M(GEO.sph, mat(opts.core, { roughness: 0.4 }), 0, r * 0.7, 0, r * 0.45, r * 0.4, r * 0.45, root, false);
  const eye = mat(0x0e140f, { roughness: 0.25 });
  md.eyes = [M(GEO.sph, eye, -r * 0.32, r * 1.0, r * 0.8, r * 0.11, r * 0.16, r * 0.08, root, false), M(GEO.sph, eye, r * 0.32, r * 1.0, r * 0.8, r * 0.11, r * 0.16, r * 0.08, root, false)];
  return md;
}
function blobUpdate(md: View, e: Enemy) {
  const q = 1 + 0.14 * Math.sin(e.t * 8), r = md.r;
  md.body.scale.set(r * q, r * 0.85 / q, r * q); md.body.position.y = r * 0.85 / q;
  md.core.position.y = r * 0.7 / q;
  for (const ey of md.eyes) ey.position.y = r * 1.05 / q;
}
defModel('slime', { build: (e: Enemy) => blob(e, { body: 0x55c45f, core: 0x2f8a3a }), update: blobUpdate });
defModel('boss', {
  build(e: Enemy) {
    const md = blob(e, { body: 0x3fae78, core: 0x1e6a44 }), GEO = G();
    const cr = new THREE.Group(); md.crown = cr; md.root.add(cr);
    const gold = mat(0xe2b33c, { metalness: 0.9, roughness: 0.3 });
    M(GEO.cyl, gold, 0, 0, 0, 0.78, 0.36, 0.78, cr);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M(GEO.cone, gold, Math.cos(a) * 0.64, 0.4, Math.sin(a) * 0.64, 0.14, 0.46, 0.14, cr); }
    M(GEO.oct, mat(0xd02a3a, { metalness: 0.3, roughness: 0.2, emissive: 0x801020, emissiveIntensity: 0.8 }), 0, 0.05, 0.79, 0.14, 0.17, 0.08, cr);
    return md;
  },
  update(md: View, e: Enemy) {
    blobUpdate(md, e);
    const q = 1 + 0.14 * Math.sin(e.t * 8);
    md.crown.position.y = md.r * 1.7 / q;
    if (e.wind > 0) md.bodyMat.emissive.setRGB(0.8, 0.05, 0.05); else if (e.hp < e.max / 2 && !(e.flash > 0)) md.bodyMat.emissive.setRGB(0.05, 0.15, 0.2);
  }
});
defModel('bat', {
  build() {
    const root = new THREE.Group(), md: View = { root, mats: [] }, GEO = G();
    md.mid = new THREE.Group(); root.add(md.mid);
    const fur = mat(0x3d2a55, {}, true), wingM = mat(0x2a1c3a, { side: THREE.DoubleSide }, true); md.mats!.push(fur, wingM);
    M(GEO.sph, fur, 0, 0, 0, 0.26, 0.24, 0.3, md.mid);
    M(GEO.cone, fur, -0.12, 0.28, 0.05, 0.06, 0.16, 0.06, md.mid); M(GEO.cone, fur, 0.12, 0.28, 0.05, 0.06, 0.16, 0.06, md.mid);
    const em = mat(0xffd23f, { emissive: 0xffb010, emissiveIntensity: 1.8 });
    M(GEO.sph, em, -0.09, 0.06, 0.26, 0.04, 0.04, 0.03, md.mid, false); M(GEO.sph, em, 0.09, 0.06, 0.26, 0.04, 0.04, 0.03, md.mid, false);
    const sh = new THREE.Shape(); sh.moveTo(0, 0.05); sh.lineTo(0.95, 0.3); sh.lineTo(0.85, -0.05); sh.lineTo(0.62, -0.2); sh.lineTo(0.4, -0.08); sh.lineTo(0.18, -0.22); sh.lineTo(0, -0.08);
    const wg = new THREE.ShapeGeometry(sh); wg.rotateX(-Math.PI / 2);
    md.wL = new THREE.Group(); md.wL.position.x = -0.15; md.wL.scale.x = -1; md.mid.add(md.wL);
    md.wR = new THREE.Group(); md.wR.position.x = 0.15; md.mid.add(md.wR);
    for (const w of [md.wL, md.wR]) { const m = new THREE.Mesh(wg, wingM); m.castShadow = true; w.add(m); }
    return md;
  },
  update(md: View, e: Enemy) {
    md.mid.position.y = 1.5 + Math.sin(e.t * 3) * 0.2;
    const f = Math.sin(e.t * 22) * 0.75; md.wL.rotation.z = f; md.wR.rotation.z = -f;
  }
});
defModel('skel', {
  build() {
    const h = r3.makeHuman({ skin: 0xe6e1cf, shirt: 0xd9d3bf, pants: 0xcbc5b0, boots: 0xb3ad98, belt: 0x8a8270, eye: 0x050404, uniq: true });
    const rib = mat(0x6a6458); for (let i = 0; i < 3; i++) M(G().box, rib, 0, 1.38 - i * 0.16, 0.175, 0.44, 0.04, 0.01, h.body, false);
    M(G().cyl, h.mats[0], 0, -0.35, 0, 0.06, 0.75, 0.06, h.hand);
    return h;
  },
  update(h: View, e: Enemy, dt: number) {
    r3.animHuman(h, e.spd, dt);
    if (e.throwT > 0) { e.throwT -= dt; h.armR.rotation.x = -2.2; }
  }
});

// ---------- projectiles ----------
defModel('shot:arrow', () => {
  const g = new THREE.Group(), GEO = G();
  const sh = M(GEO.cyl, mat(0xb89a6a), 0, 0, 0, 0.022, 0.95, 0.022, g, false); sh.rotation.z = Math.PI / 2;
  const hd = M(GEO.cone, r3.TIERM[game.S ? game.S.gear.wep : 0], 0.52, 0, 0, 0.05, 0.15, 0.05, g, false); hd.rotation.z = -Math.PI / 2;
  M(GEO.box, mat(0xb03a2a), -0.42, 0, 0, 0.14, 0.09, 0.01, g, false);
  return { root: g };
});
defModel('shot:fire', () => {
  const g = new THREE.Group();
  M(G().sph, mat(0xff7a1a, { emissive: 0xff5000, emissiveIntensity: 2.6 }), 0, 0, 0, 0.26, 0.26, 0.26, g, false);
  M(G().sph, mat(0xffe08a, { emissive: 0xffd060, emissiveIntensity: 3.2 }), 0.06, 0, 0, 0.15, 0.15, 0.15, g, false);
  return { root: g };
});
defModel('shot:bone', () => {
  const g = new THREE.Group(), b = mat(0xeeeadc);
  M(G().box, b, 0, 0, 0, 0.34, 0.07, 0.07, g, false); M(G().sph, b, 0.17, 0, 0, 0.06, 0.06, 0.06, g, false); M(G().sph, b, -0.17, 0, 0, 0.06, 0.06, 0.06, g, false);
  return { root: g };
});
defModel('shot:goo', () => {
  const g = new THREE.Group();
  M(G().sph, mat(0x6ee07e, { emissive: 0x2a9a3a, emissiveIntensity: 0.9, roughness: 0.2 }), 0, 0, 0, 0.21, 0.21, 0.21, g, false);
  return { root: g };
});

// ---------- map objects ----------
defModel('tree', {
  build(o: MapObj, at: { X: number; Z: number }) {
    const c = o.c, r = o.r, g = new THREE.Group(), oak = o.k === 'oak', s = (oak ? 1.15 : 0.92) + hash(r, c) * 0.3, w = oak ? 1.3 : 1, GEO = G();
    g.position.set(at.X, 0, at.Z); g.rotation.y = hash(c, r) * TAU;
    const full = new THREE.Group(); g.add(full);
    const bark = mat(oak ? 0x4a3424 : 0x6a4a30);
    M(GEO.cyl, bark, 0, 1.1 * s, 0, (oak ? 0.3 : 0.21), 2.2 * s, (oak ? 0.3 : 0.21), full);
    const L1 = mat(oak ? 0x2c5426 : 0x467a32, { flatShading: true, roughness: 0.9 }), L2 = mat(oak ? 0x386630 : 0x5a8c3c, { flatShading: true, roughness: 0.9 });
    for (const [x, y, z, rr, m] of [[0, 3.0, 0, 1.25, L1], [0.75, 2.55, 0.3, 0.92, L2], [-0.65, 2.65, -0.3, 0.98, L1], [0.15, 3.65, -0.2, 0.82, L2], [-0.2, 2.5, 0.7, 0.8, L2]] as [number, number, number, number, THREE.Material][]) M(GEO.ico, m, x * s * w, y * s, z * s * w, rr * s * w, rr * s * w * 0.9, rr * s * w, full);
    M(GEO.cyl, bark, 0, 0.2, 0, 0.34, 0.4, 0.34, g);
    return { root: g, full, dep: false };
  },
  update(v: View, o: MapObj) {
    const dep = o.dep > 0;
    if (v.dep !== dep) { v.dep = dep; v.full.visible = !dep; }
    const P = game.P, hit = P && P.action && P.action.o === o;
    v.full.rotation.z = hit ? Math.sin(game.time * 28) * 0.025 : 0;
  }
});
defModel('rock', {
  build(o: MapObj, at: { X: number; Z: number }) {
    const c = o.c, r = o.r, g = new THREE.Group(), GEO = G(); g.position.set(at.X, 0, at.Z); g.rotation.y = hash(c, r) * TAU;
    const rock = M(GEO.dode, mat(0x76726b, { flatShading: true }), 0, 0.55, 0, 1.05, 0.78, 0.95, g);
    const ore = new THREE.Group(); g.add(ore);
    const om = o.k === 'copper' ? mat(0xd9853b, { metalness: 0.7, roughness: 0.35, flatShading: true, emissive: 0x5a2a08, emissiveIntensity: 0.4 }) : mat(0xa04838, { metalness: 0.6, roughness: 0.4, flatShading: true, emissive: 0x3a0e08, emissiveIntensity: 0.4 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + hash(c + i, r), y = 0.55 + hash(r + i, c) * 0.45; const m = M(GEO.oct, om, Math.cos(a) * 0.78, y, Math.sin(a) * 0.7, 0.17 + hash(i, c) * 0.08, 0.22, 0.17, ore, false); m.rotation.set(a, a * 2, 0); }
    return { root: g, rock, ore, dep: false };
  },
  update(v: View, o: MapObj) {
    const dep = o.dep > 0;
    if (v.dep === dep) return;
    v.dep = dep; v.ore.visible = !dep; v.rock.scale.y = dep ? 0.42 : 0.78; v.rock.position.y = dep ? 0.32 : 0.55;
  }
});
defModel('wall', (o, at) => {
  const c = o.c, r = o.r, g = new THREE.Group(), GEO = G(), X = at.X, Z = at.Z;
  const stone = mat(0x6e6a66, { roughness: 0.95 }), ruin = mat(0x56525a, { roughness: 0.95 });
  const h = o.court ? 3.2 : 1.0 + hash(c, r) * 1.8;
  M(GEO.box, o.court ? stone : ruin, X, h / 2, Z, 1.98, h, 1.98, g);
  if (!o.court && hash(r, c) < 0.5) { const b = M(GEO.box, ruin, X + 0.6, 0.25, Z + 1.2, 0.7, 0.5, 0.6, g); b.rotation.y = hash(c + 1, r); }
  if (o.court) M(GEO.box, mat(0x5e5a56), X, 3.3, Z, 2.1, 0.2, 2.1, g);
  return { root: g };
});
defModel('gate', {
  build(o: MapObj, at: { X: number; Z: number }) {
    const g = new THREE.Group(), iron = mat(0x3a3634, { metalness: 0.6, roughness: 0.5 });
    for (let i = 0; i < 5; i++) M(G().cyl, iron, at.X - 0.6 + i * 0.4, 1.5, at.Z, 0.05, 3, 0.05, g);
    for (const y of [0.6, 1.6, 2.6]) M(G().box, iron, at.X, y, at.Z, 2, 0.12, 0.12, g);
    return { root: g };
  },
  update(v: View, o: MapObj) { v.root.visible = !(o.flag ? flag(o.flag) : o._open); }
});
defModel('anvil', (o, at) => {
  const g = new THREE.Group(), GEO = G(); g.position.set(at.X, 0, at.Z);
  M(GEO.cyl, mat(0x5a4030), 0, 0.3, 0, 0.42, 0.6, 0.42, g);
  const met = mat(0x3c3c42, { metalness: 0.75, roughness: 0.4 });
  M(GEO.box, met, 0, 0.72, 0, 0.32, 0.24, 0.3, g); M(GEO.box, met, 0, 0.92, 0, 0.95, 0.18, 0.42, g);
  const hn = M(GEO.cone, met, 0.62, 0.92, 0, 0.12, 0.4, 0.12, g); hn.rotation.z = -Math.PI / 2;
  return { root: g };
});
function flicker(v: View) {
  const tG = game.time;
  v.l.intensity = v.base * (0.82 + 0.18 * Math.sin(tG * 13 + v.ph) + 0.1 * Math.sin(tG * 29 + v.ph * 3));
  if (v.f1) { const s = 1 + 0.12 * Math.sin(tG * 17); v.f1.scale.set(0.32 * s, 0.8 * (2 - s), 0.32 * s); v.f2.scale.set(0.17, 0.5 * s, 0.17); }
}
defModel('furnace', {
  build(o: MapObj, at: { X: number; Z: number }) {
    const g = new THREE.Group(), GEO = G(); g.position.set(at.X, 0, at.Z);
    const st = mat(0x7a7068, { flatShading: true, roughness: 0.95 });
    M(GEO.box, st, 0, 0.95, 0, 1.7, 1.9, 1.6, g); M(GEO.box, mat(0x5e5650), 0, 2.3, -0.2, 0.6, 1.0, 0.6, g);
    M(GEO.box, mat(0x1a1210), 0, 0.72, 0.79, 0.86, 0.66, 0.06, g, false);
    M(GEO.box, mat(0xff8a2a, { emissive: 0xff5a10, emissiveIntensity: 2.6 }), 0, 0.6, 0.8, 0.7, 0.36, 0.04, g, false);
    const l = new THREE.PointLight(r3.lin(0xff8a3a), 1.6, 9, 2); l.position.set(0, 0.9, 1.5); g.add(l);
    return { root: g, l, base: 1.6, ph: 1 };
  },
  update: flicker
});
defModel('fire', {
  build(o: MapObj, at: { X: number; Z: number }) {
    const g = new THREE.Group(), GEO = G(); g.position.set(at.X, 0, at.Z);
    const st = mat(0x6a6660, { flatShading: true });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M(GEO.dode, st, Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62, 0.17, 0.13, 0.17, g); }
    const lg = mat(0x4a3220); for (let i = 0; i < 3; i++) { const m = M(GEO.cyl, lg, 0, 0.16, 0, 0.07, 0.9, 0.07, g); m.rotation.set(Math.PI / 2, i / 3 * Math.PI, 0); m.rotation.order = 'YXZ'; m.rotation.y = i / 3 * Math.PI; }
    const f1 = M(GEO.cone, mat(0xff7a1a, { emissive: 0xff4a00, emissiveIntensity: 2.5, transparent: true, opacity: 0.9 }), 0, 0.55, 0, 0.32, 0.8, 0.32, g, false);
    const f2 = M(GEO.cone, mat(0xffd27a, { emissive: 0xffc040, emissiveIntensity: 3, transparent: true, opacity: 0.95 }), 0, 0.45, 0, 0.17, 0.5, 0.17, g, false);
    const l = new THREE.PointLight(r3.lin(0xff9a4a), 1.8, 10, 2); l.position.set(0, 1.0, 0); g.add(l);
    return { root: g, l, base: 1.8, ph: 2, f1, f2 };
  },
  update: flicker
});
defModel('fishspot', {
  build(o: MapObj, at: { X: number; Z: number }) {
    const res = RESOURCES.get(o.k), g = new THREE.Group(), X = at.X, Z = at.Z;
    const rm = new THREE.MeshBasicMaterial({ color: res.ripple ?? 0xffffff, transparent: true, opacity: 0.6, depthWrite: false });
    const rg = new THREE.RingGeometry(0.42, 0.52, 28); rg.rotateX(-Math.PI / 2);
    const m1 = new THREE.Mesh(rg, rm), m2 = new THREE.Mesh(rg, rm.clone()); m1.position.set(X, -0.22, Z); m2.position.set(X, -0.22, Z); g.add(m1); g.add(m2);
    const fish = M(G().sph, mat(res.fish ?? 0xc8ccd0), X, -0.32, Z, 0.22, 0.08, 0.12, g, false);
    return { root: g, m1, m2, fish, X, Z, ph: hash(o.c, o.r) * 3 };
  },
  update(v: View) {
    const tG = game.time;
    for (const [m, off] of [[v.m1, 0], [v.m2, 0.5]]) { const ph = (tG * 0.6 + v.ph + off) % 1; m.scale.setScalar(0.5 + ph * 2.2); m.material.opacity = 0.65 * (1 - ph); }
    v.fish.position.x = v.X + Math.sin(tG * 1.2 + v.ph) * 0.6; v.fish.position.z = v.Z + Math.cos(tG * 0.9 + v.ph) * 0.4; v.fish.rotation.y = -tG * 1.2;
  }
});
defModel('lever', {
  build(o: MapObj, at: { X: number; Z: number }) {
    const g = new THREE.Group(), GEO = G(); g.position.set(at.X, 0, at.Z);
    M(GEO.box, mat(0x5e5a56, { flatShading: true }), 0, 0.2, 0, 0.9, 0.4, 0.6, g);
    const arm = new THREE.Group(); arm.position.set(0, 0.4, 0); g.add(arm);
    M(GEO.cyl, mat(0x3a3634, { metalness: 0.6, roughness: 0.5 }), 0, 0.45, 0, 0.05, 0.9, 0.05, arm);
    M(GEO.sph, mat(0xc9a54a, { metalness: 0.7, roughness: 0.3 }), 0, 0.92, 0, 0.11, 0.11, 0.11, arm);
    return { root: g, arm };
  },
  update(v: View, o: MapObj, dt: number) { const want = o.on ? -0.7 : 0.7; v.arm.rotation.x += (want - v.arm.rotation.x) * Math.min(1, dt * 10); }
});
/** Region portal (p = portal def with tile rect x,y,w,h). Glowing ring on the ground. */
defModel('portal', {
  build(p: Portal) {
    const g = new THREE.Group(), w = p.w || 1, h = p.h || 1;
    g.position.set((p.x + w / 2) * 2, 0.06, (p.y + h / 2) * 2);
    const rg = new THREE.RingGeometry(0.6, 0.85, 32); rg.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: p.color || 0x8fe3ff, transparent: true, opacity: 0.7, depthWrite: false }));
    ring.scale.set(w, 1, h); g.add(ring);
    return { root: g, ring };
  },
  update(v: View) { v.ring.material.opacity = 0.45 + 0.25 * Math.sin(game.time * 3); }
});
/** Village house from region.buildings {c, r, w, h, roof}. */
defModel('house', (b: Building) => {
  const g = new THREE.Group(), GEO = G();
  const x0 = b.c * 2, z0 = b.r * 2, w = b.w * 2, d = b.h * 2, cx = x0 + w / 2, cz = z0 + d / 2;
  M(GEO.box, mat(0xd8ccb2, { roughness: 0.95 }), cx, 1.45, cz, w - 0.3, 2.9, d - 0.3, g);
  M(GEO.box, mat(0x6f665c, { flatShading: true }), cx, 0.25, cz, w - 0.1, 0.5, d - 0.1, g);
  const beam = mat(0x4a3220);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) M(GEO.box, beam, cx + sx * (w / 2 - 0.18), 1.5, cz + sz * (d / 2 - 0.18), 0.22, 3, 0.22, g);
  M(GEO.box, beam, cx, 2.85, z0 + d - 0.14, w - 0.2, 0.2, 0.08, g);
  M(GEO.roof, mat(b.roof, { flatShading: true, roughness: 0.8 }), cx, 2.9 + 1.15, cz, w + 0.9, 2.3, d + 0.9, g);
  M(GEO.box, mat(0x4a3220), cx, 1.0, z0 + d - 0.13, 0.9, 1.8, 0.08, g);
  const win = mat(0xffd27a, { emissive: 0xffb347, emissiveIntensity: 0.9 });
  M(GEO.box, win, cx - 1.6, 1.7, z0 + d - 0.13, 0.6, 0.6, 0.06, g, false); M(GEO.box, win, cx + 1.6, 1.7, z0 + d - 0.13, 0.6, 0.6, 0.06, g, false);
  M(GEO.box, mat(0x6f665c), cx + w / 4, 4.2, cz - 0.4, 0.5, 1.6, 0.5, g);
  return { root: g };
});
/** Batch model for 'edge' tiles: instanced conifers on edge:'tree' ground, instanced boulders elsewhere. */
defModel('edge', {
  batch(list: MapObj[], R: Region) {
    const root = new THREE.Group(), GEO = G();
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), eu = new THREE.Euler(), col = new THREE.Color();
    const trees: [number, number, ReturnType<typeof groundDef>][] = [], rocks: [number, number, ReturnType<typeof groundDef>][] = [];
    for (const o of list) { const gd = groundDef(R.ground[o.r][o.c]); (gd.edge === 'tree' ? trees : rocks).push([o.c, o.r, gd]); }
    if (trees.length) {
      const trunk = new THREE.InstancedMesh(GEO.cyl, mat(0x4a3424), trees.length);
      const leafM = mat(0xffffff, { flatShading: true, roughness: 0.9 }, true);
      const l1 = new THREE.InstancedMesh(GEO.cone, leafM, trees.length), l2 = new THREE.InstancedMesh(GEO.cone, leafM, trees.length);
      trees.forEach(([c, r], i) => {
        const h = hash(c, r), sc = 1.05 + h * 0.55, x = (c + 0.5) * 2 + (hash(r, c) - 0.5) * 0.9, z = (r + 0.5) * 2 + (hash(c + 7, r) - 0.5) * 0.9;
        q.setFromEuler(eu.set(0, h * TAU, 0));
        m4.compose(p.set(x, 0.9 * sc, z), q, s.set(0.24 * sc, 1.8 * sc, 0.24 * sc)); trunk.setMatrixAt(i, m4);
        m4.compose(p.set(x, 2.7 * sc, z), q, s.set(1.55 * sc, 2.8 * sc, 1.55 * sc)); l1.setMatrixAt(i, m4);
        m4.compose(p.set(x, 4.1 * sc, z), q, s.set(1.05 * sc, 2.1 * sc, 1.05 * sc)); l2.setMatrixAt(i, m4);
        col.copy(r3.lin(0x2a4f28)).lerp(r3.lin(0x3f6c35), hash(c * 2, r * 3)); l1.setColorAt(i, col); l2.setColorAt(i, col);
      });
      for (const m of [trunk, l1, l2]) { m.castShadow = true; m.receiveShadow = true; root.add(m); }
    }
    if (rocks.length) {
      const rk = new THREE.InstancedMesh(GEO.dode, mat(0xffffff, { flatShading: true }, true), rocks.length * 2);
      rocks.forEach(([c, r, gd], i) => {
        const ec = gd.edgeColors || [0x3e3a44, 0x4a4650];
        for (let j = 0; j < 2; j++) {
          const h = hash(c * 3 + j, r * 5), sc = 1.0 + h * 0.9; q.setFromEuler(eu.set(h * 2, h * 6, h));
          m4.compose(p.set((c + 0.5) * 2 + (hash(r + j, c) - 0.5) * 1.2, sc * 0.55, (r + 0.5) * 2 + (hash(c, r + j) - 0.5) * 1.2), q, s.set(sc, sc * (1.1 + h * 0.6), sc));
          rk.setMatrixAt(i * 2 + j, m4); rk.setColorAt(i * 2 + j, r3.lin(h < 0.5 ? ec[0] : ec[1]));
        }
      });
      rk.castShadow = true; rk.receiveShadow = true; root.add(rk);
    }
    return root;
  }
});
