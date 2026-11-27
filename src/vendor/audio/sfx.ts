/* Sound effects: one-shots built from a tiny DSL, spatialised, voice-limited; ambience loops with handles. */
import { Engine, Voice, Tickable, perc } from './core';
import { LoopHandle, LoopName, SfxName, SfxOptions } from './types';
import { clamp, Rand } from './theory';

/** Per-call graph root: gain -> panner -> sfx bus (+ reverb send). Disconnected when its last voice ends. */
class Root {
  g: GainNode; p: StereoPannerNode; send: GainNode; live = 0; done = false;
  constructor(public E: Engine, vol: number, pan: number, rev: number) {
    const c = E.ctx;
    this.g = c.createGain(); this.g.gain.value = vol;
    this.p = c.createStereoPanner(); this.p.pan.value = pan;
    this.send = c.createGain(); this.send.gain.value = rev;
    this.g.connect(this.p); this.p.connect(E.sfxBus); this.p.connect(this.send); this.send.connect(E.sfxReverbSend);
  }
  voice(): Voice {
    const v = this.E.voice(this.g); this.live++;
    v.ondispose = () => { if (--this.live === 0) this.dispose(); };
    return v;
  }
  kill(): void {
    const t = this.E.now();
    this.g.gain.cancelScheduledValues(t); this.g.gain.setValueAtTime(this.g.gain.value, t); this.g.gain.linearRampToValueAtTime(0, t + 0.04);
  }
  dispose(): void { if (this.done) return; this.done = true; this.g.disconnect(); this.p.disconnect(); this.send.disconnect(); }
}

/** DSL handed to every sfx recipe. Frequencies are multiplied by the pitch factor. */
export class S {
  constructor(public E: Engine, public R: Root, public t: number, public k: number, public r: Rand) {}
  tone(type: OscillatorType, f0: number, f1: number, glide: number, peak: number, dec: number, at = 0, lp = 0): void {
    if (f0 * this.k > this.E.ctx.sampleRate * 0.45) return;
    const v = this.R.voice(), t = this.t + at, k = this.k;
    const o = v.osc(type, f0 * k, t, t + dec * 1.25 + 0.03);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * k), t + glide);
    const g = v.gain(0);
    if (lp) { const f = v.filter('lowpass', lp * k, 0.8); o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(v.out); perc(g.gain, t, peak, 0.003, dec);
  }
  noise(type: BiquadFilterType, f0: number, f1: number, q: number, peak: number, a: number, dec: number, at = 0, brown = false): void {
    const v = this.R.voice(), t = this.t + at, k = this.k;
    const n = v.noise(t, t + a + dec * 1.25 + 0.03, brown);
    const fl = v.filter(type, f0 * k, q);
    if (f1 !== f0) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1 * k), t + a + dec);
    const g = v.gain(0); n.connect(fl); fl.connect(g); g.connect(v.out); perc(g.gain, t, peak, a, dec);
  }
  /** Noise with a swell envelope (attack a to peak, linear release over rel). */
  swell(type: BiquadFilterType, f0: number, f1: number, q: number, peak: number, a: number, rel: number, at = 0, brown = false): void {
    const v = this.R.voice(), t = this.t + at, k = this.k;
    const n = v.noise(t, t + a + rel + 0.03, brown);
    const fl = v.filter(type, f0 * k, q); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1 * k), t + a + rel);
    const g = v.gain(0); n.connect(fl); fl.connect(g); g.connect(v.out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.linearRampToValueAtTime(0, t + a + rel);
  }
  /** FM bell/metal partial. */
  fm(f: number, ratio: number, index: number, peak: number, dec: number, at = 0): void {
    const v = this.R.voice(), t = this.t + at, fk = f * this.k;
    const end = t + dec * 1.25 + 0.03;
    const c = v.osc('sine', fk, t, end), m = v.osc('sine', fk * ratio, t, end);
    const mg = v.gain(fk * index); mg.gain.setTargetAtTime(fk * index * 0.1, t, dec / 4);
    m.connect(mg); mg.connect(c.frequency);
    const g = v.gain(0); c.connect(g); g.connect(v.out); perc(g.gain, t, peak, 0.002, dec);
  }
  metal(f: number, peak: number, dec: number, at = 0): void {
    for (const [ratio, a] of [[1, 1], [2.76, 0.6], [5.4, 0.4], [8.93, 0.25]]) this.tone('sine', f * ratio, f * ratio, 0.01, peak * a, dec / ratio ** 0.4, at);
  }
  notes(midis: number[], step: number, type: OscillatorType, peak: number, dec: number, at = 0): void {
    midis.forEach((m, i) => { const f = 440 * Math.pow(2, (m - 69) / 12); this.tone(type, f, f, 0.01, peak, dec, at + i * step); });
  }
}

