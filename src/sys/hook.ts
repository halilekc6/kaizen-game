/* Ankerhaak (§7.2 #13): R aims at the mouse (range 6 tiles, cooldown 0.8 s). Hits a `hookring` -> pulls the player
   to it over water/gaps (0.3 s); hits a `pullable` object -> pulls it toward the player (blocks: host action) or,
   with rip:<seconds>, hold R to rip it off (progress bar, then its signal/flag); hits an enemy -> def.onHook(e). */
import { T, clamp } from '../core/util';
import { emit } from '../core/events';
import { sfx } from '../core/audio';
import { key, pressed } from '../core/input';
import { game } from '../state';
import { defObject } from '../registry';
import type { MapObj } from '../types';
import { objAt, shotBlocked, hitsSolid } from '../world';
import { hitObj } from '../entities';
import { log, ui } from '../ui/ui';
import { cond } from './cond';
import { defSystem, mods } from './hooks';
import { setLines } from './visual';
import { act, defAct, setSig } from './dungeon';

/** Hook options: req = condition to own it. */
export const HOOK = { req: 'item:ankerhaak', range: 6, cd: 0.8, pull: 0.3 };
let cdT = 0, line: { x: number; y: number; t: number } | null = null, fly: { x0: number; y0: number; x1: number; y1: number; t: number } | null = null, rip: { o: MapObj; t: number } | null = null;
defObject('hookring', { model: 'hookring', high: false, blocksShots: false, minimap: '#c9a54a' });
mods.solid.push((_c, _r, _f, who) => fly && who === 'player' ? false : null);
mods.noAttack.push(() => fly ? '...' : null);
defAct('*', (o, a, arg) => { if (a === 'ripped') { o.ripped = true; if (o.sig) setSig(o.sig, true); } void arg; });

/** Fire the hook at angle a (also usable from content/tests). */
export function fireHook(a: number) {
  const P = game.P; if (cdT > 0 || fly) return;
  cdT = HOOK.cd; sfx(700, 0.08, 'square', 0.04, -300);
  const step = 8, max = HOOK.range * T;
  for (let d = 16; d <= max; d += step) {
    const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d, c = Math.floor(x / T), r = Math.floor(y / T);
    const e = game.enemies.find(en => !en.dead && Math.hypot(en.x - x, en.y - y) < en.r + 4);
    if (e) { line = { x: e.x, y: e.y, t: 0.25 }; if (e.def.onHook) e.def.onHook(e); emit('hook:enemy', e); return; }
    const o = objAt(c, r);
    if (o && o.k === 'hookring') { const tx = (c + 0.5) * T - Math.cos(a) * T * 0.9, ty = (r + 0.5) * T - Math.sin(a) * T * 0.9; fly = { x0: P.x, y0: P.y, x1: tx, y1: ty, t: 0 }; line = { x: (c + 0.5) * T, y: (r + 0.5) * T, t: HOOK.pull }; emit('hook:ring', o); return; }
    if (o && (o.pullable || o.k === 'block')) {
      line = { x: (c + 0.5) * T, y: (r + 0.5) * T, t: 0.25 };
      if (o.rip && !o.ripped) { rip = { o, t: 0 }; return; }
      const dc = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? -Math.sign(Math.cos(a)) : 0, dr = dc ? 0 : -Math.sign(Math.sin(a));
      if (o.k === 'block') act(o, 'pull', [dc, dr]); else hitObj(o, 'hook', x, y);
      emit('hook:pull', o); return;
    }
    if (o) { hitObj(o, 'hook', x, y); }
    if (shotBlocked(x, y)) { line = { x, y, t: 0.15 }; return; }
  }
  line = { x: P.x + Math.cos(a) * max, y: P.y + Math.sin(a) * max, t: 0.2 };
}
defSystem({
  id: 'hook', order: 15,
  update(dt) {
    cdT -= dt;
    if (!ui.win && pressed.KeyR) { if (!cond(HOOK.req)) log('Ge hebt geen haak.'); else fireHook(game.P.aim); }
    if (rip) {
      const need = +rip.o.rip || 1.5;
      if (!key('KeyR')) rip = null;
      else if ((rip.t += dt) >= need) { const o = rip.o; rip = null; act(o, 'ripped'); hitObj(o, 'rip', (o.c + 0.5) * T, (o.r + 0.5) * T); sfx(200, 0.3, 'sawtooth', 0.05, -100); emit('hook:rip', o); }
    }
  },
  always(dt) {
    const P = game.P;
    if (fly) {
      fly.t += dt; const k = clamp(fly.t / HOOK.pull, 0, 1);
      P.x = fly.x0 + (fly.x1 - fly.x0) * k; P.y = fly.y0 + (fly.y1 - fly.y0) * k; P.kx = P.ky = 0; P.inv = Math.max(P.inv, 0.1);
      if (k >= 1) { const f = fly; fly = null; if (hitsSolid(P.x, P.y, P.r, false)) { P.x = f.x0; P.y = f.y0; log('Daar kunt ge niet landen.'); } }
    }
    if (line) { line.t -= dt; setLines('hook', line.t > 0 ? [[P.x, P.y, line.x, line.y]] : [], 0x8a7a5a, 1.0, 0.05); if (line.t <= 0) line = null; }
  }
});
mods.hud.push(g => { if (!rip) return; const need = +rip.o.rip || 1.5; g.fillStyle = 'rgba(10,9,14,.8)'; g.fillRect(330, 400, 100, 8); g.fillStyle = '#8fe3ff'; g.fillRect(331, 401, 98 * Math.min(1, rip.t / need), 6); ui.txt('Trekken...', 380, 390, 7, '#fff'); });
