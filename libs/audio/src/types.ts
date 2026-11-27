/* Kaizen audio — shared types. */

/** Every built-in sound-effect name. */
export const SFX_NAMES = [
  'swing_sword', 'hit_flesh', 'hit_metal', 'bow_shot', 'arrow_hit', 'fireball_cast', 'fireball_hit',
  'ice_cast', 'heal', 'dash', 'step_grass', 'step_stone', 'step_snow', 'step_water', 'chop', 'mine',
  'fish_cast', 'fish_catch', 'smelt', 'smith_hammer', 'cook_sizzle', 'burn', 'eat', 'coin', 'buy', 'sell',
  'bank_open', 'ui_click', 'ui_open', 'ui_close', 'quest_new', 'door_open', 'door_locked', 'lever',
  'pressure_plate', 'block_push', 'chest_open', 'key_pickup', 'splash', 'enemy_slime', 'enemy_bat',
  'enemy_skeleton', 'enemy_growl', 'enemy_moth', 'enemy_crab', 'boss_roar', 'boss_slam', 'player_hurt', 'player_death', 'level_up',
] as const;
export type SfxName = typeof SFX_NAMES[number];

export const LOOP_NAMES = ['rain_loop', 'wind_loop', 'fire_crackle_loop', 'water_loop', 'night_crickets_loop', 'tide_loop'] as const;
export type LoopName = typeof LOOP_NAMES[number];

export const TRACK_IDS = [
  'title', 'dal', 'dal_night', 'schemer', 'kust', 'kust_night', 'piek', 'grot', 'dungeon', 'combat', 'boss', 'boss_reina',
  'shop', 'ending', 'victory', 'levelup', 'quest', 'death', 'lullaby',
] as const;
export type TrackId = typeof TRACK_IDS[number];

export interface SfxOptions {
  /** World position of the sound source (same units as listenerX/Y). */
  x?: number; y?: number;
  /** Listener position; defaults to the value passed to setListener(). */
  listenerX?: number; listenerY?: number;
  /** Linear volume multiplier (default 1). */
  volume?: number;
  /** Pitch multiplier (default 1; small random variation is added on top for repeatable sounds). */
  pitch?: number;
}

export interface LoopHandle {
  readonly name: LoopName;
  stop(fade?: number): void;
  setVolume(v: number, fade?: number): void;
  /** Move the loop source (for distance attenuation/panning). */
  setPosition(x: number, y: number, listenerX?: number, listenerY?: number): void;
}

/** Oscillator layer of a synth patch. */
export interface OscLayer {
  type: OscillatorType;
  /** Frequency ratio vs. the note (default 1). */
  ratio?: number;
  /** Detune in cents. */
  detune?: number;
  gain?: number;
}

/** Data-driven synthesizer patch. */
export interface Patch {
  osc: OscLayer[];
  /** ADSR: attack, decay (s), sustain level (0..1), release (s). */
  a: number; d: number; s: number; r: number;
  /** Optional filter: base cutoff Hz, Q, envelope amount (Hz added at peak, decays with fenvDecay), keytracking 0..1 */
  filter?: { type?: BiquadFilterType; f: number; q?: number; env?: number; envDecay?: number; key?: number };
  /** FM: modulator ratio, index (x note frequency), index decay time. */
  fm?: { ratio: number; index: number; decay: number };
  /** Breath/attack noise amount (0..1) through a bandpass at noiseF. */
  noise?: number; noiseF?: number;
  /** Use the part's shared vibrato LFO (cents). */
  vib?: number;
  /** Overall gain of the patch (loudness normalisation). */
  gain?: number;
  /** Fixed pitch glide from (semitones) into the note over glideTime. */
  glide?: number; glideTime?: number;
}

export type PartRole = 'chord' | 'bass' | 'arp' | 'melody' | 'drums' | 'drone' | 'ambient';

