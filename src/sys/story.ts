/* Quest/dialogue extras: condition terms for quests, clue journal (+ 'clue' objects and objectives), collections,
   escort/follower NPCs, timed objectives and clock-window objectives, auto turn-in, endings with epilogue cards
   (any number; the design uses three), waystones (teleport menu) and minimap fog of war. */
import { T, wrapText } from '../core/util';
import { emit, on } from '../core/events';
import { sfx } from '../core/audio';
import { game, setState } from '../state';
import { NPCS, MODELS, defObject, defTab } from '../registry';
import type { FlagVal, TabArea, View } from '../types';
import { qState, activeQuests, objOn, objProg, completeQuest, dialog, setFlag, OBJ_KINDS } from '../quests';
import { count, floatText } from '../entities';
import { travel } from '../world';
import { r3 } from '../render/render3d';
import { log, toast, ui } from '../ui/ui';
import { mouse } from '../core/input';
import { cond, defCondTerm } from './cond';
import { defSystem, mods } from './hooks';
import { sys } from './state';
import { isLit } from './light';

defCondTerm('q', id => qState(id) === 'done');
defCondTerm('qa', id => qState(id) === 'active');
defCondTerm('qs', id => !!qState(id));
defCondTerm('ending', id => sys().ending === id);

// ---------- clues ----------
export interface ClueDef { id: string; name: string; text: string; group?: string }
export const CLUES: Record<string, ClueDef> = {};
export const CLUE_ORDER: string[] = [];
export function defClue(d: ClueDef) { if (!CLUES[d.id]) CLUE_ORDER.push(d.id); CLUES[d.id] = d; return d; }
export const hasClue = (id: string) => !!sys().clues[id];
/** Record a clue in the journal (objectives clue:<id>, clue:any, clue:#group). */
export function addClue(id: string) {
  if (hasClue(id)) return false;
  sys().clues[id] = 1; count('clue:' + id);
  log('Aanwijzing: ' + (CLUES[id] ? CLUES[id].name : id) + ' (dagboek).'); sfx(784, 0.12, 'sine', 0.05); emit('clue', id); return true;
}
defCondTerm('clue', hasClue);
on('unlock:clue', (id: string) => addClue(id));
OBJ_KINDS.clue = (_q, _o, arg) => {
  const got = Object.keys(sys().clues);
  if (arg === 'any') return got.length;
  if (arg.startsWith('#')) return got.filter(c => CLUES[c] && CLUES[c].group === arg.slice(1)).length;
  return hasClue(arg) ? 1e9 : 0;
};
/** Inspectable clue spot: {clue, lines?, lit: true = only visible/usable in light}. */
defObject('clue', {
  model: 'clue', solid: false, high: false, blocksShots: false,
  canTarget: o => !hasClue(o.clue) && (!o.lit || isLit((o.c + 0.5) * T, (o.r + 0.5) * T)),
  interact(o) { const c = CLUES[o.clue]; dialog(c ? c.name : 'Aanwijzing', o.lines || [c ? c.text : '...'], () => addClue(o.clue)); },
  prompt: o => '[E] ' + (o.verb || 'Onderzoeken')
});
defTab({
  id: 'dagboek', name: 'DAGBOEK', order: 35,
  draw(a: TabArea) {
    const got = CLUE_ORDER.filter(hasClue); let y = a.y + 8, grp = '';
    if (!got.length) { ui.txt('Nog geen aanwijzingen.', a.x, y, 7, '#a9a3c0', 'left'); return; }
    for (const id of got) {
      const c = CLUES[id];
      if ((c.group || '') !== grp) { grp = c.group || ''; if (grp) { ui.txt(grp, a.x, y, 7, '#f2c94c', 'left'); y += 15; } }
      ui.txt('- ' + c.name, a.x, y, 7, '#fff', 'left');
      if (mouse.x >= a.x && mouse.x < a.x + ui.PW && Math.abs(mouse.y - y) < 7) ui.tip = c.text;
      y += 14; if (y > a.y + a.h - 70) break;
    }
    wrapText(ui.tip || 'Wijs een aanwijzing aan.', 28).slice(0, 4).forEach((l: string, j: number) => ui.txt(l, a.x, a.y + a.h - 62 + j * 13, 6, '#cfc8e0', 'left'));
  }
});

