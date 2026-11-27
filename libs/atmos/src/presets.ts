/**
 * Region presets: data-driven descriptions of how a region looks over a full day.
 *
 * A preset holds four time-of-day keys (night, dawn, day, dusk). `day` is
 * complete; the other three are partial overrides merged over `day`, so an
 * underground preset can define just `day` and stay constant all day long.
 *
 * Colours are sRGB (hex numbers or CSS strings) exactly as you would pick them
 * in a colour picker (and as listed in docs/DESIGN.md); they are converted to
 * linear working space on load. Intensities use three r128 legacy light units
 * (the engine's dal baseline is hemi 0.75 / sun 2.3).
 */
import { Color, Vector3 } from 'three';
import { setLin } from './util';

/** Anything `new THREE.Color(x)` accepts: 0xRRGGBB or a CSS colour string. */
export type ColorLike = number | string;

/** Look of a region at one moment of the day. */
export interface PresetKey {
  /** Sky colour straight up. */
  zenith: ColorLike;
  /** Sky colour just above the horizon. */
  horizon: ColorLike;
  /** Fog colour (also the sky colour below the horizon / scene background). */
  fog: ColorLike;
  /** Fog start distance in world units (1 tile = 2 units). */
  fogNear: number;
  /** Distance at which geometry is fully fogged. */
  fogFar: number;
  /** Sun light colour. */
  sun: ColorLike;
  /** Sun (key light) intensity; multiplied by the sun's height above horizon. */
  sunIntensity: number;
  /** Moon light colour. */
  moon: ColorLike;
  /** Moon intensity; multiplied by the moon's height above horizon. */
  moonIntensity: number;
  /** HemisphereLight sky colour (fill from above). */
  hemiSky: ColorLike;
  /** HemisphereLight ground colour (bounce from below). */
  hemiGround: ColorLike;
  hemiIntensity: number;
  /** renderer.toneMappingExposure */
  exposure: number;
  /** Intensity of the soft light that follows the player (keeps nights playable). */
  playerLight: number;
}

/** Full description of a region; pass to `atmos.definePreset(name, spec)`. */
export interface PresetSpec {
  keys: {
    day: PresetKey;
    dawn?: Partial<PresetKey>;
    dusk?: Partial<PresetKey>;
    night?: Partial<PresetKey>;
  };
  /** Draw sky dome, sun, moon, stars and clouds. false = underground. Default true. */
  sky?: boolean;
  /** Weather particles (rain/snow/...) are allowed. Default = sky. */
  outdoor?: boolean;
  /** Maximum sun elevation at noon, degrees. Default 58. */
  sunElevation?: number;
  /** Compass direction of the sun's noon position, degrees (0 = +z). Default 25. */
  sunAzimuth?: number;
  /**
   * If set, the key (shadow-casting) light comes from this fixed direction
   * instead of from the sun/moon — e.g. a dim cave "skylight". Uses the
   * key's `sun`/`sunIntensity`.
   */
  fixedLightDir?: [number, number, number];
  /** Base cloud cover 0..1. Default 0.35. */
  clouds?: number;
  /** Lit cloud albedo. Default white-ish. */
  cloudColor?: ColorLike;
  /** Star brightness 0..1 at night. Default 1. */
  stars?: number;
  /** Colour of the player-following light. */
  playerLightColor?: ColorLike;
  /** Range of the player-following light in world units. Default 16. */
  playerLightDistance?: number;
  /** Base wind strength 0..1 (clouds, rain slant, audio wind loop). Default 0.15. */
  wind?: number;
  /**
   * 0..1: time stands still for particles/clouds (Klokkenpiek). Flakes hang
   * mid-air; only inside the thaw radius around the focus do they move.
   * Can be overridden at runtime with `atmos.setFrozen()`.
   */
  frozen?: number;
  /** Always-on ambient particles of this region, each 0..1. */
  ambient?: {
    /** Floating dust motes (caves, dungeons). */
    dust?: number;
    /** Fireflies (only visible at night). */
    fireflies?: number;
    /** Low drifting fog banks. */
    fogBanks?: number;
    /** Falling ash / embers. */
    ash?: number;
    /** Ground snow drifting in the air (Klokkenpiek). */
    snow?: number;
    /** Sea spray carried by wind; amplified by storms. */
    spray?: number;
  };
}

