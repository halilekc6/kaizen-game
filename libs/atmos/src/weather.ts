/**
 * GPU particle systems for weather and ambient effects.
 *
 * Every system is allocated once at its maximum size. Particles live in a
 * box that follows the focus; positions are computed entirely in the vertex
 * shader from a static seed + time and wrapped around the box centre, so a
 * frame costs a few uniform writes and zero allocations. Density changes only
 * the draw range / instance count.
 */
import {
  AdditiveBlending, DoubleSide, BufferAttribute, BufferGeometry, Color, Group, InstancedBufferAttribute,
  InstancedBufferGeometry, Mesh, NormalBlending, Points, ShaderMaterial, Vector3,
} from 'three';
import type { Blending, Camera, IUniform } from 'three';
import { mulberry32 } from './util';

/** Uniforms shared by every particle material (one object, referenced by all). */
export interface SharedUniforms {
  uTime: IUniform<number>;   // simulation time (stops while frozen)
  uReal: IUniform<number>;   // real time (always runs)
  uCenter: IUniform<Vector3>; // box centre x, ground y, z
  uFocus: IUniform<Vector3>;
  uThaw: IUniform<number>;   // thaw radius around focus (world units)
  uFrozen: IUniform<number>; // 0..1
  uFogNear: IUniform<number>;
  uFogFar: IUniform<number>;
  uScale: IUniform<number>;  // drawing-buffer px per world unit at distance 1
}

export function makeShared(): SharedUniforms {
  return {
    uTime: { value: 0 }, uReal: { value: 0 }, uCenter: { value: new Vector3() }, uFocus: { value: new Vector3() },
    uThaw: { value: 5 }, uFrozen: { value: 0 }, uFogNear: { value: 20 }, uFogFar: { value: 100 }, uScale: { value: 600 },
  };
}

