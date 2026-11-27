/* Music theory helpers: scales, chords, melody parsing, PRNG. */

export type Rand = () => number;

/** mulberry32 seeded PRNG */
export function makeRand(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const mtof = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);
export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const mod = (a: number, n: number): number => ((a % n) + n) % n;

export const NOTE_PC: Record<string, number> = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11,
};

export const SCALES: Record<string, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
};

export interface Chord {
  name: string;
  /** Root pitch class (absolute, 0..11). */
  root: number;
  /** Absolute pitch classes of chord tones in stacking order (root, 3rd, 5th, 7th, ...). */
  pcs: number[];
  /** Intervals above root. */
  iv: number[];
}

const ROMAN: Record<string, number> = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };

/**
 * Parse a roman-numeral chord relative to the key root (major-scale degrees; b/# prefix alters the root).
 * Upper case = major, lower = minor, ° dim, ø half-dim, + aug. Suffix: 7, maj7, sus2, sus4, add9, 5 (open fifth).
 */
export function parseChord(tok: string, keyPc: number): Chord {
  const m = /^([b#]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(°|ø|\+)?(.*)$/.exec(tok);
  if (!m) throw new Error('KAUDIO: bad chord "' + tok + '"');
  const rootRel = mod(ROMAN[m[2].toUpperCase()] + (m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0), 12);
  const upper = m[2] === m[2].toUpperCase();
  const q = m[3] || '';
  const suf = m[4] || '';
  let iv: number[];
  if (q === '°') iv = [0, 3, 6];
  else if (q === 'ø') iv = [0, 3, 6, 10];
  else if (q === '+') iv = [0, 4, 8];
  else iv = upper ? [0, 4, 7] : [0, 3, 7];
  if (suf.indexOf('maj7') >= 0) iv.push(11);
  else if (suf.indexOf('7') >= 0 && q !== 'ø') iv.push(q === '°' ? 9 : 10);
  if (suf.indexOf('sus2') >= 0) iv[1] = 2;
  if (suf.indexOf('sus4') >= 0) iv[1] = 5;
  if (suf.indexOf('add9') >= 0) iv.push(14);
  if (suf === '5') iv = [0, 7];
  const root = mod(keyPc + rootRel, 12);
  return { name: tok, root, iv, pcs: iv.map((i) => mod(root + i, 12)) };
}

export interface BarChord { chord: Chord; start: number; len: number; }

/** Split a bar string like "Vsus4 V" into equally long chords. */
export function parseBar(bar: string, keyPc: number, bpb: number): BarChord[] {
  const toks = bar.trim().split(/\s+/);
  const len = bpb / toks.length;
  return toks.map((t, i) => ({ chord: parseChord(t, keyPc), start: i * len, len }));
}

export function chordAt(bcs: BarChord[], beat: number): Chord {
  for (let i = bcs.length - 1; i >= 0; i--) if (beat >= bcs[i].start - 1e-6) return bcs[i].chord;
  return bcs[0].chord;
}

/** Scale pitch classes adapted to a chord: chromatic chord tones replace scale tones a semitone away. */
export function chordScale(scalePcs: number[], chord: Chord): number[] {
  let set = scalePcs.slice();
  for (const c of chord.pcs) {
    if (set.indexOf(c) >= 0) continue;
    set = set.filter((s) => { const d = mod(s - c, 12); return d !== 1 && d !== 11; });
    set.push(c);
  }
  return set.sort((a, b) => a - b);
}

/** All MIDI notes with the given pitch classes in [lo, hi]. */
export function pitchesIn(pcs: number[], lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let m = Math.ceil(lo); m <= hi; m++) if (pcs.indexOf(mod(m, 12)) >= 0) out.push(m);
  return out;
}

export function nearest(list: number[], target: number): number {
  let best = list[0], bd = Infinity;
  for (const m of list) { const d = Math.abs(m - target); if (d < bd) { bd = d; best = m; } }
  return best;
}

export interface MelNote { deg: number | null; alt: number; start: number; dur: number; }

/** Parse "5/1 4/.5 b3/1 r/2" into notes; deg is 0-based scale index (token 1 -> 0, 0 -> -1). */
export function parseMelody(src: string): MelNote[] {
  const out: MelNote[] = [];
  let t = 0;
  for (const tok of src.trim().split(/\s+/)) {
    const m = /^([b#]?)(-?\d+|r)\/([\d.]+)$/.exec(tok);
    if (!m) throw new Error('KAUDIO: bad melody token "' + tok + '"');
    const dur = parseFloat(m[3]);
    if (m[2] === 'r') out.push({ deg: null, alt: 0, start: t, dur });
    else out.push({ deg: parseInt(m[2], 10) - 1, alt: m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0, start: t, dur });
    t += dur;
  }
  return out;
}

/** Scale index -> MIDI, relative to tonic MIDI. */
export function degToMidi(deg: number, alt: number, tonic: number, scale: number[]): number {
  const n = scale.length;
  return tonic + 12 * Math.floor(deg / n) + scale[mod(deg, n)] + alt;
}

/** Choose a voicing for chord pcs near `center`, voice-led from `prev`. */
export function voiceChord(ch: Chord, center: number, prev: number[] | null, spread: boolean): number[] {
  const pcs = ch.pcs.slice(0, 4);
  const cands: number[][] = [];
  for (let inv = 0; inv < pcs.length; inv++) {
    const order = pcs.slice(inv).concat(pcs.slice(0, inv));
    for (let base = center - 12; base <= center + 6; base++) {
      if (mod(base, 12) !== order[0]) continue;
      const v = [base];
      for (let i = 1; i < order.length; i++) {
        let m = v[i - 1] + 1;
        while (mod(m, 12) !== order[i]) m++;
        v.push(m);
      }
      if (spread && v.length >= 3) { v[v.length - 2] -= 12; v.sort((a, b) => a - b); }
      if (ch.iv.length === 2) v.push(v[0] + 12); // open fifth: add octave
      cands.push(v);
    }
  }
  let best = cands[0], bs = Infinity;
  for (const v of cands) {
    const avg = v.reduce((a, b) => a + b, 0) / v.length;
    let s = Math.abs(avg - center) * 0.6;
    if (prev && prev.length) {
      for (const m of v) { let d = Infinity; for (const p of prev) d = Math.min(d, Math.abs(m - p)); s += d; }
    }
    if (s < bs) { bs = s; best = v; }
  }
  return best;
}