type Recipe = (s: S) => void;

/** name -> [recipe, max concurrent voices, reverb send, random pitch spread] */
const R: Record<SfxName, [Recipe, number, number, number]> = {
  swing_sword: [(s) => { s.noise('bandpass', 700, 3200, 2.2, 0.5, 0.05, 0.13); s.noise('highpass', 4000, 6000, 0.7, 0.12, 0.03, 0.08); }, 4, 0.1, 0.08],
  hit_flesh: [(s) => { s.tone('sine', 140, 50, 0.1, 0.9, 0.16); s.noise('lowpass', 1600, 500, 0.8, 0.5, 0.002, 0.09); }, 5, 0.1, 0.1],
  hit_metal: [(s) => { s.metal(620, 0.18, 0.45); s.noise('highpass', 3000, 3000, 0.7, 0.35, 0.001, 0.03); }, 4, 0.25, 0.06],
  bow_shot: [(s) => { s.tone('triangle', 260, 180, 0.08, 0.5, 0.18, 0, 1800); s.noise('highpass', 2500, 5000, 0.6, 0.18, 0.01, 0.12); }, 4, 0.1, 0.05],
  arrow_hit: [(s) => { s.tone('sine', 220, 80, 0.05, 0.6, 0.08); s.noise('bandpass', 500, 300, 1.2, 0.5, 0.001, 0.06); }, 4, 0.1, 0.1],
  fireball_cast: [(s) => { s.swell('lowpass', 250, 2400, 1.5, 0.55, 0.25, 0.2, 0, true); s.tone('sawtooth', 90, 180, 0.4, 0.25, 0.45, 0, 600); }, 3, 0.2, 0.05],
  fireball_hit: [(s) => { s.noise('lowpass', 3500, 180, 0.8, 0.9, 0.003, 0.6, 0, true); s.tone('sine', 90, 30, 0.3, 0.9, 0.45); s.noise('highpass', 2000, 2000, 0.6, 0.15, 0.001, 0.3); }, 3, 0.3, 0.06],
  ice_cast: [(s) => { s.fm(1760, 3.01, 1.2, 0.18, 0.8); s.fm(2637, 3.01, 1.0, 0.13, 0.7, 0.06); s.fm(3520, 3.01, 0.8, 0.1, 0.6, 0.12); s.swell('highpass', 6000, 9000, 0.7, 0.12, 0.1, 0.4); }, 3, 0.4, 0.03],
  heal: [(s) => { s.notes([72, 76, 79, 84], 0.07, 'sine', 0.22, 0.6); s.swell('highpass', 5000, 8000, 0.6, 0.06, 0.2, 0.4); }, 2, 0.5, 0],
  dash: [(s) => s.swell('bandpass', 400, 2400, 1.5, 0.5, 0.06, 0.12), 3, 0.05, 0.08],
  step_grass: [(s) => s.noise('bandpass', 2400, 1800, 1.2, 0.2, 0.004, 0.05), 3, 0, 0.18],
  step_stone: [(s) => { s.noise('highpass', 2500, 2500, 0.8, 0.18, 0.001, 0.025); s.tone('sine', 160, 120, 0.02, 0.2, 0.04); }, 3, 0.05, 0.15],
  step_snow: [(s) => { s.noise('lowpass', 1400, 800, 0.9, 0.25, 0.01, 0.05); s.noise('lowpass', 1100, 700, 0.9, 0.18, 0.005, 0.05, 0.04); }, 3, 0, 0.15],
  step_water: [(s) => { s.noise('bandpass', 1200, 600, 1, 0.22, 0.005, 0.08); s.tone('sine', 350, 800, 0.05, 0.12, 0.07, 0.02); }, 3, 0.05, 0.15],
  chop: [(s) => { s.noise('bandpass', 900, 600, 1.5, 0.7, 0.001, 0.08); s.tone('triangle', 190, 140, 0.05, 0.5, 0.1); }, 3, 0.15, 0.08],
  mine: [(s) => { s.metal(1250, 0.12, 0.25); s.noise('bandpass', 3000, 2000, 1, 0.45, 0.001, 0.04); s.noise('lowpass', 900, 400, 0.7, 0.2, 0.01, 0.15, 0.02, true); }, 3, 0.2, 0.06],
  fish_cast: [(s) => { s.swell('bandpass', 600, 2000, 1.5, 0.3, 0.1, 0.15); for (let i = 0; i < 6; i++) s.noise('highpass', 5000, 5000, 1, 0.08, 0.001, 0.01, 0.25 + i * 0.04); s.noise('lowpass', 1500, 400, 0.8, 0.3, 0.005, 0.2, 0.55); }, 2, 0.1, 0.03],
  fish_catch: [(s) => { s.noise('lowpass', 2500, 400, 0.8, 0.5, 0.005, 0.25, 0, true); s.notes([76, 83], 0.1, 'triangle', 0.25, 0.35, 0.12); }, 2, 0.3, 0],
  smelt: [(s) => { s.swell('lowpass', 300, 1500, 1, 0.45, 0.2, 0.5, 0, true); s.tone('sine', 70, 90, 0.6, 0.3, 0.7); }, 2, 0.2, 0.04],
  smith_hammer: [(s) => { s.metal(880, 0.22, 0.7); s.noise('highpass', 2500, 2500, 0.7, 0.4, 0.001, 0.02); s.tone('sine', 120, 80, 0.03, 0.35, 0.06); }, 3, 0.35, 0.04],
  cook_sizzle: [(s) => { for (let i = 0; i < 10; i++) s.noise('highpass', 4000 + s.r() * 3000, 5000, 1, 0.07 + s.r() * 0.08, 0.01, 0.08, i * 0.07); }, 2, 0.05, 0.05],
  burn: [(s) => { for (let i = 0; i < 6; i++) s.noise('highpass', 3500, 4000, 1, 0.1, 0.01, 0.08, i * 0.06); s.tone('square', 220, 110, 0.35, 0.12, 0.4, 0.05, 900); }, 2, 0.1, 0],
  eat: [(s) => { s.noise('bandpass', 1800, 1000, 1.2, 0.4, 0.004, 0.06); s.noise('bandpass', 1500, 900, 1.2, 0.35, 0.004, 0.06, 0.16); s.noise('bandpass', 1700, 900, 1.2, 0.28, 0.004, 0.05, 0.3); }, 2, 0.05, 0.1],
  coin: [(s) => { s.tone('square', 988, 988, 0.01, 0.12, 0.07, 0, 5000); s.tone('square', 1319, 1319, 0.01, 0.12, 0.25, 0.07, 5000); }, 4, 0.15, 0.02],
  buy: [(s) => { s.tone('square', 988, 988, 0.01, 0.11, 0.07, 0, 5000); s.tone('square', 1319, 1319, 0.01, 0.11, 0.2, 0.07, 5000); s.fm(1568, 2, 0.6, 0.15, 0.6, 0.12); }, 2, 0.25, 0],
  sell: [(s) => { s.tone('square', 1319, 1319, 0.01, 0.11, 0.07, 0, 5000); s.tone('square', 988, 988, 0.01, 0.11, 0.07, 0.07, 5000); s.tone('square', 1175, 1175, 0.01, 0.11, 0.2, 0.14, 5000); }, 2, 0.2, 0],
  bank_open: [(s) => { s.tone('sawtooth', 110, 90, 0.4, 0.15, 0.45, 0, 500); s.tone('sine', 90, 60, 0.08, 0.5, 0.15, 0.4); s.fm(1047, 3.5, 0.8, 0.15, 0.8, 0.45); }, 1, 0.3, 0],
  ui_click: [(s) => s.tone('triangle', 1800, 1500, 0.01, 0.18, 0.025), 3, 0, 0.03],
  ui_open: [(s) => { s.tone('sine', 660, 660, 0.01, 0.2, 0.08); s.tone('sine', 990, 990, 0.01, 0.2, 0.12, 0.05); }, 2, 0.1, 0],
  ui_close: [(s) => { s.tone('sine', 990, 990, 0.01, 0.2, 0.08); s.tone('sine', 660, 660, 0.01, 0.18, 0.12, 0.05); }, 2, 0.1, 0],
  quest_new: [(s) => { s.fm(587, 3.5, 1.5, 0.25, 1.2); s.fm(880, 3.5, 1.2, 0.22, 1.4, 0.15); }, 1, 0.5, 0],
  door_open: [(s) => { s.tone('sawtooth', 140, 210, 0.45, 0.12, 0.55, 0, 700); s.tone('sawtooth', 150, 120, 0.3, 0.06, 0.4, 0.15, 900); s.tone('sine', 80, 50, 0.1, 0.5, 0.2, 0.5); }, 2, 0.3, 0.05],
  door_locked: [(s) => { for (let i = 0; i < 3; i++) s.metal(1400 + i * 90, 0.07, 0.08, i * 0.07); s.tone('sine', 110, 70, 0.05, 0.4, 0.1, 0.22); }, 1, 0.2, 0],
  lever: [(s) => { s.noise('bandpass', 2500, 2500, 2, 0.3, 0.001, 0.02); s.tone('sine', 180, 120, 0.06, 0.5, 0.12, 0.08); s.metal(700, 0.06, 0.2, 0.08); }, 2, 0.2, 0.03],
  pressure_plate: [(s) => { s.noise('lowpass', 1200, 400, 0.8, 0.4, 0.002, 0.08, 0, true); s.tone('sine', 120, 70, 0.08, 0.6, 0.18, 0.02); }, 2, 0.2, 0.03],
  block_push: [(s) => { s.swell('lowpass', 500, 300, 2, 0.6, 0.05, 0.5, 0, true); for (let i = 0; i < 5; i++) s.noise('bandpass', 800, 600, 2, 0.12, 0.01, 0.05, i * 0.1); }, 2, 0.15, 0.05],
  chest_open: [(s) => { s.tone('sawtooth', 120, 180, 0.35, 0.1, 0.4, 0, 600); s.notes([79, 83, 86, 91], 0.08, 'sine', 0.18, 0.7, 0.35); }, 1, 0.45, 0],
  key_pickup: [(s) => { s.fm(1568, 3.01, 0.7, 0.18, 0.4); s.fm(2093, 3.01, 0.7, 0.18, 0.6, 0.08); s.metal(3000, 0.04, 0.2, 0.02); }, 2, 0.4, 0],
  splash: [(s) => { s.noise('lowpass', 3000, 500, 0.7, 0.6, 0.005, 0.35, 0, true); s.noise('highpass', 2000, 2000, 0.6, 0.2, 0.003, 0.2); for (let i = 0; i < 3; i++) s.tone('sine', 300 + s.r() * 400, 900, 0.06, 0.08, 0.07, 0.15 + i * 0.06); }, 3, 0.2, 0.1],
  enemy_slime: [(s) => { s.tone('sine', 180, 90, 0.15, 0.5, 0.2, 0, 700); s.tone('sine', 120, 260, 0.1, 0.3, 0.12, 0.12); }, 3, 0.1, 0.15],
  enemy_bat: [(s) => { for (let i = 0; i < 3; i++) s.tone('sine', 3200 + s.r() * 800, 4200, 0.04, 0.1, 0.05, i * 0.07); }, 3, 0.1, 0.1],
  enemy_skeleton: [(s) => { for (let i = 0; i < 5; i++) s.noise('bandpass', 2200 + s.r() * 1200, 2000, 4, 0.3, 0.001, 0.02, i * (0.04 + s.r() * 0.03)); }, 3, 0.15, 0.1],
  enemy_growl: [(s) => { s.tone('sawtooth', 85, 70, 0.6, 0.5, 0.7, 0, 500); s.swell('bandpass', 300, 200, 3, 0.2, 0.1, 0.5, 0, true); }, 2, 0.2, 0.1],
  boss_roar: [(s) => { s.tone('sawtooth', 70, 50, 1.2, 0.6, 1.4, 0, 700); s.tone('sawtooth', 105, 75, 1.2, 0.35, 1.3, 0.02, 900); s.swell('bandpass', 400, 900, 2, 0.4, 0.3, 1.0, 0, true); }, 1, 0.4, 0],
  boss_slam: [(s) => { s.tone('sine', 70, 24, 0.4, 1.0, 0.7); s.noise('lowpass', 2000, 120, 0.8, 0.9, 0.002, 0.8, 0, true); for (let i = 0; i < 4; i++) s.noise('bandpass', 1500, 900, 2, 0.15, 0.002, 0.05, 0.25 + i * 0.09); }, 2, 0.4, 0.03],
  enemy_moth: [(s) => { for (let i = 0; i < 6; i++) s.tone('sine', 1500 + s.r() * 500, 1100, 0.03, 0.06, 0.03, i * 0.045); s.swell('bandpass', 1800, 900, 2, 0.12, 0.1, 0.3); }, 3, 0.15, 0.1],
  enemy_crab: [(s) => { for (let i = 0; i < 4; i++) s.noise('bandpass', 1800 + s.r() * 1500, 1500, 5, 0.3, 0.001, 0.02, i * (0.05 + s.r() * 0.04)); s.metal(1800, 0.05, 0.06, 0.2); }, 3, 0.1, 0.1],
  player_hurt: [(s) => { s.tone('sawtooth', 240, 140, 0.15, 0.25, 0.18, 0, 1200); s.tone('sine', 120, 60, 0.08, 0.5, 0.12); }, 2, 0.1, 0.06],
  player_death: [(s) => { s.notes([62, 61, 60, 55], 0.22, 'triangle', 0.25, 0.5); s.tone('sine', 90, 40, 1.2, 0.5, 1.4, 0.1); }, 1, 0.5, 0],
  level_up: [(s) => { s.notes([74, 78, 81, 86, 90, 93], 0.06, 'square', 0.08, 0.4); s.fm(1175, 3.5, 1, 0.2, 1.2, 0.36); s.swell('highpass', 6000, 10000, 0.6, 0.08, 0.3, 0.6); }, 1, 0.5, 0],
};

