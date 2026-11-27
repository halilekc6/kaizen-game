/* Boss framework (§7.2 #8): phases by HP fraction, telegraphed attacks with ground decals (shape, size, timing),
   arena gimmicks, vulnerability windows, HP x1.6 while another player is in the region, boss bar with phase marks.
   The region host runs the AI and broadcasts attack starts ('bt'); every client draws the same decals and tests
   only its own player when a decal completes. Also: spawns with `when` (night spawns, tide spawns) and `pool`
   (dormant adds a boss can summon). */
import { T, ri, rnd } from '../core/util';
import { emit, on } from '../core/events';
import { sfx } from '../core/audio';
import { game } from '../state';
import { ENEMIES, defAI } from '../registry';
import type { Enemy, AICtx, EnemyDef } from '../types';
import { hurtPlayer, spawnEShot, reviveEnemy, nearestPlayer } from '../entities';
import { cond } from './cond';
import { defSystem, mods } from './hooks';
import { decal, inShape, tickDecals, type ShapeSpec } from './visual';
import { onNet, netSend, coop } from './sync';

export interface Tele extends ShapeSpec { dur: number; at?: 'target' | 'self' | 'random' | 'ahead'; aim?: boolean; n?: number; spread?: number }
export interface BossAttack {
  tele: Tele; dmg?: [number, number]; recover?: number; move?: boolean;
  /** host side, when the telegraph ends (spawn shots, move the boss, summon adds) */ then?(b: BossCtx, at: { x: number; y: number; ang: number }): void;
  shots?: { kind: string; n: number };
}
export interface BossPhase { hpBelow: number; name?: string; attacks: string[]; order?: 'cycle' | 'random'; speed?: number; immune?: boolean; onEnter?(b: BossCtx): void; gap?: number }
export interface BossDef {
  phases: BossPhase[]; attacks: Record<string, BossAttack>; coopHp?: number; move?: 'chase' | 'still' | ((b: BossCtx, c: AICtx) => void);
  gimmicks?: { every: number; phases?: number[]; run(b: BossCtx): void }[];
  /** damageable right now? (vulnerability windows) */ vulnerable?(b: BossCtx): boolean;
  contact?: boolean;
}
export interface BossCtx { e: Enemy; def: BossDef; phase: number; st: Record<string, any>; target(): { x: number; y: number }; attack(id: string): void; summon(type: string, x: number, y: number): Enemy | null }
export const BOSSES: Record<string, BossDef> = {};

const ctxOf = (e: Enemy): BossCtx => {
  const def = BOSSES[e.type];
  if (!e.B) e.B = { phase: -1, i: 0, cur: null, t: 0, cd: 1.5, gT: {}, st: {} };
  const B = e.B as any;
  return {
    e, def, phase: B.phase, st: B.st,
    target: () => nearestPlayer(e.x, e.y, e.arena ? e : undefined) || game.P,
    attack: (id: string) => startAttack(e, id),
    summon(type, x, y) { const a = game.enemies.find(o => o.type === type && o.dead && o.pool); if (!a) return null; reviveEnemy(a); a.x = x; a.y = y; a.mode = 'chase'; a.resp = 1e9; return a; }
  };
};
function phaseFor(def: BossDef, frac: number) { let p = 0; def.phases.forEach((ph, i) => { if (frac <= ph.hpBelow) p = i; }); return p; }
/** Place the decal(s) of an attack and schedule its resolution. Host: also runs `then` and broadcasts. */
function spawnTele(e: Enemy, id: string, x: number, y: number, ang: number, host: boolean) {
  const def = BOSSES[e.type], A = def.attacks[id]; if (!A) return;
  const t = A.tele, n = t.n || 1;
  sfx(180, 0.25, 'sawtooth', 0.04, 120);
  for (let i = 0; i < n; i++) {
    const ox = i ? x + rnd(-1, 1) * (t.spread || 3) * T : x, oy = i ? y + rnd(-1, 1) * (t.spread || 3) * T : y, s: ShapeSpec = { ...t, ang };
    decal(s, ox, oy, t.dur, () => {
      const P = game.P;
      if (P && game.state === 'play' && A.dmg && inShape(s, ox, oy, P.x, P.y)) hurtPlayer(ri(A.dmg[0], A.dmg[1]), ox, oy);
      if (host && i === 0) { if (A.shots) spawnEShot(A.shots.kind, e.x, e.y, ang, A.shots.n, true); if (A.then) A.then(ctxOf(e), { x: ox, y: oy, ang }); emit('boss:hit', e.type, id); }
    });
  }
}
function startAttack(e: Enemy, id: string) {
  const def = BOSSES[e.type], A = def.attacks[id], B = e.B as any; if (!A) return;
  const tg = ctxOf(e).target(), at = A.tele.at || 'target';
  let x = e.x, y = e.y; const ang = Math.atan2(tg.y - e.y, tg.x - e.x);
  if (at === 'target') { x = tg.x; y = tg.y; }
  else if (at === 'random' && e.arena) { x = rnd(e.arena.x0 + T, e.arena.x1 - T); y = rnd(e.arena.y0 + T, e.arena.y1 - T); }
  else if (at === 'ahead') { x = e.x + Math.cos(ang) * 2 * T; y = e.y + Math.sin(ang) * 2 * T; }
  B.cur = id; B.t = 0;
  spawnTele(e, id, x, y, A.tele.aim === false ? 0 : ang, true);
  netSend('bt', { rg: game.R.id, i: e.i, a: id, x: Math.round(x), y: Math.round(y), g: Math.round(ang * 100) });
  emit('boss:attack', e.type, id);
}
onNet('bt', (_f, p) => {
  if (!p || !game.R || p.rg !== game.R.id || coop.host()) return;
  const e = game.enemies[p.i | 0]; if (!e || !BOSSES[e.type]) return;
  spawnTele(e, String(p.a), +p.x || 0, +p.y || 0, (+p.g || 0) / 100, false);
});

