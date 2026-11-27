/** The 4 DESIGN bosses: koningStilstand (alias `boss`, 3-way split), motmoeder, mor, reina. Mini-boss schimridder/organist live in enemies.ts. */
import * as THREE from 'three';
import { def, extend, alias, mat, G, M, Grp, rot, seg, col, clamp, lerp, kf, sm, setE0, PAL, TAU } from './core';
import { buildHuman, animBiped } from './humanoids';
import './bosses';
import './enemies';

const glow = (hex: number, i = 2) => mat(hex, { emissive: hex, emissiveIntensity: i });

/* ---------------- Koning Stilstand: kingSlime + 3 split lobes ---------------- */
extend('koningStilstand', 'kingSlime', {}, { doc: 'Boss 1 Koning Stilstand (DESIGN id `boss`). state.split 0..1 = 3-way split: three lobes bulge out and separate (spawn 3 koninkje at 1). state.phase 1..3.', partsDoc: ['body', 'core', 'eyes', 'brows', 'mouth', 'crown', 'drips', 'group', 'bodyMat', 'lobes', 'cracks'] },
  (root, o, C, res) => {
    const r = o.size, bm = res.parts!.bodyMat;
    const lobes: THREE.Mesh[] = [], cracks: THREE.Mesh[] = [];
    const cm = C.uniq(mat(0xff4a6a, { emissive: 0xff2a4a, emissiveIntensity: 2 })); // glowing split seams
    for (let i = 0; i < 3; i++) {
      lobes.push(M(G.sph, bm, 0, r * 0.6, 0, 0.01, 0.01, 0.01, root, false));
      const c = M(G.box, cm, 0, r * 0.85, 0, 0.05, r * 1.4, 0.05, root, false); c.rotation.y = i / 3 * TAU + 0.5; c.visible = false; cracks.push(c);
    }
    const base = res.anim!;
    res.parts!.lobes = lobes; res.parts!.cracks = cracks;
    res.anim = (dt, s, st, m) => {
      base(dt, s, st, m);
      const k = clamp(s.split || 0, 0, 1), P = clamp(st.phase, 1, 3), g = res.parts!.group as THREE.Group;
      const warn = P === 3 ? 0.35 + 0.3 * Math.sin(st.t * 7) : 0;
      lobes.forEach((l, i) => {
        const a = i / 3 * TAU + 0.5, rr = r * (0.55 + 1.5 * k), sz = r * (0.2 + 0.55 * k + warn * 0.1) * (k > 0 || P === 3 ? 1 : 0.01);
        l.position.set(Math.sin(a) * rr, r * 0.5 * sz / r + 0.05, Math.cos(a) * rr); l.scale.set(sz, sz * 0.85, sz);
        cracks[i].visible = P === 3 && k < 1 && st.dk < 0.5; cracks[i].scale.set(0.05 + warn * 0.04, r * 1.4, 0.05);
      });
      g.scale.multiplyScalar(1 - 0.4 * k);
    };
  });
alias('boss', 'koningStilstand');