/** Loudness trims (measured with tools/render.py so one-shots sit around -24 dB RMS; steps/UI quieter). */
const TRIM: Record<string, number> = {swing_sword: 3.31, hit_flesh: 1.0, hit_metal: 2.11, bow_shot: 1.78, arrow_hit: 2.85, fireball_cast: 0.75, fireball_hit: 0.7, ice_cast: 1.07, heal: 0.73, dash: 2.34, step_grass: 12, step_stone: 5.62, step_snow: 5.75, step_water: 3.09, chop: 3.31, mine: 3.55, fish_cast: 3.24, fish_catch: 1.12, smelt: 0.75, smith_hammer: 1.58, cook_sizzle: 2.75, burn: 1.84, eat: 4.17, coin: 1.78, buy: 1.64, sell: 2.32, bank_open: 0.78, ui_click: 10, ui_open: 1.33, ui_close: 1.48, quest_new: 0.9, door_open: 0.79, door_locked: 0.93, lever: 0.79, pressure_plate: 1.24, block_push: 0.91, chest_open: 0.79, key_pickup: 1.29, splash: 2.21, enemy_slime: 0.66, enemy_bat: 2.88, enemy_skeleton: 6.46, enemy_growl: 0.87, enemy_moth: 4.03, enemy_crab: 3.63, boss_roar: 0.82, boss_slam: 0.72, player_hurt: 2.04, player_death: 0.6, level_up: 0.99};

