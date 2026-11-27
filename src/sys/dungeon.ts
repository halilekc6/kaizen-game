/* Dungeon objects + signal wiring (§7.2 #7, #14). Sources (plate, lever, crystal, torch group, rules) set named
   signals of the region; targets (door, gate, chest, any object with `when`) read them through conditions
   ('sig:a & !sig:b'). Object state is saved per object id in S.sys.rs[region] (pushed blocks keep their tile),
   and is host-authoritative in co-op: followers send intents, the region host applies them and broadcasts state.
   Objects: block, plate, lever, door, gate, chest, key, torch, crystal. Rooms (RegionDef.rooms): camera clamp,
   room:enter events, block reset on room exit. */
import { T, clamp } from '../core/util';
import { emit, on } from '../core/events';
import { sfx } from '../core/audio';
import { game } from '../state';
import { OBJECTS, ITEMS, defObject, groundDef } from '../registry';
import type { MapObj, Region } from '../types';
import { setFlag, flag, dialog } from '../quests';
import { count, floatText, burst } from '../entities';
import { econ } from '../econ/economy';
import { log, toast } from '../ui/ui';
import { r3 } from '../render/render3d';
import { cond, defCondTerm, cmpArg, cmp } from './cond';
import { defSystem, mods } from './hooks';
import { regionSys, sys } from './state';
import { onNet, netSend, coop } from './sync';

// ---------- ids, persistence ----------
/** Stable object id: o.id when given (kinds other than npc), else '<kind>@<c>,<r>' of the original tile. */
export const oid = (o: MapObj): string => o.oid || (o.oid = o.k !== 'npc' && o.id ? String(o.id) : o.k + '@' + o.c + ',' + o.r);
const byId = new Map<string, MapObj>();
let tracked: MapObj[] = [], whenObjs: MapObj[] = [];
function index(R: Region) {
  byId.clear(); tracked = []; whenObjs = [];
  for (let r = 0; r < R.h; r++) for (let c = 0; c < R.w; c++) {
    const o = R.obj[r][c]; if (!o) continue;
    const d = OBJECTS.get(o.k);
    if (d.sysPersist || d.hostAuth || d.tick || o.when || o.sig) { byId.set(oid(o), o); tracked.push(o); }
    if (o.when) whenObjs.push(o);
  }
}
export const objById = (id: string) => byId.get(id) || null;
/** Move an object to another tile of the current region grid. */
export function moveObj(o: MapObj, c: number, r: number) {
  const R = game.R; if (R.obj[o.r] && R.obj[o.r][o.c] === o) R.obj[o.r][o.c] = null;
  o.c = c; o.r = r; R.obj[r][c] = o;
}
mods.regionBuilt.push(R => {
  const st = game.S ? regionSys(R.id).o : {};
  const list: MapObj[] = [];
  for (let r = 0; r < R.h; r++) for (let c = 0; c < R.w; c++) { const o = R.obj[r][c]; if (o && OBJECTS.get(o.k).sysPersist) list.push(o); }
  for (const o of list) {
    const id = oid(o); o.c0 = o.c; o.r0 = o.r;
    const v = st[id]; if (!v) continue;
    const { c, r, ...rest } = v as { c?: number; r?: number };
    Object.assign(o, rest);
    const at = typeof c === 'number' && typeof r === 'number' && R.obj[r] ? R.obj[r][c] : undefined;
    if (at !== undefined && (c !== o.c || r !== o.r) && (!at || at.k === 'plate')) { if (at) o.under = at; R.obj[o.r][o.c] = null; o.c = c!; o.r = r!; R.obj[r!][c!] = o; }
  }
});
mods.regionCapture.push(R => {
  if (!game.S) return;
  const st = regionSys(R.id).o;
  for (let r = 0; r < R.h; r++) for (let c = 0; c < R.w; c++) {
    const o = R.obj[r][c]; if (!o) continue; const d = OBJECTS.get(o.k); if (!d.sysPersist) continue;
    const v: Record<string, unknown> = {}; for (const f of d.sysPersist) v[f] = o[f];
    st[oid(o)] = v;
  }
});

