/* Player, enemies (behaviour via the AI registry), projectiles, combat, damage, death/respawn, particles, floating text. */
import { rnd, ri, clamp, dist, angLerp, TAU, T, SC, VW } from './core/util';
import { emit } from './core/events';
import { sfx } from './core/audio';
import { key, pressed, mouse, cam } from './core/input';
import { game, setState } from './state';
import { CLASSES, STYLES, TIERS, ENEMIES, SHOTS, AI, ITEMS } from './registry';
import type { Enemy, Spawn, StyleDef, ShotSpec, PShot, Player, MapObj } from './types';
import { moveEnt, shotBlocked, zoneAt, checkPortals, enterRegion, objAt } from './world';
import { lvl, addXP, findNear, interact, updAction, tickDepletion } from './skills';
import { checkReach } from './quests';
import { econ } from './econ/economy';
import { net } from './net/net';
import { r3 } from './render/render3d';
import { ui, log, closeWindow } from './ui/ui';
import { save, autosave } from './save/save';
import { mods, product, runSystems, firstNonNull } from './sys/hooks';

let myHit: ({ t: number; st: number } | null)[] = []; // per enemy index: my last hit, for kill credit

/** Fraction of carried gold lost on death (owner decision). */
export const DEATH_GOLD_LOSS = 0.05;
export const cls = () => CLASSES.get(game.S.cls);
export const style = (i?: number): StyleDef => STYLES.map[STYLES.order[i === undefined ? game.S.style : i]];
export const tier = (i: number) => TIERS[i] || TIERS[0];
export const maxHP = () => cls().hp + 3 * (lvl('def') - 1);
/** Player hit damage (pure): base * (1 + 6% per level above 1) * weapon tier multiplier * roll (0.7..1.1). */
export const playerDamage = (base: number, level: number, wepMult: number, roll: number) => Math.max(1, Math.round(base * (1 + 0.06 * (level - 1)) * wepMult * roll));
/** Damage taken after armour (pure). */
export const armourDamage = (dmg: number, armMult: number) => Math.max(1, Math.round(dmg * armMult));

export function floatText(x: number, y: number, s: string, c?: string, h?: number) { game.floats.push({ x, y, h: h === undefined ? 2.3 : h, s, c: c || '#fff', t: 1.1 }); }
export function burst(x: number, y: number, color: string, n?: number, sp?: number, h?: number) {
  n = n || 8; sp = sp || 140;
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(sp * 0.3, sp); game.parts.push({ x, y, h: h === undefined ? 1 : h, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: rnd(1, 4.5), life: rnd(0.3, 0.7), max: 0.7, color }); }
}

export function makePlayer(): Player {
  const S = game.S;
  return { x: S.x, y: S.y, r: 12, hp: S.hp > 0 ? Math.min(S.hp, maxHP()) : maxHP(), aim: Math.PI / 2, face: Math.PI / 2, cdT: 0, inv: 0, dashT: 0, dashCd: 0, dx: 1, dy: 0, kx: 0, ky: 0, action: null, eatCd: 0, regen: 0, combatT: 0, swing: 0, spd: 0, portalLock: true };
}

// ---------- enemies ----------
function mkEnemy(s: Spawn, i: number): Enemy {
  const D = ENEMIES.get(s.type);
  const e: Enemy = {
    i, type: s.type, def: D, x: s.x, y: s.y, hx: s.x, hy: s.y, nx: s.x, ny: s.y, r: D.r, hp: D.hp, max: D.hp, mode: 'idle', t: rnd(0, 6), flash: 0, kx: 0, ky: 0,
    cd: rnd(1.2, 2.4), wx: s.x, wy: s.y, wt: rnd(0, 3), rt: 0, dead: false, resp: 0, charge: 0, wind: 0, cvx: 0, cvy: 0, side: 1, sideT: 0, fa: rnd(0, TAU), lx: s.x, ly: s.y, spd: 0, throwT: 0,
    arena: s.arena ? { x0: s.arena[0] * T, y0: s.arena[1] * T, x1: s.arena[2] * T, y1: s.arena[3] * T } : null
  };
  const ai = AI[D.ai]; if (ai && ai.onSpawn) ai.onSpawn(e);
  return e;
}
/** Clear per-region transient entities (region enter). */
export function resetRegionEntities() {
  for (const e of game.enemies) if (e.m) r3.dropView(e.m);
  game.enemies = []; game.shots = []; game.eshots = []; game.parts = []; game.floats = []; myHit = [];
  game.fx.slash = null;
}
export function spawnEnemies() {
  game.enemies = game.R.spawns.map(mkEnemy);
  if (r3.ok) for (const e of game.enemies) e.m = r3.enemyView(e);
}
export const inArena = (e: Enemy, p: { x: number; y: number }) => !!e.arena && p.x > e.arena.x0 && p.x < e.arena.x1 && p.y > e.arena.y0 && p.y < e.arena.y1;
export const enemyTop = (e: Enemy) => e.def.top || e.r * SC * 1.9 + 0.25;

