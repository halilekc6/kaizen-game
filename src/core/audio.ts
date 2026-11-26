/* Audio service. The default implementation is the built-in synth; an external music/sfx library
   (e.g. a KAUDIO module) can replace it with setAudioService() as long as it implements AudioService. */
import type { SfxArgs } from '../types';

export interface AudioService {
  /** Create/resume the AudioContext after a user gesture. */
  unlock(): void;
  /** Short synth effect. */
  sfx(f: number, d?: number, type?: OscillatorType, vol?: number, slide?: number, delay?: number): void;
  /** Start a registered music track (null = silence). Called on region enter with ambience.music. */
  playMusic(id: string | null): void;
}

/** Music track registry: start(ctx) returns a stop function. */
export const MUSIC: Record<string, { id: string; start(ac: AudioContext): (() => void) | void }> = {};
export function defMusic(id: string, start: (ac: AudioContext) => (() => void) | void) { MUSIC[id] = { id, start }; return MUSIC[id]; }

class SynthAudio implements AudioService {
  ac: AudioContext | null = null;
  private want: string | null = null;
  private cur: string | null = null;
  private stop: (() => void) | null = null;
  unlock() {
    if (this.ac) return;
    try { const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; this.ac = new C(); } catch (e) { this.ac = null; }
    if (this.ac && this.want) this.playMusic(this.want);
  }
  sfx(f: number, d = 0.08, type: OscillatorType = 'square', vol = 0.04, slide = 0, delay = 0) {
    const ac = this.ac; if (!ac) return;
    try {
      const o = ac.createOscillator(), ga = ac.createGain(), t = ac.currentTime + delay;
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
      ga.gain.setValueAtTime(vol, t); ga.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(ga); ga.connect(ac.destination); o.start(t); o.stop(t + d);
    } catch (e) { /* best effort */ }
  }
  playMusic(id: string | null) {
    this.want = id;
    if (this.cur === id) return;
    if (this.stop) { try { this.stop(); } catch (e) { /* ignore */ } }
    this.stop = null; this.cur = null;
    const tr = id ? MUSIC[id] : null;
    if (!tr || !this.ac) return;
    this.cur = id;
    try { this.stop = tr.start(this.ac) || null; } catch (e) { console.error('[music ' + id + ']', e); }
  }
}

export let audio: AudioService = new SynthAudio();
export function setAudioService(a: AudioService) { audio = a; }
/** Shorthand used all over the game. */
export const sfx = (...a: SfxArgs) => audio.sfx(...a);
