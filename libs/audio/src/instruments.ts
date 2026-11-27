/* Instruments: data-driven synth patches, drum kit, ambient one-shots. All built from oscillators + noise. */
import { Engine, VoicePool, adsr, perc } from './core';
import { Patch } from './types';
import { mtof, Rand, pitchesIn } from './theory';

export const PATCHES: Record<string, Patch> = {
  pad: { osc: [{ type: 'sawtooth', detune: -8 }, { type: 'sawtooth', detune: 8 }], a: 0.9, d: 1.2, s: 0.75, r: 1.6, filter: { f: 700, q: 0.4, key: 0.3 }, vib: 5, gain: 0.16 },
  warmpad: { osc: [{ type: 'triangle', detune: -6 }, { type: 'sawtooth', detune: 6, gain: 0.35 }], a: 0.7, d: 1, s: 0.8, r: 1.4, filter: { f: 1100, q: 0.3, key: 0.2 }, vib: 4, gain: 0.26 },
  strings: { osc: [{ type: 'sawtooth', detune: -6 }, { type: 'sawtooth', detune: 7 }], a: 0.35, d: 0.6, s: 0.85, r: 0.9, filter: { f: 1500, q: 0.5, key: 0.4 }, vib: 9, gain: 0.15 },
  choir: { osc: [{ type: 'triangle', detune: -9 }, { type: 'triangle', detune: 9 }, { type: 'sine', ratio: 2, gain: 0.25 }], a: 1.1, d: 1, s: 0.85, r: 1.8, filter: { type: 'lowpass', f: 1600, q: 1.2 }, vib: 7, gain: 0.3 },
  glasspad: { osc: [{ type: 'sine' }, { type: 'sine', ratio: 2.001, gain: 0.3 }, { type: 'triangle', ratio: 3, gain: 0.08 }], a: 1.4, d: 1, s: 0.8, r: 2.2, vib: 3, gain: 0.3 },
  drone: { osc: [{ type: 'sawtooth', detune: -11 }, { type: 'sawtooth', detune: 10 }, { type: 'sine', ratio: 0.5, gain: 0.8 }], a: 2.5, d: 1, s: 0.9, r: 3.5, filter: { f: 320, q: 2.5, key: 0 }, vib: 6, gain: 0.2 },
  brass: { osc: [{ type: 'sawtooth' }, { type: 'sawtooth', detune: 9, gain: 0.6 }], a: 0.05, d: 0.35, s: 0.7, r: 0.3, filter: { f: 500, q: 1.2, env: 2600, envDecay: 0.45, key: 0.5 }, vib: 7, gain: 0.2 },
  horn: { osc: [{ type: 'sawtooth' }, { type: 'triangle', gain: 0.8 }], a: 0.12, d: 0.4, s: 0.75, r: 0.6, filter: { f: 450, q: 0.8, env: 900, envDecay: 0.6, key: 0.4 }, vib: 6, gain: 0.24 },
  flute: { osc: [{ type: 'sine' }, { type: 'triangle', ratio: 2, gain: 0.12 }, { type: 'sine', ratio: 3, gain: 0.05 }], a: 0.07, d: 0.2, s: 0.85, r: 0.22, noise: 0.06, noiseF: 2500, vib: 12, gain: 0.32 },
  reed: { osc: [{ type: 'square' }, { type: 'sine', ratio: 0.5, gain: 0.3 }], a: 0.09, d: 0.3, s: 0.8, r: 0.25, filter: { f: 900, q: 1.5, key: 0.6 }, vib: 14, gain: 0.17 },
  harp: { osc: [{ type: 'triangle' }, { type: 'sine', ratio: 2, gain: 0.25 }], a: 0.003, d: 1.1, s: 0, r: 0.5, filter: { f: 1400, q: 0.6, env: 2500, envDecay: 0.25, key: 0.5 }, gain: 0.38 },
  pluck: { osc: [{ type: 'sawtooth' }, { type: 'triangle', gain: 0.6 }], a: 0.002, d: 0.45, s: 0, r: 0.2, filter: { f: 600, q: 1, env: 3000, envDecay: 0.18, key: 0.5 }, gain: 0.24 },
  pizz: { osc: [{ type: 'triangle' }, { type: 'sawtooth', gain: 0.3 }], a: 0.003, d: 0.25, s: 0, r: 0.12, filter: { f: 700, q: 0.8, env: 1600, envDecay: 0.12 }, gain: 0.4 },
  bell: { osc: [{ type: 'sine' }], fm: { ratio: 3.5, index: 2.2, decay: 1.4 }, a: 0.002, d: 2.6, s: 0, r: 1.2, gain: 0.3 },
  glass: { osc: [{ type: 'sine' }, { type: 'sine', ratio: 4.01, gain: 0.12 }], fm: { ratio: 7.01, index: 0.9, decay: 0.5 }, a: 0.002, d: 2.2, s: 0, r: 1.5, gain: 0.28 },
  musicbox: { osc: [{ type: 'sine' }, { type: 'sine', ratio: 3, gain: 0.08 }], fm: { ratio: 5, index: 0.6, decay: 0.25 }, a: 0.002, d: 1.4, s: 0, r: 0.7, gain: 0.32 },
  marimba: { osc: [{ type: 'sine' }, { type: 'sine', ratio: 3.98, gain: 0.18 }], fm: { ratio: 1, index: 0.5, decay: 0.08 }, a: 0.002, d: 0.55, s: 0, r: 0.25, gain: 0.42 },
  bass: { osc: [{ type: 'triangle' }, { type: 'sawtooth', gain: 0.35 }], a: 0.01, d: 0.35, s: 0.6, r: 0.15, filter: { f: 260, q: 0.8, env: 500, envDecay: 0.15, key: 0.3 }, gain: 0.5 },
  subbass: { osc: [{ type: 'sine' }, { type: 'triangle', ratio: 2, gain: 0.12 }], a: 0.02, d: 0.3, s: 0.8, r: 0.3, gain: 0.55 },
  stab: { osc: [{ type: 'sawtooth', detune: -7 }, { type: 'sawtooth', detune: 7 }], a: 0.006, d: 0.18, s: 0.15, r: 0.12, filter: { f: 700, q: 1, env: 2400, envDecay: 0.14 }, gain: 0.18 },
  lead: { osc: [{ type: 'square', detune: -4 }, { type: 'sawtooth', detune: 4, gain: 0.5 }], a: 0.02, d: 0.3, s: 0.7, r: 0.2, filter: { f: 900, q: 1.5, env: 1800, envDecay: 0.3, key: 0.5 }, vib: 10, gain: 0.14 },
};