/** Nearest living player in this region (me + remotes here); with arenaOf only players inside its arena. */
export function nearestPlayer(x: number, y: number, arenaOf?: Enemy): { x: number; y: number } | null {
  let b: { x: number; y: number } | null = null, bd = 1e9;
  const test = (p: { x: number; y: number }) => { if (arenaOf && !inArena(arenaOf, p)) return; const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = p; } };
  if (game.P && game.state === 'play') test(game.P);
  for (const r of net.remote.values()) if (r.ing && r.here && !r.dd) test(r);
  if (!arenaOf) for (const f of mods.targets) for (const t of f()) test(t);
  return b;
}
export function reviveEnemy(e: Enemy) { e.dead = false; e.x = e.hx; e.y = e.hy; e.hp = e.max; e.mode = 'idle'; e.kx = e.ky = 0; e.charge = 0; e.wind = 0; e.cd = rnd(1.2, 2.4); }

/** Host-side enemy simulation: idle wander / aggro / chase (AI hook) / leash return / sidestep / knockback. */
export function updEnemy(e: Enemy, dt: number) {
  if (e.dead) { e.resp -= dt; if (e.resp <= 0) { const n = nearestPlayer(e.hx, e.hy); if (!n || Math.hypot(n.x - e.hx, n.y - e.hy) > 420) reviveEnemy(e); } return; }
  let skip = false; for (const f of mods.enemySkip) if (f(e, dt)) { skip = true; break; }
  e.inert = skip; if (skip) return;
  const D = e.def, fly = !!D.fly;
  const inA = e.arena ? nearestPlayer(e.x, e.y, e) : null, tg = firstNonNull(mods.target, e) || inA || nearestPlayer(e.x, e.y) || game.P;
  const d = dist(e, tg);
  if (d > 1000 && e.mode === 'idle') return;
  e.t += dt; e.flash -= dt;
  const a = Math.atan2(tg.y - e.y, tg.x - e.x), dh = Math.hypot(e.x - e.hx, e.y - e.hy);
  const c = { dt, tg, d, a, def: D, vx: 0, vy: 0 };
  const ai = AI[D.ai];
  if (e.mode === 'idle') {
    const ag = e.arena ? !!inA : firstNonNull(mods.aggro, e, d);
    if (ag === null ? d < D.aggro * product(mods.aggroMul) : ag) e.mode = 'chase';
    else if (ai && ai.idle) ai.idle(e, c);
    else if (!e.arena) {
      e.wt -= dt;
      if (e.wt <= 0) { e.wt = rnd(2, 5); const an = rnd(0, TAU), rr = rnd(0, 70); e.wx = e.hx + Math.cos(an) * rr; e.wy = e.hy + Math.sin(an) * rr; }
      const wd = Math.hypot(e.wx - e.x, e.wy - e.y);
      if (wd > 6) { c.vx = (e.wx - e.x) / wd * D.speed * 0.4; c.vy = (e.wy - e.y) / wd * D.speed * 0.4; }
    }
  }
  if (e.mode === 'chase') {
    if (e.arena ? !inA : (dh > 520 || d > 600)) { e.mode = 'return'; e.rt = 0; e.charge = 0; e.wind = 0; }
    else if (ai) ai.chase(e, c);
  }
  if (e.mode === 'return') {
    e.rt += dt; e.hp = Math.min(e.max, e.hp + e.max * dt * 0.5);
    if (dh < 10 || e.rt > 7) { if (dh >= 10) { e.x = e.hx; e.y = e.hy; } e.mode = 'idle'; e.hp = e.max; }
    else { c.vx = (e.hx - e.x) / dh * D.speed * 1.4; c.vy = (e.hy - e.y) / dh * D.speed * 1.4; }
  }
  if (mods.enemySpeed.length) { let m = 1; for (const f of mods.enemySpeed) m *= f(e); c.vx *= m; c.vy *= m; }
  if (!fly && e.sideT > 0) { e.sideT -= dt; const b = e.mode === 'return' ? Math.atan2(e.hy - e.y, e.hx - e.x) : a; c.vx = Math.cos(b + 1.57 * e.side) * D.speed; c.vy = Math.sin(b + 1.57 * e.side) * D.speed; }
  const ex = c.vx + e.kx, ey = c.vy + e.ky;
  const kd = Math.pow(0.0005, dt); e.kx *= kd; e.ky *= kd;
  const ox = e.x, oy = e.y, want = Math.hypot(ex, ey) * dt;
  moveEnt(e, ex * dt, ey * dt, fly);
  if (!fly && e.mode !== 'idle' && want > 0.2 && Math.hypot(e.x - ox, e.y - oy) < want * 0.35) { if (!(e.sideT > 0)) e.side = Math.random() < 0.5 ? 1 : -1; else e.side = -e.side; e.sideT = 0.45; }
  if (e.arena) { e.x = clamp(e.x, e.arena.x0 + e.r, e.arena.x1 - e.r); e.y = clamp(e.y, e.arena.y0 + e.r, e.arena.y1 - e.r); }
}

