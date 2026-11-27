/** Creatures: slime, bat, skeleton warrior/archer, wolf, spider, wisp, moss golem, bog frog-man, harpy, ice/crystal elemental, wraith, mimic, mushroom, rat. All face +Z, feet on y=0. */
import * as THREE from 'three';
import { def, mat, G, M, Grp, rot, seg, col, clamp, lerp, kf, sm, setE0, PAL, TAU } from './core';
import { humanRig, animBiped, buildTool } from './humanoids';

const EYE = mat(0x0e140f, { roughness: 0.25 });
const glow = (hex: number, i = 1.8) => mat(hex, { emissive: hex, emissiveIntensity: i });

/* ---------------- slime ---------------- */
def('slime', (root, o, C) => {
  const r = o.size, b = Grp(root);
  const bm = C.uniq(mat(col(o.color, 0x55c45f), { roughness: 0.12, metalness: 0.05, opacity: 0.86 }));
  const body = M(G.sph, bm, 0, r * 0.85, 0, r, r * 0.85, r, b);
  M(G.sph, mat(col(o.core, 0x2f8a3a), { roughness: 0.4 }), 0, r * 0.7, 0, r * 0.45, r * 0.4, r * 0.45, b, false);
  M(G.sphLo, mat(0xffffff, { roughness: 0.1, emissive: 0xffffff, emissiveIntensity: 0.4 }), -r * 0.38, r * 1.3, r * 0.42, r * 0.14, r * 0.09, r * 0.12, b, false);
  const eyes = [M(G.sph, EYE, -r * 0.32, r * 1.0, r * 0.8, r * 0.11, r * 0.16, r * 0.08, b, false), M(G.sph, EYE, r * 0.32, r * 1.0, r * 0.8, r * 0.11, r * 0.16, r * 0.08, b, false)];
  return {
    parts: { body, eyes, group: b },
    anim(dt, s, st) {
      const amt = clamp(st.spd / 2.5, 0, 1.2);
      st.ph += dt * (2 + st.spd * 2.2);
      const hop = amt > 0.05 ? Math.abs(Math.sin(st.ph)) : 0;
      let q = 1 + 0.12 * Math.sin(st.t * 8) * (1 - amt * 0.5) - (hop < 0.25 ? (0.25 - hop) * 0.6 * amt : 0);
      const p = st.atk;
      b.position.set(0, hop * r * 0.4 * amt, kf(p, -0.15, 0.6) * r);
      let sz = 1 + kf(p, -0.15, 0.45);
      q = lerp(q, 1.55, st.dk);
      b.scale.set(q, lerp(1 / q, 0.15, st.dk), q * sz);
      bm.opacity = 0.86 - st.dk * 0.4;
    },
  };
}, { cat: 'creature', atkDur: 0.7, defaults: { size: 0.625 }, doc: 'Options: color, core, size (radius, 0.625 = game slime)' });

/* ---------------- bat ---------------- */
def('bat', (root, o) => {
  const mid = Grp(root, 0, 1.5, 0);
  const fur = mat(col(o.color, 0x3d2a55)), wingM = mat(col(o.wing, 0x2a1c3a), { side: THREE.DoubleSide });
  M(G.sph, fur, 0, 0, 0, 0.26, 0.24, 0.3, mid);
  M(G.cone, fur, -0.12, 0.28, 0.05, 0.06, 0.16, 0.06, mid); M(G.cone, fur, 0.12, 0.28, 0.05, 0.06, 0.16, 0.06, mid);
  const em = glow(0xffd23f);
  M(G.sph, em, -0.09, 0.06, 0.26, 0.04, 0.04, 0.03, mid, false); M(G.sph, em, 0.09, 0.06, 0.26, 0.04, 0.04, 0.03, mid, false);
  const fang = mat(0xf4f0e0);
  rot(M(G.cone, fang, -0.05, -0.1, 0.25, 0.018, 0.07, 0.018, mid, false), Math.PI, 0, 0); rot(M(G.cone, fang, 0.05, -0.1, 0.25, 0.018, 0.07, 0.018, mid, false), Math.PI, 0, 0);
  const wL = Grp(mid, -0.15, 0, 0); wL.scale.x = -1; const wR = Grp(mid, 0.15, 0, 0);
  for (const w of [wL, wR]) { const m = new THREE.Mesh(G.batWing, wingM); m.castShadow = true; w.add(m); }
  return {
    parts: { mid, wingL: wL, wingR: wR },
    anim(dt, s, st) {
      const p = st.atk, d = st.dk;
      mid.position.set(0, lerp(1.5 + Math.sin(st.t * 3) * 0.2 + kf(p, 0.3, -0.7), 0.25, d), kf(p, -0.3, 0.9));
      mid.rotation.set(kf(p, -0.3, 0.6) + clamp(st.spd / 6, 0, 0.3), 0, d * 0.5);
      const f = (1 - d) * Math.sin(st.t * 22) * 0.75 + d * 0.1;
      wL.rotation.z = f; wR.rotation.z = -f;
    },
  };
}, { cat: 'creature', atkDur: 0.6, doc: 'Options: color, wing' });

