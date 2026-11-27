/* Persistent state of the engine systems, stored in the save as S.sys (unknown fields survive save migration). */
import { game } from '../state';

export interface RegionSys { o: Record<string, Record<string, unknown>>; sig: Record<string, number>; keys: number; big: number }
export interface SysSave {
  /** in-game minutes since the start (day = 1440). New saves start at 08:00 of day 0. */ clock: number;
  rs: Record<string, RegionSys>; chest: Record<string, number>; clues: Record<string, number>; spells: Record<string, number>; spell: string;
  oil: number; lantern: boolean; buffs: Record<string, number>; sc: Record<string, number>; seen: Record<string, string>;
  ending: string; wx: Record<string, string>; unl: Record<string, number>; warned?: number; [k: string]: unknown;
}
/** S.sys with defaults filled in (works on old saves). */
export function sys(): SysSave {
  const S = game.S as { sys?: Partial<SysSave> };
  const s = S.sys || (S.sys = {});
  if (s.clock === undefined) s.clock = 8 * 60;
  s.rs = s.rs || {}; s.chest = s.chest || {}; s.clues = s.clues || {}; s.spells = s.spells || {}; s.spell = s.spell || '';
  if (s.oil === undefined) s.oil = 100; if (s.lantern === undefined) s.lantern = true;
  s.buffs = s.buffs || {}; s.sc = s.sc || {}; s.seen = s.seen || {}; s.ending = s.ending || ''; s.wx = s.wx || {}; s.unl = s.unl || {};
  return s as SysSave;
}
/** Saved system state of a region (dungeon objects, signals, shared keys). */
export function regionSys(id: string): RegionSys {
  const rs = sys().rs; return rs[id] || (rs[id] = { o: {}, sig: {}, keys: 0, big: 0 });
}
/** Timed buffs (potions, spells): seconds of play time left. */
export const buffLeft = (id: string) => Math.max(0, (sys().buffs[id] || 0) - game.S.time);
export function addBuff(id: string, secs: number) { sys().buffs[id] = game.S.time + secs; }