// ---------- signals ----------
const R0 = () => game.R ? regionSys(game.R.id) : null;
/** Signal value in the current region. */
export const sig = (name: string) => { const s = R0(); return !!s && !!s.sig[name]; };
/** Set a signal (host side; followers get it from the state broadcast). Emits 'signal' (name, on). */
export function setSig(name: string, v: boolean) {
  const s = R0(); if (!s) return; const old = !!s.sig[name];
  if (v) s.sig[name] = 1; else delete s.sig[name];
  if (old !== v) { emit('signal', name, v); dirtyAll = true; }
}
defCondTerm('sig', sig);
defCondTerm('keys', arg => { const [, op, n] = cmpArg('k' + arg); const s = R0(); return cmp(s ? s.keys : 0, op, n); });
defCondTerm('bigkey', () => { const s = R0(); return !!s && s.big > 0; });

// ---------- host authority ----------
export type ActFn = (o: MapObj, a: string, arg: unknown, peer: string) => void;
const ACTS: Record<string, ActFn> = {};
/** Host-side handler for actions on an object kind. */
export function defAct(kind: string, fn: ActFn) { ACTS[kind] = fn; }
const dirty = new Set<MapObj>(); let dirtyAll = false;
export const markDirty = (o: MapObj) => { dirty.add(o); };
/** Run an object action: directly when I am the region host, else as an intent to the host. */
export function act(o: MapObj, a: string, arg?: unknown) {
  if (coop.host()) { const f = ACTS[o.k] || ACTS['*']; if (f) { f(o, a, arg, 'me'); dirty.add(o); } }
  else netSend('oi', { rg: game.R.id, id: oid(o), a, arg });
}
onNet('oi', (from, p) => {
  if (!p || !game.R || p.rg !== game.R.id || !coop.host()) return;
  const o = byId.get(String(p.id)); if (!o) return; const f = ACTS[o.k] || ACTS['*']; if (!f) return;
  f(o, String(p.a), p.arg, from); dirty.add(o);
});
const stateOf = (o: MapObj) => { const d = OBJECTS.get(o.k), v: Record<string, unknown> = { c: o.c, r: o.r }; for (const f of d.sysPersist || []) v[f] = o[f]; return v; };
function sendState(all: boolean) {
  const s = R0(); if (!s || !game.R) return;
  const list = all ? tracked : [...dirty];
  netSend('os', { rg: game.R.id, o: list.filter(o => OBJECTS.get(o.k).sysPersist).map(o => [oid(o), stateOf(o)]), sig: s.sig, keys: s.keys, big: s.big });
  dirty.clear(); dirtyAll = false;
}
onNet('os', (_f, p) => {
  if (!p || !game.R || p.rg !== game.R.id || coop.host()) return;
  const s = R0()!;
  if (p.sig && typeof p.sig === 'object') { for (const k in s.sig) if (!p.sig[k]) { delete s.sig[k]; emit('signal', k, false); } for (const k in p.sig) if (!s.sig[k]) { s.sig[k] = 1; emit('signal', k, true); } }
  if (typeof p.keys === 'number') s.keys = p.keys; if (typeof p.big === 'number') s.big = p.big;
  for (const [id, v] of Array.isArray(p.o) ? p.o : []) {
    const o = byId.get(String(id)); if (!o || !v) continue;
    const { c, r, ...rest } = v; Object.assign(o, rest);
    if (typeof c === 'number' && typeof r === 'number' && (c !== o.c || r !== o.r) && !(game.R.obj[r] && game.R.obj[r][c] && game.R.obj[r][c] !== o)) { o.fx = o.c; o.fy = o.r; o.mt = 0; moveObj(o, c, r); }
  }
});

