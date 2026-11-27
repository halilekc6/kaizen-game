/* KAUDIO: procedural music + SFX (Web Audio only). Implements the engine's AudioService (unlock/sfx/playMusic)
   and adds the richer API (named sfx with spatialisation, loops, layered adaptive music). */
import { Engine } from './core';
import { Music } from './music';
import { SfxPlayer, Loop, LOOPS, SFX_RECIPES } from './sfx';
import { TRACKS, TRACK_ALIASES, LULLABY } from './tracks';
import { LoopHandle, LoopName, PlayOptions, SfxName, SfxOptions, TrackSpec, RenderOptions, SFX_NAMES, LOOP_NAMES, TRACK_IDS } from './types';

export * from './types';
export { TRACKS, TRACK_ALIASES, LULLABY, SFX_RECIPES };

export interface AudioOptions {
  /** Inject a context (e.g. OfflineAudioContext). Default: a new AudioContext on unlock(). */
  ctx?: BaseAudioContext;
  seed?: number;
  master?: number; music?: number; sfx?: number;
}

export class AudioService {
  engine: Engine | null = null;
  music!: MusicApi;
  private sfxp: SfxPlayer | null = null;
  private mus: Music | null = null;
  private vol = { master: 0.8, music: 0.7, sfx: 0.9 };
  private muted = false;
  private wantTrack: { id: string; opt: PlayOptions } | null = null;
  private wantIntensity = 0;
  private wantTod = 0;
  private loops = new Set<Loop>();
  private seed: number;
  private tracks: Record<string, TrackSpec> = { ...TRACKS };

  constructor(public opts: AudioOptions = {}) {
    this.seed = opts.seed ?? 1;
    if (opts.master != null) this.vol.master = opts.master;
    if (opts.music != null) this.vol.music = opts.music;
    if (opts.sfx != null) this.vol.sfx = opts.sfx;
    const self = this;
    this.music = {
      play: (id, o = {}) => self.playTrack(id, o),
      stop: (fade = 1.5) => { self.wantTrack = null; self.mus?.stop(fade); },
      setIntensity: (v, fade) => self.setIntensity(v, fade),
      setTimeOfDay: (v) => self.setTimeOfDay(v),
      get current() { return self.mus?.current?.id ?? self.wantTrack?.id ?? null; },
    };
    if (opts.ctx) this.init(opts.ctx);
  }

  get ctx(): BaseAudioContext | null { return this.engine ? this.engine.ctx : null; }
  get ready(): boolean { return !!this.engine; }

  private init(ctx: BaseAudioContext): void {
    const E = (this.engine = new Engine(ctx, this.seed));
    this.sfxp = new SfxPlayer(E);
    this.mus = new Music(E, this.tracks, this.seed);
    this.applyVolumes(true);
    if (this.wantTrack) { const w = this.wantTrack; this.mus.play(this.resolve(w.id), w.opt); }
    this.mus.setIntensity(this.wantIntensity, 0.01); this.mus.setTimeOfDay(this.wantTod);
  }

  /** Create/resume the AudioContext. Call from a user gesture. Safe to call repeatedly. */
  unlock(): void {
    if (!this.engine) {
      try {
        const g = globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
        const C = g.AudioContext || g.webkitAudioContext;
        if (!C) return;
        this.init(new C());
      } catch (e) { console.warn('KAUDIO: cannot create AudioContext', e); return; }
    }
    const c = this.engine!.ctx as AudioContext;
    if (c.state === 'suspended' && c.resume) c.resume().catch(() => { /* needs gesture */ });
  }

  setVolume(master?: number, music?: number, sfx?: number): void {
    if (master != null) this.vol.master = master;
    if (music != null) this.vol.music = music;
    if (sfx != null) this.vol.sfx = sfx;
    this.applyVolumes(false);
  }
  mute(m: boolean = !this.muted): boolean { this.muted = m; this.applyVolumes(false); return m; }
  get isMuted(): boolean { return this.muted; }
  private applyVolumes(immediate: boolean): void {
    const E = this.engine; if (!E) return;
    const t = E.now(), k = immediate ? 0.001 : 0.05;
    E.master.gain.setTargetAtTime(this.muted ? 0 : this.vol.master, t, k);
    E.musicBus.gain.setTargetAtTime(this.vol.music, t, k);
    E.sfxBus.gain.setTargetAtTime(this.vol.sfx, t, k);
  }

  private resolve(id: string): string {
    const r = this.tracks[id] ? id : TRACK_ALIASES[id];
    if (!r || !this.tracks[r]) throw new Error('KAUDIO: unknown track ' + id);
    return r;
  }
  private playTrack(id: string, o: PlayOptions): void {
    const r = this.resolve(id);
    if (!this.tracks[r].stinger) this.wantTrack = { id: r, opt: o };
    this.mus?.play(r, o);
  }
  setIntensity(v: number, fade?: number): void { this.wantIntensity = v; this.mus?.setIntensity(v, fade); }
  setTimeOfDay(v: number): void { this.wantTod = v; this.mus?.setTimeOfDay(v); }
  /** Register/replace a track at runtime (modding). */
  defTrack(id: string, spec: TrackSpec): void { this.tracks[id] = spec; if (this.mus) this.mus.def(id, spec); }