/** Internal: a key with colours converted to linear `Color`s. */
export class ResolvedKey {
  zenith = new Color();
  horizon = new Color();
  fog = new Color();
  fogNear = 0;
  fogFar = 100;
  sun = new Color();
  sunIntensity = 0;
  moon = new Color();
  moonIntensity = 0;
  hemiSky = new Color();
  hemiGround = new Color();
  hemiIntensity = 0;
  exposure = 1;
  playerLight = 0;

  set(k: PresetKey): this {
    setLin(this.zenith, k.zenith);
    setLin(this.horizon, k.horizon);
    setLin(this.fog, k.fog);
    this.fogNear = k.fogNear;
    this.fogFar = k.fogFar;
    setLin(this.sun, k.sun);
    this.sunIntensity = k.sunIntensity;
    setLin(this.moon, k.moon);
    this.moonIntensity = k.moonIntensity;
    setLin(this.hemiSky, k.hemiSky);
    setLin(this.hemiGround, k.hemiGround);
    this.hemiIntensity = k.hemiIntensity;
    this.exposure = k.exposure;
    this.playerLight = k.playerLight;
    return this;
  }
}

/**
 * Internal: fully resolved, blendable atmosphere state. Every field is
 * numeric so presets can cross-fade smoothly (even sky on/off).
 */
export class Resolved extends ResolvedKey {
  sky = 1;
  outdoor = 1;
  sunElevation = 58;
  sunAzimuth = 25;
  fixedAmount = 0;
  fixedDir = new Vector3(0, 1, 0);
  clouds = 0.35;
  cloudColor = new Color(1, 1, 1);
  stars = 1;
  playerColor = new Color();
  playerDistance = 16;
  dust = 0;
  fireflies = 0;
  fogBanks = 0;
  ash = 0;
  snow = 0;
  spray = 0;
  wind = 0.15;
  frozen = 0;

  copy(o: Resolved): this {
    lerpResolved(o, o, 0, this);
    return this;
  }
}

/** Internal: a compiled preset. */
export interface CompiledPreset {
  name: string;
  spec: PresetSpec;
  /** night, dawn, day, dusk */
  keys: [ResolvedKey, ResolvedKey, ResolvedKey, ResolvedKey];
  base: Resolved;
}

const KEY_NIGHT = 0, KEY_DAWN = 1, KEY_DAY = 2, KEY_DUSK = 3;

/**
 * Keyframe stops over the day (t: 0 = midnight, 0.25 = 06:00, 0.5 = noon),
 * matching DESIGN 5.9: ochtend 05-07, dag 07-19, avond 19-21, nacht 21-05.
 * Between stops the keys are blended with a smoothstep.
 */
const H = 1 / 24;
const STOPS: ReadonlyArray<readonly [number, number]> = [
  [0.0, KEY_NIGHT],
  [5 * H, KEY_NIGHT],
  [6 * H, KEY_DAWN],
  [7.25 * H, KEY_DAY],
  [18.75 * H, KEY_DAY],
  [20 * H, KEY_DUSK],
  [21 * H, KEY_NIGHT],
  [1.0, KEY_NIGHT],
];

export function compilePreset(name: string, spec: PresetSpec): CompiledPreset {
  const d = spec.keys.day;
  const mk = (p?: Partial<PresetKey>) => new ResolvedKey().set({ ...d, ...(p ?? {}) });
  const keys: CompiledPreset['keys'] = [mk(spec.keys.night), mk(spec.keys.dawn), mk(d), mk(spec.keys.dusk)];
  const base = new Resolved();
  base.sky = spec.sky === false ? 0 : 1;
  base.outdoor = (spec.outdoor ?? spec.sky !== false) ? 1 : 0;
  base.sunElevation = spec.sunElevation ?? 58;
  base.sunAzimuth = spec.sunAzimuth ?? 25;
  base.fixedAmount = spec.fixedLightDir ? 1 : 0;
  if (spec.fixedLightDir) base.fixedDir.fromArray(spec.fixedLightDir).normalize();
  base.clouds = spec.clouds ?? 0.35;
  setLin(base.cloudColor, spec.cloudColor ?? 0xf4f6fa);
  base.stars = spec.stars ?? 1;
  setLin(base.playerColor, spec.playerLightColor ?? 0xffd9a8);
  base.playerDistance = spec.playerLightDistance ?? 16;
  base.dust = spec.ambient?.dust ?? 0;
  base.fireflies = spec.ambient?.fireflies ?? 0;
  base.fogBanks = spec.ambient?.fogBanks ?? 0;
  base.ash = spec.ambient?.ash ?? 0;
  base.snow = spec.ambient?.snow ?? 0;
  base.spray = spec.ambient?.spray ?? 0;
  base.wind = spec.wind ?? 0.15;
  base.frozen = spec.frozen ?? 0;
  return { name, spec, keys, base };
}

