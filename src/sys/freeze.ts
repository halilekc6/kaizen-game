/* Time freeze (§7.2 #11), active only in regions with `freeze` (owner decision: only the Klokkenpiek).
   Everything is frozen except within `radius` tiles (2.5) of a thaw source: the Vonk carrier (cond `source`,
   default 'item:vonk'; V dims it), a pedestal holding the Vonk, partners' Vonk, temporary sources (spells).
   Leaving the radius re-freezes after `delay` s (1.5). Frozen enemies are inert and immune; frozen waterfalls are
   walkable ice bridges (thawed = flowing, blocks walking); ice floors make blocks slide only while frozen;
   `fields` rects are vriesvelden (3 dmg/s, 70% speed outside thaw; Vorstwering buff 'vorst' protects). */
import { T } from '../core/util';
import { on } from '../core/events';
import { pressed } from '../core/input';
import { game } from '../state';
import { defObject, groundDef } from '../registry';
import type { MapObj } from '../types';
import { floatText, hurtPlayer } from '../entities';
import { net } from '../net/net';
import { log } from '../ui/ui';
import { cond } from './cond';
import { defSystem, mods } from './hooks';
import { sys, buffLeft } from './state';
import { onNet, netSend } from './sync';
import { slideAt, act, defAct, oid } from './dungeon';

const cfg = () => game.R && game.R.def.freeze;
export const inFreeze = () => !!cfg();
const radius = () => ((cfg() && cfg()!.radius) || 2.5) * T;
const delay = () => (cfg() && cfg()!.delay !== undefined ? cfg()!.delay! : 1.5);
const remote = new Map<string, { rg: string; on: boolean }>();
const temp: { x: number; y: number; r: number; until: number }[] = [];
let pedestals: MapObj[] = [], freezables: MapObj[] = [], fieldT = 0;
/** Do I carry an active Vonk here (not dimmed, not placed on a pedestal)? */
export const carrying = () => inFreeze() && cond(cfg()!.source || 'item:vonk') && !sys().vonkDim && !sys().vonkAt;
/** Temporary thaw source (Vonk van Kaizen spell): radius in tiles for secs. */
export function thawBurst(x: number, y: number, rTiles: number, secs: number) { temp.push({ x, y, r: rTiles * T, until: game.time + secs }); }
export function thawSources(): { x: number; y: number; r: number }[] {
  const out: { x: number; y: number; r: number }[] = [], P = game.P, r = radius();
  if (P && carrying()) out.push({ x: P.x, y: P.y, r });
  for (const rp of net.remote.values()) { const v = remote.get(rp.peer); if (rp.here && v && v.on && v.rg === game.R.id) out.push({ x: rp.x, y: rp.y, r }); }
  for (const o of pedestals) if (o.vonk) out.push({ x: (o.c + 0.5) * T, y: (o.r + 0.5) * T, r });
  for (const t of temp) if (t.until > game.time) out.push(t);
  return out;
}
/** Is (px) inside a thaw radius right now? Always true outside freeze regions. */
export function thawedAt(x: number, y: number) { if (!inFreeze()) return true; return thawSources().some(s => Math.hypot(s.x - x, s.y - y) < s.r); }
/** Frozen state with re-freeze delay for anything carrying a thawT field. */
function frozenNow(o: Record<string, any>, x: number, y: number) { if (thawedAt(x, y)) { o.thawT = game.time; return false; } return game.time - ((o.thawT as number) || -99) > delay(); }