/* ---------------- skeletons ---------------- */
function skeleton(root: THREE.Group, o: any, archer: boolean) {
  const bone = mat(col(o.color, 0xe6e1cf), { roughness: 0.7 }), dark = mat(0x2a2622);
  const body = Grp(root);
  const legL = Grp(body, -0.13, 0.86, 0), legR = Grp(body, 0.13, 0.86, 0);
  for (const L of [legL, legR]) { M(G.cylLo, bone, 0, -0.38, 0, 0.055, 0.76, 0.055, L); M(G.box, bone, 0, -0.81, 0.05, 0.13, 0.1, 0.24, L); }
  M(G.box, bone, 0, 0.9, 0, 0.34, 0.12, 0.2, body);
  M(G.cylLo, bone, 0, 1.2, -0.04, 0.05, 0.62, 0.05, body);
  for (let i = 0; i < 3; i++) M(G.box, bone, 0, 1.43 - i * 0.14, 0, 0.46 - i * 0.05, 0.06, 0.28, body);
  M(G.box, bone, 0, 1.53, 0, 0.62, 0.07, 0.12, body);
  const head = Grp(body, 0, 1.79, 0);
  M(G.box, bone, 0, 0.04, 0, 0.34, 0.32, 0.34, head);
  const jaw = Grp(head, 0, -0.12, -0.05);
  M(G.box, bone, 0, -0.04, 0.07, 0.26, 0.09, 0.26, jaw);
  const em = glow(col(o.eyes, 0xff4a2a), 2.2);
  for (const x of [-0.08, 0.08]) { M(G.box, dark, x, 0.05, 0.171, 0.09, 0.09, 0.01, head, false); M(G.sphLo, em, x, 0.05, 0.172, 0.03, 0.03, 0.01, head, false); }
  const armL = Grp(body, -0.36, 1.52, 0), armR = Grp(body, 0.36, 1.52, 0);
  for (const A of [armL, armR]) { M(G.cylLo, bone, 0, -0.28, 0, 0.045, 0.56, 0.045, A); M(G.box, bone, 0, -0.59, 0, 0.1, 0.12, 0.1, A); }
  const hand = Grp(armR, 0, -0.6, 0.02), handL = Grp(armL, 0, -0.6, 0.02);
  const rig = { body, legL, legR, armL, armR, head, hand, handL, torso: null as any };
  const rust = mat(0x8a7a6a, { metalness: 0.6, roughness: 0.6 });
  if (!archer) {
    const sw = Grp(hand);
    M(G.cyl, dark, 0, -0.02, 0, 0.03, 0.2, 0.03, sw); M(G.box, rust, 0, -0.13, 0, 0.24, 0.05, 0.07, sw);
    M(G.box, rust, 0, -0.58, 0, 0.09, 0.84, 0.025, sw);
    const sh = Grp(armL, -0.1, -0.35, 0.02); sh.rotation.y = -Math.PI / 2;
    rot(M(G.cyl8, mat(0x6a4a2c), 0, 0, 0, 0.28, 0.05, 0.28, sh), Math.PI / 2, 0, 0);
    rot(M(G.cyl8, rust, 0, 0, 0.03, 0.08, 0.04, 0.08, sh), Math.PI / 2, 0, 0);
    if (o.helmet !== false) { M(G.hemi, rust, 0, 0.16, 0, 0.21, 0.16, 0.21, head); rot(M(G.cone, bone, -0.2, 0.26, 0, 0.04, 0.16, 0.04, head), 0, 0, 0.6); rot(M(G.cone, bone, 0.2, 0.26, 0, 0.04, 0.16, 0.04, head), 0, 0, -0.6); }
  } else {
    hand.add(buildTool('bow', 0));
    const hm = mat(col(o.hood, 0x4a4252));
    M(G.cone, hm, 0, 0.26, -0.05, 0.27, 0.46, 0.28, head); M(G.box, hm, 0, 0.02, -0.2, 0.4, 0.4, 0.06, head);
    const qv = Grp(body, 0.12, 1.3, -0.22); qv.rotation.z = 0.35;
    M(G.cyl8, mat(0x5a3a22), 0, 0, 0, 0.08, 0.56, 0.08, qv); M(G.box, mat(0xa83a2a), 0, 0.33, 0, 0.1, 0.1, 0.06, qv);
    M(G.box, hm, 0, 0.72, 0.06, 0.3, 0.3, 0.04, body);
  }
  return { rig, jaw };
}
for (const archer of [false, true]) def(archer ? 'skeletonArcher' : 'skeleton', (root, o) => {
  const { rig, jaw } = skeleton(root, o, archer);
  return {
    parts: Object.assign({ jaw }, rig),
    anim(dt, s, st) {
      animBiped(rig as any, dt, st, s, archer ? 'bow' : 'slash', 1.1);
      jaw.rotation.x = 0.06 + (st.atk > 0 ? Math.abs(Math.sin(st.t * 18)) * 0.25 : Math.max(0, Math.sin(st.t * 1.3)) * 0.08) + st.dk * 0.4;
      if (st.dk > 0) rig.head.rotation.z = st.dk * 0.6;
    },
  };
}, { cat: 'creature', atkDur: archer ? 1.0 : 0.7, doc: archer ? 'Options: color, eyes, hood' : 'Options: color, eyes, helmet(bool)' });

/* ---------------- wolf ---------------- */
def('wolf', (root, o) => {
  const fur = mat(col(o.color, 0x7a7a80), { flatShading: true, roughness: 0.9 }), dark = mat(col(o.mane, 0x55555c), { flatShading: true, roughness: 0.9 });
  const belly = mat(col(o.belly, 0xc8c0b0), { roughness: 0.9 });
  const s = o.size || 1;
  const b = Grp(root); b.scale.setScalar(s);
  const torso = Grp(b);
  M(G.box, fur, 0, 0.78, 0.22, 0.54, 0.54, 0.62, torso);
  M(G.box, fur, 0, 0.74, -0.32, 0.46, 0.46, 0.6, torso);
  M(G.box, belly, 0, 0.56, 0.05, 0.4, 0.14, 0.8, torso);
  rot(M(G.ico, dark, 0, 0.98, 0.34, 0.36, 0.26, 0.34, torso), 0.3, 0, 0);
  const head = Grp(b, 0, 0.98, 0.58);
  M(G.box, fur, 0, 0, 0.12, 0.38, 0.34, 0.38, head);
  M(G.box, belly, 0, -0.07, 0.42, 0.2, 0.15, 0.3, head);
  M(G.sphLo, mat(0x111111), 0, -0.02, 0.58, 0.045, 0.04, 0.04, head, false);
  M(G.coneLo, dark, -0.12, 0.24, 0.04, 0.07, 0.2, 0.06, head); M(G.coneLo, dark, 0.12, 0.24, 0.04, 0.07, 0.2, 0.06, head);
  const em = glow(col(o.eyes, 0xffc040), 2);
  M(G.box, em, -0.1, 0.05, 0.31, 0.06, 0.035, 0.02, head, false); M(G.box, em, 0.1, 0.05, 0.31, 0.06, 0.035, 0.02, head, false);
  const jaw = Grp(head, 0, -0.14, 0.28);
  M(G.box, belly, 0, -0.02, 0.12, 0.17, 0.06, 0.26, jaw);
  const legs: THREE.Group[] = [];
  for (const [x, y, z] of [[-0.17, 0.62, 0.36], [0.17, 0.62, 0.36], [-0.15, 0.6, -0.45], [0.15, 0.6, -0.45]]) {
    const L = Grp(b, x, y, z); legs.push(L);
    M(G.box, fur, 0, -(y - 0.04) / 2, 0, 0.13, y - 0.04, 0.15, L);
    M(G.box, dark, 0, -y + 0.03, 0.03, 0.15, 0.06, 0.19, L);
  }
  const tail = Grp(b, 0, 0.86, -0.6);
  rot(M(G.cone, dark, 0, 0.3, 0, 0.11, 0.6, 0.11, tail), 0, 0, 0); tail.rotation.x = -2.1;
  return {
    parts: { body: b, head, jaw, tail, legs },
    anim(dt, sx, st) {
      const amt = clamp(st.spd / 6, 0, 1.3);
      if (amt > 0.03) st.ph += dt * (3 + st.spd * 1.1);
      const sn = Math.sin(st.ph), t = st.t, p = st.atk, d = st.dk, idle = 1 - clamp(amt * 3, 0, 1);
      legs[0].rotation.x = sn * 0.7 * amt; legs[3].rotation.x = sn * 0.7 * amt; legs[1].rotation.x = -sn * 0.7 * amt; legs[2].rotation.x = -sn * 0.7 * amt;
      torso.position.y = Math.abs(Math.cos(st.ph)) * 0.05 * amt + Math.sin(t * 2.4) * 0.008 * idle;
      head.rotation.set(Math.sin(st.ph * 2) * 0.05 * amt + kf(p, -0.35, 0.3), Math.sin(t * 0.5) * 0.25 * idle, 0);
      jaw.rotation.x = kf(p, 0.7, 0.05) + d * 0.3;
      tail.rotation.set(-2.1 + amt * 0.4, Math.sin(t * (4 + amt * 4)) * 0.35, 0);
      b.position.set(0, 0.3 * s * d, kf(p, -0.2, 0.7) * s);
      b.rotation.set(kf(p, 0.12, -0.1), 0, 1.5 * d);
      if (d > 0) for (const L of legs) L.rotation.x *= 1 - d;
    },
  };
}, { cat: 'creature', atkDur: 0.65, doc: 'Options: color, mane, belly, eyes, size (1 = ~1.5 long). Snow wolf: {color:0xe8eef2, mane:0xc8d4dc}; dire: {color:0x3a3638, eyes:0xff3a2a, size:1.3}' });

