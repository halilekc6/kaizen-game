/* Generative music sequencer: tracks are data (TrackSpec), rendered bar by bar with look-ahead scheduling. */
import { Engine, VoicePool } from './core';
import { PATCHES, DRUMS, AMBIENT, playNote } from './instruments';
import { PartSpec, TrackSpec, PlayOptions } from './types';
import {
  BarChord, Chord, MelNote, NOTE_PC, Rand, SCALES, chordAt, chordScale, clamp, degToMidi, makeRand, mod,
  nearest, parseBar, parseMelody, pitchesIn, voiceChord,
} from './theory';

interface PartRT {
  spec: PartSpec;
  level: GainNode;
  nodes: AudioNode[];
  lfo: OscillatorNode | null;
  prev: number[] | null;
  cur: number;
  active: boolean;
  inst: string;
  phrase: MelNote[] | null;
  gen: boolean;
  octShift: number;
  passes: number;
  seqRev: boolean;
  intense: boolean;
}

const CELLS: Record<number, number[][]> = {
  4: [[2, 2], [1, 1, 2], [1.5, 0.5, 2], [3, 1], [1, 1, 1, 1], [2, 1, 1], [0.5, 0.5, 1, 2], [4], [1, 0.5, 0.5, 2]],
  6: [[3, 3], [2, 1, 3], [3, 2, 1], [6], [2, 1, 2, 1], [1, 1, 1, 3]],
  3: [[2, 1], [1, 1, 1], [3], [1.5, 0.5, 1]],
};

export class TrackInstance {
  E: Engine;
  spec: TrackSpec;
  id: string;
  rand: Rand;
  keyPc: number;
  scale: number[];
  bpb: number;
  spb: number;
  barDur: number;
  out: GainNode; tod: GainNode; warmth: BiquadFilterNode; mix: GainNode; revMix: GainNode; revFade: GainNode;
  dlyMix: GainNode; delay: DelayNode; fb: GainNode; dlyFilt: BiquadFilterNode;
  statics: AudioNode[] = [];
  parts: PartRT[] = [];
  pool: VoicePool;
  seq: { sec: string; bar: number; len: number }[] = [];
  seqPos = 0;
  cycle = 0;
  nextBar: number;
  stopAt: number | null = null;
  finished = false;
  onFinish: (() => void) | null = null;
  level = 0;
  sectionPass: Record<string, number> = {};
  parsedBars: Record<string, BarChord[][]> = {};
  parsedMel: Record<string, MelNote[]> = {};
  passDyn = 1;

  constructor(E: Engine, public music: Music, id: string, spec: TrackSpec, start: number, fade: number, seed: number) {
    this.E = E; this.spec = spec; this.id = id;
    this.rand = makeRand(seed);
    this.keyPc = NOTE_PC[spec.key];
    this.scale = SCALES[spec.scale];
    this.bpb = spec.bpb ?? 4;
    this.spb = 60 / spec.tempo;
    this.barDur = this.bpb * this.spb;
    this.pool = new VoicePool(70);
    const c = E.ctx;
    const g = (v: number) => { const n = c.createGain(); n.gain.value = v; this.statics.push(n); return n; };
    this.out = g(0);
    this.tod = g(1);
    this.warmth = c.createBiquadFilter(); this.warmth.type = 'lowpass'; this.warmth.Q.value = 0.5;
    this.warmth.frequency.value = spec.warmth ?? 6000; this.statics.push(this.warmth);
    this.mix = g(spec.gain ?? 1);
    this.revMix = g((spec.reverb ?? 0.3) * (spec.gain ?? 1));
    this.revFade = g(0);
    this.dlyMix = g((spec.delay ?? 0.2) * (spec.gain ?? 1));
    this.delay = c.createDelay(4); this.delay.delayTime.value = (spec.delayBeats ?? 0.75) * this.spb; this.statics.push(this.delay);
    this.fb = g(spec.feedback ?? 0.35);
    this.dlyFilt = c.createBiquadFilter(); this.dlyFilt.type = 'lowpass'; this.dlyFilt.frequency.value = 2500; this.statics.push(this.dlyFilt);
    this.mix.connect(this.warmth); this.warmth.connect(this.tod); this.tod.connect(this.out); this.out.connect(E.musicBus);
    this.revMix.connect(this.revFade); this.revFade.connect(E.musicReverb);
    this.dlyMix.connect(this.delay); this.delay.connect(this.dlyFilt); this.dlyFilt.connect(this.fb); this.fb.connect(this.delay);
    this.dlyFilt.connect(this.warmth); this.dlyFilt.connect(this.revMix);

    // pre-parse
    for (const k of Object.keys(spec.sections)) {
      const s = spec.sections[k];
      this.parsedBars[k] = s.chords.map((b) => parseBar(b, this.keyPc, this.bpb));
      if (s.melody) this.parsedMel[k] = parseMelody(s.melody);
    }
    for (const p of spec.parts) this.parts.push(this.makePart(p, false));
    if (!spec.stinger && id !== 'combat' && music.overlaySpec) {
      for (const p of music.overlaySpec.parts) if (p.overlay) this.parts.push(this.makePart(p, true));
    }
    this.buildSeq(true);
    this.nextBar = start;
    this.fadeTo(1, fade, start);
    this.applyIntensity(music.intensity, 0.01, start);
    this.applyTod(music.tod, 0.01, start);
  }