// ---------- collections ----------
export const COLLECTIONS: Record<string, string[]> = {};
/** Collection set for collect:<id> objectives: counts distinct items owned (bag, bank, Sleutelring). */
export function defCollection(id: string, items: string[]) { COLLECTIONS[id] = items; }
const owned = (it: string) => (game.S.inv[it] || 0) + (game.S.bank[it] || 0) + ((game.S.ring && game.S.ring[it]) || 0);
OBJ_KINDS.collect = (_q, _o, arg) => (COLLECTIONS[arg] || []).filter(it => owned(it) > 0).length;

// ---------- timed / windowed objectives, auto turn-in ----------
mods.count.push((k, n) => {
  for (const q of activeQuests()) for (const o of q.obj) {
    if (o.k !== k || !(o.when || o.t) || !objOn(o) || (o.when && !cond(o.when))) continue;
    const st = game.S.q[q.id], p = st.p || (st.p = {}); p[k] = (p[k] || 0) + n;
  }
});
ui.objSuffix = (q: { id: string }, o: { k: string; n: number; t?: number; when?: string }) => {
  const st = game.S.q[q.id];
  if (o.t && st && st.tm && st.tm[o.k] !== undefined) return ' (' + Math.max(0, Math.ceil(st.tm[o.k] - game.S.time)) + ' s)';
  if (o.when && !cond(o.when)) return ' (niet nu)';
  return '';
};
let qT = 0;
defSystem({
  id: 'questx', order: 60,
  always(dt) {
    qT -= dt; if (qT > 0) return; qT = 0.25;
    const S = game.S;
    for (const q of activeQuests()) {
      const st = S.q[q.id];
      for (const o of q.obj) {
        if (!o.t || !objOn(o)) continue;
        const tm = st.tm || (st.tm = {});
        if (objProg(q, o) >= o.n) { delete tm[o.k]; continue; }
        if (tm[o.k] === undefined) tm[o.k] = S.time + o.t;
        else if (S.time > tm[o.k]) { const p = st.p || (st.p = {}); p[o.k] = 0; tm[o.k] = S.time + o.t; log('Te laat: ' + o.l + '. Probeer opnieuw.'); sfx(140, 0.3, 'sawtooth', 0.04, -60); if (q.onFail) q.onFail(q, o); emit('quest:fail', q.id, o.k); }
      }
      if (q.turnin === 'auto' && q.obj.every(o => !objOn(o) || objProg(q, o) >= o.n)) { const giver = NPCS.has(q.giver) ? NPCS.get(q.giver).name : q.name; if (q.outro.length) dialog(giver, q.outro, () => completeQuest(q)); else completeQuest(q); return; }
    }
  }
});

