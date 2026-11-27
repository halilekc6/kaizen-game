/** Bosses with named, phase-aware parts: kingSlime, swampHag, frostGiant, shadowKnight. */
import * as THREE from 'three';
import { def, mat, G, M, Grp, rot, seg, col, clamp, lerp, kf, sm, setE0, linC, TAU } from './core';
import { animBiped } from './humanoids';

const glow = (hex: number, i = 2) => mat(hex, { emissive: hex, emissiveIntensity: i });

/* ---------------- King Stilstand (giant king slime) ---------------- */
const KS_COL = [0x3fae78, 0x48a0b8, 0xc04a6a];
def('kingSlime', (root, o, C) => {
  const r = o.size;
  const b = Grp(root);
  const bm = C.uniq(mat(KS_COL[0], { roughness: 0.12, metalness: 0.05, opacity: 0.84 }));
  const body = M(G.sph, bm, 0, r * 0.85, 0, r, r * 0.85, r, b);
  const cm = C.uniq(mat(0x1e6a44, { roughness: 0.4 }));
  const core = M(G.sph, cm, 0, r * 0.65, 0, r * 0.42, r * 0.38, r * 0.42, b, false);
  // swallowed loot visible through the jelly
  M(G.sph, mat(0xeeeadc), r * 0.35, r * 0.45, -r * 0.2, r * 0.14, r * 0.13, r * 0.14, b, false);
  rot(M(G.box, mat(0x9ea4ab, { metalness: 0.8, roughness: 0.3 }), -r * 0.35, r * 0.5, -r * 0.1, r * 0.05, r * 0.6, r * 0.02, b, false), 0.3, 0, 0.9);
  M(G.sphLo, mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.1 }), -r * 0.4, r * 1.32, r * 0.42, r * 0.12, r * 0.07, r * 0.1, b, false);
  const eyeM = C.uniq(mat(0x0e140f, { roughness: 0.25 }));
  const eyes = [M(G.sph, eyeM, -r * 0.3, r * 1.0, r * 0.8, r * 0.1, r * 0.15, r * 0.07, b, false), M(G.sph, eyeM, r * 0.3, r * 1.0, r * 0.8, r * 0.1, r * 0.15, r * 0.07, b, false)];
  const brows = [rot(M(G.box, mat(0x0e2a1a), -r * 0.3, r * 1.2, r * 0.76, r * 0.24, r * 0.05, r * 0.05, b, false), 0, 0, -0.35), rot(M(G.box, mat(0x0e2a1a), r * 0.3, r * 1.2, r * 0.76, r * 0.24, r * 0.05, r * 0.05, b, false), 0, 0, 0.35)];
  const mouth = M(G.box, mat(0x0a1a10), 0, r * 0.72, r * 0.93, r * 0.4, r * 0.06, r * 0.05, b, false);
  const drips: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) { const a = 0.8 + i * 2.1; drips.push(M(G.sph, bm, Math.sin(a) * r * 0.95, r * 0.2, Math.cos(a) * r * 0.95, r * 0.12, r * 0.18, r * 0.12, b, false)); }
  const crown = Grp(root);
  const gold = mat(0xe2b33c, { metalness: 0.9, roughness: 0.3 });
  M(G.cyl, gold, 0, 0, 0, 0.78, 0.36, 0.78, crown);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M(G.cone, gold, Math.cos(a) * 0.64, 0.4, Math.sin(a) * 0.64, 0.14, 0.46, 0.14, crown); }
  const gemM = C.uniq(mat(0xd02a3a, { metalness: 0.3, roughness: 0.2, emissive: 0x801020, emissiveIntensity: 0.8 }));
  M(G.oct, gemM, 0, 0.05, 0.79, 0.14, 0.17, 0.08, crown, false);
  M(G.oct, mat(0x3a7aff, { emissive: 0x2040a0, roughness: 0.2 }), -0.56, 0.05, 0.56, 0.09, 0.11, 0.05, crown, false).rotation.y = -0.78;
  M(G.oct, mat(0x3a7aff, { emissive: 0x2040a0, roughness: 0.2 }), 0.56, 0.05, 0.56, 0.09, 0.11, 0.05, crown, false).rotation.y = 0.78;
  const ph = new THREE.Color();
  return {
    parts: { body, core, eyes, brows, mouth, crown, drips, group: b, bodyMat: bm },
    anim(dt, s, st) {
      const p = st.atk, d = st.dk, t = st.t, P = clamp(st.phase, 1, 3);
      const amt = clamp(st.spd / 2.5, 0, 1); st.ph += dt * (1.6 + st.spd * 1.5);
      const hop = Math.abs(Math.sin(st.ph)) * amt;
      // slam: rise (0..0.4), crash (0.4..0.55), squash recover
      const rise = p > 0 ? (p < 0.4 ? sm(p / 0.4) : p < 0.52 ? 1 - sm((p - 0.4) / 0.12) : 0) : 0;
      const squash = p > 0.5 ? Math.sin(clamp((p - 0.5) / 0.5, 0, 1) * Math.PI) * 0.35 : 0;
      let q = 1 + 0.1 * Math.sin(t * (6 + P * 2)) + squash - rise * 0.15;
      q = lerp(q, 1.6, d);
      b.position.y = (rise * 1.6 + hop * 0.3) * (1 - d);
      b.scale.set(q, lerp(1 / q, 0.15, d), q);
      const top = b.position.y + r * 1.7 * b.scale.y;
      crown.position.set(P === 3 ? 0.25 : 0, top - 0.05 + d * 0.15, 0);
      crown.rotation.set(P === 3 ? 0.18 : 0, t * 0.2 * (P - 1), P === 3 ? -0.22 : 0 + d * 0.6);
      ph.copy(linC(KS_COL[P - 1]));
      bm.color.copy(ph); cm.color.copy(linC([0x1e6a44, 0x1e4a6a, 0x6a1e3a][P - 1]));
      setE0(bm, P === 3 ? 0x401020 : P === 2 ? 0x0a2a3a : 0x000000, 1);
      setE0(eyeM, P === 3 ? 0xff2a1a : 0x000000, 2);
      setE0(gemM, 0x801020, 0.8 + (P - 1) * 0.8 + Math.sin(t * 5) * 0.3);
      brows[0].rotation.z = -0.2 - P * 0.15; brows[1].rotation.z = 0.2 + P * 0.15;
      mouth.scale.y = r * (0.06 + rise * 0.2 + (P - 1) * 0.04);
      bm.opacity = 0.84 - d * 0.35;
      for (let i = 0; i < 3; i++) drips[i].scale.y = r * (0.18 + Math.sin(t * 2 + i) * 0.04);
    },
  };
}, { cat: 'boss', atkDur: 1.4, defaults: { size: 1.92 }, doc: 'Boss 1: Koning Stilstand. phase 1 green, 2 teal (angrier), 3 red, crown askew. Attack = jump slam. Use state.telegraph while winding up', partsDoc: ['body', 'core', 'eyes', 'brows', 'mouth', 'crown', 'drips', 'group', 'bodyMat'] });