  makePart(p: PartSpec, overlay: boolean): PartRT {
    const c = this.E.ctx;
    const intense = overlay || p.layer === 'intense';
    const level = c.createGain(); level.gain.value = intense ? 0 : (p.vol ?? 1);
    const pan = c.createStereoPanner(); pan.pan.value = p.pan ?? 0;
    level.connect(pan);
    const dry = c.createGain(); dry.gain.value = 1; pan.connect(dry); dry.connect(this.mix);
    const nodes: AudioNode[] = [level, pan, dry];
    if (p.rev) { const r = c.createGain(); r.gain.value = p.rev; pan.connect(r); r.connect(this.revMix); nodes.push(r); }
    if (p.dly) { const d = c.createGain(); d.gain.value = p.dly; pan.connect(d); d.connect(this.dlyMix); nodes.push(d); }
    let lfo: OscillatorNode | null = null;
    const insts = Array.isArray(p.inst) ? p.inst : [p.inst ?? 'pad'];
    if (insts.some((n) => PATCHES[n] && PATCHES[n].vib)) {
      lfo = c.createOscillator(); lfo.frequency.value = p.vibRate ?? 5 + this.rand() * 0.6; lfo.start(this.nextBarSafe());
      nodes.push(lfo);
    }
    return {
      spec: p, level, nodes, lfo, prev: null, cur: 12 * ((p.oct ?? 4) + 1) + this.keyPc + 7, active: true, inst: insts[0],
      phrase: null, gen: false, octShift: 0, passes: 0, seqRev: false, intense,
    };
  }
  private nextBarSafe(): number { return this.E.now(); }

  buildSeq(first: boolean): void {
    let form = this.spec.form;
    if (!first && this.spec.altForms && this.spec.altForms.length && this.rand() < 0.5) {
      form = this.spec.altForms[Math.floor(this.rand() * this.spec.altForms.length)];
    }
    const list = (first && this.spec.intro ? this.spec.intro : []).concat(form);
    this.seq = [];
    for (const sec of list) {
      const s = this.spec.sections[sec];
      if (!s) throw new Error('KAUDIO: unknown section ' + sec + ' in ' + this.id);
      for (let b = 0; b < s.chords.length; b++) this.seq.push({ sec, bar: b, len: s.chords.length });
    }
    this.seqPos = 0;
  }

  fadeTo(v: number, fade: number, at?: number): void {
    const t = at ?? this.E.now();
    for (const p of [this.out.gain, this.revFade.gain]) {
      p.cancelScheduledValues(t); p.setValueAtTime(this.level, t); p.linearRampToValueAtTime(v, t + Math.max(0.01, fade));
    }
    this.level = v;
  }

  applyIntensity(v: number, fade: number, at?: number): void {
    const t = at ?? this.E.now();
    for (const p of this.parts) {
      if (!p.intense) continue;
      const target = v * (p.spec.vol ?? 1);
      p.level.gain.cancelScheduledValues(t);
      p.level.gain.setTargetAtTime(target, t, Math.max(0.01, fade) / 3);
    }
  }

  applyTod(v: number, fade: number, at?: number): void {
    const t = at ?? this.E.now();
    const night = clamp(v, 0, 1);
    const w = (this.spec.warmth ?? 6000) * (1 - 0.5 * night);
    this.warmth.frequency.cancelScheduledValues(t); this.warmth.frequency.setTargetAtTime(w, t, fade / 3);
    this.tod.gain.cancelScheduledValues(t); this.tod.gain.setTargetAtTime(1 - 0.1 * night, t, fade / 3);
  }

