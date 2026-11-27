/* Quest engine: objectives, markers, talk flow, rewards; story flags; dialogue entry point. */
import { T } from './core/util';
import { emit } from './core/events';
import { sfx } from './core/audio';
import { game, setState } from './state';
import { QUESTS, NPCS, ITEMS } from './registry';
import type { QuestDef, Objective, DialogLine, FlagVal, MapObj } from './types';
import { addXP } from './skills';
import { count } from './entities';
import { econ } from './econ/economy';
import { ui, log, closeWindow } from './ui/ui';
import { save } from './save/save';
import { cond } from './sys/cond';
import { mods, firstNonNull } from './sys/hooks';

/** Extra objective kinds: OBJ_KINDS[type](quest, objective, arg) -> absolute progress 0..n. */
export const OBJ_KINDS: Record<string, (q: QuestDef, o: Objective, arg: string) => number> = {};

export const flag = (name: string) => !!(game.S && game.S.flags && game.S.flags[name]);
/** Set (or with false/null clear) a story flag. Emits 'flag'. */
export function setFlag(name: string, v: FlagVal | null = true) {
  const F = game.S.flags;
  if (v === false || v === null) { if (!(name in F)) return; delete F[name]; }
  else { if (F[name] === v) return; F[name] = v; }
  emit('flag', name, v);
}

const split = (k: string): [string, string] => { const i = k.indexOf(':'); return [k.slice(0, i), k.slice(i + 1)]; };
/** Objective progress 0..o.n. gear: and flag: are absolute; all other types count since the quest was accepted. */
export function objProg(q: QuestDef, o: Objective): number {
  const S = game.S, [type, arg] = split(o.k);
  if (type === 'gear') return Math.min(o.n, S.gear[arg] || 0);
  if (type === 'flag') return flag(arg) ? o.n : 0;
  if (type === 'cond') return cond(arg) ? o.n : 0;
  if (type === 'choice') return S.flags[arg] !== undefined ? o.n : 0;
  if (OBJ_KINDS[type]) return Math.min(o.n, OBJ_KINDS[type](q, o, arg));
  const st = S.q[q.id];
  if (o.when || o.t) return Math.min(o.n, (st && st.p && st.p[o.k]) || 0);
  return Math.min(o.n, (S.cnt[o.k] || 0) - ((st && st.snap && st.snap[o.k]) || 0));
}
export const questList = () => QUESTS.list();
export const qState = (id: string) => game.S.q[id] && game.S.q[id].s;
export const qActive = (q: QuestDef) => qState(q.id) === 'active';
/** Objectives that currently exist (their `if` holds). */
export const objOn = (o: Objective) => !o.if || cond(o.if);
export const qDone = (q: QuestDef) => q.obj.every(o => !objOn(o) || objProg(q, o) >= o.n);
export const qAvail = (q: QuestDef) => !game.S.q[q.id] && q.pre.every(p => QUESTS.has(p) ? qState(p) === 'done' : cond(p)) && (!q.cond || !!q.cond(game.S)) && mods.questAvail.every(f => f(q.id));
/** NPC that takes the hand-in (turnin npc id, default the giver). */
export const turninNpc = (q: QuestDef) => q.turnin && q.turnin !== 'giver' && q.turnin !== 'auto' ? q.turnin : q.giver;
export const activeQuests = () => questList().filter(qActive);

/** Talk objective of an active quest that targets this npc and is not complete. */
function talkObjective(npcId: string): Objective | null {
  for (const q of activeQuests()) for (const o of q.obj) if (o.k === 'talk:' + npcId && objOn(o) && objProg(q, o) < o.n) return Object.assign({}, o, { say: (q.talk && q.talk[npcId]) || o.say });
  return null;
}
/** '?' a quest can be handed in, '!' a quest is available or the npc is a talk target, '' otherwise. */
export function questMark(id: string): '' | '!' | '?' {
  const Q = questList();
  if (Q.some(q => turninNpc(q) === id && q.turnin !== 'auto' && qActive(q) && qDone(q))) return '?';
  if (Q.some(q => q.giver === id && qAvail(q))) return '!';
  if (talkObjective(id)) return '!';
  return '';
}

