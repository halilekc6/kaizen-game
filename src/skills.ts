/* XP/levels, gathering, stations/crafting, resource depletion. */
import { rnd, ri, T } from './core/util';
import { emit } from './core/events';
import { sfx } from './core/audio';
import { game } from './state';
import { SKILLS, RESOURCES, STATIONS, OBJECTS, TIERS, hooks } from './registry';
import type { MapObj, RecipeDef, Action, SfxArgs } from './types';
import { cls, maxHP, floatText, burst, count } from './entities';
import { econ } from './econ/economy';
import { ui, log } from './ui/ui';
import { save } from './save/save';

/** RuneScape-like XP table: XPT[l] = total xp needed for level l (1..99). */
export const XPT: number[] = [0, 0];
for (let l = 2; l <= 99; l++) XPT[l] = XPT[l - 1] + Math.round(80 * Math.pow(1.13, l - 2));
/** Level for a total xp amount (pure). */
export function levelFor(xp: number): number { let l = 1; while (l < 99 && xp >= XPT[l + 1]) l++; return l; }
export const lvl = (s: string) => levelFor(game.S.xp[s] || 0);
/** Level that gates wearing gear of a slot: armour = Verdediging, weapons = best of Aanval/Boog/Magie. */
export const gearReqLvl = (slot: string) => slot === 'arm' ? lvl('def') : Math.max(lvl('aanval'), lvl('boog'), lvl('magie'));

export function addXP(sk: string, amt: number) {
  const S = game.S, P = game.P;
  if (amt <= 0) return;
  if (cls().fav === sk) amt = Math.round(amt * 1.25);
  const b = lvl(sk), hb = maxHP(), name = SKILLS.get(sk).name;
  S.xp[sk] = (S.xp[sk] || 0) + amt;
  floatText(P.x, P.y, '+' + amt + ' ' + name, '#ffe08a', 2.5 + (game.floats.length % 3) * 0.35);
  const a = lvl(sk);
  if (a > b) {
    ui.lvlBanner = { s: name.toUpperCase() + ' LEVEL ' + a, t: 3 }; log(name + ' is nu level ' + a + '.');
    sfx(523, 0.12, 'square', 0.05); sfx(659, 0.12, 'square', 0.05, 0, 0.12); sfx(784, 0.25, 'square', 0.05, 0, 0.24);
    if (sk === 'def') P.hp += maxHP() - hb;
    emit('level', sk, a);
  }
  emit('xp', sk, amt);
}

/** Feedback per gathering tool (these are also the tools a hero model can hold). */
export const TOOLS: Record<string, { sfx: SfxArgs; burst: string; h: number }> = {
  axe: { sfx: [180, 0.06, 'triangle', 0.04, -60], burst: '#a8743a', h: 0.8 },
  pick: { sfx: [900, 0.06, 'square', 0.04, -60], burst: '#a8a4a0', h: 0.8 },
  rod: { sfx: [400, 0.06, 'triangle', 0.04, -200], burst: '#bfe4ff', h: 0 }
};

/** Closest E-target within 2 tiles (object kinds with interact, passing canTarget). */
export function findNear() {
  const P = game.P, R = game.R, pc = Math.floor(P.x / T), pr = Math.floor(P.y / T);
  let best: { o: MapObj; c: number; r: number } | null = null, bd = 72;
  for (let r = pr - 2; r <= pr + 2; r++) for (let c = pc - 2; c <= pc + 2; c++) {
    if (r < 0 || c < 0 || r >= R.h || c >= R.w) continue;
    const o = R.obj[r][c]; if (!o || (o.hidden && !o.knock)) continue;
    const d = OBJECTS.get(o.k);
    if (!d.interact || (d.canTarget && !d.canTarget(o))) continue;
    const dd = Math.hypot((c + 0.5) * T - P.x, (r + 0.5) * T - P.y);
    if (dd < bd) { bd = dd; best = { o, c, r }; }
  }
  return best;
}
export function interact() {
  const n = game.near; if (!n) return;
  OBJECTS.get(n.o.k).interact!(n.o, { c: n.c, r: n.r });
}
export function startGather(o: MapObj, at: { c: number; r: number }) {
  const P = game.P, res = RESOURCES.get(o.k);
  if (lvl(res.skill) < res.req) { log('Ge hebt ' + SKILLS.get(res.skill).name + ' ' + res.req + ' nodig voor ' + res.name.toLowerCase() + '.'); sfx(120, 0.1, 'square', 0.03); return; }
  P.action = { kind: 'gather', o, c: at.c, r: at.r, t: 0, dur: 1.2 };
  P.aim = Math.atan2((at.r + 0.5) * T - P.y, (at.c + 0.5) * T - P.x);
}
/** Tool shown in hand for an action: gathering tool, 'craft', or ''. */
export const actionTool = (A: Action | null) => A ? (A.kind === 'gather' ? RESOURCES.get(A.o!.k).tool : 'craft') : '';

