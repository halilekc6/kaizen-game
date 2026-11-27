/* Engine extension points used by the systems in src/sys/ (and available to content). Pure data structures:
   entities.ts / world.ts / ui.ts / render3d.ts call into these lists, so systems never have to patch engine code.
   This module imports nothing from the engine (no import cycles). */
import type { Enemy, MapObj, Region } from '../types';

type Num = () => number;
/** Per-frame system. update(dt): while playing, after the player moved, before enemies (skipped during dialogue).
    always(dt): every play frame (also during dialogue/windows and while dead). */
export interface SystemDef { id: string; order?: number; update?(dt: number): void; always?(dt: number): void }
export const SYSTEMS: SystemDef[] = [];
export function defSystem(d: SystemDef): SystemDef {
  const i = SYSTEMS.findIndex(s => s.id === d.id);
  if (i >= 0) SYSTEMS[i] = d; else SYSTEMS.push(d);
  SYSTEMS.sort((a, b) => (a.order || 0) - (b.order || 0));
  return d;
}
export function runSystems(kind: 'update' | 'always', dt: number) {
  for (const s of SYSTEMS) { const f = s[kind]; if (f) { try { f(dt); } catch (e) { console.error('[system ' + s.id + ']', e); } } }
}

/** Modifier hooks. Each list entry is consulted every frame / every hit. */
export const mods = {
  /** Player move speed multipliers (product). */
  speed: [] as Num[],
  /** Player outgoing damage multipliers (product). */
  dmgOut: [] as Num[],
  /** Incoming damage filters: return the new damage (shields absorb, potions resist). */
  dmgIn: [] as ((dmg: number, src: { x: number; y: number; kind?: string }) => number)[],
  /** Return a reason string to block attacking (e.g. 'Ge zwemt.'). */
  noAttack: [] as (() => string | null)[],
  /** Return a short label (e.g. 'te donker') when an enemy ignores this hit, else null. */
  enemyImmune: [] as ((e: Enemy) => string | null)[],
  /** Return true when the enemy's AI must not run this frame (frozen, stunned, dormant). */
  enemySkip: [] as ((e: Enemy, dt: number) => boolean)[],
  /** Enemy speed multipliers (slow spells, webs). */
  enemySpeed: [] as ((e: Enemy) => number)[],
  /** Enemy incoming damage multipliers (sneak attack x2, beams x3). */
  enemyDmg: [] as ((e: Enemy, d: number) => number)[],
  /** Aggro test override for idle enemies: true/false or null (default distance < aggro * aggroMul). */
  aggro: [] as ((e: Enemy, d: number) => boolean | null)[],
  /** Global aggro radius multipliers (night +20%). */
  aggroMul: [] as Num[],
  /** Chase target override (noise hunters, escort NPCs). */
  target: [] as ((e: Enemy) => { x: number; y: number } | null)[],
  /** Override walkability: true (solid), false (free) or null (no opinion). who = 'player' | 'enemy'. */
  solid: [] as ((c: number, r: number, fly: boolean, who: string) => boolean | null)[],
  /** Extra things enemies may target besides players (escort NPCs). */
  targets: [] as (() => { x: number; y: number }[])[],
  /** Player attack (melee arc or own projectile) touched a map object tile. */
  objHit: [] as ((o: MapObj, how: string, x: number, y: number) => void)[],
  /** Quest counter raised (count(k, n)). */
  count: [] as ((k: string, n: number) => void)[],
  /** Extra HUD drawing (after the base HUD, before windows). */
  hud: [] as ((g: CanvasRenderingContext2D) => void)[],
  /** Extra world overlay drawing (labels above things). */
  overlay: [] as ((g: CanvasRenderingContext2D) => void)[],
  /** Player was hurt (after armour): amount. */
  hurt: [] as ((dmg: number) => void)[],
  /** Minimap overlay (mx,my = minimap origin, sx,sy = px->minimap scale). */
  minimap: [] as ((g: CanvasRenderingContext2D, mx: number, my: number, sx: number, sy: number) => void)[],
  /** Region runtime built (after layout, generator, NPCs and persisted fields; before the 3D scene). */
  regionBuilt: [] as ((R: Region) => void)[],
  /** Region state is being captured into the save (leave / save). */
  regionCapture: [] as ((R: Region) => void)[],
  /** Per render frame (3D), after the world sync. */
  render: [] as ((dt: number) => void)[],
  /** Camera follow target override (rooms). */
  camTarget: [] as (() => { x: number; y: number } | null)[],
  /** Idle line for an NPC (barks); first non-null wins. */
  idleLine: [] as ((npcId: string) => string | null)[],
  /** Talk interception (closed shop, sleeping NPC): return true when handled. */
  talk: [] as ((npcId: string) => boolean)[],
  /** Quest availability extra check. */
  questAvail: [] as ((qid: string) => boolean)[],
  /** Death interception (co-op revive): return true to cancel the normal death. */
  death: [] as (() => boolean)[]
};
export const product = (l: Num[]) => { let m = 1; for (const f of l) m *= f(); return m; };
export function firstNonNull<A extends unknown[], R>(l: ((...a: A) => R | null)[], ...a: A): R | null {
  for (const f of l) { const v = f(...a); if (v !== null && v !== undefined) return v; }
  return null;
}
