/** Buildings, village props, water props, ruins, dungeon kit, clock-mountain pieces. 1 tile = 2 units. Doors/levers/plates/chests/braziers animate from state.open/on/down/lit. */
import * as THREE from 'three';
import { def, mat, G, M, Grp, rot, seg, col, clamp, lerp, sm, setE0, PAL, TAU } from './core';
import { tk } from './props_nature';

const fm = (hex: number, o: any = {}) => mat(hex, Object.assign({ flatShading: true }, o));
const glow = (hex: number, i = 2) => mat(hex, { emissive: hex, emissiveIntensity: i });
const ROOF: Record<string, number> = { thatch: PAL.thatch, tile: PAL.roofRed, slate: PAL.slate };
const WALL = mat(PAL.cream), TIMB = mat(PAL.darkWood), STONE = fm(PAL.stone), STONE_D = fm(PAL.stoneDark), WOOD = mat(PAL.wood), PLANK = mat(PAL.plank);

function roof(p: THREE.Object3D, kind: string, w: number, d: number, y: number, h = 1.1) {
  const m = fm(ROOF[kind] || ROOF.thatch, kind === 'tile' ? { roughness: 0.7 } : {});
  M(G.gable, m, 0, y, 0, w + 0.5, h, d + 0.5, p);
  M(G.box, mat(0x2a2218), 0, y + h, 0, 0.1, 0.08, d + 0.6, p, false);
  if (kind === 'thatch') M(G.gable, fm(0xa88442), 0, y - 0.02, 0, w + 0.62, h * 0.55, d + 0.62, p, false);
}
function winGlow(C: any, hex = 0xffd27a) { return C.uniq(mat(hex, { emissive: hex, emissiveIntensity: 0.1 })); }
function door(p: THREE.Object3D, x: number, y: number, z: number, w = 0.7, h = 1.2) { M(G.box, mat(0x5a3a22), x, y + h / 2, z, w, h, 0.06, p); M(G.sphLo, mat(PAL.gold, { metalness: 0.8 }), x + w * 0.3, y + h * 0.5, z + 0.05, 0.04, 0.04, 0.04, p, false); }

/* ---------------- cottage (3 roofs) ---------------- */
def('cottage', (root, o, C) => {
  const kind = ROOF[o.roof] !== undefined ? o.roof : 'thatch', W = 3.2, D = 2.6, H = 1.7, b = Grp(root);
  const wm = mat(col(o.wall, PAL.cream)); const win = winGlow(C);
  M(G.box, STONE, 0, 0.2, 0, W + 0.15, 0.4, D + 0.15, b); M(G.box, wm, 0, 0.4 + (H - 0.4) / 2, 0, W, H - 0.4, D, b);
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) M(G.box, TIMB, x, H / 2 + 0.2, z, 0.14, H - 0.1, 0.14, b, false);
  M(G.box, TIMB, 0, H - 0.05, D / 2, W, 0.12, 0.1, b, false);
  roof(b, kind, W, D, H, 1.2 + (kind === 'slate' ? 0.3 : 0));
  door(b, -0.7, 0.35, D / 2 + 0.01); M(G.box, STONE_D, -0.7, 0.36, D / 2 + 0.25, 0.9, 0.06, 0.4, b, false);
  for (const x of [0.7, -W / 2 - 0.01]) { const side = x < -1; const mm = M(G.box, win, side ? x : x, 1.0, side ? 0.2 : D / 2 + 0.01, side ? 0.04 : 0.55, 0.5, side ? 0.55 : 0.04, b, false); M(G.box, TIMB, side ? x - 0.01 : x, 1.0, side ? 0.2 : D / 2 + 0.03, side ? 0.05 : 0.65, 0.04, side ? 0.65 : 0.05, b, false); }
  M(G.box, STONE, 0.9, H + 0.7, -0.5, 0.4, 1.1, 0.4, b); M(G.box, STONE_D, 0.9, H + 1.3, -0.5, 0.5, 0.08, 0.5, b, false);
  const smoke: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) smoke.push(M(G.sphLo, mat(0xdadada, { opacity: 0.5 }), 0.9, H + 1.5, -0.5, 0.1, 0.1, 0.1, b, false));
  return { parts: { windows: win, smoke }, anim(dt, s, st) {
    win.emissiveIntensity = s.night ? 2.2 : 0.1; setE0(win, 0xffd27a, win.emissiveIntensity);
    smoke.forEach((m, i) => { const q = (st.t * 0.3 + i / 3) % 1; m.position.set(0.9 + q * 0.4, H + 1.4 + q * 1.4, -0.5); m.scale.setScalar(0.1 + q * 0.18); (m.material as any).opacity = 0.5 * (1 - q); m.visible = !!o.smoke; });
  } };
}, { cat: 'building', defaults: { roof: 'thatch', smoke: true }, doc: 'Cottage 3.2x2.6. Options: roof thatch|tile|slate, wall, smoke. state.night lights the windows. Door at front (+Z).', partsDoc: ['windows', 'smoke'] });

/* ---------------- forge ---------------- */
def('forge', (root, o, C) => {
  const b = Grp(root), win = winGlow(C, 0xff8a30);
  M(G.box, STONE, 0, 0.9, -0.5, 3.4, 1.8, 1.4, b); M(G.box, STONE_D, 0, 0.1, 0.3, 3.4, 0.2, 1.8, b);
  for (const x of [-1.6, 1.6]) M(G.box, WOOD, x, 1.0, 1.0, 0.16, 2.0, 0.16, b);
  rot(M(G.box, fm(PAL.slate), 0, 2.15, 0.2, 3.8, 0.1, 2.4, b), 0.28, 0, 0);
  M(G.box, STONE_D, -1.0, 2.6, -0.7, 0.7, 2.0, 0.7, b); M(G.box, STONE, -1.0, 3.6, -0.7, 0.85, 0.12, 0.85, b, false);
  M(G.box, win, -0.6, 0.8, 0.22, 1.2, 0.7, 0.05, b, false); M(G.box, mat(0x120e0c), -0.6, 0.8, 0.2, 1.4, 0.9, 0.05, b, false);
  const fl = C.flame(b, -0.6, 0.55, 0.3, 0.8);
  M(G.box, mat(0x2a2a30, { metalness: 0.7, roughness: 0.4 }), 0.9, 0.35, 0.8, 0.5, 0.2, 0.9, b); M(G.box, mat(0x2a2a30, { metalness: 0.7, roughness: 0.4 }), 0.9, 0.55, 0.8, 0.3, 0.2, 0.6, b); M(G.cyl, WOOD, 0.9, 0.12, 0.8, 0.3, 0.25, 0.3, b);
  M(G.box, mat(0x2a6a9a, { opacity: 0.9 }), 1.5, 0.3, 0.2, 0.5, 0.4, 0.5, b); // water trough
  M(G.box, WOOD, 1.0, 1.2, -1.2, 0.8, 0.1, 0.3, b, false);
  return { parts: { fire: fl, glow: win }, anim(dt, s, st) { win.emissiveIntensity = 1.8 + Math.sin(st.t * 12) * 0.4; setE0(win, 0xff8a30, win.emissiveIntensity); } };
}, { cat: 'building', doc: 'Forge/smithy (3.4 wide) with furnace fire, anvil, chimney. Open front +Z. Station for Smid.', partsDoc: ['fire', 'glow'] });