/** Enemy projectile(s): n shots spread evenly from angle a. broadcast logs it for co-op followers (host only). */
export function spawnEShot(kind: string, x: number, y: number, a: number, n: number, broadcast: boolean) {
  if (!SHOTS.has(kind)) return;
  const D = SHOTS.get(kind);
  for (let i = 0; i < n; i++) { const s = a + i / n * TAU; game.eshots.push({ x, y, vx: Math.cos(s) * D.speed, vy: Math.sin(s) * D.speed, r: D.r, life: D.life, kind, dmg: D.dmg, ang: s }); }
  if (broadcast) net.logShot(kind, x, y, a, n);
}

// ---------- combat ----------
const rollP = (st: number) => { const s = style(st); return playerDamage(s.base, lvl(s.skill), tier(game.S.gear.wep).wep * product(mods.dmgOut), rnd(0.7, 1.1)); };
/** Notify systems/objects that a player attack touched a map object. */
export function hitObj(o: MapObj, how: string, x: number, y: number) { for (const f of mods.objHit) f(o, how, x, y); }
export function damageEnemy(e: Enemy, d: number, ang: number, st: number) {
  const P = game.P;
  if (e.dead) return;
  if (e.arena && !inArena(e, P)) { floatText(e.x, e.y, 'immuun', '#a9a3c0', enemyTop(e)); return; }
  const im = firstNonNull(mods.enemyImmune, e); if (im) { if (!((e.imT as number) > game.time)) { floatText(e.x, e.y, im, '#a9a3c0', enemyTop(e)); e.imT = game.time + 0.5; } return; }
  for (const f of mods.enemyDmg) d = Math.max(1, Math.round(f(e, d)));
  myHit[e.i] = { t: game.time, st };
  e.flash = 0.12; P.combatT = 5;
  floatText(e.x + rnd(-8, 8), e.y, String(d), '#fff', enemyTop(e) + 0.2);
  burst(e.x, e.y, '#ffffff', 3, 90, 1.1); sfx(220, 0.05, 'square', 0.03, -80);
  if (net.isHost) applyDamage(e, d, ang);
  else {
    e.hp -= d;
    if (!e.def.heavy) { e.kx += Math.cos(ang) * 120; e.ky += Math.sin(ang) * 120; }
    net.queueHit(e.i, d, ang);
  }
}
/** Authoritative damage (host). */
export function applyDamage(e: Enemy, d: number, ang: number) {
  if (e.dead) return;
  e.hp -= d; e.flash = 0.12;
  if (e.mode !== 'chase') e.mode = 'chase';
  if (!e.def.heavy) { e.kx += Math.cos(ang) * 200; e.ky += Math.sin(ang) * 200; }
  if (e.hp <= 0) { e.dead = true; e.resp = rnd(e.def.respawn[0], e.def.respawn[1]); killFx(e); creditKill(e); }
}
export function killFx(e: Enemy) {
  const f = e.def.fx || {};
  burst(e.x, e.y, f.color || '#5fd06b', f.n || 16, f.speed || 180, f.h === undefined ? 0.7 : f.h);
  sfx(140, 0.18, 'sawtooth', 0.05, -90);
  if (e.def.boss) { game.fx.shake = 22; game.eshots = []; }
}
/** Kill credit (counter, xp, loot) if I hit this enemy in the last 10 s. Runs on the host kill and on follower death sync. */
export function creditKill(e: Enemy) {
  const h = myHit[e.i]; if (!h || game.time - h.t > 10) return;
  myHit[e.i] = null;
  const D = e.def;
  count('kill:' + e.type);
  addXP(style(h.st).skill, D.xp); addXP('def', Math.round(D.xp * 0.4));
  if (D.drop && Math.random() < D.drop[1]) { econ.addItem(D.drop[0], 1, 'loot'); log('Buit: ' + ITEMS.get(D.drop[0]).name + '.'); }
  if (D.gold) { const g = ri(D.gold[0], D.gold[1]); econ.addGold(g, 'loot'); floatText(game.P.x, game.P.y, '+' + g + ' goud', '#f2c94c', 2.1); }
  if (D.killBanner) ui.banner = { s: D.killBanner, t: 4 };
  if (D.killLog) log(D.killLog);
  emit('kill', e.type, e);
  if (D.boss) save();
}
export const hitAge = (i: number) => { const h = myHit[i]; return h ? game.time - h.t : 1e9; };
/** Raise a quest counter (e.g. 'get:hout', 'kill:slime', 'make:w1', 'use:sleutel@deur'). */
export function count(k: string, n?: number) { const S = game.S; S.cnt[k] = (S.cnt[k] || 0) + (n || 1); for (const f of mods.count) f(k, n || 1); }

