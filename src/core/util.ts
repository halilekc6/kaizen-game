/* Constants and pure helpers (no DOM, no game state). */
export const W = 960, H = 528;       // logical canvas size (overlay + 3D)
export const VW = 760;               // width of the 3D view while playing (side panel to the right)
export const T = 48;                 // world pixels per tile (game logic units)
export const SC = 1 / 24;            // world px -> Three.js units (1 tile = 2 units)
export const TAU = Math.PI * 2;
export const MAXP = 800;             // particle cap

export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const ri = (a: number, b: number) => Math.floor(rnd(a, b + 1));
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
export const angLerp = (a: number, b: number, t: number) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * t; };

/** Seeded PRNG (mulberry32). */
export function mulberry(a: number): () => number {
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/** Deterministic 0..1 noise for an integer pair (decoration). */
export function hash(c: number, r: number): number {
  let h = Math.imul(c | 0, 374761393) + Math.imul(r | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function wrapText(s: string, n: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of String(s).split(' ')) { if ((line + ' ' + w).trim().length > n) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); }
  if (line) out.push(line);
  return out;
}
/** Overlay font: >=14 uses the title face, smaller sizes the UI face. */
export const font = (s: number) => s >= 14 ? '700 ' + Math.round(s * 1.15) + 'px Cinzel, Georgia, serif' : '500 ' + Math.round(s * 1.6) + 'px Rubik, Arial, sans-serif';
