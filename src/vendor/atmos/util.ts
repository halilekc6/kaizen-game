/** Small shared helpers (no state). */
import { Color } from 'three';
import type { ColorLike } from './presets';

/** Deterministic PRNG (same algorithm as the engine's `mulberry`). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Set `c` from an sRGB hex/CSS colour and convert to linear (r128 has no ColorManagement). */
export function setLin(c: Color, x: ColorLike): Color {
  return c.set(x as never).convertSRGBToLinear();
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
