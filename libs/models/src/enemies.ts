/** Enemies named exactly like docs/DESIGN.md §5.7 (ids): slime bat wolf kever skel mosgolem koninkje | dwaallicht schim kruiper wachter schimridder motje |
 *  meeuw krab zoutgeest rifrover organist | spin schildknaap sneeuwschim echo echo_mini. Reuses base creatures via alias(). */
import * as THREE from 'three';
import { def, alias, extend, mat, G, M, Grp, rot, seg, col, clamp, lerp, kf, sm, setE0, PAL, TAU } from './core';
import { humanRig, buildHuman, animBiped, buildTool } from './humanoids';
import './creatures';
import './bosses';

const glow = (hex: number, i = 2) => mat(hex, { emissive: hex, emissiveIntensity: i });
const EYE = mat(0x0e140f, { roughness: 0.25 });

/* ---- aliases of generic creatures ---- */
alias('skel', 'skeleton', {}, { doc: 'DESIGN id skel (Skelet)' });
alias('mosgolem', 'mossGolem', {}, { doc: 'DESIGN id mosgolem (mini-boss, ~2.6 tall)' });
alias('dwaallicht', 'wisp', { color: 0xaaf0ff, core: 0xffffff }, { doc: 'Dwaallicht (wisp). option light:true adds PointLight' });
alias('schim', 'wraith', { color: 0x2a2540, eyes: 0xb48aff }, { doc: 'Schim (shade); dark wraith with violet eyes' });
alias('zoutgeest', 'wraith', { color: 0x9ac8c4, eyes: 0xe8fffb }, { doc: 'Zoutgeest (salt ghost); pale teal wraith' });
alias('sneeuwschim', 'wraith', { color: 0xbfdcf0, eyes: 0x70d0ff }, { doc: 'Sneeuwschim (snow shade); icy wraith' });
alias('spin', 'spider', { color: 0x6a5a48, mark: 0xd8a84a }, { doc: 'Tandradspin; brass spider with gear mark' });
alias('schimridder', 'shadowKnight', { crystal: 0x4a3a8a }, { doc: 'Schimridder mini-boss (dark knight)' });

/* ---- kever: armoured beetle, rolls into a ball when attacking ---- */
def('kever', (root, o) => {
  const sh = mat(col(o.color, 0x5a4a38), { flatShading: true, roughness: 0.7 }), pl = mat(col(o.plate, 0x7a6a52), { flatShading: true, roughness: 0.6 }), dk = mat(0x1c1612);
  const legs = Grp(root), piv = Grp(root, 0, 0.45, 0);
  const shell = M(G.ico, sh, 0, 0, -0.05, 0.5, 0.4, 0.62, piv);
  for (const z of [-0.25, 0.05, 0.3]) M(G.box, pl, 0, 0.3, z, 0.7 - Math.abs(z) * 0.3, 0.08, 0.14, piv);
  const head = Grp(piv, 0, -0.04, 0.58);
  M(G.dode, pl, 0, 0, 0.08, 0.26, 0.22, 0.24, head);
  M(G.sphLo, glow(0xffa030), -0.1, 0.05, 0.22, 0.045, 0.045, 0.03, head, false); M(G.sphLo, glow(0xffa030), 0.1, 0.05, 0.22, 0.045, 0.045, 0.03, head, false);
  for (const s of [-1, 1]) rot(M(G.cone, dk, s * 0.1, -0.1, 0.28, 0.04, 0.2, 0.04, head), -1.4, 0, s * 0.4);
  const L: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1, z = 0.3 - (i >> 1) * 0.32, g = Grp(legs, s * 0.34, 0.3, z); L.push(g);
    rot(M(G.box, dk, s * 0.14, -0.12, 0, 0.3, 0.07, 0.07, g), 0, 0, s * -0.7);
  }
  return {
    parts: { shell, head, legs: L, pivot: piv },
    anim(dt, s, st) {
      const a = clamp(st.spd / 4, 0, 1.3), p = st.atk, d = st.dk;
      if (a > 0.03) st.ph += dt * (4 + st.spd * 1.6);
      L.forEach((g, i) => { g.rotation.z = (i % 2 ? 1 : -1) * 0.1; g.rotation.x = Math.sin(st.ph + (i % 3) * 2.1) * 0.5 * a; });
      const ball = p > 0 ? (p < 0.15 ? sm(p / 0.15) : p > 0.85 ? 1 - sm((p - 0.85) / 0.15) : 1) : 0;
      legs.scale.setScalar(1 - ball * 0.95); legs.position.y = ball * 0.25;
      piv.position.y = 0.45 + ball * 0.12; piv.rotation.set(p > 0.15 && p < 0.85 ? -(p - 0.15) * TAU * 5 : 0, 0, d * 3.1);
      piv.position.z = ball * kf(p, 0, 1.0) * 0.5; piv.position.y += d * 0.08;
      head.rotation.x = Math.sin(st.t * 2) * 0.06 + ball * 0.9 + d * 0.5;
      if (d > 0) legs.scale.setScalar((1 - ball * 0.95) * (1 - d * 0.5));
    },
  };
}, { cat: 'creature', atkDur: 0.9, doc: 'Steenkever. Options: color, plate. Attack = roll into a ball.', partsDoc: ['shell', 'head', 'legs', 'pivot'] });