/* ---------------- Swamp hag / tree witch ---------------- */
def('swampHag', (root, o, C) => {
  const bark = mat(col(o.bark, 0x4a3a2a), { flatShading: true, roughness: 0.95 }), bark2 = mat(0x5e4a34, { flatShading: true });
  const mossM = mat(col(o.moss, 0x6a8a4a), { flatShading: true, roughness: 0.95 });
  const eyeM = C.uniq(mat(0xb0ff60, { emissive: 0x90ff40, emissiveIntensity: 2.6 }));
  const lantM = C.uniq(mat(0xc0ff80, { emissive: 0x70ff50, emissiveIntensity: 2.2 }));
  const body = Grp(root);
  const roots: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.25; roots.push(seg(body, G.coneLo, bark, Math.sin(a) * 0.3, 0.55, Math.cos(a) * 0.3, Math.sin(a) * 1.25, 0.02, Math.cos(a) * 1.25, 0.2)); }
  M(G.frusLo, bark, 0, 1.0, 0, 0.62, 1.7, 0.62, body);
  const upper = Grp(body, 0, 1.8, 0); upper.rotation.x = 0.28;
  M(G.frusLo, bark2, 0, 0.45, 0, 0.5, 0.95, 0.5, upper);
  M(G.sphLo, mat(0xe0d0b0), 0.36, -0.2, 0.25, 0.1, 0.05, 0.1, upper); M(G.sphLo, mat(0xc84a3a), -0.3, 0.1, 0.32, 0.08, 0.04, 0.08, upper);
  const head = Grp(upper, 0, 1.05, 0.12);
  M(G.dode, bark2, 0, 0, 0, 0.36, 0.44, 0.34, head);
  M(G.box, eyeM, -0.13, 0.08, 0.28, 0.09, 0.06, 0.04, head, false); M(G.box, eyeM, 0.13, 0.08, 0.28, 0.09, 0.06, 0.04, head, false);
  rot(M(G.cone, bark, 0, -0.04, 0.42, 0.07, 0.36, 0.07, head), Math.PI / 2 + 0.5, 0, 0);
  M(G.box, mat(0x1a120a), 0, -0.22, 0.27, 0.22, 0.04, 0.04, head, false);
  for (const [x, z, rz, rx] of [[-0.18, -0.05, 0.6, -0.2], [0.18, -0.05, -0.6, -0.2], [0, -0.15, 0, -0.6]]) { const tw = M(G.cylLo, bark, x, 0.5, z, 0.035, 0.6, 0.035, head); tw.rotation.set(rx, 0, rz); }
  M(G.ico, mossM, -0.3, 0.75, -0.1, 0.2, 0.14, 0.2, head); M(G.ico, mossM, 0.28, 0.72, -0.2, 0.18, 0.12, 0.18, head);
  const hair: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) { const a = -1.3 + i * 0.85 + Math.PI; hair.push(rot(M(G.coneLo, mossM, Math.sin(a) * 0.32, -0.35, Math.cos(a) * 0.28, 0.09, 0.9, 0.09, head), Math.PI, 0, 0)); }
  const arms: THREE.Group[] = [], fore: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const A = Grp(upper, sx * 0.48, 0.65, 0.05);
    seg(A, G.cylLo, bark, 0, 0, 0, sx * 0.3, -0.85, 0.05, 0.1);
    const F = Grp(A, sx * 0.3, -0.85, 0.05);
    seg(F, G.cylLo, bark2, 0, 0, 0, 0, -0.8, 0.3, 0.075);
    for (const k of [-1, 1]) seg(F, G.coneLo, bark, 0, -0.8, 0.3, k * 0.12, -1.15, 0.45, 0.035);
    arms.push(A); fore.push(F);
  }
  const lantern = Grp(fore[0], 0, -0.85, 0.3);
  M(G.box, mat(0x2a2420), 0, -0.2, 0, 0.22, 0.04, 0.22, lantern);
  M(G.box, lantM, 0, -0.34, 0, 0.17, 0.24, 0.17, lantern, false);
  const light = C.light(lantern, 0x80ff60, 2, 9, 0, -0.35, 0);
  return {
    parts: { body, upper, head, leftArm: arms[0], rightArm: arms[1], leftForearm: fore[0], rightForearm: fore[1], lantern, roots, hair, light },
    anim(dt, s, st) {
      const p = st.atk, d = st.dk, t = st.t, P = clamp(st.phase, 1, 3), mv = clamp(st.spd / 3, 0, 1);
      st.ph += dt * (1 + st.spd);
      upper.rotation.set(0.28 + Math.sin(t * 0.9) * 0.04 + mv * 0.1 + kf(p, -0.2, 0.3) + d * 0.7, kf(p, 0.5, -0.6), Math.sin(t * 0.6) * 0.04);
      head.rotation.set(d * 0.5, Math.sin(t * 0.5) * 0.25, Math.sin(t * 0.7) * 0.06);
      arms[1].rotation.set(kf(p, -2.2, -0.3) + Math.sin(t * 1.3) * 0.08 + d * 0.8, kf(p, 0.4, -0.8), 0.2);
      arms[0].rotation.set(-0.6 + Math.sin(t * 1.1) * 0.1 + kf(p, 0.3, -0.4) + d * 1.2, 0, -0.15);
      fore[0].rotation.x = -0.5 + Math.sin(t * 1.5) * 0.06; fore[1].rotation.x = kf(p, -0.8, 0.2) - 0.2;
      for (let i = 0; i < 6; i++) roots[i].scale.y = (roots[i] as any).L0 || ((roots[i] as any).L0 = roots[i].scale.y);
      for (let i = 0; i < 6; i++) roots[i].rotation.y = 0, roots[i].position.y = 0.285 + Math.sin(st.ph * 3 + i * 1.3) * 0.04 * mv + (P === 3 ? Math.max(0, Math.sin(t * 4 + i)) * 0.08 : 0);
      for (let i = 0; i < hair.length; i++) hair[i].rotation.set(Math.PI + Math.sin(t * (1.5 + P * 0.5) + i) * 0.12, 0, Math.sin(t * 1.2 + i * 2) * 0.1);
      const ec = P === 1 ? 0x90ff40 : P === 2 ? 0xe0ff40 : 0xff4020;
      setE0(eyeM, ec, 2.6 + Math.sin(t * 6) * 0.4); eyeM.color.copy(linC(ec));
      setE0(lantM, P === 3 ? 0xff6030 : 0x70ff50, (2 + P * 0.5) * (1 - d * 0.8) + Math.sin(t * 9) * 0.2);
      body.position.y = -0.35 * d;
      if (light) light.intensity = 1.5 + P * 0.5;
    },
  };
}, { cat: 'boss', atkDur: 1.3, doc: 'Boss 2: Moerasheks (tree witch, ~3.9 tall). phase colors eyes green/yellow/red, roots heave in phase 3. Attack = right-arm sweep. Options: bark, moss, light', partsDoc: ['body', 'upper', 'head', 'leftArm', 'rightArm', 'leftForearm', 'rightForearm', 'lantern', 'roots', 'hair'] });

