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

@@HUMANS@@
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
@@NATURE@@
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
  update(v: View, o: MapObj) { v.root.visible = !flag(o.flag); }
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
@@HOUSE@@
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