export function hurtPlayer(dmg: number, fx: number, fy: number): boolean {
  const P = game.P, S = game.S;
  if (P.inv > 0 || P.dashT > 0 || game.state !== 'play') return false;
  for (const f of mods.dmgIn) dmg = f(dmg, { x: fx, y: fy });
  if (dmg <= 0) { P.inv = 0.3; floatText(P.x, P.y, 'geblokt', '#8fe3ff', 2.2); return true; }
  dmg = armourDamage(dmg, tier(S.gear.arm).arm);
  P.hp -= dmg; P.inv = 0.7; P.combatT = 5; P.action = null; closeWindow(); game.fx.shake = 8;
  const a = Math.atan2(P.y - fy, P.x - fx); P.kx = Math.cos(a) * 240; P.ky = Math.sin(a) * 240;
  floatText(P.x, P.y, '-' + dmg, '#ff5a5a', 2.2); burst(P.x, P.y, '#e5484d', 8, 120, 1.2); sfx(160, 0.2, 'sawtooth', 0.07, -100);
  addXP('def', dmg * 2);
  for (const f of mods.hurt) f(dmg);
  if (P.hp <= 0 && mods.death.some(f => f())) return true;
  if (P.hp <= 0) {
    P.hp = 0; setState('dead'); game.deadT = 2.8; S.deaths++;
    const lost = Math.floor((S.gold || 0) * DEATH_GOLD_LOSS); if (lost > 0) { econ.spendGold(lost, 'death'); log('Ge verliest ' + lost + ' goud.'); }
    sfx(110, 0.7, 'sawtooth', 0.07, -80); emit('death'); }
  return true;
}
export function respawn() {
  const P = game.P, R = game.R, rs = R.def.respawn || { region: R.id, at: R.def.spawn || [R.w / 2, R.h / 2] };
  if (rs.region && rs.region !== R.id) enterRegion(rs.region, { x: rs.at[0] * T, y: rs.at[1] * T });
  else {
    P.x = rs.at[0] * T; P.y = rs.at[1] * T; game.eshots = []; game.shots = [];
    if (net.isHost && !net.othersHere()) for (const e of game.enemies) if (!e.dead) { e.x = e.hx; e.y = e.hy; e.hp = e.max; e.mode = 'idle'; e.charge = 0; e.wind = 0; }
  }
  P.hp = maxHP(); P.kx = P.ky = 0; P.inv = 1.5; P.action = null;
  cam.tx = P.x; cam.ty = P.y;
  setState('play'); log(rs.text || 'Ge zijt opgelapt.'); save();
  emit('respawn');
}