const smooth = (x: number) => x * x * (3 - 2 * x);

function lerpKey(a: ResolvedKey, b: ResolvedKey, w: number, o: ResolvedKey): void {
  o.zenith.lerpColors(a.zenith, b.zenith, w);
  o.horizon.lerpColors(a.horizon, b.horizon, w);
  o.fog.lerpColors(a.fog, b.fog, w);
  o.fogNear = a.fogNear + (b.fogNear - a.fogNear) * w;
  o.fogFar = a.fogFar + (b.fogFar - a.fogFar) * w;
  o.sun.lerpColors(a.sun, b.sun, w);
  o.sunIntensity = a.sunIntensity + (b.sunIntensity - a.sunIntensity) * w;
  o.moon.lerpColors(a.moon, b.moon, w);
  o.moonIntensity = a.moonIntensity + (b.moonIntensity - a.moonIntensity) * w;
  o.hemiSky.lerpColors(a.hemiSky, b.hemiSky, w);
  o.hemiGround.lerpColors(a.hemiGround, b.hemiGround, w);
  o.hemiIntensity = a.hemiIntensity + (b.hemiIntensity - a.hemiIntensity) * w;
  o.exposure = a.exposure + (b.exposure - a.exposure) * w;
  o.playerLight = a.playerLight + (b.playerLight - a.playerLight) * w;
}

/** Blend two resolved states (all fields). `o` may alias `a` or `b`. */
export function lerpResolved(a: Resolved, b: Resolved, w: number, o: Resolved): void {
  lerpKey(a, b, w, o);
  const L = (x: number, y: number) => x + (y - x) * w;
  o.sky = L(a.sky, b.sky);
  o.outdoor = L(a.outdoor, b.outdoor);
  o.sunElevation = L(a.sunElevation, b.sunElevation);
  o.sunAzimuth = L(a.sunAzimuth, b.sunAzimuth);
  o.fixedAmount = L(a.fixedAmount, b.fixedAmount);
  o.fixedDir.lerpVectors(a.fixedDir, b.fixedDir, w);
  o.clouds = L(a.clouds, b.clouds);
  o.cloudColor.lerpColors(a.cloudColor, b.cloudColor, w);
  o.stars = L(a.stars, b.stars);
  o.playerColor.lerpColors(a.playerColor, b.playerColor, w);
  o.playerDistance = L(a.playerDistance, b.playerDistance);
  o.dust = L(a.dust, b.dust);
  o.fireflies = L(a.fireflies, b.fireflies);
  o.fogBanks = L(a.fogBanks, b.fogBanks);
  o.ash = L(a.ash, b.ash);
  o.snow = L(a.snow, b.snow);
  o.spray = L(a.spray, b.spray);
  o.wind = L(a.wind, b.wind);
  o.frozen = L(a.frozen, b.frozen);
}

/** Sample a compiled preset at time-of-day `t` (0..1) into `o`. */
export function samplePreset(p: CompiledPreset, t: number, o: Resolved): void {
  t = ((t % 1) + 1) % 1;
  let i = 0;
  while (i < STOPS.length - 2 && t > STOPS[i + 1][0]) i++;
  const [t0, k0] = STOPS[i];
  const [t1, k1] = STOPS[i + 1];
  const w = t1 > t0 ? smooth(Math.min(1, Math.max(0, (t - t0) / (t1 - t0)))) : 0;
  // copy preset-wide fields, then the time-dependent key blend
  lerpResolved(p.base, p.base, 0, o);
  lerpKey(p.keys[k0], p.keys[k1], w, o);
}

/* ------------------------------------------------------------------------ */
/* Built-in presets (palettes from docs/DESIGN.md §3 and §5.9)               */
/* ------------------------------------------------------------------------ */