  stop(fade: number, at?: number): void {
    const t = at ?? this.E.now();
    this.fadeTo(0, fade, t);
    this.stopAt = t + fade;
  }

  tick(until: number, now: number): void {
    if (this.finished) return;
    if (this.stopAt != null && now > this.stopAt + 7) { this.dispose(); return; }
    let guard = 0;
    while (this.nextBar < until && guard++ < 64) {
      if (this.stopAt != null && this.nextBar >= this.stopAt) break;
      if (this.nextBar < now - 0.1) this.nextBar = now + 0.05; // tab was throttled: resync instead of piling up
      if (this.seqPos >= this.seq.length) {
        if (this.spec.stinger) { this.stopAt = this.nextBar + 0.01; this.level = 1; if (this.onFinish) this.onFinish(); break; }
        this.cycle++; this.buildSeq(false);
      }
      this.scheduleBar(this.nextBar);
      this.nextBar += this.barDur;
    }
  }

  dispose(): void {
    if (this.finished) return;
    this.finished = true;
    this.E.tickers.delete(this);
    for (const p of this.parts) {
      if (p.lfo) { try { p.lfo.stop(); } catch (e) { /* */ } }
      for (const n of p.nodes) n.disconnect();
    }
    for (const n of this.statics) n.disconnect();
  }

  /* ------------------------------------------------------------ per-bar scheduling */
  scheduleBar(t0: number): void {
    const step = this.seq[this.seqPos++];
    const sec = this.spec.sections[step.sec];
    const bcs = this.parsedBars[step.sec][step.bar];
    if (step.bar === 0) this.startSection(step.sec);
    const arc = [0.92, 1, 1.06, 0.96][step.bar % 4];
    const dyn = (sec.dyn ?? 1) * arc * this.passDyn;
    const night = this.music.tod;
    const ctx: BarCtx = { t0, bcs, step, dyn, night, sec: step.sec };
    for (const p of this.parts) {
      if (!p.active) continue;
      if (p.intense && this.music.intensity < 0.01) continue;
      if (p.spec.overlay && this.music.overlaySpec) { this.drums(p, ctx, true); continue; }
      switch (p.spec.role) {
        case 'chord': this.chord(p, ctx); break;
        case 'bass': this.bass(p, ctx); break;
        case 'arp': this.arp(p, ctx); break;
        case 'melody': this.melody(p, ctx); break;
        case 'drums': this.drums(p, ctx, false); break;
        case 'drone': this.drone(p, ctx); break;
        case 'ambient': this.ambient(p, ctx); break;
      }
    }
  }

  startSection(secName: string): void {
    const pass = (this.sectionPass[secName] = (this.sectionPass[secName] ?? -1) + 1);
    this.passDyn = pass === 0 ? 1 : 0.94 + this.rand() * 0.12;
    for (const p of this.parts) {
      const s = p.spec;
      let on = true;
      if (s.sections && s.sections.indexOf(secName) < 0) on = false;
      if (s.fromCycle && this.cycle < s.fromCycle) on = false;
      if (on && s.dropProb && this.cycle > 0 && this.rand() < s.dropProb) on = false;
      p.active = on;
      if (!on) continue;
      p.passes++;
      const insts = Array.isArray(s.inst) ? s.inst : [s.inst ?? 'pad'];
      p.inst = insts[(p.passes - 1) % insts.length];
      p.octShift = s.octAlt && p.passes % 2 === 0 ? s.octAlt * 12 : 0;
      p.seqRev = this.cycle > 0 && this.rand() < 0.3;
      if (s.role === 'melody') {
        const mel = this.parsedMel[secName];
        const mode = s.mode ?? 'phrase';
        p.gen = !mel || mode === 'gen' || (mode === 'both' && this.cycle > 0 && this.rand() < 0.4);
        p.phrase = !p.gen && mel ? varyPhrase(mel, this.cycle === 0 ? 0 : (s.vary ?? 0.4), this.rand) : null;
      }
    }
  }