/** Player-style projectile (also remote players' visual-only shots). */
export function makeShot(sh: ShotSpec, x: number, y: number, a: number, st: number, vis: boolean): PShot {
  return { x: x + Math.cos(a) * sh.off, y: y + Math.sin(a) * sh.off, vx: Math.cos(a) * sh.speed, vy: Math.sin(a) * sh.speed, r: sh.r, pierce: !!sh.pierce, hit: sh.pierce ? new Set() : null, st, life: sh.life, ang: a, kind: sh.kind, vis };
}
function attack() {
  const P = game.P, st = game.S.style, sd = style(st), a = P.aim;
  P.cdT = sd.cd; P.action = null; P.combatT = Math.max(P.combatT, 2); P.swing = 0.28; P.face = a; net.swing++;
  if (sd.melee) {
    const rg = sd.melee.range, arc = sd.melee.arc;
    game.fx.slash = { ang: a, t: 0.16 }; sfx(...sd.sfx);
    for (const e of game.enemies) {
      if (e.dead) continue;
      const d = dist(e, P); if (d > rg + e.r) continue;
      let df = Math.atan2(e.y - P.y, e.x - P.x) - a; df = Math.atan2(Math.sin(df), Math.cos(df));
      if (Math.abs(df) < arc || d < e.r + 10) damageEnemy(e, rollP(st), a, st);
    }
    if (mods.objHit.length) { const pc = Math.floor(P.x / T), pr = Math.floor(P.y / T), n = Math.ceil(rg / T);
      for (let r = pr - n; r <= pr + n; r++) for (let c = pc - n; c <= pc + n; c++) { const o = objAt(c, r); if (!o) continue;
        const ox = (c + 0.5) * T, oy = (r + 0.5) * T, d = Math.hypot(ox - P.x, oy - P.y); if (d > rg + 24) continue;
        let df = Math.atan2(oy - P.y, ox - P.x) - a; df = Math.atan2(Math.sin(df), Math.cos(df)); if (Math.abs(df) < arc || d < 30) hitObj(o, 'melee', ox, oy); } }
    for (const s of game.eshots) {
      if (dist(s, P) > rg + 4) continue;
      let df = Math.atan2(s.y - P.y, s.x - P.x) - a; df = Math.atan2(Math.sin(df), Math.cos(df));
      if (Math.abs(df) < arc) { s.life = 0; burst(s.x, s.y, '#dddddd', 4, 80, 1.1); }
    }
  } else if (sd.shot) {
    game.shots.push(makeShot(sd.shot, P.x, P.y, a, st, false));
    sfx(...sd.sfx);
  }
}

export function eat(id: string) {
  const P = game.P, S = game.S, it = ITEMS.get(id);
  if (P.eatCd > 0 || !(S.inv[id] > 0) || !it.heal) return;
  const m = maxHP();
  if (P.hp >= m) { log('Ge zijt al volledig genezen.'); P.eatCd = 0.5; return; }
  if (!econ.removeItem(id, 1, 'eat')) return;
  P.hp = Math.min(m, P.hp + it.heal); P.eatCd = 0.5;
  floatText(P.x, P.y, '+' + it.heal, '#6fe07a', 2.2); sfx(500, 0.08, 'square', 0.04, 200);
}
export function eatBest() {
  const P = game.P, S = game.S, I = ITEMS.map;
  const f = ITEMS.order.filter(i => I[i].heal && S.inv[i] > 0).sort((a, b) => (I[b].heal || 0) - (I[a].heal || 0));
  if (!f.length) { if (P.eatCd <= 0) { log('Ge hebt geen eten bij.'); P.eatCd = 0.5; } return; }
  const miss = maxHP() - P.hp;
  eat(f.find(i => (I[i].heal || 0) <= miss) || f[f.length - 1]);
}

