/* Spells and runes (§5.5): runes are ammunition (items), Q casts the selected spell, Tab cycles unlocked spells,
   cooldowns per spell, channelled spells break on damage. Spellbook tab 'MAGIE' + HUD slot. Unlock: Magie level
   and (optional) `unlock` condition or a quest reward 'spell:<id>'. Base spells per the design table are at the
   bottom; content can redefine any of them with defSpell. */
import { T, dist, rnd, clamp } from '../core/util';
import { emit, on } from '../core/events';
import { sfx } from '../core/audio';
import { pressed } from '../core/input';
import { game } from '../state';
import { ITEMS, STYLES, WORLD, defTab } from '../registry';
import type { Enemy, TabArea } from '../types';
import { lvl } from '../skills';
import { damageEnemy, floatText, burst, maxHP, hitObj } from '../entities';
import { travel, objAt, shotBlocked } from '../world';
import { econ } from '../econ/economy';
import { log, ui } from '../ui/ui';
import { mouse } from '../core/input';
import { cond } from './cond';
import { defSystem, mods } from './hooks';
import { sys, addBuff, buffLeft } from './state';
import { onNet, netSend, coop } from './sync';
import { setLines } from './visual';
import { LIGHT_PROVIDERS } from './light';
import { thawBurst } from './freeze';

export interface SpellCtx { x: number; y: number; aim: number; aimX: number; aimY: number; lvl: number }
export interface SpellDef {
  id: string; name: string; lvl: number | (() => number); cost: Record<string, number>; cd: number; desc?: string;
  /** extra unlock condition (or quest reward unlock 'spell:<id>') */ unlock?: string;
  /** channel seconds before the effect (interrupted by damage) */ channel?: number;
  /** effect; return false to refund (no target) */ cast(c: SpellCtx): boolean | void;
}
export const SPELLS: SpellDef[] = [];
export function defSpell(d: SpellDef) { const i = SPELLS.findIndex(s => s.id === d.id); if (i >= 0) SPELLS[i] = d; else SPELLS.push(d); return d; }
/** Where Huiswaarts brings you. */
export const HOME = { region: '', entry: 'plein' };
const reqLvl = (s: SpellDef) => typeof s.lvl === 'function' ? s.lvl() : s.lvl;
export const spellUnlocked = (s: SpellDef) => lvl('magie') >= reqLvl(s) && (!s.unlock || cond(s.unlock) || !!sys().spells[s.id]);
export const unlockedSpells = () => SPELLS.filter(spellUnlocked);
on('unlock:spell', (id: string) => { sys().spells[id] = 1; const s = SPELLS.find(x => x.id === id); if (s) log('Nieuwe spreuk: ' + s.name + '.'); });

const ready: Record<string, number> = {};
let channel: { s: SpellDef; t: number; c: SpellCtx } | null = null;
export const cdLeft = (id: string) => Math.max(0, (ready[id] || 0) - game.time);
const magicStyle = () => { const i = STYLES.order.findIndex(id => STYLES.get(id).skill === 'magie'); return i < 0 ? game.S.style : i; };
const hasRunes = (s: SpellDef) => Object.keys(s.cost).every(r => (game.S.inv[r] || 0) >= s.cost[r]);
function pay(s: SpellDef) { if (lvl('magie') >= 40 && Math.random() < 0.1) return true; for (const r in s.cost) if (!econ.removeItem(r, s.cost[r], 'use')) return false; return true; }
function ctx(): SpellCtx {
  const P = game.P, ap = game.aimPt || { x: P.x + Math.cos(P.aim) * 3 * T, y: P.y + Math.sin(P.aim) * 3 * T };
  return { x: P.x, y: P.y, aim: P.aim, aimX: ap.x, aimY: ap.y, lvl: lvl('magie') };
}
/** Cast a spell by id (checks unlock, cooldown, runes). */
export function cast(id: string): boolean {
  const s = SPELLS.find(x => x.id === id); if (!s || !game.P || game.state !== 'play') return false;
  if (!spellUnlocked(s)) { log(s.name + ': Magie ' + reqLvl(s) + (s.unlock ? ' en meer ervaring' : '') + ' nodig.'); return false; }
  if (cdLeft(id) > 0) { log(s.name + ' laadt nog (' + Math.ceil(cdLeft(id)) + ' s).'); return false; }
  if (!hasRunes(s)) { log('Niet genoeg runen voor ' + s.name + '.'); sfx(120, 0.1, 'square', 0.03); return false; }
  if (s.channel) { channel = { s, t: 0, c: ctx() }; log(s.name + '...'); return true; }
  return fire(s, ctx());
}
function fire(s: SpellDef, c: SpellCtx): boolean {
  if (s.cast(c) === false) return false;
  pay(s); ready[s.id] = game.time + s.cd; game.P.combatT = Math.max(game.P.combatT, 2);
  emit('spell', s.id); return true;
}
mods.hurt.push(() => { if (channel) { log(channel.s.name + ' onderbroken.'); channel = null; } });

