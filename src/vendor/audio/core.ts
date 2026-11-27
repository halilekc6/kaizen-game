/* Core audio engine: buses, voices (node lifetime tracking), noise/IR generation, scheduler pump. */
import { Rand, makeRand } from './theory';

export interface Stats { activeSources: number; createdSources: number; activeVoices: number; droppedVoices: number; }

export interface Tickable { tick(until: number, now: number): void; }

export class Engine {
  ctx: BaseAudioContext;
  offline: boolean;
  master: GainNode;
  musicBus: GainNode;
  duck: GainNode;
  sfxBus: GainNode;
  musicReverb: ConvolverNode;
  sfxReverb: ConvolverNode;
  sfxReverbSend: GainNode;
  noiseBuf: AudioBuffer;
  brownBuf: AudioBuffer;
  stats: Stats = { activeSources: 0, createdSources: 0, activeVoices: 0, droppedVoices: 0 };
  rand: Rand;
  /** Virtual "now" used while pre-scheduling offline renders. */
  vnow: number | null = null;
  tickers: Set<Tickable> = new Set();
  private timer: ReturnType<typeof setInterval> | null = null;
  lookahead = 0.6;
  listener = { x: 0, y: 0 };
  /** World-unit attenuation: full volume near refDistance, silent at maxDistance. */
  spat = { refDistance: 160, maxDistance: 760, panWidth: 420 };

  spatialFor(o: { x?: number; y?: number; listenerX?: number; listenerY?: number }): { vol: number; pan: number } | null {
    if (o.x == null || o.y == null) return { vol: 1, pan: 0 };
    const sp = this.spat;
    const dx = o.x - (o.listenerX ?? this.listener.x), dy = o.y - (o.listenerY ?? this.listener.y), d = Math.hypot(dx, dy);
    if (d > sp.maxDistance) return null;
    const fall = 1 / (1 + (d / sp.refDistance) ** 2);
    const edge = 1 - Math.min(1, Math.max(0, (d - sp.maxDistance * 0.75) / (sp.maxDistance * 0.25)));
    return { vol: fall * edge, pan: Math.max(-1, Math.min(1, dx / sp.panWidth)) * 0.85 };
  }

  constructor(ctx: BaseAudioContext, seed = 12345) {
    this.ctx = ctx;
    this.offline = typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext;
    this.rand = makeRand(seed);
    const c = ctx;
    this.master = c.createGain();
    // Gentle bus compressor + safety limiter (the limiter only works on genuine overs).
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
    // Fixed trim after the limiter keeps the true peak below 0 dBFS even when the limiter overshoots.
    const trim = c.createGain(); trim.gain.value = 0.89;
    // Soft clipper as the very last safety: linear below 0.8 then soft knee, never exceeds ~0.98 even for stacked transients.
    const shaper = c.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) { const x = i / 1024 - 1, a = Math.abs(x); curve[i] = a < 0.8 ? x : Math.sign(x) * (0.8 + 0.18 * Math.tanh((a - 0.8) / 0.18)); }
    shaper.curve = curve; shaper.oversample = '2x';
    this.master.connect(comp); comp.connect(lim); lim.connect(shaper); shaper.connect(trim); trim.connect(c.destination);