/* ---------------- De Motmoeder ---------------- */
def('motmoeder', (root, o, C) => {
  const fur = mat(col(o.fur, 0x8a7a6a), { flatShading: true }), furD = mat(0x4a3e34, { flatShading: true }), pale = mat(0xe8dcc8);
  const wm = C.uniq(mat(col(o.wing, 0x6a5a8a), { side: THREE.DoubleSide, roughness: 0.8, flatShading: true }));
  const wm2 = C.uniq(mat(col(o.wing2, 0x3a3052), { side: THREE.DoubleSide, roughness: 0.8, flatShading: true }));
  const spot = C.uniq(mat(0xffe27a, { emissive: 0xffc040, emissiveIntensity: 0.8 }));
  const mid = Grp(root, 0, 2.4, 0);
  const abd = M(G.sph, fur, 0, -0.1, -1.0, 0.55, 0.5, 1.15, mid);
  for (let i = 0; i < 4; i++) M(G.box, furD, 0, 0.35 - i * 0.04, -0.5 - i * 0.38, 0.9 - i * 0.12, 0.08, 0.1, mid, false);
  const th = M(G.sph, fur, 0, 0.05, 0.0, 0.6, 0.55, 0.65, mid);
  const head = Grp(mid, 0, 0.1, 0.75);
  M(G.sph, fur, 0, 0, 0, 0.38, 0.36, 0.34, head);
  const eyeM = C.uniq(mat(0xffd060, { emissive: 0xffa020, emissiveIntensity: 1.6 }));
  const eyes = [M(G.sph, eyeM, -0.24, 0.06, 0.22, 0.14, 0.17, 0.1, head, false), M(G.sph, eyeM, 0.24, 0.06, 0.22, 0.14, 0.17, 0.1, head, false)];
  const mouthM = C.uniq(mat(0xffe8a0, { emissive: 0xffd060, emissiveIntensity: 0.2 }));
  const mouth = rot(M(G.cone, mouthM, 0, -0.1, 0.4, 0.07, 0.4, 0.07, head, false), Math.PI / 2 + 0.5, 0, 0);
  const ant: THREE.Mesh[] = [];
  for (const s of [-1, 1]) { ant.push(rot(M(G.cone, pale, s * 0.18, 0.5, 0.15, 0.1, 0.8, 0.03, head), -0.3, 0, -s * 0.5)); }
  const wing = (sx: number, big: boolean, m: THREE.Material) => {
    const g = Grp(mid, sx * 0.4, 0.3, big ? 0.15 : -0.35); const L = big ? 2.3 : 1.7, W = big ? 1.6 : 1.1, z0 = big ? -0.1 : -0.3;
    const a = M(G.box, m, sx * L * 0.5, 0, z0, L, 0.04, W, g);
    const tip = M(G.box, m, sx * L * 0.85, 0, z0 - W * 0.45, L * 0.45, 0.04, W * 0.5, g); tip.rotation.y = sx * -0.4;
    if (big) M(G.sph, spot, sx * L * 0.65, 0.04, z0 + 0.1, 0.34, 0.04, 0.34, g, false);
    return g;
  };
  const wL = wing(-1, true, wm), wR = wing(1, true, wm), hL = wing(-1, false, wm2), hR = wing(1, false, wm2);
  const chainM = mat(0x5a5a62, { metalness: 0.8, roughness: 0.4 }), chains: THREE.Group[] = [];
  for (const [x, z] of [[-0.3, 0.3], [0.3, 0.3]]) {
    const c = Grp(mid, x, -0.4, z); chains.push(c);
    for (let i = 0; i < 2; i++) M(G.torus, chainM, 0, -0.2 - i * 0.25, 0, 0.1, 0.1, 0.1, c, false).rotation.y = i * 1.57;
    M(G.cyl, chainM, 0, -0.85, 0, 0.1, 0.06, 0.1, c);
  }
  const dust: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) dust.push(M(G.oct, glow(0xffe8a0, 1.2), 0, 0, 0, 0.05, 0.05, 0.05, root, false));
  return {
    parts: { mid, head, thorax: th, abdomen: abd, wingL: wL, wingR: wR, hindL: hL, hindR: hR, antennae: ant, eyes, mouth, chains, dust, wingMat: wm, eyeMat: eyeM },
    anim(dt, s, st) {
      const p = st.atk, d = st.dk, P = clamp(st.phase, 1, 3), t = st.t, sp = 7 + P * 2;
      const grounded = s.open ? 1 : 0;
      const f = (1 - d) * Math.sin(t * sp) * (0.75 - 0.5 * grounded);
      const dive = p > 0 ? (p < 0.5 ? sm(p / 0.5) : 1 - sm((p - 0.5) / 0.4)) : 0;
      mid.position.set(0, lerp(2.4 + Math.sin(t * 1.6) * 0.18 - dive * 1.9 - grounded * 1.9, 0.5, d), kf(p, -0.4, 1.4));
      mid.rotation.set(kf(p, -0.2, 0.9) + clamp(st.spd / 8, 0, 0.2), 0, d * 0.4);
      wL.rotation.z = f; wR.rotation.z = -f; hL.rotation.z = f * 0.8 + 0.1; hR.rotation.z = -f * 0.8 - 0.1;
      wL.rotation.y = f * 0.15; wR.rotation.y = -f * 0.15;
      head.rotation.x = 0.2 + Math.sin(t * 2) * 0.05; ant.forEach((a, i) => a.rotation.x = -0.3 + Math.sin(t * 3 + i) * 0.2);
      mouthM.emissiveIntensity = 0.2 + (s.telegraph || 0) * 2.5;
      setE0(eyeM, P === 3 ? 0xff3a2a : 0xffa020, 1.6 + (P - 1) * 0.5);
      setE0(wm, P === 3 ? 0x501a3a : 0x000000, 1);
      for (let i = 0; i < dust.length; i++) {
        const q = (t * 0.5 + i / dust.length) % 1, a = i * 2.4 + t * 0.6, on = P >= 2 ? 1 : 0;
        dust[i].position.set(Math.cos(a) * (1.2 + q) , mid.position.y - q * 1.6 + 0.4, Math.sin(a) * (1.2 + q) - 0.3);
        dust[i].scale.setScalar(0.06 * (1 - q) * on * (1 - d)); dust[i].rotation.y = t * 3;
      }
      chains.forEach((c, i) => c.rotation.z = Math.sin(t * 2 + i) * 0.15);
    },
  };
}, { cat: 'boss', atkDur: 1.5, doc: 'Boss 2 De Motmoeder (giant moth, 4.6 wide). Flies at y~2.4; attack = dive (state.open=true keeps her landed for the punish window). state.phase: 2 adds falling glitter dust, 3 red eyes. telegraph = mouth glow (light-eating).', partsDoc: ['mid', 'head', 'thorax', 'abdomen', 'wingL', 'wingR', 'hindL', 'hindR', 'antennae', 'eyes', 'mouth', 'chains', 'dust'] });