// ---------- shared helpers for effects ----------
const enemiesNear = (x: number, y: number, r: number) => game.enemies.filter(e => !e.dead && dist(e, { x, y }) < r + e.r);
const hit = (e: Enemy, d: number, ang: number) => damageEnemy(e, Math.max(1, Math.round(d)), ang, magicStyle());
const objsIn = (x: number, y: number, r: number, how: string) => { const n = Math.ceil(r / T), c0 = Math.floor(x / T), r0 = Math.floor(y / T); for (let rr = r0 - n; rr <= r0 + n; rr++) for (let cc = c0 - n; cc <= c0 + n; cc++) { const o = objAt(cc, rr); if (o && Math.hypot((cc + 0.5) * T - x, (rr + 0.5) * T - y) <= r + 24) hitObj(o, how, (cc + 0.5) * T, (rr + 0.5) * T); } };

// fireballs
interface Ball { x: number; y: number; vx: number; vy: number; life: number; dmg: number; r: number }
const balls: Ball[] = [];
// light orbs (mine + partners')
const orbs: { x: number; y: number; until: number; peer?: string }[] = [];
LIGHT_PROVIDERS.push(() => orbs.filter(o => o.until > game.time).map(o => ({ x: o.x, y: o.y, r: 3 * T, color: 0xfff2b0 })));
let shield = 0, boltT = 0;
mods.dmgIn.push(d => { if (shield > 0 && buffLeft('schild') > 0) { const a = Math.min(shield, d); shield -= a; return d - a; } return d; });
mods.enemySpeed.push(e => (e.slowT as number || 0) > game.time ? (e.slowM as number) : 1);
onNet('heal', (_f, p) => { const P = game.P; if (!p || !P || p.rg !== game.R.id || Math.hypot(P.x - p.x, P.y - p.y) > 3 * T) return; P.hp = Math.min(maxHP(), P.hp + (p.n | 0)); floatText(P.x, P.y, '+' + (p.n | 0), '#6fe07a', 2.2); });
onNet('slow', (_f, p) => { if (!p || p.rg !== game.R.id || !coop.host()) return; for (const i of p.e || []) { const e = game.enemies[i | 0]; if (e) { e.slowT = game.time + 5; e.slowM = e.def.boss ? 0.7 : 0.4; } } });
onNet('orb', (f, p) => { if (p && p.rg === game.R.id) orbs.push({ x: 0, y: 0, until: game.time + Math.min(60, +p.s || 0), peer: f }); });