  vel(p: PartRT, v: number, ctx: BarCtx): number {
    return v * ctx.dyn * (0.92 + this.rand() * 0.16);
  }
  nightSkip(p: PartRT, ctx: BarCtx): boolean {
    const ns = p.spec.nightSkip ?? 0;
    return ns > 0 && this.rand() < ns * ctx.night;
  }
  patch(p: PartRT) { return PATCHES[p.inst] ?? PATCHES.pad; }
  center(p: PartRT): number { return 12 * ((p.spec.oct ?? 4) + 1) + this.keyPc + p.octShift; }
  hum(): number { return (this.rand() - 0.5) * 0.008; }

  chord(p: PartRT, ctx: BarCtx): void {
    const P = this.patch(p);
    const rhythm = p.spec.rhythm;
    const hits: [number, number, number][] = rhythm
      ? rhythm.map((r) => [r[0], r[1], r[2] ?? 1])
      : ctx.bcs.map((bc) => [bc.start, bc.len, 1]);
    for (const [b, len, v] of hits) {
      const ch = chordAt(ctx.bcs, b);
      const voicing = voiceChord(ch, this.center(p) + 4, p.prev, !!p.spec.spread);
      p.prev = voicing;
      const t = ctx.t0 + b * this.spb;
      const vv = this.vel(p, v, ctx) / Math.sqrt(voicing.length);
      for (const m of voicing) playNote(this.E, p.level, t + Math.abs(this.hum()), m, len * this.spb * 0.98, vv, P, { lfo: p.lfo ?? undefined, pool: this.pool });
    }
  }

  bass(p: PartRT, ctx: BarCtx): void {
    const P = this.patch(p);
    const pat = p.spec.pattern ?? [[0, 0, this.bpb, 1]];
    for (const [b, tone, len, v] of pat) {
      if (b >= this.bpb) continue;
      if (this.nightSkip(p, ctx) && b > 0) continue;
      const ch = chordAt(ctx.bcs, b);
      const root = nearest(pitchesIn([ch.root], this.center(p) - 5, this.center(p) + 6), this.center(p));
      let m = root;
      if (tone === 'o') m = root + 12;
      else if (tone > 0) m = root + (ch.iv[tone] ?? 0);
      playNote(this.E, p.level, ctx.t0 + b * this.spb + this.hum(), m, len * this.spb * 0.95, this.vel(p, v ?? 1, ctx), P, { lfo: p.lfo ?? undefined, pool: this.pool });
    }
  }

  arp(p: PartRT, ctx: BarCtx): void {
    const P = this.patch(p);
    const rate = p.spec.rate ?? 0.5;
    let seq = p.spec.seq ?? [0, 1, 2, 3, 2, 1];
    if (p.seqRev) seq = seq.slice().reverse();
    const n = Math.round(this.bpb / rate);
    const gate = p.spec.gate ?? 0.9;
    for (let k = 0; k < n; k++) {
      const b = k * rate;
      if (this.nightSkip(p, ctx)) continue;
      const ch = chordAt(ctx.bcs, b);
      const list = pitchesIn(ch.pcs, this.center(p), this.center(p) + 26);
      if (!list.length) continue;
      const m = list[mod(seq[k % seq.length], list.length)];
      let t = ctx.t0 + b * this.spb;
      if (this.spec.swing && k % 2 === 1) t += this.spec.swing * rate * this.spb;
      const acc = k % (this.bpb === 6 ? 3 : 2) === 0 ? 1 : 0.78;
      playNote(this.E, p.level, t + this.hum(), m, rate * this.spb * gate, this.vel(p, acc, ctx), P, { lfo: p.lfo ?? undefined, pool: this.pool });
    }
  }

  melody(p: PartRT, ctx: BarCtx): void {
    const P = this.patch(p);
    if (this.nightSkip(p, ctx)) return;
    const tonic = this.center(p);
    const notes: { m: number; b: number; len: number; snap: boolean }[] = [];
    if (!p.gen && p.phrase) {
      const b0 = ctx.step.bar * this.bpb, b1 = b0 + this.bpb;
      for (const n of p.phrase) {
        if (n.deg == null || n.start < b0 - 1e-6 || n.start >= b1 - 1e-6) continue;
        notes.push({ m: degToMidi(n.deg, n.alt, tonic, this.scale), b: n.start - b0, len: n.dur, snap: !!(n as VNote).v });
      }
    } else {
      this.genBar(p, ctx, tonic, notes);
    }
    for (const n of notes) {
      let m = n.m;
      const ch = chordAt(ctx.bcs, n.b);
      if (n.snap) {
        const cs = chordScale(this.scale.map((s) => (s + this.keyPc) % 12), ch);
        if (cs.indexOf(mod(m, 12)) < 0) m = nearest(pitchesIn(cs, m - 2, m + 2), m);
      }
      const strong = n.b === 0 ? 1 : (this.spec.strong ?? [0, this.bpb / 2]).indexOf(n.b) >= 0 ? 0.92 : 0.8;
      playNote(this.E, p.level, ctx.t0 + n.b * this.spb + this.hum(), m, n.len * this.spb * 0.92, this.vel(p, strong, ctx), P, { lfo: p.lfo ?? undefined, pool: this.pool });
    }
  }