/* ---- koninkje: small crowned slime ---- */
def('koninkje', (root, o, C) => {
  const r = o.size, b = Grp(root);
  const bm = C.uniq(mat(col(o.color, 0x3fae78), { roughness: 0.12, opacity: 0.86 }));
  const body = M(G.sph, bm, 0, r * 0.85, 0, r, r * 0.85, r, b);
  M(G.sph, mat(0x1e6a44, { roughness: 0.4 }), 0, r * 0.7, 0, r * 0.4, r * 0.35, r * 0.4, b, false);
  M(G.sph, EYE, -r * 0.3, r * 1.0, r * 0.8, r * 0.1, r * 0.15, r * 0.07, b, false); M(G.sph, EYE, r * 0.3, r * 1.0, r * 0.8, r * 0.1, r * 0.15, r * 0.07, b, false);
  const crown = Grp(b, 0, r * 1.62, 0), gold = mat(0xe2b33c, { metalness: 0.9, roughness: 0.3 });
  M(G.cyl, gold, 0, 0, 0, r * 0.5, r * 0.22, r * 0.5, crown);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; M(G.cone, gold, Math.cos(a) * r * 0.42, r * 0.22, Math.sin(a) * r * 0.42, r * 0.1, r * 0.3, r * 0.1, crown); }
  return {
    parts: { body, crown, group: b },
    anim(dt, s, st) {
      const amt = clamp(st.spd / 3, 0, 1.2); st.ph += dt * (2.5 + st.spd * 2);
      const hop = amt > 0.05 ? Math.abs(Math.sin(st.ph)) : 0, p = st.atk, d = st.dk;
      let q = 1 + 0.1 * Math.sin(st.t * 8); q = lerp(q, 1.5, d);
      b.position.set(0, hop * r * 0.5 * amt, kf(p, -0.15, 0.6) * r);
      b.scale.set(q, lerp(1 / q, 0.15, d), q * (1 + kf(p, -0.15, 0.4)));
      crown.rotation.z = Math.sin(st.t * 3) * 0.1 + d * 0.5;
      bm.opacity = 0.86 - d * 0.4;
    },
  };
}, { cat: 'creature', atkDur: 0.7, defaults: { size: 0.4 }, doc: 'Koninkje: small crowned slime (boss split child). Options: color, size', partsDoc: ['body', 'crown', 'group'] });