/** Het Stille Dal — warm green valley, the hub. */
const dal: PresetSpec = {
  keys: {
    day: {
      zenith: 0x5fa6ec, horizon: 0xcfe6ff, fog: 0xc6def4, fogNear: 40, fogFar: 105,
      sun: 0xfff2d6, sunIntensity: 2.3, moon: 0x8fa6ff, moonIntensity: 0,
      hemiSky: 0xdcecff, hemiGround: 0x5a5838, hemiIntensity: 0.78, exposure: 1.05, playerLight: 0,
    },
    dawn: {
      zenith: 0x2b3a67, horizon: 0xffb27a, fog: 0xd9a888, fogNear: 30, fogFar: 92,
      sun: 0xffb27a, sunIntensity: 1.6, moonIntensity: 0.15,
      hemiSky: 0xf0c4ac, hemiGround: 0x4a4030, hemiIntensity: 0.62, exposure: 1.08, playerLight: 0.6,
    },
    dusk: {
      zenith: 0x4a3b6b, horizon: 0xff8a5c, fog: 0xb88070, fogNear: 30, fogFar: 92,
      sun: 0xff8a5c, sunIntensity: 1.5, moonIntensity: 0.15,
      hemiSky: 0xd8a0a4, hemiGround: 0x40342c, hemiIntensity: 0.6, exposure: 1.1, playerLight: 0.9,
    },
    night: {
      zenith: 0x080c1e, horizon: 0x1d2a52, fog: 0x1a2240, fogNear: 26, fogFar: 85,
      sunIntensity: 0, moon: 0x8fa6ff, moonIntensity: 0.55,
      hemiSky: 0x5068b0, hemiGround: 0x1c1e2c, hemiIntensity: 0.55, exposure: 1.18, playerLight: 1.6,
    },
  },
  clouds: 0.4,
  playerLightColor: 0xffd29a,
  playerLightDistance: 14,
  ambient: { fireflies: 0.3 },
};

/**
 * Het Schemerwoud — permanent dusk under a dense canopy; light & darkness is
 * the region rule. The player light IS the lantern (3 tiles = 6 units);
 * ambient stays low but never zero, so silhouettes read outside the circle.
 */
const schemerwoud: PresetSpec = {
  keys: {
    day: {
      zenith: 0x2a2f3f, horizon: 0x3a4250, fog: 0x1b2228, fogNear: 12, fogFar: 32,
      sun: 0x9fb4c8, sunIntensity: 0.55, moon: 0x7c8cc0, moonIntensity: 0,
      hemiSky: 0x3a4a5a, hemiGround: 0x141a1c, hemiIntensity: 0.62, exposure: 1.15, playerLight: 1.6,
    },
    dawn: { horizon: 0x4a4650, sun: 0xc0a090, sunIntensity: 0.4, hemiIntensity: 0.5, playerLight: 1.7 },
    dusk: { horizon: 0x40384a, sun: 0xb08878, sunIntensity: 0.35, hemiIntensity: 0.45, playerLight: 1.8 },
    night: {
      zenith: 0x121a2c, horizon: 0x2a3a58, fog: 0x18222c, fogNear: 9, fogFar: 28,
      sunIntensity: 0, moon: 0x7c8cc0, moonIntensity: 0.18,
      hemiSky: 0x4a6490, hemiGround: 0x10141a, hemiIntensity: 0.45, exposure: 1.25, playerLight: 2.8,
    },
  },
  clouds: 0,
  stars: 0.25,
  playerLightColor: 0xffc86b,
  playerLightDistance: 10,
  ambient: { fireflies: 0.9, fogBanks: 0.35, dust: 0.25 },
};