export const SFX_RECIPES = R;

export class SfxPlayer {
  pools: Record<string, Root[]> = {};
  global: Root[] = [];
  maxGlobal = 28;
  constructor(public E: Engine) {}
  play(name: SfxName, vol: number, pan: number, pitch: number, at?: number): boolean {
    const rec = R[name];
    if (!rec) throw new Error('KAUDIO: unknown sfx ' + name);
    const [fn, max, rev, spread] = rec;
    const E = this.E;
    const pool = (this.pools[name] = (this.pools[name] || []).filter((r) => !r.done));
    this.global = this.global.filter((r) => !r.done);
    if (pool.length >= max) { const old = pool.shift()!; old.kill(); }
    if (this.global.length >= this.maxGlobal) { const old = this.global.shift()!; old.kill(); }
    const root = new Root(E, vol * (TRIM[name] ?? 1), pan, rev);
    pool.push(root); this.global.push(root);
    const k = pitch * (1 + (E.rand() * 2 - 1) * spread);
    fn(new S(E, root, (at ?? E.now()) + 0.005, k, E.rand));
    if (root.live === 0) root.dispose();
    return true;
  }
}

/* ------------------------------------------------------------------ loops */
interface LoopRecipe { build(l: Loop): void; events?(l: Loop, t: number): number; vol: number; }