/* ---- kruiper: bog creeper, root-bundle with tendrils ---- */
def('kruiper', (root, o, C) => {
  const bark = mat(col(o.color, 0x3a3020), { flatShading: true }), moss = mat(0x4a6a2a, { flatShading: true }), sl = mat(0x2a3a20, { flatShading: true });
  const b = Grp(root), body = Grp(b, 0, 0.35, 0);
  M(G.ico, bark, 0, 0.1, 0, 0.55, 0.38, 0.6, body); M(G.ico, moss, 0, 0.32, -0.08, 0.4, 0.2, 0.42, body);
  const eyeM = C.uniq(mat(0xc8ff60, { emissive: 0xa0e030, emissiveIntensity: 1.8 }));
  const eyes = [M(G.sphLo, eyeM, -0.16, 0.18, 0.5, 0.07, 0.07, 0.05, body, false), M(G.sphLo, eyeM, 0.16, 0.18, 0.5, 0.07, 0.07, 0.05, body, false)];
  const maw = M(G.box, mat(0x120a08), 0, 0.0, 0.54, 0.3, 0.07, 0.05, body, false);
  const tent: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU, g = Grp(b, Math.sin(a) * 0.5, 0.32, Math.cos(a) * 0.5); g.rotation.y = a; tent.push(g);
    rot(M(G.cone, sl, 0, 0.0, 0.22, 0.09, 0.62, 0.09, g), 1.2, 0, 0);
  }
  const bub: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) bub.push(M(G.sphLo, mat(0x8ac070, { opacity: 0.6 }), (i - 1) * 0.25, 0.7, -0.1, 0.07, 0.07, 0.07, b, false));
  return {
    parts: { body, eyes, mouth: maw, tentacles: tent, bubbles: bub },
    anim(dt, s, st) {
      const a = clamp(st.spd / 3, 0, 1.2), p = st.atk, d = st.dk; if (a > 0.03) st.ph += dt * (3 + st.spd * 2);
      body.position.y = 0.35 + Math.sin(st.t * 2) * 0.03 + Math.abs(Math.sin(st.ph)) * 0.06 * a - d * 0.25;
      body.scale.set(1 + kf(p, -0.1, 0.35), 1 - kf(p, 0.2, -0.4) - d * 0.5, 1 + kf(p, -0.1, 0.35));
      tent.forEach((g, i) => { g.rotation.x = Math.sin(st.t * 3 + i * 1.7 + st.ph) * 0.3 * (0.4 + a) - kf(p, 0.1, 0.7) * 0.6 + d * 0.8; });
      bub.forEach((m, i) => { m.position.y = 0.6 + ((st.t * 0.5 + i / 3) % 1) * 0.6; m.scale.setScalar(0.07 * (1 - ((st.t * 0.5 + i / 3) % 1)) * (1 - d)); });
      maw.scale.y = 0.07 + kf(p, 0.01, 0.2);
    },
  };
}, { cat: 'creature', atkDur: 1.2, doc: 'Veenkruiper (bog creeper). Options: color. Attack = erupt/root', partsDoc: ['body', 'eyes', 'mouth', 'tentacles', 'bubbles'] });

/* ---- wachter: blind guardian, hulking, blindfold, sound-hunting ---- */
def('wachter', (root, o, C) => {
  const sk = mat(col(o.skin, 0x8a8aa0), { flatShading: true }), arm = mat(col(o.armor, 0x3a3a48), { metalness: 0.5, roughness: 0.5, flatShading: true }), cloth = mat(0xb8b090);
  const b = Grp(root);
  const legL = Grp(b, -0.28, 1.0, 0), legR = Grp(b, 0.28, 1.0, 0);
  for (const L of [legL, legR]) { M(G.box, arm, 0, -0.5, 0, 0.36, 1.0, 0.38, L); M(G.box, mat(0x222228), 0, -0.95, 0.05, 0.4, 0.2, 0.5, L); }
  const torso = Grp(b, 0, 1.0, 0);
  M(G.box, arm, 0, 0.55, 0, 0.95, 0.9, 0.6, torso); M(G.box, sk, 0, 0.1, 0, 0.7, 0.2, 0.5, torso);
  for (const s of [-1, 1]) M(G.ico, arm, s * 0.62, 0.95, 0, 0.32, 0.26, 0.34, torso);
  const head = Grp(torso, 0, 1.2, 0.05);
  M(G.box, sk, 0, 0, 0, 0.44, 0.46, 0.44, head);
  M(G.box, cloth, 0, 0.05, 0.02, 0.48, 0.14, 0.48, head);
  M(G.box, cloth, -0.1, -0.02, -0.28, 0.1, 0.4, 0.04, head); // knot tail
  const ear = []; for (const s of [-1, 1]) ear.push(rot(M(G.cone, sk, s * 0.3, 0.0, 0, 0.1, 0.35, 0.1, head), 0, 0, -s * 1.3));
  const armL = Grp(torso, -0.7, 0.95, 0), armR = Grp(torso, 0.7, 0.95, 0);
  for (const A of [armL, armR]) { M(G.box, sk, 0, -0.45, 0, 0.26, 0.9, 0.26, A); M(G.box, arm, 0, -0.95, 0.05, 0.34, 0.34, 0.34, A); }
  const club = Grp(armR, 0, -0.95, 0.1); M(G.cyl, mat(PAL.wood), 0, -0.4, 0, 0.06, 1.0, 0.06, club); M(G.ico, mat(0x6a5a50, { flatShading: true }), 0, -0.95, 0, 0.22, 0.25, 0.22, club); club.rotation.x = 0.0;
  return {
    parts: { body: b, torso, head, legL, legR, armL, armR, club, ears: ear },
    anim(dt, s, st) {
      const a = clamp(st.spd / 4, 0, 1.4), p = st.atk, d = st.dk; if (a > 0.03) st.ph += dt * (2.6 + st.spd * 0.7);
      const sn = Math.sin(st.ph);
      legL.rotation.x = sn * 0.6 * a; legR.rotation.x = -sn * 0.6 * a;
      armL.rotation.x = -sn * 0.5 * a + Math.sin(st.t * 1.2) * 0.03; armR.rotation.x = sn * 0.5 * a + kf(p, -2.6, 0.0);
      armR.rotation.z = 0.1; armL.rotation.z = -0.1;
      torso.rotation.set(kf(p, -0.15, 0.3) + a * 0.1, Math.sin(st.t * 0.7) * 0.05, 0);
      head.rotation.set(0.1, Math.sin(st.t * 0.9) * 0.35 * (1 - a), 0); ear.forEach((e, i) => e.scale.y = 0.35 * (1 + 0.15 * Math.sin(st.t * 3 + i)));
      b.position.y = Math.abs(Math.cos(st.ph)) * 0.05 * a - d * 0.1; b.rotation.x = d * -1.45;
    },
  };
}, { cat: 'creature', atkDur: 1.0, doc: 'Blinde Wachter (~2.8 tall). Options: skin, armor. Charge = high state.speed', partsDoc: ['body', 'torso', 'head', 'legL', 'legR', 'armL', 'armR', 'club', 'ears'] });