    this.musicBus = c.createGain();
    this.duck = c.createGain();
    this.musicBus.connect(this.duck); this.duck.connect(this.master);
    this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);

    this.noiseBuf = this.makeNoise(2, false);
    this.brownBuf = this.makeNoise(2, true);
    this.musicReverb = c.createConvolver();
    this.musicReverb.buffer = this.makeIR(3.4, 0.022, 0.55);
    this.musicReverb.connect(this.musicBus);
    this.sfxReverb = c.createConvolver();
    this.sfxReverb.buffer = this.makeIR(1.1, 0.01, 0.4);
    this.sfxReverbSend = c.createGain(); this.sfxReverbSend.gain.value = 1;
    this.sfxReverbSend.connect(this.sfxReverb); this.sfxReverb.connect(this.sfxBus);
  }

  now(): number { return this.vnow != null ? this.vnow : this.ctx.currentTime; }

  makeNoise(sec: number, brown: boolean): AudioBuffer {
    const sr = this.ctx.sampleRate, n = Math.floor(sec * sr);
    const b = this.ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    const r = makeRand(brown ? 777 : 999);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const w = r() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    // remove DC and crossfade the loop seam
    let mean = 0; for (let i = 0; i < n; i++) mean += d[i]; mean /= n;
    for (let i = 0; i < n; i++) d[i] -= mean;
    const xf = Math.floor(sr * 0.01);
    for (let i = 0; i < xf; i++) { const g = i / xf; d[i] = d[i] * g + d[n - xf + i] * (1 - g); }
    return b;
  }

  /** Generated stereo impulse response: exponential decay, frequency-dependent damping, early reflections. */
  makeIR(sec: number, pre: number, damp: number): AudioBuffer {
    const sr = this.ctx.sampleRate, n = Math.floor(sec * sr);
    const b = this.ctx.createBuffer(2, n, sr);
    const r = makeRand(4242 + Math.floor(sec * 100));
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let lp = 0;
      const p0 = Math.floor(pre * sr);
      for (let i = p0; i < n; i++) {
        const t = (i - p0) / sr;
        const env = Math.pow(1 - (i - p0) / (n - p0), 2) * Math.exp(-t * 5.5 / sec);
        // damping increases over time: one-pole lowpass whose coefficient falls with t
        const a = Math.max(0.04, 1 - damp * (t / sec) - 0.25);
        lp += a * ((r() * 2 - 1) - lp);
        d[i] = lp * env;
      }
      // a few early reflections
      for (let k = 0; k < 6; k++) {
        const idx = p0 + Math.floor((0.007 + r() * 0.05) * sr);
        if (idx < n) d[idx] += (r() > 0.5 ? 1 : -1) * (0.5 - k * 0.06);
      }
    }
    // normalise energy so reverbs of different lengths are comparable
    let e = 0;
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) e += d[i] * d[i]; }
    const g = 1 / Math.sqrt(e / 2) * 0.6;
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] *= g; }
    return b;
  }

  voice(dest: AudioNode, limiter?: VoicePool): Voice { return new Voice(this, dest, limiter); }

  /** Start the real-time scheduler (no-op for offline contexts, which are pre-scheduled). */
  startClock(): void {
    if (this.offline || this.timer) return;
    this.timer = setInterval(() => this.pump(this.ctx.currentTime + this.lookahead), 50);
  }
  stopClock(): void { if (this.timer) { clearInterval(this.timer); this.timer = null; } }

  pump(until: number): void {
    const now = this.now();
    for (const t of Array.from(this.tickers)) {
      try { t.tick(until, now); } catch (e) { this.tickers.delete(t); console.warn('KAUDIO tick error', e); }
    }
  }
}

/** Limits concurrent voices; steals the oldest. */
export class VoicePool {
  list: Voice[] = [];
  constructor(public max: number) {}
  add(v: Voice): void {
    this.list.push(v);
    while (this.list.length > this.max) { const old = this.list.shift()!; old.kill(); }
  }
  remove(v: Voice): void { const i = this.list.indexOf(v); if (i >= 0) this.list.splice(i, 1); }
}

/**
 * A voice owns a small node graph. When all of its sources have ended, every node is disconnected,
 * so nothing accumulates in the graph.
 */