  genBar(p: PartRT, ctx: BarCtx, tonic: number, out: { m: number; b: number; len: number; snap: boolean }[]): void {
    const cells = CELLS[this.bpb] ?? CELLS[4];
    const range = p.spec.range ?? 14;
    const lo = tonic - 3, hi = tonic + range;
    const center = (lo + hi) / 2;
    const density = clamp((p.spec.density ?? 0.75) * (1 - 0.4 * ctx.night), 0.05, 1);
    const phraseEnd = ctx.step.bar % 4 === 3 || ctx.step.bar === ctx.step.len - 1;
    if (!phraseEnd && this.rand() > density + 0.15) return; // breathing bar
    const cell = phraseEnd ? [this.bpb / 2, this.bpb / 2] : cells[Math.floor(this.rand() * cells.length)];
    const strongs = this.spec.strong ?? [0, this.bpb / 2];
    let b = 0;
    if (p.cur < lo || p.cur > hi) p.cur = Math.round(center);
    for (let i = 0; i < cell.length; i++) {
      const len = cell[i];
      const ch = chordAt(ctx.bcs, b);
      const cs = chordScale(this.scale.map((s) => (s + this.keyPc) % 12), ch);
      const strong = strongs.indexOf(b) >= 0 || i === 0;
      if (phraseEnd && i === 1) { b += len; continue; } // rest after the cadence note
      if (!strong && this.rand() > density) { b += len; continue; }
      let m: number;
      if (strong || phraseEnd) {
        const pcs = phraseEnd ? [ch.pcs[0], ch.pcs[1] ?? ch.pcs[0]] : ch.pcs;
        const cand = pitchesIn(pcs, Math.max(lo, p.cur - 7), Math.min(hi, p.cur + 7));
        const list = cand.length ? cand : pitchesIn(pcs, lo, hi);
        // prefer small motion, biased toward the register centre
        let best = list[0], bs = Infinity;
        for (const c of list) {
          const s = Math.abs(c - p.cur) + Math.abs(c - center) * 0.25 + this.rand() * 3 + (c === p.cur ? 2.5 : 0);
          if (s < bs) { bs = s; best = c; }
        }
        m = best;
      } else {
        const pool = pitchesIn(cs, lo, hi);
        let idx = pool.indexOf(nearest(pool, p.cur));
        let dir = this.rand() < 0.5 ? -1 : 1;
        if (p.cur > center + 4) dir = -1; else if (p.cur < center - 4) dir = 1;
        idx = clamp(idx + dir * (this.rand() < 0.15 ? 2 : 1), 0, pool.length - 1);
        m = pool[idx];
      }
      p.cur = m;
      out.push({ m, b, len, snap: false });
      b += len;
    }
  }

  drums(p: PartRT, ctx: BarCtx, overlay: boolean): void {
    let kit = p.spec.kit ?? {};
    let steps = p.spec.steps ?? (this.bpb === 6 ? 12 : this.bpb * 4);
    if (overlay && this.bpb !== 4) {
      if (p.spec.kit6) { kit = p.spec.kit6; steps = p.spec.steps6 ?? 12; } else steps = this.bpb * 4;
    }
    const last = ctx.step.bar === ctx.step.len - 1 && ctx.step.len >= 4;
    const useFill = last && p.spec.fill && this.rand() < 0.7 && !(overlay && this.bpb !== 4);
    const stepDur = this.barDur / steps;
    const root = mod(chordAt(ctx.bcs, 0).root, 12);
    for (const inst of Object.keys(kit)) {
      const pat = useFill && p.spec.fill![inst] != null ? p.spec.fill![inst] : kit[inst];
      const fn = DRUMS[inst];
      if (!fn) continue;
      for (let k = 0; k < steps; k++) {
        const ch = pat[k % pat.length];
        let v = ch === 'X' ? 1 : ch === 'x' ? 0.72 : ch === 'o' ? 0.35 : ch === '?' ? (this.rand() < 0.45 ? 0.5 : 0) : 0;
        if (!v) continue;
        if (this.nightSkip(p, ctx) && ch !== 'X') continue;
        v = this.vel(p, v, ctx);
        let t = ctx.t0 + k * stepDur;
        if (this.spec.swing && k % 2 === 1) t += this.spec.swing * stepDur;
        fn(this.E, p.level, t + Math.abs(this.hum()) * 0.5, v, root);
      }
    }
    // a fill added by the generator itself: if no fill pattern, occasionally flam the last beat
  }