/* ---- motje: small moth ---- */
function mothBuild(root: THREE.Group, o: any, C: any, s: number) {
  const fur = mat(col(o.color, 0xd8cfc0)), wingM = C.uniq(mat(col(o.wing, 0xe8dcc0), { side: THREE.DoubleSide, roughness: 0.8 })), dk = mat(0x3a2e24);
  const mid = Grp(root, 0, 1.4 * s, 0); mid.scale.setScalar(s);
  const abd = M(G.sph, fur, 0, 0, -0.28, 0.13, 0.12, 0.3, mid), th = M(G.sph, mat(0xb8a890), 0, 0.02, 0.1, 0.15, 0.14, 0.18, mid);
  M(G.sph, fur, 0, 0.04, 0.3, 0.12, 0.12, 0.12, mid);
  const em = glow(0xffd070, 1.5); M(G.sphLo, em, -0.06, 0.06, 0.4, 0.035, 0.035, 0.03, mid, false); M(G.sphLo, em, 0.06, 0.06, 0.4, 0.035, 0.035, 0.03, mid, false);
  const ant: THREE.Mesh[] = []; for (const x of [-1, 1]) ant.push(rot(M(G.cone, dk, x * 0.08, 0.2, 0.42, 0.015, 0.28, 0.015, mid), 0.8, 0, -x * 0.5));
  const wing = (sx: number) => {
    const g = Grp(mid, sx * 0.12, 0.05, 0.05);
    const m1 = M(G.box, wingM, sx * 0.4, 0.0, 0.02, 0.7, 0.02, 0.5, g), m2 = M(G.box, wingM, sx * 0.3, 0.0, -0.36, 0.5, 0.02, 0.3, g);
    m1.rotation.y = sx * 0.25; m2.rotation.y = -sx * 0.25;
    M(G.sphLo, mat(0x6a4a3a), sx * 0.55, 0.015, 0.05, 0.08, 0.01, 0.08, g, false);
    return g;
  };
  const wL = wing(-1), wR = wing(1);
  return {
    parts: { mid, wingL: wL, wingR: wR, abdomen: abd, thorax: th, antennae: ant },
    anim(dt: number, st2: any, st: any) {
      const p = st.atk, d = st.dk, f = (1 - d) * Math.sin(st.t * 24) * 0.8 + d * 0.15;
      mid.position.set(0, lerp(1.4 * s + Math.sin(st.t * 3) * 0.12 * s + kf(p, 0.2, -0.5), 0.2, d), kf(p, -0.2, 0.6));
      mid.rotation.set(kf(p, -0.3, 0.5) + clamp(st.spd / 8, 0, 0.3), 0, d * 1.2);
      wL.rotation.z = f; wR.rotation.z = -f;
      ant.forEach((a, i) => a.rotation.x = 0.8 + Math.sin(st.t * 5 + i) * 0.15);
      wingM.opacity = 1;
    },
  };
}
def('motje', (root, o, C) => mothBuild(root, o, C, 0.7), { cat: 'creature', atkDur: 0.7, doc: 'Motje (small moth). Options: color, wing', partsDoc: ['mid', 'wingL', 'wingR', 'abdomen', 'thorax', 'antennae'] });

