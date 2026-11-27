/* Region runtime: tile maps, objects, spawns, collision, zones, portals, per-region persistence, transitions. */
import { T, mulberry } from './core/util';
import { emit } from './core/events';
import { audio } from './core/audio';
import { cam } from './core/input';
import { game } from './state';
import { REGIONS, NPCS, OBJECTS, GROUND_ID, groundDef } from './registry';
import type { Region, RegionApi, RegionDef, MapObj, Dyn, LegendEntry, GroundDef } from './types';
import { flag } from './quests';
import { resetRegionEntities, spawnEnemies } from './entities';
import { r3 } from './render/render3d';
import { net } from './net/net';
import { ui, log } from './ui/ui';
import { save } from './save/save';
import { mods } from './sys/hooks';

const cache: Record<string, Region> = {};
const truthy = (v: Dyn | undefined, o: MapObj, dflt: boolean) => v === undefined ? dflt : typeof v === 'function' ? !!v(o) : !!v;

/** Create an object instance on a tile (runs the kind's init). */
export function makeObj(kind: string, c: number, r: number, props?: Record<string, unknown> | null): MapObj {
  const d = OBJECTS.get(kind);
  const o: MapObj = Object.assign({ k: kind, c, r }, props || {});
  if (d.init) d.init(o);
  return o;
}

function buildRuntime(id: string): Region {
  const def = REGIONS.get(id);
  let w = def.w || 0, h = def.h || 0;
  if (def.layout) { h = def.layout.length; w = Math.max(...def.layout.map(l => l.length)); }
  const R: Region = { id, def, w, h, ground: [], obj: [], spawns: [], buildings: [], entries: { ...(def.entries || {}) }, portals: [], depl: [], mini: null };
  const fill = GROUND_ID[def.fill || 'grass'] || 0;
  for (let r = 0; r < h; r++) { R.ground.push(new Array(w).fill(fill)); R.obj.push(new Array(w).fill(null)); }
  const rect = (c0: number, r0: number, c1: number, r1: number, f: (c: number, r: number) => void) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) f(c, r); };
  const api: RegionApi = {
    region: R, w, h, ground: R.ground, obj: R.obj, G: GROUND_ID, R: mulberry(def.seed || 1), rect,
    put(c, r, kind, props) { const o = makeObj(kind, c, r, props); R.obj[r][c] = o; return o; },
    clear(c, r) { R.obj[r][c] = null; },
    setGround(c, r, g) { R.ground[r][c] = typeof g === 'number' ? g : GROUND_ID[g]; },
    spawn(type, x, y, extra) { R.spawns.push({ type, x: x * T, y: y * T, ...(extra || {}) }); },
    spawnArea(type, n, c0, r0, c1, r1, extra) {
      let m = 0, guard = 0;
      while (m < n && guard++ < 600) {
        const c = c0 + Math.floor(api.R() * (c1 - c0 + 1)), r = r0 + Math.floor(api.R() * (r1 - r0 + 1));
        const g = R.ground[r][c];
        if (!R.obj[r][c] && g !== GROUND_ID.water && g !== GROUND_ID.path) { api.spawn(type, c + 0.5, r + 0.5, extra); m++; }
      }
    },
    building(c, r, bw, bh, roof) {
      R.buildings.push({ c, r, w: bw, h: bh, roof });
      rect(c, r, c + bw - 1, r + bh - 1, (cc, rr) => api.put(cc, rr, 'bld'));
    },
    entry(name, x, y) { R.entries[name] = [x, y]; }
  };
  if (def.layout) applyLayout(def, api);
  if (def.generate) def.generate(api);
  for (const n of NPCS.list()) if (n.region === id) api.put(n.x, n.y, 'npc', { id: n.id });
  R.portals = (def.portals || []).map(p => ({ ...p }));
  applyPersisted(R);
  for (const f of mods.regionBuilt) f(R);
  R.mini = buildMinimap(R);
  return R;
}