defSystem({
  id: 'spells', order: 35,
  update() {
    if (ui.win) return;
    if (pressed.Tab) { const l = unlockedSpells(); if (l.length) { const i = l.findIndex(s => s.id === sys().spell); sys().spell = l[(i + 1) % l.length].id; sfx(600, 0.05, 'square', 0.03); } }
    if (pressed.KeyQ) { const sel = sys().spell || (unlockedSpells()[0] || { id: '' }).id; if (sel) { sys().spell = sel; cast(sel); } }
  },
  always(dt) {
    const P = game.P;
    if (channel) { channel.t += dt; if (Math.random() < 0.5) burst(P.x, P.y, '#ffd08a', 1, 60, 1.4); if (channel.t >= (channel.s.channel || 0)) { const c = channel; channel = null; fire(c.s, { ...c.c, x: P.x, y: P.y }); } }
    for (const b of balls) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      game.parts.push({ x: b.x, y: b.y, h: 1.1, vx: rnd(-30, 30), vy: rnd(-30, 30), vh: rnd(0.5, 1.5), life: 0.35, max: 0.35, color: '#ff7b1c' });
      const tgt = game.enemies.find(e => !e.dead && dist(e, b) < e.r + 10);
      if (tgt || shotBlocked(b.x, b.y) || b.life <= 0) {
        b.life = 0; burst(b.x, b.y, '#ff9d2e', 24, 220, 1); sfx(90, 0.3, 'sawtooth', 0.06, -40);
        for (const e of enemiesNear(b.x, b.y, b.r)) hit(e, b.dmg, Math.atan2(e.y - b.y, e.x - b.x));
        objsIn(b.x, b.y, b.r, 'fire');
      }
    }
    for (let i = balls.length - 1; i >= 0; i--) if (balls[i].life <= 0) balls.splice(i, 1);
    for (const o of orbs) {
      const rp = o.peer ? [...coop.peersHere()].find(r => r.peer === o.peer) : null, a = game.time * 2;
      const ox = o.peer ? (rp ? rp.x : -9999) : P.x, oy = o.peer ? (rp ? rp.y : -9999) : P.y;
      o.x = ox + Math.cos(a) * 30; o.y = oy + Math.sin(a) * 30;
      if (!o.peer && Math.random() < 0.3) objsIn(o.x, o.y, T, 'fire');
    }
    for (let i = orbs.length - 1; i >= 0; i--) if (orbs[i].until < game.time) orbs.splice(i, 1);
    if (boltT > 0) { boltT -= dt; if (boltT <= 0) setLines('bolt', []); }
  }
});
on('region:enter', () => { balls.length = 0; orbs.length = 0; channel = null; setLines('bolt', []); });

// ---------- UI: spellbook tab + HUD slot ----------
defTab({
  id: 'magie', name: 'MAGIE', order: 25,
  draw(a: TabArea) {
    const sel = sys().spell, rh = Math.min(34, Math.floor((a.h - 30) / Math.max(1, SPELLS.length)));
    SPELLS.forEach((s, i) => {
      const y = a.y + i * rh, ok = spellUnlocked(s), on = s.id === sel, have = hasRunes(s);
      ui.box(a.x - 2, y, ui.PW + 4, rh - 2, on ? '#2e2a3d' : '#100e15', on ? '#f2c94c' : '#2f2b3a');
      ui.txt(s.name, a.x + 2, y + 8, 7, ok ? '#fff' : '#6f6883', 'left');
      ui.txt(ok ? (cdLeft(s.id) > 0 ? Math.ceil(cdLeft(s.id)) + ' s' : 'klaar') : 'lv ' + reqLvl(s), a.x + ui.PW, y + 8, 6, ok ? '#6fe07a' : '#ff9a8a', 'right');
      if (rh >= 26) ui.txt(Object.keys(s.cost).map(r => s.cost[r] + ' ' + (ITEMS.has(r) ? ITEMS.get(r).name : r)).join(', ') || 'gratis', a.x + 2, y + 21, 5, have ? '#a9a3c0' : '#ff9a8a', 'left');
      if (mouse.x >= a.x && mouse.x < a.x + ui.PW && mouse.y >= y && mouse.y < y + rh && s.desc) ui.tip = s.desc;
    });
    ui.txt('Q spreuk   Tab volgende', a.x + 92, a.y + SPELLS.length * rh + 10, 6, '#77718c');
  },
  click(_mx: number, my: number, a: TabArea) {
    const rh = Math.min(34, Math.floor((a.h - 30) / Math.max(1, SPELLS.length))), i = Math.floor((my - a.y) / rh), s = SPELLS[i];
    if (s && spellUnlocked(s)) { sys().spell = s.id; sfx(600, 0.05, 'square', 0.03); }
  }
});
mods.hud.push(g => {
  const s = SPELLS.find(x => x.id === sys().spell); if (!s) return;
  const x = 12 + STYLES.order.length * 78, y = 528 - 44, cd = cdLeft(s.id);
  ui.box(x, y, 90, 32, 'rgba(10,9,14,.65)', '#8f7bff');
  ui.txt('Q  ' + s.name, x + 45, y + 11, 6, '#e0d8ff');
  if (cd > 0) { g.fillStyle = '#5b4bd6'; g.fillRect(x + 4, y + 24, 82 * clamp(1 - cd / s.cd, 0, 1), 4); }
  else ui.txt(hasRunes(s) ? 'klaar' : 'geen runen', x + 45, y + 24, 5, hasRunes(s) ? '#6fe07a' : '#ff9a8a');
  if (channel) { g.fillStyle = '#f2c94c'; g.fillRect(330, 420, 100 * channel.t / (channel.s.channel || 1), 5); }
});

