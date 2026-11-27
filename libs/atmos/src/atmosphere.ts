/**
 * createAtmosphere: day/night cycle, region presets, sky, weather, lights.
 * Replaces the engine's hemisphere + sun + fog setup. No per-frame allocation.
 */
import {
  Color, DirectionalLight, Fog, HemisphereLight, PointLight, Vector2, Vector3,
} from 'three';
import type { Camera, Light, Material, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import {
  BUILTIN_PRESETS, PRESET_ALIASES, Resolved, compilePreset, lerpResolved, samplePreset,
} from './presets';
import type { CompiledPreset, PresetSpec } from './presets';
import { Sky } from './sky';
import type { SkyFrame } from './sky';
import { WeatherFx } from './weather';
import type { WeatherFrame } from './weather';
import { clamp01, smoothstep } from './util';

export type Phase = 'dawn' | 'day' | 'dusk' | 'night';
export type WeatherType = 'clear' | 'rain' | 'storm' | 'snow' | 'fog' | 'fireflies' | 'ash';
export type Quality = 'low' | 'medium' | 'high' | 'auto';
export interface Focus { x: number; z: number; y?: number }
export interface LightningStrike { intensity: number; /** 0..1 */ distance: number; /** seconds until thunder should be heard */ delay: number }

export interface AtmosphereOptions {
  /** Initial preset name (default 'dal'). */
  preset?: string;
  /** Initial time 0..1 (0 = midnight, 0.5 = noon). Default 0.5. */
  time?: number;
  /** Seconds per full day. Default 1440. */
  dayLength?: number;
  quality?: Quality;
  /** Directional shadows (default true). */
  shadows?: boolean;
  /** Half-size of the shadow frustum around the focus (default 30). */
  shadowRadius?: number;
  /** Set shadowMap/ACES/sRGB on the renderer (default true). */
  configureRenderer?: boolean;
  /** Called on every lightning strike. */
  onLightning?: (s: LightningStrike) => void;
  /** Ground height used for rain/snow volume when focus.y is not given. */
  groundY?: number;
  seed?: number;
}

export interface Atmosphere {
  update(dt: number, focus: Focus, camera: Camera): void;
  setTime(t: number): void;
  getTime(): number;
  setDayLength(seconds: number): void;
  pause(paused?: boolean): void;
  isPaused(): boolean;
  onPhase(cb: (phase: Phase, t: number) => void): () => void;
  getPhase(): Phase;
  setPreset(name: string, opts?: { blend?: number }): void;
  getPreset(): string;
  definePreset(name: string, spec: PresetSpec): void;
  setWeather(type: WeatherType, intensity?: number, opts?: { blend?: number }): void;
  onLightning(cb: (s: LightningStrike) => void): () => void;
  /** 0..1: frozen time (particles/clouds hang). Overrides the preset value; pass null to use the preset again. */
  setFrozen(amount: number | null): void;
  registerLight(light: Light, opts?: { nightOnly?: boolean; flicker?: number | boolean }): () => void;
  registerNightGlow(material: Material, opts?: { dayLevel?: number }): () => void;
  setQuality(q: Quality): void;
  getQuality(): Exclude<Quality, 'auto'>;
  /** The lights, for engines that want to tweak them (e.g. shadow bias). */
  readonly lights: { hemi: HemisphereLight; sun: DirectionalLight; player: PointLight };
  /** Current night factor 0 (day) .. 1 (night). */
  getNightFactor(): number;
  dispose(): void;
}

interface QLevel { shadow: number; stars: number; clouds: number; particles: number }
const Q: Record<Exclude<Quality, 'auto'>, QLevel> = {
  low: { shadow: 512, stars: 0.4, clouds: 3, particles: 0.35 },
  medium: { shadow: 1024, stars: 0.7, clouds: 6, particles: 0.65 },
  high: { shadow: 2048, stars: 1, clouds: 10, particles: 1 },
};
const QORDER: Exclude<Quality, 'auto'>[] = ['low', 'medium', 'high'];
const MAX_CLOUDS = 10;

interface Reg { light: Light & { intensity: number }; base: number; nightOnly: boolean; flicker: number; phase: number }
interface Glow { mat: Material; base: number; baseColor: Color | null; dayLevel: number }

const smooth01 = (x: number) => x * x * (3 - 2 * x);

export function createAtmosphere(scene: Scene, renderer: WebGLRenderer, opts: AtmosphereOptions = {}): Atmosphere {
  if (opts.configureRenderer !== false) {
    renderer.outputEncoding = 3001; // sRGBEncoding
    renderer.toneMapping = 4; // ACESFilmicToneMapping
  }
  const shadowsOn = opts.shadows !== false;
  renderer.shadowMap.enabled = shadowsOn;
  renderer.shadowMap.type = 2; // PCFSoftShadowMap
  const shadowR = opts.shadowRadius ?? 30;

  /* ---- presets ------------------------------------------------------ */
  const presets = new Map<string, CompiledPreset>();
  for (const k of Object.keys(BUILTIN_PRESETS)) presets.set(k, compilePreset(k, BUILTIN_PRESETS[k]));
  const resolveName = (n: string): CompiledPreset => {
    const p = presets.get(n) ?? presets.get(PRESET_ALIASES[n] ?? '') ?? (n.startsWith('d_') ? presets.get('dungeon') : undefined);
    if (!p) throw new Error(`atmosphere: unknown preset "${n}"`);
    return p;
  };
  let preset = resolveName(opts.preset ?? 'dal');
  let presetName = preset.name;
  const snap = new Resolved(), tmp = new Resolved(), R = new Resolved();
  let blendT = 1, blendDur = 1;

  /* ---- scene objects ------------------------------------------------ */
  const prevFog = scene.fog, prevBg = scene.background;
  const fog = new Fog(0x000000, 40, 100);
  scene.fog = fog;
  scene.background = new Color(0x000000);
  const bg = scene.background as Color;

  const hemi = new HemisphereLight(0xffffff, 0x444444, 0.7);
  hemi.name = 'atmos-hemi';
  const sun = new DirectionalLight(0xffffff, 1);
  sun.name = 'atmos-key';
  sun.castShadow = shadowsOn;
  const sc = sun.shadow.camera;
  sc.left = -shadowR; sc.right = shadowR; sc.top = shadowR; sc.bottom = -shadowR; sc.near = 1; sc.far = shadowR * 4;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04;
  const player = new PointLight(0xffd29a, 0, 12, 1.6);
  player.name = 'atmos-player';
  scene.add(hemi, sun, sun.target, player);

  const sky = new Sky(MAX_CLOUDS, 1400, opts.seed ?? 1);
  const wx = new WeatherFx((opts.seed ?? 1) + 6);
  scene.add(sky.group, wx.group);

  /* ---- state -------------------------------------------------------- */
  let t = ((opts.time ?? 0.5) % 1 + 1) % 1;
  let dayLength = opts.dayLength ?? 1440;
  let paused = false;
  let simTime = 0, realTime = 0;
  let frozenOverride: number | null = null;
  const phaseCbs: ((p: Phase, t: number) => void)[] = [];
  const lightningCbs: ((s: LightningStrike) => void)[] = [];
  if (opts.onLightning) lightningCbs.push(opts.onLightning);
  const phaseOf = (tt: number): Phase => {
    const h = tt * 24;
    return h < 5 || h >= 21 ? 'night' : h < 7.25 ? 'dawn' : h < 19 ? 'day' : 'dusk';
  };
  let phase = phaseOf(t);

  // weather channels (current / target), order: rain storm snow fog fireflies ash
  const W = { rain: 0, storm: 0, snow: 0, fog: 0, fireflies: 0, ash: 0 };
  const WT = { rain: 0, storm: 0, snow: 0, fog: 0, fireflies: 0, ash: 0 };
  let weatherRate = 1 / 4;
  let flash = 0, strikeT = 99, nextStrike = 6;
  const strike: LightningStrike = { intensity: 1, distance: 0.5, delay: 2 };
  let rngS = 12345;
  const rnd = () => { rngS = (Math.imul(rngS, 1664525) + 1013904223) >>> 0; return rngS / 4294967296; };

  const regs: Reg[] = [];
  const glows: Glow[] = [];

  let quality: Exclude<Quality, 'auto'> = 'high';
  let auto = false;
  let autoAcc = 0, autoN = 0, autoCool = 0, autoGoodT = 0;
  let shadowSize = 0;
  const applyQuality = (q: Exclude<Quality, 'auto'>) => {
    quality = q;
    const L = Q[q];
    sky.setLimits(L.clouds, L.stars);
    if (shadowsOn && shadowSize !== L.shadow) {
      shadowSize = L.shadow;
      if (sun.shadow.map) { (sun.shadow.map as unknown as { dispose(): void }).dispose(); (sun.shadow as unknown as { map: unknown }).map = null; }
      sun.shadow.mapSize.set(L.shadow, L.shadow);
    }
  };
  const initQ = opts.quality ?? 'high';
  auto = initQ === 'auto';
  applyQuality(initQ === 'auto' ? 'high' : initQ);

  /* ---- scratch ------------------------------------------------------ */
  const sunDir = new Vector3(), moonDir = new Vector3(), keyDir = new Vector3(), keyCol = new Color();
  const lRight = new Vector3(), lUp = new Vector3(), lFocus = new Vector3(), tv = new Vector3();
  const sz = new Vector2();
  const c1 = new Color(), fogLin = new Color();
  const skyF: SkyFrame = {
    zenith: new Color(), horizon: new Color(), fog: new Color(), sunDir, moonDir,
    sunColor: new Color(), moonColor: new Color(), sunVis: 0, moonVis: 0, starAlpha: 0,
    cloudAmount: 0, cloudColor: new Color(), cloudEmissive: new Color(), flash: 0, windX: 0, windZ: 0, skyVisible: true,
  };
  const wf: WeatherFrame = {
    rain: 0, snow: 0, fogBanks: 0, fireflies: 0, ash: 0, dust: 0, spray: 0, windX: 0, windZ: 0,
    light: new Color(), fog: new Color(), flash: 0,
  };
  let nightF = 0;
  const playerLightK = 1;

  const desat = (c: Color, amount: number, mul: number) => {
    const l = (c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722) * mul;
    c.r = c.r * mul + (l - c.r * mul) * amount;
    c.g = c.g * mul + (l - c.g * mul) * amount;
    c.b = c.b * mul + (l - c.b * mul) * amount;
  };

  const setPhaseNow = (silent: boolean) => {
    const p = phaseOf(t);
    if (p !== phase) { phase = p; if (!silent) for (let i = 0; i < phaseCbs.length; i++) phaseCbs[i](p, t); }
  };

  function update(dtRaw: number, focus: Focus, camera: Camera): void {
    const dt = dtRaw > 0.1 ? 0.1 : dtRaw < 0 ? 0 : dtRaw;
    // --- auto quality
    if (auto && dtRaw > 0) {
      autoAcc += dtRaw; autoN++; autoCool -= dtRaw;
      if (autoAcc > 1.5) {
        const avg = autoAcc / autoN;
        const i = QORDER.indexOf(quality);
        if (avg > 1 / 27 && autoCool <= 0 && i > 0) { applyQuality(QORDER[i - 1]); autoCool = 4; autoGoodT = 0; }
        else if (avg < 1 / 50) { autoGoodT += autoAcc; if (autoGoodT > 8 && autoCool <= 0 && i < 2) { applyQuality(QORDER[i + 1]); autoCool = 6; autoGoodT = 0; } }
        else autoGoodT = 0;
        autoAcc = 0; autoN = 0;
      }
    }

    // --- clock
    if (!paused) { t += dt / dayLength; if (t >= 1) t -= Math.floor(t); setPhaseNow(false); }

    // --- weather channels
    const step = dt * weatherRate;
    const keys = ['rain', 'storm', 'snow', 'fog', 'fireflies', 'ash'] as const;
    for (let i = 0; i < 6; i++) {
      const k = keys[i];
      const d = WT[k] - W[k];
      W[k] += d > step ? step : d < -step ? -step : d;
    }

    // --- preset blend
    if (blendT < 1) {
      blendT = Math.min(1, blendT + dt / blendDur);
      samplePreset(preset, t, tmp);
      lerpResolved(snap, tmp, smooth01(blendT), R);
    } else samplePreset(preset, t, R);

    const outdoor = R.outdoor;
    const rain = Math.min(1, W.rain * outdoor), storm = W.storm * outdoor, snowW = W.snow * outdoor;
    const fogW = W.fog;
    const ov = Math.min(1, rain * 0.5 + storm * 0.5 + snowW * 0.3 + fogW * 0.25);
    const frozen = frozenOverride ?? R.frozen;

    // --- sun / moon geometry
    const a = (t - 0.25) * Math.PI * 2;
    const E = R.sunElevation * Math.PI / 180, az = R.sunAzimuth * Math.PI / 180;
    const sa = Math.sin(a), ca = Math.cos(a), cE = Math.cos(E);
    const nx = Math.sin(az), nz = Math.cos(az), px = Math.cos(az), pz = -Math.sin(az);
    sunDir.set(nx * cE * sa + px * ca, Math.sin(E) * sa, nz * cE * sa + pz * ca);
    moonDir.set(-sunDir.x, -sunDir.y, -sunDir.z);
    const sunUp = smoothstep(-0.02, 0.2, sunDir.y), moonUp = smoothstep(-0.02, 0.2, moonDir.y);
    nightF = Math.max(1 - smoothstep(-0.12, 0.18, sunDir.y), 1 - R.sky);
    const dark = 1 - 0.35 * ov - 0.25 * storm;

    // --- key light (sun + moon blended; or fixed skylight underground)
    const sI = R.sunIntensity * sunUp * (1 - 0.9 * ov);
    const mI = R.moonIntensity * moonUp * (1 - 0.5 * ov);
    const wS = sI / (sI + mI + 1e-5);
    keyDir.copy(sunDir).multiplyScalar(wS).addScaledVector(moonDir, 1 - wS);
    if (R.fixedAmount > 0) keyDir.lerp(R.fixedDir, R.fixedAmount);
    keyDir.normalize();
    if (keyDir.y < 0.32) { keyDir.y = 0.32; keyDir.normalize(); }
    keyCol.r = R.sun.r * wS + R.moon.r * (1 - wS);
    keyCol.g = R.sun.g * wS + R.moon.g * (1 - wS);
    keyCol.b = R.sun.b * wS + R.moon.b * (1 - wS);
    const keyI = R.fixedAmount > 0 ? R.sunIntensity * (1 - 0.3 * ov) : sI + mI;
    if (R.fixedAmount > 0) keyCol.copy(R.sun);
    sun.color.copy(keyCol);
    sun.intensity = keyI;

    // shadow follows focus, snapped to texel grid in light space (no shimmer)
    const fy = focus.y ?? opts.groundY ?? 0;
    lRight.set(keyDir.z, 0, -keyDir.x).normalize(); // cross(up, dir)
    lUp.crossVectors(keyDir, lRight);
    const texel = (shadowR * 2) / (shadowSize || 1024);
    tv.set(focus.x, fy, focus.z);
    const sx = Math.round(tv.dot(lRight) / texel) * texel, sy = Math.round(tv.dot(lUp) / texel) * texel, sd = tv.dot(keyDir);
    lFocus.set(0, 0, 0).addScaledVector(lRight, sx).addScaledVector(lUp, sy).addScaledVector(keyDir, sd);
    sun.target.position.copy(lFocus);
    sun.position.copy(lFocus).addScaledVector(keyDir, shadowR * 2);
    sun.target.updateMatrixWorld();

    // --- lightning
    if (storm > 0.25) {
      nextStrike -= dt;
      if (nextStrike <= 0) {
        nextStrike = (4 + rnd() * 10) / (0.4 + storm);
        strikeT = 0;
        strike.intensity = 0.6 + 0.4 * rnd(); strike.distance = 0.2 + 0.8 * rnd(); strike.delay = strike.distance * 4;
        for (let i = 0; i < lightningCbs.length; i++) lightningCbs[i](strike);
      }
    }
    if (strikeT < 2) {
      strikeT += dt;
      const p1 = Math.exp(-strikeT * 11), p2 = strikeT > 0.2 ? Math.exp(-(strikeT - 0.2) * 7) * 0.7 : 0;
      flash = Math.max(p1, p2) * strike.intensity * (1 - 0.5 * strike.distance);
    } else flash = 0;

    // --- hemisphere, exposure
    hemi.color.copy(R.hemiSky); hemi.groundColor.copy(R.hemiGround);
    desat(hemi.color, frozen * 0.3 + ov * 0.5, 1); desat(hemi.groundColor, frozen * 0.3, 1);
    hemi.intensity = R.hemiIntensity * (1 - 0.1 * ov) * dark + flash * 1.6;
    renderer.toneMappingExposure = R.exposure * (1 + 0.1 * flash);

    // --- fog + sky colours
    const fogMul = (1 - 0.6 * fogW) * (1 - 0.25 * rain) * (1 - 0.3 * storm) * (1 - 0.15 * snowW);
    fog.near = R.fogNear * (1 - 0.75 * fogW) * (1 - 0.2 * ov);
    fog.far = R.fogFar * fogMul;
    fogLin.copy(R.fog); desat(fogLin, frozen * 0.3 + ov * 0.7, dark);
    fogLin.r += flash * 0.45; fogLin.g += flash * 0.5; fogLin.b += flash * 0.65;
    // r128 applies fog after tone mapping/encoding, so scene fog + dome use display (sRGB) values
    fog.color.copy(fogLin).convertLinearToSRGB();
    bg.copy(fog.color);
    skyF.fog.copy(fog.color);
    skyF.zenith.copy(R.zenith); desat(skyF.zenith, frozen * 0.3 + ov * 0.8, dark * (1 - 0.15 * storm)); skyF.zenith.convertLinearToSRGB();
    skyF.horizon.copy(R.horizon); desat(skyF.horizon, frozen * 0.3 + ov * 0.8, dark); skyF.horizon.convertLinearToSRGB();
    skyF.sunColor.copy(R.sun).convertLinearToSRGB(); skyF.moonColor.copy(R.moon).convertLinearToSRGB();
    const cover = 1 - 0.85 * ov;
    skyF.sunVis = sunUp * R.sky * cover; skyF.moonVis = moonUp * R.sky * cover;
    skyF.starAlpha = nightF * R.stars * R.sky * (1 - ov) * (1 - fogW * 0.8);
    skyF.cloudAmount = Math.min(1, R.clouds + ov * 0.9);
    const day = sunUp;
    skyF.cloudColor.copy(R.cloudColor); skyF.cloudColor.multiplyScalar((0.12 + 0.5 * day) * (1 - 0.6 * ov));
    skyF.cloudColor.lerp(R.sun, 0.25 * clamp01(1 - Math.abs(sunDir.y) * 4) * R.sky);
    desat(skyF.cloudColor, frozen * 0.3 + ov * 0.6, 1);
    skyF.cloudEmissive.copy(R.horizon).multiplyScalar(0.18 + 0.1 * (1 - day));
    skyF.flash = flash; skyF.skyVisible = R.sky > 0.5;

    // --- wind
    const gust = 1 + 0.25 * Math.sin(realTime * 0.37) * Math.sin(realTime * 0.91 + 1);
    const wind = Math.min(1.2, (R.wind + 0.6 * storm + 0.15 * rain) * gust);
    const wdx = 0.92, wdz = 0.39;
    skyF.windX = wdx * wind * 8; skyF.windZ = wdz * wind * 8;
    const fz = 1 - frozen * 0.97;
    skyF.windX *= fz; skyF.windZ *= fz;

    // --- player light (the lantern): quiet flicker, colour/range from preset
    const flick = 1 + 0.05 * Math.sin(realTime * 9.1) + 0.035 * Math.sin(realTime * 23.7 + 1.3);
    player.color.copy(R.playerColor);
    player.intensity = R.playerLight * playerLightK * flick;
    player.distance = R.playerDistance;
    player.position.set(focus.x, fy + 2.2, focus.z);

    // --- registered lights / glows
    for (let i = 0; i < regs.length; i++) {
      const r = regs[i];
      let k = r.nightOnly ? smoothstep(0.15, 0.85, nightF) : 1;
      if (r.flicker > 0) k *= 1 - r.flicker * (0.5 + 0.5 * Math.sin(realTime * 11 + r.phase) * Math.sin(realTime * 7.3 + r.phase * 2.1) + 0.25 * Math.sin(realTime * 29 + r.phase));
      r.light.intensity = r.base * k;
    }
    const gk = smoothstep(0.1, 0.9, nightF);
    for (let i = 0; i < glows.length; i++) {
      const g = glows[i], k = g.dayLevel + (1 - g.dayLevel) * gk;
      if (g.baseColor) (g.mat as unknown as { color: Color }).color.copy(g.baseColor).multiplyScalar(0.25 + 0.75 * k);
      else (g.mat as unknown as { emissiveIntensity: number }).emissiveIntensity = g.base * k;
    }

    // --- time bases
    realTime += dt;
    simTime += dt * (1 - frozen);

    // --- sky + weather particles
    const far = (camera as PerspectiveCamera).far || 500;
    sky.update(dt * (1 - frozen * 0.97), realTime, t, camera, far, focus.x, focus.z, renderer.getPixelRatio(), skyF);

    renderer.getDrawingBufferSize(sz);
    const fov = ((camera as PerspectiveCamera).fov || 50) * Math.PI / 180;
    const S = wx.shared;
    S.uScale.value = sz.y / (2 * Math.tan(fov / 2));
    S.uFogNear.value = fog.near; S.uFogFar.value = fog.far;
    S.uFrozen.value = frozen; S.uThaw.value = 5.5;

    wf.rain = rain; wf.snow = Math.min(1, snowW + R.snow);
    wf.fogBanks = Math.min(1, R.fogBanks + fogW * 0.9 + ov * 0.0);
    wf.fireflies = Math.min(1, R.fireflies * smoothstep(0.35, 0.9, nightF) * R.sky + W.fireflies * (0.25 + 0.75 * nightF));
    wf.ash = Math.min(1, R.ash + W.ash);
    wf.dust = R.dust;
    wf.spray = Math.min(1, R.spray * (1 + storm * 2.5));
    wf.windX = wdx * wind; wf.windZ = wdz * wind;
    // particle tint = fog colour with a little key light; rain a touch darker than the sky
    wf.light.copy(fogLin).multiplyScalar(0.9);
    c1.copy(keyCol).multiplyScalar(Math.min(1, keyI) * 0.08);
    wf.light.add(c1);
    wf.fog.copy(fogLin);
    wf.flash = flash;
    wx.update(simTime, realTime, camera, focus.x, fy, focus.z, focus.x, focus.z, Q[quality].particles, wf);
  }

  const atmos: Atmosphere = {
    update,
    setTime(v) { t = ((v % 1) + 1) % 1; setPhaseNow(false); },
    getTime: () => t,
    setDayLength(s) { dayLength = Math.max(1, s); },
    pause(p = true) { paused = p; },
    isPaused: () => paused,
    onPhase(cb) { phaseCbs.push(cb); return () => { const i = phaseCbs.indexOf(cb); if (i >= 0) phaseCbs.splice(i, 1); }; },
    getPhase: () => phase,
    setPreset(name, o) {
      const p = resolveName(name);
      const b = o?.blend ?? 2;
      if (p === preset && blendT >= 1) return;
      if (b > 0) { snap.copy(R); blendT = 0; blendDur = b; } else blendT = 1;
      preset = p; presetName = p.name;
    },
    getPreset: () => presetName,
    definePreset(name, spec) { presets.set(name, compilePreset(name, spec)); if (name === presetName) preset = presets.get(name)!; },
    setWeather(type, intensity = 1, o) {
      const i = clamp01(intensity);
      WT.rain = WT.storm = WT.snow = WT.fog = WT.fireflies = WT.ash = 0;
      if (type === 'rain') WT.rain = i;
      else if (type === 'storm') { WT.storm = i; WT.rain = 0.55 + 0.45 * i; }
      else if (type !== 'clear') WT[type] = i;
      const b = o?.blend ?? 4;
      weatherRate = b > 0 ? 1 / b : 1000;
      if (type === 'storm' && nextStrike > 3) nextStrike = 1.5 + rnd() * 3;
    },
    onLightning(cb) { lightningCbs.push(cb); return () => { const i = lightningCbs.indexOf(cb); if (i >= 0) lightningCbs.splice(i, 1); }; },
    setFrozen(v) { frozenOverride = v === null ? null : clamp01(v); },
    registerLight(light, o) {
      const l = light as Light & { intensity: number };
      const f = o?.flicker === true ? 0.15 : typeof o?.flicker === 'number' ? o.flicker : 0;
      const r: Reg = { light: l, base: l.intensity, nightOnly: !!o?.nightOnly, flicker: f, phase: rnd() * 100 };
      regs.push(r);
      return () => { const i = regs.indexOf(r); if (i >= 0) { regs.splice(i, 1); l.intensity = r.base; } };
    },
    registerNightGlow(material, o) {
      const m = material as unknown as { emissiveIntensity?: number; color?: Color };
      const hasEm = typeof m.emissiveIntensity === 'number';
      const g: Glow = {
        mat: material, base: hasEm ? m.emissiveIntensity! : 1,
        baseColor: !hasEm && m.color ? m.color.clone() : null, dayLevel: o?.dayLevel ?? 0,
      };
      glows.push(g);
      return () => {
        const i = glows.indexOf(g); if (i < 0) return;
        glows.splice(i, 1);
        if (g.baseColor) m.color!.copy(g.baseColor); else m.emissiveIntensity = g.base;
      };
    },
    setQuality(q) { auto = q === 'auto'; autoAcc = 0; autoN = 0; applyQuality(q === 'auto' ? 'high' : q); },
    getQuality: () => quality,
    lights: { hemi, sun, player },
    getNightFactor: () => nightF,
    dispose() {
      scene.remove(hemi, sun, sun.target, player, sky.group, wx.group);
      sky.dispose(); wx.dispose();
      if (sun.shadow.map) (sun.shadow.map as unknown as { dispose(): void }).dispose();
      scene.fog = prevFog; scene.background = prevBg;
      regs.length = 0; glows.length = 0; phaseCbs.length = 0; lightningCbs.length = 0;
    },
  };
  // prime state so the first rendered frame is correct even before update()
  samplePreset(preset, t, R);
  return atmos;
}