// ---------- blocks ----------
const free = (c: number, r: number) => { const R = game.R; if (c < 0 || r < 0 || c >= R.w || r >= R.h) return false; const ob = R.obj[r][c]; if (ob && !(ob.k === 'plate' || (ob.hidden && !ob.knock))) return false; const g = groundDef(R.ground[r][c]); if (g.liquid) return false; for (const f of mods.solid) { const v = f(c, r, false, 'block'); if (v !== null) return !v; } return !coop.playersHere().some(p => Math.floor(p.x / T) === c && Math.floor(p.y / T) === r); };
/** Ice under (c,r)? Freeze regions slide only while frozen (thawedAt is installed by freeze.ts). */
export const slideAt = { test: (c: number, r: number) => !!groundDef(game.R.ground[r][c]).slide };
function pushBlock(o: MapObj, dc: number, dr: number) {
  let c = o.c, r = o.r, n = 0;
  while (free(c + dc, r + dr) && n < 40) { c += dc; r += dr; n++; if (!slideAt.test(c, r) || o.noSlide) break; }
  if (!n) return false;
  o.fx = o.c; o.fy = o.r; o.mt = 0; o.dur = 0.25 * n; moveObj(o, c, r);
  sfx(160, 0.12, 'triangle', 0.04, -40); emit('block:moved', o); return true;
}
defObject('block', { model: 'block', sysPersist: ['c', 'r'], hostAuth: true, minimap: '#8a7a6a', high: false });
defAct('block', (o, a, arg) => {
  if (a === 'push' && Array.isArray(arg)) pushBlock(o, clamp(arg[0] | 0, -1, 1), clamp(arg[1] | 0, -1, 1));
  else if (a === 'pull' && Array.isArray(arg)) pushBlock(o, clamp(arg[0] | 0, -1, 1), clamp(arg[1] | 0, -1, 1));
  else if (a === 'reset' && (o.c !== o.c0 || o.r !== o.r0) && !game.R.obj[o.r0][o.c0]) { o.fx = o.c; o.fy = o.r; o.mt = 0; moveObj(o, o.c0, o.r0); }
});
/** Put every block of the current region (or of a room rect in tiles) back on its start tile (host). */
export function resetBlocks(rect?: [number, number, number, number]) {
  if (!coop.host()) return;
  for (const o of tracked) if (o.k === 'block' && (!rect || (o.c >= rect[0] && o.c <= rect[2] && o.r >= rect[1] && o.r <= rect[3]))) { ACTS.block(o, 'reset', null, 'me'); dirty.add(o); }
}
let pushT = 0, pushO: MapObj | null = null;
function detectPush(dt: number) {
  const P = game.P, ix = P.ix || 0, iy = P.iy || 0;
  const ax = Math.abs(ix) > Math.abs(iy), dc = ax ? Math.sign(ix) : 0, dr = ax ? 0 : Math.sign(iy);
  if (Math.max(Math.abs(ix), Math.abs(iy)) < 0.7 || P.spd > 30) { pushT = 0; pushO = null; return; }
  const c = Math.floor(P.x / T) + dc, r = Math.floor(P.y / T) + dr, o = game.R.obj[r] && game.R.obj[r][c];
  if (!o || o.k !== 'block' || o.mt < (o.dur || 0.25)) { pushT = 0; pushO = null; return; }
  const edge = dc ? Math.abs((dc > 0 ? c * T : (c + 1) * T) - P.x) : Math.abs((dr > 0 ? r * T : (r + 1) * T) - P.y);
  if (edge > P.r + 6) { pushT = 0; return; }
  if (pushO !== o) { pushO = o; pushT = 0; }
  pushT += dt; if (pushT > 0.25) { pushT = -0.15; act(o, 'push', [dc, dr]); }
}

// ---------- plates ----------
defObject('plate', { model: 'plate', solid: false, high: false, blocksShots: false, minimap: '#a09060', sysPersist: ['down'] });
function platePressed(o: MapObj) {
  const R = game.R;
  if (coop.playersHere().some(p => Math.floor(p.x / T) === o.c && Math.floor(p.y / T) === o.r)) return true;
  if (o.heavy === false) return false;
  for (const e of game.enemies) if (!e.dead && (e.def.heavy || o.enemies) && Math.floor(e.x / T) === o.c && Math.floor(e.y / T) === o.r) return true;
  return R.obj[o.r][o.c] !== o && !!R.obj[o.r][o.c];
}
// a block pushed onto a plate replaces it in the grid: remember plates by tile
const platesAt = new Map<string, MapObj>();