mods.enemySkip.push(e => { if (!inFreeze() || e.def.noFreeze) { e.tint = undefined; e.frozen = false; return false; } const f = frozenNow(e, e.x, e.y); e.frozen = f; e.tint = f ? [0.12, 0.22, 0.42] : undefined; return f; });
mods.enemyImmune.push(e => e.frozen ? 'bevroren' : null);
slideAt.test = (c, r) => !!groundDef(game.R.ground[r][c]).slide && (!inFreeze() || !thawedAt((c + 0.5) * T, (r + 0.5) * T));
mods.speed.push(() => inField() && !thawedAt(game.P.x, game.P.y) && buffLeft('vorst') <= 0 ? 0.7 : 1);
function inField() { const f = cfg() && cfg()!.fields, P = game.P; if (!f || !P) return false; const c = P.x / T, r = P.y / T; return f.some(([c0, r0, c1, r1]) => c >= c0 && c <= c1 + 1 && r >= r0 && r <= r1 + 1); }
mods.talk.push(id => { if (!inFreeze()) return false; for (const o of freezables) if (o.k === 'npc' && o.id === id && o.frozen) { log('Bevroren in de tijd. Ze hoort u niet.'); return true; } return false; });

/** Waterfall tile: flowing (solid) while thawed, a walkable ice bridge while frozen; blocks shots/light while frozen. */
defObject('waterfall', { model: 'waterfall', solid: o => !o.frozen, high: false, blocksShots: o => !!o.frozen, minimap: o => o.frozen ? '#cfe8ff' : '#3a7ab0' });
/** Vonkhouder: place / take the Vonk (thaw source while placed). */
defObject('pedestal', {
  model: 'pedestal', sysPersist: ['vonk'], hostAuth: true, minimap: '#ff8a3d',
  interact(o) {
    const s = sys(), here = game.R.id + '/' + oid(o);
    if (s.vonkAt === here) { s.vonkAt = ''; act(o, 'take'); log('Ge neemt de Vonk terug.'); }
    else if (!s.vonkAt && cond(cfg()!.source || 'item:vonk') && !o.vonk) { s.vonkAt = here; act(o, 'place'); log('De Vonk brandt op de houder.'); }
  },
  prompt: o => sys().vonkAt === game.R.id + '/' + oid(o) ? '[E] Vonk terugnemen' : o.vonk ? 'De Vonk brandt' : '[E] Vonk plaatsen'
});
defAct('pedestal', (o, a) => { o.vonk = a === 'place'; });

let sendT = 0, wasOn = false;
defSystem({
  id: 'freeze', order: 26,
  always(dt) {
    const P = game.P, s = sys();
    if (!inFreeze()) return;
    if (pressed.KeyV && cond(cfg()!.source || 'item:vonk') && !s.vonkAt) { s.vonkDim = !s.vonkDim; log(s.vonkDim ? 'Ge dempt de Vonk. Alles bevriest.' : 'De Vonk brandt weer.'); }
    for (const o of freezables) o.frozen = frozenNow(o, (o.c + 0.5) * T, (o.r + 0.5) * T);
    for (let i = temp.length - 1; i >= 0; i--) if (temp[i].until < game.time) temp.splice(i, 1);
    if (P && inField() && !thawedAt(P.x, P.y) && buffLeft('vorst') <= 0) {
      fieldT += dt; if (fieldT >= 1) { fieldT = 0; P.hp -= 3; floatText(P.x, P.y, '-3', '#8fd8ff', 2.2); if (P.hp <= 0) { P.hp = 1; P.inv = 0; hurtPlayer(99, P.x, P.y); } }
    }
    const on = carrying(); sendT -= dt;
    if (on !== wasOn || sendT <= 0) { wasOn = on; sendT = 2; netSend('vk', { rg: game.R.id, on: on ? 1 : 0 }); }
  }
});
onNet('vk', (f, p) => { if (p && typeof p.rg === 'string') remote.set(f, { rg: p.rg, on: !!p.on }); });
on('region:enter', () => {
  pedestals = []; freezables = []; const R = game.R; if (!R.def.freeze) return;
  for (let r = 0; r < R.h; r++) for (let c = 0; c < R.w; c++) { const o = R.obj[r][c]; if (!o) continue; if (o.k === 'pedestal') pedestals.push(o); if (o.k === 'waterfall' || o.k === 'npc' || o.freezable) { freezables.push(o); o.frozen = true; } }
});
on('game:start', () => { const s = sys(); s.vonkDim = false; });
