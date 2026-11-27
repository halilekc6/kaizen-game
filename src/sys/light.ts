/* Light & darkness (§7.2 #9) and stealth/noise (#18). In regions with `dark` the light system is active:
   isLit(x,y) is true inside any light source (my lantern, partners' lanterns, lit torches, Lichtbol orbs,
   beam tiles, extra providers). Enemies with needsLight are immune outside light. Lantern burns oil
   (fuel 0..100, refills from the fuel item), L toggles it. Noise: moving (3 tiles), sneaking with Shift
   (1 tile, half speed), attacks (5), dash (4); enemies with `hears` aggro only on noise and hunt its origin. */
import { T, dist } from '../core/util';
import { on } from '../core/events';
import { key, pressed } from '../core/input';
import { game } from '../state';
import { OBJECTS, ITEMS } from '../registry';
import type { MapObj, Enemy } from '../types';
import { econ } from '../econ/economy';
import { net } from '../net/net';
import { r3 } from '../render/render3d';
import { log, ui } from '../ui/ui';
import { cond } from './cond';
import { defSystem, mods } from './hooks';
import { sys, buffLeft } from './state';
import { onNet, netSend } from './sync';

export interface LightSrc { x: number; y: number; r: number; color?: number }
/** Extra light providers (spells, beams, glowing mushrooms): return sources in px (r in px). */
export const LIGHT_PROVIDERS: (() => LightSrc[])[] = [];
/** Additive lantern radius bonuses in tiles (potions +1, mist -1). */
export const LIGHT_BONUS: (() => number)[] = [() => buffLeft('licht') > 0 ? 1 : 0];
/** Tiles lit by beams etc. ('c,r' keys), refilled by their systems. */
export const litTiles = new Set<string>();

export const isDark = () => !!(game.R && game.R.def.dark);
const cfg = () => game.R.def.dark || {};
export const hasLantern = () => isDark() && cond(cfg().lantern || 'item:lantaarn');
export const lanternOn = () => hasLantern() && sys().lantern && sys().oil > 0;
export const lanternRadius = () => Math.max(1, (cfg().radius || 3) + LIGHT_BONUS.reduce((a, f) => a + f(), 0));
const remote = new Map<string, { on: boolean; r: number; rg: string }>();
let torches: MapObj[] = [];
/** All light sources in the current region (px). */
export function lights(): LightSrc[] {
  const out: LightSrc[] = [], P = game.P;
  if (P && lanternOn()) out.push({ x: P.x, y: P.y, r: lanternRadius() * T, color: 0xffc070 });
  for (const r of net.remote.values()) { const l = remote.get(r.peer); if (r.here && l && l.on && l.rg === game.R.id) out.push({ x: r.x, y: r.y, r: l.r * T, color: 0xffc070 }); }
  for (const o of torches) { const d = OBJECTS.get(o.k), lr = typeof d.light === 'function' ? d.light(o) : d.light || 0; if (lr > 0 && !o.hidden) out.push({ x: (o.c + 0.5) * T, y: (o.r + 0.5) * T, r: lr * T, color: 0xffa040 }); }
  for (const f of LIGHT_PROVIDERS) out.push(...f());
  return out;
}
/** Is world point (px) lit? Always true outside dark regions. */
export function isLit(x: number, y: number): boolean {
  if (!isDark()) return true;
  if (litTiles.has(Math.floor(x / T) + ',' + Math.floor(y / T))) return true;
  return lights().some(l => Math.hypot(l.x - x, l.y - y) < l.r);
}
mods.enemyImmune.push(e => e.def.needsLight && !isLit(e.x, e.y) ? 'te donker' : null);

