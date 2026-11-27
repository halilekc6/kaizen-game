/* Procedural default models for the system object kinds. Content (or KMODELS) can replace any of them with defModel. */
import * as THREE from 'three';
import { game } from '../state';
import { defModel } from '../registry';
import type { MapObj, View } from '../types';
import { r3 } from '../render/render3d';

const mat = (h: number, o?: Record<string, unknown>, u?: boolean) => r3.mat(h, o, u);
const M: typeof r3.M = (...a) => r3.M(...a);
const G = () => r3.GEO;
type At = { X: number; Z: number };
const group = (at: At) => { const g = new THREE.Group(); g.position.set(at.X, 0, at.Z); return g; };
const stone = () => mat(0x6e6a66, { roughness: 0.95, flatShading: true });

defModel('block', {
  build(_o: MapObj, at: At) { const g = group(at); M(G().box, mat(0x857b6e, { roughness: 0.9, flatShading: true }), 0, 0.9, 0, 1.9, 1.8, 1.9, g, true); M(G().box, mat(0x6a6258), 0, 1.81, 0, 1.6, 0.04, 1.6, g); return { root: g }; },
  update(v: View, o: MapObj) {
    const k = o.mt === undefined ? 1 : Math.min(1, o.mt / (o.dur || 0.25)), fx = o.fx === undefined ? o.c : o.fx, fy = o.fy === undefined ? o.r : o.fy;
    v.root.position.set(((fx + (o.c - fx) * k) + 0.5) * 2, 0, ((fy + (o.r - fy) * k) + 0.5) * 2);
  }
});
defModel('plate', {
  build(_o: MapObj, at: At) { const g = group(at); const top = M(G().box, mat(0xa09060, { metalness: 0.4, roughness: 0.5 }), 0, 0.08, 0, 1.4, 0.12, 1.4, g); M(G().box, stone(), 0, 0.02, 0, 1.7, 0.04, 1.7, g); return { root: g, top }; },
  update(v: View, o: MapObj) { v.top.position.y = o.down ? 0.03 : 0.08; }
});
defModel('door', {
  build(_o: MapObj, at: At) {
    const g = group(at), wood = mat(0x6a4a2a, { roughness: 0.8 }), iron = mat(0x3a3634, { metalness: 0.6, roughness: 0.5 });
    const leaf = new THREE.Group(); g.add(leaf); M(G().box, wood, 0, 1.4, 0, 1.9, 2.8, 0.3, leaf, true);
    for (const y of [0.6, 2.2]) M(G().box, iron, 0, y, 0.17, 1.9, 0.12, 0.06, leaf);
    const lock = M(G().box, mat(0xc9a54a, { metalness: 0.8, roughness: 0.3 }), 0.5, 1.4, 0.2, 0.25, 0.3, 0.08, leaf);
    return { root: g, leaf, lock };
  },
  update(v: View, o: MapObj) { const open = !!o.open || (o.when && !o.lock && (o._open as boolean)); v.leaf.position.y += ((open ? -2.9 : 0) - v.leaf.position.y) * 0.15; v.lock.visible = !!o.lock && !o.open; }
});
defModel('chest', {
  build(_o: MapObj, at: At) {
    const g = group(at), wood = mat(0x7a5230, { roughness: 0.8 }), gold = mat(0xc9a54a, { metalness: 0.8, roughness: 0.3 });
    M(G().box, wood, 0, 0.35, 0, 1.2, 0.7, 0.8, g, true);
    const lid = new THREE.Group(); lid.position.set(0, 0.7, -0.4); g.add(lid); M(G().box, wood, 0, 0.12, 0.4, 1.22, 0.24, 0.82, lid); M(G().box, gold, 0, 0.12, 0.82, 0.2, 0.2, 0.04, lid);
    return { root: g, lid };
  },
  update(v: View, o: MapObj) { const open = o.shared ? !!o.opened : !!(game.S && game.S.sys && game.S.sys.chest && game.S.sys.chest[game.R.id + '/' + (o.oid || '')]); v.lid.rotation.x += ((open ? -1.6 : 0) - v.lid.rotation.x) * 0.15; }
});
defModel('key', {
  build(o: MapObj, at: At) { const g = group(at), m = mat(o.big ? 0xff8a3d : 0xf2c94c, { metalness: 0.9, roughness: 0.2, emissive: 0x402a00 }); const k = new THREE.Group(); k.position.y = 0.6; g.add(k); M(G().box, m, 0, 0, 0, 0.12, 0.5, 0.06, k); M(G().cyl, m, 0, 0.32, 0, 0.16, 0.06, 0.16, k).rotation.x = Math.PI / 2; M(G().box, m, 0.1, -0.2, 0, 0.14, 0.06, 0.06, k); return { root: g, k }; },
  update(v: View, o: MapObj) { v.root.visible = !(o.kc && o.kc.any) && !o.hidden; v.k.rotation.y = game.time * 2; v.k.position.y = 0.6 + Math.sin(game.time * 3) * 0.08; }
});
defModel('torch', {
  build(_o: MapObj, at: At) {
    const g = group(at); M(G().cyl, stone(), 0, 0.5, 0, 0.35, 1, 0.35, g, true); M(G().cyl, mat(0x3a3634, { metalness: 0.6 }), 0, 1.05, 0, 0.5, 0.12, 0.5, g);
    const fire = M(G().cone, mat(0xffa040, { emissive: 0xff7010, emissiveIntensity: 2.5 }, true), 0, 1.45, 0, 0.32, 0.7, 0.32, g);
    return { root: g, fire };
  },
  update(v: View, o: MapObj) { v.fire.visible = !!o.lit; if (o.lit) v.fire.scale.set(0.32 + Math.sin(game.time * 12) * 0.03, 0.7 + Math.sin(game.time * 9) * 0.08, 0.32); }
});
defModel('crystal', {
  build(_o: MapObj, at: At) { const g = group(at); M(G().cyl, stone(), 0, 0.2, 0, 0.5, 0.4, 0.5, g); const m = mat(0x4a6a8a, { emissive: 0x000000, metalness: 0.2, roughness: 0.2, flatShading: true }, true); const c = M(G().oct, m, 0, 1.1, 0, 0.4, 0.7, 0.4, g, true); return { root: g, c, m }; },
  update(v: View, o: MapObj) { v.c.rotation.y = game.time * (o.on ? 1.5 : 0.3); v.m.emissive.setHex(o.on ? 0x40c8ff : 0x000000); v.m.emissiveIntensity = o.on ? 1.6 : 0; }
});
defModel('sign', (_o: MapObj, at: At) => { const g = group(at), w = mat(0x8a6a4a); M(G().box, w, 0, 0.5, 0, 0.12, 1, 0.12, g); M(G().box, w, 0, 1.05, 0, 1.0, 0.5, 0.08, g, true); return { root: g }; });
defModel('clue', {
  build(_o: MapObj, at: At) { const g = group(at); const s = M(G().oct, mat(0xffe08a, { emissive: 0xffc040, emissiveIntensity: 1.5 }), 0, 0.25, 0, 0.12, 0.12, 0.12, g); return { root: g, s }; },
  update(v: View, o: MapObj) { const done = !!(game.S && game.S.sys && game.S.sys.clues && game.S.sys.clues[o.clue]); v.s.visible = !done && !o.hidden; v.s.rotation.y = game.time * 3; v.s.position.y = 0.25 + Math.abs(Math.sin(game.time * 2)) * 0.15; }
});
defModel('waystone', (_o: MapObj, at: At) => { const g = group(at); M(G().box, stone(), 0, 1.1, 0, 0.7, 2.2, 0.5, g, true); M(G().box, mat(0x8fe3ff, { emissive: 0x40c8ff, emissiveIntensity: 1.4 }), 0, 1.5, 0.26, 0.3, 0.3, 0.02, g); return { root: g }; });
defModel('bed', (_o: MapObj, at: At) => { const g = group(at); M(G().box, mat(0x7a5230), 0, 0.3, 0, 1.0, 0.4, 1.8, g, true); M(G().box, mat(0xb84a4a), 0, 0.52, 0.2, 0.95, 0.1, 1.3, g); M(G().box, mat(0xeeeede), 0, 0.55, -0.65, 0.7, 0.14, 0.35, g); return { root: g }; });
defModel('bench', (_o: MapObj, at: At) => { const g = group(at), w = mat(0x8a6a4a); M(G().box, w, 0, 0.45, 0, 1.8, 0.1, 0.5, g, true); for (const x of [-0.75, 0.75]) M(G().box, w, x, 0.22, 0, 0.1, 0.44, 0.45, g); return { root: g }; });
defModel('tidepost', (_o: MapObj, at: At) => { const g = group(at), w = mat(0x6a5a4a); M(G().cyl, w, 0, 1.3, 0, 0.14, 2.6, 0.14, g, true); for (let i = 0; i < 4; i++) M(G().box, mat(i % 2 ? 0xeeeede : 0xc93a3f), 0, 0.4 + i * 0.4, 0.15, 0.3, 0.06, 0.02, g); return { root: g }; });
defModel('waterfall', {
  build(_o: MapObj, at: At) { const g = group(at), m = mat(0x3a7ab0, { transparent: true, opacity: 0.8, roughness: 0.1 }, true); const w = M(G().box, m, 0, 0.05, 0, 2, 0.1, 2, g); return { root: g, m, w }; },
  update(v: View, o: MapObj) { v.m.color.setHex(o.frozen ? 0xcfe8ff : 0x3a7ab0); v.m.opacity = o.frozen ? 0.95 : 0.75 + Math.sin(game.time * 8) * 0.05; v.w.scale.y = o.frozen ? 3 : 1; }
});
defModel('pedestal', {
  build(_o: MapObj, at: At) { const g = group(at); M(G().cyl, stone(), 0, 0.5, 0, 0.45, 1, 0.45, g, true); const f = M(G().sph, mat(0xff8a3d, { emissive: 0xff6a10, emissiveIntensity: 2.5 }), 0, 1.25, 0, 0.22, 0.22, 0.22, g); return { root: g, f }; },
  update(v: View, o: MapObj) { v.f.visible = !!o.vonk; }
});
defModel('hookring', (_o: MapObj, at: At) => { const g = group(at); M(G().cyl, mat(0x3a3634, { metalness: 0.6 }), 0, 0.8, 0, 0.1, 1.6, 0.1, g); const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 16), mat(0xc9a54a, { metalness: 0.8, roughness: 0.3 })); t.position.set(0, 1.7, 0); g.add(t); return { root: g }; });
defModel('beamsrc', (_o: MapObj, at: At) => { const g = group(at); M(G().cyl, mat(0xfff2a0, { emissive: 0xffe060, emissiveIntensity: 2 }), 0, 0.1, 0, 0.6, 0.2, 0.6, g); return { root: g }; });
defModel('mirror', {
  build(_o: MapObj, at: At) { const g = group(at); M(G().cyl, stone(), 0, 0.2, 0, 0.4, 0.4, 0.4, g); const p = new THREE.Group(); p.position.y = 0.9; g.add(p); M(G().box, mat(0xdff4ff, { metalness: 1, roughness: 0.05 }), 0, 0, 0, 1.6, 1.0, 0.08, p, true); return { root: g, p }; },
  update(v: View, o: MapObj) { const want = o.m === '/' ? Math.PI / 4 : -Math.PI / 4; v.p.rotation.y += (want - v.p.rotation.y) * 0.2; }
});
defModel('shortcut', (_o: MapObj, at: At) => { const g = group(at); M(G().box, mat(0xc9a54a, { emissive: 0x403000 }), 0, 0.05, 0, 0.8, 0.06, 0.8, g); return { root: g }; });
defModel('altar', (_o: MapObj, at: At) => { const g = group(at); M(G().box, stone(), 0, 0.45, 0, 1.4, 0.9, 1.0, g, true); M(G().ico, mat(0xb8a8ff, { emissive: 0x7a5aff, emissiveIntensity: 1.5 }), 0, 1.2, 0, 0.25, 0.25, 0.25, g); return { root: g }; });