/* ---------------- Frost giant ---------------- */
def('frostGiant', (root, o, C) => {
  const skin = mat(col(o.skin, 0x8ab4d8)), fur = mat(col(o.fur, 0x8a6a4a), { flatShading: true, roughness: 1 }), beardM = mat(col(o.beard, 0xeef6ff), { flatShading: true });
  const iceM = C.uniq(mat(col(o.ice, 0xbfefff), { emissive: 0x4ab0e0, emissiveIntensity: 0.4, roughness: 0.1, metalness: 0.1, flatShading: true, opacity: 0.9 }));
  const metal = mat(0x6a7080, { metalness: 0.8, roughness: 0.4 }), horn = mat(0xe8e0c8);
  const body = Grp(root);
  const legL = Grp(body, -0.42, 1.6, 0), legR = Grp(body, 0.42, 1.6, 0);
  for (const L of [legL, legR]) { M(G.box, fur, 0, -0.35, 0, 0.58, 0.72, 0.62, L); M(G.box, skin, 0, -0.97, 0, 0.46, 0.6, 0.5, L); M(G.box, fur, 0, -1.42, 0.06, 0.6, 0.36, 0.72, L); }
  M(G.box, fur, 0, 1.72, 0, 1.28, 0.42, 0.82, body);
  const torso = M(G.box, skin, 0, 2.5, 0, 1.3, 1.2, 0.8, body);
  rot(M(G.box, fur, 0, 2.55, 0, 0.3, 1.5, 0.84, body), 0, 0, 0.7);
  const head = Grp(body, 0, 3.42, 0.12);
  M(G.box, skin, 0, 0, 0, 0.7, 0.72, 0.66, head);
  const eyeM = C.uniq(mat(0xe0f8ff, { emissive: 0x60d0ff, emissiveIntensity: 2.4 }));
  M(G.box, eyeM, -0.16, 0.06, 0.335, 0.12, 0.07, 0.02, head, false); M(G.box, eyeM, 0.16, 0.06, 0.335, 0.12, 0.07, 0.02, head, false);
  M(G.box, beardM, 0, 0.16, 0.34, 0.6, 0.08, 0.06, head, false);
  M(G.box, skin, 0, -0.06, 0.37, 0.12, 0.16, 0.1, head, false);
  const beard = Grp(head, 0, -0.26, 0.3);
  M(G.box, beardM, 0, -0.1, 0, 0.72, 0.5, 0.2, beard); rot(M(G.cone, beardM, 0, -0.55, 0, 0.26, 0.5, 0.14, beard), Math.PI, 0, 0);
  M(G.hemi, metal, 0, 0.3, 0, 0.38, 0.26, 0.36, head);
  for (const sx of [-1, 1]) seg(head, G.cone, horn, sx * 0.34, 0.38, 0, sx * 0.72, 0.85, -0.1, 0.09);
  const arms: THREE.Group[] = [], fore: THREE.Group[] = [];
  const pauld: THREE.Mesh[] = [], extra: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    pauld.push(rot(M(G.oct, iceM, sx * 0.75, 3.15, 0, 0.3, 0.45, 0.3, body), 0, 0, -sx * 0.5));
    extra.push(rot(M(G.oct, iceM, sx * 0.6, 3.3, -0.25, 0.16, 0.5, 0.16, body), -0.3, 0, -sx * 0.3));
    const A = Grp(body, sx * 0.86, 3.0, 0);
    M(G.box, skin, 0, -0.42, 0, 0.42, 0.88, 0.46, A);
    const F = Grp(A, 0, -0.86, 0);
    M(G.box, fur, 0, -0.18, 0, 0.46, 0.34, 0.5, F); M(G.box, skin, 0, -0.52, 0, 0.4, 0.4, 0.44, F);
    M(G.box, skin, 0, -0.86, 0.02, 0.46, 0.32, 0.46, F);
    arms.push(A); fore.push(F);
  }
  const club = Grp(fore[1], 0, -0.86, 0.04);
  M(G.cylLo, mat(0x5a4a3a), 0, -0.4, 0, 0.08, 1.2, 0.08, club);
  const clubHead = rot(M(G.oct, iceM, 0, -1.25, 0, 0.36, 0.6, 0.36, club), 0, 0.4, 0);
  M(G.oct, iceM, 0.25, -1.1, 0.1, 0.12, 0.28, 0.12, club).rotation.z = -0.8;
  return {
    parts: { body, torso, head, beard, leftArm: arms[0], rightArm: arms[1], leftForearm: fore[0], rightForearm: fore[1], club, clubHead, legL, legR, shoulderIce: pauld, phaseIce: extra, iceMat: iceM },
    anim(dt, s, st) {
      const rig: any = { body, legL, legR, armL: arms[0], armR: arms[1], head };
      animBiped(rig, dt, st, s, 'slam', 0.55);
      const p = st.atk, P = clamp(st.phase, 1, 3), t = st.t;
      // overhead smash with right arm only (left arm braces)
      arms[0].rotation.x = -kf(p, -3.0, -0.7) * 0 + arms[0].rotation.x * 0.3 + kf(p, -0.6, 0.3);
      fore[1].rotation.x = kf(p, -1.2, 0.0) - 0.15; fore[0].rotation.x = -0.3;
      beard.rotation.x = Math.sin(t * 1.3) * 0.05 + kf(p, 0.2, -0.1);
      for (const e of extra) e.visible = P >= 2;
      clubHead.scale.set(0.36 + (P - 1) * 0.08, 0.6 + (P - 1) * 0.12, 0.36 + (P - 1) * 0.08);
      setE0(iceM, 0x4ab0e0, 0.4 + (P - 1) * 0.5 + kf(p, 0.8, 0.3));
      setE0(eyeM, P === 3 ? 0xffffff : 0x60d0ff, 2.4 + (P - 1) * 0.6);
    },
  };
}, { cat: 'boss', atkDur: 1.5, doc: 'Boss 3: Vorstreus (~4.7 tall). Ice pauldrons grow in phase 2, club grows per phase. Attack = overhead smash. Options: skin, fur, beard, ice', partsDoc: ['body', 'torso', 'head', 'beard', 'leftArm', 'rightArm', 'leftForearm', 'rightForearm', 'club', 'clubHead', 'legL', 'legR', 'shoulderIce', 'phaseIce', 'iceMat'] });