// ---------- escort / follower ----------
export interface EscortSpec { npc: string; hp?: number; speed?: number; to?: { region: string; x: number; y: number; r?: number }; follow?: number; onArrive?(): void; onFail?(): void; label?: string }
interface Follower { s: EscortSpec; x: number; y: number; hp: number; max: number; hurtT: number; v: View | null; region: string }
let fol: Follower | null = null;
/** Start an NPC that follows the player (enemies target it). Arrival raises escort:<npc>@<region>/<x>,<y>. */
export function startEscort(s: EscortSpec) {
  stopEscort(); const P = game.P;
  fol = { s, x: P.x - T, y: P.y, hp: s.hp || 40, max: s.hp || 40, hurtT: 0, v: null, region: game.R.id };
  buildFollower(); hideHome(true); emit('escort:start', s.npc);
}
export function stopEscort() { if (!fol) return; if (fol.v) r3.dropView(fol.v); hideHome(false); fol = null; }
export const escort = () => fol;
function hideHome(h: boolean) { if (!fol) return; const R = game.R; for (let r = 0; r < R.h; r++) for (let c = 0; c < R.w; c++) { const o = R.obj[r][c]; if (o && o.k === 'npc' && o.id === fol.s.npc) { o.hidden = h; if (o._v) o._v.root.visible = !h; } } }
function buildFollower() { if (!fol || !r3.ok) return; const n = NPCS.get(fol.s.npc), md = MODELS[n.model]; if (!md || !md.build) return; fol.v = md.build(n, {}); r3.world3().add(fol.v!.root); }
mods.targets.push(() => fol && fol.hp > 0 && fol.region === game.R.id ? [{ x: fol.x, y: fol.y }] : []);
on('region:enter', () => { if (!fol) return; const P = game.P; fol.region = game.R.id; fol.x = P.x - 20; fol.y = P.y; fol.v = null; buildFollower(); hideHome(true); });
defSystem({
  id: 'escort', order: 55,
  always(dt) {
    if (!fol) return;
    const P = game.P, f = fol, d = Math.hypot(P.x - f.x, P.y - f.y), want = (f.s.follow || 1.5) * T, sp = f.s.speed || 170;
    if (d > 12 * T) { f.x = P.x - 20; f.y = P.y; }
    else if (d > want) { const k = Math.min(1, sp * dt / d); f.x += (P.x - f.x) * k; f.y += (P.y - f.y) * k; }
    f.hurtT -= dt;
    if (f.hurtT <= 0) for (const e of game.enemies) if (!e.dead && !e.inert && e.mode === 'chase' && Math.hypot(e.x - f.x, e.y - f.y) < e.r + 14) { const dm = Math.round(e.def.dmg[0] + Math.random() * (e.def.dmg[1] - e.def.dmg[0])); f.hp -= dm; f.hurtT = 0.7; floatText(f.x, f.y, '-' + dm, '#ff9a8a', 2.2); break; }
    if (f.hp <= 0) { const s = f.s; log((NPCS.get(s.npc).name) + ' is gevallen. De begeleiding is mislukt.'); stopEscort(); if (s.onFail) s.onFail(); emit('escort:fail', s.npc); return; }
    const to = f.s.to;
    if (to && to.region === game.R.id && Math.hypot(f.x - (to.x + 0.5) * T, f.y - (to.y + 0.5) * T) < (to.r || 1.5) * T) {
      const s = f.s; count('escort:' + s.npc + '@' + to.region + '/' + to.x + ',' + to.y); stopEscort(); if (s.onArrive) s.onArrive(); emit('escort:done', s.npc);
    }
  }
});
mods.render.push(dt => { if (!fol || !fol.v) return; const v = fol.v, P = game.P; v.root.position.set(fol.x / 24, 0, fol.y / 24); v.root.rotation.y = Math.PI / 2 - Math.atan2(P.y - fol.y, P.x - fol.x); r3.animHuman(v, Math.hypot(P.x - fol.x, P.y - fol.y) > (fol.s.follow || 1.5) * T ? 120 : 0, dt); });
mods.overlay.push(g => {
  if (!fol || !fol.v) return; const p = r3.proj(fol.x, fol.y, 2.45); if (!p) return;
  ui.txt(fol.s.label || NPCS.get(fol.s.npc).name, p.x, p.y - 8, 7, '#ffe08a');
  g.fillStyle = 'rgba(10,9,14,.8)'; g.fillRect(p.x - 20, p.y + 1, 40, 6); g.fillStyle = '#6fe07a'; g.fillRect(p.x - 19, p.y + 2, 38 * Math.max(0, fol.hp) / fol.max, 4);
});