/** De Zoutkust — bright, windy, salty; storms roll in from the sea. */
const zoutkust: PresetSpec = {
  keys: {
    day: {
      zenith: 0x58aee6, horizon: 0xa9dcf2, fog: 0xd6ecf4, fogNear: 30, fogFar: 72,
      sun: 0xfff7e0, sunIntensity: 2.5, moon: 0x9ab0ff, moonIntensity: 0,
      hemiSky: 0xe0f2ff, hemiGround: 0x8a7a58, hemiIntensity: 0.82, exposure: 1.02, playerLight: 0,
    },
    dawn: {
      zenith: 0x34457a, horizon: 0xffbc8c, fog: 0xe8c8b0, sun: 0xffbc8c, sunIntensity: 1.7,
      hemiSky: 0xf4d0bc, hemiIntensity: 0.64, playerLight: 0.6, moonIntensity: 0.15,
    },
    dusk: {
      zenith: 0x3e3e72, horizon: 0xff9a6a, fog: 0xc8988a, sun: 0xff9a6a, sunIntensity: 1.6,
      hemiSky: 0xe4b0a8, hemiIntensity: 0.6, playerLight: 0.9, moonIntensity: 0.15,
    },
    night: {
      zenith: 0x0a1024, horizon: 0x141c33, fog: 0x18223c, fogNear: 24, fogFar: 64,
      sunIntensity: 0, moon: 0x9ab0ff, moonIntensity: 0.6,
      hemiSky: 0x5070b4, hemiGround: 0x20242c, hemiIntensity: 0.56, exposure: 1.18, playerLight: 1.6,
    },
  },
  clouds: 0.5,
  wind: 0.45,
  playerLightColor: 0xffd8a8,
  ambient: { spray: 0.2 },
};

/**
 * De Klokkenpiek — golden, silent, frozen noon (Ch4: the engine pauses the
 * clock at 0.5). Desaturated light, snow hanging mid-air (`frozen: 1`).
 * Post-game the clock runs again: call `setFrozen(0)`.
 */
const klokkenpiek: PresetSpec = {
  keys: {
    day: {
      zenith: 0xd8c890, horizon: 0xf6e7b0, fog: 0xdfe9f2, fogNear: 22, fogFar: 48,
      sun: 0xffe9a6, sunIntensity: 2.6, moon: 0xc8d6ff, moonIntensity: 0,
      hemiSky: 0xeef2f6, hemiGround: 0x7e8894, hemiIntensity: 0.85, exposure: 1.0, playerLight: 0.5,
    },
    dawn: { zenith: 0x5a6290, horizon: 0xf4c4a8, fog: 0xe0d0d0, sun: 0xffc8a0, sunIntensity: 1.8, hemiIntensity: 0.66, playerLight: 0.9, moonIntensity: 0.15 },
    dusk: { zenith: 0x4a4a7a, horizon: 0xf0a490, fog: 0xc8b0b8, sun: 0xffa080, sunIntensity: 1.7, hemiIntensity: 0.62, playerLight: 1.1, moonIntensity: 0.15 },
    night: {
      zenith: 0x080e24, horizon: 0x26324e, fog: 0x222c44, fogNear: 18, fogFar: 44,
      sunIntensity: 0, moon: 0xc8d6ff, moonIntensity: 0.7,
      hemiSky: 0x5a74b8, hemiGround: 0x283040, hemiIntensity: 0.6, exposure: 1.15, playerLight: 1.7,
    },
  },
  sunElevation: 50,
  clouds: 0.3,
  cloudColor: 0xfff4dc,
  frozen: 1,
  wind: 0.05,
  playerLightColor: 0xff8a3d,
  playerLightDistance: 9,
  ambient: { dust: 0.2, snow: 0.5 },
};

/** Dungeons (d_ruines, d_tempel, d_kathedraal, d_toren): torch-lit, dark, dusty. */
const dungeon: PresetSpec = {
  keys: {
    day: {
      zenith: 0x0a0806, horizon: 0x0a0806, fog: 0x0c0907, fogNear: 6, fogFar: 34,
      sun: 0x8a7058, sunIntensity: 0.3, moon: 0x8a7058, moonIntensity: 0,
      hemiSky: 0x6a5440, hemiGround: 0x141010, hemiIntensity: 0.42, exposure: 1.25, playerLight: 1.8,
    },
  },
  sky: false,
  fixedLightDir: [-0.25, 1, 0.4],
  playerLightColor: 0xffb070,
  playerLightDistance: 12,
  ambient: { dust: 0.7 },
};

/** The built-in presets, by name. */
export const BUILTIN_PRESETS: Readonly<Record<string, PresetSpec>> = { dal, schemerwoud, zoutkust, klokkenpiek, dungeon };

/**
 * Engine region ids -> preset names (docs/DESIGN.md ids). `setPreset` accepts
 * either; any id starting with `d_` falls back to 'dungeon'.
 */
export const PRESET_ALIASES: Readonly<Record<string, string>> = {
  schemer: 'schemerwoud', kust: 'zoutkust', piek: 'klokkenpiek',
  d_ruines: 'dungeon', d_tempel: 'dungeon', d_kathedraal: 'dungeon', d_toren: 'dungeon',
};
