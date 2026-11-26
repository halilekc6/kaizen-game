/* Co-op presence protocol v2 (pure functions, unit tested).
   Fields: g 1=in game | rg region | nm name | c class index | x y position px | f face*100 | am aim*100 | st style | w a gear tiers |
   hp mh | dd 1=dead | sw swing counter | ac tool index | h my hits [seq, enemyIndex, dmg, ang*100]* |
   e enemy states [x, y, hp, flag]* (region host only; flag 0 idle 1 chase 2 dead 3 return 4 wind-up) |
   s enemy shot log [seq, kind, x, y, ang*100, n]* (region host only). */
import type { Presence } from '../types';

export const PROTOCOL_VERSION = 2;
const clampI = (v: unknown, a: number, b: number) => Math.max(a, Math.min(b, (Number(v) | 0)));
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
export const cleanName = (s: unknown) => typeof s === 'string' ? s.replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 16) : '';
/** Flatten tuples into one number array. */
export const flat = <T>(list: T[][]): T[] => { const o: T[] = []; for (const x of list) for (const v of x) o.push(v); return o; };
/** Highest sequence number in a flat tuple list with the given stride. */
export const maxSeq = (h: unknown, step: number) => { let mx = 0; if (Array.isArray(h)) for (let i = 0; i < h.length; i += step) mx = Math.max(mx, h[i] | 0); return mx; };

export interface Limits { classes: number; styles: number; tiers: number; tools: number; homeRegion: string }
export interface PeerState {
  inGame: true; rg: string; nm: string; c: number; x: number; y: number; face: number; aim: number; st: number; w: number; a: number;
  hp: number; mh: number; dead: boolean; sw: unknown; ac: number; hits: number[] | null; enemies: number[] | null; shots: (number | string)[] | null;
}

export function encodePresence(p: Omit<PeerState, 'inGame'> | null): Presence {
  if (!p) return { g: 0 };
  return {
    g: 1, rg: p.rg, nm: p.nm, c: p.c, x: Math.round(p.x), y: Math.round(p.y), f: Math.round(p.face * 100), am: Math.round(p.aim * 100),
    st: p.st, w: p.w, a: p.a, hp: Math.max(0, p.hp), mh: p.mh, dd: p.dead ? 1 : 0, sw: p.sw as number, ac: p.ac, h: p.hits, e: p.enemies, s: p.shots
  };
}
/** Validate and clamp a peer's presence. Returns null when the peer is not in game or the data is unusable. */
export function decodePresence(raw: unknown, L: Limits): PeerState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const pr = raw as Presence;
  if (pr.g !== 1 || !Number.isFinite(pr.x) || !Number.isFinite(pr.y)) return null;
  return {
    inGame: true, rg: typeof pr.rg === 'string' ? pr.rg : L.homeRegion, nm: cleanName(pr.nm), c: clampI(pr.c, 0, L.classes - 1),
    x: pr.x as number, y: pr.y as number, face: num(pr.f) / 100, aim: num(pr.am) / 100,
    st: clampI(pr.st, 0, L.styles - 1), w: clampI(pr.w, 0, L.tiers - 1), a: clampI(pr.a, 0, L.tiers - 1),
    hp: Math.max(0, num(pr.hp)), mh: Math.max(1, num(pr.mh) || 1), dead: pr.dd === 1, sw: pr.sw, ac: clampI(pr.ac, 0, L.tools - 1),
    hits: Array.isArray(pr.h) ? pr.h : null, enemies: Array.isArray(pr.e) ? pr.e : null, shots: Array.isArray(pr.s) ? pr.s : null
  };
}