export class Loop implements LoopHandle, Tickable {
  root: Root; voices: Voice[] = []; next: number; stopped = false; base: number; spat = 1;
  constructor(public E: Engine, public name: LoopName, public rec: LoopRecipe, vol: number) {
    this.base = vol;
    this.root = new Root(E, 0, 0, 0.15);
    const t = E.now();
    this.root.g.gain.setValueAtTime(0, t); this.root.g.gain.linearRampToValueAtTime(vol * rec.vol, t + 1.5);
    this.next = t + 0.1;
    rec.build(this);
    if (rec.events) E.tickers.add(this);
  }
  /** Sustained filtered noise bed. */
  bed(type: BiquadFilterType, f: number, q: number, g: number, lfo?: { rate: number; depth: number }, brown = false): void {
    const v = this.root.voice(); this.voices.push(v);
    const t = this.E.now();
    const n = v.noise(t, t + 1e5, brown); const fl = v.filter(type, f, q); const gg = v.gain(g);
    n.connect(fl); fl.connect(gg); gg.connect(v.out);
    if (lfo) {
      const o = v.osc('sine', lfo.rate, t, t + 1e5); const og = v.gain(lfo.depth); o.connect(og); og.connect(fl.frequency);
      const o2 = v.osc('sine', lfo.rate * 0.37, t, t + 1e5); const og2 = v.gain(g * 0.4); o2.connect(og2); og2.connect(gg.gain);
    }
  }
  s(t: number): S { return new S(this.E, this.root, t, 1, this.E.rand); }
  tick(until: number): void {
    if (this.stopped || !this.rec.events) return;
    let guard = 0;
    while (this.next < until && guard++ < 50) this.next += this.rec.events(this, this.next);
  }
  stop(fade = 1): void {
    if (this.stopped) return;
    this.stopped = true; this.E.tickers.delete(this);
    const t = this.E.now(), g = this.root.g.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade);
    for (const v of this.voices) for (const s of v.srcs) { try { s.stop(t + fade + 0.05); } catch (e) { /* */ } }
  }
  setVolume(v: number, fade = 0.5): void {
    this.base = v; const t = this.E.now(), g = this.root.g.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v * this.rec.vol * this.spat, t + fade);
  }
  setPosition(x: number, y: number, lx?: number, ly?: number): void {
    const sp = this.E.spatialFor({ x, y, listenerX: lx, listenerY: ly });
    this.spat = sp ? sp.vol : 0;
    this.root.p.pan.setTargetAtTime(sp ? sp.pan : 0, this.E.now(), 0.1);
    this.setVolume(this.base, 0.15);
  }
}