/** ASCII layout: each character maps through def.legend to a ground id or {g, o, p, spawn, extra, entry}. */
function applyLayout(def: RegionDef, api: RegionApi) {
  const legend = def.legend || {};
  (def.layout || []).forEach((line, r) => {
    for (let c = 0; c < api.w; c++) {
      const raw = legend[line[c] || ' ']; if (raw === undefined) continue;
      const L: LegendEntry = typeof raw === 'string' ? { g: raw } : raw;
      if (L.g) api.setGround(c, r, L.g);
      if (L.o) api.put(c, r, L.o, L.p ? { ...L.p } : null);
      if (L.spawn) api.spawn(L.spawn, c + 0.5, r + 0.5, L.extra);
      if (L.entry) api.entry(L.entry, c + 0.5, r + 0.5);
    }
  });
}

function applyPersisted(R: Region) {
  const st = game.S && game.S.rs && game.S.rs[R.id]; if (!st) return;
  for (const key in st) {
    const [c, r] = key.split(',').map(Number), o = R.obj[r] && R.obj[r][c];
    if (o) Object.assign(o, st[key]);
  }
}
/** Copy persisted object fields of a region into the save state (S.rs[regionId]). */
export function capture(R: Region) {
  const S = game.S; if (!S || !R) return;
  for (const f of mods.regionCapture) f(R);
  const out: Record<string, Record<string, unknown>> = {};
  for (let r = 0; r < R.h; r++) for (let c = 0; c < R.w; c++) {
    const o = R.obj[r][c]; if (!o) continue;
    const d = OBJECTS.get(o.k); if (!d.persist) continue;
    const v: Record<string, unknown> = {}; for (const f of d.persist) v[f] = o[f];
    out[o.c + ',' + o.r] = v;
  }
  if (Object.keys(out).length) S.rs[R.id] = out;
}

function buildMinimap(R: Region): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  try {
    const cv = document.createElement('canvas'); cv.width = R.w; cv.height = R.h;
    const m = cv.getContext('2d')!;
    for (let r = 0; r < R.h; r++) for (let c = 0; c < R.w; c++) {
      const gd = groundDef(R.ground[r][c]), o = R.obj[r][c];
      let col = gd.minimap;
      if (o) { const mm = OBJECTS.get(o.k).minimap; const v = typeof mm === 'function' ? mm(o, gd.id) : mm; if (v) col = v; }
      m.fillStyle = col; m.fillRect(c, r, 1, 1);
    }
    return cv;
  } catch (e) { return null; }
}

/** Region runtime (cached for the session so depletion etc. survive short trips). */
export const getRegion = (id: string) => cache[id] || (cache[id] = buildRuntime(id));
/** Drop all cached runtimes (new game / load). */
export function resetWorld() { for (const k in cache) delete cache[k]; }

