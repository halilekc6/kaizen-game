/* Mutable runtime state shared by the engine modules. S = save state, P = player, R = current region. */
import type { SaveState, Player, Region, Enemy, PShot, EShot, Particle, FloatText, GameStateName, MapObj } from './types';

export const game = {
  state: 'title' as GameStateName,
  /** Seconds since boot (drives animations). */
  time: 0,
  S: null as unknown as SaveState,
  P: null as unknown as Player,
  R: null as unknown as Region,
  enemies: [] as Enemy[],
  shots: [] as PShot[],
  eshots: [] as EShot[],
  parts: [] as Particle[],
  floats: [] as FloatText[],
  fx: { shake: 0, slash: null as null | { ang: number; t: number } },
  near: null as null | { o: MapObj; c: number; r: number },
  aimPt: null as null | { x: number; y: number },
  deadT: 0
};
/** True when a player exists and the game world is active. */
export const inGame = () => !!game.P && (game.state === 'play' || game.state === 'dead' || game.state === 'win');

import { emit } from './core/events';
/** Switch the top-level state machine (title, class, play, dead, win). Emits 'state'. */
export function setState(s: GameStateName) { const old = game.state; game.state = s; if (old !== s) emit('state', s, old); }