export function canCraft(rec: RecipeDef) {
  const S = game.S;
  if (lvl(rec.skill) < rec.req) return false;
  if (rec.gear && S.gear[rec.gear[0]] >= rec.gear[1]) return false;
  if (rec.gear && gearReqLvl(rec.gear[0]) < (TIERS[rec.gear[1]] && TIERS[rec.gear[1]].req || 1)) return false;
  for (const it in rec.in) if ((S.inv[it] || 0) < rec.in[it]) return false;
  return true;
}
export function startCraft(rec: RecipeDef) {
  const S = game.S;
  if (rec.gear && S.gear[rec.gear[0]] >= rec.gear[1]) { log('Dat hebt ge al.'); return; }
  if (lvl(rec.skill) < rec.req) { log('Ge hebt ' + SKILLS.get(rec.skill).name + ' ' + rec.req + ' nodig.'); sfx(120, 0.1, 'square', 0.03); return; }
  const tq = rec.gear && TIERS[rec.gear[1]] && TIERS[rec.gear[1]].req || 1;
  if (rec.gear && gearReqLvl(rec.gear[0]) < tq) { log('Om dit te dragen hebt ge ' + (rec.gear[0] === 'arm' ? 'Verdediging' : 'Aanval, Boog of Magie') + ' ' + tq + ' nodig.'); sfx(120, 0.1, 'square', 0.03); return; }
  if (!canCraft(rec)) { log('Ge hebt niet genoeg materiaal.'); sfx(120, 0.1, 'square', 0.03); return; }
  game.P.action = { kind: 'craft', rec, t: 0, dur: 1.3 };
}
export function openStation(id: string) { game.P.action = null; ui.openStation(id); sfx(440, 0.05, 'square', 0.03); }

export function updAction(dt: number) {
  const P = game.P, S = game.S, A = P.action; if (!A) return;
  A.t += dt; if (A.t < A.dur) return;
  A.t = 0;
  if (A.kind === 'gather') {
    const o = A.o!, res = RESOURCES.get(o.k), L = lvl(res.skill), tool = TOOLS[res.tool] || TOOLS.axe;
    if (o.dep > 0) { P.action = null; return; }
    sfx(...tool.sfx);
    burst((A.c! + 0.5) * T, (A.r! + 0.5) * T, tool.burst, 4, 70, tool.h);
    if (Math.random() < Math.min(0.95, 0.42 + 0.035 * (L - res.req))) {
      econ.addItem(res.item, 1, 'gather'); count('get:' + res.item); addXP(res.skill, res.xp);
      emit('gather', res.id, res.item);
      if (res.n) {
        o.left--;
        if (o.left <= 0) { o.dep = (res.resp || 15) * rnd(0.8, 1.2); game.R.depl.push(o); P.action = null; if (res.empty) log(res.empty); }
      }
    }
  } else {
    const rec = A.rec!, st = STATIONS.get(rec.station);
    if (!canCraft(rec)) { P.action = null; return; }
    for (const it in rec.in) econ.removeItem(it, rec.in[it], 'craft');
    if (rec.burn && Math.random() < Math.max(0.03, 0.36 - 0.035 * (lvl(rec.skill) - rec.req))) {
      log('Verbrand.'); sfx(140, 0.15, 'sawtooth', 0.04, -60);
    } else {
      if (rec.out) for (const it in rec.out) econ.addItem(it, rec.out[it], 'craft');
      if (rec.gear) { S.gear[rec.gear[0]] = rec.gear[1]; log('Gesmeed: ' + rec.name + '.'); ui.banner = { s: rec.name.toUpperCase(), t: 2.5 }; }
      count('make:' + rec.id); addXP(rec.skill, rec.xp);
      sfx(...(st.sfx || [520, 0.08, 'square', 0.04, 150] as SfxArgs));
      emit('craft', rec.id);
    }
    if (rec.gear || !canCraft(rec)) { P.action = null; if (rec.gear) save(); }
  }
}

/** Regrow depleted nodes of the current region. */
export function tickDepletion(dt: number) {
  const R = game.R;
  for (const o of R.depl) { o.dep -= dt; if (o.dep <= 0) { o.dep = 0; const n = RESOURCES.get(o.k).n!; o.left = ri(n[0], n[1]); } }
  R.depl = R.depl.filter(o => o.dep > 0);
}

hooks.startGather = startGather;
hooks.openStation = openStation;
hooks.lvl = lvl;