/* ---------------- giant spider ---------------- */
def('spider', (root, o) => {
  const c = mat(col(o.color, 0x2e2a36), { flatShading: true, roughness: 0.6 }), legM = mat(col(o.legs, 0x3e3846), { flatShading: true });
  const s = o.size || 1, b = Grp(root); b.scale.setScalar(s);
  const ab = M(G.ico, c, 0, 0.78, -0.62, 0.62, 0.5, 0.72, b);
  M(G.oct, glow(col(o.mark, 0xc02a2a), 0.8), 0, 1.24, -0.6, 0.12, 0.06, 0.2, b, false);
  M(G.sph, c, 0, 0.62, 0.15, 0.38, 0.3, 0.42, b);
  const em = glow(0xff3030, 2.2);
  for (const [x, y, sz] of [[-0.09, 0.74, 0.05], [0.09, 0.74, 0.05], [-0.18, 0.7, 0.035], [0.18, 0.7, 0.035]]) M(G.sphLo, em, x, y, 0.5, sz, sz, sz, b, false);
  const fangs = [rot(M(G.cone, mat(0xd8d0b8), -0.08, 0.42, 0.52, 0.035, 0.16, 0.035, b), Math.PI - 0.3, 0, 0), rot(M(G.cone, mat(0xd8d0b8), 0.08, 0.42, 0.52, 0.035, 0.16, 0.035, b), Math.PI - 0.3, 0, 0)];
  const legs: THREE.Group[] = [];
  const ang = [-0.75, -0.25, 0.25, 0.7];
  for (let side = 0; side < 2; side++) for (let i = 0; i < 4; i++) {
    const L = Grp(b, side ? -0.24 : 0.24, 0.62, 0.33 - i * 0.18);
    L.rotation.y = side ? Math.PI - ang[i] : ang[i];
    seg(L, G.cylLo, legM, 0, 0, 0, 0.55, 0.38, 0, 0.05);
    seg(L, G.coneLo, legM, 0.55, 0.38, 0, 0.98, -0.62, 0, 0.05);
    (L as any).base = L.rotation.y; (L as any).k = (i + side) % 2;
    legs.push(L);
  }
  return {
    parts: { body: b, abdomen: ab, legs, fangs },
    anim(dt, sx, st) {
      const amt = clamp(st.spd / 4, 0, 1.3); if (amt > 0.03) st.ph += dt * (5 + st.spd * 2);
      const p = st.atk, d = st.dk;
      for (let i = 0; i < 8; i++) {
        const L = legs[i] as any, ph = st.ph + (L.k ? Math.PI : 0);
        L.rotation.y = L.base + Math.sin(ph) * 0.3 * amt;
        L.rotation.z = Math.max(0, Math.cos(ph)) * 0.25 * amt + Math.sin(st.t * 2 + i) * 0.02 + (i % 4 === 0 ? kf(p, 0.8, 0.2) : 0) + d * 0.9;
      }
      b.position.y = -0.38 * s * d + Math.abs(Math.sin(st.ph * 2)) * 0.03 * amt;
      b.position.z = kf(p, -0.1, 0.4) * s;
      b.rotation.x = kf(p, -0.4, 0.15);
      ab.rotation.x = Math.sin(st.t * 1.5) * 0.05;
    },
  };
}, { cat: 'creature', atkDur: 0.8, doc: 'Options: color, legs, mark, size (1 = ~2 wide). Crystal-cave: {color:0x4a3a6a, mark:0x9a6aff}' });

