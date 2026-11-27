/* Track data. Every track is a TrackSpec: harmony (roman numerals), melodies (scale-degree tokens), parts.
   Melody tokens: "deg/beats"; 1 = tonic of the part octave, 8 = octave up, 0 = 7th below, -1 = 6th below; b/# alter.
   Reina's lullaby (leitmotif): E G B -> A ("drie omhoog, een omlaag") recurs in dal, kust_night, piek, boss_reina,
   ending and the `lullaby` stinger. */
import { TrackSpec, PartSpec } from './types';

/** The lullaby as absolute MIDI notes (E4 G4 B4 A4). */
export const LULLABY = [64, 67, 71, 69];

const D4: Record<string, string> = {}; // empty kit helper
void D4;

/** Percussion layer that setIntensity() fades in over any non-stinger track (tempo-synced). */
const COMBAT_OVERLAY: PartSpec[] = [
  { name: 'cb_taiko', role: 'drums', overlay: true, vol: 0.9, rev: 0.15, steps: 16,
    kit: { taiko: 'X.....x.X...x...', snare: '....X.......X..o', hat: 'x.x.x.x.x.x.x.xx' },
    kit6: { taiko: 'X.....X..x..', snare: '......X.....', hat: 'x.xx.xx.xx.x' }, steps6: 12,
    fill: { taiko: 'X...x.x.X.x.xxxx', snare: '....X...X.X.XXXX' } },
  { name: 'cb_low', role: 'drums', overlay: true, vol: 0.6, steps: 16,
    kit: { lowtom: '..x...x...x...x.', kick: 'X.......X.......' }, kit6: { lowtom: '..x..x..x..x', kick: 'X.....X.....' }, steps6: 12 },
];