// ---------- levers (signal or flag) ----------
defObject('lever', {
  model: 'lever', minimap: '#c9a54a', persist: ['on'], sysPersist: ['on'], hostAuth: true,
  init(o) { o.on = !!o.on; },
  interact(o) {
    if (o.sig) { act(o, 'toggle'); return; }
    o.on = !o.on; if (o.flag) setFlag(o.flag, o.on);
    sfx(o.on ? 660 : 440, 0.08, 'square', 0.04); emit('object:use', o);
  },
  prompt: o => '[E] Hendel ' + (o.on ? 'terugzetten' : 'overhalen')
});
defAct('lever', (o, a) => {
  if (a !== 'toggle' && a !== 'off') return;
  o.on = a === 'off' ? false : !o.on; if (o.timer && o.on) o.tt = o.timer;
  if (o.flag) setFlag(o.flag, o.on);
  if (o.sig) setSig(o.sig, o.on);
  sfx(o.on ? 660 : 440, 0.08, 'square', 0.04); emit('object:use', o);
});

// ---------- doors / gates ----------
const doorOpen = (o: MapObj) => !!o.open || (!!o.when && !o.lock && cond(o.when));
defObject('door', {
  model: 'door', sysPersist: ['open'], hostAuth: true, minimap: o => doorOpen(o) ? null : '#6a4a2a',
  solid: o => !doorOpen(o), high: o => !doorOpen(o), blocksShots: o => !doorOpen(o),
  canTarget: o => !doorOpen(o) && !!o.lock,
  interact(o) {
    const s = R0()!;
    if (o.lock === 'key' && s.keys <= 0) { log('Deze deur is op slot. Ge hebt een sleutel nodig.'); sfx(120, 0.1, 'square', 0.03); return; }
    if (o.lock === 'bigkey' && s.big <= 0) { log('Een groot slot. Hier past alleen de grote sleutel.'); sfx(120, 0.1, 'square', 0.03); return; }
    if (o.lock === 'item' && !econ.removeItem(o.item, 1, 'use')) { log('Ge hebt ' + ITEMS.get(o.item).name + ' nodig.'); return; }
    act(o, 'unlock');
  },
  prompt: o => o.lock === 'key' ? '[E] Openen met sleutel (' + R0()!.keys + ')' : o.lock === 'bigkey' ? '[E] Groot slot' : '[E] Openen'
});
defAct('door', (o, a) => {
  if (a !== 'unlock' || o.open) return;
  const s = R0()!;
  if (o.lock === 'key') { if (s.keys <= 0) return; s.keys--; }
  if (o.lock === 'bigkey' && s.big <= 0) return;
  o.open = true; sfx(300, 0.25, 'triangle', 0.05, -100); emit('door:open', o); dirtyAll = true;
  if (o.sig) setSig(o.sig, true);
});
const gateOpen = (o: MapObj) => o.flag ? flag(o.flag) : cond(o.when);
defObject('gate', { solid: o => !gateOpen(o), high: o => !gateOpen(o), blocksShots: o => !gateOpen(o), model: 'gate', minimap: o => gateOpen(o) ? null : '#1b1a1e' });