export function startQuest(q: QuestDef) {
  const S = game.S, snap: Record<string, number> = {};
  for (const o of q.obj) snap[o.k] = S.cnt[o.k] || 0;
  S.q[q.id] = { s: 'active', snap };
  log('Nieuwe quest: ' + q.name + '.'); ui.tab = 'quests'; sfx(587, 0.15, 'square', 0.05);
  if (q.onStart) q.onStart(q);
  emit('quest:start', q.id);
  save();
}
export function completeQuest(q: QuestDef) {
  const S = game.S, rw = q.rew;
  S.q[q.id].s = 'done';
  for (const sk in rw.xp) addXP(sk, rw.xp[sk]);
  if (rw.items) for (const it in rw.items) { econ.addItem(it, rw.items[it], 'quest'); log('Ge krijgt ' + rw.items[it] + 'x ' + ITEMS.get(it).name + '.'); }
  if (rw.gold) { econ.addGold(rw.gold, 'quest'); log('Ge krijgt ' + rw.gold + ' goud.'); }
  if (rw.flags) for (const f in rw.flags) setFlag(f, rw.flags[f]);
  if (rw.unlocks) for (const r of rw.unlocks) { S.unlocked[r] = true; emit('unlock', r); }
  if (rw.unlock) for (const u of rw.unlock) {
    const [kind, arg] = split(u);
    if (kind === 'region') { S.unlocked[arg] = true; emit('unlock', arg); }
    else if (kind === 'flag') { const i = arg.indexOf('='); setFlag(i < 0 ? arg : arg.slice(0, i), i < 0 ? true : parseVal(arg.slice(i + 1))); }
    else emit('unlock:' + kind, arg);
  }
  log('Quest voltooid: ' + q.name + '.'); sfx(659, 0.12, 'square', 0.05); sfx(880, 0.3, 'square', 0.05, 0, 0.12);
  if (q.onDone) q.onDone(q);
  emit('quest:done', q.id);
  if (rw.ending) emit('ending', rw.ending);
  else if (rw.win) { S.won = true; setState('win'); }
  save();
}

/** Talk order: hand in > talk objective > busy line > offer new quest > idle (then shop/bank if the npc has one). */
export function talk(id: string) {
  const npc = NPCS.get(id), Q = questList();
  if (mods.talk.some(f => f(id))) return;
  deliverTo(id);
  let q = Q.find(q => turninNpc(q) === id && q.turnin !== 'auto' && qActive(q) && qDone(q));
  if (q) { const qq = q; dialog(npc.name, q.outro, () => completeQuest(qq)); return; }
  const to = talkObjective(id);
  if (to) { dialog(npc.name, to.say || [npc.idle], () => count(to.k)); return; }
  q = Q.find(q => q.giver === id && qActive(q));
  if (q) { dialog(npc.name, [q.busy || npc.idle]); return; }
  q = Q.find(q => q.giver === id && qAvail(q));
  if (q) { const qq = q; dialog(npc.name, q.intro, () => startQuest(qq)); return; }
  const after = npc.shop ? () => ui.openShop(npc.shop!) : npc.bank ? () => ui.openBank() : undefined;
  dialog(npc.name, [firstNonNull(mods.idleLine, id) || npc.idle], after);
}
const parseVal = (v: string): FlagVal => v === 'true' ? true : v === 'false' ? false : v !== '' && !isNaN(+v) ? +v : v;
/** deliver:<item>@<npc>: talking to the npc hands in carried items (removed through econ). */
function deliverTo(npcId: string) {
  for (const q of activeQuests()) for (const o of q.obj) {
    const m = /^deliver:([^@]+)@(.+)$/.exec(o.k); if (!m || m[2] !== npcId || !objOn(o)) continue;
    let need = o.n - objProg(q, o);
    while (need > 0 && econ.removeItem(m[1], 1, 'quest')) { count(o.k); need--; }
  }
}

/** Show a dialogue. onEnd runs after the last line; onCancel when a choice with decline:true is picked. */
export function dialog(name: string, lines: DialogLine[], onEnd?: () => void, onCancel?: () => void) {
  ui.dlg = { name, lines: lines.filter(l => typeof l === 'string' || !l.if || cond(l.if)), i: 0, onEnd: onEnd || null, onCancel: onCancel || null };
  if (!ui.dlg.lines.length) { ui.dlg = null; if (onEnd) onEnd(); return; }
  game.P.action = null; closeWindow(); sfx(440, 0.05, 'square', 0.03);
}

/** reach:<region>@<x>,<y>[,<radius>] ticks when the player stands within radius tiles (default 1.5) of tile (x,y). */
export function checkReach() {
  const P = game.P, R = game.R;
  for (const q of activeQuests()) for (const o of q.obj) {
    if (!o.k.startsWith('reach:') || !objOn(o) || objProg(q, o) >= o.n) continue;
    const m = /^reach:([^@]+)@([\d.]+),([\d.]+)(?:,([\d.]+))?$/.exec(o.k);
    if (!m || m[1] !== R.id) continue;
    const rad = (m[4] ? +m[4] : 1.5) * T;
    if (Math.hypot(P.x - (+m[2] + 0.5) * T, P.y - (+m[3] + 0.5) * T) < rad) count(o.k);
  }
}
/** For objects that accept items: consumes one item and raises use:<item>@<objectKind>. */
export function useItemOn(item: string, o: MapObj): boolean {
  if (!econ.removeItem(item, 1, 'use')) return false;
  count('use:' + item + '@' + o.k);
  emit('object:use', o, item);
  return true;
}