// ---------- per-frame play update ----------
export function updPlay(dt: number) {
  const S = game.S, P = game.P;
  S.time += dt; autosave(dt);
  runSystems('always', dt);
  if (game.state !== 'play') return;
  tickDepletion(dt);
  if (key('ArrowLeft')) cam.yaw += dt * 1.8;
  if (key('ArrowRight')) cam.yaw -= dt * 1.8;
  if (key('ArrowUp')) cam.dist = clamp(cam.dist - dt * 14, 9, 34);
  if (key('ArrowDown')) cam.dist = clamp(cam.dist + dt * 14, 9, 34);
  if (ui.dlg) { ui.updDialog(); P.spd = 0; return; }
  let click = mouse.clicked;
  if (click && mouse.x >= VW) { ui.panelClick(); click = false; }
  let mx = (key('KeyD') ? 1 : 0) - (key('KeyA') ? 1 : 0), my = (key('KeyS') ? 1 : 0) - (key('KeyW') ? 1 : 0);
  const ml = Math.hypot(mx, my); if (ml) { mx /= ml; my /= ml; }
  if (ml && (P.action || ui.win)) { P.action = null; closeWindow(); }
  let usedE = false;
  if (!ui.win && P.action && pressed.KeyE) { P.action = null; usedE = true; }
  if (ui.win) { if (ui.updWindow(click)) usedE = true; }
  else for (let i = 0; i < STYLES.order.length && i < 9; i++) if (pressed['Digit' + (i + 1)] || pressed['Numpad' + (i + 1)]) { if (S.style !== i) { S.style = i; sfx(600, 0.05, 'square', 0.03); } }
  if (pressed.KeyF) eatBest();
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  const wx = mx * rx - my * fx, wy = mx * rz - my * fz;
  P.ix = wx; P.iy = wy;
  let atk = false;
  game.aimPt = null;
  if (!ui.win && mouse.inside && mouse.x < VW) {
    const gp = r3.mouseGround();
    if (gp) {
      game.aimPt = gp; const a = Math.atan2(gp.y - P.y, gp.x - P.x);
      if (!P.action) { P.aim = a; atk = mouse.down; }
      else if (click) { P.aim = a; atk = true; }
    }
  }
  P.dashCd -= dt; P.cdT -= dt; P.inv -= dt; P.eatCd -= dt; P.combatT -= dt; P.swing -= dt;
  if (pressed.Space && P.dashCd <= 0 && P.dashT <= 0) {
    P.dashT = 0.16; P.dashCd = 0.9; P.action = null; closeWindow();
    if (ml) { P.dx = wx; P.dy = wy; } else { P.dx = Math.cos(P.aim); P.dy = Math.sin(P.aim); }
    sfx(420, 0.1, 'triangle', 0.04, 300);
  }
  const speed = cls().speed * product(mods.speed);
  let vx: number, vy: number;
  if (P.dashT > 0) { P.dashT -= dt; vx = P.dx * speed * 3.4; vy = P.dy * speed * 3.4; game.parts.push({ x: P.x, y: P.y, h: rnd(0.4, 1.4), vx: 0, vy: 0, vh: 0.5, life: 0.25, max: 0.25, color: '#cfe8ff' }); }
  else { vx = wx * speed; vy = wy * speed; }
  vx += P.kx; vy += P.ky; const dec = Math.pow(0.0008, dt); P.kx *= dec; P.ky *= dec;
  const ox = P.x, oy = P.y;
  moveEnt(P, vx * dt, vy * dt, false);
  P.spd = dt > 0 ? Math.hypot(P.x - ox, P.y - oy) / dt : 0;
  if (atk && P.cdT <= 0) { const why = firstNonNull(mods.noAttack); if (why) { if (mouse.clicked) log(why); } else attack(); }
  const sl = game.fx.slash; if (sl) { sl.t -= dt; if (sl.t <= 0) game.fx.slash = null; }
  let tf = P.face;
  if (P.action || P.swing > -0.4 || mouse.down) tf = P.aim;
  else if (ml) tf = Math.atan2(wy, wx);
  P.face = angLerp(P.face, tf, Math.min(1, dt * 14));
  game.near = findNear();
  if (!ui.win && pressed.KeyE && !P.action && !usedE) interact();
  updAction(dt);
  if (P.combatT <= 0 && P.hp < maxHP()) { P.regen += dt; if (P.regen >= 3) { P.regen = 0; P.hp++; } }
  const z = zoneAt(P.x, P.y);
  if (z !== ui.zone) { if (ui.zone) ui.banner = { s: z, t: 2.5 }; ui.zone = z; }
  checkReach();
  checkPortals();
  if (game.state !== 'play') return;
  runSystems('update', dt);
  if (game.state !== 'play') return;
  if (net.isHost) for (const e of game.enemies) updEnemy(e, dt);
  for (const e of game.enemies) if (!e.dead && !e.inert && !e.noContact && e.mode === 'chase' && dist(e, P) < e.r + P.r - 3) hurtPlayer(ri(e.def.dmg[0], e.def.dmg[1]), e.x, e.y);
  if (game.state !== 'play') return;
  const act = !net.isHost ? [] : game.enemies.filter(e => !e.dead && !e.def.boss && Math.abs(e.x - P.x) < 700 && Math.abs(e.y - P.y) < 500);
  for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) {
    const a = act[i], b = act[j], d = dist(a, b), m = a.r + b.r;
    if (d > 0 && d < m) { const p = (m - d) / 2, ux = (a.x - b.x) / d, uy = (a.y - b.y) / d; moveEnt(a, ux * p, uy * p, !!a.def.fly); moveEnt(b, -ux * p, -uy * p, !!b.def.fly); }
  }
  updShots(dt);
}