/* ---------------- Shadow / crystal knight ---------------- */
def('shadowKnight', (root, o, C) => {
  const arm = mat(col(o.armor, 0x2e2c3e), { metalness: 0.75, roughness: 0.35 }), arm2 = mat(0x44405a, { metalness: 0.7, roughness: 0.4 });
  const cc = col(o.crystal, 0xb070ff);
  const cry = C.uniq(mat(cc, { emissive: cc, emissiveIntensity: 1.2, roughness: 0.15, flatShading: true }));
  const capeM = mat(col(o.cape, 0x3a1a4a), { side: THREE.DoubleSide });
  const R = Grp(root); R.scale.setScalar(1.5);
  const body = Grp(R);
  const legL = Grp(body, -0.15, 0.86, 0), legR = Grp(body, 0.15, 0.86, 0);
  for (const L of [legL, legR]) { M(G.box, arm, 0, -0.36, 0, 0.24, 0.74, 0.26, L); M(G.box, arm2, 0, -0.79, 0.05, 0.27, 0.15, 0.36, L); }
  M(G.frus, arm2, 0, 0.93, 0, 0.36, 0.3, 0.3, body);
  M(G.box, arm, 0, 1.26, 0, 0.66, 0.64, 0.38, body);
  M(G.oct, cry, 0, 0.98, 0.25, 0.07, 0.09, 0.04, body, false);
  const head = Grp(body, 0, 1.8, 0);
  M(G.box, arm, 0, 0, 0, 0.4, 0.46, 0.42, head);
  const visM = C.uniq(mat(cc, { emissive: cc, emissiveIntensity: 2.5 }));
  M(G.box, visM, 0, 0.02, 0.215, 0.3, 0.05, 0.02, head, false);
  const helmC = [rot(M(G.oct, cry, 0, 0.36, -0.02, 0.06, 0.22, 0.06, head), 0, 0, 0), rot(M(G.oct, cry, -0.15, 0.3, 0, 0.045, 0.16, 0.045, head), 0, 0, 0.5), rot(M(G.oct, cry, 0.15, 0.3, 0, 0.045, 0.16, 0.045, head), 0, 0, -0.5)];
  const armL = Grp(body, -0.44, 1.52, 0), armR = Grp(body, 0.44, 1.52, 0);
  for (const [A, sx] of [[armL, -1], [armR, 1]] as Array<[THREE.Group, number]>) {
    M(G.hemi, arm2, 0, 0.0, 0, 0.22, 0.2, 0.24, A);
    rot(M(G.oct, cry, sx * 0.14, 0.18, -0.02, 0.06, 0.2, 0.06, A), 0, 0, -sx * 0.6);
    M(G.box, arm, 0, -0.27, 0, 0.18, 0.5, 0.2, A);
    M(G.box, arm2, 0, -0.56, 0, 0.19, 0.17, 0.21, A);
  }
  const hand = Grp(armR, 0, -0.6, 0.02);
  const sword = Grp(hand);
  M(G.cyl, mat(0x1a1820), 0, -0.02, 0, 0.032, 0.3, 0.032, sword);
  M(G.box, arm2, 0, -0.18, 0, 0.36, 0.06, 0.09, sword);
  const blade = M(G.box, cry, 0, -0.86, 0, 0.12, 1.3, 0.035, sword);
  rot(M(G.oct, cry, 0, -1.58, 0, 0.06, 0.18, 0.02, sword), 0, 0, 0);
  const cape = Grp(body, 0, 1.56, -0.2);
  M(G.box, capeM, -0.12, -0.55, 0, 0.32, 1.12, 0.03, cape); M(G.box, capeM, 0.15, -0.46, -0.005, 0.3, 0.94, 0.03, cape);
  const back = [rot(M(G.oct, cry, 0, 1.45, -0.28, 0.08, 0.32, 0.08, body), -0.4, 0, 0), rot(M(G.oct, cry, -0.18, 1.3, -0.26, 0.06, 0.22, 0.06, body), -0.4, 0, 0.4)];
  const orbit = Grp(R, 0, 1.4, 0);
  const orbs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) orbs.push(M(G.oct, cry, 0, 0, 0, 0.09, 0.2, 0.09, orbit, false));
  const rig: any = { body, legL, legR, armL, armR, head, hand, cape };
  const light = C.light(R, cc, 1.5, 8, 0, 1.5, 0.6);
  return {
    parts: { body, head, leftArm: armL, rightArm: armR, sword, blade, cape, legL, legR, helmCrystals: helmC, backCrystals: back, orbit, crystalMat: cry, visorMat: visM, light },
    anim(dt, s, st) {
      animBiped(rig, dt, st, s, 'slam', 0.8, true);
      const p = st.atk, P = clamp(st.phase, 1, 3), t = st.t;
      armL.rotation.x = Math.min(armL.rotation.x, armR.rotation.x * 0.9);
      if (p === 0 && st.dk < 0.1) { armR.rotation.x -= 0.5; sword.rotation.x = 0.4; } else sword.rotation.x = 0;
      orbit.visible = P >= 2;
      orbit.rotation.y = t * (1 + P);
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3; orbs[i].position.set(Math.cos(a) * 0.75, Math.sin(t * 2 + i) * 0.15, Math.sin(a) * 0.75); orbs[i].rotation.y = t * 3; }
      const c3 = P === 3 ? 0xff3a8a : cc;
      cry.color.copy(linC(c3)); setE0(cry, c3, 1.2 + (P - 1) * 0.6 + kf(p, 1.2, 0.4) + Math.sin(t * 4) * 0.15);
      setE0(visM, P === 3 ? 0xff2a4a : cc, 2.5 + Math.sin(t * 3) * 0.5);
      cape.scale.y = P === 3 ? 0.8 : 1;
      for (const h of helmC) h.scale.y = (h as any).sy0 || ((h as any).sy0 = h.scale.y);
    },
  };
}, { cat: 'boss', atkDur: 1.2, doc: 'Boss 4: Schaduwridder (~3 tall, crystal knight). Phase 2: crystals orbit; phase 3: crystals turn red-pink, cape torn. Attack = two-handed overhead. Options: armor, crystal, cape, light', partsDoc: ['body', 'head', 'leftArm', 'rightArm', 'sword', 'blade', 'cape', 'legL', 'legR', 'helmCrystals', 'backCrystals', 'orbit', 'crystalMat', 'visorMat'] });