/* ---- meeuw: seagull ---- */
def('meeuw', (root, o) => {
  const wh = mat(col(o.color, 0xf0f0f0)), gr = mat(col(o.wing, 0x9aa6b4)), yl = mat(0xf0b030), dk = mat(0x1a1a1a);
  const mid = Grp(root, 0, 1.6, 0);
  M(G.sph, wh, 0, 0, -0.05, 0.14, 0.13, 0.3, mid);
  const head = Grp(mid, 0, 0.1, 0.27);
  M(G.sph, wh, 0, 0, 0, 0.11, 0.11, 0.11, head); rot(M(G.cone, yl, 0, -0.01, 0.15, 0.035, 0.13, 0.035, head, false), Math.PI / 2, 0, 0);
  M(G.sphLo, dk, -0.06, 0.03, 0.07, 0.02, 0.02, 0.02, head, false); M(G.sphLo, dk, 0.06, 0.03, 0.07, 0.02, 0.02, 0.02, head, false);
  rot(M(G.cone, wh, 0, 0.0, -0.4, 0.07, 0.22, 0.07, mid), -Math.PI / 2 - 0.2, 0, 0);
  const wg = (sx: number) => { const g = Grp(mid, sx * 0.1, 0.05, 0); M(G.box, gr, sx * 0.3, 0, 0, 0.55, 0.02, 0.22, g); M(G.box, dk, sx * 0.62, 0, 0, 0.14, 0.02, 0.18, g); return g; };
  const wL = wg(-1), wR = wg(1);
  return {
    parts: { mid, head, wingL: wL, wingR: wR },
    anim(dt, s, st) {
      const p = st.atk, d = st.dk, f = (1 - d) * Math.sin(st.t * 14) * 0.6 + d * 0.5;
      mid.position.set(0, lerp(1.6 + Math.sin(st.t * 2.2) * 0.15 - kf(p, -0.3, 1.0) * 0.8, 0.15, d), kf(p, -0.2, 0.9));
      mid.rotation.set(kf(p, -0.2, 0.9) + clamp(st.spd / 9, 0, 0.25), 0, d * 2.5);
      wL.rotation.z = f; wR.rotation.z = -f; head.rotation.x = Math.sin(st.t * 3) * 0.1;
    },
  };
}, { cat: 'creature', atkDur: 0.7, doc: 'Meeuw (gull). Options: color, wing. Attack = swoop', partsDoc: ['mid', 'head', 'wingL', 'wingR'] });