  drone(p: PartRT, ctx: BarCtx): void {
    const every = p.spec.every ?? 4;
    if (ctx.step.bar % every !== 0) return;
    const P = this.patch(p);
    const notes = p.spec.notes ?? [0, 7];
    const base = 12 * ((p.spec.oct ?? 2) + 1) + this.keyPc;
    const len = Math.min(every, ctx.step.len - ctx.step.bar) * this.barDur;
    for (const n of notes) playNote(this.E, p.level, ctx.t0, base + n, len, this.vel(p, 1, ctx) / Math.sqrt(notes.length), P, { lfo: p.lfo ?? undefined, pool: this.pool });
  }

  ambient(p: PartRT, ctx: BarCtx): void {
    for (const ev of p.spec.events ?? []) {
      const fn = AMBIENT[ev.inst];
      if (!fn) continue;
      if (this.rand() >= ev.prob) continue;
      const [c0, c1] = ev.count ?? [1, 1];
      const count = c0 + Math.floor(this.rand() * (c1 - c0 + 1));
      for (let i = 0; i < count; i++) {
        const t = ctx.t0 + this.rand() * this.barDur;
        const [p0, p1] = ev.pitch ?? [1, 1];
        fn(this.E, p.level, t, (ev.vol ?? 1) * (0.7 + this.rand() * 0.3), {
          chordPcs: chordAt(ctx.bcs, (t - ctx.t0) / this.spb).pcs, rand: this.rand, pitch: p0 + this.rand() * (p1 - p0),
        });
      }
    }
  }
}

interface BarCtx { t0: number; bcs: BarChord[]; step: { sec: string; bar: number; len: number }; dyn: number; night: number; sec: string; }
interface VNote extends MelNote { v?: boolean; }

/** Melodic variation that keeps the structural (strong-beat) notes and alters ornaments only. */
export function varyPhrase(src: MelNote[], amount: number, rand: Rand): MelNote[] {
  if (amount <= 0) return src;
  const out: VNote[] = [];
  for (let i = 0; i < src.length; i++) {
    const n = src[i];
    const nx = src.slice(i + 1).find((x) => x.deg != null);
    if (n.deg == null || !nx || nx.deg == null) { out.push({ ...n }); continue; }
    const r = rand();
    const diff = nx.deg - n.deg;
    if (n.dur >= 1 && r < amount * 0.55) {
      const h = n.dur / 2;
      if (Math.abs(diff) === 2) { out.push({ ...n, dur: h }, { deg: n.deg + Math.sign(diff), alt: 0, start: 0, dur: h, v: true }); continue; }
      if (diff === 0) { out.push({ ...n, dur: h }, { deg: n.deg + 1, alt: 0, start: 0, dur: h / 2, v: true }, { ...n, dur: h / 2 }); continue; }
      if (Math.abs(diff) >= 3 && n.dur >= 1) {
        out.push({ ...n, dur: n.dur * 0.75 }, { deg: nx.deg - Math.sign(diff), alt: 0, start: 0, dur: n.dur * 0.25, v: true }); continue;
      }
    }
    const n2 = src[i + 1];
    if (n.dur === 0.5 && n2 && n2.dur === 0.5 && n2.deg != null && r > 1 - amount * 0.3) {
      out.push({ ...n, dur: 0.75 }, { ...n2, dur: 0.25 }); i++; continue;
    }
    out.push({ ...n });
  }
  let t = 0;
  for (const n of out) { n.start = t; t += n.dur; }
  return out;
}