/* ---------------- market stall ---------------- */
def('marketStall', (root, o) => {
  const b = Grp(root), c1 = col(o.color, 0xc8402a), c2 = 0xf0e8d0;
  for (const x of [-0.9, 0.9]) for (const z of [-0.5, 0.5]) M(G.cylLo, WOOD, x, z < 0 ? 1.3 : 1.1, z, 0.05, z < 0 ? 2.6 : 2.2, 0.05, b);
  for (let i = 0; i < 6; i++) rot(M(G.box, mat(i % 2 ? c2 : c1), -0.75 + i * 0.3, 2.3, 0, 0.3, 0.05, 1.3, b), 0.25, 0, 0);
  M(G.box, PLANK, 0, 0.55, 0.3, 2.0, 0.15, 0.7, b); M(G.box, WOOD, 0, 0.25, 0.3, 1.9, 0.5, 0.6, b);
  const cols = [0xd8402a, 0xe8b030, 0x6aa040, 0xd8402a, 0xe8b030];
  for (let i = 0; i < 5; i++) M(G.sphLo, mat(cols[i]), -0.75 + i * 0.37, 0.72, 0.3 + (i % 2) * 0.12, 0.13, 0.13, 0.13, b, false);
  M(G.box, PLANK, 0.0, 1.0, -0.6, 1.8, 1.0, 0.08, b, false);
  M(G.box, mat(0xe8dcc0), 0.0, 1.85, 0.5, 0.9, 0.3, 0.04, b, false);
  return {};
}, { cat: 'building', doc: 'Market stall with striped awning. Options: color (stripe)' });

/* ---------------- bank ---------------- */
def('bank', (root, o, C) => {
  const b = Grp(root), win = winGlow(C), sm2 = fm(0xcfc8b8), gold = mat(PAL.gold, { metalness: 0.9, roughness: 0.3 });
  M(G.box, STONE_D, 0, 0.15, 0.2, 4.4, 0.3, 3.8, b); M(G.box, sm2, 0, 1.35, -0.2, 4.0, 2.4, 3.0, b);
  for (let i = 0; i < 4; i++) M(G.cyl, mat(0xe8e2d2), -1.5 + i * 1.0, 1.35, 1.55, 0.2, 2.4, 0.2, b);
  M(G.box, mat(0xe8e2d2), 0, 2.75, 1.5, 4.2, 0.25, 0.8, b); M(G.gable, fm(0x6a6a78), 0, 2.95, 0.2, 4.4, 1.0, 3.6, b);
  M(G.box, mat(0x3a2a1a), 0, 0.9, 1.6, 0.9, 1.3, 0.1, b, false); M(G.torus, gold, 0, 2.2, 1.95, 0.45, 0.45, 0.45, b, false);
  M(G.cyl, gold, 0, 3.7, 1.0, 0.3, 0.06, 0.3, b, false).rotation.x = Math.PI / 2;
  for (const x of [-1.5, 1.5]) M(G.box, win, x, 1.3, 1.52, 0.5, 0.7, 0.04, b, false);
  M(G.box, mat(0x6a4a2a), 0, 0.35, 2.3, 2.8, 0.15, 0.6, b, false);
  return { parts: { windows: win }, anim(dt, s) { win.emissiveIntensity = s.night ? 2 : 0.1; setE0(win, 0xffd27a, win.emissiveIntensity); } };
}, { cat: 'building', doc: 'Bank: stone hall with 4 columns, gold coin sign, vault. 4.4x3.8', partsDoc: ['windows'] });

/* ---------------- tavern ---------------- */
def('tavern', (root, o, C) => {
  const b = Grp(root), win = winGlow(C), W = 4.6, D = 3.2;
  M(G.box, STONE, 0, 0.3, 0, W + 0.2, 0.6, D + 0.2, b); M(G.box, mat(col(o.wall, 0xc8a878)), 0, 1.55, 0, W, 1.9, D, b); M(G.box, TIMB, 0, 2.55, 0, W + 0.1, 0.15, D + 0.1, b);
  M(G.box, mat(col(o.wall, 0xc8a878)), 0.0, 3.2, 0, W - 0.4, 1.2, D - 0.4, b);
  for (const x of [-W / 2, 0, W / 2]) M(G.box, TIMB, x, 1.7, D / 2 + 0.01, 0.12, 3.3, 0.1, b, false);
  M(G.gable, fm(PAL.roofRed), 0, 3.7, 0, W + 0.5, 1.3, D + 0.6, b);
  door(b, 0, 0.5, D / 2 + 0.03, 0.9, 1.3);
  for (const x of [-1.5, 1.5]) { M(G.box, win, x, 1.4, D / 2 + 0.02, 0.6, 0.6, 0.04, b, false); M(G.box, win, x, 3.2, D / 2 - 0.15, 0.6, 0.6, 0.04, b, false); }
  const sign = Grp(b, 2.1, 2.4, D / 2 + 0.4); M(G.cylLo, TIMB, 0, 0.1, -0.3, 0.03, 0.7, 0.03, sign).rotation.x = Math.PI / 2;
  M(G.box, PLANK, 0, -0.35, 0, 0.7, 0.5, 0.06, sign); M(G.cyl, mat(0xe8c840), 0, -0.35, 0.04, 0.16, 0.02, 0.16, sign, false).rotation.x = Math.PI / 2;
  M(G.box, STONE_D, -1.6, 4.4, -0.8, 0.5, 1.2, 0.5, b);
  M(G.cyl8, PLANK, 2.6, 0.45, 1.8, 0.35, 0.8, 0.35, b); M(G.box, PLANK, -2.4, 0.4, 1.9, 0.9, 0.08, 0.5, b); 
  return { parts: { sign, windows: win }, anim(dt, s, st) { sign.rotation.z = Math.sin(st.t * 1.6) * 0.06; win.emissiveIntensity = s.night ? 2.4 : 0.4; setE0(win, 0xffd27a, win.emissiveIntensity); } };
}, { cat: 'building', doc: 'Tavern 4.6x3.2, two storeys, swinging sign. Options: wall. state.night lights windows', partsDoc: ['sign', 'windows'] });