// ---------- base spells (§5.5) ----------
defSpell({ id: 'windstoot', name: 'Windstoot', lvl: 5, cost: { rune_lucht: 2 }, cd: 4, desc: 'Kegel van wind: schade en terugslag, dooft vuur.',
  cast(c) {
    for (const e of enemiesNear(c.x, c.y, 2.5 * T)) { let df = Math.atan2(e.y - c.y, e.x - c.x) - c.aim; df = Math.atan2(Math.sin(df), Math.cos(df)); if (Math.abs(df) < Math.PI / 4) { hit(e, 8 + c.lvl * 0.5, c.aim); e.kx = (e.kx || 0) + Math.cos(c.aim) * 120; e.ky = (e.ky || 0) + Math.sin(c.aim) * 120; } }
    for (let i = 0; i < 14; i++) { const a = c.aim + rnd(-0.7, 0.7), v = rnd(150, 320); game.parts.push({ x: c.x, y: c.y, h: 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: 0.3, life: 0.4, max: 0.4, color: '#dff4ff' }); }
    objsIn(c.x + Math.cos(c.aim) * 1.2 * T, c.y + Math.sin(c.aim) * 1.2 * T, 1.3 * T, 'wind'); sfx(500, 0.25, 'triangle', 0.04, -300);
  } });
defSpell({ id: 'heling', name: 'Heling', lvl: 10, unlock: 'q:q11', cost: { rune_leven: 1, rune_water: 1 }, cd: 12, desc: 'Geneest u en uw maat (3 vakken).',
  cast(c) { const P = game.P, n = 20 + c.lvl; P.hp = Math.min(maxHP(), P.hp + n); floatText(P.x, P.y, '+' + n, '#6fe07a', 2.2); burst(P.x, P.y, '#6fe07a', 14, 90, 1.3); netSend('heal', { rg: game.R.id, x: P.x, y: P.y, n }); sfx(660, 0.3, 'sine', 0.05, 200); } });
defSpell({ id: 'huiswaarts', name: 'Huiswaarts', lvl: 12, unlock: 'q:q8', cost: { rune_lucht: 1, rune_aarde: 1 }, cd: 60, channel: 3, desc: 'Na 3 s terug naar het dorpsplein.',
  cast() { travel(HOME.region || WORLD.home, HOME.entry); } });
defSpell({ id: 'lichtbol', name: 'Lichtbol', lvl: 15, unlock: 'q:q9', cost: { rune_vuur: 1, rune_lucht: 1 }, cd: 20, desc: 'Zwevend licht (3 vakken, 40 s). Steekt vuurschalen aan.',
  cast() { orbs.push({ x: game.P.x, y: game.P.y, until: game.time + 40 }); netSend('orb', { rg: game.R.id, s: 40 }); sfx(880, 0.3, 'sine', 0.04, 200); } });