export interface PlayCtx { lfo?: AudioNode; pool?: VoicePool; }

/** Play one note of a patch. */
export function playNote(E: Engine, dest: AudioNode, t: number, midi: number, dur: number, vel: number, P: Patch, pc: PlayCtx = {}): void {
  const v = E.voice(dest, pc.pool);
  const f = mtof(midi);
  const end = t + dur + P.r + 0.03;
  let tgt: AudioNode = v.out;
  if (P.filter) {
    const F = P.filter;
    const base = Math.min(18000, F.f * Math.pow(f / 261.6, F.key ?? 0));
    const fl = v.filter(F.type ?? 'lowpass', base, F.q ?? 0.707);
    if (F.env) {
      fl.frequency.setValueAtTime(Math.min(18000, base + F.env * (0.5 + vel)), t);
      fl.frequency.setTargetAtTime(base, t + 0.005, (F.envDecay ?? 0.3) / 3);
    }
    fl.connect(v.out); tgt = fl;
  }
  const amp = v.gain(0); amp.connect(tgt);
  adsr(amp.gain, t, dur, vel * (P.gain ?? 1), P.a, P.d, P.s, P.r);
  let fmg: GainNode | null = null;
  if (P.fm) {
    const mo = v.osc('sine', f * P.fm.ratio, t, end);
    fmg = v.gain(0); mo.connect(fmg);
    fmg.gain.setValueAtTime(P.fm.index * f * (0.6 + vel * 0.6), t);
    fmg.gain.setTargetAtTime(P.fm.index * f * 0.05, t, P.fm.decay / 3);
  }
  let vg: GainNode | null = null;
  if (P.vib && pc.lfo) { vg = v.gain(P.vib); v.link(pc.lfo, vg); }
  for (const L of P.osc) {
    const o = v.osc(L.type, f * (L.ratio ?? 1), t, end, L.detune ?? 0);
    if (P.glide) {
      o.frequency.setValueAtTime(f * (L.ratio ?? 1) * Math.pow(2, P.glide / 12), t);
      o.frequency.exponentialRampToValueAtTime(f * (L.ratio ?? 1), t + (P.glideTime ?? 0.08));
    }
    if (fmg) fmg.connect(o.frequency);
    if (vg) vg.connect(o.detune);
    if (L.gain != null && L.gain !== 1) { const g = v.gain(L.gain); o.connect(g); g.connect(amp); } else o.connect(amp);
  }
  if (P.noise) {
    const n = v.noise(t, t + Math.min(dur, 0.25) + 0.12);
    const bp = v.filter('bandpass', P.noiseF ?? 2000, 1.2);
    const ng = v.gain(0);
    n.connect(bp); bp.connect(ng); ng.connect(tgt);
    perc(ng.gain, t, vel * P.noise * 2, 0.02, 0.2);
  }
}