// ---------- chests / keys ----------
/** Loot for a chest or key: {items, gold, key (small keys), big (big key), flag, clue, ring (Sleutelring items)}. */
function giveLoot(o: MapObj) {
  if (o.items) for (const it in o.items) { if (econ.addItem(it, o.items[it], 'loot')) { count('get:' + it, o.items[it]); log('Ge vindt ' + o.items[it] + 'x ' + ITEMS.get(it).name + '.'); } else log('Uw tas zit vol.'); }
  if (o.gold) { econ.addGold(o.gold, 'loot'); floatText(game.P.x, game.P.y, '+' + o.gold + ' goud', '#f2c94c', 2.1); }
  if (o.ring) { const S = game.S, Rg = S.ring || (S.ring = {}); for (const it in o.ring) { Rg[it] = (Rg[it] || 0) + o.ring[it]; count('get:' + it, o.ring[it]); toast(ITEMS.has(it) ? ITEMS.get(it).name.toUpperCase() : it.toUpperCase(), 3); } }
  if (o.flag) setFlag(o.flag, true);
  if (o.key || o.big) act(o, 'key');
  emit('chest:open', o);
}
const chestKey = (o: MapObj) => game.R.id + '/' + oid(o);
const chestOpened = (o: MapObj) => o.shared ? !!o.opened : !!sys().chest[chestKey(o)];
defObject('chest', {
  model: 'chest', sysPersist: ['opened', 'kc'], hostAuth: true, minimap: '#c9a54a',
  canTarget: o => !chestOpened(o) && !o.hidden,
  solid: o => !o.hidden,
  interact(o) {
    if (chestOpened(o)) return;
    if (o.lock === 'key' && R0()!.keys <= 0) { log('De kist zit op slot.'); return; }
    if (o.shared) act(o, 'open'); else sys().chest[chestKey(o)] = 1;
    sfx(520, 0.1, 'square', 0.04, 200); burst((o.c + 0.5) * T, (o.r + 0.5) * T, '#f2c94c', 12, 120, 0.8);
    giveLoot(o);
  },
  prompt: () => '[E] Kist openen'
});
defAct('chest', (o, a, _arg, peer) => {
  const s = R0()!;
  if (a === 'open') o.opened = true;
  if (a === 'key') { o.kc = o.kc || {}; if (o.kc[peer] || (o.kc.any && !o.perPlayer)) return; o.kc[peer] = 1; o.kc.any = 1; if (o.key) s.keys += o.key | 0 || 1; if (o.big) s.big = 1; dirtyAll = true; log(o.big ? 'De grote sleutel!' : 'Een sleutel.'); }
});
defObject('key', {
  model: 'key', solid: false, high: false, blocksShots: false, sysPersist: ['kc'], hostAuth: true,
  canTarget: o => !(o.kc && o.kc.any) && !o.hidden, interact(o) { o.key = o.key || 1; giveLoot(o); }, prompt: o => o.big ? '[E] Grote sleutel oprapen' : '[E] Sleutel oprapen'
});
defAct('key', (o, a, arg, peer) => ACTS.chest(o, a, arg, peer));

// ---------- torches / braziers ----------
/** Torch: lit by fire (staff shot, Vuurbal, Lichtbol) or E with `manual`; `group` + `order` = ordered puzzle; `sig` while lit. */
defObject('torch', {
  model: 'torch', sysPersist: ['lit'], hostAuth: true, minimap: o => o.lit ? '#ffb347' : '#5a4a3a', light: o => o.lit ? (o.radius || 3) : 0,
  canTarget: o => !!o.manual && !o.lit, interact: o => act(o, 'light'), prompt: () => '[E] Aansteken',
  onHit(o, how) { if ((how === 'fire' || how === 'beam') && !o.lit) act(o, 'light'); else if (how === 'wind' && o.lit && !o.eternal) act(o, 'snuff'); }
});
defAct('torch', (o, a) => {
  if (a === 'light' && !o.lit) {
    if (o.group && o.order) {
      const grp = tracked.filter(t => t.k === 'torch' && t.group === o.group), next = 1 + grp.filter(t => t.lit).length;
      if (o.order !== next) { for (const t of grp) { t.lit = false; dirty.add(t); } setSig(o.group, false); sfx(140, 0.2, 'sawtooth', 0.04, -60); emit('torch:wrong', o); return; }
    }
    o.lit = true; if (o.timer) o.tt = o.timer; sfx(700, 0.1, 'triangle', 0.04, 300);
    if (o.sig) setSig(o.sig, true);
  } else if (a === 'snuff' && o.lit) { o.lit = false; if (o.sig) setSig(o.sig, false); sfx(200, 0.15, 'triangle', 0.03, -100); }
  if (o.group) { const grp = tracked.filter(t => t.k === 'torch' && t.group === o.group); setSig(o.group, grp.every(t => t.lit)); }
});
/** Put out a torch (enemies like the Schimridder/motjes; host side). */
export const snuff = (o: MapObj) => { if (o.k === 'torch' && o.lit && !o.eternal) { ACTS.torch(o, 'snuff', null, 'me'); dirty.add(o); } };