/* ---------------- mill ---------------- */
def('mill', (root, o) => {
  const b = Grp(root);
  M(G.cylLo, STONE, 0, 0.15, 0, 1.55, 0.3, 1.55, b); M(G.frus, mat(PAL.cream), 0, 1.8, 0, 1.2, 3.2, 1.2, b); M(G.cone, fm(PAL.roofRed), 0, 4.0, 0, 1.45, 1.2, 1.45, b);
  door(b, 0, 0.3, 1.05, 0.7, 1.1); M(G.box, mat(0xffd27a, { emissive: 0xffc060, emissiveIntensity: 0.3 }), 0, 2.4, 0.92, 0.35, 0.45, 0.05, b, false);
  const hub = Grp(b, 0, 3.0, 1.15), blades: THREE.Group[] = [];
  M(G.cylLo, WOOD, 0, 0, 0, 0.14, 0.3, 0.14, hub).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) { const g = Grp(hub); g.rotation.z = i * Math.PI / 2; blades.push(g); M(G.box, WOOD, 0, 1.4, 0.05, 0.1, 2.8, 0.06, g); M(G.box, mat(PAL.cloth), 0.28, 1.7, 0.1, 0.5, 1.8, 0.03, g); }
  return { parts: { hub, blades }, anim(dt, s, st) { hub.rotation.z -= dt * (s.speed !== undefined ? s.speed : 0.5); } };
}, { cat: 'building', doc: 'Windmill (~5 tall) with spinning blades. state.speed = blade rad/s (default 0.5)', partsDoc: ['hub', 'blades'] });

/* ---------------- well ---------------- */
def('well', (root, o) => {
  const b = Grp(root);
  M(G.cyl8, STONE, 0, 0.35, 0, 0.7, 0.7, 0.7, b); M(G.cyl8, mat(0x1a3a52), 0, 0.62, 0, 0.5, 0.05, 0.5, b, false); M(G.cyl8, STONE_D, 0, 0.72, 0, 0.78, 0.1, 0.78, b);
  for (const x of [-0.65, 0.65]) M(G.box, WOOD, x, 1.35, 0, 0.1, 1.4, 0.1, b);
  M(G.gable, fm(PAL.roofRed), 0, 2.0, 0, 1.8, 0.7, 1.4, b).rotation.y = Math.PI / 2;
  M(G.cylLo, WOOD, 0, 1.5, 0, 0.05, 1.3, 0.05, b).rotation.z = Math.PI / 2;
  const rope = M(G.cylLo, mat(PAL.rope), 0, 1.15, 0, 0.012, 0.7, 0.012, b, false), bucket = M(G.cyl8, WOOD, 0, 0.8, 0, 0.14, 0.18, 0.14, b);
  return { parts: { bucket, rope }, anim(dt, s, st) { const y = 0.85 + (s.open ? Math.sin(st.t * 1.5) * 0.25 : 0); bucket.position.y = y; rope.position.y = 1.5 - (1.5 - y) / 2; rope.scale.y = 1.5 - y; } };
}, { cat: 'building', doc: 'Village well (~2.3 tall). state.open = bucket moves' });

/* ---------------- fences ---------------- */
def('fence', (root, o) => {
  const b = Grp(root), w = mat(col(o.color, PAL.plankLight));
  for (const x of [-0.95, 0, 0.95]) M(G.box, WOOD, x, 0.45, 0, 0.12, 0.9, 0.12, b);
  for (const y of [0.35, 0.7]) M(G.box, w, 0, y, 0, 2.0, 0.1, 0.07, b);
  return {};
}, { cat: 'prop', instance: true, doc: 'Fence segment, 2 long along X (1 tile). Options: color' });
def('fenceGate', (root, o) => {
  const b = Grp(root); for (const x of [-0.95, 0.95]) M(G.box, WOOD, x, 0.5, 0, 0.14, 1.0, 0.14, b);
  const g = Grp(b, -0.9, 0, 0); for (const y of [0.3, 0.55, 0.8]) M(G.box, PLANK, 0.9, y, 0, 1.8, 0.09, 0.06, g); M(G.box, PLANK, 0.9, 0.55, 0, 0.08, 0.6, 0.05, g, false).rotation.z = 0.6;
  return { parts: { gate: g }, anim(dt, s, st) { const k = tk(st, s.open, dt, 7); g.rotation.y = -k * 1.5; } };
}, { cat: 'prop', doc: 'Fence gate, hinge on -X. state.open swings it' });

/* ---------------- bridge / dock / boat ---------------- */
def('bridge', (root, o) => {
  const b = Grp(root), L = o.length;
  for (let i = 0; i < Math.round(L / 0.4); i++) M(G.box, i % 2 ? PLANK : mat(PAL.plankLight), 0, 0.3, -L / 2 + 0.2 + i * 0.4, 1.9, 0.1, 0.36, b);
  for (const x of [-0.9, 0.9]) { M(G.box, WOOD, x, 0.2, 0, 0.14, 0.14, L, b, false); for (const z of [-L / 2 + 0.1, 0, L / 2 - 0.1]) { M(G.box, WOOD, x, 0.7, z, 0.12, 0.9, 0.12, b); } M(G.box, PLANK, x, 1.0, 0, 0.08, 0.08, L, b, false); M(G.box, PLANK, x, 0.7, 0, 0.06, 0.06, L, b, false); }
  return {};
}, { cat: 'prop', defaults: { length: 4 }, doc: 'Plank bridge, 2 wide (X), length (Z) option default 4 (2 tiles)' });
def('dock', (root, o) => {
  const b = Grp(root), L = o.length;
  for (let i = 0; i < Math.round(L / 0.5); i++) M(G.box, i % 3 ? PLANK : mat(PAL.plankLight), 0, 0.5, -L / 2 + 0.25 + i * 0.5, 2.0, 0.1, 0.46, b);
  for (const x of [-1.0, 1.0]) for (const z of [-L / 2 + 0.2, 0, L / 2 - 0.2]) { M(G.cylLo, WOOD, x, 0.1, z, 0.1, 1.2, 0.1, b); }
  M(G.box, WOOD, -1.0, 0.4, 0, 0.1, 0.12, L, b, false); M(G.box, WOOD, 1.0, 0.4, 0, 0.1, 0.12, L, b, false);
  M(G.cylLo, WOOD, 0.9, 0.95, L / 2 - 0.2, 0.1, 0.9, 0.1, b); M(G.torus, mat(PAL.rope), 0.9, 0.85, L / 2 - 0.2, 0.15, 0.15, 0.15, b, false).rotation.x = Math.PI / 2;
  return {};
}, { cat: 'prop', defaults: { length: 4 }, doc: 'Pier/dock segment 2 wide, length option (Z). Water level at y=0, deck at y=0.55' });
def('boat', (root, o) => {
  const b = Grp(root), body = Grp(b, 0, 0.15, 0), w = mat(col(o.color, 0x7a5a38)), tr = mat(col(o.trim, 0x2a6a8a));
  M(G.hull, w, 0, 0.5, 0, 0.7, 0.45, 1.5, body).scale.set(0.7, 0.5, 1.5);
  for (const x of [-0.66, 0.66]) M(G.box, tr, x, 0.5, 0, 0.07, 0.07, 1.8, body, false); M(G.box, PLANK, 0, 0.32, 0.2, 1.0, 0.06, 0.2, body); M(G.box, PLANK, 0, 0.32, -0.5, 1.0, 0.06, 0.2, body);
  const oars: THREE.Group[] = [];
  for (const s of [-1, 1]) { const g = Grp(body, s * 0.72, 0.5, 0.0); oars.push(g); rot(M(G.cylLo, WOOD, s * 0.35, 0, 0, 0.025, 1.2, 0.025, g), 0, 0, Math.PI / 2 - s * 0.15); M(G.box, PLANK, s * 0.95, -0.05, 0, 0.3, 0.02, 0.14, g, false); }
  const cargo = M(G.dode, mat(0xd8c890), 0, 0.5, -0.8, 0.15, 0.12, 0.2, body, false);
  return { parts: { body, oars }, anim(dt, s, st) { body.position.y = 0.15 + Math.sin(st.t * 1.4) * 0.05; body.rotation.set(Math.sin(st.t * 1.1) * 0.03, 0, Math.sin(st.t * 1.3) * 0.05); oars.forEach((g, i) => g.rotation.y = s.speed ? Math.sin(st.t * 4 + i * 0.4) * 0.3 : 0); } };
}, { cat: 'prop', doc: 'Rowing boat (2.2 long, faces +Z). Options: color, trim. state.speed rows the oars; bobs' });