const COMMON = /* glsl */ `
uniform float uTime, uReal, uThaw, uFrozen, uFogNear, uFogFar, uScale, uAmount;
uniform vec3 uCenter, uFocus, uBox, uVel;
vec3 wrapBox(vec3 p) {
  vec3 r;
  r.xz = mod(p.xz - uCenter.xz + 0.5 * uBox.xz, uBox.xz) - 0.5 * uBox.xz + uCenter.xz;
  r.y = mod(p.y, uBox.y) + uCenter.y;
  return r;
}
float edgeFade(vec3 w) {
  vec2 d = abs(w.xz - uCenter.xz) / (0.5 * uBox.xz);
  float e = max(d.x, d.y);
  float y = (w.y - uCenter.y) / uBox.y;
  return (1.0 - smoothstep(0.7, 1.0, e)) * smoothstep(0.0, 0.05, y) * (1.0 - smoothstep(0.8, 1.0, y));
}
float fogFade(float z) { return 1.0 - smoothstep(uFogNear, uFogFar, z); }
float thawMask(vec3 w) { return (1.0 - smoothstep(uThaw * 0.55, uThaw, distance(w.xz, uFocus.xz))) * uFrozen; }
float hash12(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

/* ---------------------------------------------------------------- points */

const POINTS_VERT = /* glsl */ `
${COMMON}
attribute vec4 seed;
uniform float uSize, uSway, uBlink, uSpeedVar, uEmberChance;
varying float vA, vEmber;
void main() {
  vec3 v = uVel * (1.0 - uSpeedVar + 2.0 * uSpeedVar * seed.x);
  float ph = uTime * (0.4 + 0.8 * seed.y) + seed.z * 6.2831;
  vec3 p = position * uBox + v * uTime + vec3(sin(ph), sin(ph * 1.31) * 0.35, cos(ph * 0.87)) * uSway;
  vec3 w = wrapBox(p);
  float a = edgeFade(w);
  // frozen time: inside the thaw radius flakes fall/sway again in short loops
  float m = thawMask(w);
  float lp = fract(uReal * 0.45 + seed.w * 7.0);
  w += (v * lp * 2.2 + vec3(sin(uReal * 2.0 + seed.z * 9.0), 0.0, cos(uReal * 1.7 + seed.y * 9.0)) * 0.15) * m;
  a *= mix(1.0, sin(lp * 3.14159), m);
  a *= mix(1.0, pow(max(0.0, sin(uReal * (0.7 + seed.y * 1.4) + seed.w * 40.0)), 3.0), uBlink);
  vec4 mv = viewMatrix * vec4(w, 1.0);
  a *= fogFade(-mv.z);
  vA = a * uAmount;
  vEmber = step(1.0 - uEmberChance, fract(seed.x * 13.7));
  gl_PointSize = clamp(uSize * uScale / max(0.5, -mv.z) * (0.6 + 0.8 * seed.y), 1.0, 28.0);
  gl_Position = projectionMatrix * mv;
}`;

const POINTS_FRAG = /* glsl */ `
uniform vec3 uColor, uEmber;
uniform float uSoft;
varying float vA, vEmber;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = (1.0 - smoothstep(1.0 - uSoft, 1.0, d)) * vA;
  if (a < 0.004) discard;
  vec3 c = mix(uColor, uEmber, vEmber);
  #ifdef ADDITIVE
    gl_FragColor = vec4(c * a, a);
  #else
    gl_FragColor = vec4(c, a);
  #endif
  #include <encodings_fragment>
}`;

/** Configuration of a drifting-points system (snow, ash, fireflies, dust, spray). */
export interface PointsConfig {
  max: number;
  box: [number, number, number];
  vel: [number, number, number];
  size: number;
  sway: number;
  blink?: number;
  speedVar?: number;
  soft?: number;
  additive?: boolean;
  color: number;
  ember?: number;
  emberChance?: number;
}

export class DriftPoints {
  readonly obj: Points<BufferGeometry, ShaderMaterial>;
  readonly max: number;
  readonly color: Color;
  readonly vel: Vector3;
  private baseVel: Vector3;
  constructor(name: string, cfg: PointsConfig, shared: SharedUniforms, seed: number) {
    const rnd = mulberry32(seed);
    this.max = cfg.max;
    const pos = new Float32Array(cfg.max * 3), sd = new Float32Array(cfg.max * 4);
    for (let i = 0; i < cfg.max * 3; i++) pos[i] = rnd();
    for (let i = 0; i < cfg.max * 4; i++) sd[i] = rnd();
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('seed', new BufferAttribute(sd, 4));
    this.color = new Color(cfg.color).convertSRGBToLinear();
    this.baseVel = new Vector3(...cfg.vel);
    this.vel = this.baseVel.clone();
    const m = new ShaderMaterial({
      vertexShader: POINTS_VERT, fragmentShader: POINTS_FRAG,
      transparent: true, depthWrite: false, fog: false,
      blending: (cfg.additive ? AdditiveBlending : NormalBlending) as Blending,
      defines: cfg.additive ? { ADDITIVE: 1 } : {},
      uniforms: {
        ...(shared as unknown as Record<string, IUniform>),
        uAmount: { value: 0 }, uBox: { value: new Vector3(...cfg.box) }, uVel: { value: this.vel },
        uSize: { value: cfg.size }, uSway: { value: cfg.sway }, uBlink: { value: cfg.blink ?? 0 },
        uSpeedVar: { value: cfg.speedVar ?? 0.25 }, uSoft: { value: cfg.soft ?? 0.6 },
        uColor: { value: this.color }, uEmber: { value: new Color(cfg.ember ?? cfg.color).convertSRGBToLinear() },
        uEmberChance: { value: cfg.emberChance ?? 0 },
      },
    });
    this.obj = new Points(g, m);
    this.obj.name = 'atmos-' + name;
    this.obj.frustumCulled = false;
    this.obj.visible = false;
  }
  /** amount 0..1 (density + alpha), quality fraction of max particles, wind offset. */
  set(amount: number, quality: number, windX: number, windZ: number, windScale: number): void {
    const n = Math.floor(this.max * quality * Math.min(1, amount * 1.3));
    this.obj.visible = n > 0 && amount > 0.002;
    this.obj.geometry.setDrawRange(0, n);
    this.obj.material.uniforms.uAmount.value = Math.min(1, amount * 2);
    this.vel.set(this.baseVel.x + windX * windScale, this.baseVel.y, this.baseVel.z + windZ * windScale);
  }
  dispose(): void { this.obj.geometry.dispose(); this.obj.material.dispose(); }
}

/* ------------------------------------------------------------------ rain */

const RAIN_VERT = /* glsl */ `
${COMMON}
attribute vec4 seed;
uniform float uLen, uWidth;
varying float vA;
varying vec2 vUv;
void main() {
  vec3 v = uVel * (0.85 + 0.3 * seed.w);
  vec3 w = wrapBox(seed.xyz * uBox + v * uTime);
  vec3 dir = normalize(v);
  vec3 toCam = cameraPosition - w;
  float dist = length(toCam);
  vec3 side = normalize(cross(dir, toCam / dist));
  float wpx = max(uWidth, dist / uScale * 1.15); // never thinner than ~1 px (no aliasing shimmer)
  vec3 pos = w + side * position.x * wpx - dir * position.y * uLen * (0.7 + 0.6 * seed.w);
  vec4 mv = viewMatrix * vec4(pos, 1.0);
  vA = edgeFade(w) * fogFade(-mv.z) * uAmount * mix(0.4, 1.0, uWidth / wpx) * smoothstep(1.5, 5.0, dist);
  vUv = position.xy;
  gl_Position = projectionMatrix * mv;
}`;

const RAIN_FRAG = /* glsl */ `
uniform vec3 uColor;
varying float vA;
varying vec2 vUv;
void main() {
  float a = vA * (1.0 - abs(vUv.x)) * smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.6, 1.0, vUv.y));
  if (a < 0.004) discard;
  gl_FragColor = vec4(uColor, a);
  #include <encodings_fragment>
}`;

const SPLASH_VERT = /* glsl */ `
${COMMON}
attribute vec4 seed;
uniform float uArea;
varying float vA;
varying vec2 vUv;
void main() {
  float period = 0.42 + 0.35 * seed.w;
  float tt = uTime / period + seed.z * 17.0;
  float cyc = floor(tt), ph = fract(tt);
  vec2 h = vec2(hash12(vec2(cyc, seed.x * 91.7)), hash12(vec2(seed.y * 53.1, cyc + 3.1)));
  vec2 xz = uCenter.xz + (h - 0.5) * uArea;
  float r = mix(0.05, 0.32, sqrt(ph));
  vec3 w = vec3(xz.x + position.x * r, uCenter.y + 0.035, xz.y + position.y * r);
  vec4 mv = viewMatrix * vec4(w, 1.0);
  vec2 d = abs(xz - uCenter.xz) / (0.5 * uArea);
  vA = (1.0 - ph) * uAmount * fogFade(-mv.z) * (1.0 - smoothstep(0.7, 1.0, max(d.x, d.y)));
  vUv = position.xy;
  gl_Position = projectionMatrix * mv;
}`;

const SPLASH_FRAG = /* glsl */ `
uniform vec3 uColor;
varying float vA;
varying vec2 vUv;
void main() {
  float d = length(vUv);
  float a = smoothstep(0.55, 0.8, d) * (1.0 - smoothstep(0.85, 1.0, d)) * vA;
  if (a < 0.004) discard;
  gl_FragColor = vec4(uColor, a);
  #include <encodings_fragment>
}`;

/* ------------------------------------------------------------- fog banks */

const BANK_VERT = /* glsl */ `
${COMMON}
attribute vec4 seed;
varying float vA, vY, vSeed;
varying vec2 vUv;
void main() {
  vec3 w = wrapBox(vec3(seed.x * uBox.x, 0.0, seed.z * uBox.z) + uVel * uTime);
  w.y = uCenter.y + 0.8 + seed.y * 2.4;
  float size = mix(6.0, 12.0, seed.w);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 pos = w + (right * position.x + up * position.y * 0.55) * size;
  vec4 mv = viewMatrix * vec4(pos, 1.0);
  vec2 d = abs(w.xz - uCenter.xz) / (0.5 * uBox.xz);
  vA = uAmount * (1.0 - smoothstep(0.6, 1.0, max(d.x, d.y))) * smoothstep(3.0, 9.0, -mv.z);
  vY = pos.y; vSeed = seed.w; vUv = position.xy;
  gl_Position = projectionMatrix * mv;
}`;

const BANK_FRAG = /* glsl */ `
uniform vec3 uColor, uCenter;
uniform float uReal;
varying float vA, vY, vSeed;
varying vec2 vUv;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  float d = length(vUv);
  vec2 q = vUv * 1.6 + vSeed * 31.0 + vec2(uReal * 0.03, 0.0);
  float n = vn(q) * 0.65 + vn(q * 2.3) * 0.35;
  float a = (1.0 - smoothstep(0.15, 1.0, d)) * (0.45 + 0.75 * n) * vA * 0.42;
  a *= smoothstep(uCenter.y - 0.2, uCenter.y + 1.4, vY); // hide the ground intersection
  if (a < 0.004) discard;
  gl_FragColor = vec4(uColor, a);
  #include <encodings_fragment>
}`;

function quadGeometry(instances: number, seed: number, horizontal: boolean): InstancedBufferGeometry {
  const rnd = mulberry32(seed);
  const g = new InstancedBufferGeometry();
  const c = horizontal ? [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0] : [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0];
  g.setAttribute('position', new BufferAttribute(new Float32Array(c), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const sd = new Float32Array(instances * 4);
  for (let i = 0; i < sd.length; i++) sd[i] = rnd();
  g.setAttribute('seed', new InstancedBufferAttribute(sd, 4));
  g.instanceCount = 0;
  return g;
}

/** Instanced-quad system (rain streaks, splashes, fog banks). */
export class QuadSystem {
  readonly obj: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  constructor(name: string, readonly max: number, vert: string, frag: string, uniforms: Record<string, IUniform>, shared: SharedUniforms, seed: number, horizontal = false) {
    const m = new ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: false, side: DoubleSide,
      uniforms: { ...(shared as unknown as Record<string, IUniform>), uAmount: { value: 0 }, ...uniforms },
    });
    this.obj = new Mesh(quadGeometry(max, seed, horizontal), m);
    this.obj.name = 'atmos-' + name;
    this.obj.frustumCulled = false;
    this.obj.visible = false;
  }
  set(amount: number, quality: number): void {
    const n = Math.floor(this.max * quality * Math.min(1, amount * 1.3));
    this.obj.visible = n > 0 && amount > 0.002;
    this.obj.geometry.instanceCount = n;
    this.obj.material.uniforms.uAmount.value = Math.min(1, amount * 1.6);
  }
  get uniforms(): Record<string, IUniform> { return this.obj.material.uniforms; }
  dispose(): void { this.obj.geometry.dispose(); this.obj.material.dispose(); }
}

/** Per-frame input for {@link WeatherFx.update}. */
export interface WeatherFrame {
  rain: number; snow: number; fogBanks: number; fireflies: number; ash: number; dust: number; spray: number;
  windX: number; windZ: number;
  /** Lit colour for rain/snow/spray (roughly sky light). */
  light: Color;
  fog: Color;
  flash: number;
}

/** Owns every weather/ambient particle system. */
export class WeatherFx {
  readonly group = new Group();
  readonly shared = makeShared();
  readonly rain: QuadSystem;
  readonly splash: QuadSystem;
  readonly banks: QuadSystem;
  readonly snow: DriftPoints;
  readonly fireflies: DriftPoints;
  readonly ash: DriftPoints;
  readonly dust: DriftPoints;
  readonly spray: DriftPoints;
  private rainVel = new Vector3(0, -22, 0);
  private bankVel = new Vector3(0.4, 0, 0.15);
  private tmp = new Color();

  constructor(seed = 7) {
    this.group.name = 'atmos-weather';
    const S = this.shared;
    this.rain = new QuadSystem('rain', 4500, RAIN_VERT, RAIN_FRAG, {
      uBox: { value: new Vector3(46, 22, 46) }, uVel: { value: this.rainVel },
      uLen: { value: 1.0 }, uWidth: { value: 0.03 }, uColor: { value: new Color() },
    }, S, seed);
    this.splash = new QuadSystem('splash', 500, SPLASH_VERT, SPLASH_FRAG, {
      uArea: { value: 36 }, uColor: { value: new Color() }, uBox: { value: new Vector3(36, 1, 36) }, uVel: { value: new Vector3() },
    }, S, seed + 1, true);
    this.banks = new QuadSystem('fogbanks', 26, BANK_VERT, BANK_FRAG, {
      uBox: { value: new Vector3(64, 4, 64) }, uVel: { value: this.bankVel }, uColor: { value: new Color() },
    }, S, seed + 2);
    this.snow = new DriftPoints('snow', { max: 3000, box: [48, 20, 48], vel: [0, -1.3, 0], size: 0.065, sway: 0.7, color: 0xffffff, soft: 0.5 }, S, seed + 3);
    this.fireflies = new DriftPoints('fireflies', { max: 160, box: [44, 3, 44], vel: [0.05, 0.02, 0.03], size: 0.11, sway: 1.4, blink: 1, additive: true, color: 0xd8ff6a, soft: 0.9, speedVar: 0.8 }, S, seed + 4);
    this.ash = new DriftPoints('ash', { max: 2200, box: [46, 18, 46], vel: [0.2, -0.55, 0.1], size: 0.07, sway: 1.1, color: 0x6a625c, ember: 0xff7a2a, emberChance: 0.08, soft: 0.5 }, S, seed + 5);
    this.dust = new DriftPoints('dust', { max: 700, box: [34, 6, 34], vel: [0.04, 0.03, 0.02], size: 0.045, sway: 0.6, additive: true, color: 0x8a7a60, soft: 0.8, speedVar: 0.9 }, S, seed + 6);
    this.spray = new DriftPoints('spray', { max: 900, box: [46, 4, 46], vel: [3, 0.1, 1], size: 0.05, sway: 0.4, color: 0xeaf4f8, soft: 0.6, speedVar: 0.5 }, S, seed + 7);
    for (const o of [this.rain.obj, this.splash.obj, this.banks.obj, this.snow.obj, this.fireflies.obj, this.ash.obj, this.dust.obj, this.spray.obj]) this.group.add(o);
  }

  update(simTime: number, realTime: number, camera: Camera, cx: number, groundY: number, cz: number, focusX: number, focusZ: number, quality: number, f: WeatherFrame): void {
    const S = this.shared;
    S.uTime.value = simTime;
    S.uReal.value = realTime;
    S.uCenter.value.set(cx, groundY, cz);
    S.uFocus.value.set(focusX, groundY, focusZ);
    void camera;

    this.rainVel.set(f.windX * 6, -22, f.windZ * 6);
    this.rain.set(f.rain, quality);
    this.splash.set(f.rain, quality);
    this.tmp.copy(f.light).multiplyScalar(0.9).addScalar(0.12 + f.flash * 0.8);
    (this.rain.uniforms.uColor.value as Color).copy(this.tmp);
    (this.splash.uniforms.uColor.value as Color).copy(this.tmp);

    this.bankVel.set(0.25 + f.windX * 0.8, 0, 0.1 + f.windZ * 0.8);
    this.banks.set(f.fogBanks, Math.max(0.35, quality));
    (this.banks.uniforms.uColor.value as Color).copy(f.fog).lerp(f.light, 0.25);

    this.snow.set(f.snow, quality, f.windX, f.windZ, 2.2);
    this.snow.color.copy(f.light).multiplyScalar(1.2).addScalar(0.04);
    this.ash.set(f.ash, quality, f.windX, f.windZ, 1.2);
    this.ash.color.setRGB(0.09, 0.085, 0.08).lerp(f.light, 0.25);
    this.spray.set(f.spray, quality, f.windX, f.windZ, 5);
    this.spray.color.copy(f.light).multiplyScalar(1.1);
    this.fireflies.set(f.fireflies, Math.max(0.5, quality), f.windX, f.windZ, 0.2);
    this.dust.set(f.dust, Math.max(0.5, quality), f.windX, f.windZ, 0.1);
  }

  dispose(): void {
    for (const s of [this.rain, this.splash, this.banks, this.snow, this.fireflies, this.ash, this.dust, this.spray]) s.dispose();
  }
}
