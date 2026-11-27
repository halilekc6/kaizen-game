/* Small shared visuals for systems: telegraph ground decals (pooled, max 24, red filling up over the
   telegraph time, onEnd callback for the hit test) and stretched-box line segments (hook rope, beams).
   Shape tests are pure (inShape) so bosses, spells and unit tests share them. */
import * as THREE from 'three';
import { T, SC, TAU } from '../core/util';
import { on } from '../core/events';
import { r3 } from '../render/render3d';


export type Shape = 'circle' | 'ring' | 'ring_gap' | 'cone' | 'line' | 'rect';
/** Sizes in tiles; ang in radians (world: atan2(dy, dx)). line: from (x,y) along ang, len x w. rect: centred w x h. */
export interface ShapeSpec { shape: Shape; r?: number; r0?: number; arc?: number; gap?: number; len?: number; w?: number; h?: number; ang?: number }
/** Is point (px,py) inside shape centred at (x,y)? All px. (pure) */
export function inShape(s: ShapeSpec, x: number, y: number, px: number, py: number): boolean {
  const dx = px - x, dy = py - y, d = Math.hypot(dx, dy) / T, a = s.ang || 0;
  const da = () => { let v = Math.atan2(dy, dx) - a; v = Math.atan2(Math.sin(v), Math.cos(v)); return Math.abs(v); };
  switch (s.shape) {
    case 'circle': return d <= (s.r || 1);
    case 'ring': return d >= (s.r0 || 0) && d <= (s.r || 1);
    case 'ring_gap': return d >= (s.r0 || 0) && d <= (s.r || 1) && da() > (s.gap || 0.5) / 2;
    case 'cone': return d <= (s.r || 2) && da() <= (s.arc || 0.8);
    case 'line': case 'rect': {
      const ux = Math.cos(a), uy = Math.sin(a), along = (dx * ux + dy * uy) / T, side = Math.abs(-dx * uy + dy * ux) / T;
      if (s.shape === 'line') return along >= 0 && along <= (s.len || 4) && side <= (s.w || 1) / 2;
      return Math.abs(along) <= (s.w || 2) / 2 && side <= (s.h || 2) / 2;
    }
  }
  return false;
}

interface Decal { s: ShapeSpec; x: number; y: number; t: number; dur: number; root: THREE.Group; fill: THREE.Mesh; geos: THREE.BufferGeometry[]; onEnd?: () => void; done?: boolean }
const decals: Decal[] = [];
const MAX_DECALS = 24;
let matO: THREE.MeshBasicMaterial | null = null, matF: THREE.MeshBasicMaterial | null = null;
function geoFor(s: ShapeSpec): THREE.BufferGeometry {
  const u = 2; let g: THREE.BufferGeometry;
  switch (s.shape) {
    case 'circle': g = new THREE.CircleGeometry((s.r || 1) * u, 32); break;
    case 'ring': g = new THREE.RingGeometry((s.r0 || 0) * u, (s.r || 1) * u, 40); break;
    case 'ring_gap': { const gp = s.gap || 0.5; g = new THREE.RingGeometry((s.r0 || 0) * u, (s.r || 1) * u, 40, 1, gp / 2, TAU - gp); break; }
    case 'cone': g = new THREE.CircleGeometry((s.r || 2) * u, 24, -(s.arc || 0.8), 2 * (s.arc || 0.8)); break;
    case 'line': g = new THREE.PlaneGeometry((s.len || 4) * u, (s.w || 1) * u); g.translate((s.len || 4) * u / 2, 0, 0); break;
    default: g = new THREE.PlaneGeometry((s.w || 2) * u, (s.h || 2) * u);
  }
  g.rotateX(-Math.PI / 2); return g;
}
/** Show a telegraph: fills over dur seconds, then calls onEnd (do the hit test there). Returns false when not drawn. */
export function decal(s: ShapeSpec, x: number, y: number, dur: number, onEnd?: () => void, color = 0xff4040): boolean {
  if (decals.length >= MAX_DECALS) { const d = decals.shift()!; finish(d, true); }
  const root = new THREE.Group(), geos: THREE.BufferGeometry[] = [];
  let fill: THREE.Mesh = null as unknown as THREE.Mesh;
  if (r3.ok && r3.scene3()) {
    if (!matO) { matO = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, depthWrite: false }); matF = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false }); }
    const g = geoFor(s); geos.push(g);
    const out = new THREE.Mesh(g, matO); fill = new THREE.Mesh(g, matF!); fill.position.y = 0.01; root.add(out); root.add(fill);
    root.position.set(x * SC, 0.07, y * SC); root.rotation.y = -(s.ang || 0);
    fill.scale.set(0.01, 1, 0.01); r3.scene3().add(root);
  }
  decals.push({ s, x, y, t: 0, dur: Math.max(0.05, dur), root, fill, geos, onEnd });
  return true;
}
function finish(d: Decal, silent: boolean) {
  if (d.done) return; d.done = true;
  if (d.root.parent) d.root.parent.remove(d.root);
  for (const g of d.geos) g.dispose();
  if (!silent && d.onEnd) d.onEnd();
}
/** Advance decals (called from a system so it also runs without rendering). */
export function tickDecals(dt: number) {
  for (const d of decals) {
    d.t += dt; const k = Math.min(1, d.t / d.dur);
    if (d.fill) { if (d.s.shape === 'line') d.fill.scale.set(k, 1, 1); else d.fill.scale.set(k, 1, k); }
    if (d.t >= d.dur) finish(d, false);
  }
  for (let i = decals.length - 1; i >= 0; i--) if (decals[i].done) decals.splice(i, 1);
}
export const activeDecals = () => decals.length;
on('region:enter', () => { for (const d of decals) finish(d, true); decals.length = 0; });

// ---------- line segments (hook rope, beams) ----------
const lines: Record<string, THREE.Mesh[]> = {};
/** Draw a set of segments [[x0,y0,x1,y1]] (px) at height h for channel id; [] hides them. */
export function setLines(id: string, segs: number[][], color = 0xfff0a0, h = 1.1, thick = 0.12) {
  if (!r3.ok || !r3.scene3()) return;
  const L = lines[id] || (lines[id] = []);
  while (L.length < segs.length) { const m = new THREE.Mesh(r3.GEO.box, new THREE.MeshBasicMaterial({ color })); r3.scene3().add(m); L.push(m); }
  L.forEach((m, i) => {
    const s = segs[i]; m.visible = !!s; if (!s) return;
    const x0 = s[0] * SC, z0 = s[1] * SC, x1 = s[2] * SC, z1 = s[3] * SC, len = Math.hypot(x1 - x0, z1 - z0);
    m.position.set((x0 + x1) / 2, h, (z0 + z1) / 2); m.scale.set(len, thick, thick); m.rotation.set(0, -Math.atan2(z1 - z0, x1 - x0), 0);
  });
}