/* ---------------- ruins ---------------- */
def('ruins', (root, o) => {
  const b = Grp(root), s = fm(col(o.color, PAL.stoneLight)), d = fm(PAL.stoneDark), mo = fm(PAL.moss);
  M(G.box, d, 0, 0.1, 0, 4.0, 0.2, 3.2, b);
  M(G.cyl8, s, -1.4, 1.2, -1.0, 0.36, 2.4, 0.36, b); M(G.cyl8, s, 1.4, 0.9, -1.0, 0.36, 1.8, 0.36, b); rot(M(G.cyl8, s, 0.2, 0.3, 1.0, 0.36, 1.5, 0.36, b), 0, 0, 1.45);
  for (const x of [-1.4, 1.4]) M(G.box, d, x, 0.25, -1.0, 0.6, 0.15, 0.6, b);
  M(G.box, s, 0, 0.7, -1.5, 3.0, 1.2, 0.35, b); M(G.box, s, -0.8, 1.5, -1.5, 1.2, 0.5, 0.35, b); rot(M(G.box, s, 1.0, 1.4, -1.5, 0.8, 0.3, 0.35, b), 0, 0, -0.5);
  rot(M(G.dode, s, 1.1, 0.25, 0.6, 0.4, 0.3, 0.35, b), 0.3, 0.4, 0);
  M(G.hemi, mo, -1.4, 2.4, -1.0, 0.4, 0.15, 0.4, b, false); M(G.hemi, mo, 0, 1.3, -1.5, 0.7, 0.14, 0.3, b, false);
  M(G.arch, d, 0, 0.8, 1.2, 0.9, 0.9, 0.9, b).scale.set(0.9, 0.9, 0.9);
  return {};
}, { cat: 'building', doc: 'Ruined temple court 4x3.2: broken columns, wall, arch. Options: color' });