// ---------- crystals ----------
/** Crystal switch: toggles its signal when hit (melee/shot/beam); `timer` = auto-off seconds; `beam` = beam only. */
defObject('crystal', {
  model: 'crystal', sysPersist: ['on'], hostAuth: true, minimap: o => o.on ? '#8fe3ff' : '#4a6a8a',
  onHit(o, how) { if (o.beam && how !== 'beam') return; if ((o.hitT || 0) > game.time) return; o.hitT = game.time + 0.5; act(o, how === 'beam' ? 'on' : 'toggle'); }
});
defAct('crystal', (o, a) => {
  const v = a === 'on' ? true : a === 'off' ? false : !o.on; if (v === !!o.on) return;
  o.on = v; if (o.on && o.timer) o.tt = o.timer;
  if (o.sig) setSig(o.sig, o.on); sfx(o.on ? 1046 : 523, 0.15, 'sine', 0.05);
});

// ---------- generic: inspectable sign ----------
defObject('sign', { model: 'sign', interact: o => dialog(o.name || 'Bord', o.lines || [o.text || '...']), prompt: o => '[E] ' + (o.verb || 'Lezen') });

// ---------- rules ----------
export interface RuleDef { region: string; when: string; on?(): void; off?(): void; sig?: string }
export const RULES: RuleDef[] = [];
/** Region rule, evaluated by the region host 5x per second: `sig` mirrors the condition, on/off fire on edges. */
export function defRule(d: RuleDef) { RULES.push(d); return d; }
const ruleState = new Map<RuleDef, boolean>();

// ---------- rooms ----------
let room = '', ruleT = 0, stT = 0, whenT = 0;
export function roomOf(x: number, y: number) {
  const rm = game.R.def.rooms; if (!rm) return null;
  const rx = Math.floor((x / T - (rm.x0 || 0)) / rm.w), ry = Math.floor((y / T - (rm.y0 || 0)) / rm.h);
  const c0 = (rm.x0 || 0) + rx * rm.w, r0 = (rm.y0 || 0) + ry * rm.h;
  return { rx, ry, id: rx + ',' + ry, rect: [c0, r0, c0 + rm.w - 1, r0 + rm.h - 1] as [number, number, number, number] };
}
defCondTerm('room', arg => { const P = game.P, rm = P && game.R && roomOf(P.x, P.y); return !!rm && rm.id === arg; });
mods.camTarget.push(() => {
  const P = game.P, rm = P && game.R && game.R.def.rooms ? roomOf(P.x, P.y) : null; if (!rm) return null;
  const [c0, r0, c1, r1] = rm.rect, x0 = c0 * T, y0 = r0 * T, x1 = (c1 + 1) * T, y1 = (r1 + 1) * T, mx = Math.min(5 * T, (x1 - x0) / 2), my = Math.min(3 * T, (y1 - y0) / 2);
  return { x: clamp(P.x, x0 + mx, x1 - mx), y: clamp(P.y, y0 + my, y1 - my) };
});