/* ---------------- will-o-wisp ---------------- */
def('wisp', (root, o, C) => {
  const c = col(o.color, 0x7ad8ff);
  const f = Grp(root, 0, 1.2, 0);
  const core = M(G.sph, mat(col(o.core, 0xe8fbff), { emissive: c, emissiveIntensity: 3 }), 0, 0, 0, 0.17, 0.17, 0.17, f, false);
  const gm = C.uniq(mat(c, { emissive: c, emissiveIntensity: 1.6, opacity: 0.38, depthWrite: false }));
  const glowM = M(G.sph, gm, 0, 0, 0, 0.4, 0.4, 0.4, f, false);
  const tail = rot(M(G.cone, gm, 0, -0.42, -0.05, 0.26, 0.6, 0.26, f, false), Math.PI + 0.25, 0, 0);
  M(G.sphLo, EYE, -0.1, 0.06, 0.37, 0.04, 0.06, 0.03, f, false); M(G.sphLo, EYE, 0.1, 0.06, 0.37, 0.04, 0.06, 0.03, f, false);
  const motes: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) motes.push(M(G.sphLo, mat(c, { emissive: c, emissiveIntensity: 2.5 }), 0, 0, 0, 0.05, 0.05, 0.05, f, false));
  const light = C.light(f, c, 1.5, 7, 0, 0, 0);
  return {
    parts: { float: f, core, glow: glowM, tail, motes, light },
    anim(dt, s, st) {
      const p = st.atk, d = st.dk, t = st.t;
      f.position.y = lerp(1.2 + Math.sin(t * 2.2) * 0.15, 0.3, d);
      f.rotation.x = clamp(st.spd / 6, 0, 0.4);
      const fl = 1 + Math.sin(t * 7) * 0.06 + kf(p, -0.2, 0.7);
      glowM.scale.setScalar(0.4 * fl * (1 - d * 0.7)); core.scale.setScalar(0.17 * (1 - d * 0.6));
      tail.scale.set(0.26 * fl, 0.6 + Math.sin(t * 9) * 0.08, 0.26 * fl);
      for (let i = 0; i < 3; i++) { const a = t * 2.5 + i * TAU / 3, rr = 0.55 + kf(p, -0.2, 0.5); motes[i].position.set(Math.cos(a) * rr, Math.sin(t * 3 + i) * 0.2, Math.sin(a) * rr); motes[i].visible = d < 0.6; }
      gm.opacity = 0.38 * (1 - d * 0.8);
      if (light) light.visible = d < 0.8;
    },
  };
}, { cat: 'creature', atkDur: 0.7, doc: 'Options: color (glow), core, light (adds a PointLight). Swamp: 0x9aff7a, cave: 0xc08aff' });

/* ---------------- moss golem ---------------- */
def('mossGolem', (root, o) => {
  const st0 = mat(col(o.stone, 0x6e6c66), { flatShading: true, roughness: 0.95 }), moss = mat(col(o.moss, 0x5f8a34), { flatShading: true, roughness: 0.95 });
  const em = glow(col(o.eyes, 0x9cff6a), 2.4);
  const body = Grp(root);
  const legL = Grp(body, -0.4, 0.8, 0), legR = Grp(body, 0.4, 0.8, 0);
  for (const L of [legL, legR]) M(G.box, st0, 0, -0.4, 0, 0.44, 0.8, 0.5, L);
  M(G.box, st0, 0, 0.95, 0, 0.95, 0.4, 0.62, body);
  const torso = rot(M(G.dode, st0, 0, 1.6, 0, 0.82, 0.72, 0.62, body), 0.2, 0.3, 0);
  M(G.box, em, 0, 1.6, 0.56, 0.16, 0.16, 0.04, body, false);
  const head = Grp(body, 0, 2.2, 0.32);
  rot(M(G.dode, st0, 0, 0, 0, 0.34, 0.3, 0.3, head), 0, 0.4, 0);
  M(G.box, em, -0.11, 0.02, 0.27, 0.08, 0.05, 0.03, head, false); M(G.box, em, 0.11, 0.02, 0.27, 0.08, 0.05, 0.03, head, false);
  M(G.ico, moss, 0, 0.2, -0.05, 0.28, 0.12, 0.26, head);
  M(G.ico, moss, 0, 2.15, -0.2, 0.7, 0.22, 0.5, body);
  const arms: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const sh = M(G.dode, st0, sx * 0.88, 2.0, 0, 0.4, 0.38, 0.4, body);
    M(G.ico, moss, sx * 0.88, 2.3, 0, 0.32, 0.12, 0.32, body);
    M(G.sphLo, mat(sx < 0 ? 0xf2a0c8 : 0xf2e86d), sx * 0.8, 2.42, 0.1, 0.07, 0.05, 0.07, body, false);
    const A = Grp(body, sx * 0.95, 1.95, 0);
    M(G.dode, st0, 0, -0.45, 0, 0.28, 0.42, 0.3, A);
    M(G.dode, st0, 0, -1.08, 0.05, 0.4, 0.38, 0.4, A);
    arms.push(A); void sh;
  }
  return {
    parts: { body, head, torso, leftArm: arms[0], rightArm: arms[1], legL, legR },
    anim(dt, s, st) {
      const amt = clamp(st.spd / 3, 0, 1.2); if (amt > 0.03) st.ph += dt * (2.5 + st.spd * 0.8);
      const sn = Math.sin(st.ph), p = st.atk, d = st.dk, t = st.t;
      legL.rotation.x = sn * 0.45 * amt; legR.rotation.x = -sn * 0.45 * amt;
      const sl = kf(p, -2.9, -0.4);
      arms[0].rotation.set(-sn * 0.35 * amt + sl, 0, -0.12); arms[1].rotation.set(sn * 0.35 * amt + sl, 0, 0.12);
      body.rotation.set(0.08 + kf(p, -0.2, 0.35) + d * 0.6, 0, Math.sin(st.ph) * 0.06 * amt);
      body.position.y = Math.abs(Math.cos(st.ph)) * 0.06 * amt + Math.sin(t * 1.3) * 0.015 - d * 0.5;
      head.rotation.set(d * 0.6, Math.sin(t * 0.4) * 0.2 * (1 - amt), 0);
      if (d > 0) { legL.rotation.x = lerp(legL.rotation.x, -1.2, d); legR.rotation.x = lerp(legR.rotation.x, -1.0, d); arms[0].rotation.x = lerp(arms[0].rotation.x, -0.5, d); arms[1].rotation.x = lerp(arms[1].rotation.x, -0.6, d); }
    },
  };
}, { cat: 'creature', atkDur: 1.1, doc: 'Options: stone, moss, eyes. ~2.6 tall', partsDoc: ['body', 'head', 'torso', 'leftArm', 'rightArm', 'legL', 'legR'] });

