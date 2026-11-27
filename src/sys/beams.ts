/* Zonnespiegel beams (§7.2 #12): `beam` objects emit light in dir 0..7 (0 = east, clockwise), `mirror` objects
   ('/' or '\\', E rotates; host action) reflect; a player holding the Zonnespiegel (X toggles) reflects in the
   facing direction. Traced 10x per second (<= 12 segments), stops at walls/shot-blocking objects (frozen waterfalls),
   lights the tiles it crosses (light system), hits crystals/torches (onHit 'beam') and damages enemies on the path
   (region host, x def.beamMult). */
import { T } from '../core/util';
import { on } from '../core/events';
import { pressed } from '../core/input';
import { game } from '../state';
import { defObject } from '../registry';
import type { MapObj } from '../types';
import { shotBlocked } from '../world';
import { hitObj, damageEnemy } from '../entities';
import { log } from '../ui/ui';
import { cond } from './cond';
import { defSystem } from './hooks';
import { setLines } from './visual';
import { litTiles } from './light';
import { act, defAct } from './dungeon';
import { coop } from './sync';

const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
export const MIRROR = { req: 'item:zonnespiegel' };
/** Reflect a direction index on a mirror '/' or '\\' (pure; screen coords, y down). */
export function reflect(dir: number, m: string): number {
  const [dx, dy] = DIRS[dir], nd = m === '/' ? [-dy, -dx] : [dy, dx];
  return DIRS.findIndex(d => d[0] === nd[0] && d[1] === nd[1]);
}
defObject('beam', { model: 'beamsrc', minimap: '#fff2a0' });
defObject('mirror', {
  model: 'mirror', sysPersist: ['m'], hostAuth: true, minimap: '#cfe8ff', init(o) { o.m = o.m === '\\' ? '\\' : '/'; },
  interact: o => act(o, 'rotate'), prompt: () => '[E] Spiegel draaien'
});
defAct('mirror', (o, a) => { if (a === 'rotate') o.m = o.m === '/' ? '\\' : '/'; });
let sources: MapObj[] = [], t = 0, dmgT = 0, held = false;
export const beamTiles = () => litTiles;
function trace() {
  litTiles.clear(); const segs: number[][] = [], R = game.R, P = game.P;
  const pc = P ? Math.floor(P.x / T) : -1, pr = P ? Math.floor(P.y / T) : -1;
  const pdir = P ? ((Math.round(P.face / (Math.PI / 4)) % 8) + 8) % 8 : 0;
  for (const s of sources) {
    if (s.hidden || (s.when && !cond(s.when))) continue;
    let c = s.c, r = s.r, dir = (s.dir | 0) % 8, sx = (c + 0.5) * T, sy = (r + 0.5) * T, guard = 0;
    const seen = new Set<string>();
    while (guard++ < 80 && segs.length < 12) {
      c += DIRS[dir][0]; r += DIRS[dir][1];
      const k = c + ',' + r + ',' + dir; if (seen.has(k)) break; seen.add(k);
      if (c < 0 || r < 0 || c >= R.w || r >= R.h) break;
      const x = (c + 0.5) * T, y = (r + 0.5) * T, o = R.obj[r][c];
      litTiles.add(c + ',' + r);
      if (o && o.k === 'mirror') { segs.push([sx, sy, x, y]); sx = x; sy = y; dir = reflect(dir, o.m); continue; }
      if (held && c === pc && r === pr && pdir !== dir) { segs.push([sx, sy, x, y]); sx = x; sy = y; dir = pdir; continue; }
      if (o && (o.k === 'crystal' || o.k === 'torch')) { hitObj(o, 'beam', x, y); segs.push([sx, sy, x, y]); sx = -1; break; }
      if (shotBlocked(x, y)) { segs.push([sx, sy, x - DIRS[dir][0] * T / 2, y - DIRS[dir][1] * T / 2]); sx = -1; break; }
    }
    if (sx >= 0) segs.push([sx, sy, (c + 0.5) * T, (r + 0.5) * T]);
  }
  setLines('beam', segs, 0xfff2a0, 1.3, 0.22);
}
defSystem({
  id: 'beams', order: 45,
  always(dt) {
    if (pressed.KeyX && cond(MIRROR.req)) { held = !held; log(held ? 'Ge heft de Zonnespiegel.' : 'Spiegel weg.'); }
    if (!sources.length) return;
    t -= dt; if (t <= 0) { t = 0.1; trace(); }
    dmgT -= dt;
    if (dmgT <= 0 && coop.host()) { dmgT = 0.5; for (const e of game.enemies) if (!e.dead && litTiles.has(Math.floor(e.x / T) + ',' + Math.floor(e.y / T))) damageEnemy(e, Math.round(5 * (e.def.beamMult || 1)), 0, game.S.style); }
  }
});
on('region:enter', () => { const R = game.R; sources = []; litTiles.clear(); setLines('beam', []); for (let r = 0; r < R.h; r++) for (let c = 0; c < R.w; c++) { const o = R.obj[r][c]; if (o && o.k === 'beam') sources.push(o); } });