export const TRACKS: Record<string, TrackSpec> = {
  /* Heroic main theme. D major, 88 bpm. A: I bVII IV I | vi IV Vsus4-V V; B: vi IV I V | vi IV bVI-bVII I. */
  title: {
    tempo: 88, key: 'D', scale: 'major', gain: 1.0, warmth: 7000, reverb: 0.45, delay: 0.12, delayBeats: 0.75,
    sections: {
      I: { chords: ['I', 'bVII', 'IV', 'I'], dyn: 0.8 },
      A: { chords: ['I', 'bVII', 'IV', 'I', 'vi', 'IV', 'Vsus4 V', 'V'],
        melody: '1/.75 1/.25 5/2 4/.5 3/.5 4/1.5 5/.5 4/1 2/1 1/1 2/.5 3/.5 4/2 3/1.5 2/.5 1/2 6/1 5/.5 6/.5 8/2 8/1.5 6/.5 4/1 6/1 2/1 4/1 5/1 7/1 5/3 r/1' },
      A2: { chords: ['I', 'bVII', 'IV', 'I', 'vi', 'IV', 'V', 'I'],
        melody: '1/.75 1/.25 5/2 4/.5 3/.5 4/1.5 5/.5 4/1 2/1 1/1 2/.5 3/.5 4/2 3/1.5 2/.5 1/2 6/1 5/.5 6/.5 8/2 8/1.5 6/.5 4/1 6/1 5/1 7/1 9/1 7/1 8/3 r/1' },
      B: { chords: ['vi', 'IV', 'I', 'V', 'vi', 'IV', 'bVI bVII', 'I'], dyn: 0.88,
        melody: '3/2 2/1 1/1 -1/2 1/1 2/1 3/3 5/1 2/2 0/1 -2/1 -1/1 1/1 3/2 4/1 3/.5 2/.5 1/2 b3/1 1/1 2/1 4/1 5/1.5 3/.5 1/2' },
    },
    intro: ['I'], form: ['A', 'A2', 'B', 'A2'], altForms: [['A2', 'B', 'B', 'A2']],
    parts: [
      { name: 'strings', role: 'chord', inst: 'strings', oct: 3, vol: 0.9, rev: 0.6, pan: -0.15 },
      { name: 'brass', role: 'chord', inst: 'horn', oct: 3, vol: 0.45, rev: 0.4, sections: ['A2', 'B'], rhythm: [[0, 1.5], [1.5, 0.5, 0.7], [2, 2, 0.85]], fromCycle: 0 },
      { name: 'harp', role: 'arp', inst: 'harp', oct: 4, rate: 0.5, seq: [0, 1, 2, 3, 4, 3, 2, 1], vol: 0.5, rev: 0.5, dly: 0.3, pan: 0.3, nightSkip: 0.5 },
      { name: 'bass', role: 'bass', inst: 'bass', oct: 2, pattern: [[0, 0, 1.5, 1], [1.5, 0, 0.5, 0.7], [2, 2, 1, 0.8], [3, 'o', 1, 0.7]], vol: 0.8 },
      { name: 'lead', role: 'melody', inst: ['brass', 'flute', 'brass'], oct: 4, vol: 0.9, rev: 0.45, dly: 0.2, vary: 0.4, mode: 'both', sections: ['A', 'A2', 'B'] },
      { name: 'drums', role: 'drums', vol: 0.7, rev: 0.3, sections: ['A2', 'B'],
        kit: { timp: 'X.......x.......', snare: '............o.o.', crash: '' }, fill: { timp: 'X.......x.x.xxxx', snare: '........o.o.xxXX' } },
    ],
  },

  /* Dal day. G major, 96 bpm. A: I IV vi V | I IV ii-V I; L (lullaby): vi V IV V | vi V IV-V I. */
  dal: {
    tempo: 96, key: 'G', scale: 'major', gain: 1.0, warmth: 5200, reverb: 0.35, delay: 0.15, delayBeats: 0.75, night: 'dal_night',
    sections: {
      A: { chords: ['I', 'IV', 'vi', 'V', 'I', 'IV', 'ii V', 'I'],
        melody: '3/1 5/1 8/1.5 7/.5 6/1.5 5/.5 4/1 3/1 3/2 6/1 5/1 5/3 r/1 3/1 5/1 8/1.5 9/.5 8/1.5 9/.5 8/1 6/1 6/1 4/1 5/1 0/1 1/3 r/1' },
      L: { chords: ['vi', 'V', 'IV', 'V', 'vi', 'V', 'IV V', 'I'], dyn: 0.85,
        melody: '-1/1 1/1 3/2 2/3 r/1 1/1 -1/1 1/1 3/1 2/2 0/2 -1/1 1/1 3/2 2/2 5/2 3/1 1/1 2/1 0/1 1/3 r/1' },
      C: { chords: ['IV', 'I', 'IV', 'V', 'vi', 'iii', 'IV', 'Vsus4 V'], dyn: 0.9 },
    },
    form: ['A', 'A', 'C', 'L', 'A'], altForms: [['A', 'C', 'A', 'L'], ['C', 'A', 'L', 'A']],
    parts: [
      { name: 'pad', role: 'chord', inst: 'warmpad', oct: 3, vol: 0.7, rev: 0.5 },
      { name: 'pluck', role: 'arp', inst: 'pluck', oct: 4, rate: 0.5, seq: [0, 2, 1, 2, 3, 2, 1, 2], vol: 0.55, pan: 0.25, dly: 0.25, rev: 0.3, gate: 0.6, nightSkip: 0.5, dropProb: 0.2 },
      { name: 'bass', role: 'bass', inst: 'subbass', oct: 2, pattern: [[0, 0, 1.5, 1], [2, 2, 1, 0.7], [3, 0, 1, 0.6]], vol: 0.8 },
      { name: 'lead', role: 'melody', inst: ['flute', 'flute', 'musicbox'], oct: 5, vol: 0.85, rev: 0.4, dly: 0.25, vary: 0.45, mode: 'both', pan: -0.1 },
      { name: 'shaker', role: 'drums', vol: 0.5, kit: { shaker: 'x.o.x.o.x.o.x.oo', brush: '....x.......x...' }, fromCycle: 0, dropProb: 0.25 },
      { name: 'birds', role: 'ambient', vol: 0.8, rev: 0.4, events: [{ inst: 'bird', prob: 0.35, count: [1, 2] }] },
    ],
  },

  /* Dal night. G dorian, 72 bpm, sparse: i IV i bVII | bIII IV v i. */
  dal_night: {
    tempo: 72, key: 'G', scale: 'dorian', gain: 1.3, warmth: 3000, reverb: 0.5, delay: 0.2, delayBeats: 1.5, day: 'dal',
    sections: {
      A: { chords: ['i', 'IV', 'i', 'bVII', 'bIII', 'IV', 'v', 'i'],
        melody: '5/2 3/2 6/2 5/1 4/1 3/1.5 2/.5 1/2 2/2 4/2 3/2 5/2 6/1 5/1 4/2 5/1 7/1 9/2 8/2 r/2' },
      P: { chords: ['i', 'IV', 'bVII', 'i'], dyn: 0.8 },
    },
    form: ['P', 'A', 'P', 'A'],
    parts: [
      { name: 'pad', role: 'chord', inst: 'pad', oct: 3, vol: 0.75, rev: 0.6 },
      { name: 'lead', role: 'melody', inst: ['flute', 'musicbox'], oct: 4, vol: 0.75, rev: 0.6, dly: 0.3, vary: 0.4, mode: 'both', density: 0.5, sections: ['A'] },
      { name: 'harp', role: 'arp', inst: 'harp', oct: 4, rate: 1, seq: [0, 2, 1, 3], vol: 0.45, rev: 0.6, dly: 0.3, nightSkip: 0.3 },
      { name: 'bass', role: 'bass', inst: 'subbass', oct: 2, pattern: [[0, 0, 4, 1]], vol: 0.7 },
      { name: 'night', role: 'ambient', vol: 1, rev: 0.3, events: [{ inst: 'cricket', prob: 0.9, count: [2, 5] }, { inst: 'owl', prob: 0.08 }] },
    ],
  },

  /* Schemerwoud (dark forest). D aeolian, 64 bpm: i bVI bVII i | i iv bVI-bVII i. Drips, distant drum, croaks. */
  schemer: {
    tempo: 64, key: 'D', scale: 'minor', gain: 1.5, warmth: 2600, reverb: 0.6, delay: 0.25, delayBeats: 1.5, feedback: 0.45,
    sections: {
      A: { chords: ['i', 'bVI', 'bVII', 'i', 'i', 'iv', 'bVI bVII', 'i'],
        melody: '1/1 3/1 5/2 6/2 5/1 3/1 4/2 2/2 1/3 r/1 5/1 6/1 5/2 4/2 6/2 8/1 6/1 7/1 4/1 5/3 r/1' },
      D: { chords: ['i', 'i', 'bVI', 'bVI'], dyn: 0.75 },
    },
    form: ['D', 'A', 'D', 'A'], altForms: [['A', 'D', 'D', 'A']],
    parts: [
      { name: 'drone', role: 'drone', inst: 'drone', oct: 1, notes: [0, 7], every: 4, vol: 0.8, rev: 0.4 },
      { name: 'pad', role: 'chord', inst: 'glasspad', oct: 3, vol: 0.55, rev: 0.7 },
      { name: 'lead', role: 'melody', inst: ['reed', 'flute'], oct: 4, vol: 0.7, rev: 0.6, dly: 0.35, vary: 0.5, mode: 'both', density: 0.5, sections: ['A'] },
      { name: 'drum', role: 'drums', vol: 0.6, rev: 0.6, kit: { lowtom: 'X...............', tom: '..........o.....' } },
      { name: 'amb', role: 'ambient', vol: 0.9, rev: 0.7, events: [{ inst: 'drip', prob: 0.7, count: [1, 2] }, { inst: 'croak', prob: 0.3 }, { inst: 'owl', prob: 0.06 }] },
    ],
  },

  /* Zoutkust day. A mixolydian 6/8 shanty (eighths at 210 = dotted quarter 70): I I bVII bVII | I IV v I. */
  kust: {
    tempo: 210, bpb: 6, strong: [0, 3], key: 'A', scale: 'mixolydian', gain: 1.0, warmth: 6000, reverb: 0.3, delay: 0.1, delayBeats: 3, night: 'kust_night',
    sections: {
      A: { chords: ['I', 'I', 'bVII', 'bVII', 'I', 'IV', 'v', 'I'],
        melody: '1/2 3/1 5/2 3/1 3/2 2/1 1/3 7/2 6/1 4/2 2/1 2/2 4/1 7/3 8/2 7/1 5/3 6/2 5/1 4/3 5/2 7/1 9/2 7/1 8/5 r/1' },
      B: { chords: ['IV', 'I', 'bVII', 'I', 'IV', 'I', 'v', 'I'], dyn: 0.9 },
    },
    form: ['A', 'A', 'B', 'A'],
    parts: [
      { name: 'accordion', role: 'chord', inst: 'reed', oct: 3, vol: 0.45, rev: 0.3, rhythm: [[0, 1, 0.5], [1.5, 1.5, 0.9], [3, 1, 0.5], [4.5, 1.5, 0.9]] },
      { name: 'oompah', role: 'bass', inst: 'bass', oct: 2, pattern: [[0, 0, 1.5, 1], [3, 2, 1.5, 0.8]], vol: 0.85 },
      { name: 'lead', role: 'melody', inst: ['lead', 'flute'], oct: 4, vol: 0.75, rev: 0.3, dly: 0.15, vary: 0.45, mode: 'both' },
      { name: 'perc', role: 'drums', vol: 0.55, steps: 12, kit: { kick: 'X.....x.....', clap: '......X.....', shaker: 'x.xx.xx.xx.x' }, dropProb: 0.2 },
      { name: 'sea', role: 'ambient', vol: 0.7, rev: 0.3, events: [{ inst: 'gust', prob: 0.3 }] },
    ],
  },

  /* Zoutkust night. A dorian, 84 bpm, sparse; the lullaby (E G B / A over v / i) surfaces. */
  kust_night: {
    tempo: 84, key: 'A', scale: 'dorian', gain: 1.25, warmth: 3200, reverb: 0.55, delay: 0.25, delayBeats: 1.5, day: 'kust',
    sections: {
      A: { chords: ['i', 'IV', 'i', 'bVII', 'i', 'IV', 'bVII', 'i'], dyn: 0.85 },
      L: { chords: ['v', 'i', 'v', 'IV', 'v', 'i', 'bVII', 'i'],
        melody: '5/1 7/1 9/2 8/3 r/1 5/1 7/1 9/2 6/4 5/1 7/1 9/2 8/2 5/2 7/2 4/2 1/3 r/1' },
    },
    form: ['A', 'L', 'A', 'A'],
    parts: [
      { name: 'pad', role: 'chord', inst: 'pad', oct: 3, vol: 0.75, rev: 0.6 },
      { name: 'fiddle', role: 'melody', inst: ['strings', 'musicbox'], oct: 4, vol: 0.8, rev: 0.5, dly: 0.25, vary: 0.35, mode: 'both', density: 0.45 },
      { name: 'bass', role: 'bass', inst: 'subbass', oct: 2, pattern: [[0, 0, 2.5, 1], [3, 2, 1, 0.6]], vol: 0.7 },
      { name: 'waves', role: 'ambient', vol: 0.8, rev: 0.4, events: [{ inst: 'gust', prob: 0.5 }, { inst: 'cricket', prob: 0.3, count: [1, 2] }] },
    ],
  },

  /* Klokkenpiek (frozen time). F lydian, 60 bpm, bells + clock tick: Imaj7 II Imaj7 II | vi7 iii II II; L = lullaby over vii / I. */
  piek: {
    tempo: 60, key: 'F', scale: 'lydian', gain: 1.0, warmth: 7000, reverb: 0.6, delay: 0.3, delayBeats: 0.75, feedback: 0.45,
    sections: {
      A: { chords: ['Imaj7', 'II', 'Imaj7', 'II', 'vi7', 'iii', 'II', 'II'],
        melody: '3/1 5/1 7/2 6/1 4/1 2/2 7/1 5/1 3/2 4/3 r/1 6/2 5/1 3/1 5/2 7/2 6/2 4/1 6/1 9/3 r/1' },
      L: { chords: ['vii', 'Imaj7', 'vii', 'II'], dyn: 0.8, melody: '0/1 2/1 4/2 3/3 r/1 0/1 2/1 4/2 2/4' },
    },
    form: ['A', 'L', 'A', 'A'], altForms: [['A', 'A', 'L']],
    parts: [
      { name: 'glass', role: 'chord', inst: 'glasspad', oct: 3, vol: 0.7, rev: 0.7 },
      { name: 'bells', role: 'melody', inst: ['bell', 'musicbox'], oct: 5, vol: 0.75, rev: 0.6, dly: 0.4, vary: 0.4, mode: 'both' },
      { name: 'arp', role: 'arp', inst: 'glass', oct: 5, rate: 1, seq: [0, 2, 1, 3], vol: 0.35, rev: 0.6, dly: 0.4, pan: 0.3, nightSkip: 0.4 },
      { name: 'bass', role: 'bass', inst: 'subbass', oct: 2, pattern: [[0, 0, 4, 1]], vol: 0.6 },
      { name: 'clock', role: 'drums', vol: 0.5, rev: 0.3, kit: { rim: 'x...o...x...o...' } },
      { name: 'wind', role: 'ambient', vol: 0.6, rev: 0.4, events: [{ inst: 'gust', prob: 0.25 }] },
    ],
  },

  /* Crystal cave. A aeolian, 84 bpm: iadd9 bVImaj7 bIII bVII; generative glass melody with long echo. */
  grot: {
    tempo: 84, key: 'A', scale: 'minor', gain: 1.0, warmth: 8000, reverb: 0.7, delay: 0.45, delayBeats: 0.75, feedback: 0.5,
    sections: { A: { chords: ['iadd9', 'bVImaj7', 'bIII', 'bVII', 'iadd9', 'iv7', 'bVImaj7', 'Vsus4'] } },
    form: ['A'],
    parts: [
      { name: 'pad', role: 'chord', inst: 'glasspad', oct: 3, vol: 0.6, rev: 0.8 },
      { name: 'arp', role: 'arp', inst: 'glass', oct: 5, rate: 0.5, seq: [0, 2, 4, 1, 3, 5, 2, 4], vol: 0.4, rev: 0.6, dly: 0.6, pan: -0.2, nightSkip: 0.3 },
      { name: 'mel', role: 'melody', inst: 'bell', oct: 5, mode: 'gen', density: 0.45, range: 12, vol: 0.5, rev: 0.7, dly: 0.5, pan: 0.25, fromCycle: 0 },
      { name: 'bass', role: 'bass', inst: 'subbass', oct: 2, pattern: [[0, 0, 4, 1]], vol: 0.55 },
      { name: 'amb', role: 'ambient', vol: 0.8, rev: 0.8, events: [{ inst: 'drip', prob: 0.6 }, { inst: 'crystal', prob: 0.3 }] },
    ],
  },

  /* Dungeon (d_ruines). E phrygian, 80 bpm, tense/sparse: i bII i i | iv bII bvii i. */
  dungeon: {
    tempo: 80, key: 'E', scale: 'phrygian', gain: 1.1, warmth: 3000, reverb: 0.55, delay: 0.2, delayBeats: 1.5, feedback: 0.4,
    sections: {
      A: { chords: ['i', 'bII', 'i', 'i', 'iv', 'bII', 'bvii', 'i'],
        melody: '5/1.5 6/.5 5/2 6/3 r/1 3/1 2/1 1/2 r/4 4/2 3/1 4/1 6/1 4/1 2/2 2/2 1/1 0/1 1/3 r/1' },
    },
    form: ['A'],
    parts: [
      { name: 'drone', role: 'drone', inst: 'drone', oct: 1, notes: [0, 7], every: 8, vol: 0.9, rev: 0.4 },
      { name: 'pulse', role: 'bass', inst: 'pizz', oct: 2, pattern: [[0, 0, 0.5, 1], [1, 0, 0.5, 0.6], [2, 0, 0.5, 0.8], [3, 0, 0.5, 0.6], [3.5, 1, 0.5, 0.5]], vol: 0.6, rev: 0.3 },
      { name: 'bells', role: 'melody', inst: ['bell', 'reed'], oct: 4, vol: 0.6, rev: 0.6, dly: 0.3, vary: 0.4, mode: 'both', density: 0.4, dropProb: 0.25 },
      { name: 'heart', role: 'drums', vol: 0.6, rev: 0.3, kit: { heart: 'X.......X.......', hat: '..o...o...o...o.' } },
      { name: 'amb', role: 'ambient', vol: 0.8, rev: 0.7, events: [{ inst: 'drip', prob: 0.5 }, { inst: 'chain', prob: 0.15 }, { inst: 'rumble', prob: 0.08 }] },
    ],
  },

  /* Combat (standalone; its overlay parts are what setIntensity() adds to other tracks). E minor 132: i bVI bVII i | i bVI iv V. */
  combat: {
    tempo: 132, key: 'E', scale: 'harmonicMinor', gain: 1.0, warmth: 6000, reverb: 0.25, delay: 0.1, delayBeats: 0.75,
    sections: { A: { chords: ['i', 'bVI', 'bVII', 'i', 'i', 'bVI', 'iv', 'V'] } },
    form: ['A'],
    parts: [
      ...COMBAT_OVERLAY.map((p) => ({ ...p, overlay: true, layer: 'base' as const })),
      { name: 'ost', role: 'bass', inst: 'bass', oct: 2, pattern: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 0.6], [1, 'o', 0.5, 0.8], [1.5, 0, 0.5, 0.6], [2, 0, 0.5, 1], [2.5, 0, 0.5, 0.6], [3, 2, 0.5, 0.8], [3.5, 'o', 0.5, 0.7]], vol: 0.8 },
      { name: 'stabs', role: 'chord', inst: 'stab', oct: 3, vol: 0.7, rev: 0.25, rhythm: [[0, 0.5], [1.5, 0.5, 0.8], [3, 0.5, 0.9]] },
      { name: 'lead', role: 'melody', inst: 'brass', oct: 4, mode: 'gen', density: 0.8, range: 12, vol: 0.55, rev: 0.3, fromCycle: 1 },
    ],
  },

  /* Boss (Koning Stilstand / generic). C harmonic minor 144: i bVI iv V | i bII bVI V. */
  boss: {
    tempo: 144, key: 'C', scale: 'harmonicMinor', gain: 1.0, warmth: 7000, reverb: 0.3, delay: 0.1, delayBeats: 0.75,
    sections: {
      A: { chords: ['i', 'bVI', 'iv', 'V', 'i', 'bII', 'bVI', 'V'],
        melody: '1/1 1/.5 1/.5 5/2 6/1.5 5/.5 3/2 4/1 6/1 8/1 6/1 5/1 7/1 9/2 8/1 8/.5 8/.5 12/2 b9/1.5 8/.5 6/2 8/1 6/1 3/2 2/1 0/1 -2/2' },
      B: { chords: ['i', 'i', 'bVI', 'bVI', 'iv', 'iv', 'V', 'V'], dyn: 0.9 },
    },
    form: ['A', 'B', 'A'],
    parts: [
      { name: 'ost', role: 'bass', inst: 'bass', oct: 2, pattern: [[0, 0, 0.25, 1], [0.25, 0, 0.25, 0.5], [0.5, 'o', 0.25, 0.8], [0.75, 0, 0.25, 0.5], [1, 0, 0.25, 1], [1.25, 0, 0.25, 0.5], [1.5, 'o', 0.25, 0.8], [1.75, 0, 0.25, 0.5], [2, 0, 0.25, 1], [2.25, 0, 0.25, 0.5], [2.5, 'o', 0.25, 0.8], [2.75, 0, 0.25, 0.5], [3, 2, 0.25, 1], [3.25, 2, 0.25, 0.5], [3.5, 'o', 0.25, 0.8], [3.75, 2, 0.25, 0.5]], vol: 0.7 },
      { name: 'choir', role: 'chord', inst: 'choir', oct: 3, vol: 0.6, rev: 0.5 },
      { name: 'stabs', role: 'chord', inst: 'stab', oct: 4, vol: 0.55, rev: 0.25, rhythm: [[0.5, 0.25], [1.5, 0.25, 0.8], [2.5, 0.25], [3.5, 0.25, 0.8]] },
      { name: 'lead', role: 'melody', inst: 'brass', oct: 4, vol: 0.8, rev: 0.35, vary: 0.35, mode: 'both' },
      { name: 'drums', role: 'drums', vol: 0.85, rev: 0.2,
        kit: { taiko: 'X..x..X...x.X...', snare: '....X.......X...', hat: 'xxxxxxxxxxxxxxxx', kick: 'X.......X.......' },
        fill: { taiko: 'X..x..X.X.X.XXXX', snare: '....X...X.XXXXXX' } },
    ],
  },

  /* Boss Reina. E harmonic minor (phrygian dominant on B) 140: i bII V i ... L: the lullaby slowed, in minor (i / iv). */
  boss_reina: {
    tempo: 140, key: 'E', scale: 'harmonicMinor', gain: 1.0, warmth: 7000, reverb: 0.35, delay: 0.12, delayBeats: 0.75,
    sections: {
      A: { chords: ['i', 'bII', 'i', 'V', 'iv', 'bII', 'V', 'V'] },
      L: { chords: ['i', 'i', 'i', 'iv', 'i', 'i', 'bII', 'V'], dyn: 0.85, melody: '1/4 3/4 5/4 4/4 1/2 3/2 5/4 4/4 0/4' },
    },
    form: ['A', 'A', 'L'],
    parts: [
      { name: 'ost', role: 'bass', inst: 'bass', oct: 2, pattern: [[0, 0, 0.5, 1], [0.5, 'o', 0.5, 0.6], [1, 0, 0.5, 0.9], [1.5, 'o', 0.5, 0.6], [2, 0, 0.5, 1], [2.5, 'o', 0.5, 0.6], [3, 2, 0.5, 0.9], [3.5, 'o', 0.5, 0.6]], vol: 0.75 },
      { name: 'choir', role: 'chord', inst: 'choir', oct: 3, vol: 0.6, rev: 0.5 },
      { name: 'bells', role: 'arp', inst: 'bell', oct: 5, rate: 0.5, seq: [0, 1, 2, 1, 3, 2, 1, 2], vol: 0.35, rev: 0.4, dly: 0.2, sections: ['A'] },
      { name: 'lead', role: 'melody', inst: ['strings', 'musicbox'], oct: 4, vol: 0.8, rev: 0.5, vary: 0.2, mode: 'phrase', sections: ['L'] },
      { name: 'leadA', role: 'melody', inst: 'brass', oct: 4, mode: 'gen', density: 0.8, range: 12, vol: 0.6, rev: 0.3, sections: ['A'] },
      { name: 'drums', role: 'drums', vol: 0.8, rev: 0.2, sections: ['A'], kit: { taiko: 'X.....X...X.....', snare: '....X.......X..o', hat: 'x.xxx.xxx.xxx.xx' } },
      { name: 'clock', role: 'drums', vol: 0.5, sections: ['L'], kit: { rim: 'x...x...x...x...' } },
    ],
  },

  /* Shop. F major, 100 bpm swing: Imaj7 vi7 ii7 V7 | iii7 vi7 ii7-V7 Imaj7. */
  shop: {
    tempo: 100, key: 'F', scale: 'major', swing: 0.33, gain: 1.0, warmth: 4500, reverb: 0.25, delay: 0.1, delayBeats: 0.75,
    sections: {
      A: { chords: ['Imaj7', 'vi7', 'ii7', 'V7', 'iii7', 'vi7', 'ii7 V7', 'Imaj7'],
        melody: '3/1 5/1 7/2 6/1.5 5/.5 3/2 4/1 6/1 8/1 6/1 5/2 r/1 2/.5 3/.5 5/1 7/1 9/2 8/1.5 6/.5 3/2 4/1 2/1 7/1 5/1 1/3 r/1' },
      B: { chords: ['IVmaj7', 'iii7', 'ii7', 'V7'], dyn: 0.9 },
    },
    form: ['A', 'A', 'B', 'A'],
    parts: [
      { name: 'keys', role: 'chord', inst: 'warmpad', oct: 3, vol: 0.55, rev: 0.3, rhythm: [[0, 1.5, 0.9], [2.5, 1.5, 0.7]] },
      { name: 'walk', role: 'bass', inst: 'bass', oct: 2, pattern: [[0, 0, 1, 1], [1, 1, 1, 0.7], [2, 2, 1, 0.85], [3, 3, 1, 0.7]], vol: 0.75 },
      { name: 'marimba', role: 'melody', inst: ['marimba', 'musicbox'], oct: 4, vol: 0.8, rev: 0.25, dly: 0.15, vary: 0.45, mode: 'both' },
      { name: 'brush', role: 'drums', vol: 0.5, kit: { brush: 'x.o.x.o.x.o.x.o.', rim: '....x.......x...' } },
    ],
  },

  /* Ending. G major 88, the lullaby in major, full band: IVmaj7 V iii vi | IV V Isus4 I. */
  ending: {
    tempo: 88, key: 'G', scale: 'major', gain: 1.0, warmth: 6500, reverb: 0.5, delay: 0.15, delayBeats: 0.75,
    sections: {
      L: { chords: ['vi', 'V', 'IVmaj7', 'V', 'vi', 'V', 'IV V', 'I'],
        melody: '-1/1 1/1 3/2 2/3 r/1 1/1 -1/1 1/1 3/1 2/2 0/2 -1/1 1/1 3/2 2/2 5/2 3/1 1/1 2/1 0/1 1/3 r/1' },
      A: { chords: ['I', 'V', 'vi', 'IV', 'I', 'V', 'IV', 'I'], dyn: 0.9 },
    },
    form: ['L', 'A', 'L'],
    parts: [
      { name: 'strings', role: 'chord', inst: 'strings', oct: 3, vol: 0.85, rev: 0.6 },
      { name: 'harp', role: 'arp', inst: 'harp', oct: 4, rate: 0.5, seq: [0, 1, 2, 3, 4, 3, 2, 1], vol: 0.45, rev: 0.5, dly: 0.25 },
      { name: 'bass', role: 'bass', inst: 'bass', oct: 2, pattern: [[0, 0, 2, 1], [2, 2, 2, 0.8]], vol: 0.75 },
      { name: 'lead', role: 'melody', inst: ['flute', 'horn'], oct: 5, vol: 0.85, rev: 0.5, dly: 0.2, vary: 0.3, mode: 'both' },
      { name: 'drums', role: 'drums', vol: 0.55, rev: 0.3, kit: { timp: 'X.......x.......', brush: '....x.......x...' } },
    ],
  },

  /* ---------------------------------------------------------- stingers (play once over the music, ducking it) */
  victory: {
    tempo: 132, key: 'C', scale: 'major', stinger: true, gain: 1.55, reverb: 0.4, delay: 0.05,
    sections: { S: { chords: ['I', 'IV V', 'I'], melody: '5/.333 5/.333 5/.334 8/2 r/.5 5/.25 8/.25 6/1 8/1 7/1 9/1 8/3 r/1' } },
    form: ['S'],
    parts: [
      { name: 'brass', role: 'melody', inst: 'brass', oct: 4, vol: 1, rev: 0.4 },
      { name: 'chords', role: 'chord', inst: 'horn', oct: 3, vol: 0.6, rev: 0.4 },
      { name: 'bass', role: 'bass', inst: 'bass', oct: 2, vol: 0.7 },
      { name: 'drums', role: 'drums', vol: 0.8, kit: { timp: 'X...........x.x.', crash: '' }, fill: {} },
    ],
  },
  levelup: {
    tempo: 140, key: 'D', scale: 'major', stinger: true, gain: 1.65, reverb: 0.45, delay: 0.25,
    sections: { S: { chords: ['I', 'IV I'], melody: '1/.25 3/.25 5/.25 8/.25 3/.25 5/.25 8/.25 10/.25 5/.25 8/.25 10/.25 12/.25 8/1 11/1 13/1 15/2' } },
    form: ['S'],
    parts: [
      { name: 'bells', role: 'melody', inst: 'bell', oct: 4, vol: 0.9, rev: 0.5, dly: 0.3 },
      { name: 'pad', role: 'chord', inst: 'strings', oct: 3, vol: 0.6, rev: 0.5 },
      { name: 'drums', role: 'drums', vol: 0.6, kit: { crash: '................', timp: 'X...............' } },
    ],
  },
  quest: {
    tempo: 120, key: 'A', scale: 'major', stinger: true, gain: 1.65, reverb: 0.45, delay: 0.2,
    sections: { S: { chords: ['IV V', 'I'], melody: '6/1 4/.5 6/.5 7/1 5/.5 7/.5 8/3 r/1' } },
    form: ['S'],
    parts: [
      { name: 'lead', role: 'melody', inst: 'flute', oct: 4, vol: 0.9, rev: 0.4, dly: 0.2 },
      { name: 'bell', role: 'melody', inst: 'bell', oct: 5, vol: 0.4, rev: 0.5 },
      { name: 'pad', role: 'chord', inst: 'warmpad', oct: 3, vol: 0.7, rev: 0.5 },
      { name: 'bass', role: 'bass', inst: 'subbass', oct: 2, vol: 0.6 },
    ],
  },
  death: {
    tempo: 66, key: 'D', scale: 'minor', stinger: true, gain: 1.5, warmth: 2500, reverb: 0.6, delay: 0.15,
    sections: { S: { chords: ['i', 'iv i'], melody: '5/1 4/1 3/2 6/1 4/1 1/2' } },
    form: ['S'],
    parts: [
      { name: 'lead', role: 'melody', inst: 'strings', oct: 4, vol: 0.9, rev: 0.6 },
      { name: 'pad', role: 'chord', inst: 'pad', oct: 3, vol: 0.8, rev: 0.6 },
      { name: 'bass', role: 'bass', inst: 'subbass', oct: 2, vol: 0.7 },
      { name: 'bell', role: 'drums', vol: 0.6, kit: { timp: 'X...............' } },
    ],
  },
  /* Reina's lullaby alone, music-box style (Wout's hut, s7 speeldoos, the shells, the kneel). E minor: E G B / A over i / iv. */
  lullaby: {
    tempo: 66, key: 'E', scale: 'minor', stinger: true, gain: 1.6, reverb: 0.6, delay: 0.3, delayBeats: 0.75,
    sections: { S: { chords: ['i', 'iv'], melody: '8/1 10/1 12/2 11/3 r/1' } },
    form: ['S'],
    parts: [
      { name: 'box', role: 'melody', inst: 'musicbox', oct: 4, vol: 1, rev: 0.6, dly: 0.35 },
      { name: 'pad', role: 'chord', inst: 'glasspad', oct: 3, vol: 0.4, rev: 0.7 },
    ],
  },
};

/** Alternative ids (design names and the original brief). */
export const TRACK_ALIASES: Record<string, string> = {
  schemerwoud: 'schemer', moeras: 'schemer', zoutkust: 'kust', klokkenpiek: 'piek', bergen: 'piek',
  d_ruines: 'dungeon', d_toren: 'piek', d_tempel: 'dungeon', d_kathedraal: 'grot', boss_stilstand: 'boss',
  boss_motmoeder: 'boss', boss_mor: 'boss', kust_day: 'kust', dal_day: 'dal',
};