/* ---------------- bog frog-man ---------------- */
def('frogman', (root, o) => {
  const sk = mat(col(o.color, 0x5c8a3a), { roughness: 0.5 }), bl = mat(col(o.belly, 0xc8d08a), { roughness: 0.6 }), dk = mat(0x3a5a26, { flatShading: true });
  const body = Grp(root);
  const legs: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const L = Grp(body, sx * 0.22, 0.55, 0);
    rot(M(G.box, sk, 0, -0.1, 0.1, 0.2, 0.36, 0.22, L), -0.7, 0, 0);
    M(G.box, sk, 0, -0.34, 0.02, 0.16, 0.32, 0.16, L);
    M(G.box, sk, 0, -0.52, 0.12, 0.28, 0.06, 0.38, L);
    legs.push(L);
  }
  const tor = Grp(body, 0, 0.95, 0); tor.rotation.x = 0.3;
  M(G.sph, sk, 0, 0, 0, 0.42, 0.44, 0.36, tor);
  M(G.sph, bl, 0, -0.04, 0.17, 0.32, 0.34, 0.22, tor);
  M(G.ico, dk, -0.15, 0.2, -0.28, 0.1, 0.08, 0.08, tor); M(G.ico, dk, 0.18, 0.05, -0.3, 0.08, 0.07, 0.07, tor);
  const head = Grp(body, 0, 1.36, 0.2);
  M(G.sph, sk, 0, 0, 0, 0.36, 0.24, 0.34, head);
  M(G.box, mat(0x2a1a1a), 0, -0.06, 0.26, 0.46, 0.03, 0.1, head, false);
  for (const sx of [-1, 1]) { M(G.sph, mat(0xf0e8a0, { roughness: 0.3 }), sx * 0.19, 0.16, 0.12, 0.11, 0.11, 0.11, head); M(G.sphLo, EYE, sx * 0.2, 0.17, 0.22, 0.05, 0.07, 0.03, head, false); }
  const tongue = Grp(head, 0, -0.07, 0.28);
  M(G.box, mat(0xe06a7a), 0, 0, 0.05, 0.08, 0.03, 0.1, tongue, false);
  const arms: THREE.Group[] = [];
  for (const sx of [-1, 1]) { const A = Grp(body, sx * 0.4, 1.15, 0.05); M(G.box, sk, 0, -0.3, 0, 0.11, 0.58, 0.12, A); M(G.sph, sk, 0, -0.62, 0.02, 0.09, 0.07, 0.11, A); arms.push(A); }
  if (o.spear !== false) {
    const sp = Grp(arms[1], 0, -0.6, 0.02);
    M(G.cylLo, mat(PAL.wood), 0, 0.1, 0, 0.025, 1.7, 0.025, sp); M(G.tet, mat(0x8a8a90, { flatShading: true }), 0, 1.02, 0, 0.09, 0.18, 0.09, sp);
  }
  return {
    parts: { body, head, tongue, leftArm: arms[0], rightArm: arms[1], legs },
    anim(dt, s, st) {
      const amt = clamp(st.spd / 4, 0, 1.3); if (amt > 0.03) st.ph += dt * (4 + st.spd * 1.2);
      const sn = Math.sin(st.ph), t = st.t, p = st.atk, d = st.dk;
      legs[0].rotation.x = sn * 0.5 * amt; legs[1].rotation.x = -sn * 0.5 * amt;
      arms[0].rotation.set(-sn * 0.4 * amt, 0, -0.15); arms[1].rotation.set(sn * 0.4 * amt + kf(p, -0.6, -1.4), 0, 0.15);
      body.position.y = Math.abs(Math.sin(st.ph)) * 0.12 * amt + Math.sin(t * 3) * 0.015;
      head.rotation.set(Math.sin(t * 5) * 0.03, 0, 0);
      const tl = p > 0.3 && p < 0.75 ? Math.sin((p - 0.3) / 0.45 * Math.PI) : 0;
      tongue.scale.set(1, 1, 1 + tl * 11);
      body.rotation.x = lerp(0, -1.4, d); body.position.y += 0.15 * d;
    },
  };
}, { cat: 'creature', atkDur: 0.9, doc: 'Options: color, belly, spear(bool). Attack = tongue lash + spear jab' });

/* ---------------- harpy (storm bird) ---------------- */
def('harpy', (root, o) => {
  const pl = mat(col(o.color, 0x6a5a8a), { flatShading: true }), tip = mat(col(o.tips, 0x3a2f55), { flatShading: true }), beak = mat(0xe0b040, { roughness: 0.5 });
  const f = Grp(root, 0, 1.8, 0);
  M(G.sph, pl, 0, 0, 0, 0.3, 0.3, 0.52, f);
  M(G.sph, mat(col(o.chest, 0xc8b8d8)), 0, -0.06, 0.14, 0.22, 0.22, 0.32, f);
  const head = Grp(f, 0, 0.18, 0.48);
  M(G.sph, pl, 0, 0, 0, 0.2, 0.19, 0.22, head);
  rot(M(G.cone, beak, 0, -0.04, 0.26, 0.07, 0.2, 0.07, head), Math.PI / 2 + 0.3, 0, 0);
  const em = glow(0xffb020, 2); M(G.sphLo, em, -0.1, 0.05, 0.16, 0.035, 0.035, 0.03, head, false); M(G.sphLo, em, 0.1, 0.05, 0.16, 0.035, 0.035, 0.03, head, false);
  rot(M(G.coneLo, tip, 0, 0.16, -0.12, 0.05, 0.3, 0.05, head), -1.0, 0, 0);
  const wings: THREE.Group[] = [], outer: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const W = Grp(f, sx * 0.22, 0.08, 0.02);
    M(G.box, pl, sx * 0.38, 0, 0, 0.76, 0.05, 0.48, W);
    const O = Grp(W, sx * 0.76, 0, 0);
    M(G.box, pl, sx * 0.3, 0, -0.04, 0.6, 0.04, 0.4, O);
    rot(M(G.box, tip, sx * 0.66, 0, -0.08, 0.36, 0.035, 0.16, O), 0, sx * 0.3, 0);
    rot(M(G.box, tip, sx * 0.5, 0, -0.26, 0.3, 0.035, 0.14, O), 0, sx * 0.7, 0);
    wings.push(W); outer.push(O);
  }
  const tail = Grp(f, 0, 0.02, -0.48);
  for (let i = -1; i <= 1; i++) rot(M(G.box, tip, i * 0.1, 0, -0.22, 0.12, 0.03, 0.44, tail), 0, i * 0.35, 0);
  const tal: THREE.Group[] = [];
  for (const sx of [-1, 1]) { const T = Grp(f, sx * 0.12, -0.22, 0.05); M(G.cylLo, beak, 0, -0.15, 0, 0.025, 0.3, 0.025, T); M(G.coneLo, mat(0x2a2420), 0, -0.32, 0.05, 0.04, 0.1, 0.04, T); tal.push(T); }
  return {
    parts: { float: f, head, wingL: wings[0], wingR: wings[1], tail, talons: tal },
    anim(dt, s, st) {
      const p = st.atk, d = st.dk, t = st.t, rate = 7 + clamp(st.spd, 0, 8) * 0.5;
      f.position.set(0, lerp(1.8 + Math.sin(t * rate) * 0.08 + kf(p, 0.4, -0.8), 0.32, d), kf(p, -0.4, 1.0));
      f.rotation.set(clamp(st.spd / 10, 0, 0.3) + kf(p, -0.5, 0.5), 0, d * 0.2);
      const fl = Math.sin(t * rate) * (1 - d);
      wings[0].rotation.z = fl * 0.7 + d * 0.15; wings[1].rotation.z = -fl * 0.7 - d * 0.15;
      outer[0].rotation.z = Math.sin(t * rate - 0.8) * 0.45 * (1 - d); outer[1].rotation.z = -outer[0].rotation.z;
      for (const T of tal) T.rotation.x = kf(p, 0.2, -1.2) - 0.3;
      tail.rotation.x = Math.sin(t * 2) * 0.1;
    },
  };
}, { cat: 'creature', atkDur: 0.9, doc: 'Mountain storm harpy (bird). Options: color, tips, chest. Flies at y~1.8, dives on attack' });