export interface PartSpec {
  name: string;
  role: PartRole;
  /** Instrument patch name (see PATCHES) or array to alternate per section pass. */
  inst?: string | string[];
  /** Octave of the register centre (MIDI octave, C4 = 60). */
  oct?: number;
  vol?: number;
  pan?: number;
  /** Reverb / delay send 0..1 */
  rev?: number;
  dly?: number;
  /** Sections this part plays in (default all). */
  sections?: string[];
  /** Only from loop cycle n (0-based) on — gradual development. */
  fromCycle?: number;
  /** 'intense' parts are routed to the intensity layer (faded by setIntensity). */
  layer?: 'base' | 'intense';
  /** Probability (0..1) that the part is dropped for a whole section pass. */
  dropProb?: number;
  /** At night (timeOfDay=1) chance a note/bar is skipped. */
  nightSkip?: number;
  /** Vibrato depth (cents) / rate for the part LFO. */
  vibRate?: number;

  // --- chord ---
  /** Rhythm as [startBeat, durBeats, vel] within the bar; default whole bar. */
  rhythm?: [number, number, number?][];
  spread?: boolean;
  // --- bass ---
  /** [beat, tone(0 root,1 third,2 fifth,3 seventh,'o' octave), durBeats, vel] */
  pattern?: [number, number | 'o', number, number?][];
  // --- arp ---
  seq?: number[];
  rate?: number;
  gate?: number;
  // --- melody ---
  /** 'phrase' uses section melodies; 'gen' generative; 'both' = phrase then generative answer on later cycles. */
  mode?: 'phrase' | 'gen' | 'both';
  /** Variation amount 0..1 */
  vary?: number;
  /** Generative melody: density 0..1 and range in semitones around centre. */
  density?: number;
  range?: number;
  /** Shift by this many octaves on every other cycle. */
  octAlt?: number;
  // --- drums ---
  steps?: number;
  kit?: Record<string, string>;
  fill?: Record<string, string>;
  // --- drone ---
  notes?: number[];
  every?: number;
  // --- ambient ---
  events?: { inst: string; prob: number; count?: [number, number]; vol?: number; pitch?: [number, number] }[];
  /** Overlay percussion (combat layer) that can play over any track. */
  overlay?: boolean;
  /** Compound meter alternative kit for 6/8 tracks when used as overlay. */
  kit6?: Record<string, string>;
  steps6?: number;
}

export interface SectionSpec {
  /** One chord string per bar; several chords in one bar separated by spaces (equal split). */
  chords: string[];
  /** Melody: tokens "deg/dur" (deg 1 = tonic, 8 = octave, 0 = leading tone below, b/# prefix), "r/dur" = rest. */
  melody?: string;
  /** Dynamic multiplier for the section. */
  dyn?: number;
}

export interface TrackSpec {
  tempo: number;
  /** Beats per bar (in the unit the tempo counts). 6 = compound 6/8 counted in eighths. */
  bpb?: number;
  key: string;
  scale: string;
  /** Strong beats for generative melody (default [0, bpb/2]). */
  strong?: number[];
  swing?: number;
  sections: Record<string, SectionSpec>;
  /** Played once at start. */
  intro?: string[];
  /** Section order of one cycle. Alternative forms are picked at random per cycle. */
  form: string[];
  altForms?: string[][];
  parts: PartSpec[];
  /** Mix */
  gain?: number;
  warmth?: number;
  reverb?: number;
  delay?: number;
  /** Delay time in beats and feedback. */
  delayBeats?: number;
  feedback?: number;
  /** Stingers play once over the current music, ducking it. */
  stinger?: boolean;
  /** Night/day variant track id for setTimeOfDay auto switching. */
  night?: string;
  day?: string;
}

export interface PlayOptions { fade?: number; }

export interface RenderOptions {
  sampleRate?: number;
  intensity?: number;
  timeOfDay?: number;
  seed?: number;
  /** Timed parameter changes during the render. */
  events?: { t: number; intensity?: number; timeOfDay?: number; play?: string; fade?: number }[];
}