function updShots(dt: number) {
  const P = game.P;
  for (const s of game.shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    const sh = style(s.st).shot!;
    if (!s.vis && mods.objHit.length) { const tc = Math.floor(s.x / T), tr = Math.floor(s.y / T), tk = tc * 4096 + tr;
      if ((s as { tk?: number }).tk !== tk) { (s as { tk?: number }).tk = tk; const o = objAt(tc, tr); if (o) hitObj(o, s.kind === 'fire' ? 'fire' : 'shot', s.x, s.y); } }
    if (shotBlocked(s.x, s.y)) { s.life = 0; burst(s.x, s.y, sh.hitColor || '#c9b58a', 6, 90, 1.1); continue; }
    if (sh.trail && Math.random() < 0.6) game.parts.push({ x: s.x, y: s.y, h: 1.1 + rnd(-0.1, 0.1), vx: rnd(-20, 20), vy: rnd(-20, 20), vh: rnd(0.3, 1.2), life: 0.3, max: 0.3, color: sh.trail });
    if (s.vis) continue;
    for (const e of game.enemies) {
      if (e.dead) continue;
      if (dist(e, s) < e.r + s.r) {
        if (s.pierce) { if (!s.hit!.has(e)) { s.hit!.add(e); damageEnemy(e, rollP(s.st), s.ang, s.st); } }
        else { damageEnemy(e, rollP(s.st), s.ang, s.st); s.life = 0; break; }
      }
    }
  }
  game.shots = game.shots.filter(s => s.life > 0);
  for (const s of game.eshots) {
    if (s.life <= 0) continue;
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (shotBlocked(s.x, s.y)) { s.life = 0; continue; }
    if (dist(s, P) < s.r + P.r - 2) { if (hurtPlayer(ri(s.dmg[0], s.dmg[1]), s.x, s.y)) s.life = 0; }
  }
  game.eshots = game.eshots.filter(s => s.life > 0);
}