/* ---------------- ice / crystal elemental ---------------- */
def('elemental', (root, o, C) => {
  const c = col(o.color, o.kind === 'crystal' ? 0xc08aff : 0x8fd8ff);
  const cm = C.uniq(mat(c, { emissive: c, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.1, flatShading: true, opacity: 0.88 }));
  const coreM = mat(0xffffff, { emissive: c, emissiveIntensity: 2.8 });
  const f = Grp(root, 0, 1.15, 0);
  const core = M(G.oct, coreM, 0, 0.1, 0, 0.2, 0.3, 0.2, f, false);
  const torso = M(G.oct, cm, 0, 0.1, 0, 0.46, 0.72, 0.4, f);
  const head = Grp(f, 0, 0.95, 0.02);
  M(G.oct, cm, 0, 0, 0, 0.22, 0.32, 0.22, head);
  M(G.box, coreM, -0.07, 0.02, 0.15, 0.06, 0.03, 0.03, head, false); M(G.box, coreM, 0.07, 0.02, 0.15, 0.06, 0.03, 0.03, head, false);
  const shards: THREE.Mesh[] = [];
  for (const [x, y, z, rz] of [[-0.42, 0.55, 0, 0.6], [0.42, 0.55, 0, -0.6], [-0.2, 0.7, -0.25, 0.3], [0.22, 0.75, -0.22, -0.3]]) shards.push(rot(M(G.oct, cm, x, y, z, 0.12, 0.38, 0.12, f), 0, 0, rz));
  const hands: THREE.Group[] = [];
  for (const sx of [-1, 1]) { const H = Grp(f, sx * 0.78, 0.15, 0.1); M(G.oct, cm, 0, 0, 0, 0.2, 0.28, 0.2, H); hands.push(H); }
  const orbit: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) orbit.push(M(G.oct, cm, 0, 0, 0, 0.07, 0.16, 0.07, f));
  const light = C.light(f, c, 1.2, 7, 0, 0.2, 0);
  return {
    parts: { float: f, core, torso, head, leftHand: hands[0], rightHand: hands[1], shards, orbit, light },
    anim(dt, s, st) {
      const p = st.atk, d = st.dk, t = st.t;
      f.position.y = lerp(1.15 + Math.sin(t * 1.8) * 0.1, 0.0, d);
      f.rotation.set(clamp(st.spd / 8, 0, 0.3), 0, 0);
      core.rotation.y = t * 2; head.rotation.y = Math.sin(t * 0.7) * 0.3;
      const k = kf(p, -0.5, 1);
      hands[0].position.set(lerp(-0.78, -0.25, Math.max(0, k)), 0.15 + Math.sin(t * 2.1) * 0.08 + kf(p, 0.5, 0), 0.1 + Math.max(0, k) * 0.7);
      hands[1].position.set(lerp(0.78, 0.25, Math.max(0, k)), 0.15 + Math.sin(t * 2.1 + 1) * 0.08 + kf(p, 0.5, 0), 0.1 + Math.max(0, k) * 0.7);
      for (let i = 0; i < 4; i++) { const a = t * 1.6 + i * TAU / 4, rr = 0.7 + d * 0.6; orbit[i].position.set(Math.cos(a) * rr, -0.6 + Math.sin(t * 2 + i) * 0.1 - d * 0.5 + 0.6 * d, Math.sin(a) * rr); }
      for (let i = 0; i < shards.length; i++) shards[i].position.y = [0.55, 0.55, 0.7, 0.75][i] - d * 0.8;
      setE0(cm, c, 0.35 + kf(p, 0.6, 1.2) + Math.sin(t * 3) * 0.1);
      cm.opacity = 0.88 - d * 0.4;
      if (light) light.visible = d < 0.8;
    },
  };
}, { cat: 'creature', atkDur: 1.0, doc: 'Options: kind ice|crystal, color, light', partsDoc: ['float', 'core', 'torso', 'head', 'leftHand', 'rightHand', 'shards', 'orbit'] });

/* ---------------- ghost / wraith ---------------- */
def('wraith', (root, o, C) => {
  const gm = C.uniq(mat(col(o.color, 0xbfd8e8), { emissive: 0x304858, emissiveIntensity: 1, opacity: 0.6, roughness: 0.4 }));
  const ec = col(o.eyes, 0x9effe0);
  const f = Grp(root, 0, 0.35, 0);
  const robe = M(G.cone, gm, 0, 0.75, 0, 0.5, 1.5, 0.5, f, false);
  const tat: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; tat.push(rot(M(G.coneLo, gm, Math.sin(a) * 0.36, 0.02, Math.cos(a) * 0.36, 0.13, 0.4, 0.13, f, false), Math.PI, 0, 0)); }
  const head = Grp(f, 0, 1.55, 0.02);
  M(G.sph, gm, 0, 0, 0, 0.3, 0.32, 0.3, head, false);
  M(G.cone, gm, 0, 0.22, -0.08, 0.27, 0.4, 0.27, head, false);
  M(G.sph, mat(0x05060a, { roughness: 1 }), 0, -0.03, 0.17, 0.2, 0.23, 0.15, head, false);
  const em = glow(ec, 3); M(G.sphLo, em, -0.07, 0.0, 0.29, 0.04, 0.05, 0.02, head, false); M(G.sphLo, em, 0.07, 0.0, 0.29, 0.04, 0.05, 0.02, head, false);
  const arms: THREE.Group[] = [];
  for (const sx of [-1, 1]) { const A = Grp(f, sx * 0.3, 1.25, 0.05); rot(M(G.cone, gm, 0, -0.3, 0, 0.14, 0.6, 0.14, A, false), Math.PI, 0, 0); M(G.sphLo, mat(0xd8e8f0, { emissive: 0x405060 }), 0, -0.62, 0, 0.07, 0.09, 0.07, A, false); arms.push(A); }
  const light = C.light(f, ec, 0.8, 5, 0, 1.4, 0.3);
  return {
    parts: { float: f, robe, head, leftArm: arms[0], rightArm: arms[1], tatters: tat, light },
    anim(dt, s, st) {
      const p = st.atk, d = st.dk, t = st.t, mv = clamp(st.spd / 5, 0, 1);
      f.position.y = 0.35 + Math.sin(t * 1.6) * 0.12 + d * 1.2;
      f.rotation.x = mv * 0.25 + kf(p, -0.25, 0.2);
      const r = kf(p, -2.6, -1.4);
      arms[0].rotation.set(-0.3 - mv * 0.3 + r + Math.sin(t * 2) * 0.1, 0, -0.25 - kf(p, 0.4, 0)); arms[1].rotation.set(-0.3 - mv * 0.3 + r + Math.sin(t * 2 + 1) * 0.1, 0, 0.25 + kf(p, 0.4, 0));
      for (let i = 0; i < 5; i++) tat[i].rotation.x = Math.PI + Math.sin(t * 4 + i * 1.7) * 0.25 - mv * 0.4;
      f.scale.setScalar(1 + kf(p, 0.1, 0.2));
      gm.opacity = 0.6 * (1 - d);
      em.visible; head.visible = d < 0.95; if (light) light.visible = d < 0.6;
    },
  };
}, { cat: 'creature', atkDur: 0.9, doc: 'Transparent ghost. Options: color, eyes, light. Death = fades out while rising' });