defSpell({ id: 'vuurbal', name: 'Vuurbal', lvl: 20, cost: { rune_vuur: 2, rune_aarde: 1 }, cd: 3, desc: 'Ontploft (1,5 vak): 40 + level schade. Verbrandt webben.',
  cast(c) { balls.push({ x: c.x + Math.cos(c.aim) * 16, y: c.y + Math.sin(c.aim) * 16, vx: Math.cos(c.aim) * 420, vy: Math.sin(c.aim) * 420, life: 1.4, dmg: 40 + c.lvl, r: 1.5 * T }); sfx(200, 0.2, 'sawtooth', 0.05, 200); } });
defSpell({ id: 'getijdenschild', name: 'Getijdenschild', lvl: 22, unlock: 'q:q16', cost: { rune_water: 2 }, cd: 25, desc: 'Bel vangt 40 + level schade op (8 s).',
  cast(c) { shield = 40 + c.lvl; addBuff('schild', 8); addBuff('golfgreep_immuun', 8); burst(game.P.x, game.P.y, '#8fe3ff', 16, 80, 1.2); sfx(400, 0.3, 'sine', 0.05, 300); } });
defSpell({ id: 'bliksemketting', name: 'Bliksemketting', lvl: 26, cost: { rune_lucht: 2, rune_vuur: 1, rune_water: 1 }, cd: 6, desc: 'Raakt een doel en springt naar 3 andere.',
  cast(c) {
    const first = game.enemies.filter(e => !e.dead && dist(e, c) < 6 * T).sort((a, b) => Math.hypot(a.x - c.aimX, a.y - c.aimY) - Math.hypot(b.x - c.aimX, b.y - c.aimY))[0];
    if (!first) { log('Geen doel in de buurt.'); return false; }
    const chain = [first]; let cur = first;
    while (chain.length < 4) { const nx = game.enemies.filter(e => !e.dead && !chain.includes(e) && dist(e, cur) < 2.5 * T).sort((a, b) => dist(a, cur) - dist(b, cur))[0]; if (!nx) break; chain.push(nx); cur = nx; }
    const segs: number[][] = []; let px = c.x, py = c.y;
    for (const e of chain) { hit(e, 30 + c.lvl, Math.atan2(e.y - py, e.x - px)); segs.push([px, py, e.x, e.y]); px = e.x; py = e.y; }
    setLines('bolt', segs, 0xbfe8ff, 1.2, 0.08); boltT = 0.25; sfx(1200, 0.2, 'square', 0.04, -900);
  } });
defSpell({ id: 'trageseconde', name: 'Trage Seconde', lvl: 30, unlock: 'q:q18', cost: { rune_tijd: 1, rune_lucht: 2 }, cd: 30, desc: 'Vijanden binnen 4 vakken 60% trager (5 s).',
  cast(c) { const l = enemiesNear(c.x, c.y, 4 * T); for (const e of l) { e.slowT = game.time + 5; e.slowM = e.def.boss ? 0.7 : 0.4; } if (!coop.host()) netSend('slow', { rg: game.R.id, e: l.map(e => e.i) }); burst(c.x, c.y, '#c9b8ff', 30, 200, 1); sfx(300, 0.6, 'sine', 0.05, -200); } });
defSpell({ id: 'vonkvankaizen', name: 'Vonk van Kaizen', lvl: () => cond('q:q19') ? 30 : 35, unlock: 'q:q19', cost: { rune_tijd: 2, rune_leven: 2 }, cd: 90, channel: 2, desc: '150 + 3x level schade (4 vakken), ontdooit alles (6 vakken, 10 s).',
  cast(c) { for (const e of enemiesNear(c.x, c.y, 4 * T)) hit(e, 150 + 3 * c.lvl, Math.atan2(e.y - c.y, e.x - c.x)); thawBurst(c.x, c.y, 6, 10); burst(c.x, c.y, '#ff8a3d', 60, 320, 1); game.fx.shake = 14; sfx(80, 0.8, 'sawtooth', 0.07, 200); } });