/* ================= dungeon kit ================= */
const DW = (o: any) => fm(col(o.color, PAL.dungeon)), DL = (o: any) => fm(col(o.trim, PAL.dungeonLight));
def('dWall', (root, o) => {
  const b = Grp(root), m = DW(o), l = DL(o);
  M(G.box, m, 0, 1.2, 0, 2.0, 2.4, 2.0, b); M(G.box, l, 0, 2.45, 0, 2.1, 0.15, 2.1, b);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) M(G.box, l, (c - 0.5) * 0.9 + (r % 2) * 0.35, 0.45 + r * 0.8, 1.01, 0.8, 0.06, 0.04, b, false);
  M(G.box, fm(0x2a2630), 0, 0.12, 0, 2.1, 0.24, 2.1, b);
  if (o.moss) M(G.hemi, fm(PAL.moss), 0.5, 2.5, 0.3, 0.8, 0.12, 0.8, b, false);
  if (o.ice) M(G.coneLo, mat(PAL.ice, { opacity: 0.8 }), 0.6, 2.1, 1.0, 0.15, 0.5, 0.15, b, false).rotation.x = Math.PI;
  return {};
}, { cat: 'dungeon', instance: true, doc: 'Dungeon wall block 2x2.4x2. Options: color, trim, moss, ice' });
def('dStairs', (root, o) => {
  const b = Grp(root), m = DW(o), l = DL(o), dir = o.down ? -1 : 1;
  for (let i = 0; i < 5; i++) { const y = o.down ? 1.0 - i * 0.2 : 0.2 + i * 0.2; M(G.box, i % 2 ? m : l, 0, y / 2, -0.8 + i * 0.4 + 0.2, 2.0, y, 0.4, b); }
  for (const x of [-1.0, 1.0]) M(G.box, m, x, 0.7, 0, 0.12, 1.4, 2.0, b);
  if (o.down) M(G.box, mat(0x050408), 0, 0.01, 0.8, 1.9, 0.02, 0.4, b, false);
  return {};
}, { cat: 'dungeon', instance: true, defaults: { down: false }, doc: 'Stairs 2x2: rising towards +Z (down:true = descending into a dark hole)' });
def('dDoor', (root, o, C) => {
  const b = Grp(root), m = DW(o), l = DL(o);
  for (const x of [-0.85, 0.85]) M(G.box, m, x, 1.2, 0, 0.3, 2.4, 0.5, b); M(G.box, l, 0, 2.2, 0, 2.0, 0.4, 0.5, b); M(G.arch, l, 0, 1.55, 0.26, 0.55, 0.55, 0.55, b, false);
  const dm = mat(0x6a4a30); const g = Grp(b, -0.55, 0, 0); M(G.box, dm, 0.55, 0.9, 0, 1.1, 1.8, 0.14, g); for (const y of [0.4, 1.4]) M(G.box, mat(PAL.iron, { metalness: 0.6 }), 0.55, y, 0.08, 1.1, 0.08, 0.04, g, false);
  M(G.sphLo, mat(PAL.gold, { metalness: 0.8 }), 0.95, 0.9, 0.1, 0.06, 0.06, 0.04, g, false);
  return { parts: { door: g }, anim(dt, s, st) { const k = tk(st, s.open, dt, 6); g.rotation.y = -k * 1.6; } };
}, { cat: 'dungeon', doc: 'Open-able door in a 2-wide frame; hinge -X. state.open', partsDoc: ['door'] });
def('lockedDoor', (root, o, C) => {
  const b = Grp(root), m = DW(o), l = DL(o), iron = mat(PAL.iron, { metalness: 0.7, roughness: 0.4 }), gold = mat(PAL.gold, { metalness: 0.9, roughness: 0.3 });
  for (const x of [-0.85, 0.85]) M(G.box, m, x, 1.2, 0, 0.3, 2.4, 0.5, b); M(G.box, l, 0, 2.2, 0, 2.0, 0.4, 0.5, b);
  const gL = Grp(b, -0.7, 0, 0), gR = Grp(b, 0.7, 0, 0), dm = mat(0x3a3a46, { metalness: 0.5, roughness: 0.5 });
  M(G.box, dm, 0.35, 0.95, 0, 0.7, 1.9, 0.14, gL); M(G.box, dm, -0.35, 0.95, 0, 0.7, 1.9, 0.14, gR);
  for (const [g, s] of [[gL, 1], [gR, -1]] as any) for (const y of [0.4, 1.0, 1.6]) M(G.box, iron, s * 0.35, y, 0.09, 0.7, 0.1, 0.04, g, false);
  const lockG = Grp(b, 0, 1.0, 0.14), lc = C.uniq(mat(col(o.lock, PAL.gold), { metalness: 0.9, roughness: 0.3, emissive: 0x000000 }));
  M(G.box, lc, 0, 0, 0, 0.36, 0.4, 0.12, lockG); M(G.torus, lc, 0, 0.26, 0, 0.12, 0.12, 0.12, lockG, false); M(G.cylLo, mat(0x120e0c), 0, -0.02, 0.07, 0.04, 0.04, 0.02, lockG, false);
  const ch = M(G.box, iron, 0, 1.0, 0.1, 1.7, 0.06, 0.04, b, false); ch.rotation.z = 0.5; const ch2 = M(G.box, iron, 0, 1.0, 0.1, 1.7, 0.06, 0.04, b, false); ch2.rotation.z = -0.5;
  return { parts: { doorL: gL, doorR: gR, lock: lockG, chains: [ch, ch2] }, anim(dt, s, st) {
    const k = tk(st, s.open, dt, 5); gL.rotation.y = -k * 1.5; gR.rotation.y = k * 1.5; lockG.visible = k < 0.2; ch.visible = ch2.visible = k < 0.2; lockG.rotation.z = Math.sin(st.t * 2) * 0.02;
  } };
}, { cat: 'dungeon', doc: 'Double door with golden lock + chains (hidden once open). Options: lock color (boss door: 0xc03030). state.open', partsDoc: ['doorL', 'doorR', 'lock', 'chains'] });
def('portcullis', (root, o) => {
  const b = Grp(root), m = DW(o), l = DL(o), iron = mat(PAL.iron, { metalness: 0.7, roughness: 0.4 });
  for (const x of [-0.95, 0.95]) M(G.box, m, x, 1.2, 0, 0.2, 2.4, 0.5, b); M(G.box, l, 0, 2.3, 0, 2.0, 0.3, 0.5, b);
  const g = Grp(b);
  for (let i = 0; i < 7; i++) { M(G.box, iron, -0.72 + i * 0.24, 1.0, 0, 0.06, 2.0, 0.06, g); M(G.coneLo, iron, -0.72 + i * 0.24, -0.02, 0, 0.05, 0.14, 0.05, g, false).rotation.x = Math.PI; }
  for (const y of [0.4, 1.0, 1.6]) M(G.box, iron, 0, y, 0, 1.7, 0.06, 0.06, g, false);
  return { parts: { grate: g }, anim(dt, s, st) { const k = tk(st, s.open, dt, 3); g.position.y = k * 1.9; g.visible = k < 0.97; } };
}, { cat: 'dungeon', doc: 'Portcullis gate, rises on state.open', partsDoc: ['grate'] });
def('lever', (root, o, C) => {
  const b = Grp(root), m = DW(o);
  M(G.box, m, 0, 0.25, 0, 0.6, 0.5, 0.6, b); M(G.box, DL(o), 0, 0.52, 0, 0.7, 0.06, 0.7, b, false); M(G.box, mat(0x2a2630), 0, 0.56, 0, 0.5, 0.05, 0.2, b, false);
  const h = Grp(b, 0, 0.6, 0), lm = C.uniq(mat(0xd0a030, { metalness: 0.6, roughness: 0.4, emissive: 0x000000 }));
  M(G.cylLo, mat(PAL.iron, { metalness: 0.6 }), 0, 0.35, 0, 0.04, 0.7, 0.04, h); M(G.sphLo, lm, 0, 0.74, 0, 0.1, 0.1, 0.1, h);
  const ind = M(G.sphLo, C.uniq(mat(0xff4a3a, { emissive: 0xff2010, emissiveIntensity: 1.2 })), 0, 0.35, 0.32, 0.06, 0.06, 0.04, b, false);
  return { parts: { handle: h, indicator: ind }, anim(dt, s, st) { const k = tk(st, s.on, dt, 9); h.rotation.z = lerp(0.8, -0.8, k); (ind.material as any).color.set(k > 0.5 ? 0x40ff60 : 0xff4a3a); setE0(ind.material as any, k > 0.5 ? 0x20e040 : 0xff2010, 1.2); } };
}, { cat: 'dungeon', doc: 'Floor lever: state.on flips it (handle leans -z/+z), indicator red/green', partsDoc: ['handle', 'indicator'] });
def('pressurePlate', (root, o, C) => {
  const b = Grp(root), m = DW(o);
  M(G.box, mat(0x2a2630), 0, 0.03, 0, 1.7, 0.06, 1.7, b); const plate = Grp(b, 0, 0.14, 0);
  M(G.box, DL(o), 0, 0, 0, 1.4, 0.16, 1.4, plate); const rune = C.uniq(mat(0x70c0ff, { emissive: 0x3080ff, emissiveIntensity: 0.4 }));
  M(G.torus, rune, 0, 0.09, 0, 0.45, 0.45, 0.45, plate, false).rotation.x = Math.PI / 2; M(G.box, rune, 0, 0.09, 0, 0.5, 0.01, 0.06, plate, false);
  return { parts: { plate, rune }, anim(dt, s, st) { const k = tk(st, s.down, dt, 12); plate.position.y = 0.14 - k * 0.11; setE0(rune, 0x3080ff, 0.4 + k * 2.2); rune.emissiveIntensity = 0.4 + k * 2.2; } };
}, { cat: 'dungeon', instance: false, doc: 'Pressure plate 1.7 sq. state.down sinks it and lights the rune', partsDoc: ['plate', 'rune'] });
def('pushBlock', (root, o, C) => {
  const b = Grp(root), m = DL(o), rune = C.uniq(mat(0x70c0ff, { emissive: 0x3080ff, emissiveIntensity: 0.5 }));
  M(G.box, m, 0, 0.8, 0, 1.6, 1.6, 1.6, b); for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) M(G.box, DW(o), x, 0.8, z, 0.18, 1.62, 0.18, b, false);
  for (const y of [0.04, 1.58]) M(G.box, DW(o), 0, y, 0, 1.68, 0.12, 1.68, b, false);
  for (const sgn of [1, -1]) { M(G.box, rune, 0, 0.8, sgn * 0.81, 0.7, 0.1, 0.02, b, false); M(G.box, rune, 0, 0.8, sgn * 0.81, 0.1, 0.7, 0.02, b, false); M(G.box, rune, sgn * 0.81, 0.8, 0, 0.02, 0.7, 0.1, b, false); M(G.box, rune, sgn * 0.81, 0.8, 0, 0.02, 0.1, 0.7, b, false); }
  return { parts: { rune }, anim(dt, s, st) { rune.emissiveIntensity = 0.5 + (s.on ? 1.5 : 0) + Math.sin(st.t * 2) * 0.1; } };
}, { cat: 'dungeon', doc: 'Pushable stone block 1.6 cube with glowing runes (state.on = brighter)', partsDoc: ['rune'] });
def('torch', (root, o, C) => {
  const b = Grp(root); M(G.box, DW(o), 0, 1.5, -0.02, 0.2, 0.3, 0.1, b, false); M(G.cylLo, WOOD, 0, 1.35, 0.1, 0.04, 0.7, 0.04, b).rotation.x = -0.25;
  M(G.cyl8, mat(PAL.iron, { metalness: 0.6 }), 0, 1.65, 0.17, 0.07, 0.1, 0.07, b, false);
  const fl = C.flame(b, 0, 1.68, 0.17, 0.6); C.light(b, 0xffa040, 1.2, 8, 0, 1.9, 0.4);
  return { parts: { flame: fl }, anim(dt, s) { fl.visible = s.lit !== false; } };
}, { cat: 'dungeon', doc: 'Wall torch (mounts on a wall facing +Z). Options: light. state.lit=false = out', partsDoc: ['flame'] });
def('brazier', (root, o, C) => {
  const b = Grp(root), iron = mat(PAL.iron, { metalness: 0.6, roughness: 0.5 }), bowM = C.uniq(mat(0x2a2624, { metalness: 0.5, roughness: 0.5, emissive: 0x000000 }));
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; seg(b, G.cylLo, iron, Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35, Math.sin(a) * 0.12, 0.8, Math.cos(a) * 0.12, 0.04); }
  M(G.hull, bowM, 0, 0.98, 0, 0.5, 0.45, 0.5, b).scale.set(0.5, 0.3, 0.5); M(G.torus, iron, 0, 0.98, 0, 0.5, 0.5, 0.5, b, false).rotation.x = Math.PI / 2;
  const embers = C.uniq(mat(0xff6a1a, { emissive: 0xff4a00, emissiveIntensity: 1.5 })); M(G.cyl8, embers, 0, 0.9, 0, 0.42, 0.04, 0.42, b, false);
  const fl = C.flame(b, 0, 0.92, 0, 1.2); C.light(b, 0xffa040, 1.8, 11, 0, 1.6, 0);
  return { parts: { flame: fl, embers }, anim(dt, s, st) { const k = tk(st, s.lit !== false, dt, 6); fl.visible = k > 0.15; fl.scale.setScalar(1.2 * Math.max(k, 0.01)); setE0(embers, 0xff4a00, 1.5 * k + 0.05); } };
}, { cat: 'dungeon', doc: 'Standing brazier (1.3 tall). Options: light. state.lit (default true) – dims/snuffs (Motmoeder eats it)', partsDoc: ['flame', 'embers'] });
def('chest', (root, o, C) => {
  const b = Grp(root), w = mat(col(o.color, 0x7a4a26)), band = mat(col(o.trim, PAL.iron), { metalness: 0.6, roughness: 0.4 }), gold = mat(PAL.gold, { metalness: 0.9, roughness: 0.3 });
  M(G.box, w, 0, 0.3, 0, 1.1, 0.6, 0.7, b); for (const x of [-0.45, 0.45]) M(G.box, band, x, 0.3, 0, 0.1, 0.62, 0.72, b, false);
  const gl = C.uniq(mat(0xffe08a, { emissive: 0xffc040, emissiveIntensity: 2 })); const inner = M(G.box, gl, 0, 0.58, 0, 0.95, 0.02, 0.55, b, false);
  const lid = Grp(b, 0, 0.6, -0.35); M(G.halfCyl, w, 0, 0, 0.35, 1.1, 0.35, 0.35, lid); for (const x of [-0.45, 0.45]) M(G.halfCyl, band, x, 0, 0.35, 0.12, 0.37, 0.37, lid, false);
  M(G.box, gold, 0, 0.2, 0.72, 0.14, 0.2, 0.06, lid, false);
  const loot = M(G.oct, glow(0xffe060, 1.5), 0, 0.7, 0, 0.14, 0.18, 0.14, b, false);
  return { parts: { lid, glow: gl }, anim(dt, s, st) { const k = tk(st, s.open, dt, 6); lid.rotation.x = -k * 1.9; inner.visible = loot.visible = k > 0.05; loot.position.y = 0.72 + Math.sin(st.t * 3) * 0.04; loot.rotation.y = st.t * 2; loot.visible = k > 0.9; } };
}, { cat: 'dungeon', doc: 'Treasure chest 1.1x0.7 (front +Z). Options: color, trim. state.open lifts the lid, shows golden glow', partsDoc: ['lid', 'glow'] });
def('crystalSwitch', (root, o, C) => {
  const b = Grp(root), m = DW(o), c = col(o.color, 0x5ad0ff);
  M(G.cylLo, m, 0, 0.4, 0, 0.45, 0.8, 0.45, b); M(G.cylLo, DL(o), 0, 0.82, 0, 0.5, 0.08, 0.5, b);
  const cm = C.uniq(mat(c, { flatShading: true, roughness: 0.15, emissive: c, emissiveIntensity: 0.1, opacity: 0.92 }));
  const cr = Grp(b, 0, 1.45, 0); M(G.oct, cm, 0, 0, 0, 0.3, 0.55, 0.3, cr); M(G.oct, cm, 0.22, -0.2, 0.05, 0.13, 0.25, 0.13, cr);
  return { parts: { crystal: cr, mat: cm }, anim(dt, s, st) { const k = tk(st, s.on, dt, 8); cr.rotation.y = st.t * (0.4 + k); cr.position.y = 1.45 + Math.sin(st.t * 1.8) * 0.05; setE0(cm, c, 0.1 + k * 2.2); cm.emissiveIntensity = 0.1 + k * 2.2; } };
}, { cat: 'dungeon', doc: 'Crystal switch on pedestal. state.on glows. Options: color', partsDoc: ['crystal'] });
def('statue', (root, o) => {
  const b = Grp(root), m = fm(col(o.color, 0x8a8a90)), d = fm(0x5a5a62);
  M(G.box, d, 0, 0.25, 0, 1.2, 0.5, 1.2, b);
  if (o.pose === 'king') { // seated king
    M(G.box, m, 0, 0.8, 0, 0.8, 0.6, 0.8, b); M(G.box, m, 0, 1.55, -0.25, 0.9, 1.4, 0.2, b); M(G.box, m, 0, 1.4, 0.05, 0.6, 0.8, 0.4, b); M(G.box, m, 0, 2.0, 0.05, 0.36, 0.36, 0.36, b);
    for (let i = 0; i < 3; i++) M(G.coneLo, m, -0.14 + i * 0.14, 2.3, 0.05, 0.1, 0.2, 0.1, b, false);
    for (const x of [-0.35, 0.35]) M(G.box, m, x, 1.0, 0.45, 0.2, 0.2, 0.5, b);
  } else { // standing knight with sword
    M(G.box, m, -0.18, 1.0, 0, 0.26, 1.0, 0.3, b); M(G.box, m, 0.18, 1.0, 0, 0.26, 1.0, 0.3, b); M(G.box, m, 0, 1.85, 0, 0.7, 0.9, 0.4, b); M(G.box, m, 0, 2.5, 0, 0.4, 0.4, 0.4, b);
    M(G.box, m, -0.5, 1.8, 0, 0.18, 0.9, 0.22, b); M(G.box, m, 0.5, 1.8, 0.2, 0.18, 0.9, 0.22, b);
    M(G.box, m, 0.5, 1.7, 0.45, 0.07, 1.5, 0.03, b, false).rotation.x = 0.0; M(G.box, m, 0, 2.65, 0, 0.44, 0.1, 0.44, b);
  }
  if (o.moss) M(G.hemi, fm(PAL.moss), 0, 1.0, -0.2, 0.5, 0.2, 0.3, b, false);
  return {};
}, { cat: 'dungeon', instance: true, defaults: { pose: 'knight' }, doc: 'Stone statue on plinth. Options: pose knight|king (seated king, Koninkrijk), color, moss' });
def('sigil', (root, o, C) => {
  const b = Grp(root), c = col(o.color, 0xffd060), sm2 = C.uniq(mat(c, { emissive: c, emissiveIntensity: 0.6 }));
  M(G.cyl, DL(o), 0, 0.02, 0, 0.9, 0.04, 0.9, b); M(G.torus, sm2, 0, 0.05, 0, 0.7, 0.7, 0.7, b, false).rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) M(G.box, sm2, 0, 0.05, 0, 0.06, 0.01, 1.2, b, false).rotation.y = i * 1.047;
  return { anim(dt, s, st) { sm2.emissiveIntensity = (s.on ? 2 : 0.5) + Math.sin(st.t * 2) * 0.15; } };
}, { cat: 'dungeon', doc: 'Floor sigil for co-op boss door (Gate). state.on = lit. Options: color' });
def('hookRing', (root, o, C) => {
  const b = Grp(root), m = DW(o), c = C.uniq(mat(0x70e8d8, { emissive: 0x30c0b0, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.3 }));
  M(G.cyl8, m, 0, 1.2, 0, 0.35, 2.4, 0.35, b); M(G.cyl8, DL(o), 0, 2.45, 0, 0.45, 0.1, 0.45, b);
  const ring = Grp(b, 0, 2.2, 0.4); M(G.torus, c, 0, 0, 0, 0.35, 0.35, 0.35, ring).scale.set(0.35, 0.35, 0.7); M(G.box, DW(o), 0, 0.3, -0.2, 0.12, 0.12, 0.3, ring, false);
  return { parts: { ring }, anim(dt, s, st) { c.emissiveIntensity = 1.2 + Math.sin(st.t * 3) * 0.3 + (s.on ? 1.2 : 0); ring.rotation.z = Math.sin(st.t * 1.5) * 0.05; } };
}, { cat: 'dungeon', doc: 'Ankerhaak hook ring on a pillar (2.5 tall); state.on = targeted', partsDoc: ['ring'] });