/* ---------------- mimic chest ---------------- */
def('mimic', (root, o) => {
  const wood = mat(col(o.wood, 0x7a4a26), { roughness: 0.8 }), trim = mat(col(o.trim, 0xc9a03a), { metalness: 0.8, roughness: 0.35 }), tooth = mat(0xf4eedc);
  const b = Grp(root);
  M(G.box, wood, 0, 0.34, 0, 1.0, 0.52, 0.7, b);
  M(G.box, trim, 0, 0.14, 0, 1.04, 0.07, 0.74, b); M(G.box, trim, 0, 0.56, 0, 1.04, 0.07, 0.74, b);
  for (const [x, z] of [[-0.4, 0.28], [0.4, 0.28], [-0.4, -0.28], [0.4, -0.28]]) M(G.box, mat(0x3a2412), x, 0.04, z, 0.14, 0.08, 0.14, b);
  M(G.box, mat(0x3a0e10), 0, 0.58, 0, 0.9, 0.04, 0.6, b, false);
  for (let i = 0; i < 6; i++) M(G.coneLo, tooth, -0.4 + i * 0.16, 0.66, 0.3, 0.05, 0.14, 0.05, b, false);
  const eyes = glow(0xffd23f, 2.4);
  M(G.sphLo, eyes, -0.2, 0.62, 0.1, 0.07, 0.07, 0.07, b, false); M(G.sphLo, eyes, 0.2, 0.62, 0.1, 0.07, 0.07, 0.07, b, false);
  const tongue = Grp(b, 0, 0.6, 0.1);
  M(G.box, mat(0xd04a5a), 0, 0, 0.25, 0.2, 0.04, 0.5, tongue, false);
  const lid = Grp(b, 0, 0.6, -0.35);
  M(G.box, wood, 0, 0.06, 0.35, 1.0, 0.12, 0.7, lid);
  M(G.halfCyl, wood, 0, 0.12, 0.35, 1.0, 0.24, 0.35, lid);
  M(G.box, trim, 0, 0.24, 0.35, 0.12, 0.27, 0.73, lid);
  M(G.box, trim, 0, 0.06, 0.71, 0.16, 0.18, 0.04, lid);
  for (let i = 0; i < 6; i++) rot(M(G.coneLo, tooth, -0.4 + i * 0.16, -0.04, 0.65, 0.05, 0.14, 0.05, lid, false), Math.PI, 0, 0);
  return {
    parts: { body: b, lid, tongue },
    anim(dt, s, st) {
      const amt = clamp(st.spd / 3, 0, 1.2); if (amt > 0.03) st.ph += dt * (3 + st.spd * 1.5);
      const hop = Math.abs(Math.sin(st.ph)) * amt, p = st.atk, d = st.dk, t = st.t;
      const twitch = Math.pow(Math.max(0, Math.sin(t * 1.3)), 12) * 0.12;
      const bite = p > 0 ? (p < 0.5 ? sm(p / 0.5) * 1.1 : 1.1 * (1 - sm((p - 0.5) / 0.15))) : 0;
      lid.rotation.x = -lerp(twitch + hop * 0.5 + bite, 1.3, d);
      tongue.rotation.x = lerp(-0.1 + Math.sin(t * 6) * 0.15 * (bite > 0.3 ? 1 : 0), 0.6, d);
      tongue.scale.z = bite > 0.3 || d > 0.2 ? 1 : 0.4;
      b.position.set(0, hop * 0.3, kf(p, -0.1, 0.4));
      b.rotation.set(0, 0, Math.sin(st.ph) * 0.1 * amt + d * 0.25);
    },
  };
}, { cat: 'creature', atkDur: 0.6, doc: 'Options: wood, trim. Idle = looks like a closed chest (twitches)' });

