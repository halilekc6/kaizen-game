/**
 * Sky: gradient dome with sun/moon discs, twinkling stars and instanced
 * low-poly clouds. All geometry is allocated once; `update` only writes
 * uniforms and a handful of instance matrices.
 */
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, Euler, Group,
  IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Points,
  Quaternion, ShaderMaterial, SphereGeometry, Vector3,
} from 'three';
import type { Camera } from 'three';
import { mulberry32 } from './util';

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww; // pin to far plane
}`;

const SKY_FRAG = /* glsl */ `
uniform vec3 uZenith, uHorizon, uFog, uSunColor, uMoonColor, uSunDir, uMoonDir, uFlash;
uniform float uSunVis, uMoonVis, uSunSize, uMoonSize;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uZenith, 1.0 - exp(-max(h, 0.0) * 3.6));
  // horizon dissolves into the fog colour so distant terrain melts into the sky
  col = mix(uFog, col, smoothstep(-0.04, 0.22, h));

  float sd = max(dot(d, uSunDir), 0.0);
  col += uSunColor * uSunVis * (pow(sd, 6.0) * 0.18 + pow(sd, 48.0) * 0.45);
  float sunDisc = smoothstep(cos(uSunSize), cos(uSunSize * 0.82), sd);
  col = mix(col, uSunColor * 5.0, sunDisc * uSunVis);

  float md = max(dot(d, uMoonDir), 0.0);
  col += uMoonColor * uMoonVis * pow(md, 40.0) * 0.18;
  float moonDisc = smoothstep(cos(uMoonSize), cos(uMoonSize * 0.86), md);
  // simple crescent: darken with a slightly offset disc
  vec3 off = normalize(uMoonDir + vec3(0.025, 0.012, 0.0));
  float shade = smoothstep(cos(uMoonSize * 0.95), cos(uMoonSize * 0.7), max(dot(d, off), 0.0));
  col = mix(col, uMoonColor * mix(2.2, 0.9, shade * 0.55), moonDisc * uMoonVis);

  col += uFlash * (0.6 + 0.4 * h);
  // Colours are in display (sRGB) space: three r128 applies fog AFTER tone mapping, so the
  // dome must match fog colour as-is, with no tone mapping or encoding of its own.
  gl_FragColor = vec4(col, 1.0);
}`;

const STAR_VERT = /* glsl */ `
attribute float seed;
uniform float uTime, uPixel;
varying float vA;
void main() {
  vec3 wd = normalize(mat3(modelMatrix) * position);
  float tw = 0.65 + 0.35 * sin(uTime * (1.5 + seed * 3.0) + seed * 40.0);
  vA = tw * smoothstep(0.02, 0.2, wd.y) * (0.35 + 0.65 * fract(seed * 7.13));
  gl_PointSize = uPixel * (1.0 + 1.6 * fract(seed * 3.7));
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p;
}`;

const STAR_FRAG = /* glsl */ `
uniform float uAlpha;
varying float vA;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float a = smoothstep(0.5, 0.1, length(c)) * vA * uAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vec3(0.9, 0.94, 1.0) * a, a);
  #include <encodings_fragment>
}`;

/** Cloud puffs per cloud. */
const PUFFS = 5;

export interface SkyFrame {
  zenith: Color; horizon: Color; fog: Color;
  sunDir: Vector3; moonDir: Vector3;
  sunColor: Color; moonColor: Color;
  sunVis: number; moonVis: number;
  starAlpha: number;
  cloudAmount: number; cloudColor: Color; cloudEmissive: Color;
  flash: number;
  windX: number; windZ: number;
  skyVisible: boolean;
}

export class Sky {
  readonly group = new Group();
  private dome: Mesh<SphereGeometry, ShaderMaterial>;
  private stars: Points<BufferGeometry, ShaderMaterial>;
  private clouds: InstancedMesh<IcosahedronGeometry, MeshStandardMaterial>;
  private cloudBase: Float32Array; // per puff: x, y, z, sx, sy, sz, rotY  (relative to cloud anchor, plus anchor in first 3 of cloud)
  private cloudAnchor: Float32Array; // per cloud: x, z, y, speedMul
  private cloudDrift = new Vector3();
  private maxClouds: number;
  private cloudLimit: number;
  private m4 = new Matrix4();
  private q = new Quaternion();
  private e = new Euler();
  private v = new Vector3();
  private s = new Vector3();
  private starCount: number;
  private starLimit = 1;
  readonly cloudRange = 170;

  constructor(maxClouds: number, maxStars: number, seed = 1) {
    const rnd = mulberry32(seed);
    this.group.name = 'atmos-sky';

    // --- dome
    const domeMat = new ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: BackSide,
      depthWrite: false, depthTest: false, fog: false,
      uniforms: {
        uZenith: { value: new Color() }, uHorizon: { value: new Color() }, uFog: { value: new Color() },
        uSunColor: { value: new Color() }, uMoonColor: { value: new Color() },
        uSunDir: { value: new Vector3(0, 1, 0) }, uMoonDir: { value: new Vector3(0, -1, 0) },
        uFlash: { value: new Color(0, 0, 0) },
        uSunVis: { value: 1 }, uMoonVis: { value: 0 }, uSunSize: { value: 0.045 }, uMoonSize: { value: 0.035 },
      },
    });
    this.dome = new Mesh(new SphereGeometry(1, 32, 16), domeMat);
    this.dome.name = 'atmos-skydome';
    this.dome.renderOrder = -1000;
    this.dome.frustumCulled = false;
    this.group.add(this.dome);

    // --- stars (upper hemisphere, slightly larger set so rotation keeps sky filled)
    this.starCount = maxStars;
    const sp = new Float32Array(maxStars * 3), ss = new Float32Array(maxStars);
    for (let i = 0; i < maxStars; i++) {
      const y = rnd() * 1.1 - 0.1, a = rnd() * Math.PI * 2, r = Math.sqrt(Math.max(0, 1 - y * y));
      sp[i * 3] = Math.cos(a) * r; sp[i * 3 + 1] = y; sp[i * 3 + 2] = Math.sin(a) * r;
      ss[i] = rnd();
    }
    const sg = new BufferGeometry();
    sg.setAttribute('position', new BufferAttribute(sp, 3));
    sg.setAttribute('seed', new BufferAttribute(ss, 1));
    this.stars = new Points(sg, new ShaderMaterial({
      vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, transparent: true, depthWrite: false,
      blending: AdditiveBlending, fog: false,
      uniforms: { uTime: { value: 0 }, uPixel: { value: 1.5 }, uAlpha: { value: 0 } },
    }));
    this.stars.name = 'atmos-stars';
    this.stars.frustumCulled = false;
    this.stars.renderOrder = -999;
    this.group.add(this.stars);

    // --- clouds: instanced flattened icosahedra, a few puffs each
    this.maxClouds = maxClouds;
    this.cloudLimit = maxClouds;
    const cg = new IcosahedronGeometry(1, 1);
    const cm = new MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, flatShading: true, fog: false });
    this.clouds = new InstancedMesh(cg, cm, maxClouds * PUFFS);
    this.clouds.name = 'atmos-clouds';
    this.clouds.frustumCulled = false;
    this.clouds.castShadow = false;
    this.clouds.receiveShadow = false;
    this.cloudBase = new Float32Array(maxClouds * PUFFS * 7);
    this.cloudAnchor = new Float32Array(maxClouds * 4);
    for (let c = 0; c < maxClouds; c++) {
      const R = this.cloudRange;
      this.cloudAnchor[c * 4] = (rnd() * 2 - 1) * R;
      this.cloudAnchor[c * 4 + 1] = (rnd() * 2 - 1) * R;
      this.cloudAnchor[c * 4 + 2] = 40 + rnd() * 25;
      this.cloudAnchor[c * 4 + 3] = 0.8 + rnd() * 0.4;
      const size = 8 + rnd() * 8;
      for (let p = 0; p < PUFFS; p++) {
        const o = (c * PUFFS + p) * 7;
        const along = (p / (PUFFS - 1) - 0.5) * size * 2.2;
        this.cloudBase[o] = along + (rnd() - 0.5) * size * 0.4;
        this.cloudBase[o + 1] = (1 - Math.abs(along) / (size * 1.4)) * size * 0.35 + rnd() * 0.6;
        this.cloudBase[o + 2] = (rnd() - 0.5) * size * 0.8;
        const s = size * (0.55 + rnd() * 0.35) * (1 - Math.abs(p / (PUFFS - 1) - 0.5) * 0.7);
        this.cloudBase[o + 3] = s * 1.25;
        this.cloudBase[o + 4] = s * 0.6;
        this.cloudBase[o + 5] = s;
        this.cloudBase[o + 6] = rnd() * Math.PI;
      }
    }
    this.group.add(this.clouds);
  }

  /** Quality: max visible clouds and star fraction. */
  setLimits(clouds: number, starFraction: number): void {
    this.cloudLimit = Math.min(this.maxClouds, Math.max(0, Math.round(clouds)));
    this.starLimit = Math.min(1, Math.max(0, starFraction));
  }

  update(dt: number, time: number, dayT: number, camera: Camera, far: number, focusX: number, focusZ: number, pixelRatio: number, f: SkyFrame): void {
    const vis = f.skyVisible;
    this.dome.visible = vis;
    this.group.position.set(0, 0, 0);
    if (!vis) { this.stars.visible = false; this.clouds.visible = false; return; }

    const R = far * 0.9;
    this.dome.position.copy(camera.position);
    this.dome.scale.setScalar(R);
    const u = this.dome.material.uniforms;
    (u.uZenith.value as Color).copy(f.zenith);
    (u.uHorizon.value as Color).copy(f.horizon);
    (u.uFog.value as Color).copy(f.fog);
    (u.uSunColor.value as Color).copy(f.sunColor);
    (u.uMoonColor.value as Color).copy(f.moonColor);
    (u.uSunDir.value as Vector3).copy(f.sunDir);
    (u.uMoonDir.value as Vector3).copy(f.moonDir);
    (u.uFlash.value as Color).setRGB(0.55 * f.flash, 0.6 * f.flash, 0.75 * f.flash);
    u.uSunVis.value = f.sunVis;
    u.uMoonVis.value = f.moonVis;

    // stars
    const sa = f.starAlpha;
    this.stars.visible = sa > 0.005;
    if (this.stars.visible) {
      this.stars.position.copy(camera.position);
      this.stars.scale.setScalar(R * 0.96);
      this.stars.rotation.set(0.45, dayT * Math.PI * 2, 0);
      this.stars.geometry.setDrawRange(0, Math.floor(this.starCount * this.starLimit));
      const su = this.stars.material.uniforms;
      su.uTime.value = time;
      su.uAlpha.value = sa;
      su.uPixel.value = 1.6 * pixelRatio;
    }

    // clouds
    const n = Math.min(this.cloudLimit, Math.round(this.maxClouds * Math.min(1, f.cloudAmount)));
    this.clouds.visible = n > 0;
    if (!this.clouds.visible) return;
    this.cloudDrift.x += f.windX * dt * 1.6;
    this.cloudDrift.z += f.windZ * dt * 1.6;
    const mat = this.clouds.material;
    mat.color.copy(f.cloudColor);
    mat.emissive.copy(f.cloudEmissive);
    const RR = this.cloudRange;
    for (let c = 0; c < n; c++) {
      const a = c * 4;
      const sp = this.cloudAnchor[a + 3];
      let ax = this.cloudAnchor[a] + this.cloudDrift.x * sp - focusX;
      let az = this.cloudAnchor[a + 1] + this.cloudDrift.z * sp - focusZ;
      ax = ((ax + RR) % (2 * RR) + 2 * RR) % (2 * RR) - RR + focusX;
      az = ((az + RR) % (2 * RR) + 2 * RR) % (2 * RR) - RR + focusZ;
      const ay = this.cloudAnchor[a + 2];
      for (let p = 0; p < PUFFS; p++) {
        const o = (c * PUFFS + p) * 7;
        this.v.set(ax + this.cloudBase[o], ay + this.cloudBase[o + 1], az + this.cloudBase[o + 2]);
        this.s.set(this.cloudBase[o + 3], this.cloudBase[o + 4], this.cloudBase[o + 5]);
        this.q.setFromEuler(this.e.set(0, this.cloudBase[o + 6], 0));
        this.m4.compose(this.v, this.q, this.s);
        this.clouds.setMatrixAt(c * PUFFS + p, this.m4);
      }
    }
    this.clouds.count = n * PUFFS;
    this.clouds.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.dome.geometry.dispose(); this.dome.material.dispose();
    this.stars.geometry.dispose(); this.stars.material.dispose();
    this.clouds.geometry.dispose(); this.clouds.material.dispose(); this.clouds.dispose();
  }
}