/* ================= klokkenpiek ================= */
function cog(parent: THREE.Object3D, r: number, teeth: number, m: THREE.Material, th = 0.2) {
  const g = Grp(parent); M(G.cyl, m, 0, 0, 0, r, th, r, g).rotation.x = Math.PI / 2;
  for (let i = 0; i < teeth; i++) { const a = i / teeth * TAU; const t = M(G.box, m, Math.cos(a) * (r + 0.09 * r), Math.sin(a) * (r + 0.09 * r), 0, r * 0.28, r * 0.24, th, g, false); t.rotation.z = a; }
  const hole = mat(0x1a1620); M(G.cyl8, hole, 0, 0, 0, r * 0.25, th + 0.02, r * 0.25, g, false).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) { const sp = M(G.box, mat(0x2a2630), 0, 0, 0, r * 1.4, r * 0.12, th + 0.02, g, false); sp.rotation.z = i * Math.PI / 4; }
  return g;
}
def('clockGear', (root, o, C) => {
  const r = o.size, br = mat(col(o.color, 0xc0944a), { metalness: 0.8, roughness: 0.35, flatShading: true });
  const g = cog(root, r, Math.max(6, Math.round(r * 8)), br); g.position.y = r + 0.1; if (o.flat) g.rotation.x = -Math.PI / 2;
  M(G.cyl8, mat(0x4a4a52), 0, 0.05, 0, r * 0.4, 0.1, r * 0.4, root);
  return { parts: { gear: g }, anim(dt, s, st) { const sp = (o.speed || 0.5) * ((s.on === undefined ? true : s.on) ? 1 : 0); g.rotation.z += dt * sp * (o.dir || 1); } };
}, { cat: 'prop', defaults: { size: 1, speed: 0.5, flat: false }, doc: 'Brass cog on a post. Options: size (radius), speed, dir (-1 reverse), flat, color. Spins only while state.on !== false: frozen outside the Vonk thaw radius -> pass on:false', partsDoc: ['gear'] });
def('clockTower', (root, o, C) => {
  const b = Grp(root), s = fm(0x8a8a9a), d = fm(0x5a5a6a), br = mat(0xc0944a, { metalness: 0.8, roughness: 0.35 });
  M(G.box, d, 0, 0.4, 0, 3.4, 0.8, 3.4, b); M(G.box, s, 0, 3.2, 0, 2.6, 4.8, 2.6, b); M(G.box, d, 0, 5.75, 0, 3.0, 0.4, 3.0, b);
  M(G.box, mat(0x3a3a4a), 0, 0.9, 1.31, 0.9, 1.3, 0.1, b, false);
  const face = Grp(b, 0, 4.2, 1.35); M(G.cyl, mat(0xf0ecdc), 0, 0, 0, 0.95, 0.1, 0.95, face).rotation.x = Math.PI / 2; M(G.torus, br, 0, 0, 0.05, 0.98, 0.98, 0.98, face, false);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; M(G.box, mat(0x2a2630), Math.sin(a) * 0.78, Math.cos(a) * 0.78, 0.07, 0.05, i % 3 ? 0.1 : 0.2, 0.02, face, false).rotation.z = -a; }
  const mh = Grp(face, 0, 0, 0.1), hh = Grp(face, 0, 0, 0.09); M(G.box, mat(0x1a1620), 0, 0.35, 0, 0.06, 0.7, 0.03, mh, false); M(G.box, mat(0x1a1620), 0, 0.22, 0, 0.09, 0.45, 0.03, hh, false);
  M(G.pyr, fm(0x3a5a7a), 0, 7.0, 0, 3.2, 2.6, 3.2, b); M(G.cylLo, br, 0, 8.4, 0, 0.05, 0.8, 0.05, b);
  const bell = Grp(b, 0, 6.4, 0); M(G.cyl, br, 0, 0.0, 0, 0.35, 0.5, 0.35, bell); M(G.hemi, br, 0, 0.25, 0, 0.35, 0.3, 0.35, bell);
  for (const x of [-1.4, 1.4]) M(G.box, d, x, 3.2, 1.4, 0.35, 5.2, 0.35, b);
  const gc = cog(b, 0.5, 8, br); gc.position.set(1.35, 2.4, 0.4); gc.rotation.y = Math.PI / 2;
  return { parts: { face, minuteHand: mh, hourHand: hh, bell, gear: gc }, anim(dt, s, st) {
    const run = s.on === undefined ? true : s.on; if (run) { mh.rotation.z -= dt * 0.4; hh.rotation.z -= dt * 0.033; gc.rotation.z += dt * 0.6; } bell.rotation.z = Math.sin(st.t * 2) * (s.hit ? 0.3 : 0.02);
  } };
}, { cat: 'building', doc: 'Clock tower (~9.4 tall) with face, hands, bell, cog. state.on=false freezes the clock (default running)', partsDoc: ['face', 'minuteHand', 'hourHand', 'bell', 'gear'] });
def('clockFace', (root, o) => {
  const b = Grp(root), br = mat(0xc0944a, { metalness: 0.8, roughness: 0.35 }), r = o.size;
  const f = Grp(b, 0, r + 0.1, 0); M(G.cyl, mat(0xf0ecdc), 0, 0, 0, r, 0.1, r, f).rotation.x = Math.PI / 2; M(G.torus, br, 0, 0, 0.05, r * 1.03, r * 1.03, r * 1.03, f, false);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; M(G.box, mat(0x2a2630), Math.sin(a) * r * 0.8, Math.cos(a) * r * 0.8, 0.07, r * 0.05, r * (i % 3 ? 0.1 : 0.2), 0.02, f, false).rotation.z = -a; }
  const mh = Grp(f, 0, 0, 0.1); M(G.box, mat(0x1a1620), 0, r * 0.35, 0, r * 0.06, r * 0.7, 0.03, mh, false);
  M(G.box, mat(0x4a4a52), 0, 0.05, 0, r * 0.5, 0.1, 0.3, b);
  return { parts: { hand: mh }, anim(dt, s) { if (s.on !== false) mh.rotation.z -= dt * 0.5; } };
}, { cat: 'prop', defaults: { size: 1 }, doc: 'Standing clock face (clock-arena numeral plate / decor). Options: size', partsDoc: ['hand'] });
def('pendulum', (root, o) => {
  const b = Grp(root), br = mat(0xc0944a, { metalness: 0.8, roughness: 0.35 }), p = Grp(b, 0, 3.2, 0);
  M(G.cylLo, mat(0x4a4a52), 0, 0, 0, 0.12, 0.3, 0.12, p, false).rotation.x = Math.PI / 2; M(G.box, mat(0x6a6a72, { metalness: 0.6 }), 0, -1.3, 0, 0.06, 2.6, 0.06, p); M(G.cyl, br, 0, -2.7, 0, 0.45, 0.12, 0.45, p).rotation.x = Math.PI / 2;
  M(G.box, mat(0x4a4a52), 0, 1.6, 0, 0.1, 3.2, 0.1, b); M(G.box, mat(0x4a4a52), 0, 0.05, 0, 1.0, 0.1, 0.6, b);
  return { parts: { pendulum: p }, anim(dt, s, st) { p.rotation.z = s.on === false ? 0.5 : Math.sin(st.t * 2.2) * 0.5; } };
}, { cat: 'prop', doc: 'Pendulum (3.3 tall); state.on=false = frozen mid-swing', partsDoc: ['pendulum'] });
def('momentKristal', (root, o, C) => {
  const b = Grp(root), kinds = { beach: 0xffd890, kite: 0xff8a8a, boy: 0x8ac8ff, heart: 0xff6aa0 }, k = (kinds as any)[o.kind] !== undefined ? o.kind : 'heart', c = (kinds as any)[k];
  M(G.cyl8, fm(0x4a4a5a), 0, 0.15, 0, 0.7, 0.3, 0.7, b);
  const cm = C.uniq(mat(0xbfefff, { flatShading: true, roughness: 0.1, emissive: 0x60b8ff, emissiveIntensity: 0.9, opacity: 0.75 }));
  const cr = Grp(b, 0, 1.4, 0); M(G.oct, cm, 0, 0, 0, 0.5, 1.0, 0.5, cr);
  const inner = C.uniq(mat(c, { emissive: c, emissiveIntensity: 1.2 }));
  if (k === 'beach') { M(G.hemi, inner, 0, -0.35, 0, 0.3, 0.12, 0.3, cr, false); M(G.cylLo, inner, 0, -0.1, 0, 0.02, 0.4, 0.02, cr, false); M(G.hemi, mat(0xe86a4a, { emissive: 0xe86a4a, emissiveIntensity: 0.8 }), 0, 0.1, 0, 0.24, 0.12, 0.24, cr, false); }
  else if (k === 'kite') { M(G.oct, inner, 0, 0.1, 0, 0.18, 0.28, 0.02, cr, false); M(G.box, inner, 0, -0.25, 0, 0.02, 0.3, 0.02, cr, false); }
  else if (k === 'boy') { M(G.sphLo, inner, 0, 0.12, 0, 0.1, 0.1, 0.1, cr, false); M(G.box, inner, 0, -0.1, 0, 0.14, 0.3, 0.08, cr, false); M(G.cylLo, inner, 0.18, 0.0, 0, 0.015, 0.6, 0.015, cr, false).rotation.z = -0.4; }
  else { M(G.sph, inner, -0.08, 0.05, 0, 0.12, 0.12, 0.1, cr, false); M(G.sph, inner, 0.08, 0.05, 0, 0.12, 0.12, 0.1, cr, false); M(G.cone, inner, 0, -0.12, 0, 0.17, 0.22, 0.1, cr, false).rotation.z = Math.PI; }
  return { parts: { crystal: cr, mat: cm }, anim(dt, s, st) { cr.rotation.y = st.t * 0.5; cr.position.y = 1.4 + Math.sin(st.t * 1.6) * 0.06; const sh = s.hit ? 1 : 0; cm.emissiveIntensity = 0.9 + sh * 2 + Math.sin(st.t * 3) * 0.2; cr.visible = !s.depleted; } };
}, { cat: 'dungeon', doc: 'Momentkristal (frozen memory, Reina phase 3). Options: kind beach|kite|boy|heart. state.hit brightens, state.depleted = shattered', partsDoc: ['crystal'] });