/* ---------------- mushroom creature ---------------- */
def('mushroom', (root, o, C) => {
  const cap = mat(col(o.cap, 0xc83a2e), { roughness: 0.6 }), spot = mat(col(o.spots, 0xf4ead8)), stem = mat(col(o.stem, 0xe8dcc0));
  const b = Grp(root);
  const feet: THREE.Group[] = [];
  for (const sx of [-1, 1]) { const F = Grp(b, sx * 0.14, 0.12, 0); M(G.sph, stem, 0, -0.04, 0.04, 0.1, 0.08, 0.13, F); feet.push(F); }
  M(G.frus, stem, 0, 0.42, 0, 0.3, 0.6, 0.3, b);
  M(G.sphLo, EYE, -0.1, 0.52, 0.26, 0.04, 0.06, 0.02, b, false); M(G.sphLo, EYE, 0.1, 0.52, 0.26, 0.04, 0.06, 0.02, b, false);
  M(G.box, mat(0x6a2a2a), 0, 0.42, 0.27, 0.08, 0.025, 0.02, b, false);
  const arms: THREE.Group[] = [];
  for (const sx of [-1, 1]) { const A = Grp(b, sx * 0.27, 0.5, 0); M(G.sph, stem, 0, -0.12, 0, 0.06, 0.13, 0.06, A); arms.push(A); }
  const capG = Grp(b, 0, 0.7, 0);
  M(G.hemi, cap, 0, 0, 0, 0.6, 0.42, 0.6, capG);
  M(G.cyl, mat(0xd8c8a8), 0, 0.0, 0, 0.58, 0.04, 0.58, capG, false);
  const q = new THREE.Quaternion(), n = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  for (const [az, el] of [[0.3, 0.9], [2.0, 0.6], [3.6, 0.7], [5.0, 0.5], [1.2, 0.35], [4.3, 1.3]]) {
    n.set(Math.cos(el) * Math.sin(az) / 0.6, Math.sin(el) / 0.42, Math.cos(el) * Math.cos(az) / 0.6).normalize();
    const sp = M(G.sphLo, spot, 0.6 * Math.cos(el) * Math.sin(az), 0.42 * Math.sin(el), 0.6 * Math.cos(el) * Math.cos(az), 0.1, 0.1, 0.03, capG, false);
    sp.quaternion.copy(q.setFromUnitVectors(Z, n));
  }
  const sporeM = C.uniq(mat(0xd8f07a, { emissive: 0xa0d040, emissiveIntensity: 1.2, opacity: 0.6, depthWrite: false }));
  const spores: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) spores.push(M(G.sphLo, sporeM, 0, 0, 0, 0.12, 0.12, 0.12, b, false));
  return {
    parts: { body: b, cap: capG, spores },
    anim(dt, s, st) {
      const amt = clamp(st.spd / 3, 0, 1.2); if (amt > 0.03) st.ph += dt * (5 + st.spd * 1.5);
      const sn = Math.sin(st.ph), p = st.atk, d = st.dk, t = st.t;
      feet[0].position.z = sn * 0.08 * amt; feet[1].position.z = -sn * 0.08 * amt;
      feet[0].position.y = 0.12 + Math.max(0, sn) * 0.05 * amt; feet[1].position.y = 0.12 + Math.max(0, -sn) * 0.05 * amt;
      arms[0].rotation.set(-sn * 0.5 * amt, 0, -0.3 - Math.sin(t * 2) * 0.05); arms[1].rotation.set(sn * 0.5 * amt, 0, 0.3 + Math.sin(t * 2) * 0.05);
      const sq = kf(p, -0.3, 0.25);
      capG.scale.set(1 - sq * 0.3, 1 + sq, 1 - sq * 0.3); capG.position.y = 0.7 + Math.sin(t * 3) * 0.01;
      b.rotation.set(0, 0, sn * 0.08 * amt + d * 1.4);
      b.position.set(-d * 0.35, Math.abs(sn) * 0.04 * amt + d * 0.3, 0);
      const pf = p > 0.45 ? (p - 0.45) / 0.55 : 0;
      for (let i = 0; i < 5; i++) { const sp = spores[i]; sp.visible = pf > 0; if (pf > 0) { const a = i * TAU / 5 + t; sp.position.set(Math.cos(a) * (0.3 + pf * 0.9), 0.8 + pf * 0.3, Math.sin(a) * (0.3 + pf * 0.9)); sp.scale.setScalar(0.08 + pf * 0.2); } }
      sporeM.opacity = 0.6 * (1 - pf);
    },
  };
}, { cat: 'creature', atkDur: 1.0, doc: 'Options: cap, spots, stem. Cave variant: {cap:0x3a8ab0, spots:0x9af0ff}. Attack = spore puff' });

/* ---------------- rat ---------------- */
def('rat', (root, o) => {
  const fur = mat(col(o.color, 0x6a5a52), { flatShading: true }), pink = mat(0xd89a9a);
  const s = o.size || 1, b = Grp(root); b.scale.setScalar(s);
  M(G.sph, fur, 0, 0.2, 0, 0.2, 0.17, 0.34, b);
  const head = Grp(b, 0, 0.24, 0.3);
  M(G.sph, fur, 0, 0, 0, 0.13, 0.12, 0.14, head);
  rot(M(G.cone, fur, 0, -0.02, 0.15, 0.08, 0.18, 0.08, head), Math.PI / 2, 0, 0);
  M(G.sphLo, pink, 0, -0.02, 0.25, 0.025, 0.025, 0.025, head, false);
  for (const sx of [-1, 1]) { rot(M(G.cyl, pink, sx * 0.09, 0.12, -0.02, 0.06, 0.015, 0.06, head), Math.PI / 2, 0, sx * 0.4); M(G.sphLo, glow(0xff3a2a, 1.5), sx * 0.07, 0.04, 0.1, 0.022, 0.022, 0.022, head, false); }
  const tail = Grp(b, 0, 0.16, -0.32);
  seg(tail, G.cylLo, pink, 0, 0, 0, 0, -0.06, -0.3, 0.025);
  const tail2 = Grp(tail, 0, -0.06, -0.3); seg(tail2, G.coneLo, pink, 0, 0, 0, 0.05, -0.04, -0.3, 0.02);
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[-0.12, 0.17], [0.12, 0.17], [-0.12, -0.17], [0.12, -0.17]]) { const L = Grp(b, x, 0.1, z); M(G.box, fur, 0, -0.05, 0.02, 0.06, 0.1, 0.08, L); legs.push(L); }
  return {
    parts: { body: b, head, tail },
    anim(dt, sx, st) {
      const amt = clamp(st.spd / 4, 0, 1.3); if (amt > 0.03) st.ph += dt * (10 + st.spd * 3);
      const sn = Math.sin(st.ph), p = st.atk, d = st.dk, t = st.t;
      legs[0].rotation.x = legs[3].rotation.x = sn * 0.8 * amt; legs[1].rotation.x = legs[2].rotation.x = -sn * 0.8 * amt;
      tail.rotation.y = Math.sin(t * 5) * 0.4; tail2.rotation.y = Math.sin(t * 5 - 1) * 0.6;
      head.rotation.set(Math.sin(t * 9) * 0.06 + kf(p, -0.3, 0.2), Math.sin(t * 1.3) * 0.3 * (1 - amt), 0);
      b.position.set(0, d * 0.42 * s + Math.abs(Math.cos(st.ph)) * 0.03 * amt, kf(p, -0.1, 0.35) * s);
      b.rotation.z = Math.PI * d;
    },
  };
}, { cat: 'creature', atkDur: 0.5, doc: 'Options: color, size (1 = ~0.9 long)' });