/* ---------------- Mor, het Getijdenbeest ---------------- */
def('mor', (root, o, C) => {
  const sh = mat(col(o.shell, 0xc08a3a), { metalness: 0.7, roughness: 0.45, flatShading: true }), shD = mat(0x7a5a24, { metalness: 0.6, roughness: 0.5 });
  const crab = mat(col(o.body, 0x9a4a3a), { flatShading: true, roughness: 0.7 }), crabL = mat(0xd09a7a, { flatShading: true });
  const barn = mat(0xb8b0a0, { flatShading: true }), alg = mat(0x2f5a3a, { flatShading: true });
  const b = Grp(root), S = 1;
  // bell shell
  const shell = Grp(b, 0, 0.9, -0.9); shell.rotation.x = 0.0;
  const bell = Grp(shell);
  M(G.frus, sh, 0, 1.7, 0, 1.95, 3.0, 1.95, bell); M(G.hemi, sh, 0, 3.15, 0, 1.4, 0.9, 1.4, bell);
  const rim = M(G.torus, shD, 0, 0.2, 0, 1.97, 1.97, 1.2, bell); rim.rotation.x = Math.PI / 2;
  M(G.torus, shD, 0, 1.9, 0, 1.55, 1.55, 1.2, bell).rotation.x = Math.PI / 2;
  M(G.cyl, shD, 0, 4.1, 0, 0.15, 0.4, 0.15, bell);
  const clapper = Grp(bell, 0, 0.35, 0); M(G.cyl, shD, 0, -0.25, 0, 0.08, 0.5, 0.08, clapper); M(G.sph, shD, 0, -0.5, 0, 0.25, 0.25, 0.25, clapper);
  const plateM = C.uniq(mat(0x6ae0d0, { emissive: 0x20b0a0, emissiveIntensity: 1.6, flatShading: true, roughness: 0.5 }));
  const plates: THREE.Mesh[] = [];
  [[0.6, 1.2, 1.7], [-0.9, 2.2, 1.35], [0.3, 2.9, -1.15]].forEach(([x, y, z], i) => {
    const pm = M(G.dode, plateM, x * 1.0, y, z * 0.9, 0.5, 0.42, 0.3, bell); pm.lookAt(x * 3, y, z * 3); plates.push(pm);
    M(G.coneLo, barn, x * 1.1, y + 0.3, z * 1.0, 0.18, 0.3, 0.18, bell);
  });
  for (let i = 0; i < 1; i++) { const a = i * 1.3 + 0.4; M(G.coneLo, barn, Math.sin(a) * 1.5, 0.6 + i * 0.4, Math.cos(a) * 1.5, 0.16, 0.26, 0.16, bell); }
  M(G.sph, alg, -1.2, 0.45, 1.0, 0.4, 0.2, 0.3, bell, false);
  // crab body
  const crabB = Grp(b, 0, 0, 0);
  M(G.sph, crab, 0, 0.9, 0.9, 1.1, 0.65, 1.2, crabB);
  const face = Grp(crabB, 0, 1.0, 1.9);
  M(G.sph, crab, 0, 0, 0, 0.7, 0.45, 0.45, face);
  const eyeM = C.uniq(mat(0xffe060, { emissive: 0xffa020, emissiveIntensity: 1.2 })), eyes: THREE.Mesh[] = [];
  const stalks: THREE.Group[] = [];
  for (const s of [-1, 1]) { const g = Grp(face, s * 0.38, 0.2, 0.2); stalks.push(g); M(G.cyl, crabL, 0, 0.25, 0, 0.06, 0.5, 0.06, g); eyes.push(M(G.sph, eyeM, 0, 0.55, 0.03, 0.17, 0.17, 0.17, g, false)); M(G.sphLo, EYE, 0, 0.55, 0.16, 0.07, 0.07, 0.04, g, false); }
  const mouth = M(G.box, mat(0x2a0e0a), 0, -0.1, 0.43, 0.7, 0.12, 0.05, face, false);
  const claw = (sx: number, big: number) => {
    const g = Grp(crabB, sx * 1.4, 1.0, 1.4);
    seg(g, G.cylLo, crab, 0, 0, 0, sx * 0.4, 0.1, 0.8, 0.2 * big);
    const hand = Grp(g, sx * 0.4, 0.1, 0.8);
    M(G.ico, crab, 0, 0, 0.5 * big, 0.7 * big, 0.5 * big, 0.75 * big, hand);
    const up = Grp(hand, 0, 0.12 * big, 0.8 * big), lo = Grp(hand, 0, -0.12 * big, 0.8 * big);
    rot(M(G.cone, crabL, 0, 0, 0.5 * big, 0.2 * big, 0.9 * big, 0.12 * big, up), Math.PI / 2, 0, 0); rot(M(G.cone, crabL, 0, 0, 0.5 * big, 0.2 * big, 0.9 * big, 0.12 * big, lo), Math.PI / 2, 0, 0);
    return { g, up, lo };
  };
  const cL = claw(-1, 1.5), cR = claw(1, 1.0);
  const legs: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, g = Grp(crabB, s * 1.0, 0.7, 1.0 - (i >> 1) * 0.9); legs.push(g); rot(M(G.cylLo, crab, s * 0.55, -0.3, 0, 0.11, 1.4, 0.11, g), 0, 0, s * 0.9); }
  // chains + hook anchors
  const chainM = mat(0x4a4a52, { metalness: 0.8, roughness: 0.4 }), chains: THREE.Group[] = [];
  for (const s of [-1, 1]) { const c = Grp(crabB, s * 0.9, 1.3, 0.2); chains.push(c); for (let i = 0; i < 2; i++) M(G.torus, chainM, s * 0.2 * i, 0.0, -i * 0.28, 0.14, 0.14, 0.14, c, false).rotation.y = i * 1.57; }
  return {
    parts: { body: b, crabBody: crabB, shell, bell, clapper, plates, face, mouth, eyes, stalks, clawL: cL.g, clawR: cR.g, clawLUp: cL.up, clawLLow: cL.lo, legs, chains, plateMat: plateM },
    api(m: any) {
      /** remove barnacle plates: setPlates(n) keeps n of 3 */
      m.setPlates = (n: number) => plates.forEach((pl, i) => { pl.visible = i < n; });
    },
    anim(dt, s, st) {
      const a = clamp(st.spd / 5, 0, 1.3), p = st.atk, d = st.dk, P = clamp(st.phase, 1, 3), t = st.t;
      if (a > 0.03) st.ph += dt * (2 + st.spd * 0.5);
      legs.forEach((g, i) => { g.rotation.x = Math.sin(st.ph + (i % 3) * 2.1) * 0.35 * a; });
      const slam = kf(p, 0.9, -0.2), ring = p > 0 ? Math.sin(clamp(p, 0, 1) * Math.PI) : 0;
      cL.g.rotation.x = -slam * 1.3 - 0.1 + Math.sin(t * 1.5) * 0.04; cL.g.position.y = 1.0 + (slam > 0 ? slam : 0) * 1.2;
      cR.g.rotation.x = Math.sin(t * 1.3 + 1) * 0.06;
      cL.up.rotation.x = -0.2 - slam * 0.2; cL.lo.rotation.x = 0.2;
      clapper.rotation.z = Math.sin(t * (s.telegraph ? 14 : 2)) * (0.1 + (s.telegraph || 0) * 0.5);
      bell.rotation.set(0, 0, Math.sin(t * 1.2) * 0.02 + (s.telegraph || 0) * Math.sin(t * 20) * 0.015);
      shell.position.y = 0.9 + Math.sin(t * 0.9 + 1) * 0.04;
      crabB.position.y = Math.sin(t * 0.9) * 0.05 + Math.abs(Math.cos(st.ph)) * 0.08 * a - d * 0.5; face.rotation.x = Math.sin(t * 0.8) * 0.04;
      stalks.forEach((g, i) => g.rotation.z = (i ? 1 : -1) * (0.15 + Math.sin(t * 1.7 + i) * 0.08));
      mouth.scale.y = 0.12 + kf(p, 0.0, 0.4) * 0.3;
      setE0(eyeM, P === 3 ? 0xff3a2a : 0xffa020, 1.2 + (P - 1) * 0.5);
      plateM.emissiveIntensity = 1.2 + Math.sin(t * 3) * 0.4;
      chains.forEach((c, i) => c.rotation.y = Math.sin(t * 2 + i) * 0.08);
      b.rotation.z = d * 0.5; b.position.y = -d * 0.4; b.scale.y = 1 - d * 0.1;
    },
  };
}, { cat: 'boss', atkDur: 1.4, doc: 'Boss 3 Mor (~4.6 tall, ~6 long): hermit crab wearing a drowned church bell. 3 glowing barnacle plates (parts.plates, model.setPlates(n)), chained. attack = claw slam; telegraph = bell clapper rings. phase 3 red eyes.', partsDoc: ['body', 'crabBody', 'shell', 'bell', 'clapper', 'plates', 'face', 'mouth', 'eyes', 'stalks', 'clawL', 'clawR', 'legs', 'chains'] });
const EYE = mat(0x0e140f, { roughness: 0.25 });

