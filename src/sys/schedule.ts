/* Living village (§5.11): NPC schedules (walk between points with A*, hide at home, move between regions),
   barks per story stage and sleepy lines at the door. Only NPCs in the current region are simulated. */
import { T, dist } from '../core/util';
import { on } from '../core/events';
import { game } from '../state';
import { NPCS } from '../registry';
import type { MapObj } from '../types';
import { tileSolid, setMover } from '../world';
import { dialog } from '../quests';
import { ui } from '../ui/ui';
import { r3 } from '../render/render3d';
import { cond } from './cond';
import { defSystem, mods } from './hooks';
import { findPath } from './path';
import { clock } from './clock';

export interface SchedEntry { h: number; at: [number, number] | 'home'; act?: 'idle' | 'work' | 'walk' | 'sleep' | 'shop'; region?: string }
export interface ScheduleDef { home?: [number, number]; when?: string; day: SchedEntry[]; alt?: { when: string; day: SchedEntry[] }[] }
export const SCHEDULES: Record<string, ScheduleDef> = {};
/** NPC daily schedule: entries by start hour; 'home' hides the NPC at its door (talk = sleepy line). */
export function defSchedule(npc: string, d: ScheduleDef) { NPCS.get(npc); SCHEDULES[npc] = d; return d; }
/** Active entry for a schedule at minute m (pure apart from conditions). */
export function schedAt(d: ScheduleDef, m: number): SchedEntry | null {
  const alt = (d.alt || []).find(a => cond(a.when)), list = (alt ? alt.day : d.day).slice().sort((a, b) => a.h - b.h);
  if (!list.length) return null;
  const h = m / 60; let cur = list[list.length - 1];
  for (const e of list) if (e.h <= h) cur = e;
  return cur;
}
export interface BarkGroup { when?: string; lines: string[] }
export const BARKS: Record<string, BarkGroup[]> = {};
/** Idle lines per story stage: the first group whose `when` holds gives one random line. */
export function defBarks(npc: string, groups: BarkGroup[]) { BARKS[npc] = groups; }
mods.idleLine.push(id => { const g = (BARKS[id] || []).find(b => cond(b.when)); return g && g.lines.length ? g.lines[Math.floor(Math.random() * g.lines.length)] : null; });

interface Live { o: MapObj; path: [number, number][]; tgt: string; repath: number }
const live = new Map<string, Live>();
function relocate(o: MapObj, c: number, r: number) {
  const R = game.R; if (R.obj[o.r] && R.obj[o.r][o.c] === o) R.obj[o.r][o.c] = null;
  o.c = c; o.r = r; if (!R.obj[r][c]) R.obj[r][c] = o;
}
function npcObj(id: string): MapObj | null {
  const R = game.R; for (let r = 0; r < R.h; r++) for (let c = 0; c < R.w; c++) { const o = R.obj[r][c]; if (o && o.k === 'npc' && o.id === id) return o; }
  return null;
}
/** Resolve schedule for every NPC with one, in the current region. snap = place instantly (region enter). */
function plan(snap: boolean) {
  const R = game.R; if (!R) return;
  for (const id in SCHEDULES) {
    const d = SCHEDULES[id], n = NPCS.get(id);
    let L = live.get(id);
    if (!L) {
      let o = npcObj(id);
      if (!o && n.region !== R.id) { if (!(d.day.concat(...(d.alt || []).map(a => a.day))).some(e => e.region === R.id)) continue; o = { k: 'npc', c: n.x, r: n.y, id, hidden: true }; r3.addObjView(o); }
      if (!o) continue;
      L = { o, path: [], tgt: '', repath: 0 }; live.set(id, L);
    }
    const e = d.when && !cond(d.when) ? null : schedAt(d, clock.now());
    const reg = e ? e.region || n.region : null, o = L.o;
    if (!e || reg !== R.id) { o.hidden = true; o.knock = false; if (R.obj[o.r] && R.obj[o.r][o.c] === o) R.obj[o.r][o.c] = null; L.path = []; continue; }
    const home = e.at === 'home', at = home ? (d.home || [n.x, n.y]) : e.at as [number, number], key = at.join(',') + (home ? 'h' : '');
    if (key === L.tgt && !snap) continue;
    L.tgt = key; o.act = e.act || (home ? 'sleep' : 'idle');
    if (snap || o.hidden) {
      relocate(o, Math.floor(at[0]), Math.floor(at[1])); o.px = (o.c + 0.5) * T; o.py = (o.r + 0.5) * T; L.path = [];
      o.hidden = home; o.knock = home; o.walk = 0;
    } else { o.hidden = false; o.knock = false; L.path = route(o, at); L.repath = 2; o.home = home; }
  }
}
function route(o: MapObj, at: [number, number]): [number, number][] {
  const R = game.R; setMover('npc');
  const p = findPath(R.w, R.h, (c, r) => tileSolid(c, r, false), o.c, o.r, Math.floor(at[0]), Math.floor(at[1]), 6000);
  setMover('enemy');
  return p || [];
}
defSystem({
  id: 'schedule', order: 10,
  always(dt) {
    for (const [, L] of live) {
      const o = L.o; if (o.hidden || !L.path.length) { o.walk = 0; continue; }
      const [c, r] = L.path[0], tx = (c + 0.5) * T, ty = (r + 0.5) * T, P = game.P;
      if (P && Math.floor(P.x / T) === c && Math.floor(P.y / T) === r) { o.walk = 0; continue; } // wait for the player to step aside
      const dx = tx - o.px, dy = ty - o.py, d = Math.hypot(dx, dy), st = 70 * dt;
      o.walk = Math.atan2(dy, dx);
      if (d <= st) {
        o.px = tx; o.py = ty;
        if (game.R.obj[r][c] && game.R.obj[r][c] !== o) { L.repath -= dt; if (L.repath <= 0) { const end = L.path[L.path.length - 1]; L.path = route(o, end); L.repath = 2; } continue; }
        relocate(o, c, r); L.path.shift();
        if (!L.path.length) { o.walk = 0; if (o.home) { o.hidden = true; o.knock = true; o.home = false; } }
      } else { o.px += dx / d * st; o.py += dy / d * st; }
    }
  }
});
on('clock:hour', () => plan(false));
on('region:enter', () => { live.clear(); plan(true); });
on('game:start', () => { live.clear(); plan(true); });

// hidden NPCs: not solid; asleep at the door: knock = sleepy line
mods.solid.push((c, r) => { const R = game.R, o = R.obj[r] && R.obj[r][c]; return o && o.k === 'npc' && o.hidden ? false : null; });
mods.talk.push(id => {
  const L = live.get(id); if (!L || !L.o.knock) return false;
  dialog(NPCS.get(id).name, [NPCS.get(id).sleep || 'Zzz... Kom morgen terug.']); return true;
});
const basePos = ui.npcPos;
ui.npcPos = (id: string) => { const L = live.get(id); if (!L) return basePos(id); return L.o.hidden ? null : { x: L.o.px, y: L.o.py }; };
/** Where an NPC is now (px), or null when hidden / elsewhere. */
export const npcPos = (id: string) => ui.npcPos(id) as { x: number; y: number } | null;
export const npcNear = (id: string, x: number, y: number, rad: number) => { const p = npcPos(id); return !!p && dist(p, { x, y }) < rad; };