/* ------------------------------------------------------------------ controller */
export class Music {
  current: TrackInstance | null = null;
  intensity = 0;
  tod = 0;
  reqId: string | null = null;
  overlaySpec: TrackSpec | null = null;
  private seedCounter = 1;
  constructor(public E: Engine, public tracks: Record<string, TrackSpec>, public seed: number) {
    this.overlaySpec = tracks.combat ?? null;
  }

  def(id: string, spec: TrackSpec): void {
    validateSpec(id, spec);
    this.tracks[id] = spec;
    if (id === 'combat') this.overlaySpec = spec;
  }

  private variantFor(id: string): string {
    const s = this.tracks[id];
    if (!s) return id;
    if (s.night && this.tod >= 0.75) return s.night;
    if (s.day && this.tod <= 0.25) return s.day;
    return id;
  }

  play(id: string, opt: PlayOptions = {}, at?: number): void {
    const spec = this.tracks[id];
    if (!spec) throw new Error('KAUDIO: unknown track ' + id);
    if (spec.stinger) { this.stinger(id, at); return; }
    this.reqId = id;
    this.switchTo(this.variantFor(id), opt.fade ?? 2, at);
  }

  private switchTo(id: string, fade: number, at?: number): void {
    if (this.current && this.current.id === id && this.current.stopAt == null) return;
    const t = at ?? this.E.now();
    if (this.current) this.current.stop(fade, t);
    const inst = new TrackInstance(this.E, this, id, this.tracks[id], t + 0.05, fade, this.seed * 1000 + this.seedCounter++);
    this.current = inst;
    this.E.tickers.add(inst);
    this.E.startClock();
  }

  stop(fade = 1.5, at?: number): void {
    if (this.current) this.current.stop(fade, at);
    this.current = null; this.reqId = null;
  }

  setIntensity(v: number, fade = 1.5, at?: number): void {
    this.intensity = clamp(v, 0, 1);
    if (this.current) this.current.applyIntensity(this.intensity, fade, at);
  }

  setTimeOfDay(v: number, at?: number): void {
    this.tod = clamp(v, 0, 1);
    if (this.current) this.current.applyTod(this.tod, 4, at);
    if (this.reqId) {
      const want = this.variantFor(this.current ? this.current.id : this.reqId);
      if (this.current && want !== this.current.id) this.switchTo(want, 6, at);
    }
  }

  stinger(id: string, at?: number): void {
    const t = at ?? this.E.now();
    const inst = new TrackInstance(this.E, this, id, this.tracks[id], t + 0.03, 0.02, this.seed * 1000 + this.seedCounter++);
    const d = this.E.duck.gain;
    d.cancelScheduledValues(t); d.setTargetAtTime(0.28, t, 0.06);
    let len = 0; for (const k of this.tracks[id].form) len += this.tracks[id].sections[k].chords.length;
    const end = t + len * inst.barDur;
    d.setTargetAtTime(1, end, 0.6);
    this.E.tickers.add(inst);
    this.E.startClock();
  }
}

export function validateSpec(id: string, spec: TrackSpec): void {
  if (NOTE_PC[spec.key] == null) throw new Error('KAUDIO: track ' + id + ' bad key ' + spec.key);
  if (!SCALES[spec.scale]) throw new Error('KAUDIO: track ' + id + ' bad scale ' + spec.scale);
  const bpb = spec.bpb ?? 4;
  for (const k of Object.keys(spec.sections)) {
    const s = spec.sections[k];
    for (const b of s.chords) parseBar(b, 0, bpb);
    if (s.melody) {
      const m = parseMelody(s.melody);
      const total = m.reduce((a, n) => a + n.dur, 0);
      if (Math.abs(total - s.chords.length * bpb) > 0.02) {
        throw new Error('KAUDIO: track ' + id + ' section ' + k + ' melody is ' + total + ' beats, expected ' + s.chords.length * bpb);
      }
    }
  }
  for (const f of [spec.form, ...(spec.altForms ?? []), spec.intro ?? []]) for (const s of f) if (!spec.sections[s]) throw new Error('KAUDIO: track ' + id + ' unknown section ' + s);
  for (const p of spec.parts) {
    const insts = Array.isArray(p.inst) ? p.inst : p.inst ? [p.inst] : [];
    for (const n of insts) if (!PATCHES[n]) throw new Error('KAUDIO: track ' + id + ' part ' + p.name + ' unknown patch ' + n);
  }
}

export type { Chord };