// ---------- per frame ----------
mods.objHit.push((o, how) => { const d = OBJECTS.get(o.k); if (d.onHit) d.onHit(o, how); });
defSystem({
  id: 'dungeon', order: 20,
  update(dt) { if (tracked.some(o => o.k === 'block')) detectPush(dt); },
  always(dt) {
    const R = game.R; if (!R) return;
    const host = coop.host();
    for (const o of tracked) {
      if (o.mt !== undefined && o.mt < (o.dur || 0.25)) o.mt += dt;
      const d = OBJECTS.get(o.k); if (d.tick) d.tick(o, dt);
      if (host && o.tt > 0) { o.tt -= dt; if (o.tt <= 0) { if (o.k === 'lever') ACTS.lever(o, 'off', null, 'me'); else if (o.k === 'crystal') ACTS.crystal(o, 'off', null, 'me'); else if (o.k === 'torch') ACTS.torch(o, 'snuff', null, 'me'); dirty.add(o); } }
    }
    if (host) {
      for (const [k, p] of platesAt) {
        const [c, r] = k.split(',').map(Number), top = R.obj[r][c];
        const down = (top && top !== p && top.k === 'block') || platePressed(p);
        if (down !== !!p.down && !(p.latch && p.down)) { p.down = down; dirty.add(p); if (p.sig) setSig(p.sig, down); sfx(down ? 330 : 250, 0.06, 'square', 0.03); emit('plate', p, down); }
      }
      groupPlates();
      ruleT -= dt;
      if (ruleT <= 0) { ruleT = 0.2; for (const ru of RULES) if (ru.region === R.id) { const v = cond(ru.when), was = ruleState.get(ru); if (v !== was) { ruleState.set(ru, v); if (ru.sig) setSig(ru.sig, v); if (v && ru.on) ru.on(); if (!v && was && ru.off) ru.off(); } } }
      stT -= dt;
      if (coop.here() && (dirty.size || dirtyAll || stT <= 0)) { const full = stT <= 0 || dirtyAll; if (stT <= 0) stT = 2; sendState(full); } else if (!coop.here()) dirty.clear();
    }
    whenT -= dt;
    if (whenT <= 0) { whenT = 0.25; for (const o of whenObjs) { if (o.k === 'door' || o.k === 'gate') { o._open = cond(o.when); continue; } const h = !cond(o.when); if (h !== !!o.hidden) { o.hidden = h; if (o._v) o._v.root.visible = !h; } } }
    const P = game.P;
    if (P && R.def.rooms) { const rm = roomOf(P.x, P.y); if (rm && rm.id !== room) { const old = room; room = rm.id; if (old) { const o = old.split(',').map(Number), rmd = R.def.rooms; const c0 = (rmd.x0 || 0) + o[0] * rmd.w, r0 = (rmd.y0 || 0) + o[1] * rmd.h; if (!coop.here()) resetBlocksIf([c0, r0, c0 + rmd.w - 1, r0 + rmd.h - 1]); } count('room:' + R.id + '/' + room); emit('room:enter', R.id, room); } }
  }
});
function resetBlocksIf(rect: [number, number, number, number]) { for (const o of tracked) if (o.k === 'block' && o.reset && o.c0 >= rect[0] && o.c0 <= rect[2] && o.r0 >= rect[1] && o.r0 <= rect[3]) { ACTS.block(o, 'reset', null, 'me'); dirty.add(o); } }
/** Plates with `group`: signal <group> when the number of pressed plates of the group >= players in the region (sigils). */
function groupPlates() {
  const groups: Record<string, number[]> = {};
  for (const [, p] of platesAt) if (p.group) { const g = groups[p.group] || (groups[p.group] = [0, 0]); g[1]++; if (p.down) g[0]++; }
  const n = Math.max(1, coop.playersHere().length);
  for (const k in groups) setSig(k, groups[k][0] >= Math.min(n, groups[k][1]));
}
function onEnter() {
  const R = game.R; index(R); room = ''; ruleState.clear(); dirty.clear(); platesAt.clear();
  for (const o of tracked) { if (o.k === 'plate') platesAt.set(o.c + ',' + o.r, o); if (o.under && o.under.k === 'plate') { platesAt.set(o.under.c + ',' + o.under.r, o.under); byId.set(oid(o.under), o.under); o.under = null; } }
  for (const o of whenObjs) { o.hidden = o.k !== 'door' && o.k !== 'gate' && !cond(o.when); if (o._v) o._v.root.visible = !o.hidden; }
  if (!coop.here()) for (const o of tracked) if (o.k === 'block' && o.reset === 'region') ACTS.block(o, 'reset', null, 'me');
}
on('region:enter', onEnter);
on('game:start', onEnter);
// plates stay in the platesAt index when a block covers their tile; restore them when it leaves
on('block:moved', (o: MapObj) => { const k = o.fx + ',' + o.fy, p = platesAt.get(k); if (p && !game.R.obj[o.fy][o.fx]) { game.R.obj[o.fy][o.fx] = p; if (!p._v) r3.addObjView(p); } });
mods.solid.push((c, r) => { const R = game.R, o = R.obj[r] && R.obj[r][c]; return o && o.hidden && !o.knock ? false : null; });