/* ---- krab: rock crab, sideways, big claws ---- */
def('krab', (root, o) => {
  const sh = mat(col(o.color, 0xc0583a), { flatShading: true, roughness: 0.6 }), lt = mat(col(o.belly, 0xe8b090), { flatShading: true }), dk = mat(0x4a2418);
  const b = Grp(root, 0, 0.0, 0);
  M(G.sph, sh, 0, 0.42, 0, 0.62, 0.3, 0.48, b); M(G.box, lt, 0, 0.3, 0.2, 0.7, 0.1, 0.3, b);
  for (const s of [-1, 1]) { M(G.cyl, dk, s * 0.14, 0.68, 0.34, 0.025, 0.2, 0.025, b); M(G.sphLo, EYE, s * 0.14, 0.8, 0.34, 0.05, 0.05, 0.05, b, false); }
  const claws: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = Grp(b, s * 0.55, 0.5, 0.3); claws.push(g);
    rot(M(G.box, sh, s * 0.1, 0.0, 0.2, 0.12, 0.12, 0.45, g), 0, s * 0.1, 0);
    M(G.ico, sh, s * 0.1, 0.0, 0.55, 0.26, 0.2, 0.26, g);
    const pin = Grp(g, s * 0.1, 0.0, 0.62);
    rot(M(G.cone, lt, 0, 0.05, 0.2, 0.07, 0.3, 0.05, pin), Math.PI / 2, 0, 0); rot(M(G.cone, lt, 0, -0.05, 0.2, 0.07, 0.3, 0.05, pin), Math.PI / 2, 0, 0);
  }
  const legs: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, g = Grp(b, s * 0.5, 0.38, -0.1 - (i >> 1) * 0.18); legs.push(g); rot(M(G.box, dk, s * 0.22, -0.12, 0, 0.5, 0.05, 0.05, g), 0, 0, s * -0.8); }
  return {
    parts: { body: b, clawL: claws[0], clawR: claws[1], legs },
    anim(dt, s, st) {
      const a = clamp(st.spd / 3, 0, 1.3), p = st.atk, d = st.dk; if (a > 0.03) st.ph += dt * (5 + st.spd * 1.4);
      legs.forEach((g, i) => { g.rotation.z = Math.sin(st.ph + i * 1.3) * 0.25 * a; });
      claws[0].rotation.set(-0.1 * Math.sin(st.t * 2), 0, 0); claws[1].rotation.set(-0.1 * Math.sin(st.t * 2 + 1), 0, 0);
      claws[1].rotation.x += kf(p, 0.7, -0.5); claws[0].rotation.x += kf(p, 0.5, -0.4); claws[1].rotation.y = kf(p, 0.5, -0.3);
      b.position.set(0, d * -0.12, kf(p, -0.08, 0.2)); b.rotation.z = d * 3.0; b.scale.y = 1 - d * 0.2;
      b.rotation.y = Math.sin(st.ph) * 0.04 * a;
    },
  };
}, { cat: 'creature', atkDur: 0.8, doc: 'Rotskrab. Options: color, belly. Attack = claw pinch', partsDoc: ['body', 'clawL', 'clawR', 'legs'] });

/* ---- humanoid-based enemies ---- */
function bipedEnemy(name: string, doc: string, hum: any, style: any, extra: (h: ReturnType<typeof humanRig>, root: THREE.Group, o: any, C: any) => Record<string, any> | void, cat: any = 'creature', dur = 0.8, more?: (dt: number, st: any, h: any, s: any) => void) {
  def(name, (root, o, C) => {
    const h = buildHuman(root, Object.assign({}, hum, o));
    const ex = (extra(h, root, o, C) || {}) as any;
    return { parts: Object.assign({}, h, ex), anim(dt, s, st) { animBiped(h, dt, st, s, style); if (more) more(dt, st, h, s); } };
  }, { cat, atkDur: dur, doc, partsDoc: ['body', 'legL', 'legR', 'armL', 'armR', 'head'] });
}
bipedEnemy('rifrover', 'Rifrover (reef robber): pirate with bandana, cutlass hand and fire bottle (parts.bottle).', { skin: 'olive', shirt: 0x7a2a2a, sleeve: 0xd8ccb2, pants: 0x2a3a4a, boots: 0x2a2018, hair: 0x1a1210, hairStyle: 'short', beard: 'short', beardColor: 0x1a1210, hat: 'cap', hatColor: 0xb02a2a, held: 'sword', heldTier: 1 },
  'slash', (h, root, o, C) => {
    const bottle = Grp(h.handL, 0, -0.55, 0.05);
    M(G.cyl, mat(0x2a6a3a, { opacity: 0.8 }), 0, 0, 0, 0.06, 0.16, 0.06, bottle); M(G.cyl, mat(0x2a6a3a, { opacity: 0.8 }), 0, 0.12, 0, 0.025, 0.1, 0.025, bottle);
    C.flame(bottle, 0, 0.18, 0, 0.35);
    return { bottle };
  });