  setListener(x: number, y: number): void { if (this.engine) { this.engine.listener.x = x; this.engine.listener.y = y; } else this.pendingListener = { x, y }; }
  private pendingListener: { x: number; y: number } | null = null;

  /**
   * Named effect with panning/attenuation, or the engine's legacy `sfx(f, d, type, vol, slide, delay)` beep.
   * Returns true if a sound was started.
   */
  sfx(name: SfxName | number, a?: SfxOptions | number, type?: OscillatorType, vol?: number, slide?: number, delay?: number): boolean {
    const E = this.engine; if (!E || !this.sfxp) return false;
    if (this.pendingListener) { E.listener.x = this.pendingListener.x; E.listener.y = this.pendingListener.y; this.pendingListener = null; }
    if (typeof name === 'number') return this.legacy(name, a as number | undefined, type, vol, slide, delay);
    const o = (a as SfxOptions) ?? {};
    const sp = E.spatialFor(o);
    if (!sp) return false;
    const v = (o.volume ?? 1) * sp.vol;
    if (v < 0.004) return false;
    return this.sfxp.play(name, v, sp.pan, o.pitch ?? 1);
  }

  private legacy(f: number, d = 0.08, type: OscillatorType = 'square', vol = 0.04, slide = 0, delay = 0): boolean {
    const E = this.engine!, t = E.now() + delay + 0.005;
    if (this.legacyLive >= 12) return false;
    this.legacyLive++;
    const v = E.voice(E.sfxBus); v.ondispose = () => { this.legacyLive--; };
    const o = v.osc(type, f, t, t + d + 0.05);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + d);
    const g = v.gain(0); o.connect(g); g.connect(v.out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 4, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    return true;
  }
  private legacyLive = 0;

  /** Looping ambience; returns a handle. Before unlock() returns an inert handle. */
  loop(name: LoopName, o: { volume?: number; x?: number; y?: number; listenerX?: number; listenerY?: number } = {}): LoopHandle {
    const E = this.engine;
    if (!E || !LOOPS[name]) return { name, stop() { /* */ }, setVolume() { /* */ }, setPosition() { /* */ } };
    const l = new Loop(E, name, LOOPS[name], o.volume ?? 1);
    this.loops.add(l);
    const stop = l.stop.bind(l);
    l.stop = (fade = 1) => { stop(fade); this.loops.delete(l); };
    if (o.x != null && o.y != null) l.setPosition(o.x, o.y, o.listenerX, o.listenerY);
    return l;
  }

  /* ---- engine AudioService compatibility ---- */
  /** `audio.playMusic(id | null)`: region music ids, aliases included; unknown ids fall silent. */
  playMusic(id: string | null): void {
    if (id == null) { this.music.stop(); return; }
    try { this.playTrack(id, { fade: 2 }); } catch (e) { console.warn('KAUDIO', (e as Error).message); this.music.stop(); }
  }

  stats() { return this.engine ? { ...this.engine.stats, loops: this.loops.size } : null; }

  /**
   * Offline rendering helper (OfflineAudioContext): pre-schedules `seconds` of audio by stepping the sequencer
   * on virtual time, applying timed events. Then call ctx.startRendering().
   */
  prerender(seconds: number, o: RenderOptions = {}, step = 0.25): void {
    const E = this.engine; if (!E) throw new Error('KAUDIO: not initialised');
    const ev = [...(o.events ?? [])].sort((a, b) => a.t - b.t);
    if (o.intensity != null) this.setIntensity(o.intensity, 0.01);
    if (o.timeOfDay != null) this.setTimeOfDay(o.timeOfDay);
    let i = 0;
    for (let t = 0; t <= seconds; t += step) {
      E.vnow = t;
      while (i < ev.length && ev[i].t <= t) {
        const e = ev[i++];
        if (e.play) this.mus!.play(this.resolve(e.play), { fade: e.fade }, e.t);
        if (e.intensity != null) this.mus!.setIntensity(e.intensity, 0.5, e.t);
        if (e.timeOfDay != null) this.mus!.setTimeOfDay(e.timeOfDay, e.t);
      }
      E.pump(t + E.lookahead);
    }
    E.vnow = null;
  }

  dispose(): void {
    this.music.stop(0.05);
    for (const l of [...this.loops]) l.stop(0.05);
    this.engine?.stopClock();
    const c = this.engine?.ctx as AudioContext | undefined;
    if (c && c.close && !this.opts.ctx) c.close().catch(() => { /* */ });
  }
}

export interface MusicApi {
  play(trackId: string, o?: PlayOptions): void;
  stop(fade?: number): void;
  setIntensity(v: number, fade?: number): void;
  setTimeOfDay(v: number): void;
  readonly current: string | null;
}

export const ALL = { sfx: SFX_NAMES, loops: LOOP_NAMES, tracks: TRACK_IDS };
export function createAudio(o?: AudioOptions): AudioService { return new AudioService(o); }
export default AudioService;