/* ------------------------------------------------------------------ drums */
type DrumFn = (E: Engine, dest: AudioNode, t: number, vel: number, root: number) => void;

function tone(E: Engine, dest: AudioNode, t: number, type: OscillatorType, f0: number, f1: number, glideT: number, peak: number, dec: number, pool?: VoicePool): void {
  const v = E.voice(dest, pool);
  const o = v.osc(type, f0, t, t + dec * 1.3 + 0.02);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + glideT);
  const g = v.gain(0); o.connect(g); g.connect(v.out);
  perc(g.gain, t, peak, 0.002, dec);
}
function noiseHit(E: Engine, dest: AudioNode, t: number, ftype: BiquadFilterType, f: number, q: number, peak: number, a: number, dec: number, brown = false, pool?: VoicePool): void {
  const v = E.voice(dest, pool);
  const n = v.noise(t, t + a + dec * 1.3 + 0.02, brown);
  const fl = v.filter(ftype, f, q); const g = v.gain(0);
  n.connect(fl); fl.connect(g); g.connect(v.out);
  perc(g.gain, t, peak, a, dec);
}

export const DRUMS: Record<string, DrumFn> = {
  kick: (E, d, t, v) => { tone(E, d, t, 'sine', 160, 42, 0.1, 0.9 * v, 0.38); noiseHit(E, d, t, 'highpass', 3000, 0.7, 0.08 * v, 0.001, 0.012); },
  snare: (E, d, t, v) => { noiseHit(E, d, t, 'bandpass', 2200, 0.6, 0.55 * v, 0.001, 0.19); tone(E, d, t, 'triangle', 220, 160, 0.05, 0.35 * v, 0.09); },
  hat: (E, d, t, v) => noiseHit(E, d, t, 'highpass', 7500, 0.8, 0.22 * v, 0.001, 0.045),
  ohat: (E, d, t, v) => noiseHit(E, d, t, 'highpass', 7000, 0.8, 0.18 * v, 0.002, 0.3),
  shaker: (E, d, t, v) => noiseHit(E, d, t, 'bandpass', 6500, 1.6, 0.25 * v, 0.012, 0.07),
  brush: (E, d, t, v) => noiseHit(E, d, t, 'bandpass', 3800, 0.9, 0.16 * v, 0.008, 0.12),
  rim: (E, d, t, v) => { tone(E, d, t, 'triangle', 1100, 900, 0.01, 0.25 * v, 0.03); noiseHit(E, d, t, 'bandpass', 2600, 2, 0.15 * v, 0.001, 0.025); },
  taiko: (E, d, t, v) => { tone(E, d, t, 'sine', 105, 58, 0.15, 1.0 * v, 0.6); noiseHit(E, d, t, 'lowpass', 700, 0.7, 0.35 * v, 0.002, 0.09, true); },
  tom: (E, d, t, v) => tone(E, d, t, 'sine', 170, 105, 0.12, 0.7 * v, 0.32),
  lowtom: (E, d, t, v) => tone(E, d, t, 'sine', 110, 70, 0.14, 0.8 * v, 0.4),
  heart: (E, d, t, v) => { tone(E, d, t, 'sine', 70, 45, 0.08, 0.7 * v, 0.22); tone(E, d, t + 0.18, 'sine', 62, 42, 0.08, 0.5 * v, 0.25); },
  timp: (E, d, t, v, root) => { const f = mtof(36 + root); tone(E, d, t, 'sine', f * 1.06, f, 0.05, 0.8 * v, 0.9); tone(E, d, t, 'sine', f * 1.5, f * 1.49, 0.05, 0.2 * v, 0.4); noiseHit(E, d, t, 'lowpass', 400, 0.7, 0.2 * v, 0.002, 0.05, true); },
  crash: (E, d, t, v) => { noiseHit(E, d, t, 'highpass', 4500, 0.5, 0.25 * v, 0.003, 1.6); noiseHit(E, d, t, 'bandpass', 8000, 3, 0.1 * v, 0.003, 1.0); },
  swell: (E, d, t, v) => {
    const vc = E.voice(d); const n = vc.noise(t, t + 1.3); const fl = vc.filter('highpass', 3000, 0.5); const g = vc.gain(0);
    n.connect(fl); fl.connect(g); g.connect(vc.out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2 * v, t + 1.1); g.gain.linearRampToValueAtTime(0, t + 1.2);
  },
  clap: (E, d, t, v) => { for (let i = 0; i < 3; i++) noiseHit(E, d, t + i * 0.011, 'bandpass', 1500, 1, 0.3 * v, 0.001, i === 2 ? 0.12 : 0.012); },
};