/* ---------------- Reina de Volmaakte ---------------- */
def('reina', (root, o, C) => {
  const style = o.attackStyle || 'slash';
  const h = buildHuman(root, { skin: 'fair', shirt: 0xe8eef4, sleeve: 0xe8eef4, pants: 0xcfd8e4, boots: 0x9aa8bc, belt: 0x6a7a96, hair: 0xe0e8f0, hairStyle: 'bun', robe: 0xdfe8f2, cape: 0x8aa0c8, apron: 0, height: 1.08, build: 'slim', held: o.style === 'staff' ? 'staff' : o.style === 'bow' ? 'bow' : 'sword', heldTier: 4, hat: 'none', beard: 'none' });
  const root2 = Grp(root);
  const halo = Grp(root, 0, 2.25, -0.35); halo.rotation.x = -0.15;
  const gold = mat(0xd8dce8, { metalness: 0.9, roughness: 0.25 }), tick = mat(0x3a4a6a);
  const ring = M(G.torus, gold, 0, 0, 0, 0.85, 0.85, 1.4, halo); ring.scale.set(0.85, 0.85, 1.4);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; M(G.box, tick, Math.sin(a) * 0.85, Math.cos(a) * 1.2, 0, 0.06, 0.16, 0.05, halo, false).rotation.z = -a; }
  const handM = C.uniq(mat(0xa8e8ff, { emissive: 0x60c0ff, emissiveIntensity: 1.5 }));
  const hand1 = Grp(halo); const hand2 = Grp(halo);
  M(G.box, handM, 0, 0.3, 0, 0.04, 0.6, 0.04, hand1, false); M(G.box, handM, 0, 0.2, 0, 0.05, 0.4, 0.05, hand2, false);
  const gm = C.uniq(mat(0x9ad8ff, { emissive: 0x4a9aff, emissiveIntensity: 0.6, opacity: 0.0, depthWrite: false, roughness: 0.1 }));
  const shield = M(G.sph, gm, 0, 1.15, 0, 1.05, 1.5, 1.05, root, false);
  const iceM = C.uniq(mat(0xbfefff, { emissive: 0x60c8ff, emissiveIntensity: 0.9, flatShading: true, roughness: 0.2, opacity: 0.9 }));
  const ice: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.6; const m = rot(M(G.coneLo, iceM, Math.sin(a) * 0.5, 2.0 + Math.cos(a) * 0.1, -0.5, 0.09, 0.55, 0.09, h.body), -0.4, 0, -a * 0.6); m.visible = false; ice.push(m); }
  const eyeG = glow(0x9ad8ff, 2);
  M(G.box, eyeG, -0.09, 0.04, 0.2, 0.07, 0.03, 0.02, h.head, false); M(G.box, eyeG, 0.09, 0.04, 0.2, 0.07, 0.03, 0.02, h.head, false);
  return {
    parts: Object.assign({}, h, { halo, ring, minuteHand: hand1, hourHand: hand2, shield, shieldMat: gm, ice }),
    anim(dt, s, st) {
      const P = clamp(st.phase, 1, 3), t = st.t;
      animBiped(h, dt, st, s, style, 0.8);
      halo.position.y = 2.25 * 1.08 + Math.sin(t * 1.4) * 0.05 - st.dk * 1.0; halo.rotation.y = Math.sin(t * 0.5) * 0.1;
      hand1.rotation.z = -t * (0.3 + P * 0.4 + (s.telegraph || 0) * 3); hand2.rotation.z = -t * (0.03 + P * 0.04);
      gm.opacity = P === 3 ? 0.18 + 0.06 * Math.sin(t * 4) : 0; shield.visible = P === 3 && st.dk < 0.9;
      setE0(handM, P === 3 ? 0xff80a0 : 0x60c0ff, 1.5 + (s.telegraph || 0) * 2);
      ice.forEach(m => m.visible = P >= 2);
      h.body.position.y += Math.sin(t * 1.4) * 0.03 * (1 - st.dk);
      h.armL.rotation.z -= 0.15; h.armR.rotation.z += 0.15;
    },
  };
}, { cat: 'boss', atkDur: 0.9, defaults: { style: 'slash' }, doc: 'Boss 4 Reina de Volmaakte (~2.3 tall). Options: style slash|bow|staff (copies the player style; attackStyle override). halo with minute/hour hands, phase 2 ice crests, phase 3 shield dome (parts.shield) + pink hands. telegraph = hands spin faster.', partsDoc: ['body', 'legL', 'legR', 'armL', 'armR', 'head', 'hand', 'halo', 'ring', 'minuteHand', 'hourHand', 'shield', 'ice'] });