// ---------- noise ----------
interface Noise { x: number; y: number; r: number; t: number }
const noises: Noise[] = [];
let maskT = 0, lastSwing = 0;
/** Make a noise at (px) heard within r px (Wachters). */
export function makeNoise(x: number, y: number, r: number) { if (maskT <= 0) noises.push({ x, y, r, t: game.time }); }
/** Thunder: player noise is not heard for s seconds. */
export const maskNoise = (s: number) => { maskT = Math.max(maskT, s); };
export const sneaking = () => key('ShiftLeft') || key('ShiftRight');
mods.speed.push(() => sneaking() ? 0.5 : 1);
function heard(e: Enemy): Noise | null {
  const h = e.def.hears || 0; let best: Noise | null = null;
  for (const n of noises) if (game.time - n.t < 0.4 && Math.hypot(n.x - e.x, n.y - e.y) < Math.min(n.r, h)) best = n;
  return best;
}
mods.aggro.push((e: Enemy) => { if (!e.def.hears) return null; const n = heard(e); if (n) { e.nzx = n.x; e.nzy = n.y; e.nzt = game.time; } return !!n; });
mods.target.push((e: Enemy) => {
  if (!e.def.hears || e.mode !== 'chase') return null;
  const n = heard(e); if (n) { e.nzx = n.x; e.nzy = n.y; e.nzt = game.time; }
  if (game.time - (e.nzt as number || 0) > 4) { e.mode = 'return'; e.rt = 0; return null; }
  return { x: e.nzx as number, y: e.nzy as number };
});
mods.enemyDmg.push((e, d) => e.def.hears && e.mode === 'idle' ? d * 2 : d);

// ---------- system ----------
let sendT = 0, wasOn = false;
defSystem({
  id: 'light', order: 30,
  always(dt) {
    maskT -= dt; while (noises.length && game.time - noises[0].t > 1) noises.shift();
    const P = game.P, s = sys();
    if (P && P.spd > 5) makeNoise(P.x, P.y, (sneaking() ? 1 : 3) * T);
    if (net.swing !== lastSwing) { lastSwing = net.swing; if (P) makeNoise(P.x, P.y, 5 * T); }
    if (P && P.dashT > 0) makeNoise(P.x, P.y, 4 * T);
    if (hasLantern()) {
      if (pressed.KeyL) { s.lantern = !s.lantern; log(s.lantern ? 'Lantaarn aan.' : 'Lantaarn uit.'); }
      if (s.lantern) {
        s.oil = Math.max(0, s.oil - dt * (cfg().drain === undefined ? 100 / 480 : cfg().drain!));
        const fi = cfg().fuelItem || 'olie';
        if (s.oil <= 0 && ITEMS.has(fi) && econ.removeItem(fi, 1, 'use')) { s.oil = Math.min(100, cfg().fuelPer || 25); log('Ge vult de lantaarn bij.'); }
        else if (s.oil <= 0 && !s.warned) { s.warned = 1; log('Uw lantaarn is leeg. Koop of maak lampolie.'); }
        if (s.oil > 0) s.warned = 0;
      }
    }
    const on = lanternOn();
    sendT -= dt; if (on !== wasOn || sendT <= 0) { wasOn = on; sendT = 2; netSend('lt', { rg: game.R.id, on: on ? 1 : 0, r: lanternRadius() }); }
  }
});
onNet('lt', (f, p) => { if (p && typeof p.rg === 'string') remote.set(f, { on: !!p.on, r: Math.min(8, +p.r || 3), rg: p.rg }); });
/** Add lantern fuel (0..100). */
export function addOil(n: number) { const s = sys(); s.oil = Math.min(100, s.oil + n); }
on('region:enter', () => { torches = []; const R = game.R; for (let r = 0; r < R.h; r++) for (let c = 0; c < R.w; c++) { const o = R.obj[r][c]; if (o && OBJECTS.get(o.k).light !== undefined) torches.push(o); } });

// ---------- visuals: lantern bar + point lights (constant pool, intensity only) ----------
mods.hud.push(g => {
  if (!hasLantern()) return; const s = sys();
  g.fillStyle = 'rgba(10,9,14,.7)'; g.fillRect(12, 46, 96, 6); g.fillStyle = s.lantern ? '#ffb347' : '#6a5a3a'; g.fillRect(12, 46, 96 * s.oil / 100, 6);
  ui.txt('olie ' + Math.ceil(s.oil) + (s.lantern ? '' : ' (L)'), 112, 49, 5, '#ffcf8a', 'left');
});
mods.render.push(() => {
  const pts = r3.points; if (!pts) return;
  const P = game.P, L = isDark() && P ? lights().sort((a, b) => dist(a, P) - dist(b, P)) : [];
  for (let i = 0; i < pts.length; i++) {
    const l = L[i], p = pts[i];
    if (!l) { p.intensity = 0; continue; }
    p.position.set(l.x / 24, 1.6, l.y / 24); p.distance = l.r / 24 * 1.6; p.intensity = 1.6; p.color.setHex(l.color || 0xffc070);
  }
});