export const LOOPS: Record<LoopName, LoopRecipe> = {
  rain_loop: {
    vol: 0.282,
    build: (l) => { l.bed('highpass', 1200, 0.5, 0.25); l.bed('lowpass', 900, 0.5, 0.18, { rate: 0.13, depth: 250 }, true); },
    events: (l, t) => { const s = l.s(t); s.noise('bandpass', 2500 + l.E.rand() * 3000, 3000, 3, 0.05 + l.E.rand() * 0.06, 0.001, 0.02); return 0.02 + l.E.rand() * 0.06; },
  },
  wind_loop: {
    vol: 0.392,
    build: (l) => { l.bed('bandpass', 500, 1.2, 0.5, { rate: 0.09, depth: 300 }); l.bed('lowpass', 250, 0.7, 0.3, { rate: 0.05, depth: 80 }, true); },
  },
  fire_crackle_loop: {
    vol: 0.48,
    build: (l) => { l.bed('lowpass', 500, 0.7, 0.35, { rate: 0.4, depth: 150 }, true); },
    events: (l, t) => { const s = l.s(t); s.noise('bandpass', 1500 + l.E.rand() * 4000, 2000, 2, 0.1 + l.E.rand() * 0.25, 0.001, 0.015 + l.E.rand() * 0.02); return 0.04 + l.E.rand() * 0.25; },
  },
  water_loop: {
    vol: 0.42,
    build: (l) => { l.bed('bandpass', 900, 0.8, 0.35, { rate: 0.3, depth: 400 }); l.bed('lowpass', 400, 0.7, 0.25, undefined, true); },
    events: (l, t) => { const s = l.s(t); const f = 300 + l.E.rand() * 500; s.tone('sine', f, f * 2, 0.06, 0.05, 0.07); return 0.08 + l.E.rand() * 0.3; },
  },
  tide_loop: {
    vol: 0.315,
    build: (l) => { l.bed('lowpass', 700, 0.6, 0.45, { rate: 0.11, depth: 450 }, true); l.bed('bandpass', 1500, 0.6, 0.12, { rate: 0.11, depth: 600 }); },
    events: (l, t) => { const s = l.s(t); s.noise('highpass', 4500, 6000, 0.6, 0.04 + l.E.rand() * 0.05, 0.02, 0.15); return 0.6 + l.E.rand() * 1.5; },
  },
  night_crickets_loop: {
    vol: 1.5,
    build: (l) => { l.bed('highpass', 6000, 0.5, 0.015); },
    events: (l, t) => {
      const s = l.s(t); const f = 4200 + l.E.rand() * 700; const n = 3 + Math.floor(l.E.rand() * 3);
      for (let i = 0; i < n; i++) s.tone('sine', f, f, 0.01, 0.05, 0.02, i * 0.035);
      return 0.25 + l.E.rand() * 0.6;
    },
  },
};