// ---- queries on the current region ----
export const objAt = (c: number, r: number): MapObj | null => { const R = game.R; return r >= 0 && c >= 0 && r < R.h && c < R.w ? R.obj[r][c] : null; };
export const groundAt = (c: number, r: number): GroundDef | null => { const R = game.R; return r >= 0 && c >= 0 && r < R.h && c < R.w ? groundDef(R.ground[r][c]) : null; };
let who = 'enemy';
/** Who is moving for the mods.solid hooks ('player' | 'enemy' | other); set by moveEnt. */
export const setMover = (w: string) => { who = w; };
export function tileSolid(c: number, r: number, fly: boolean): boolean {
  const R = game.R;
  if (c < 0 || r < 0 || c >= R.w || r >= R.h) return true;
  for (const f of mods.solid) { const v = f(c, r, fly, who); if (v !== null) return v; }
  if (groundDef(R.ground[r][c]).liquid) return !fly;
  const o = R.obj[r][c]; if (!o) return false;
  const d = OBJECTS.get(o.k);
  return fly ? truthy(d.high, o, false) : truthy(d.solid, o, true);
}
export function shotBlocked(x: number, y: number): boolean {
  const R = game.R, c = Math.floor(x / T), r = Math.floor(y / T);
  if (c < 0 || r < 0 || c >= R.w || r >= R.h) return true;
  const o = R.obj[r][c]; if (!o) return false;
  return truthy(OBJECTS.get(o.k).blocksShots, o, true);
}
export function hitsSolid(x: number, y: number, rad: number, fly: boolean): boolean {
  const c0 = Math.floor((x - rad) / T), c1 = Math.floor((x + rad) / T), r0 = Math.floor((y - rad) / T), r1 = Math.floor((y + rad) / T);
  for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) if (tileSolid(c, r, fly)) return true;
  return false;
}
export function moveEnt(e: { x: number; y: number; r: number }, dx: number, dy: number, fly: boolean) {
  const df = (e as { def?: { swims?: boolean } }).def;
  who = e === game.P ? 'player' : df && df.swims ? 'swimmer' : 'enemy';
  if (!hitsSolid(e.x + dx, e.y, e.r, fly)) e.x += dx;
  if (!hitsSolid(e.x, e.y + dy, e.r, fly)) e.y += dy;
  who = 'enemy';
}
export function zoneAt(x: number, y: number): string {
  const R = game.R, c = Math.floor(x / T), r = Math.floor(y / T), gd = groundAt(c, r);
  return (R.def.zoneAt && R.def.zoneAt(c, r, gd ? gd.id : null)) || R.def.name.toUpperCase();
}
const spawnOf = (R: Region): [number, number] => R.def.spawn || [R.w / 2, R.h / 2];

// ---- portals & transitions ----
/** Per frame: stepping into a portal rect travels to p.to / p.entry (when p.flag is unset or set). */
export function checkPortals() {
  const P = game.P, R = game.R, c = Math.floor(P.x / T), r = Math.floor(P.y / T);
  const p = R.portals.find(q => c >= q.x && c < q.x + (q.w || 1) && r >= q.y && r < q.y + (q.h || 1));
  if (!p) { P.portalLock = false; return; }
  if (P.portalLock) return;
  P.portalLock = true;
  if (p.flag && !flag(p.flag)) { log(p.locked || 'De weg is nog versperd.'); return; }
  travel(p.to, p.entry);
}
/** Move the player to another region (entry name or {x,y} in px) and save. */
export function travel(to: string, entry?: string | { x: number; y: number }) {
  if (!REGIONS.has(to)) { console.error('travel: unknown region ' + to); return; }
  enterRegion(to, entry);
  if (game.S) save();
}
/** Load region `id` as the current region: runtime, 3D scene, enemies; places the player if there is one. */
export function enterRegion(id: string, entry?: string | { x: number; y: number }) {
  const old = game.R;
  if (old) { capture(old); emit('region:leave', old.id); }
  const R = getRegion(id);
  game.R = R;
  resetRegionEntities();
  if (r3.ok) r3.buildRegion(R);
  spawnEnemies();
  const P = game.P;
  if (P) {
    let pos: [number, number] | null = null;
    if (entry && typeof entry === 'object') pos = [entry.x / T, entry.y / T];
    else if (entry && R.entries[entry]) pos = R.entries[entry];
    if (!pos) pos = spawnOf(R);
    P.x = pos[0] * T; P.y = pos[1] * T; P.kx = P.ky = 0; P.action = null;
    if (hitsSolid(P.x, P.y, P.r, false)) { const s = spawnOf(R); P.x = s[0] * T; P.y = s[1] * T; }
    P.portalLock = true;
    cam.tx = P.x; cam.ty = P.y;
    if (game.S) game.S.region = id;
  }
  ui.zone = '';
  net.onRegionChange();
  audio.playMusic((R.def.ambience && R.def.ambience.music) || null);
  emit('region:enter', id);
}
