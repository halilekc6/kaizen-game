/* Versioned save state: creation, migration from older versions, validation, saving, autosave. */
import { T } from '../core/util';
import { emit } from '../core/events';
import { game } from '../state';
import { CLASSES, REGIONS, WORLD } from '../registry';
import type { SaveState } from '../types';
import { capture } from '../world';
import { store } from './store';

export const SAVE_VERSION = 2;

/** Fresh save for a class id, at the home region's spawn. */
export function newState(clsId: string): SaveState {
  const cl = CLASSES.get(clsId), sp = REGIONS.get(WORLD.home).spawn || [0, 0];
  return {
    v: 2, cls: clsId, xp: {}, inv: {}, bank: {}, gold: 0, gear: { wep: 0, arm: 0 }, style: cl.style || 0, hp: 0,
    region: WORLD.home, x: sp[0] * T, y: sp[1] * T,
    q: {}, cnt: {}, flags: {}, unlocked: {}, rs: {}, deaths: 0, time: 0, won: false
  };
}

type Raw = Record<string, any>;
/** MIGRATE[v](save of version v) -> save of version v+1. */
export const MIGRATE: Record<number, (s: Raw) => Raw> = {
  1(s) {
    const done = (id: string) => !!(s.q && s.q[id] && s.q[id].s === 'done');
    return {
      v: 2, cls: CLASSES.order[s.cls | 0], xp: s.xp, inv: s.inv, bank: {}, gold: 0, gear: { wep: s.wep | 0, arm: s.arm | 0 }, style: s.style | 0, hp: s.hp,
      region: 'dal', x: s.x, y: s.y, q: s.q, cnt: s.cnt, flags: done('q6') ? { poort_troonzaal: true } : {}, unlocked: {}, rs: {},
      deaths: s.deaths | 0, time: s.time || 0, won: !!s.won
    };
  }
};

/** Upgrade and validate any stored object; null when unusable (pure apart from registry lookups). */
export function migrate(raw: unknown): SaveState | null {
  let s = raw as Raw | null;
  if (!s || typeof s !== 'object' || typeof s.v !== 'number') return null;
  while (s && s.v < SAVE_VERSION) { const f: ((s: Raw) => Raw) | undefined = MIGRATE[s.v]; if (!f) return null; s = f(s); }
  if (!s || s.v !== SAVE_VERSION) return null;
  if (!CLASSES.has(s.cls) || !s.xp || !s.inv || !s.q || !s.cnt || !s.gear) return null;
  s.flags = s.flags || {}; s.unlocked = s.unlocked || {}; s.rs = s.rs || {}; s.bank = s.bank || {}; s.gold = s.gold || 0;
  if (!REGIONS.has(s.region)) { s.region = WORLD.home; s.x = s.y = 0; }
  return s as SaveState;
}
export async function loadGame(): Promise<SaveState | null> { try { return migrate(await store.load()); } catch (e) { return null; } }

/** Snapshot player + region state into S and persist it. */
export function save() {
  const S = game.S, P = game.P;
  if (!S || !P || !game.R) return;
  S.x = P.x; S.y = P.y; S.hp = P.hp; S.region = game.R.id;
  capture(game.R);
  store.save(S).catch(e => console.warn('save failed', e));
  emit('save', S);
}
let saveT = 0;
export function autosave(dt: number) { saveT += dt; if (saveT > 5) { saveT = 0; save(); } }
export function resetAutosave() { saveT = 0; }