/* ------------------------------------------------------------------ ambient one-shots */
export interface AmbInfo { chordPcs: number[]; rand: Rand; pitch: number; }
type AmbFn = (E: Engine, dest: AudioNode, t: number, vel: number, info: AmbInfo) => void;

export const AMBIENT: Record<string, AmbFn> = {
  croak: (E, d, t, vel, I) => {
    const v = E.voice(d); const f = (110 + I.rand() * 90) * I.pitch; const pulses = 3 + Math.floor(I.rand() * 5);
    const len = pulses * 0.045 + 0.1;
    const o = v.osc('sawtooth', f, t, t + len); o.frequency.linearRampToValueAtTime(f * 0.85, t + len);
    const fl = v.filter('lowpass', 900, 3); const g = v.gain(0);
    o.connect(fl); fl.connect(g); g.connect(v.out);
    g.gain.setValueAtTime(0, t);
    for (let i = 0; i < pulses; i++) { const tt = t + i * 0.045; g.gain.linearRampToValueAtTime(0.28 * vel, tt + 0.008); g.gain.linearRampToValueAtTime(0.02 * vel, tt + 0.04); }
    g.gain.linearRampToValueAtTime(0, t + len);
  },
  drip: (E, d, t, vel, I) => {
    const v = E.voice(d); const f = (900 + I.rand() * 1400) * I.pitch;
    const o = v.osc('sine', f, t, t + 0.2); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + 0.06);
    const g = v.gain(0); o.connect(g); g.connect(v.out); perc(g.gain, t, 0.25 * vel, 0.002, 0.12);
  },
  bubble: (E, d, t, vel, I) => {
    const v = E.voice(d); const f = (250 + I.rand() * 300) * I.pitch;
    const o = v.osc('sine', f, t, t + 0.15); o.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.09);
    const g = v.gain(0); o.connect(g); g.connect(v.out); perc(g.gain, t, 0.18 * vel, 0.005, 0.09);
  },
  bird: (E, d, t, vel, I) => {
    const v = E.voice(d); const n = 2 + Math.floor(I.rand() * 4); const base = (2600 + I.rand() * 1400) * I.pitch;
    const o = v.osc('sine', base, t, t + n * 0.11 + 0.05); const g = v.gain(0); o.connect(g); g.connect(v.out);
    g.gain.setValueAtTime(0, t);
    for (let i = 0; i < n; i++) {
      const tt = t + i * 0.11, up = I.rand() > 0.5;
      o.frequency.setValueAtTime(base * (up ? 0.85 : 1.15), tt); o.frequency.exponentialRampToValueAtTime(base * (up ? 1.2 : 0.8), tt + 0.07);
      g.gain.linearRampToValueAtTime(0.07 * vel, tt + 0.015); g.gain.linearRampToValueAtTime(0, tt + 0.08);
    }
  },
  cricket: (E, d, t, vel, I) => {
    const v = E.voice(d); const f = (4200 + I.rand() * 600); const n = 3 + Math.floor(I.rand() * 3);
    const o = v.osc('sine', f, t, t + n * 0.035 + 0.05); const g = v.gain(0); o.connect(g); g.connect(v.out);
    g.gain.setValueAtTime(0, t);
    for (let i = 0; i < n; i++) { const tt = t + i * 0.035; g.gain.linearRampToValueAtTime(0.05 * vel, tt + 0.006); g.gain.linearRampToValueAtTime(0, tt + 0.022); }
  },
  owl: (E, d, t, vel, I) => {
    for (let k = 0; k < 2; k++) {
      const v = E.voice(d); const tt = t + k * 0.5; const f = (k ? 340 : 390) * I.pitch;
      const o = v.osc('sine', f, tt, tt + 0.5); o.frequency.linearRampToValueAtTime(f * 0.93, tt + 0.42);
      const g = v.gain(0); o.connect(g); g.connect(v.out);
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(0.12 * vel, tt + 0.08); g.gain.linearRampToValueAtTime(0, tt + 0.42);
    }
  },
  gust: (E, d, t, vel, I) => {
    const v = E.voice(d); const len = 3 + I.rand() * 3;
    const n = v.noise(t, t + len + 0.1); const bp = v.filter('bandpass', 350, 2.5); const g = v.gain(0);
    n.connect(bp); bp.connect(g); g.connect(v.out);
    bp.frequency.setValueAtTime(300, t); bp.frequency.linearRampToValueAtTime(700 + I.rand() * 600, t + len * 0.5); bp.frequency.linearRampToValueAtTime(350, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35 * vel, t + len * 0.45); g.gain.linearRampToValueAtTime(0, t + len);
  },
  crystal: (E, d, t, vel, I) => {
    const list = pitchesIn(I.chordPcs, 84, 100); const m = list[Math.floor(I.rand() * list.length)] ?? 88;
    playNote(E, d, t, m, 0.1, 0.5 * vel, PATCHES.glass);
  },
  chain: (E, d, t, vel, I) => {
    const n = 2 + Math.floor(I.rand() * 3);
    for (let i = 0; i < n; i++) {
      const tt = t + i * (0.07 + I.rand() * 0.06);
      for (const r of [1, 2.76, 5.4]) tone(E, d, tt, 'sine', 1400 * r * (0.95 + I.rand() * 0.1), 1400 * r, 0.01, 0.05 * vel / r, 0.12);
    }
  },
  rumble: (E, d, t, vel) => {
    const v = E.voice(d); const n = v.noise(t, t + 2.6, true); const fl = v.filter('lowpass', 160, 1); const g = v.gain(0);
    n.connect(fl); fl.connect(g); g.connect(v.out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 * vel, t + 1); g.gain.linearRampToValueAtTime(0, t + 2.5);
  },
};