// ---------- endings ----------
export interface EndingDef { id: string; title: string; flags?: Record<string, FlagVal>; cards: { when?: string; text: string }[]; sub?: string }
export const ENDINGS: Record<string, EndingDef> = {};
/** An ending: title + epilogue cards (each card shown when its `when` holds). Play with quest rew.ending or playEnding(id). */
export function defEnding(d: EndingDef) { ENDINGS[d.id] = d; return d; }
let cards: string[] = [], cardI = 0, cardTitle = '';
export function playEnding(id: string) {
  const d = ENDINGS[id]; if (!d) { console.error('unknown ending ' + id); return; }
  sys().ending = id; if (d.flags) for (const f in d.flags) setFlag(f, d.flags[f]);
  cards = d.cards.filter(c => cond(c.when)).map(c => c.text); cardI = -1; cardTitle = d.title;
  game.S.won = true; ui.winDraw = drawCards; ui.winClick = nextCard; setState('win'); emit('ending:start', id);
}
on('ending', (id: string) => playEnding(id));
function nextCard(): boolean { cardI++; sfx(440, 0.05, 'square', 0.03); if (cardI < cards.length) return true; ui.winDraw = null; ui.winClick = null; emit('ending:done', sys().ending); return false; }
function drawCards(g: CanvasRenderingContext2D) {
  g.fillStyle = 'rgba(8,7,12,.9)'; g.fillRect(0, 0, 960, 528);
  if (cardI < 0) { ui.txt(cardTitle, 480, 220, 30, '#f2d27c'); ui.txt('klik om verder te gaan', 480, 300, 8, '#bdb7c8'); return; }
  wrapText(cards[cardI] || '', 70).forEach((l: string, j: number) => ui.txt(l, 480, 230 + j * 26, 11, '#fff'));
  ui.txt((cardI + 1) + ' / ' + cards.length, 480, 420, 7, '#8a84a0');
}

// ---------- waystones ----------
/** Waystone {name}: touching it remembers it; E opens a travel menu of all known waystones. */
defObject('waystone', {
  model: 'waystone', minimap: '#8fe3ff',
  interact(o) {
    const ws = (sys().ws || (sys().ws = {})) as Record<string, { region: string; x: number; y: number; name: string }>, key = game.R.id + '/' + (o.name || o.c + ',' + o.r);
    if (!ws[key]) { ws[key] = { region: game.R.id, x: o.c + 0.5, y: o.r + 1.5, name: o.name || game.R.def.name }; toast('WEGSTEEN: ' + ws[key].name.toUpperCase(), 2.5); }
    const rows = Object.keys(ws).filter(k => k !== key).map(k => ({ k, label: ws[k].name, right: ws[k].region }));
    if (!rows.length) { log('Vind meer wegstenen om te reizen.'); return; }
    ui.openList({ title: 'WEGSTENEN', rows, onPick: (row: { k: string }) => { const w = ws[row.k]; ui.closeWindow(); travel(w.region, { x: w.x * T, y: w.y * T }); } });
  },
  prompt: () => '[E] Wegsteen'
});

// ---------- minimap fog of war ----------
const CH = 4;
function seenOf(): string { const R = game.R, s = sys().seen, n = Math.ceil(R.w / CH) * Math.ceil(R.h / CH); let v = s[R.id] || ''; if (v.length !== n) v = s[R.id] = '0'.repeat(n); return v; }
let fogT = 0;
defSystem({
  id: 'fog', order: 70,
  always(dt) {
    const R = game.R; if (!R.def.fogOfWar || cond(R.def.fogOfWar)) return;
    fogT -= dt; if (fogT > 0) return; fogT = 0.5;
    const P = game.P, cw = Math.ceil(R.w / CH), v = seenOf().split(''), pc = Math.floor(P.x / T / CH), pr = Math.floor(P.y / T / CH);
    for (let r = pr - 2; r <= pr + 2; r++) for (let c = pc - 2; c <= pc + 2; c++) if (c >= 0 && r >= 0 && c < cw && r * cw + c < v.length) v[r * cw + c] = '1';
    sys().seen[R.id] = v.join('');
  }
});
mods.minimap.push((g, mx, my, sx, sy) => {
  const R = game.R; if (!R.def.fogOfWar || cond(R.def.fogOfWar)) return;
  const v = seenOf(), cw = Math.ceil(R.w / CH); g.fillStyle = '#0b0a10';
  for (let i = 0; i < v.length; i++) if (v[i] !== '1') g.fillRect(mx + (i % cw) * CH * T * sx, my + Math.floor(i / cw) * CH * T * sy, CH * T * sx + 1, CH * T * sy + 1);
});

