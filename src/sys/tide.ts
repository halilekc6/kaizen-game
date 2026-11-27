/* Tide (§7.2 #10): RegionDef.tide = { heights: digit rows ('0'-'9', other chars never flood) | (c,r)=>h,
   table: [[hour, level], ...] (step function on the clock), level?() override, swim (player speed while
   swimming, default 0.4), color }. A tile floods when height < level. Flooded tiles: enemies can't enter (except
   fly/swims) and are pushed to dry land, players swim (slow, no attacks). Event 'tide' (level, old). */
import * as THREE from 'three';
import { T } from '../core/util';
import { emit, on } from '../core/events';
import { game } from '../state';
import { defObject } from '../registry';
import { r3 } from '../render/render3d';
import { log } from '../ui/ui';
import { defCondTerm, cmpArg, cmp } from './cond';
import { defSystem, mods } from './hooks';
import { clock } from './clock';
import { onNet, netSend, coop } from './sync';

const cfg = () => game.R && game.R.def.tide;
let override: number | null = null, cur = 0, flooded = new Set<number>(), checkT = 0, mesh: THREE.Object3D | null = null;
/** Player swim speed multipliers (Zoutdrank 0.8 instead of 0.4: return the factor to multiply the base with). */
export const SWIM_MULT: (() => number)[] = [];
/** Tide level from a table at minute m (pure). */
export function tideFromTable(table: [number, number][], m: number): number {
  const t = table.slice().sort((a, b) => a[0] - b[0]); if (!t.length) return 0;
  let lv = t[t.length - 1][1]; for (const [h, l] of t) if (h * 60 <= m) lv = l; return lv;
}
export function heightAt(c: number, r: number): number {
  const t = cfg(); if (!t) return 99;
  if (typeof t.heights === 'function') return t.heights(c, r);
  const ch = (t.heights[r] || '')[c]; return ch >= '0' && ch <= '9' ? +ch : 99;
}
/** Current tide level in this region (0 without tide). */
export function tideLevel(): number {
  const t = cfg(); if (!t) return 0;
  if (override !== null) return override;
  if (t.level) return t.level();
  return t.table ? tideFromTable(t.table, clock.now()) : 0;
}
/** Force the tide (boss arena flooding, puzzles); null = back to the clock. Region host broadcasts it. */
export function setTide(level: number | null, broadcast = true) { override = level; checkT = 0; if (broadcast && coop.host()) netSend('tide', { rg: game.R.id, l: level }); }
onNet('tide', (_f, p) => { if (p && game.R && p.rg === game.R.id) { override = p.l === null ? null : +p.l; checkT = 0; } });
export const isFlooded = (c: number, r: number) => flooded.has(r * 4096 + c);
/** Next time (minute of day) the table reaches its lowest level, or null. */
export function nextLow(): number | null {
  const t = cfg(); if (!t || !t.table || !t.table.length) return null;
  const min = Math.min(...t.table.map(e => e[1])), now = clock.now();
  const hs = t.table.filter(e => e[1] === min).map(e => e[0] * 60).sort((a, b) => a - b);
  return hs.find(h => h > now) ?? hs[0];
}
defCondTerm('tide', arg => { const [, op, n] = cmpArg('t' + arg); return cmp(tideLevel(), op, n); });
mods.solid.push((c, r, fly, who) => {
  if (!flooded.size || !isFlooded(c, r)) return null;
  if (who === 'player') return game.R.obj[r][c] ? null : false;
  if (fly || who === 'swimmer') return null;
  return true;
});
export const swimming = () => { const P = game.P; return !!P && isFlooded(Math.floor(P.x / T), Math.floor(P.y / T)); };
mods.speed.push(() => { if (!swimming()) return 1; const t = cfg(); let m = (t && t.swim) || 0.4; for (const f of SWIM_MULT) m *= f(); return Math.min(1, m); });
mods.noAttack.push(() => swimming() ? 'Ge zwemt. Zo kunt ge niet vechten.' : null);

function recompute() {
  const R = game.R, t = cfg(); flooded = new Set();
  if (t) for (let r = 0; r < R.h; r++) for (let c = 0; c < R.w; c++) if (heightAt(c, r) < cur) flooded.add(r * 4096 + c);
  if (coop.host()) for (const e of game.enemies) {
    if (e.dead || e.def.fly || e.def.swims) continue;
    const c = Math.floor(e.x / T), r = Math.floor(e.y / T); if (!isFlooded(c, r)) continue;
    const dry = nearestDry(c, r);
    if (dry) { e.x = (dry[0] + 0.5) * T; e.y = (dry[1] + 0.5) * T; } else { e.dead = true; e.resp = 20; }
  }
  rebuildMesh();
}
function nearestDry(c0: number, r0: number): [number, number] | null {
  for (let d = 1; d < 10; d++) for (let dr = -d; dr <= d; dr++) for (let dc = -d; dc <= d; dc++) {
    if (Math.max(Math.abs(dc), Math.abs(dr)) !== d) continue;
    const c = c0 + dc, r = r0 + dr; if (c < 0 || r < 0 || c >= game.R.w || r >= game.R.h) continue;
    if (!isFlooded(c, r) && !game.R.obj[r][c]) return [c, r];
  }
  return null;
}
function rebuildMesh() {
  if (mesh && mesh.parent) mesh.parent.remove(mesh);
  if (mesh) { const m = mesh as THREE.InstancedMesh; m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
  mesh = null;
  if (!r3.ok || !flooded.size || !r3.world3()) return;
  const t = cfg()!, g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: t.color || 0x3a7ab0, transparent: true, opacity: 0.72, roughness: 0.2, metalness: 0.1 }), flooded.size);
  const M4 = new THREE.Matrix4(); let i = 0;
  for (const k of flooded) { M4.makeTranslation((k % 4096 + 0.5) * 2, 0.08 + cur * 0.04, (Math.floor(k / 4096) + 0.5) * 2); m.setMatrixAt(i++, M4); }
  r3.world3().add(m); mesh = m;
}
defSystem({
  id: 'tide', order: 25,
  always(dt) {
    if (!cfg()) return;
    checkT -= dt; if (checkT > 0) return; checkT = 0.5;
    const lv = tideLevel(); if (lv === cur && mesh) return;
    const old = cur; cur = lv; recompute();
    if (old !== lv) { emit('tide', lv, old); if (swimming()) log('Het water komt op. Ge zwemt.'); }
  }
});
on('region:enter', () => { override = null; mesh = null; cur = cfg() ? tideLevel() : 0; flooded = new Set(); if (cfg()) recompute(); });
defObject('tidepost', {
  model: 'tidepost', minimap: '#c9a54a',
  interact: () => { const n = nextLow(); log('Getij: niveau ' + tideLevel() + (n === null ? '.' : '. Volgende eb om ' + clock.text(n) + '.')); },
  prompt: () => '[E] Getijdenpaal (niveau ' + tideLevel() + ')'
});