/** Register a boss: telegraphed attacks per phase; installs the AI for this enemy id (def.ai = id). */
export function defBoss(id: string, d: BossDef): BossDef {
  BOSSES[id] = d;
  const ed: EnemyDef = ENEMIES.get(id); ed.boss = true; ed.phaseMarks = d.phases.map(p => p.hpBelow).filter(f => f < 1);
  defAI(ed.ai, {
    onSpawn: e => { e.B = null; },
    chase(e, c) {
      const b = ctxOf(e), B = e.B as any, ph = phaseFor(d, e.hp / e.max);
      if (ph !== B.phase) { B.phase = ph; b.phase = ph; B.i = 0; e.phaseName = d.phases[ph].name || ''; const pd = d.phases[ph]; if (pd.onEnter) pd.onEnter(b); emit('boss:phase', id, ph); netSend('bp', { rg: game.R.id, i: e.i, p: ph }); }
      const P = d.phases[ph], A = B.cur ? d.attacks[B.cur] : null;
      B.t += c.dt;
      if (A) { if (B.t >= A.tele.dur) { B.cur = null; B.cd = A.recover === undefined ? 1 : A.recover; } }
      else { B.cd -= c.dt; if (B.cd <= 0 && P.attacks.length) { const k = P.order === 'random' ? P.attacks[Math.floor(Math.random() * P.attacks.length)] : P.attacks[B.i++ % P.attacks.length]; startAttack(e, k); } }
      for (const [gi, gm] of (d.gimmicks || []).entries()) { if (gm.phases && !gm.phases.includes(ph)) continue; B.gT[gi] = (B.gT[gi] || 0) + c.dt; if (B.gT[gi] >= gm.every) { B.gT[gi] = 0; gm.run(b); } }
      if (A && !A.move) { c.vx = 0; c.vy = 0; return; }
      if (typeof d.move === 'function') { d.move(b, c); return; }
      if (d.move === 'still') return;
      const sp = c.def.speed * (P.speed || 1); c.vx = Math.cos(c.a) * sp; c.vy = Math.sin(c.a) * sp;
    }
  });
  return d;
}
onNet('bp', (_f, p) => { if (!p || !game.R || p.rg !== game.R.id || coop.host()) return; const e = game.enemies[p.i | 0]; if (!e || !BOSSES[e.type]) return; const d = BOSSES[e.type]; e.phaseName = (d.phases[p.p | 0] || {}).name || ''; emit('boss:phase', e.type, p.p | 0); });
mods.enemyImmune.push(e => {
  const d = BOSSES[e.type]; if (!d || !e.B) return null;
  const B = e.B as any, ph = d.phases[Math.max(0, B.phase)];
  if (ph && ph.immune) return 'immuun'; if (d.vulnerable && !d.vulnerable(ctxOf(e))) return 'immuun';
  return null;
});

// ---------- spawn presence: when / pool ----------
let presT = 0;
function presence() {
  if (!coop.host()) return;
  for (const e of game.enemies) {
    const s = game.R.spawns[e.i]; if (!s) continue;
    if (s.pool && e.pool === undefined) { e.pool = true; e.dead = true; e.resp = 1e9; }
    if (!s.when) continue;
    const want = cond(s.when);
    if (!want && !e.dormant) { e.dormant = true; if (!e.dead) { e.dead = true; } e.resp = 1e9; }
    else if (want && e.dormant) { e.dormant = false; e.resp = rnd(1, 4); }
  }
}
defSystem({
  id: 'boss', order: 40,
  always(dt) {
    tickDecals(dt);
    const here = coop.here();
    for (const e of game.enemies) {
      const d = BOSSES[e.type]; if (!d) continue;
      if (d.contact === false) e.noContact = true;
      const want = Math.round(e.def.hp * (here ? d.coopHp || 1.6 : 1));
      if (e.max !== want) { e.hp = e.hp * want / e.max; e.max = want; }
    }
    presT -= dt; if (presT <= 0) { presT = 0.5; presence(); }
  }
});
on('region:enter', () => { presT = 0; });
