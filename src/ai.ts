/* Built-in enemy behaviours. A behaviour sets c.vx / c.vy (px/s) while chasing and may fire projectiles. */
import { rnd, TAU } from './core/util';
import { sfx } from './core/audio';
import { defAI } from './registry';
import { spawnEShot } from './entities';

defAI('slime', (e, c) => { const v = c.def.speed * (0.35 + 0.9 * Math.abs(Math.sin(e.t * 4))); c.vx = Math.cos(c.a) * v; c.vy = Math.sin(c.a) * v; });
defAI('bat', (e, c) => { const w = Math.sin(e.t * 6) * 0.9; c.vx = Math.cos(c.a + w) * c.def.speed; c.vy = Math.sin(c.a + w) * c.def.speed; });
// Keeps 170..270 px distance, strafes, throws bones.
defAI('skel', (e, c) => {
  const sp = c.def.speed, dir = c.d > 270 ? 1 : c.d < 170 ? -1 : 0;
  if (dir) { c.vx = Math.cos(c.a) * sp * dir; c.vy = Math.sin(c.a) * sp * dir; }
  else { const s = Math.sin(e.t * 0.7) > 0 ? 1 : -1; c.vx = Math.cos(c.a + 1.57 * s) * sp * 0.7; c.vy = Math.sin(c.a + 1.57 * s) * sp * 0.7; }
  e.cd -= c.dt;
  if (e.cd <= 0) { e.cd = rnd(1.6, 2.4); e.throwT = 0.3; spawnEShot('bone', e.x, e.y, c.a, 1, true); sfx(500, 0.05, 'square', 0.02, -200); }
});
// Phase 2 below half hp: faster, shorter cooldown, denser goo rings. Alternates charge (with wind-up) and rings.
defAI('boss', (e, c) => {
  const enr = e.hp < e.max / 2, a = c.a;
  if (e.wind > 0) {
    e.wind -= c.dt;
    if (e.wind <= 0) { e.cvx = Math.cos(a) * 440; e.cvy = Math.sin(a) * 440; e.charge = 0.55; sfx(120, 0.3, 'sawtooth', 0.06, 200); }
  } else if (e.charge > 0) { e.charge -= c.dt; c.vx = e.cvx; c.vy = e.cvy; }
  else {
    const v = c.def.speed * (enr ? 1.5 : 1); c.vx = Math.cos(a) * v; c.vy = Math.sin(a) * v;
    e.cd -= c.dt;
    if (e.cd <= 0) {
      if (Math.random() < 0.5) e.wind = 0.45;
      else { spawnEShot('goo', e.x, e.y, rnd(0, TAU), enr ? 16 : 12, true); sfx(200, 0.25, 'square', 0.05, -120); }
      e.cd = enr ? 1.5 : 2.3;
    }
  }
});