bipedEnemy('organist', 'Verdronken Organist (mini-boss): translucent drowned ghost at a pipe organ. parts.organ, keys, pipes. Idle: plays; attack = chord slam.', { skin: 0x9ac8c4, shirt: 0x2a3a4a, pants: 0x1a2a38, hair: 0xd0e0e0, hairStyle: 'long', beard: 'long', beardColor: 0xd0e0e0, robe: 0x203040, height: 1.15, build: 'slim' },
  'slam', (h, root, o, C) => {
    const wood = mat(0x3a3a44, { roughness: 0.7 }), pipe = mat(0x9a9a8a, { metalness: 0.7, roughness: 0.4 });
    const organ = Grp(root, 0, 0, -0.9);
    M(G.box, wood, 0, 0.55, 0, 1.9, 1.1, 0.7, organ);
    const keys = M(G.box, mat(0xe8e4d4), 0, 1.15, 0.38, 1.7, 0.06, 0.3, organ);
    const pipes: THREE.Mesh[] = [];
    for (let i = 0; i < 7; i++) pipes.push(M(G.cyl, pipe, -0.8 + i * 0.27, 1.8 + Math.abs(i - 3) * -0.12 + 0.2, -0.2, 0.09, 1.3 - Math.abs(i - 3) * 0.2, 0.09, organ));
    organ.scale.setScalar(1);
    h.body.position.set(0, 0, 0);
    root.userData.organ = organ;
    return { organ, keys, pipes };
  }, 'boss', 1.2, (dt, st, h) => {
    h.body.position.z = -0.15 - st.dk * 0.0; h.armL.rotation.x = -1.3 + Math.sin(st.t * 9) * 0.15 * (1 - st.dk); h.armR.rotation.x = -1.3 + Math.sin(st.t * 7 + 1) * 0.15 * (1 - st.dk);
    h.body.position.y = 0.55 + Math.sin(st.t * 1.5) * 0.06 - st.dk * 0.3; h.body.rotation.x = 0.2 + st.dk * -1.0;
  });
bipedEnemy('schildknaap', 'Klokwerk Schildknaap: brass clockwork squire with tower shield (parts.shield) and sword; moves in ticks.', { skin: 0xb08a4a, shirt: 0x8a6a30, pants: 0x6a5028, boots: 0x4a3a20, hair: 0x3a2a14, hairStyle: 'bald', hat: 'helmet', hatColor: 0xb08a4a, held: 'sword', heldTier: 3, height: 1.1, build: 'stout' },
  'thrust', (h, root, o, C) => {
    const brass = mat(0xc0944a, { metalness: 0.8, roughness: 0.35 }), dk = mat(0x3a2e1a);
    const shield = Grp(h.handL, 0, -0.45, 0.2); M(G.box, brass, 0, 0, 0.1, 0.62, 0.9, 0.08, shield); M(G.cyl, dk, 0, 0, 0.16, 0.16, 0.04, 0.16, shield).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M(G.box, dk, Math.sin(a) * 0.14, Math.cos(a) * 0.14, 0.17, 0.05, 0.05, 0.04, shield, false); }
    const gear = M(G.cyl, brass, 0, 1.4, -0.28, 0.32, 0.06, 0.32, h.body); gear.rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M(G.box, brass, Math.cos(a) * 0.34, 1.4 + Math.sin(a) * 0.34, -0.28, 0.1, 0.1, 0.07, h.body, false); }
    return { shield, gear };
  }, 'creature', 0.9, (dt, st, h) => { (h as any).armL.rotation.set(-0.9 + Math.floor(st.t * 2) % 2 * 0.1, 0, 0.0); });

/* ---- echo: shadow copy of the hero, blue afterimage ---- */
for (const mini of [false, true]) bipedEnemy(mini ? 'echo_mini' : 'echo', 'Echo: translucent shadow copy of the player. option tool (default sword), mini=bigger (1.25x). parts.afterimage (blue ghost, trail).', { skin: 0x20243a, shirt: 0x1a1f38, pants: 0x14182c, boots: 0x101428, hair: 0x101428, hairStyle: 'short', held: 'sword', heldTier: 4, height: mini ? 1.25 : 1 },
  'slash', (h, root, o, C) => {
    const gm = C.uniq(mat(0x5aa8ff, { emissive: 0x3a78ff, emissiveIntensity: 1.2, opacity: 0.14, depthWrite: false }));
    const after = Grp(root, 0, 0, -0.5); const ah = M(G.box, gm, 0, 1.0, 0, 0.5, 1.8, 0.2, after, false);
    const eyeM = glow(0x7ad0ff, 2.5); M(G.box, eyeM, -0.09, 0.04, 0.2, 0.07, 0.04, 0.02, h.head, false); M(G.box, eyeM, 0.09, 0.04, 0.2, 0.07, 0.04, 0.02, h.head, false);
    return { afterimage: after };
  }, 'creature', 0.7, (dt, st, h, s) => { });