export class Voice {
  nodes: AudioNode[] = [];
  srcs: AudioScheduledSourceNode[] = [];
  links: [AudioNode, AudioNode | AudioParam][] = [];
  live = 0;
  out: GainNode;
  disposed = false;
  end = 0;
  ondispose: (() => void) | null = null;
  constructor(public E: Engine, dest: AudioNode, public pool?: VoicePool) {
    this.out = E.ctx.createGain();
    this.out.connect(dest);
    this.nodes.push(this.out);
    E.stats.activeVoices++;
    if (pool) pool.add(this);
  }
  private src<T extends AudioScheduledSourceNode>(s: T, t0: number, t1: number): T {
    this.nodes.push(s); this.srcs.push(s); this.live++;
    this.E.stats.activeSources++; this.E.stats.createdSources++;
    s.onended = () => { this.E.stats.activeSources--; if (--this.live === 0) this.dispose(); };
    s.start(t0); s.stop(t1);
    if (t1 > this.end) this.end = t1;
    return s;
  }
  osc(type: OscillatorType, f: number, t0: number, t1: number, detune = 0): OscillatorNode {
    const o = this.E.ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (detune) o.detune.setValueAtTime(detune, t0);
    return this.src(o, t0, t1);
  }
  noise(t0: number, t1: number, brown = false, rate = 1): AudioBufferSourceNode {
    const s = this.E.ctx.createBufferSource();
    s.buffer = brown ? this.E.brownBuf : this.E.noiseBuf; s.loop = true;
    if (rate !== 1) s.playbackRate.setValueAtTime(rate, t0);
    this.nodes.push(s); this.srcs.push(s); this.live++;
    this.E.stats.activeSources++; this.E.stats.createdSources++;
    s.onended = () => { this.E.stats.activeSources--; if (--this.live === 0) this.dispose(); };
    s.start(t0, this.E.rand() * 1.5); s.stop(t1);
    if (t1 > this.end) this.end = t1;
    return s;
  }
  gain(v = 1): GainNode { const g = this.E.ctx.createGain(); g.gain.value = v; this.nodes.push(g); return g; }
  filter(type: BiquadFilterType, f: number, q = 0.707): BiquadFilterNode {
    const b = this.E.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; this.nodes.push(b); return b;
  }
  pan(p: number): StereoPannerNode { const s = this.E.ctx.createStereoPanner(); s.pan.value = p; this.nodes.push(s); return s; }
  /** Connect an external (long-lived) node to one of this voice's params; undone on dispose. */
  link(from: AudioNode, to: AudioNode | AudioParam): void {
    if (to instanceof AudioParam) from.connect(to); else from.connect(to);
    this.links.push([from, to]);
  }
  kill(): void {
    if (this.disposed) return;
    const t = this.E.now();
    try { this.out.gain.cancelScheduledValues(t); this.out.gain.setValueAtTime(this.out.gain.value, t); this.out.gain.linearRampToValueAtTime(0, t + 0.03); } catch (e) { /* ignore */ }
    for (const s of this.srcs) { try { s.stop(t + 0.04); } catch (e) { /* already stopped */ } }
    if (this.srcs.length === 0) this.dispose();
  }
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const [f, p] of this.links) { try { if (p instanceof AudioParam) f.disconnect(p); else f.disconnect(p); } catch (e) { /* ignore */ } }
    for (const n of this.nodes) { try { n.disconnect(); } catch (e) { /* ignore */ } }
    this.nodes.length = 0; this.srcs.length = 0; this.links.length = 0;
    this.E.stats.activeVoices--;
    if (this.pool) this.pool.remove(this);
    if (this.ondispose) this.ondispose();
  }
}

/** Linear ADSR on a gain param. dur = time until release starts. */
export function adsr(p: AudioParam, t: number, dur: number, peak: number, a: number, d: number, s: number, r: number): number {
  const sus = peak * s;
  p.setValueAtTime(0, t);
  if (dur <= a) {
    const v = peak * (dur / a);
    p.linearRampToValueAtTime(v, t + dur);
    p.linearRampToValueAtTime(0, t + dur + r);
  } else if (dur <= a + d) {
    p.linearRampToValueAtTime(peak, t + a);
    const v = peak + (sus - peak) * ((dur - a) / d);
    p.linearRampToValueAtTime(v, t + dur);
    p.linearRampToValueAtTime(0, t + dur + r);
  } else {
    p.linearRampToValueAtTime(peak, t + a);
    p.linearRampToValueAtTime(sus, t + a + d);
    p.setValueAtTime(sus, t + dur);
    p.linearRampToValueAtTime(0, t + dur + r);
  }
  return t + dur + r;
}

/** Percussive exponential envelope (attack a, decay to silence over dec). */
export function perc(p: AudioParam, t: number, peak: number, a: number, dec: number): number {
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(peak, t + a);
  p.setTargetAtTime(0, t + a, dec / 5);
  p.setValueAtTime(0, t + a + dec * 1.2);
  return t + a + dec * 1.2;
}
