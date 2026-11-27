/* KMODELS — procedural low-poly model library for "Kaizen: Het Land van Stilstand".
 * GENERATED from src/*.ts by `npm run build` — do not edit by hand.
 * Requires Three.js r128 loaded as a global (window.THREE) before this script. */
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // gthree:three
  var require_three = __commonJS({
    "gthree:three"(exports, module) {
      module.exports = window.THREE;
    }
  });

  // src/index.ts
  var index_exports = {};
  __export(index_exports, {
    Ctx: () => Ctx,
    G: () => G,
    Grp: () => Grp,
    HERO_CLASSES: () => CLS,
    KMODELS: () => KMODELS,
    M: () => M,
    PAL: () => PAL,
    SKIN: () => SKIN,
    TAU: () => TAU,
    TIER_NAMES: () => TIER_NAMES,
    alias: () => alias,
    clamp: () => clamp,
    col: () => col,
    def: () => def,
    dispose: () => dispose,
    disposeAll: () => disposeAll,
    extend: () => extend,
    geo: () => geo,
    has: () => has,
    instance: () => instance,
    kf: () => kf,
    lerp: () => lerp,
    lin: () => lin,
    linC: () => linC,
    list: () => list,
    make: () => make,
    mat: () => mat,
    meta: () => meta,
    registerAll: () => registerAll,
    rng: () => rng,
    rot: () => rot,
    seg: () => seg,
    setBase: () => setBase,
    setE0: () => setE0,
    sm: () => sm,
    stats: () => stats
  });

  // src/core.ts
  var core_exports = {};
  __export(core_exports, {
    Ctx: () => Ctx,
    G: () => G,
    Grp: () => Grp,
    M: () => M,
    PAL: () => PAL,
    TAU: () => TAU,
    alias: () => alias,
    clamp: () => clamp,
    col: () => col,
    def: () => def,
    dispose: () => dispose,
    disposeAll: () => disposeAll,
    extend: () => extend,
    geo: () => geo,
    has: () => has,
    instance: () => instance,
    kf: () => kf,
    lerp: () => lerp,
    lin: () => lin,
    linC: () => linC,
    list: () => list,
    make: () => make,
    mat: () => mat,
    meta: () => meta,
    rng: () => rng,
    rot: () => rot,
    seg: () => seg,
    setBase: () => setBase,
    setE0: () => setE0,
    sm: () => sm,
    stats: () => stats
  });
  var THREE = __toESM(require_three(), 1);
  var TAU = Math.PI * 2;
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function sm(t) {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  }
  function kf(p, w, s) {
    if (p <= 0 || p >= 1) return 0;
    if (p < 0.4) return w * sm(p / 0.4);
    if (p < 0.58) return lerp(w, s, sm((p - 0.4) / 0.18));
    return s * (1 - sm((p - 0.58) / 0.42));
  }
  function rng(seed) {
    let s = Math.abs(Math.floor(seed * 7919)) % 2147483646 + 1;
    return function() {
      s = s * 16807 % 2147483647;
      return (s - 1) / 2147483646;
    };
  }
  var LC = {};
  function lin(h) {
    return new THREE.Color(h).convertSRGBToLinear();
  }
  function linC(h) {
    return LC[h] || (LC[h] = lin(h));
  }
  function col(v, d, named) {
    if (v === void 0 || v === null || v === false) return d;
    if (typeof v === "number") return v;
    if (named && named[v] !== void 0) return named[v];
    if (v.charAt(0) === "#") return parseInt(v.slice(1), 16);
    return d;
  }
  var MC = {};
  function mat(hex, o) {
    var _a, _b, _c2, _d, _e2, _f;
    o = o || {};
    const key = hex + "|" + ((_a = o.roughness) != null ? _a : "") + "|" + ((_b = o.metalness) != null ? _b : "") + "|" + ((_c2 = o.emissive) != null ? _c2 : "") + "|" + ((_d = o.emissiveIntensity) != null ? _d : "") + "|" + (o.flatShading ? 1 : 0) + "|" + ((_e2 = o.opacity) != null ? _e2 : "") + "|" + (o.transparent ? 1 : 0) + "|" + ((_f = o.side) != null ? _f : "") + "|" + (o.depthWrite === false ? 0 : 1);
    let m = MC[key];
    if (m) return m;
    const p = {
      color: lin(hex),
      roughness: o.roughness !== void 0 ? o.roughness : 0.85,
      metalness: o.metalness || 0
    };
    if (o.emissive !== void 0) {
      p.emissive = lin(o.emissive);
      p.emissiveIntensity = o.emissiveIntensity !== void 0 ? o.emissiveIntensity : 1;
    }
    if (o.flatShading) p.flatShading = true;
    if (o.opacity !== void 0 && o.opacity < 1) {
      p.transparent = true;
      p.opacity = o.opacity;
    }
    if (o.transparent) p.transparent = true;
    if (o.side !== void 0) p.side = o.side;
    if (o.depthWrite === false) p.depthWrite = false;
    m = new THREE.MeshStandardMaterial(p);
    m.userData.kmShared = true;
    MC[key] = m;
    return m;
  }
  var PAL = {
    wood: 6965804,
    darkWood: 4862496,
    plank: 9069632,
    plankLight: 10517072,
    bark: 4863012,
    barkLight: 6965808,
    stone: 8025710,
    stoneLight: 10130826,
    stoneDark: 5657178,
    cobble: 7236198,
    dungeon: 5130836,
    dungeonLight: 6446696,
    moss: 5929524,
    leaf: 2905126,
    leaf2: 3696176,
    pine: 2772776,
    pine2: 4156469,
    iron: 3814964,
    ironLight: 5921376,
    gold: 14857020,
    straw: 14206090,
    thatch: 12687954,
    cream: 14208178,
    roofRed: 11027758,
    slate: 4871272,
    snow: 15660282,
    ice: 12578815,
    rope: 12098154,
    cloth: 13154458,
    fireO: 16742938,
    fireI: 16765562,
    window: 16765562
  };
  var _hurtC = new THREE.Color(0.9, 0.9, 0.9);
  var _teleC = new THREE.Color(0.9, 0.06, 0.04);
  var VARIANTS = {};
  function variant(m, kind) {
    const key = m.uuid + kind;
    let v = VARIANTS[key];
    if (!v) {
      const c = m.clone();
      c.userData = { kmShared: true };
      if (c.emissive) {
        c.emissive.copy(kind === "hurt" ? _hurtC : _teleC);
        c.emissiveIntensity = 1;
      }
      VARIANTS[key] = v = c;
    }
    return v;
  }
  var GC = {};
  function geo(key, fn) {
    let g = GC[key];
    if (!g) {
      g = GC[key] = fn();
      g.userData.kmShared = true;
    }
    return g;
  }
  var G = {};
  function initGeo() {
    const add = (k, g) => {
      g.userData.kmShared = true;
      GC["G." + k] = g;
      G[k] = g;
    };
    add("box", new THREE.BoxGeometry(1, 1, 1));
    add("sph", new THREE.SphereGeometry(1, 18, 12));
    add("sphLo", new THREE.SphereGeometry(1, 8, 6));
    add("hemi", new THREE.SphereGeometry(1, 14, 6, 0, TAU, 0, Math.PI / 2));
    add("hull", new THREE.SphereGeometry(1, 14, 6, 0, TAU, Math.PI / 2, Math.PI / 2));
    add("cyl", new THREE.CylinderGeometry(1, 1, 1, 12));
    add("cylLo", new THREE.CylinderGeometry(1, 1, 1, 6));
    add("cyl8", new THREE.CylinderGeometry(1, 1, 1, 8));
    add("tube", new THREE.CylinderGeometry(1, 1, 1, 14, 1, true));
    add("frus", new THREE.CylinderGeometry(0.72, 1, 1, 10));
    add("frusLo", new THREE.CylinderGeometry(0.6, 1, 1, 6));
    add("cone", new THREE.ConeGeometry(1, 1, 10));
    add("coneLo", new THREE.ConeGeometry(1, 1, 5));
    const c4 = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4);
    c4.rotateY(Math.PI / 4);
    add("pyr", c4);
    add("ico", new THREE.IcosahedronGeometry(1, 0));
    add("dode", new THREE.DodecahedronGeometry(1, 0));
    add("oct", new THREE.OctahedronGeometry(1, 0));
    add("tet", new THREE.TetrahedronGeometry(1, 0));
    add("torus", new THREE.TorusGeometry(1, 0.08, 6, 20));
    add("torusThin", new THREE.TorusGeometry(1, 0.035, 5, 20));
    add("arch", new THREE.TorusGeometry(1, 0.2, 4, 9, Math.PI));
    const sh = new THREE.Shape();
    sh.moveTo(-0.5, 0);
    sh.lineTo(0.5, 0);
    sh.lineTo(0, 1);
    sh.lineTo(-0.5, 0);
    const gb = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false });
    gb.translate(0, 0, -0.5);
    add("gable", gb);
    const hc = new THREE.CylinderGeometry(1, 1, 1, 10, 1, false, 0, Math.PI);
    hc.rotateZ(Math.PI / 2);
    add("halfCyl", hc);
    add("pad", new THREE.CylinderGeometry(1, 1, 1, 16, 1, false, 0.35, TAU - 0.7));
    const ws = new THREE.Shape();
    ws.moveTo(0, 0.05);
    ws.lineTo(0.95, 0.3);
    ws.lineTo(0.85, -0.05);
    ws.lineTo(0.62, -0.2);
    ws.lineTo(0.4, -0.08);
    ws.lineTo(0.18, -0.22);
    ws.lineTo(0, -0.08);
    const wg = new THREE.ShapeGeometry(ws);
    wg.rotateX(-Math.PI / 2);
    add("batWing", wg);
  }
  initGeo();
  function M(g, m, x, y, z, sx, sy, sz, parent, shadow) {
    const me = new THREE.Mesh(g, m);
    me.position.set(x || 0, y || 0, z || 0);
    if (sx !== void 0) me.scale.set(sx, sy === void 0 ? sx : sy, sz === void 0 ? sx : sz);
    me.castShadow = shadow !== false;
    me.receiveShadow = true;
    if (parent) parent.add(me);
    return me;
  }
  function Grp(parent, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x || 0, y || 0, z || 0);
    if (parent) parent.add(g);
    return g;
  }
  function rot(o, x, y, z) {
    o.rotation.set(x || 0, y || 0, z || 0);
    return o;
  }
  var _Y = new THREE.Vector3(0, 1, 0);
  var _va = new THREE.Vector3();
  function seg(parent, g, m, ax, ay, az, bx, by, bz, r, shadow, rz) {
    _va.set(bx - ax, by - ay, bz - az);
    const len = _va.length() || 1e-4;
    _va.divideScalar(len);
    const me = M(g, m, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, r, len, rz === void 0 ? r : rz, parent, shadow);
    me.quaternion.setFromUnitVectors(_Y, _va);
    return me;
  }
  var Ctx = class {
    constructor(root, o) {
      this.own = [];
      this.ownGeo = [];
      this.flames = [];
      this.lights = [];
      this.root = root;
      this.o = o;
      this.rand = rng(o.seed || 1);
    }
    /** per-instance material clone (safe to recolor / fade). Its emissive base is userData.e0 – change that, not .emissive */
    uniq(m) {
      const c = m.clone();
      c.userData = { kmOwn: true, e0: c.emissive.clone() };
      this.own.push(c);
      return c;
    }
    /** two-cone flickering flame; base at (x,y,z). Animated automatically by the core. */
    flame(parent, x, y, z, s) {
      const g = Grp(parent, x, y, z);
      s = s || 1;
      g.scale.setScalar(s);
      const f1 = M(G.cone, mat(PAL.fireO, { emissive: 16730624, emissiveIntensity: 2.5, opacity: 0.9 }), 0, 0.3, 0, 0.3, 0.75, 0.3, g, false);
      const f2 = M(G.cone, mat(PAL.fireI, { emissive: 16760896, emissiveIntensity: 3, opacity: 0.95 }), 0, 0.22, 0, 0.16, 0.48, 0.16, g, false);
      this.flames.push({ g, f1, f2, ph: this.rand() * 6, s });
      return g;
    }
    /** point light – only created when opts.light === true (lights are expensive; the engine budgets them) */
    light(parent, hex, intensity, dist, x, y, z) {
      if (!this.o.light) return null;
      const l = new THREE.PointLight(lin(hex), intensity, dist, 2);
      l.position.set(x, y, z);
      parent.add(l);
      this.lights.push({ l, base: intensity, ph: this.rand() * 6 });
      return l;
    }
  };
  function setE0(m, hex, intensity) {
    const e0 = m.userData.e0;
    if (typeof hex === "number") e0.copy(linC(hex));
    else e0.copy(hex);
    if (intensity !== void 0) m.emissiveIntensity = intensity;
  }
  var DEFS = {};
  var ORDER = [];
  function def(name, build, meta2) {
    if (!DEFS[name]) ORDER.push(name);
    DEFS[name] = { name, build, meta: meta2 || { cat: "prop" } };
  }
  function alias(name, base, defaults, meta2) {
    const b = DEFS[base];
    if (!b) throw new Error("alias: unknown base " + base);
    def(name, b.build, Object.assign({}, b.meta, meta2 || {}, { defaults: Object.assign({}, b.meta.defaults || {}, defaults || {}) }));
  }
  function extend(name, base, defaults, meta2, post) {
    const b = DEFS[base];
    if (!b) throw new Error("extend: unknown base " + base);
    def(
      name,
      (root, o, C) => {
        const r = b.build(root, o, C) || {};
        return post(root, o, C, r) || r;
      },
      Object.assign({}, b.meta, meta2, { defaults: Object.assign({}, b.meta.defaults || {}, defaults) })
    );
  }
  function list(cat) {
    return ORDER.filter((n) => !cat || DEFS[n].meta.cat === cat);
  }
  function meta(name) {
    return DEFS[name] && DEFS[name].meta;
  }
  function has(name) {
    return !!DEFS[name];
  }
  var NOSTATE = {};
  function scanMeshes(root, out) {
    out.length = 0;
    root.traverse((o) => {
      if (o.isMesh) {
        const me = o;
        if (!me.userData.km0) me.userData.km0 = me.material;
        out.push(me);
      }
    });
  }
  function make(name, opts) {
    const d = DEFS[name];
    if (!d) throw new Error('KMODELS: unknown model "' + name + '"');
    const o = Object.assign({}, d.meta.defaults || {}, opts || {});
    const root = new THREE.Group();
    root.name = name;
    const C = new Ctx(root, o);
    const r = d.build(root, o, C) || {};
    const st = { t: 0, dt: 0, spd: 0, ph: 0, dk: 0, atk: 0, phase: 1, k: 0, _ac: 0 };
    const meshes = [];
    scanMeshes(root, meshes);
    const own = C.own, flames = C.flames, lights = C.lights;
    const atkDur = d.meta.atkDur || 0.8;
    let tint = null;
    const anim = r.anim;
    const model = {
      name,
      root,
      parts: r.parts || {},
      opts: o,
      meta: d.meta,
      meshes,
      st,
      refresh() {
        scanMeshes(root, meshes);
        tint = "__";
      },
      update(dt, s) {
        s = s || NOSTATE;
        dt = Math.min(dt || 0, 0.1);
        st.dt = dt;
        st.t = s.t !== void 0 ? s.t : st.t + dt;
        const sp = s.speed || 0;
        st.spd += (sp - st.spd) * Math.min(1, dt * 10);
        st.dk += ((s.dead ? 1 : 0) - st.dk) * Math.min(1, dt * (s.dead ? 3.5 : 8));
        if (typeof s.attacking === "number") {
          st.atk = clamp(s.attacking, 0, 1);
          st._ac = 0;
        } else if (s.attacking && !s.dead) {
          st._ac = (st._ac + dt / atkDur) % 1;
          st.atk = st._ac;
        } else {
          st._ac = 0;
          st.atk = 0;
        }
        st.phase = s.phase || 1;
        if (anim) anim(dt, s, st, model);
        for (let i = 0; i < flames.length; i++) {
          const f = flames[i], q = 1 + 0.12 * Math.sin(st.t * 17 + f.ph) + 0.05 * Math.sin(st.t * 31 + f.ph * 2);
          f.f1.scale.set(0.3 * q, 0.75 * (2 - q), 0.3 * q);
          f.f2.scale.set(0.16, 0.48 * q, 0.16);
          f.f1.rotation.y = st.t * 2 + f.ph;
        }
        for (let i = 0; i < lights.length; i++) {
          const L = lights[i];
          if (L.l.visible) L.l.intensity = L.base * (0.82 + 0.18 * Math.sin(st.t * 13 + L.ph) + 0.08 * Math.sin(st.t * 29 + L.ph * 3));
        }
        const want = (s.hurtFlash || 0) > 0 ? "hurt" : (s.telegraph || 0) > 0.05 ? "tele" : null;
        if (want !== tint) {
          for (let i = 0; i < meshes.length; i++) {
            const me = meshes[i], base = me.userData.km0;
            if (!base || base.userData.kmOwn || base.isMeshStandardMaterial !== true) continue;
            me.material = want ? variant(base, want) : base;
          }
          tint = want;
        }
        for (let i = 0; i < own.length; i++) {
          const m = own[i];
          if (want === "hurt") m.emissive.copy(_hurtC);
          else if (want === "tele") m.emissive.copy(m.userData.e0).lerp(_teleC, clamp(s.telegraph || 0, 0, 1));
          else m.emissive.copy(m.userData.e0);
        }
      },
      stats() {
        return stats(model);
      }
    };
    model._ctx = C;
    if (r.api) r.api(model);
    return model;
  }
  function setBase(me, m) {
    me.userData.km0 = m;
    me.material = m;
  }
  function stats(model) {
    let meshes = 0, draw = 0, tris = 0, lights = 0;
    model.root.traverse((o) => {
      if (o.isLight) {
        lights++;
        return;
      }
      if (!o.isMesh) return;
      meshes++;
      let vis = true;
      for (let p = o; p; p = p.parent) {
        if (!p.visible) {
          vis = false;
          break;
        }
        if (p === model.root) break;
      }
      if (!vis) return;
      draw++;
      const g = o.geometry;
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    });
    return { meshes, drawCalls: draw, triangles: Math.round(tris), lights };
  }
  function dispose(model) {
    if (!model || !model.root) return;
    if (model.root.parent) model.root.parent.remove(model.root);
    const C = model._ctx;
    if (C) {
      C.own.forEach((m) => m.dispose());
      C.ownGeo.forEach((g) => g.dispose());
      C.own.length = 0;
    }
    model.root.traverse((o) => {
      if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose();
    });
  }
  function disposeAll() {
    for (const k in MC) {
      MC[k].dispose();
      delete MC[k];
    }
    for (const k in VARIANTS) {
      VARIANTS[k].dispose();
      delete VARIANTS[k];
    }
    for (const k in GC) {
      if (k.indexOf("G.") !== 0) {
        GC[k].dispose();
        delete GC[k];
      }
    }
  }
  var _m4 = new THREE.Matrix4();
  var _q = new THREE.Quaternion();
  var _p = new THREE.Vector3();
  var _s = new THREE.Vector3();
  var _e = new THREE.Euler();
  var _c = new THREE.Color();
  function instance(name, opts, items, io) {
    io = io || {};
    const md = make(name, Object.assign({}, opts || {}, { light: false }));
    md.update(0, { t: 0 });
    md.root.updateMatrixWorld(true);
    const groups = {};
    const keys = [];
    md.root.traverse((o) => {
      if (!o.isMesh) return;
      for (let p = o; p; p = p.parent) if (!p.visible) return;
      const me = o, m = me.material;
      const k = me.geometry.uuid + "|" + m.uuid;
      if (!groups[k]) {
        groups[k] = { g: me.geometry, m, mats: [], cast: me.castShadow };
        keys.push(k);
      }
      groups[k].mats.push(me.matrixWorld.clone());
    });
    const out = new THREE.Group();
    out.name = name + "#instanced";
    const R = rng(io.seed || 7);
    const N = items.length;
    const xf = [];
    const tint = [];
    for (let i = 0; i < N; i++) {
      const it = items[i];
      if (it.isMatrix4) xf.push(it);
      else {
        _q.setFromEuler(_e.set(0, it.ry || 0, 0));
        const sc = it.s || 1;
        xf.push(new THREE.Matrix4().compose(_p.set(it.x, it.y || 0, it.z), _q, _s.set(sc, sc * (it.sy || 1), sc)));
      }
      tint.push(io.jitter ? 1 - io.jitter * R() : 1);
    }
    keys.forEach((k) => {
      const gr = groups[k], n = gr.mats.length * N;
      const im = new THREE.InstancedMesh(gr.g, gr.m, n);
      let idx = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < gr.mats.length; j++) {
        _m4.multiplyMatrices(xf[i], gr.mats[j]);
        im.setMatrixAt(idx, _m4);
        if (io.jitter) {
          _c.setRGB(tint[i], tint[i], tint[i]);
          im.setColorAt(idx, _c);
        }
        idx++;
      }
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = io.shadows !== false && gr.cast;
      im.receiveShadow = true;
      im.frustumCulled = false;
      out.add(im);
    });
    dispose(md);
    return out;
  }

  // src/humanoids.ts
  var THREE2 = __toESM(require_three(), 1);
  var SKIN = { light: 1578e4, fair: 15251600, tan: 14264446, olive: 12159582, brown: 9263674, dark: 6175268, green: 9089130, pale: 15131087 };
  var TIER_NAMES = ["oefen", "brons", "ijzer", "staal", "mithril", "sterrenmetaal"];
  var TIER_DEF = [
    { c: 10123858, m: 0.15, r: 0.75 },
    { c: 12616778, m: 0.85, r: 0.36 },
    { c: 9344156, m: 0.8, r: 0.42 },
    { c: 13949408, m: 0.92, r: 0.24 },
    { c: 10477808, m: 0.9, r: 0.2, e: 1731200, ei: 0.6 },
    { c: 9071359, m: 0.85, r: 0.22, e: 5910736, ei: 1 }
  ];
  var ORB_C = [16747050, 16762954, 8060778, 9168127, 14744575, 13667071];
  var ORB_E = [16738832, 16756768, 3203136, 4245759, 10547455, 10502399];
  var TRIM_C = [6965804, 9067050, 5921376, 13213754, 4899040, 16765024];
  function tierMat(t) {
    const d = TIER_DEF[clamp(t | 0, 0, 5)];
    return mat(d.c, { metalness: d.m, roughness: d.r, emissive: d.e, emissiveIntensity: d.ei });
  }
  function orbMat(t) {
    t = clamp(t | 0, 0, 5);
    return mat(ORB_C[t], { emissive: ORB_E[t], emissiveIntensity: 2.4 });
  }
  function trimMat(t) {
    return mat(TRIM_C[clamp(t | 0, 0, 5)], { metalness: t >= 3 ? 0.8 : 0.3, roughness: 0.4, emissive: t >= 4 ? TRIM_C[t] : void 0, emissiveIntensity: t >= 4 ? 0.35 : void 0 });
  }
  function buildTool(name, tier) {
    const t = new THREE2.Group();
    t.name = "tool:" + name;
    t.tierMeshes = [];
    const wood = mat(PAL.wood), dark = mat(2761760), gold = mat(13213754, { metalness: 0.8, roughness: 0.35 }), tm = tierMat(tier);
    const T = (me) => {
      t.tierMeshes.push(me);
      return me;
    };
    switch (name) {
      case "sword":
        M(G.cyl, dark, 0, -0.02, 0, 0.032, 0.22, 0.032, t);
        M(G.sphLo, gold, 0, 0.1, 0, 0.05, 0.05, 0.05, t);
        M(G.box, gold, 0, -0.14, 0, 0.28, 0.05, 0.08, t);
        T(M(G.box, tm, 0, -0.62, 0, 0.08, 0.92, 0.026, t));
        T(rot(M(G.box, tm, 0, -1.1, 0, 0.056, 0.056, 0.026, t), 0, 0, Math.PI / 4));
        break;
      case "bow": {
        const arc = M(G.torus, tier >= 3 ? trimMat(tier) : wood, 0, 0, 0, 0.55, 0.55, 0.4, t);
        arc.rotation.set(0, Math.PI / 2, Math.PI / 2);
        arc.scale.set(0.55, 0.55, 0.45);
        M(G.box, mat(14606046), 0, 0, 0, 0.012, 1.1, 0.012, t, false);
        T(M(G.box, tm, 0, 0, 0.02, 0.05, 0.16, 0.06, t));
        break;
      }
      case "staff": {
        M(G.cyl, wood, 0, 0.25, 0, 0.035, 1.75, 0.035, t);
        T(M(G.cyl, tm, 0, 1.02, 0, 0.05, 0.08, 0.05, t));
        for (const s of [-1, 1]) T(rot(M(G.cone, tm, s * 0.07, 1.16, 0, 0.03, 0.2, 0.03, t), 0, 0, -s * 0.35));
        t.orb = M(G.sph, orbMat(tier), 0, 1.22, 0, 0.12, 0.12, 0.12, t, false);
        break;
      }
      case "axe":
        M(G.cyl, wood, 0, -0.35, 0, 0.03, 0.85, 0.03, t);
        T(M(G.box, tm, 0.1, -0.72, 0, 0.22, 0.2, 0.04, t));
        T(M(G.box, tm, 0.22, -0.72, 0, 0.05, 0.28, 0.05, t));
        break;
      case "pickaxe":
        M(G.cyl, wood, 0, -0.35, 0, 0.03, 0.85, 0.03, t);
        T(rot(M(G.cone, tm, 0.18, -0.74, 0, 0.045, 0.36, 0.045, t), 0, 0, -Math.PI / 2 + 0.25));
        T(rot(M(G.cone, tm, -0.18, -0.74, 0, 0.045, 0.36, 0.045, t), 0, 0, Math.PI / 2 - 0.25));
        break;
      case "hammer":
        M(G.cyl, wood, 0, -0.3, 0, 0.03, 0.7, 0.03, t);
        T(M(G.box, tm, 0, -0.66, 0, 0.3, 0.14, 0.14, t));
        break;
      case "rod":
        M(G.cyl, wood, 0, -0.95, 0, 0.018, 1.9, 0.018, t);
        M(G.cyl, mat(15658734), 0, -1.9, 0, 4e-3, 0.4, 4e-3, t, false);
        M(G.sphLo, mat(14170666), 0, -2.1, 0, 0.04, 0.04, 0.04, t, false);
        break;
      case "lantern":
        M(G.cyl, dark, 0, -0.08, 0, 0.012, 0.16, 0.012, t, false);
        M(G.box, dark, 0, -0.22, 0, 0.16, 0.03, 0.16, t);
        M(G.box, mat(16765562, { emissive: 16757575, emissiveIntensity: 2 }), 0, -0.31, 0, 0.12, 0.16, 0.12, t, false);
        M(G.pyr, dark, 0, -0.18, 0, 0.17, 0.06, 0.17, t);
        break;
      case "grapple": {
        M(G.cyl, wood, 0, -0.1, 0, 0.035, 0.4, 0.035, t);
        T(M(G.box, tm, 0, -0.34, 0, 0.12, 0.1, 0.12, t));
        for (const s of [-1, 1]) T(rot(M(G.cone, tm, s * 0.09, -0.46, 0, 0.035, 0.2, 0.035, t), 0, 0, -s * 0.5 + Math.PI));
        T(rot(M(G.cone, tm, 0, -0.48, 0, 0.035, 0.2, 0.035, t), Math.PI, 0, 0));
        M(G.torus, mat(PAL.rope), 0, -0.04, 0.05, 0.12, 0.12, 0.12, t, false);
        break;
      }
      case "book":
        rot(M(G.box, mat(8006186), 0, -0.05, 0.08, 0.22, 0.3, 0.06, t), 0.3, 0, 0);
        break;
    }
    return t;
  }
  function humanRig(root, o) {
    const skin = mat(col(o.skin, 14264446, SKIN)), shirt = mat(col(o.shirt, 3894949)), pants = mat(col(o.pants, 3878950)), boots = mat(col(o.boots, 2760728));
    const sleeve = o.sleeve ? mat(col(o.sleeve, 0)) : shirt;
    const w = o.build === "stout" ? 1.16 : o.build === "slim" ? 0.9 : 1;
    const body = Grp(root);
    if (o.height && o.height !== 1) body.scale.setScalar(o.height);
    const legL = Grp(body, -0.14, 0.86, 0), legR = Grp(body, 0.14, 0.86, 0);
    for (const L of [legL, legR]) {
      M(G.box, pants, 0, -0.35, 0, 0.22, 0.72, 0.24, L);
      M(G.box, boots, 0, -0.78, 0.03, 0.24, 0.16, 0.3, L);
    }
    const torso = M(G.box, shirt, 0, 1.2, 0, 0.6 * w, 0.72, 0.34 * w, body);
    M(G.box, mat(col(o.belt, 2760728)), 0, 0.88, 0, 0.62 * w, 0.08, 0.36 * w, body);
    const head = Grp(body, 0, 1.79, 0);
    M(G.box, skin, 0, 0, 0, 0.38, 0.42, 0.38, head);
    M(G.box, skin, 0, -0.03, 0.2, 0.07, 0.09, 0.05, head, false);
    const eye = mat(col(o.eye, 1709072));
    M(G.box, eye, -0.09, 0.04, 0.19, 0.06, 0.06, 0.02, head, false);
    M(G.box, eye, 0.09, 0.04, 0.19, 0.06, 0.06, 0.02, head, false);
    const ax = 0.3 * w + 0.11;
    const armL = Grp(body, -ax, 1.52, 0), armR = Grp(body, ax, 1.52, 0);
    for (const A of [armL, armR]) {
      M(G.box, sleeve, 0, -0.24, 0, 0.18, 0.5, 0.2, A);
      M(G.box, skin, 0, -0.56, 0, 0.15, 0.15, 0.17, A);
    }
    const hand = Grp(armR, 0, -0.6, 0.02), handL = Grp(armL, 0, -0.6, 0.02);
    return { body, legL, legR, armL, armR, torso, head, hand, handL };
  }
  function addHair(h, style, hex) {
    if (style === "bald") return;
    const hm = mat(hex), hd = h.head;
    M(G.box, hm, 0, 0.19, -0.02, 0.41, 0.1, 0.41, hd);
    if (style !== "mohawk") M(G.box, hm, 0, 0.05, -0.19, 0.41, 0.3, 0.05, hd);
    switch (style) {
      case "long":
        M(G.box, hm, 0, -0.12, -0.21, 0.42, 0.56, 0.06, hd);
        M(G.box, hm, -0.2, -0.02, -0.06, 0.05, 0.4, 0.28, hd);
        M(G.box, hm, 0.2, -0.02, -0.06, 0.05, 0.4, 0.28, hd);
        break;
      case "bun":
        M(G.sph, hm, 0, 0.2, -0.24, 0.12, 0.12, 0.12, hd);
        break;
      case "ponytail":
        rot(M(G.box, hm, 0, -0.12, -0.27, 0.1, 0.38, 0.1, hd), 0.35, 0, 0);
        break;
      case "spiky":
        for (let i = 0; i < 4; i++) rot(M(G.coneLo, hm, -0.14 + i * 0.095, 0.3, -0.04 - i % 2 * 0.08, 0.07, 0.2, 0.07, hd), -0.3, 0, (i - 1.5) * 0.25);
        break;
      case "mohawk":
        M(G.box, hm, 0, 0.3, -0.02, 0.08, 0.18, 0.44, hd);
        break;
    }
  }
  function addBeard(h, type, hex) {
    const bm = mat(hex), hd = h.head;
    if (type === "short") {
      M(G.box, bm, 0, -0.16, 0.19, 0.38, 0.12, 0.05, hd);
      M(G.box, bm, 0, -0.09, 0.215, 0.2, 0.04, 0.03, hd, false);
    } else if (type === "long") {
      M(G.box, bm, 0, -0.27, 0.18, 0.34, 0.34, 0.08, hd);
      M(G.box, bm, 0, -0.09, 0.215, 0.22, 0.05, 0.03, hd, false);
    } else if (type === "mustache") M(G.box, bm, 0, -0.09, 0.215, 0.24, 0.05, 0.03, hd, false);
  }
  function addHat(h, hat, hex, plume) {
    const hd = h.head;
    switch (hat) {
      case "hood": {
        const hm = mat(hex);
        M(G.cone, hm, 0, 0.24, -0.05, 0.28, 0.5, 0.29, hd);
        M(G.box, hm, 0, 0, -0.21, 0.43, 0.42, 0.06, hd);
        M(G.box, hm, -0.205, -0.02, -0.04, 0.04, 0.4, 0.32, hd);
        M(G.box, hm, 0.205, -0.02, -0.04, 0.04, 0.4, 0.32, hd);
        break;
      }
      case "wizard": {
        const hm = mat(hex);
        M(G.cyl, hm, 0, 0.22, 0, 0.44, 0.04, 0.44, hd);
        rot(M(G.cone, hm, 0, 0.57, -0.04, 0.25, 0.7, 0.25, hd), -0.2, 0, 0);
        M(G.cyl, mat(14857020, { metalness: 0.7, roughness: 0.35 }), 0, 0.27, 0, 0.255, 0.06, 0.255, hd);
        break;
      }
      case "helmet": {
        const hm = mat(hex, { metalness: 0.85, roughness: 0.35 });
        M(G.box, hm, 0, 0.17, 0, 0.45, 0.2, 0.45, hd);
        M(G.box, hm, 0, 0, 0.215, 0.06, 0.2, 0.04, hd, false);
        if (plume !== void 0) M(G.box, mat(plume), 0, 0.33, -0.04, 0.07, 0.16, 0.34, hd);
        break;
      }
      case "straw": {
        const hm = mat(hex);
        M(G.cyl, hm, 0, 0.22, 0, 0.42, 0.04, 0.42, hd);
        M(G.cyl, hm, 0, 0.32, 0, 0.24, 0.18, 0.24, hd);
        M(G.cyl, mat(8010274), 0, 0.27, 0, 0.245, 0.05, 0.245, hd);
        break;
      }
      case "crown": {
        const gm = mat(14857020, { metalness: 0.9, roughness: 0.3 });
        M(G.cyl, gm, 0, 0.27, 0, 0.22, 0.1, 0.22, hd);
        for (let i = 0; i < 5; i++) {
          const a = i / 5 * Math.PI * 2;
          M(G.coneLo, gm, Math.sin(a) * 0.19, 0.38, Math.cos(a) * 0.19, 0.05, 0.14, 0.05, hd);
        }
        M(G.oct, mat(13642298, { emissive: 8392736, emissiveIntensity: 0.8, roughness: 0.2 }), 0, 0.27, 0.225, 0.05, 0.06, 0.03, hd, false);
        break;
      }
      case "cap":
        rot(M(G.sph, mat(hex), 0.02, 0.22, -0.02, 0.25, 0.09, 0.25, hd), 0, 0, -0.15);
        break;
    }
  }
  function addCape(h, hex) {
    const cp = Grp(h.body, 0, 1.56, -0.19);
    M(G.box, mat(hex), 0, -0.5, -0.01, 0.56, 1, 0.04, cp);
    h.cape = cp;
  }
  function animBiped(h, dt, st, s, style, rate, fallFwd) {
    const amt = clamp(st.spd / 6.5, 0, 1.3);
    if (amt > 0.03) st.ph += dt * (4.5 + st.spd * 0.8) * (rate || 1);
    const sn = Math.sin(st.ph), t = st.t, idle = 1 - clamp(amt * 4, 0, 1);
    h.legL.rotation.x = sn * 0.75 * amt;
    h.legR.rotation.x = -sn * 0.75 * amt;
    h.armL.rotation.set(-sn * 0.55 * amt, 0, -0.07 * idle - Math.sin(t * 1.7) * 0.02 * idle);
    h.armR.rotation.set(sn * 0.55 * amt, 0, 0.07 * idle + Math.sin(t * 1.7) * 0.02 * idle);
    h.body.position.y = Math.abs(Math.cos(st.ph)) * 0.06 * amt + Math.sin(t * 2.2) * 0.01 * idle;
    h.body.rotation.set(amt * 0.07, 0, 0);
    h.head.rotation.set(0, Math.sin(t * 0.6) * 0.18 * idle, 0);
    if (h.cape) h.cape.rotation.x = 0.06 + amt * 0.45 + Math.sin(t * 3 + st.ph) * 0.04;
    const p = st.atk;
    if (p > 0) {
      switch (style) {
        case "slash":
          h.armR.rotation.x += kf(p, -2.6, 0.2);
          h.armR.rotation.z += kf(p, -0.5, 0.7);
          h.body.rotation.y = kf(p, 0.35, -0.45);
          break;
        case "chop":
          h.armR.rotation.x += kf(p, -2.9, -0.4);
          h.body.rotation.x += kf(p, -0.12, 0.22);
          break;
        case "thrust":
          h.armR.rotation.x += kf(p, -0.7, -1.6);
          h.body.rotation.y = kf(p, 0.3, -0.25);
          h.body.position.z = kf(p, -0.05, 0.15);
          break;
        case "bow": {
          const hold = p < 0.75 ? clamp(p / 0.15, 0, 1) : 1 - (p - 0.75) / 0.25;
          h.armR.rotation.set(-1.5 * hold, 0, 0);
          h.armL.rotation.set(-1.4 * hold, 0, 0.3 * hold * (p < 0.5 ? 1 : 0.2));
          h.body.rotation.y = -0.15 * hold;
          break;
        }
        case "cast":
          h.armR.rotation.x += kf(p, -2.9, -1.3);
          h.armL.rotation.x += kf(p, -0.9, -1.3);
          h.body.rotation.x += kf(p, -0.1, 0.1);
          break;
        case "slam":
          h.armR.rotation.x += kf(p, -3, -0.7);
          h.armL.rotation.x += kf(p, -3, -0.7);
          h.body.rotation.x += kf(p, -0.2, 0.35);
          break;
        case "punch":
          h.armR.rotation.x += kf(p, -0.4, -1.55);
          h.armL.rotation.x += kf(p, 0.3, 0.1);
          h.body.rotation.y = kf(p, 0.4, -0.35);
          break;
      }
    }
    const hf = s.hurtFlash || 0;
    if (hf > 0) h.body.rotation.x -= 0.2 * clamp(hf / 0.12, 0, 1);
    const d = st.dk;
    if (d > 2e-3) {
      h.body.rotation.x = lerp(h.body.rotation.x, fallFwd ? 1.42 : -1.45, d);
      h.body.position.y = lerp(h.body.position.y, fallFwd ? 0.2 : 0.12, d);
      h.legL.rotation.x *= 1 - d;
      h.legR.rotation.x = lerp(h.legR.rotation.x, 0.15, d);
      h.armL.rotation.x = lerp(h.armL.rotation.x, -0.3, d);
      h.armL.rotation.z = lerp(h.armL.rotation.z, -1, d);
      h.armR.rotation.x = lerp(h.armR.rotation.x, -0.3, d);
      h.armR.rotation.z = lerp(h.armR.rotation.z, 1, d);
      h.head.rotation.y = lerp(h.head.rotation.y, 0.5, d);
    }
  }
  function buildHuman(root, o) {
    const h = humanRig(root, o);
    const shirtHex = col(o.shirt, 3894949);
    if (o.robe) {
      const rc = o.robe === true ? shirtHex : col(o.robe, shirtHex);
      M(G.frus, mat(rc), 0, 0.5, 0, 0.43, 0.84, 0.43, h.body);
    }
    if (o.apron) M(G.box, mat(col(o.apron, 3878693)), 0, 1.03, 0.185, 0.5, 0.82, 0.03, h.body);
    if (o.hair !== void 0 && o.hair !== null) addHair(h, o.hairStyle || "short", col(o.hair, 3811866));
    if (o.beard && o.beard !== "none") addBeard(h, o.beard, col(o.beardColor, col(o.hair, 5917242)));
    if (o.hat && o.hat !== "none") {
      const dflt = o.hat === "straw" ? PAL.straw : o.hat === "helmet" ? 10396843 : o.hat === "wizard" ? 2696298 : 4864602;
      addHat(h, o.hat, col(o.hatColor, dflt), o.plume !== void 0 ? col(o.plume, 11020319) : void 0);
    }
    if (o.cape) addCape(h, col(o.cape, 6954520));
    if (o.held) h.hand.add(buildTool(o.held, o.heldTier || 0));
    return h;
  }
  function heldStyle(tool) {
    switch (tool) {
      case "sword":
        return "slash";
      case "bow":
        return "bow";
      case "staff":
      case "book":
      case "lantern":
        return "cast";
      case "axe":
      case "pickaxe":
      case "hammer":
        return "chop";
      case "rod":
      case "grapple":
        return "cast";
      default:
        return "punch";
    }
  }
  def("human", (root, o) => {
    const h = buildHuman(root, o);
    const style = o.attackStyle || heldStyle(o.held);
    return {
      parts: h,
      anim(dt, s, st) {
        animBiped(h, dt, st, s, style);
      }
    };
  }, {
    cat: "humanoid",
    atkDur: 0.7,
    defaults: { skin: "tan", hair: 3811866, hairStyle: "short", shirt: 3894949, pants: 3878950, hat: "none", beard: "none" },
    doc: "Generic NPC. Options: skin, hair, hairStyle, shirt, sleeve, pants, boots, belt, eye, hat, hatColor, plume, beard, beardColor, cape, apron, robe, build, height, held, heldTier, attackStyle",
    partsDoc: ["body", "legL", "legR", "armL", "armR", "torso", "head", "hand", "handL", "cape?"]
  });
  var CLS = {
    krijger: { shirt: 8006436, pants: 3421242, tool: "sword" },
    boogschutter: { shirt: 3103286, pants: 4864552, tool: "bow" },
    magier: { shirt: 3485822, pants: 2565203, tool: "staff" }
  };
  def("hero", (root, o) => {
    const cls = CLS[o.cls || "krijger"] ? o.cls || "krijger" : "krijger";
    const C = CLS[cls];
    const h = buildHuman(root, { shirt: C.shirt, pants: C.pants, hair: o.hair !== void 0 ? o.hair : 2759698, hairStyle: o.hairStyle || "short", skin: o.skin || "tan" });
    const tierMeshes = [];
    const trimMeshes = [];
    const armorOnly = [];
    const leatherOnly = [];
    const TM = (me) => {
      tierMeshes.push(me);
      return me;
    };
    const TR = (me) => {
      trimMeshes.push(me);
      return me;
    };
    const t0 = tierMat(0);
    const leather = mat(5913122);
    if (cls === "krijger") {
      leatherOnly.push(M(G.box, leather, 0, 1.25, 0, 0.64, 0.5, 0.38, h.body));
      armorOnly.push(TM(M(G.box, t0, 0, 1.28, 0, 0.66, 0.52, 0.4, h.body)));
      armorOnly.push(TR(M(G.box, t0, 0, 1.28, 0.205, 0.12, 0.4, 0.02, h.body, false)));
      for (const A of [h.armL, h.armR]) armorOnly.push(TM(M(G.box, t0, 0, -0.04, 0, 0.27, 0.18, 0.28, A)));
      TM(M(G.box, t0, 0, 0.17, 0, 0.45, 0.2, 0.45, h.head));
      TM(M(G.box, t0, 0, 0, 0.215, 0.06, 0.2, 0.04, h.head, false));
      TR(M(G.box, t0, 0, 0.33, -0.04, 0.07, 0.16, 0.32, h.head));
      M(G.box, mat(6954520), 0, 1.08, -0.2, 0.56, 0.98, 0.04, h.body);
      const sh = Grp(h.armL, -0.12, -0.38, 0.02);
      sh.rotation.set(0, -Math.PI / 2, 0);
      rot(TM(M(G.cyl, t0, 0, 0, 0, 0.3, 0.05, 0.3, sh)), Math.PI / 2, 0, 0);
      rot(TR(M(G.cyl, t0, 0, 0, 0.03, 0.09, 0.04, 0.09, sh)), Math.PI / 2, 0, 0);
    } else if (cls === "boogschutter") {
      const hm = mat(2377514);
      M(G.cone, hm, 0, 0.24, -0.05, 0.28, 0.5, 0.29, h.head);
      M(G.box, hm, 0, 0, -0.21, 0.43, 0.42, 0.06, h.head);
      M(G.box, hm, -0.205, -0.02, -0.04, 0.04, 0.4, 0.32, h.head);
      M(G.box, hm, 0.205, -0.02, -0.04, 0.04, 0.4, 0.32, h.head);
      rot(M(G.box, leather, 0, 1.22, 0, 0.62, 0.08, 0.37, h.body), 0, 0, 0.7);
      const qv = Grp(h.body, 0.14, 1.3, -0.25);
      qv.rotation.z = 0.35;
      M(G.cyl, mat(5913122), 0, 0, 0, 0.09, 0.62, 0.09, qv);
      M(G.box, mat(14209216), 0, 0.36, 0, 0.1, 0.1, 0.06, qv);
      for (const A of [h.armL, h.armR]) TM(M(G.box, t0, 0, -0.42, 0, 0.21, 0.16, 0.23, A));
      armorOnly.push(TM(M(G.box, t0, -0.14, 1.34, 0.18, 0.24, 0.3, 0.04, h.body)));
      armorOnly.push(TM(M(G.box, t0, 0, -0.04, 0, 0.25, 0.16, 0.26, h.armL)));
    } else {
      const hm = mat(2696298);
      M(G.cyl, hm, 0, 0.22, 0, 0.44, 0.04, 0.44, h.head);
      rot(M(G.cone, hm, 0, 0.57, -0.04, 0.25, 0.7, 0.25, h.head), -0.2, 0, 0);
      TR(M(G.cyl, t0, 0, 0.27, 0, 0.255, 0.06, 0.255, h.head));
      M(G.frus, mat(C.shirt), 0, 0.5, 0, 0.43, 0.84, 0.43, h.body);
      TR(M(G.cyl, t0, 0, 0.1, 0, 0.44, 0.05, 0.44, h.body));
      armorOnly.push(TM(M(G.box, t0, 0, 1.5, 0, 0.7, 0.1, 0.4, h.body)));
      TR(M(G.oct, t0, 0, 0.88, 0.19, 0.06, 0.06, 0.03, h.body, false));
    }
    const tools = {};
    let curTool = null, curTier = -1, curArmor = -1;
    let style = heldStyle(C.tool);
    return {
      parts: Object.assign({ tools }, h),
      api(m) {
        m.setGear = function(tier, tool, armor) {
          tier = clamp(tier | 0, 0, 5);
          armor = armor === void 0 ? tier : clamp(armor | 0, 0, 5);
          const want = tool === void 0 ? C.tool : tool;
          if (want && !tools[want]) {
            tools[want] = buildTool(want, tier);
            tools[want].visible = false;
            h.hand.add(tools[want]);
            m.refresh();
          }
          for (const k in tools) tools[k].visible = k === want;
          if (tier !== curTier) {
            for (const k in tools) {
              const tg = tools[k];
              tg.tierMeshes.forEach((me) => setBase(me, tierMat(tier)));
              if (tg.orb) setBase(tg.orb, orbMat(tier));
            }
            curTier = tier;
          }
          if (armor !== curArmor) {
            tierMeshes.forEach((me) => setBase(me, tierMat(armor)));
            trimMeshes.forEach((me) => setBase(me, trimMat(armor)));
            armorOnly.forEach((x) => x.visible = armor >= 1);
            leatherOnly.forEach((x) => x.visible = armor < 1);
            curArmor = armor;
          }
          curTool = want;
          style = heldStyle(want);
          if (m.parts) m.parts.tool = want ? tools[want] : null;
          m._tint = null;
        };
        m.getGear = () => ({ tier: curTier, armor: curArmor, tool: curTool });
        m.setGear(o.tier || 0, o.tool === void 0 ? C.tool : o.tool, o.armor);
      },
      anim(dt, s, st) {
        animBiped(h, dt, st, s, style);
      }
    };
  }, {
    cat: "humanoid",
    atkDur: 0.6,
    defaults: { cls: "krijger", tier: 0 },
    doc: "Player hero. Options: cls (krijger|boogschutter|magier), tier 0-5, armor 0-5, tool, skin, hair, hairStyle. API: model.setGear(tier, tool?, armor?), model.getGear()",
    partsDoc: ["body", "legL", "legR", "armL", "armR", "head", "hand", "handL", "cape?", "tools", "tool"]
  });

  // src/creatures.ts
  var THREE3 = __toESM(require_three(), 1);
  var EYE = mat(922639, { roughness: 0.25 });
  var glow = (hex, i = 1.8) => mat(hex, { emissive: hex, emissiveIntensity: i });
  def("slime", (root, o, C) => {
    const r = o.size, b = Grp(root);
    const bm = C.uniq(mat(col(o.color, 5620831), { roughness: 0.12, metalness: 0.05, opacity: 0.86 }));
    const body = M(G.sph, bm, 0, r * 0.85, 0, r, r * 0.85, r, b);
    M(G.sph, mat(col(o.core, 3115578), { roughness: 0.4 }), 0, r * 0.7, 0, r * 0.45, r * 0.4, r * 0.45, b, false);
    M(G.sphLo, mat(16777215, { roughness: 0.1, emissive: 16777215, emissiveIntensity: 0.4 }), -r * 0.38, r * 1.3, r * 0.42, r * 0.14, r * 0.09, r * 0.12, b, false);
    const eyes = [M(G.sph, EYE, -r * 0.32, r * 1, r * 0.8, r * 0.11, r * 0.16, r * 0.08, b, false), M(G.sph, EYE, r * 0.32, r * 1, r * 0.8, r * 0.11, r * 0.16, r * 0.08, b, false)];
    return {
      parts: { body, eyes, group: b },
      anim(dt, s, st) {
        const amt = clamp(st.spd / 2.5, 0, 1.2);
        st.ph += dt * (2 + st.spd * 2.2);
        const hop = amt > 0.05 ? Math.abs(Math.sin(st.ph)) : 0;
        let q = 1 + 0.12 * Math.sin(st.t * 8) * (1 - amt * 0.5) - (hop < 0.25 ? (0.25 - hop) * 0.6 * amt : 0);
        const p = st.atk;
        b.position.set(0, hop * r * 0.4 * amt, kf(p, -0.15, 0.6) * r);
        let sz = 1 + kf(p, -0.15, 0.45);
        q = lerp(q, 1.55, st.dk);
        b.scale.set(q, lerp(1 / q, 0.15, st.dk), q * sz);
        bm.opacity = 0.86 - st.dk * 0.4;
      }
    };
  }, { cat: "creature", atkDur: 0.7, defaults: { size: 0.625 }, doc: "Options: color, core, size (radius, 0.625 = game slime)" });
  def("bat", (root, o) => {
    const mid = Grp(root, 0, 1.5, 0);
    const fur = mat(col(o.color, 4008533)), wingM = mat(col(o.wing, 2759738), { side: THREE3.DoubleSide });
    M(G.sph, fur, 0, 0, 0, 0.26, 0.24, 0.3, mid);
    M(G.cone, fur, -0.12, 0.28, 0.05, 0.06, 0.16, 0.06, mid);
    M(G.cone, fur, 0.12, 0.28, 0.05, 0.06, 0.16, 0.06, mid);
    const em = glow(16765503);
    M(G.sph, em, -0.09, 0.06, 0.26, 0.04, 0.04, 0.03, mid, false);
    M(G.sph, em, 0.09, 0.06, 0.26, 0.04, 0.04, 0.03, mid, false);
    const fang = mat(16052448);
    rot(M(G.cone, fang, -0.05, -0.1, 0.25, 0.018, 0.07, 0.018, mid, false), Math.PI, 0, 0);
    rot(M(G.cone, fang, 0.05, -0.1, 0.25, 0.018, 0.07, 0.018, mid, false), Math.PI, 0, 0);
    const wL = Grp(mid, -0.15, 0, 0);
    wL.scale.x = -1;
    const wR = Grp(mid, 0.15, 0, 0);
    for (const w of [wL, wR]) {
      const m = new THREE3.Mesh(G.batWing, wingM);
      m.castShadow = true;
      w.add(m);
    }
    return {
      parts: { mid, wingL: wL, wingR: wR },
      anim(dt, s, st) {
        const p = st.atk, d = st.dk;
        mid.position.set(0, lerp(1.5 + Math.sin(st.t * 3) * 0.2 + kf(p, 0.3, -0.7), 0.25, d), kf(p, -0.3, 0.9));
        mid.rotation.set(kf(p, -0.3, 0.6) + clamp(st.spd / 6, 0, 0.3), 0, d * 0.5);
        const f = (1 - d) * Math.sin(st.t * 22) * 0.75 + d * 0.1;
        wL.rotation.z = f;
        wR.rotation.z = -f;
      }
    };
  }, { cat: "creature", atkDur: 0.6, doc: "Options: color, wing" });
  function skeleton(root, o, archer) {
    const bone = mat(col(o.color, 15131087), { roughness: 0.7 }), dark = mat(2762274);
    const body = Grp(root);
    const legL = Grp(body, -0.13, 0.86, 0), legR = Grp(body, 0.13, 0.86, 0);
    for (const L of [legL, legR]) {
      M(G.cylLo, bone, 0, -0.38, 0, 0.055, 0.76, 0.055, L);
      M(G.box, bone, 0, -0.81, 0.05, 0.13, 0.1, 0.24, L);
    }
    M(G.box, bone, 0, 0.9, 0, 0.34, 0.12, 0.2, body);
    M(G.cylLo, bone, 0, 1.2, -0.04, 0.05, 0.62, 0.05, body);
    for (let i = 0; i < 3; i++) M(G.box, bone, 0, 1.43 - i * 0.14, 0, 0.46 - i * 0.05, 0.06, 0.28, body);
    M(G.box, bone, 0, 1.53, 0, 0.62, 0.07, 0.12, body);
    const head = Grp(body, 0, 1.79, 0);
    M(G.box, bone, 0, 0.04, 0, 0.34, 0.32, 0.34, head);
    const jaw = Grp(head, 0, -0.12, -0.05);
    M(G.box, bone, 0, -0.04, 0.07, 0.26, 0.09, 0.26, jaw);
    const em = glow(col(o.eyes, 16730666), 2.2);
    for (const x of [-0.08, 0.08]) {
      M(G.box, dark, x, 0.05, 0.171, 0.09, 0.09, 0.01, head, false);
      M(G.sphLo, em, x, 0.05, 0.172, 0.03, 0.03, 0.01, head, false);
    }
    const armL = Grp(body, -0.36, 1.52, 0), armR = Grp(body, 0.36, 1.52, 0);
    for (const A of [armL, armR]) {
      M(G.cylLo, bone, 0, -0.28, 0, 0.045, 0.56, 0.045, A);
      M(G.box, bone, 0, -0.59, 0, 0.1, 0.12, 0.1, A);
    }
    const hand = Grp(armR, 0, -0.6, 0.02), handL = Grp(armL, 0, -0.6, 0.02);
    const rig = { body, legL, legR, armL, armR, head, hand, handL, torso: null };
    const rust = mat(9075306, { metalness: 0.6, roughness: 0.6 });
    if (!archer) {
      const sw = Grp(hand);
      M(G.cyl, dark, 0, -0.02, 0, 0.03, 0.2, 0.03, sw);
      M(G.box, rust, 0, -0.13, 0, 0.24, 0.05, 0.07, sw);
      M(G.box, rust, 0, -0.58, 0, 0.09, 0.84, 0.025, sw);
      const sh = Grp(armL, -0.1, -0.35, 0.02);
      sh.rotation.y = -Math.PI / 2;
      rot(M(G.cyl8, mat(6965804), 0, 0, 0, 0.28, 0.05, 0.28, sh), Math.PI / 2, 0, 0);
      rot(M(G.cyl8, rust, 0, 0, 0.03, 0.08, 0.04, 0.08, sh), Math.PI / 2, 0, 0);
      if (o.helmet !== false) {
        M(G.hemi, rust, 0, 0.16, 0, 0.21, 0.16, 0.21, head);
        rot(M(G.cone, bone, -0.2, 0.26, 0, 0.04, 0.16, 0.04, head), 0, 0, 0.6);
        rot(M(G.cone, bone, 0.2, 0.26, 0, 0.04, 0.16, 0.04, head), 0, 0, -0.6);
      }
    } else {
      hand.add(buildTool("bow", 0));
      const hm = mat(col(o.hood, 4866642));
      M(G.cone, hm, 0, 0.26, -0.05, 0.27, 0.46, 0.28, head);
      M(G.box, hm, 0, 0.02, -0.2, 0.4, 0.4, 0.06, head);
      const qv = Grp(body, 0.12, 1.3, -0.22);
      qv.rotation.z = 0.35;
      M(G.cyl8, mat(5913122), 0, 0, 0, 0.08, 0.56, 0.08, qv);
      M(G.box, mat(11024938), 0, 0.33, 0, 0.1, 0.1, 0.06, qv);
      M(G.box, hm, 0, 0.72, 0.06, 0.3, 0.3, 0.04, body);
    }
    return { rig, jaw };
  }
  for (const archer of [false, true]) def(archer ? "skeletonArcher" : "skeleton", (root, o) => {
    const { rig, jaw } = skeleton(root, o, archer);
    return {
      parts: Object.assign({ jaw }, rig),
      anim(dt, s, st) {
        animBiped(rig, dt, st, s, archer ? "bow" : "slash", 1.1);
        jaw.rotation.x = 0.06 + (st.atk > 0 ? Math.abs(Math.sin(st.t * 18)) * 0.25 : Math.max(0, Math.sin(st.t * 1.3)) * 0.08) + st.dk * 0.4;
        if (st.dk > 0) rig.head.rotation.z = st.dk * 0.6;
      }
    };
  }, { cat: "creature", atkDur: archer ? 1 : 0.7, doc: archer ? "Options: color, eyes, hood" : "Options: color, eyes, helmet(bool)" });
  def("wolf", (root, o) => {
    const fur = mat(col(o.color, 8026752), { flatShading: true, roughness: 0.9 }), dark = mat(col(o.mane, 5592412), { flatShading: true, roughness: 0.9 });
    const belly = mat(col(o.belly, 13156528), { roughness: 0.9 });
    const s = o.size || 1;
    const b = Grp(root);
    b.scale.setScalar(s);
    const torso = Grp(b);
    M(G.box, fur, 0, 0.78, 0.22, 0.54, 0.54, 0.62, torso);
    M(G.box, fur, 0, 0.74, -0.32, 0.46, 0.46, 0.6, torso);
    M(G.box, belly, 0, 0.56, 0.05, 0.4, 0.14, 0.8, torso);
    rot(M(G.ico, dark, 0, 0.98, 0.34, 0.36, 0.26, 0.34, torso), 0.3, 0, 0);
    const head = Grp(b, 0, 0.98, 0.58);
    M(G.box, fur, 0, 0, 0.12, 0.38, 0.34, 0.38, head);
    M(G.box, belly, 0, -0.07, 0.42, 0.2, 0.15, 0.3, head);
    M(G.sphLo, mat(1118481), 0, -0.02, 0.58, 0.045, 0.04, 0.04, head, false);
    M(G.coneLo, dark, -0.12, 0.24, 0.04, 0.07, 0.2, 0.06, head);
    M(G.coneLo, dark, 0.12, 0.24, 0.04, 0.07, 0.2, 0.06, head);
    const em = glow(col(o.eyes, 16760896), 2);
    M(G.box, em, -0.1, 0.05, 0.31, 0.06, 0.035, 0.02, head, false);
    M(G.box, em, 0.1, 0.05, 0.31, 0.06, 0.035, 0.02, head, false);
    const jaw = Grp(head, 0, -0.14, 0.28);
    M(G.box, belly, 0, -0.02, 0.12, 0.17, 0.06, 0.26, jaw);
    const legs = [];
    for (const [x, y, z] of [[-0.17, 0.62, 0.36], [0.17, 0.62, 0.36], [-0.15, 0.6, -0.45], [0.15, 0.6, -0.45]]) {
      const L = Grp(b, x, y, z);
      legs.push(L);
      M(G.box, fur, 0, -(y - 0.04) / 2, 0, 0.13, y - 0.04, 0.15, L);
      M(G.box, dark, 0, -y + 0.03, 0.03, 0.15, 0.06, 0.19, L);
    }
    const tail = Grp(b, 0, 0.86, -0.6);
    rot(M(G.cone, dark, 0, 0.3, 0, 0.11, 0.6, 0.11, tail), 0, 0, 0);
    tail.rotation.x = -2.1;
    return {
      parts: { body: b, head, jaw, tail, legs },
      anim(dt, sx, st) {
        const amt = clamp(st.spd / 6, 0, 1.3);
        if (amt > 0.03) st.ph += dt * (3 + st.spd * 1.1);
        const sn = Math.sin(st.ph), t = st.t, p = st.atk, d = st.dk, idle = 1 - clamp(amt * 3, 0, 1);
        legs[0].rotation.x = sn * 0.7 * amt;
        legs[3].rotation.x = sn * 0.7 * amt;
        legs[1].rotation.x = -sn * 0.7 * amt;
        legs[2].rotation.x = -sn * 0.7 * amt;
        torso.position.y = Math.abs(Math.cos(st.ph)) * 0.05 * amt + Math.sin(t * 2.4) * 8e-3 * idle;
        head.rotation.set(Math.sin(st.ph * 2) * 0.05 * amt + kf(p, -0.35, 0.3), Math.sin(t * 0.5) * 0.25 * idle, 0);
        jaw.rotation.x = kf(p, 0.7, 0.05) + d * 0.3;
        tail.rotation.set(-2.1 + amt * 0.4, Math.sin(t * (4 + amt * 4)) * 0.35, 0);
        b.position.set(0, 0.3 * s * d, kf(p, -0.2, 0.7) * s);
        b.rotation.set(kf(p, 0.12, -0.1), 0, 1.5 * d);
        if (d > 0) for (const L of legs) L.rotation.x *= 1 - d;
      }
    };
  }, { cat: "creature", atkDur: 0.65, doc: "Options: color, mane, belly, eyes, size (1 = ~1.5 long). Snow wolf: {color:0xe8eef2, mane:0xc8d4dc}; dire: {color:0x3a3638, eyes:0xff3a2a, size:1.3}" });
  def("spider", (root, o) => {
    const c = mat(col(o.color, 3025462), { flatShading: true, roughness: 0.6 }), legM = mat(col(o.legs, 4077638), { flatShading: true });
    const s = o.size || 1, b = Grp(root);
    b.scale.setScalar(s);
    const ab = M(G.ico, c, 0, 0.78, -0.62, 0.62, 0.5, 0.72, b);
    M(G.oct, glow(col(o.mark, 12593706), 0.8), 0, 1.24, -0.6, 0.12, 0.06, 0.2, b, false);
    M(G.sph, c, 0, 0.62, 0.15, 0.38, 0.3, 0.42, b);
    const em = glow(16724016, 2.2);
    for (const [x, y, sz] of [[-0.09, 0.74, 0.05], [0.09, 0.74, 0.05], [-0.18, 0.7, 0.035], [0.18, 0.7, 0.035]]) M(G.sphLo, em, x, y, 0.5, sz, sz, sz, b, false);
    const fangs = [rot(M(G.cone, mat(14209208), -0.08, 0.42, 0.52, 0.035, 0.16, 0.035, b), Math.PI - 0.3, 0, 0), rot(M(G.cone, mat(14209208), 0.08, 0.42, 0.52, 0.035, 0.16, 0.035, b), Math.PI - 0.3, 0, 0)];
    const legs = [];
    const ang = [-0.75, -0.25, 0.25, 0.7];
    for (let side = 0; side < 2; side++) for (let i = 0; i < 4; i++) {
      const L = Grp(b, side ? -0.24 : 0.24, 0.62, 0.33 - i * 0.18);
      L.rotation.y = side ? Math.PI - ang[i] : ang[i];
      seg(L, G.cylLo, legM, 0, 0, 0, 0.55, 0.38, 0, 0.05);
      seg(L, G.coneLo, legM, 0.55, 0.38, 0, 0.98, -0.62, 0, 0.05);
      L.base = L.rotation.y;
      L.k = (i + side) % 2;
      legs.push(L);
    }
    return {
      parts: { body: b, abdomen: ab, legs, fangs },
      anim(dt, sx, st) {
        const amt = clamp(st.spd / 4, 0, 1.3);
        if (amt > 0.03) st.ph += dt * (5 + st.spd * 2);
        const p = st.atk, d = st.dk;
        for (let i = 0; i < 8; i++) {
          const L = legs[i], ph = st.ph + (L.k ? Math.PI : 0);
          L.rotation.y = L.base + Math.sin(ph) * 0.3 * amt;
          L.rotation.z = Math.max(0, Math.cos(ph)) * 0.25 * amt + Math.sin(st.t * 2 + i) * 0.02 + (i % 4 === 0 ? kf(p, 0.8, 0.2) : 0) + d * 0.9;
        }
        b.position.y = -0.38 * s * d + Math.abs(Math.sin(st.ph * 2)) * 0.03 * amt;
        b.position.z = kf(p, -0.1, 0.4) * s;
        b.rotation.x = kf(p, -0.4, 0.15);
        ab.rotation.x = Math.sin(st.t * 1.5) * 0.05;
      }
    };
  }, { cat: "creature", atkDur: 0.8, doc: "Options: color, legs, mark, size (1 = ~2 wide). Crystal-cave: {color:0x4a3a6a, mark:0x9a6aff}" });
  def("wisp", (root, o, C) => {
    const c = col(o.color, 8050943);
    const f = Grp(root, 0, 1.2, 0);
    const core = M(G.sph, mat(col(o.core, 15268863), { emissive: c, emissiveIntensity: 3 }), 0, 0, 0, 0.17, 0.17, 0.17, f, false);
    const gm = C.uniq(mat(c, { emissive: c, emissiveIntensity: 1.6, opacity: 0.38, depthWrite: false }));
    const glowM = M(G.sph, gm, 0, 0, 0, 0.4, 0.4, 0.4, f, false);
    const tail = rot(M(G.cone, gm, 0, -0.42, -0.05, 0.26, 0.6, 0.26, f, false), Math.PI + 0.25, 0, 0);
    M(G.sphLo, EYE, -0.1, 0.06, 0.37, 0.04, 0.06, 0.03, f, false);
    M(G.sphLo, EYE, 0.1, 0.06, 0.37, 0.04, 0.06, 0.03, f, false);
    const motes = [];
    for (let i = 0; i < 3; i++) motes.push(M(G.sphLo, mat(c, { emissive: c, emissiveIntensity: 2.5 }), 0, 0, 0, 0.05, 0.05, 0.05, f, false));
    const light = C.light(f, c, 1.5, 7, 0, 0, 0);
    return {
      parts: { float: f, core, glow: glowM, tail, motes, light },
      anim(dt, s, st) {
        const p = st.atk, d = st.dk, t = st.t;
        f.position.y = lerp(1.2 + Math.sin(t * 2.2) * 0.15, 0.3, d);
        f.rotation.x = clamp(st.spd / 6, 0, 0.4);
        const fl = 1 + Math.sin(t * 7) * 0.06 + kf(p, -0.2, 0.7);
        glowM.scale.setScalar(0.4 * fl * (1 - d * 0.7));
        core.scale.setScalar(0.17 * (1 - d * 0.6));
        tail.scale.set(0.26 * fl, 0.6 + Math.sin(t * 9) * 0.08, 0.26 * fl);
        for (let i = 0; i < 3; i++) {
          const a = t * 2.5 + i * TAU / 3, rr = 0.55 + kf(p, -0.2, 0.5);
          motes[i].position.set(Math.cos(a) * rr, Math.sin(t * 3 + i) * 0.2, Math.sin(a) * rr);
          motes[i].visible = d < 0.6;
        }
        gm.opacity = 0.38 * (1 - d * 0.8);
        if (light) light.visible = d < 0.8;
      }
    };
  }, { cat: "creature", atkDur: 0.7, doc: "Options: color (glow), core, light (adds a PointLight). Swamp: 0x9aff7a, cave: 0xc08aff" });
  def("mossGolem", (root, o) => {
    const st0 = mat(col(o.stone, 7236710), { flatShading: true, roughness: 0.95 }), moss = mat(col(o.moss, 6261300), { flatShading: true, roughness: 0.95 });
    const em = glow(col(o.eyes, 10289002), 2.4);
    const body = Grp(root);
    const legL = Grp(body, -0.4, 0.8, 0), legR = Grp(body, 0.4, 0.8, 0);
    for (const L of [legL, legR]) M(G.box, st0, 0, -0.4, 0, 0.44, 0.8, 0.5, L);
    M(G.box, st0, 0, 0.95, 0, 0.95, 0.4, 0.62, body);
    const torso = rot(M(G.dode, st0, 0, 1.6, 0, 0.82, 0.72, 0.62, body), 0.2, 0.3, 0);
    M(G.box, em, 0, 1.6, 0.56, 0.16, 0.16, 0.04, body, false);
    const head = Grp(body, 0, 2.2, 0.32);
    rot(M(G.dode, st0, 0, 0, 0, 0.34, 0.3, 0.3, head), 0, 0.4, 0);
    M(G.box, em, -0.11, 0.02, 0.27, 0.08, 0.05, 0.03, head, false);
    M(G.box, em, 0.11, 0.02, 0.27, 0.08, 0.05, 0.03, head, false);
    M(G.ico, moss, 0, 0.2, -0.05, 0.28, 0.12, 0.26, head);
    M(G.ico, moss, 0, 2.15, -0.2, 0.7, 0.22, 0.5, body);
    const arms = [];
    for (const sx of [-1, 1]) {
      const sh = M(G.dode, st0, sx * 0.88, 2, 0, 0.4, 0.38, 0.4, body);
      M(G.ico, moss, sx * 0.88, 2.3, 0, 0.32, 0.12, 0.32, body);
      M(G.sphLo, mat(sx < 0 ? 15900872 : 15919213), sx * 0.8, 2.42, 0.1, 0.07, 0.05, 0.07, body, false);
      const A = Grp(body, sx * 0.95, 1.95, 0);
      M(G.dode, st0, 0, -0.45, 0, 0.28, 0.42, 0.3, A);
      M(G.dode, st0, 0, -1.08, 0.05, 0.4, 0.38, 0.4, A);
      arms.push(A);
      void sh;
    }
    return {
      parts: { body, head, torso, leftArm: arms[0], rightArm: arms[1], legL, legR },
      anim(dt, s, st) {
        const amt = clamp(st.spd / 3, 0, 1.2);
        if (amt > 0.03) st.ph += dt * (2.5 + st.spd * 0.8);
        const sn = Math.sin(st.ph), p = st.atk, d = st.dk, t = st.t;
        legL.rotation.x = sn * 0.45 * amt;
        legR.rotation.x = -sn * 0.45 * amt;
        const sl = kf(p, -2.9, -0.4);
        arms[0].rotation.set(-sn * 0.35 * amt + sl, 0, -0.12);
        arms[1].rotation.set(sn * 0.35 * amt + sl, 0, 0.12);
        body.rotation.set(0.08 + kf(p, -0.2, 0.35) + d * 0.6, 0, Math.sin(st.ph) * 0.06 * amt);
        body.position.y = Math.abs(Math.cos(st.ph)) * 0.06 * amt + Math.sin(t * 1.3) * 0.015 - d * 0.5;
        head.rotation.set(d * 0.6, Math.sin(t * 0.4) * 0.2 * (1 - amt), 0);
        if (d > 0) {
          legL.rotation.x = lerp(legL.rotation.x, -1.2, d);
          legR.rotation.x = lerp(legR.rotation.x, -1, d);
          arms[0].rotation.x = lerp(arms[0].rotation.x, -0.5, d);
          arms[1].rotation.x = lerp(arms[1].rotation.x, -0.6, d);
        }
      }
    };
  }, { cat: "creature", atkDur: 1.1, doc: "Options: stone, moss, eyes. ~2.6 tall", partsDoc: ["body", "head", "torso", "leftArm", "rightArm", "legL", "legR"] });
  def("frogman", (root, o) => {
    const sk = mat(col(o.color, 6064698), { roughness: 0.5 }), bl = mat(col(o.belly, 13160586), { roughness: 0.6 }), dk = mat(3824166, { flatShading: true });
    const body = Grp(root);
    const legs = [];
    for (const sx of [-1, 1]) {
      const L = Grp(body, sx * 0.22, 0.55, 0);
      rot(M(G.box, sk, 0, -0.1, 0.1, 0.2, 0.36, 0.22, L), -0.7, 0, 0);
      M(G.box, sk, 0, -0.34, 0.02, 0.16, 0.32, 0.16, L);
      M(G.box, sk, 0, -0.52, 0.12, 0.28, 0.06, 0.38, L);
      legs.push(L);
    }
    const tor = Grp(body, 0, 0.95, 0);
    tor.rotation.x = 0.3;
    M(G.sph, sk, 0, 0, 0, 0.42, 0.44, 0.36, tor);
    M(G.sph, bl, 0, -0.04, 0.17, 0.32, 0.34, 0.22, tor);
    M(G.ico, dk, -0.15, 0.2, -0.28, 0.1, 0.08, 0.08, tor);
    M(G.ico, dk, 0.18, 0.05, -0.3, 0.08, 0.07, 0.07, tor);
    const head = Grp(body, 0, 1.36, 0.2);
    M(G.sph, sk, 0, 0, 0, 0.36, 0.24, 0.34, head);
    M(G.box, mat(2759194), 0, -0.06, 0.26, 0.46, 0.03, 0.1, head, false);
    for (const sx of [-1, 1]) {
      M(G.sph, mat(15788192, { roughness: 0.3 }), sx * 0.19, 0.16, 0.12, 0.11, 0.11, 0.11, head);
      M(G.sphLo, EYE, sx * 0.2, 0.17, 0.22, 0.05, 0.07, 0.03, head, false);
    }
    const tongue = Grp(head, 0, -0.07, 0.28);
    M(G.box, mat(14707322), 0, 0, 0.05, 0.08, 0.03, 0.1, tongue, false);
    const arms = [];
    for (const sx of [-1, 1]) {
      const A = Grp(body, sx * 0.4, 1.15, 0.05);
      M(G.box, sk, 0, -0.3, 0, 0.11, 0.58, 0.12, A);
      M(G.sph, sk, 0, -0.62, 0.02, 0.09, 0.07, 0.11, A);
      arms.push(A);
    }
    if (o.spear !== false) {
      const sp = Grp(arms[1], 0, -0.6, 0.02);
      M(G.cylLo, mat(PAL.wood), 0, 0.1, 0, 0.025, 1.7, 0.025, sp);
      M(G.tet, mat(9079440, { flatShading: true }), 0, 1.02, 0, 0.09, 0.18, 0.09, sp);
    }
    return {
      parts: { body, head, tongue, leftArm: arms[0], rightArm: arms[1], legs },
      anim(dt, s, st) {
        const amt = clamp(st.spd / 4, 0, 1.3);
        if (amt > 0.03) st.ph += dt * (4 + st.spd * 1.2);
        const sn = Math.sin(st.ph), t = st.t, p = st.atk, d = st.dk;
        legs[0].rotation.x = sn * 0.5 * amt;
        legs[1].rotation.x = -sn * 0.5 * amt;
        arms[0].rotation.set(-sn * 0.4 * amt, 0, -0.15);
        arms[1].rotation.set(sn * 0.4 * amt + kf(p, -0.6, -1.4), 0, 0.15);
        body.position.y = Math.abs(Math.sin(st.ph)) * 0.12 * amt + Math.sin(t * 3) * 0.015;
        head.rotation.set(Math.sin(t * 5) * 0.03, 0, 0);
        const tl = p > 0.3 && p < 0.75 ? Math.sin((p - 0.3) / 0.45 * Math.PI) : 0;
        tongue.scale.set(1, 1, 1 + tl * 11);
        body.rotation.x = lerp(0, -1.4, d);
        body.position.y += 0.15 * d;
      }
    };
  }, { cat: "creature", atkDur: 0.9, doc: "Options: color, belly, spear(bool). Attack = tongue lash + spear jab" });
  def("harpy", (root, o) => {
    const pl = mat(col(o.color, 6969994), { flatShading: true }), tip = mat(col(o.tips, 3813205), { flatShading: true }), beak = mat(14725184, { roughness: 0.5 });
    const f = Grp(root, 0, 1.8, 0);
    M(G.sph, pl, 0, 0, 0, 0.3, 0.3, 0.52, f);
    M(G.sph, mat(col(o.chest, 13154520)), 0, -0.06, 0.14, 0.22, 0.22, 0.32, f);
    const head = Grp(f, 0, 0.18, 0.48);
    M(G.sph, pl, 0, 0, 0, 0.2, 0.19, 0.22, head);
    rot(M(G.cone, beak, 0, -0.04, 0.26, 0.07, 0.2, 0.07, head), Math.PI / 2 + 0.3, 0, 0);
    const em = glow(16756768, 2);
    M(G.sphLo, em, -0.1, 0.05, 0.16, 0.035, 0.035, 0.03, head, false);
    M(G.sphLo, em, 0.1, 0.05, 0.16, 0.035, 0.035, 0.03, head, false);
    rot(M(G.coneLo, tip, 0, 0.16, -0.12, 0.05, 0.3, 0.05, head), -1, 0, 0);
    const wings = [], outer = [];
    for (const sx of [-1, 1]) {
      const W = Grp(f, sx * 0.22, 0.08, 0.02);
      M(G.box, pl, sx * 0.38, 0, 0, 0.76, 0.05, 0.48, W);
      const O = Grp(W, sx * 0.76, 0, 0);
      M(G.box, pl, sx * 0.3, 0, -0.04, 0.6, 0.04, 0.4, O);
      rot(M(G.box, tip, sx * 0.66, 0, -0.08, 0.36, 0.035, 0.16, O), 0, sx * 0.3, 0);
      rot(M(G.box, tip, sx * 0.5, 0, -0.26, 0.3, 0.035, 0.14, O), 0, sx * 0.7, 0);
      wings.push(W);
      outer.push(O);
    }
    const tail = Grp(f, 0, 0.02, -0.48);
    for (let i = -1; i <= 1; i++) rot(M(G.box, tip, i * 0.1, 0, -0.22, 0.12, 0.03, 0.44, tail), 0, i * 0.35, 0);
    const tal = [];
    for (const sx of [-1, 1]) {
      const T = Grp(f, sx * 0.12, -0.22, 0.05);
      M(G.cylLo, beak, 0, -0.15, 0, 0.025, 0.3, 0.025, T);
      M(G.coneLo, mat(2761760), 0, -0.32, 0.05, 0.04, 0.1, 0.04, T);
      tal.push(T);
    }
    return {
      parts: { float: f, head, wingL: wings[0], wingR: wings[1], tail, talons: tal },
      anim(dt, s, st) {
        const p = st.atk, d = st.dk, t = st.t, rate = 7 + clamp(st.spd, 0, 8) * 0.5;
        f.position.set(0, lerp(1.8 + Math.sin(t * rate) * 0.08 + kf(p, 0.4, -0.8), 0.32, d), kf(p, -0.4, 1));
        f.rotation.set(clamp(st.spd / 10, 0, 0.3) + kf(p, -0.5, 0.5), 0, d * 0.2);
        const fl = Math.sin(t * rate) * (1 - d);
        wings[0].rotation.z = fl * 0.7 + d * 0.15;
        wings[1].rotation.z = -fl * 0.7 - d * 0.15;
        outer[0].rotation.z = Math.sin(t * rate - 0.8) * 0.45 * (1 - d);
        outer[1].rotation.z = -outer[0].rotation.z;
        for (const T of tal) T.rotation.x = kf(p, 0.2, -1.2) - 0.3;
        tail.rotation.x = Math.sin(t * 2) * 0.1;
      }
    };
  }, { cat: "creature", atkDur: 0.9, doc: "Mountain storm harpy (bird). Options: color, tips, chest. Flies at y~1.8, dives on attack" });
  def("elemental", (root, o, C) => {
    const c = col(o.color, o.kind === "crystal" ? 12618495 : 9427199);
    const cm = C.uniq(mat(c, { emissive: c, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.1, flatShading: true, opacity: 0.88 }));
    const coreM = mat(16777215, { emissive: c, emissiveIntensity: 2.8 });
    const f = Grp(root, 0, 1.15, 0);
    const core = M(G.oct, coreM, 0, 0.1, 0, 0.2, 0.3, 0.2, f, false);
    const torso = M(G.oct, cm, 0, 0.1, 0, 0.46, 0.72, 0.4, f);
    const head = Grp(f, 0, 0.95, 0.02);
    M(G.oct, cm, 0, 0, 0, 0.22, 0.32, 0.22, head);
    M(G.box, coreM, -0.07, 0.02, 0.15, 0.06, 0.03, 0.03, head, false);
    M(G.box, coreM, 0.07, 0.02, 0.15, 0.06, 0.03, 0.03, head, false);
    const shards = [];
    for (const [x, y, z, rz] of [[-0.42, 0.55, 0, 0.6], [0.42, 0.55, 0, -0.6], [-0.2, 0.7, -0.25, 0.3], [0.22, 0.75, -0.22, -0.3]]) shards.push(rot(M(G.oct, cm, x, y, z, 0.12, 0.38, 0.12, f), 0, 0, rz));
    const hands = [];
    for (const sx of [-1, 1]) {
      const H = Grp(f, sx * 0.78, 0.15, 0.1);
      M(G.oct, cm, 0, 0, 0, 0.2, 0.28, 0.2, H);
      hands.push(H);
    }
    const orbit = [];
    for (let i = 0; i < 4; i++) orbit.push(M(G.oct, cm, 0, 0, 0, 0.07, 0.16, 0.07, f));
    const light = C.light(f, c, 1.2, 7, 0, 0.2, 0);
    return {
      parts: { float: f, core, torso, head, leftHand: hands[0], rightHand: hands[1], shards, orbit, light },
      anim(dt, s, st) {
        const p = st.atk, d = st.dk, t = st.t;
        f.position.y = lerp(1.15 + Math.sin(t * 1.8) * 0.1, 0, d);
        f.rotation.set(clamp(st.spd / 8, 0, 0.3), 0, 0);
        core.rotation.y = t * 2;
        head.rotation.y = Math.sin(t * 0.7) * 0.3;
        const k = kf(p, -0.5, 1);
        hands[0].position.set(lerp(-0.78, -0.25, Math.max(0, k)), 0.15 + Math.sin(t * 2.1) * 0.08 + kf(p, 0.5, 0), 0.1 + Math.max(0, k) * 0.7);
        hands[1].position.set(lerp(0.78, 0.25, Math.max(0, k)), 0.15 + Math.sin(t * 2.1 + 1) * 0.08 + kf(p, 0.5, 0), 0.1 + Math.max(0, k) * 0.7);
        for (let i = 0; i < 4; i++) {
          const a = t * 1.6 + i * TAU / 4, rr = 0.7 + d * 0.6;
          orbit[i].position.set(Math.cos(a) * rr, -0.6 + Math.sin(t * 2 + i) * 0.1 - d * 0.5 + 0.6 * d, Math.sin(a) * rr);
        }
        for (let i = 0; i < shards.length; i++) shards[i].position.y = [0.55, 0.55, 0.7, 0.75][i] - d * 0.8;
        setE0(cm, c, 0.35 + kf(p, 0.6, 1.2) + Math.sin(t * 3) * 0.1);
        cm.opacity = 0.88 - d * 0.4;
        if (light) light.visible = d < 0.8;
      }
    };
  }, { cat: "creature", atkDur: 1, doc: "Options: kind ice|crystal, color, light", partsDoc: ["float", "core", "torso", "head", "leftHand", "rightHand", "shards", "orbit"] });
  def("wraith", (root, o, C) => {
    const gm = C.uniq(mat(col(o.color, 12572904), { emissive: 3164248, emissiveIntensity: 1, opacity: 0.6, roughness: 0.4 }));
    const ec = col(o.eyes, 10420192);
    const f = Grp(root, 0, 0.35, 0);
    const robe = M(G.cone, gm, 0, 0.75, 0, 0.5, 1.5, 0.5, f, false);
    const tat = [];
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU + 0.3;
      tat.push(rot(M(G.coneLo, gm, Math.sin(a) * 0.36, 0.02, Math.cos(a) * 0.36, 0.13, 0.4, 0.13, f, false), Math.PI, 0, 0));
    }
    const head = Grp(f, 0, 1.55, 0.02);
    M(G.sph, gm, 0, 0, 0, 0.3, 0.32, 0.3, head, false);
    M(G.cone, gm, 0, 0.22, -0.08, 0.27, 0.4, 0.27, head, false);
    M(G.sph, mat(329226, { roughness: 1 }), 0, -0.03, 0.17, 0.2, 0.23, 0.15, head, false);
    const em = glow(ec, 3);
    M(G.sphLo, em, -0.07, 0, 0.29, 0.04, 0.05, 0.02, head, false);
    M(G.sphLo, em, 0.07, 0, 0.29, 0.04, 0.05, 0.02, head, false);
    const arms = [];
    for (const sx of [-1, 1]) {
      const A = Grp(f, sx * 0.3, 1.25, 0.05);
      rot(M(G.cone, gm, 0, -0.3, 0, 0.14, 0.6, 0.14, A, false), Math.PI, 0, 0);
      M(G.sphLo, mat(14215408, { emissive: 4214880 }), 0, -0.62, 0, 0.07, 0.09, 0.07, A, false);
      arms.push(A);
    }
    const light = C.light(f, ec, 0.8, 5, 0, 1.4, 0.3);
    return {
      parts: { float: f, robe, head, leftArm: arms[0], rightArm: arms[1], tatters: tat, light },
      anim(dt, s, st) {
        const p = st.atk, d = st.dk, t = st.t, mv = clamp(st.spd / 5, 0, 1);
        f.position.y = 0.35 + Math.sin(t * 1.6) * 0.12 + d * 1.2;
        f.rotation.x = mv * 0.25 + kf(p, -0.25, 0.2);
        const r = kf(p, -2.6, -1.4);
        arms[0].rotation.set(-0.3 - mv * 0.3 + r + Math.sin(t * 2) * 0.1, 0, -0.25 - kf(p, 0.4, 0));
        arms[1].rotation.set(-0.3 - mv * 0.3 + r + Math.sin(t * 2 + 1) * 0.1, 0, 0.25 + kf(p, 0.4, 0));
        for (let i = 0; i < 5; i++) tat[i].rotation.x = Math.PI + Math.sin(t * 4 + i * 1.7) * 0.25 - mv * 0.4;
        f.scale.setScalar(1 + kf(p, 0.1, 0.2));
        gm.opacity = 0.6 * (1 - d);
        em.visible;
        head.visible = d < 0.95;
        if (light) light.visible = d < 0.6;
      }
    };
  }, { cat: "creature", atkDur: 0.9, doc: "Transparent ghost. Options: color, eyes, light. Death = fades out while rising" });
  def("mimic", (root, o) => {
    const wood = mat(col(o.wood, 8014374), { roughness: 0.8 }), trim = mat(col(o.trim, 13213754), { metalness: 0.8, roughness: 0.35 }), tooth = mat(16051932);
    const b = Grp(root);
    M(G.box, wood, 0, 0.34, 0, 1, 0.52, 0.7, b);
    M(G.box, trim, 0, 0.14, 0, 1.04, 0.07, 0.74, b);
    M(G.box, trim, 0, 0.56, 0, 1.04, 0.07, 0.74, b);
    for (const [x, z] of [[-0.4, 0.28], [0.4, 0.28], [-0.4, -0.28], [0.4, -0.28]]) M(G.box, mat(3810322), x, 0.04, z, 0.14, 0.08, 0.14, b);
    M(G.box, mat(3804688), 0, 0.58, 0, 0.9, 0.04, 0.6, b, false);
    for (let i = 0; i < 6; i++) M(G.coneLo, tooth, -0.4 + i * 0.16, 0.66, 0.3, 0.05, 0.14, 0.05, b, false);
    const eyes = glow(16765503, 2.4);
    M(G.sphLo, eyes, -0.2, 0.62, 0.1, 0.07, 0.07, 0.07, b, false);
    M(G.sphLo, eyes, 0.2, 0.62, 0.1, 0.07, 0.07, 0.07, b, false);
    const tongue = Grp(b, 0, 0.6, 0.1);
    M(G.box, mat(13650522), 0, 0, 0.25, 0.2, 0.04, 0.5, tongue, false);
    const lid = Grp(b, 0, 0.6, -0.35);
    M(G.box, wood, 0, 0.06, 0.35, 1, 0.12, 0.7, lid);
    M(G.halfCyl, wood, 0, 0.12, 0.35, 1, 0.24, 0.35, lid);
    M(G.box, trim, 0, 0.24, 0.35, 0.12, 0.27, 0.73, lid);
    M(G.box, trim, 0, 0.06, 0.71, 0.16, 0.18, 0.04, lid);
    for (let i = 0; i < 6; i++) rot(M(G.coneLo, tooth, -0.4 + i * 0.16, -0.04, 0.65, 0.05, 0.14, 0.05, lid, false), Math.PI, 0, 0);
    return {
      parts: { body: b, lid, tongue },
      anim(dt, s, st) {
        const amt = clamp(st.spd / 3, 0, 1.2);
        if (amt > 0.03) st.ph += dt * (3 + st.spd * 1.5);
        const hop = Math.abs(Math.sin(st.ph)) * amt, p = st.atk, d = st.dk, t = st.t;
        const twitch = Math.pow(Math.max(0, Math.sin(t * 1.3)), 12) * 0.12;
        const bite = p > 0 ? p < 0.5 ? sm(p / 0.5) * 1.1 : 1.1 * (1 - sm((p - 0.5) / 0.15)) : 0;
        lid.rotation.x = -lerp(twitch + hop * 0.5 + bite, 1.3, d);
        tongue.rotation.x = lerp(-0.1 + Math.sin(t * 6) * 0.15 * (bite > 0.3 ? 1 : 0), 0.6, d);
        tongue.scale.z = bite > 0.3 || d > 0.2 ? 1 : 0.4;
        b.position.set(0, hop * 0.3, kf(p, -0.1, 0.4));
        b.rotation.set(0, 0, Math.sin(st.ph) * 0.1 * amt + d * 0.25);
      }
    };
  }, { cat: "creature", atkDur: 0.6, doc: "Options: wood, trim. Idle = looks like a closed chest (twitches)" });
  def("mushroom", (root, o, C) => {
    const cap = mat(col(o.cap, 13122094), { roughness: 0.6 }), spot = mat(col(o.spots, 16050904)), stem = mat(col(o.stem, 15260864));
    const b = Grp(root);
    const feet = [];
    for (const sx of [-1, 1]) {
      const F = Grp(b, sx * 0.14, 0.12, 0);
      M(G.sph, stem, 0, -0.04, 0.04, 0.1, 0.08, 0.13, F);
      feet.push(F);
    }
    M(G.frus, stem, 0, 0.42, 0, 0.3, 0.6, 0.3, b);
    M(G.sphLo, EYE, -0.1, 0.52, 0.26, 0.04, 0.06, 0.02, b, false);
    M(G.sphLo, EYE, 0.1, 0.52, 0.26, 0.04, 0.06, 0.02, b, false);
    M(G.box, mat(6957610), 0, 0.42, 0.27, 0.08, 0.025, 0.02, b, false);
    const arms = [];
    for (const sx of [-1, 1]) {
      const A = Grp(b, sx * 0.27, 0.5, 0);
      M(G.sph, stem, 0, -0.12, 0, 0.06, 0.13, 0.06, A);
      arms.push(A);
    }
    const capG = Grp(b, 0, 0.7, 0);
    M(G.hemi, cap, 0, 0, 0, 0.6, 0.42, 0.6, capG);
    M(G.cyl, mat(14207144), 0, 0, 0, 0.58, 0.04, 0.58, capG, false);
    const q = new THREE3.Quaternion(), n = new THREE3.Vector3(), Z = new THREE3.Vector3(0, 0, 1);
    for (const [az, el] of [[0.3, 0.9], [2, 0.6], [3.6, 0.7], [5, 0.5], [1.2, 0.35], [4.3, 1.3]]) {
      n.set(Math.cos(el) * Math.sin(az) / 0.6, Math.sin(el) / 0.42, Math.cos(el) * Math.cos(az) / 0.6).normalize();
      const sp = M(G.sphLo, spot, 0.6 * Math.cos(el) * Math.sin(az), 0.42 * Math.sin(el), 0.6 * Math.cos(el) * Math.cos(az), 0.1, 0.1, 0.03, capG, false);
      sp.quaternion.copy(q.setFromUnitVectors(Z, n));
    }
    const sporeM = C.uniq(mat(14217338, { emissive: 10539072, emissiveIntensity: 1.2, opacity: 0.6, depthWrite: false }));
    const spores = [];
    for (let i = 0; i < 5; i++) spores.push(M(G.sphLo, sporeM, 0, 0, 0, 0.12, 0.12, 0.12, b, false));
    return {
      parts: { body: b, cap: capG, spores },
      anim(dt, s, st) {
        const amt = clamp(st.spd / 3, 0, 1.2);
        if (amt > 0.03) st.ph += dt * (5 + st.spd * 1.5);
        const sn = Math.sin(st.ph), p = st.atk, d = st.dk, t = st.t;
        feet[0].position.z = sn * 0.08 * amt;
        feet[1].position.z = -sn * 0.08 * amt;
        feet[0].position.y = 0.12 + Math.max(0, sn) * 0.05 * amt;
        feet[1].position.y = 0.12 + Math.max(0, -sn) * 0.05 * amt;
        arms[0].rotation.set(-sn * 0.5 * amt, 0, -0.3 - Math.sin(t * 2) * 0.05);
        arms[1].rotation.set(sn * 0.5 * amt, 0, 0.3 + Math.sin(t * 2) * 0.05);
        const sq = kf(p, -0.3, 0.25);
        capG.scale.set(1 - sq * 0.3, 1 + sq, 1 - sq * 0.3);
        capG.position.y = 0.7 + Math.sin(t * 3) * 0.01;
        b.rotation.set(0, 0, sn * 0.08 * amt + d * 1.4);
        b.position.set(-d * 0.35, Math.abs(sn) * 0.04 * amt + d * 0.3, 0);
        const pf = p > 0.45 ? (p - 0.45) / 0.55 : 0;
        for (let i = 0; i < 5; i++) {
          const sp = spores[i];
          sp.visible = pf > 0;
          if (pf > 0) {
            const a = i * TAU / 5 + t;
            sp.position.set(Math.cos(a) * (0.3 + pf * 0.9), 0.8 + pf * 0.3, Math.sin(a) * (0.3 + pf * 0.9));
            sp.scale.setScalar(0.08 + pf * 0.2);
          }
        }
        sporeM.opacity = 0.6 * (1 - pf);
      }
    };
  }, { cat: "creature", atkDur: 1, doc: "Options: cap, spots, stem. Cave variant: {cap:0x3a8ab0, spots:0x9af0ff}. Attack = spore puff" });
  def("rat", (root, o) => {
    const fur = mat(col(o.color, 6969938), { flatShading: true }), pink = mat(14195354);
    const s = o.size || 1, b = Grp(root);
    b.scale.setScalar(s);
    M(G.sph, fur, 0, 0.2, 0, 0.2, 0.17, 0.34, b);
    const head = Grp(b, 0, 0.24, 0.3);
    M(G.sph, fur, 0, 0, 0, 0.13, 0.12, 0.14, head);
    rot(M(G.cone, fur, 0, -0.02, 0.15, 0.08, 0.18, 0.08, head), Math.PI / 2, 0, 0);
    M(G.sphLo, pink, 0, -0.02, 0.25, 0.025, 0.025, 0.025, head, false);
    for (const sx of [-1, 1]) {
      rot(M(G.cyl, pink, sx * 0.09, 0.12, -0.02, 0.06, 0.015, 0.06, head), Math.PI / 2, 0, sx * 0.4);
      M(G.sphLo, glow(16726570, 1.5), sx * 0.07, 0.04, 0.1, 0.022, 0.022, 0.022, head, false);
    }
    const tail = Grp(b, 0, 0.16, -0.32);
    seg(tail, G.cylLo, pink, 0, 0, 0, 0, -0.06, -0.3, 0.025);
    const tail2 = Grp(tail, 0, -0.06, -0.3);
    seg(tail2, G.coneLo, pink, 0, 0, 0, 0.05, -0.04, -0.3, 0.02);
    const legs = [];
    for (const [x, z] of [[-0.12, 0.17], [0.12, 0.17], [-0.12, -0.17], [0.12, -0.17]]) {
      const L = Grp(b, x, 0.1, z);
      M(G.box, fur, 0, -0.05, 0.02, 0.06, 0.1, 0.08, L);
      legs.push(L);
    }
    return {
      parts: { body: b, head, tail },
      anim(dt, sx, st) {
        const amt = clamp(st.spd / 4, 0, 1.3);
        if (amt > 0.03) st.ph += dt * (10 + st.spd * 3);
        const sn = Math.sin(st.ph), p = st.atk, d = st.dk, t = st.t;
        legs[0].rotation.x = legs[3].rotation.x = sn * 0.8 * amt;
        legs[1].rotation.x = legs[2].rotation.x = -sn * 0.8 * amt;
        tail.rotation.y = Math.sin(t * 5) * 0.4;
        tail2.rotation.y = Math.sin(t * 5 - 1) * 0.6;
        head.rotation.set(Math.sin(t * 9) * 0.06 + kf(p, -0.3, 0.2), Math.sin(t * 1.3) * 0.3 * (1 - amt), 0);
        b.position.set(0, d * 0.42 * s + Math.abs(Math.cos(st.ph)) * 0.03 * amt, kf(p, -0.1, 0.35) * s);
        b.rotation.z = Math.PI * d;
      }
    };
  }, { cat: "creature", atkDur: 0.5, doc: "Options: color, size (1 = ~0.9 long)" });

  // src/bosses.ts
  var THREE4 = __toESM(require_three(), 1);
  var KS_COL = [4173432, 4759736, 12601962];
  def("kingSlime", (root, o, C) => {
    const r = o.size;
    const b = Grp(root);
    const bm = C.uniq(mat(KS_COL[0], { roughness: 0.12, metalness: 0.05, opacity: 0.84 }));
    const body = M(G.sph, bm, 0, r * 0.85, 0, r, r * 0.85, r, b);
    const cm = C.uniq(mat(1993284, { roughness: 0.4 }));
    const core = M(G.sph, cm, 0, r * 0.65, 0, r * 0.42, r * 0.38, r * 0.42, b, false);
    M(G.sph, mat(15657692), r * 0.35, r * 0.45, -r * 0.2, r * 0.14, r * 0.13, r * 0.14, b, false);
    rot(M(G.box, mat(10396843, { metalness: 0.8, roughness: 0.3 }), -r * 0.35, r * 0.5, -r * 0.1, r * 0.05, r * 0.6, r * 0.02, b, false), 0.3, 0, 0.9);
    M(G.sphLo, mat(16777215, { emissive: 16777215, emissiveIntensity: 0.4, roughness: 0.1 }), -r * 0.4, r * 1.32, r * 0.42, r * 0.12, r * 0.07, r * 0.1, b, false);
    const eyeM = C.uniq(mat(922639, { roughness: 0.25 }));
    const eyes = [M(G.sph, eyeM, -r * 0.3, r * 1, r * 0.8, r * 0.1, r * 0.15, r * 0.07, b, false), M(G.sph, eyeM, r * 0.3, r * 1, r * 0.8, r * 0.1, r * 0.15, r * 0.07, b, false)];
    const brows = [rot(M(G.box, mat(928282), -r * 0.3, r * 1.2, r * 0.76, r * 0.24, r * 0.05, r * 0.05, b, false), 0, 0, -0.35), rot(M(G.box, mat(928282), r * 0.3, r * 1.2, r * 0.76, r * 0.24, r * 0.05, r * 0.05, b, false), 0, 0, 0.35)];
    const mouth = M(G.box, mat(662032), 0, r * 0.72, r * 0.93, r * 0.4, r * 0.06, r * 0.05, b, false);
    const drips = [];
    for (let i = 0; i < 3; i++) {
      const a = 0.8 + i * 2.1;
      drips.push(M(G.sph, bm, Math.sin(a) * r * 0.95, r * 0.2, Math.cos(a) * r * 0.95, r * 0.12, r * 0.18, r * 0.12, b, false));
    }
    const crown = Grp(root);
    const gold = mat(14857020, { metalness: 0.9, roughness: 0.3 });
    M(G.cyl, gold, 0, 0, 0, 0.78, 0.36, 0.78, crown);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU;
      M(G.cone, gold, Math.cos(a) * 0.64, 0.4, Math.sin(a) * 0.64, 0.14, 0.46, 0.14, crown);
    }
    const gemM = C.uniq(mat(13642298, { metalness: 0.3, roughness: 0.2, emissive: 8392736, emissiveIntensity: 0.8 }));
    M(G.oct, gemM, 0, 0.05, 0.79, 0.14, 0.17, 0.08, crown, false);
    M(G.oct, mat(3832575, { emissive: 2113696, roughness: 0.2 }), -0.56, 0.05, 0.56, 0.09, 0.11, 0.05, crown, false).rotation.y = -0.78;
    M(G.oct, mat(3832575, { emissive: 2113696, roughness: 0.2 }), 0.56, 0.05, 0.56, 0.09, 0.11, 0.05, crown, false).rotation.y = 0.78;
    const ph = new THREE4.Color();
    return {
      parts: { body, core, eyes, brows, mouth, crown, drips, group: b, bodyMat: bm },
      anim(dt, s, st) {
        const p = st.atk, d = st.dk, t = st.t, P = clamp(st.phase, 1, 3);
        const amt = clamp(st.spd / 2.5, 0, 1);
        st.ph += dt * (1.6 + st.spd * 1.5);
        const hop = Math.abs(Math.sin(st.ph)) * amt;
        const rise = p > 0 ? p < 0.4 ? sm(p / 0.4) : p < 0.52 ? 1 - sm((p - 0.4) / 0.12) : 0 : 0;
        const squash = p > 0.5 ? Math.sin(clamp((p - 0.5) / 0.5, 0, 1) * Math.PI) * 0.35 : 0;
        let q = 1 + 0.1 * Math.sin(t * (6 + P * 2)) + squash - rise * 0.15;
        q = lerp(q, 1.6, d);
        b.position.y = (rise * 1.6 + hop * 0.3) * (1 - d);
        b.scale.set(q, lerp(1 / q, 0.15, d), q);
        const top = b.position.y + r * 1.7 * b.scale.y;
        crown.position.set(P === 3 ? 0.25 : 0, top - 0.05 + d * 0.15, 0);
        crown.rotation.set(P === 3 ? 0.18 : 0, t * 0.2 * (P - 1), P === 3 ? -0.22 : 0 + d * 0.6);
        ph.copy(linC(KS_COL[P - 1]));
        bm.color.copy(ph);
        cm.color.copy(linC([1993284, 1985130, 6954554][P - 1]));
        setE0(bm, P === 3 ? 4198432 : P === 2 ? 666170 : 0, 1);
        setE0(eyeM, P === 3 ? 16722458 : 0, 2);
        setE0(gemM, 8392736, 0.8 + (P - 1) * 0.8 + Math.sin(t * 5) * 0.3);
        brows[0].rotation.z = -0.2 - P * 0.15;
        brows[1].rotation.z = 0.2 + P * 0.15;
        mouth.scale.y = r * (0.06 + rise * 0.2 + (P - 1) * 0.04);
        bm.opacity = 0.84 - d * 0.35;
        for (let i = 0; i < 3; i++) drips[i].scale.y = r * (0.18 + Math.sin(t * 2 + i) * 0.04);
      }
    };
  }, { cat: "boss", atkDur: 1.4, defaults: { size: 1.92 }, doc: "Boss 1: Koning Stilstand. phase 1 green, 2 teal (angrier), 3 red, crown askew. Attack = jump slam. Use state.telegraph while winding up", partsDoc: ["body", "core", "eyes", "brows", "mouth", "crown", "drips", "group", "bodyMat"] });
  def("swampHag", (root, o, C) => {
    const bark = mat(col(o.bark, 4864554), { flatShading: true, roughness: 0.95 }), bark2 = mat(6179380, { flatShading: true });
    const mossM = mat(col(o.moss, 6982218), { flatShading: true, roughness: 0.95 });
    const eyeM = C.uniq(mat(11599712, { emissive: 9502528, emissiveIntensity: 2.6 }));
    const lantM = C.uniq(mat(12648320, { emissive: 7405392, emissiveIntensity: 2.2 }));
    const body = Grp(root);
    const roots = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU + 0.25;
      roots.push(seg(body, G.coneLo, bark, Math.sin(a) * 0.3, 0.55, Math.cos(a) * 0.3, Math.sin(a) * 1.25, 0.02, Math.cos(a) * 1.25, 0.2));
    }
    M(G.frusLo, bark, 0, 1, 0, 0.62, 1.7, 0.62, body);
    const upper = Grp(body, 0, 1.8, 0);
    upper.rotation.x = 0.28;
    M(G.frusLo, bark2, 0, 0.45, 0, 0.5, 0.95, 0.5, upper);
    M(G.sphLo, mat(14733488), 0.36, -0.2, 0.25, 0.1, 0.05, 0.1, upper);
    M(G.sphLo, mat(13126202), -0.3, 0.1, 0.32, 0.08, 0.04, 0.08, upper);
    const head = Grp(upper, 0, 1.05, 0.12);
    M(G.dode, bark2, 0, 0, 0, 0.36, 0.44, 0.34, head);
    M(G.box, eyeM, -0.13, 0.08, 0.28, 0.09, 0.06, 0.04, head, false);
    M(G.box, eyeM, 0.13, 0.08, 0.28, 0.09, 0.06, 0.04, head, false);
    rot(M(G.cone, bark, 0, -0.04, 0.42, 0.07, 0.36, 0.07, head), Math.PI / 2 + 0.5, 0, 0);
    M(G.box, mat(1708554), 0, -0.22, 0.27, 0.22, 0.04, 0.04, head, false);
    for (const [x, z, rz, rx] of [[-0.18, -0.05, 0.6, -0.2], [0.18, -0.05, -0.6, -0.2], [0, -0.15, 0, -0.6]]) {
      const tw = M(G.cylLo, bark, x, 0.5, z, 0.035, 0.6, 0.035, head);
      tw.rotation.set(rx, 0, rz);
    }
    M(G.ico, mossM, -0.3, 0.75, -0.1, 0.2, 0.14, 0.2, head);
    M(G.ico, mossM, 0.28, 0.72, -0.2, 0.18, 0.12, 0.18, head);
    const hair = [];
    for (let i = 0; i < 4; i++) {
      const a = -1.3 + i * 0.85 + Math.PI;
      hair.push(rot(M(G.coneLo, mossM, Math.sin(a) * 0.32, -0.35, Math.cos(a) * 0.28, 0.09, 0.9, 0.09, head), Math.PI, 0, 0));
    }
    const arms = [], fore = [];
    for (const sx of [-1, 1]) {
      const A = Grp(upper, sx * 0.48, 0.65, 0.05);
      seg(A, G.cylLo, bark, 0, 0, 0, sx * 0.3, -0.85, 0.05, 0.1);
      const F = Grp(A, sx * 0.3, -0.85, 0.05);
      seg(F, G.cylLo, bark2, 0, 0, 0, 0, -0.8, 0.3, 0.075);
      for (const k of [-1, 1]) seg(F, G.coneLo, bark, 0, -0.8, 0.3, k * 0.12, -1.15, 0.45, 0.035);
      arms.push(A);
      fore.push(F);
    }
    const lantern = Grp(fore[0], 0, -0.85, 0.3);
    M(G.box, mat(2761760), 0, -0.2, 0, 0.22, 0.04, 0.22, lantern);
    M(G.box, lantM, 0, -0.34, 0, 0.17, 0.24, 0.17, lantern, false);
    const light = C.light(lantern, 8453984, 2, 9, 0, -0.35, 0);
    return {
      parts: { body, upper, head, leftArm: arms[0], rightArm: arms[1], leftForearm: fore[0], rightForearm: fore[1], lantern, roots, hair, light },
      anim(dt, s, st) {
        const p = st.atk, d = st.dk, t = st.t, P = clamp(st.phase, 1, 3), mv = clamp(st.spd / 3, 0, 1);
        st.ph += dt * (1 + st.spd);
        upper.rotation.set(0.28 + Math.sin(t * 0.9) * 0.04 + mv * 0.1 + kf(p, -0.2, 0.3) + d * 0.7, kf(p, 0.5, -0.6), Math.sin(t * 0.6) * 0.04);
        head.rotation.set(d * 0.5, Math.sin(t * 0.5) * 0.25, Math.sin(t * 0.7) * 0.06);
        arms[1].rotation.set(kf(p, -2.2, -0.3) + Math.sin(t * 1.3) * 0.08 + d * 0.8, kf(p, 0.4, -0.8), 0.2);
        arms[0].rotation.set(-0.6 + Math.sin(t * 1.1) * 0.1 + kf(p, 0.3, -0.4) + d * 1.2, 0, -0.15);
        fore[0].rotation.x = -0.5 + Math.sin(t * 1.5) * 0.06;
        fore[1].rotation.x = kf(p, -0.8, 0.2) - 0.2;
        for (let i = 0; i < 6; i++) roots[i].scale.y = roots[i].L0 || (roots[i].L0 = roots[i].scale.y);
        for (let i = 0; i < 6; i++) roots[i].rotation.y = 0, roots[i].position.y = 0.285 + Math.sin(st.ph * 3 + i * 1.3) * 0.04 * mv + (P === 3 ? Math.max(0, Math.sin(t * 4 + i)) * 0.08 : 0);
        for (let i = 0; i < hair.length; i++) hair[i].rotation.set(Math.PI + Math.sin(t * (1.5 + P * 0.5) + i) * 0.12, 0, Math.sin(t * 1.2 + i * 2) * 0.1);
        const ec = P === 1 ? 9502528 : P === 2 ? 14745408 : 16728096;
        setE0(eyeM, ec, 2.6 + Math.sin(t * 6) * 0.4);
        eyeM.color.copy(linC(ec));
        setE0(lantM, P === 3 ? 16736304 : 7405392, (2 + P * 0.5) * (1 - d * 0.8) + Math.sin(t * 9) * 0.2);
        body.position.y = -0.35 * d;
        if (light) light.intensity = 1.5 + P * 0.5;
      }
    };
  }, { cat: "boss", atkDur: 1.3, doc: "Boss 2: Moerasheks (tree witch, ~3.9 tall). phase colors eyes green/yellow/red, roots heave in phase 3. Attack = right-arm sweep. Options: bark, moss, light", partsDoc: ["body", "upper", "head", "leftArm", "rightArm", "leftForearm", "rightForearm", "lantern", "roots", "hair"] });
  def("frostGiant", (root, o, C) => {
    const skin = mat(col(o.skin, 9090264)), fur = mat(col(o.fur, 9071178), { flatShading: true, roughness: 1 }), beardM = mat(col(o.beard, 15660799), { flatShading: true });
    const iceM = C.uniq(mat(col(o.ice, 12578815), { emissive: 4894944, emissiveIntensity: 0.4, roughness: 0.1, metalness: 0.1, flatShading: true, opacity: 0.9 }));
    const metal = mat(6975616, { metalness: 0.8, roughness: 0.4 }), horn = mat(15261896);
    const body = Grp(root);
    const legL = Grp(body, -0.42, 1.6, 0), legR = Grp(body, 0.42, 1.6, 0);
    for (const L of [legL, legR]) {
      M(G.box, fur, 0, -0.35, 0, 0.58, 0.72, 0.62, L);
      M(G.box, skin, 0, -0.97, 0, 0.46, 0.6, 0.5, L);
      M(G.box, fur, 0, -1.42, 0.06, 0.6, 0.36, 0.72, L);
    }
    M(G.box, fur, 0, 1.72, 0, 1.28, 0.42, 0.82, body);
    const torso = M(G.box, skin, 0, 2.5, 0, 1.3, 1.2, 0.8, body);
    rot(M(G.box, fur, 0, 2.55, 0, 0.3, 1.5, 0.84, body), 0, 0, 0.7);
    const head = Grp(body, 0, 3.42, 0.12);
    M(G.box, skin, 0, 0, 0, 0.7, 0.72, 0.66, head);
    const eyeM = C.uniq(mat(14743807, { emissive: 6344959, emissiveIntensity: 2.4 }));
    M(G.box, eyeM, -0.16, 0.06, 0.335, 0.12, 0.07, 0.02, head, false);
    M(G.box, eyeM, 0.16, 0.06, 0.335, 0.12, 0.07, 0.02, head, false);
    M(G.box, beardM, 0, 0.16, 0.34, 0.6, 0.08, 0.06, head, false);
    M(G.box, skin, 0, -0.06, 0.37, 0.12, 0.16, 0.1, head, false);
    const beard = Grp(head, 0, -0.26, 0.3);
    M(G.box, beardM, 0, -0.1, 0, 0.72, 0.5, 0.2, beard);
    rot(M(G.cone, beardM, 0, -0.55, 0, 0.26, 0.5, 0.14, beard), Math.PI, 0, 0);
    M(G.hemi, metal, 0, 0.3, 0, 0.38, 0.26, 0.36, head);
    for (const sx of [-1, 1]) seg(head, G.cone, horn, sx * 0.34, 0.38, 0, sx * 0.72, 0.85, -0.1, 0.09);
    const arms = [], fore = [];
    const pauld = [], extra = [];
    for (const sx of [-1, 1]) {
      pauld.push(rot(M(G.oct, iceM, sx * 0.75, 3.15, 0, 0.3, 0.45, 0.3, body), 0, 0, -sx * 0.5));
      extra.push(rot(M(G.oct, iceM, sx * 0.6, 3.3, -0.25, 0.16, 0.5, 0.16, body), -0.3, 0, -sx * 0.3));
      const A = Grp(body, sx * 0.86, 3, 0);
      M(G.box, skin, 0, -0.42, 0, 0.42, 0.88, 0.46, A);
      const F = Grp(A, 0, -0.86, 0);
      M(G.box, fur, 0, -0.18, 0, 0.46, 0.34, 0.5, F);
      M(G.box, skin, 0, -0.52, 0, 0.4, 0.4, 0.44, F);
      M(G.box, skin, 0, -0.86, 0.02, 0.46, 0.32, 0.46, F);
      arms.push(A);
      fore.push(F);
    }
    const club = Grp(fore[1], 0, -0.86, 0.04);
    M(G.cylLo, mat(5917242), 0, -0.4, 0, 0.08, 1.2, 0.08, club);
    const clubHead = rot(M(G.oct, iceM, 0, -1.25, 0, 0.36, 0.6, 0.36, club), 0, 0.4, 0);
    M(G.oct, iceM, 0.25, -1.1, 0.1, 0.12, 0.28, 0.12, club).rotation.z = -0.8;
    return {
      parts: { body, torso, head, beard, leftArm: arms[0], rightArm: arms[1], leftForearm: fore[0], rightForearm: fore[1], club, clubHead, legL, legR, shoulderIce: pauld, phaseIce: extra, iceMat: iceM },
      anim(dt, s, st) {
        const rig = { body, legL, legR, armL: arms[0], armR: arms[1], head };
        animBiped(rig, dt, st, s, "slam", 0.55);
        const p = st.atk, P = clamp(st.phase, 1, 3), t = st.t;
        arms[0].rotation.x = -kf(p, -3, -0.7) * 0 + arms[0].rotation.x * 0.3 + kf(p, -0.6, 0.3);
        fore[1].rotation.x = kf(p, -1.2, 0) - 0.15;
        fore[0].rotation.x = -0.3;
        beard.rotation.x = Math.sin(t * 1.3) * 0.05 + kf(p, 0.2, -0.1);
        for (const e of extra) e.visible = P >= 2;
        clubHead.scale.set(0.36 + (P - 1) * 0.08, 0.6 + (P - 1) * 0.12, 0.36 + (P - 1) * 0.08);
        setE0(iceM, 4894944, 0.4 + (P - 1) * 0.5 + kf(p, 0.8, 0.3));
        setE0(eyeM, P === 3 ? 16777215 : 6344959, 2.4 + (P - 1) * 0.6);
      }
    };
  }, { cat: "boss", atkDur: 1.5, doc: "Boss 3: Vorstreus (~4.7 tall). Ice pauldrons grow in phase 2, club grows per phase. Attack = overhead smash. Options: skin, fur, beard, ice", partsDoc: ["body", "torso", "head", "beard", "leftArm", "rightArm", "leftForearm", "rightForearm", "club", "clubHead", "legL", "legR", "shoulderIce", "phaseIce", "iceMat"] });
  def("shadowKnight", (root, o, C) => {
    const arm = mat(col(o.armor, 3025982), { metalness: 0.75, roughness: 0.35 }), arm2 = mat(4472922, { metalness: 0.7, roughness: 0.4 });
    const cc = col(o.crystal, 11563263);
    const cry = C.uniq(mat(cc, { emissive: cc, emissiveIntensity: 1.2, roughness: 0.15, flatShading: true }));
    const capeM = mat(col(o.cape, 3807818), { side: THREE4.DoubleSide });
    const R = Grp(root);
    R.scale.setScalar(1.5);
    const body = Grp(R);
    const legL = Grp(body, -0.15, 0.86, 0), legR = Grp(body, 0.15, 0.86, 0);
    for (const L of [legL, legR]) {
      M(G.box, arm, 0, -0.36, 0, 0.24, 0.74, 0.26, L);
      M(G.box, arm2, 0, -0.79, 0.05, 0.27, 0.15, 0.36, L);
    }
    M(G.frus, arm2, 0, 0.93, 0, 0.36, 0.3, 0.3, body);
    M(G.box, arm, 0, 1.26, 0, 0.66, 0.64, 0.38, body);
    M(G.oct, cry, 0, 0.98, 0.25, 0.07, 0.09, 0.04, body, false);
    const head = Grp(body, 0, 1.8, 0);
    M(G.box, arm, 0, 0, 0, 0.4, 0.46, 0.42, head);
    const visM = C.uniq(mat(cc, { emissive: cc, emissiveIntensity: 2.5 }));
    M(G.box, visM, 0, 0.02, 0.215, 0.3, 0.05, 0.02, head, false);
    const helmC = [rot(M(G.oct, cry, 0, 0.36, -0.02, 0.06, 0.22, 0.06, head), 0, 0, 0), rot(M(G.oct, cry, -0.15, 0.3, 0, 0.045, 0.16, 0.045, head), 0, 0, 0.5), rot(M(G.oct, cry, 0.15, 0.3, 0, 0.045, 0.16, 0.045, head), 0, 0, -0.5)];
    const armL = Grp(body, -0.44, 1.52, 0), armR = Grp(body, 0.44, 1.52, 0);
    for (const [A, sx] of [[armL, -1], [armR, 1]]) {
      M(G.hemi, arm2, 0, 0, 0, 0.22, 0.2, 0.24, A);
      rot(M(G.oct, cry, sx * 0.14, 0.18, -0.02, 0.06, 0.2, 0.06, A), 0, 0, -sx * 0.6);
      M(G.box, arm, 0, -0.27, 0, 0.18, 0.5, 0.2, A);
      M(G.box, arm2, 0, -0.56, 0, 0.19, 0.17, 0.21, A);
    }
    const hand = Grp(armR, 0, -0.6, 0.02);
    const sword = Grp(hand);
    M(G.cyl, mat(1710112), 0, -0.02, 0, 0.032, 0.3, 0.032, sword);
    M(G.box, arm2, 0, -0.18, 0, 0.36, 0.06, 0.09, sword);
    const blade = M(G.box, cry, 0, -0.86, 0, 0.12, 1.3, 0.035, sword);
    rot(M(G.oct, cry, 0, -1.58, 0, 0.06, 0.18, 0.02, sword), 0, 0, 0);
    const cape = Grp(body, 0, 1.56, -0.2);
    M(G.box, capeM, -0.12, -0.55, 0, 0.32, 1.12, 0.03, cape);
    M(G.box, capeM, 0.15, -0.46, -5e-3, 0.3, 0.94, 0.03, cape);
    const back = [rot(M(G.oct, cry, 0, 1.45, -0.28, 0.08, 0.32, 0.08, body), -0.4, 0, 0), rot(M(G.oct, cry, -0.18, 1.3, -0.26, 0.06, 0.22, 0.06, body), -0.4, 0, 0.4)];
    const orbit = Grp(R, 0, 1.4, 0);
    const orbs = [];
    for (let i = 0; i < 3; i++) orbs.push(M(G.oct, cry, 0, 0, 0, 0.09, 0.2, 0.09, orbit, false));
    const rig = { body, legL, legR, armL, armR, head, hand, cape };
    const light = C.light(R, cc, 1.5, 8, 0, 1.5, 0.6);
    return {
      parts: { body, head, leftArm: armL, rightArm: armR, sword, blade, cape, legL, legR, helmCrystals: helmC, backCrystals: back, orbit, crystalMat: cry, visorMat: visM, light },
      anim(dt, s, st) {
        animBiped(rig, dt, st, s, "slam", 0.8, true);
        const p = st.atk, P = clamp(st.phase, 1, 3), t = st.t;
        armL.rotation.x = Math.min(armL.rotation.x, armR.rotation.x * 0.9);
        if (p === 0 && st.dk < 0.1) {
          armR.rotation.x -= 0.5;
          sword.rotation.x = 0.4;
        } else sword.rotation.x = 0;
        orbit.visible = P >= 2;
        orbit.rotation.y = t * (1 + P);
        for (let i = 0; i < 3; i++) {
          const a = i * TAU / 3;
          orbs[i].position.set(Math.cos(a) * 0.75, Math.sin(t * 2 + i) * 0.15, Math.sin(a) * 0.75);
          orbs[i].rotation.y = t * 3;
        }
        const c3 = P === 3 ? 16726666 : cc;
        cry.color.copy(linC(c3));
        setE0(cry, c3, 1.2 + (P - 1) * 0.6 + kf(p, 1.2, 0.4) + Math.sin(t * 4) * 0.15);
        setE0(visM, P === 3 ? 16722506 : cc, 2.5 + Math.sin(t * 3) * 0.5);
        cape.scale.y = P === 3 ? 0.8 : 1;
        for (const h of helmC) h.scale.y = h.sy0 || (h.sy0 = h.scale.y);
      }
    };
  }, { cat: "boss", atkDur: 1.2, doc: "Boss 4: Schaduwridder (~3 tall, crystal knight). Phase 2: crystals orbit; phase 3: crystals turn red-pink, cape torn. Attack = two-handed overhead. Options: armor, crystal, cape, light", partsDoc: ["body", "head", "leftArm", "rightArm", "sword", "blade", "cape", "legL", "legR", "helmCrystals", "backCrystals", "orbit", "crystalMat", "visorMat"] });

  // src/enemies.ts
  var THREE5 = __toESM(require_three(), 1);
  var glow2 = (hex, i = 2) => mat(hex, { emissive: hex, emissiveIntensity: i });
  var EYE2 = mat(922639, { roughness: 0.25 });
  alias("skel", "skeleton", {}, { doc: "DESIGN id skel (Skelet)" });
  alias("mosgolem", "mossGolem", {}, { doc: "DESIGN id mosgolem (mini-boss, ~2.6 tall)" });
  alias("dwaallicht", "wisp", { color: 11202815, core: 16777215 }, { doc: "Dwaallicht (wisp). option light:true adds PointLight" });
  alias("schim", "wraith", { color: 2762048, eyes: 11832063 }, { doc: "Schim (shade); dark wraith with violet eyes" });
  alias("zoutgeest", "wraith", { color: 10143940, eyes: 15269883 }, { doc: "Zoutgeest (salt ghost); pale teal wraith" });
  alias("sneeuwschim", "wraith", { color: 12573936, eyes: 7393535 }, { doc: "Sneeuwschim (snow shade); icy wraith" });
  alias("spin", "spider", { color: 6969928, mark: 14198858 }, { doc: "Tandradspin; brass spider with gear mark" });
  alias("schimridder", "shadowKnight", { crystal: 4864650 }, { doc: "Schimridder mini-boss (dark knight)" });
  def("kever", (root, o) => {
    const sh = mat(col(o.color, 5917240), { flatShading: true, roughness: 0.7 }), pl = mat(col(o.plate, 8022610), { flatShading: true, roughness: 0.6 }), dk = mat(1840658);
    const legs = Grp(root), piv = Grp(root, 0, 0.45, 0);
    const shell = M(G.ico, sh, 0, 0, -0.05, 0.5, 0.4, 0.62, piv);
    for (const z of [-0.25, 0.05, 0.3]) M(G.box, pl, 0, 0.3, z, 0.7 - Math.abs(z) * 0.3, 0.08, 0.14, piv);
    const head = Grp(piv, 0, -0.04, 0.58);
    M(G.dode, pl, 0, 0, 0.08, 0.26, 0.22, 0.24, head);
    M(G.sphLo, glow2(16752688), -0.1, 0.05, 0.22, 0.045, 0.045, 0.03, head, false);
    M(G.sphLo, glow2(16752688), 0.1, 0.05, 0.22, 0.045, 0.045, 0.03, head, false);
    for (const s of [-1, 1]) rot(M(G.cone, dk, s * 0.1, -0.1, 0.28, 0.04, 0.2, 0.04, head), -1.4, 0, s * 0.4);
    const L = [];
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1, z = 0.3 - (i >> 1) * 0.32, g = Grp(legs, s * 0.34, 0.3, z);
      L.push(g);
      rot(M(G.box, dk, s * 0.14, -0.12, 0, 0.3, 0.07, 0.07, g), 0, 0, s * -0.7);
    }
    return {
      parts: { shell, head, legs: L, pivot: piv },
      anim(dt, s, st) {
        const a = clamp(st.spd / 4, 0, 1.3), p = st.atk, d = st.dk;
        if (a > 0.03) st.ph += dt * (4 + st.spd * 1.6);
        L.forEach((g, i) => {
          g.rotation.z = (i % 2 ? 1 : -1) * 0.1;
          g.rotation.x = Math.sin(st.ph + i % 3 * 2.1) * 0.5 * a;
        });
        const ball = p > 0 ? p < 0.15 ? sm(p / 0.15) : p > 0.85 ? 1 - sm((p - 0.85) / 0.15) : 1 : 0;
        legs.scale.setScalar(1 - ball * 0.95);
        legs.position.y = ball * 0.25;
        piv.position.y = 0.45 + ball * 0.12;
        piv.rotation.set(p > 0.15 && p < 0.85 ? -(p - 0.15) * TAU * 5 : 0, 0, d * 3.1);
        piv.position.z = ball * kf(p, 0, 1) * 0.5;
        piv.position.y += d * 0.08;
        head.rotation.x = Math.sin(st.t * 2) * 0.06 + ball * 0.9 + d * 0.5;
        if (d > 0) legs.scale.setScalar((1 - ball * 0.95) * (1 - d * 0.5));
      }
    };
  }, { cat: "creature", atkDur: 0.9, doc: "Steenkever. Options: color, plate. Attack = roll into a ball.", partsDoc: ["shell", "head", "legs", "pivot"] });
  def("koninkje", (root, o, C) => {
    const r = o.size, b = Grp(root);
    const bm = C.uniq(mat(col(o.color, 4173432), { roughness: 0.12, opacity: 0.86 }));
    const body = M(G.sph, bm, 0, r * 0.85, 0, r, r * 0.85, r, b);
    M(G.sph, mat(1993284, { roughness: 0.4 }), 0, r * 0.7, 0, r * 0.4, r * 0.35, r * 0.4, b, false);
    M(G.sph, EYE2, -r * 0.3, r * 1, r * 0.8, r * 0.1, r * 0.15, r * 0.07, b, false);
    M(G.sph, EYE2, r * 0.3, r * 1, r * 0.8, r * 0.1, r * 0.15, r * 0.07, b, false);
    const crown = Grp(b, 0, r * 1.62, 0), gold = mat(14857020, { metalness: 0.9, roughness: 0.3 });
    M(G.cyl, gold, 0, 0, 0, r * 0.5, r * 0.22, r * 0.5, crown);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * TAU + 0.4;
      M(G.cone, gold, Math.cos(a) * r * 0.42, r * 0.22, Math.sin(a) * r * 0.42, r * 0.1, r * 0.3, r * 0.1, crown);
    }
    return {
      parts: { body, crown, group: b },
      anim(dt, s, st) {
        const amt = clamp(st.spd / 3, 0, 1.2);
        st.ph += dt * (2.5 + st.spd * 2);
        const hop = amt > 0.05 ? Math.abs(Math.sin(st.ph)) : 0, p = st.atk, d = st.dk;
        let q = 1 + 0.1 * Math.sin(st.t * 8);
        q = lerp(q, 1.5, d);
        b.position.set(0, hop * r * 0.5 * amt, kf(p, -0.15, 0.6) * r);
        b.scale.set(q, lerp(1 / q, 0.15, d), q * (1 + kf(p, -0.15, 0.4)));
        crown.rotation.z = Math.sin(st.t * 3) * 0.1 + d * 0.5;
        bm.opacity = 0.86 - d * 0.4;
      }
    };
  }, { cat: "creature", atkDur: 0.7, defaults: { size: 0.4 }, doc: "Koninkje: small crowned slime (boss split child). Options: color, size", partsDoc: ["body", "crown", "group"] });
  def("kruiper", (root, o, C) => {
    const bark = mat(col(o.color, 3813408), { flatShading: true }), moss = mat(4876842, { flatShading: true }), sl = mat(2767392, { flatShading: true });
    const b = Grp(root), body = Grp(b, 0, 0.35, 0);
    M(G.ico, bark, 0, 0.1, 0, 0.55, 0.38, 0.6, body);
    M(G.ico, moss, 0, 0.32, -0.08, 0.4, 0.2, 0.42, body);
    const eyeM = C.uniq(mat(13172576, { emissive: 10543152, emissiveIntensity: 1.8 }));
    const eyes = [M(G.sphLo, eyeM, -0.16, 0.18, 0.5, 0.07, 0.07, 0.05, body, false), M(G.sphLo, eyeM, 0.16, 0.18, 0.5, 0.07, 0.07, 0.05, body, false)];
    const maw = M(G.box, mat(1182216), 0, 0, 0.54, 0.3, 0.07, 0.05, body, false);
    const tent = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU, g = Grp(b, Math.sin(a) * 0.5, 0.32, Math.cos(a) * 0.5);
      g.rotation.y = a;
      tent.push(g);
      rot(M(G.cone, sl, 0, 0, 0.22, 0.09, 0.62, 0.09, g), 1.2, 0, 0);
    }
    const bub = [];
    for (let i = 0; i < 3; i++) bub.push(M(G.sphLo, mat(9093232, { opacity: 0.6 }), (i - 1) * 0.25, 0.7, -0.1, 0.07, 0.07, 0.07, b, false));
    return {
      parts: { body, eyes, mouth: maw, tentacles: tent, bubbles: bub },
      anim(dt, s, st) {
        const a = clamp(st.spd / 3, 0, 1.2), p = st.atk, d = st.dk;
        if (a > 0.03) st.ph += dt * (3 + st.spd * 2);
        body.position.y = 0.35 + Math.sin(st.t * 2) * 0.03 + Math.abs(Math.sin(st.ph)) * 0.06 * a - d * 0.25;
        body.scale.set(1 + kf(p, -0.1, 0.35), 1 - kf(p, 0.2, -0.4) - d * 0.5, 1 + kf(p, -0.1, 0.35));
        tent.forEach((g, i) => {
          g.rotation.x = Math.sin(st.t * 3 + i * 1.7 + st.ph) * 0.3 * (0.4 + a) - kf(p, 0.1, 0.7) * 0.6 + d * 0.8;
        });
        bub.forEach((m, i) => {
          m.position.y = 0.6 + (st.t * 0.5 + i / 3) % 1 * 0.6;
          m.scale.setScalar(0.07 * (1 - (st.t * 0.5 + i / 3) % 1) * (1 - d));
        });
        maw.scale.y = 0.07 + kf(p, 0.01, 0.2);
      }
    };
  }, { cat: "creature", atkDur: 1.2, doc: "Veenkruiper (bog creeper). Options: color. Attack = erupt/root", partsDoc: ["body", "eyes", "mouth", "tentacles", "bubbles"] });
  def("wachter", (root, o, C) => {
    const sk = mat(col(o.skin, 9079456), { flatShading: true }), arm = mat(col(o.armor, 3816008), { metalness: 0.5, roughness: 0.5, flatShading: true }), cloth = mat(12103824);
    const b = Grp(root);
    const legL = Grp(b, -0.28, 1, 0), legR = Grp(b, 0.28, 1, 0);
    for (const L of [legL, legR]) {
      M(G.box, arm, 0, -0.5, 0, 0.36, 1, 0.38, L);
      M(G.box, mat(2236968), 0, -0.95, 0.05, 0.4, 0.2, 0.5, L);
    }
    const torso = Grp(b, 0, 1, 0);
    M(G.box, arm, 0, 0.55, 0, 0.95, 0.9, 0.6, torso);
    M(G.box, sk, 0, 0.1, 0, 0.7, 0.2, 0.5, torso);
    for (const s of [-1, 1]) M(G.ico, arm, s * 0.62, 0.95, 0, 0.32, 0.26, 0.34, torso);
    const head = Grp(torso, 0, 1.2, 0.05);
    M(G.box, sk, 0, 0, 0, 0.44, 0.46, 0.44, head);
    M(G.box, cloth, 0, 0.05, 0.02, 0.48, 0.14, 0.48, head);
    M(G.box, cloth, -0.1, -0.02, -0.28, 0.1, 0.4, 0.04, head);
    const ear = [];
    for (const s of [-1, 1]) ear.push(rot(M(G.cone, sk, s * 0.3, 0, 0, 0.1, 0.35, 0.1, head), 0, 0, -s * 1.3));
    const armL = Grp(torso, -0.7, 0.95, 0), armR = Grp(torso, 0.7, 0.95, 0);
    for (const A of [armL, armR]) {
      M(G.box, sk, 0, -0.45, 0, 0.26, 0.9, 0.26, A);
      M(G.box, arm, 0, -0.95, 0.05, 0.34, 0.34, 0.34, A);
    }
    const club = Grp(armR, 0, -0.95, 0.1);
    M(G.cyl, mat(PAL.wood), 0, -0.4, 0, 0.06, 1, 0.06, club);
    M(G.ico, mat(6969936, { flatShading: true }), 0, -0.95, 0, 0.22, 0.25, 0.22, club);
    club.rotation.x = 0;
    return {
      parts: { body: b, torso, head, legL, legR, armL, armR, club, ears: ear },
      anim(dt, s, st) {
        const a = clamp(st.spd / 4, 0, 1.4), p = st.atk, d = st.dk;
        if (a > 0.03) st.ph += dt * (2.6 + st.spd * 0.7);
        const sn = Math.sin(st.ph);
        legL.rotation.x = sn * 0.6 * a;
        legR.rotation.x = -sn * 0.6 * a;
        armL.rotation.x = -sn * 0.5 * a + Math.sin(st.t * 1.2) * 0.03;
        armR.rotation.x = sn * 0.5 * a + kf(p, -2.6, 0);
        armR.rotation.z = 0.1;
        armL.rotation.z = -0.1;
        torso.rotation.set(kf(p, -0.15, 0.3) + a * 0.1, Math.sin(st.t * 0.7) * 0.05, 0);
        head.rotation.set(0.1, Math.sin(st.t * 0.9) * 0.35 * (1 - a), 0);
        ear.forEach((e, i) => e.scale.y = 0.35 * (1 + 0.15 * Math.sin(st.t * 3 + i)));
        b.position.y = Math.abs(Math.cos(st.ph)) * 0.05 * a - d * 0.1;
        b.rotation.x = d * -1.45;
      }
    };
  }, { cat: "creature", atkDur: 1, doc: "Blinde Wachter (~2.8 tall). Options: skin, armor. Charge = high state.speed", partsDoc: ["body", "torso", "head", "legL", "legR", "armL", "armR", "club", "ears"] });
  function mothBuild(root, o, C, s) {
    const fur = mat(col(o.color, 14208960)), wingM = C.uniq(mat(col(o.wing, 15260864), { side: THREE5.DoubleSide, roughness: 0.8 })), dk = mat(3812900);
    const mid = Grp(root, 0, 1.4 * s, 0);
    mid.scale.setScalar(s);
    const abd = M(G.sph, fur, 0, 0, -0.28, 0.13, 0.12, 0.3, mid), th = M(G.sph, mat(12101776), 0, 0.02, 0.1, 0.15, 0.14, 0.18, mid);
    M(G.sph, fur, 0, 0.04, 0.3, 0.12, 0.12, 0.12, mid);
    const em = glow2(16765040, 1.5);
    M(G.sphLo, em, -0.06, 0.06, 0.4, 0.035, 0.035, 0.03, mid, false);
    M(G.sphLo, em, 0.06, 0.06, 0.4, 0.035, 0.035, 0.03, mid, false);
    const ant = [];
    for (const x of [-1, 1]) ant.push(rot(M(G.cone, dk, x * 0.08, 0.2, 0.42, 0.015, 0.28, 0.015, mid), 0.8, 0, -x * 0.5));
    const wing = (sx) => {
      const g = Grp(mid, sx * 0.12, 0.05, 0.05);
      const m1 = M(G.box, wingM, sx * 0.4, 0, 0.02, 0.7, 0.02, 0.5, g), m2 = M(G.box, wingM, sx * 0.3, 0, -0.36, 0.5, 0.02, 0.3, g);
      m1.rotation.y = sx * 0.25;
      m2.rotation.y = -sx * 0.25;
      M(G.sphLo, mat(6965818), sx * 0.55, 0.015, 0.05, 0.08, 0.01, 0.08, g, false);
      return g;
    };
    const wL = wing(-1), wR = wing(1);
    return {
      parts: { mid, wingL: wL, wingR: wR, abdomen: abd, thorax: th, antennae: ant },
      anim(dt, st2, st) {
        const p = st.atk, d = st.dk, f = (1 - d) * Math.sin(st.t * 24) * 0.8 + d * 0.15;
        mid.position.set(0, lerp(1.4 * s + Math.sin(st.t * 3) * 0.12 * s + kf(p, 0.2, -0.5), 0.2, d), kf(p, -0.2, 0.6));
        mid.rotation.set(kf(p, -0.3, 0.5) + clamp(st.spd / 8, 0, 0.3), 0, d * 1.2);
        wL.rotation.z = f;
        wR.rotation.z = -f;
        ant.forEach((a, i) => a.rotation.x = 0.8 + Math.sin(st.t * 5 + i) * 0.15);
        wingM.opacity = 1;
      }
    };
  }
  def("motje", (root, o, C) => mothBuild(root, o, C, 0.7), { cat: "creature", atkDur: 0.7, doc: "Motje (small moth). Options: color, wing", partsDoc: ["mid", "wingL", "wingR", "abdomen", "thorax", "antennae"] });
  def("meeuw", (root, o) => {
    const wh = mat(col(o.color, 15790320)), gr = mat(col(o.wing, 10135220)), yl = mat(15773744), dk = mat(1710618);
    const mid = Grp(root, 0, 1.6, 0);
    M(G.sph, wh, 0, 0, -0.05, 0.14, 0.13, 0.3, mid);
    const head = Grp(mid, 0, 0.1, 0.27);
    M(G.sph, wh, 0, 0, 0, 0.11, 0.11, 0.11, head);
    rot(M(G.cone, yl, 0, -0.01, 0.15, 0.035, 0.13, 0.035, head, false), Math.PI / 2, 0, 0);
    M(G.sphLo, dk, -0.06, 0.03, 0.07, 0.02, 0.02, 0.02, head, false);
    M(G.sphLo, dk, 0.06, 0.03, 0.07, 0.02, 0.02, 0.02, head, false);
    rot(M(G.cone, wh, 0, 0, -0.4, 0.07, 0.22, 0.07, mid), -Math.PI / 2 - 0.2, 0, 0);
    const wg = (sx) => {
      const g = Grp(mid, sx * 0.1, 0.05, 0);
      M(G.box, gr, sx * 0.3, 0, 0, 0.55, 0.02, 0.22, g);
      M(G.box, dk, sx * 0.62, 0, 0, 0.14, 0.02, 0.18, g);
      return g;
    };
    const wL = wg(-1), wR = wg(1);
    return {
      parts: { mid, head, wingL: wL, wingR: wR },
      anim(dt, s, st) {
        const p = st.atk, d = st.dk, f = (1 - d) * Math.sin(st.t * 14) * 0.6 + d * 0.5;
        mid.position.set(0, lerp(1.6 + Math.sin(st.t * 2.2) * 0.15 - kf(p, -0.3, 1) * 0.8, 0.15, d), kf(p, -0.2, 0.9));
        mid.rotation.set(kf(p, -0.2, 0.9) + clamp(st.spd / 9, 0, 0.25), 0, d * 2.5);
        wL.rotation.z = f;
        wR.rotation.z = -f;
        head.rotation.x = Math.sin(st.t * 3) * 0.1;
      }
    };
  }, { cat: "creature", atkDur: 0.7, doc: "Meeuw (gull). Options: color, wing. Attack = swoop", partsDoc: ["mid", "head", "wingL", "wingR"] });
  def("krab", (root, o) => {
    const sh = mat(col(o.color, 12605498), { flatShading: true, roughness: 0.6 }), lt = mat(col(o.belly, 15249552), { flatShading: true }), dk = mat(4858904);
    const b = Grp(root, 0, 0, 0);
    M(G.sph, sh, 0, 0.42, 0, 0.62, 0.3, 0.48, b);
    M(G.box, lt, 0, 0.3, 0.2, 0.7, 0.1, 0.3, b);
    for (const s of [-1, 1]) {
      M(G.cyl, dk, s * 0.14, 0.68, 0.34, 0.025, 0.2, 0.025, b);
      M(G.sphLo, EYE2, s * 0.14, 0.8, 0.34, 0.05, 0.05, 0.05, b, false);
    }
    const claws = [];
    for (const s of [-1, 1]) {
      const g = Grp(b, s * 0.55, 0.5, 0.3);
      claws.push(g);
      rot(M(G.box, sh, s * 0.1, 0, 0.2, 0.12, 0.12, 0.45, g), 0, s * 0.1, 0);
      M(G.ico, sh, s * 0.1, 0, 0.55, 0.26, 0.2, 0.26, g);
      const pin = Grp(g, s * 0.1, 0, 0.62);
      rot(M(G.cone, lt, 0, 0.05, 0.2, 0.07, 0.3, 0.05, pin), Math.PI / 2, 0, 0);
      rot(M(G.cone, lt, 0, -0.05, 0.2, 0.07, 0.3, 0.05, pin), Math.PI / 2, 0, 0);
    }
    const legs = [];
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1, g = Grp(b, s * 0.5, 0.38, -0.1 - (i >> 1) * 0.18);
      legs.push(g);
      rot(M(G.box, dk, s * 0.22, -0.12, 0, 0.5, 0.05, 0.05, g), 0, 0, s * -0.8);
    }
    return {
      parts: { body: b, clawL: claws[0], clawR: claws[1], legs },
      anim(dt, s, st) {
        const a = clamp(st.spd / 3, 0, 1.3), p = st.atk, d = st.dk;
        if (a > 0.03) st.ph += dt * (5 + st.spd * 1.4);
        legs.forEach((g, i) => {
          g.rotation.z = Math.sin(st.ph + i * 1.3) * 0.25 * a;
        });
        claws[0].rotation.set(-0.1 * Math.sin(st.t * 2), 0, 0);
        claws[1].rotation.set(-0.1 * Math.sin(st.t * 2 + 1), 0, 0);
        claws[1].rotation.x += kf(p, 0.7, -0.5);
        claws[0].rotation.x += kf(p, 0.5, -0.4);
        claws[1].rotation.y = kf(p, 0.5, -0.3);
        b.position.set(0, d * -0.12, kf(p, -0.08, 0.2));
        b.rotation.z = d * 3;
        b.scale.y = 1 - d * 0.2;
        b.rotation.y = Math.sin(st.ph) * 0.04 * a;
      }
    };
  }, { cat: "creature", atkDur: 0.8, doc: "Rotskrab. Options: color, belly. Attack = claw pinch", partsDoc: ["body", "clawL", "clawR", "legs"] });
  function bipedEnemy(name, doc, hum, style, extra, cat = "creature", dur = 0.8, more) {
    def(name, (root, o, C) => {
      const h = buildHuman(root, Object.assign({}, hum, o));
      const ex = extra(h, root, o, C) || {};
      return { parts: Object.assign({}, h, ex), anim(dt, s, st) {
        animBiped(h, dt, st, s, style);
        if (more) more(dt, st, h, s);
      } };
    }, { cat, atkDur: dur, doc, partsDoc: ["body", "legL", "legR", "armL", "armR", "head"] });
  }
  bipedEnemy(
    "rifrover",
    "Rifrover (reef robber): pirate with bandana, cutlass hand and fire bottle (parts.bottle).",
    { skin: "olive", shirt: 8006186, sleeve: 14208178, pants: 2767434, boots: 2760728, hair: 1708560, hairStyle: "short", beard: "short", beardColor: 1708560, hat: "cap", hatColor: 11545130, held: "sword", heldTier: 1 },
    "slash",
    (h, root, o, C) => {
      const bottle = Grp(h.handL, 0, -0.55, 0.05);
      M(G.cyl, mat(2779706, { opacity: 0.8 }), 0, 0, 0, 0.06, 0.16, 0.06, bottle);
      M(G.cyl, mat(2779706, { opacity: 0.8 }), 0, 0.12, 0, 0.025, 0.1, 0.025, bottle);
      C.flame(bottle, 0, 0.18, 0, 0.35);
      return { bottle };
    }
  );
  bipedEnemy(
    "organist",
    "Verdronken Organist (mini-boss): translucent drowned ghost at a pipe organ. parts.organ, keys, pipes. Idle: plays; attack = chord slam.",
    { skin: 10143940, shirt: 2767434, pants: 1714744, hair: 13689056, hairStyle: "long", beard: "long", beardColor: 13689056, robe: 2109504, height: 1.15, build: "slim" },
    "slam",
    (h, root, o, C) => {
      const wood = mat(3816004, { roughness: 0.7 }), pipe = mat(10132106, { metalness: 0.7, roughness: 0.4 });
      const organ = Grp(root, 0, 0, -0.9);
      M(G.box, wood, 0, 0.55, 0, 1.9, 1.1, 0.7, organ);
      const keys = M(G.box, mat(15262932), 0, 1.15, 0.38, 1.7, 0.06, 0.3, organ);
      const pipes = [];
      for (let i = 0; i < 7; i++) pipes.push(M(G.cyl, pipe, -0.8 + i * 0.27, 1.8 + Math.abs(i - 3) * -0.12 + 0.2, -0.2, 0.09, 1.3 - Math.abs(i - 3) * 0.2, 0.09, organ));
      organ.scale.setScalar(1);
      h.body.position.set(0, 0, 0);
      root.userData.organ = organ;
      return { organ, keys, pipes };
    },
    "boss",
    1.2,
    (dt, st, h) => {
      h.body.position.z = -0.15 - st.dk * 0;
      h.armL.rotation.x = -1.3 + Math.sin(st.t * 9) * 0.15 * (1 - st.dk);
      h.armR.rotation.x = -1.3 + Math.sin(st.t * 7 + 1) * 0.15 * (1 - st.dk);
      h.body.position.y = 0.55 + Math.sin(st.t * 1.5) * 0.06 - st.dk * 0.3;
      h.body.rotation.x = 0.2 + st.dk * -1;
    }
  );
  bipedEnemy(
    "schildknaap",
    "Klokwerk Schildknaap: brass clockwork squire with tower shield (parts.shield) and sword; moves in ticks.",
    { skin: 11569738, shirt: 9071152, pants: 6967336, boots: 4864544, hair: 3811860, hairStyle: "bald", hat: "helmet", hatColor: 11569738, held: "sword", heldTier: 3, height: 1.1, build: "stout" },
    "thrust",
    (h, root, o, C) => {
      const brass = mat(12620874, { metalness: 0.8, roughness: 0.35 }), dk = mat(3812890);
      const shield = Grp(h.handL, 0, -0.45, 0.2);
      M(G.box, brass, 0, 0, 0.1, 0.62, 0.9, 0.08, shield);
      M(G.cyl, dk, 0, 0, 0.16, 0.16, 0.04, 0.16, shield).rotation.x = Math.PI / 2;
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU;
        M(G.box, dk, Math.sin(a) * 0.14, Math.cos(a) * 0.14, 0.17, 0.05, 0.05, 0.04, shield, false);
      }
      const gear = M(G.cyl, brass, 0, 1.4, -0.28, 0.32, 0.06, 0.32, h.body);
      gear.rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        M(G.box, brass, Math.cos(a) * 0.34, 1.4 + Math.sin(a) * 0.34, -0.28, 0.1, 0.1, 0.07, h.body, false);
      }
      return { shield, gear };
    },
    "creature",
    0.9,
    (dt, st, h) => {
      h.armL.rotation.set(-0.9 + Math.floor(st.t * 2) % 2 * 0.1, 0, 0);
    }
  );
  for (const mini of [false, true]) bipedEnemy(
    mini ? "echo_mini" : "echo",
    "Echo: translucent shadow copy of the player. option tool (default sword), mini=bigger (1.25x). parts.afterimage (blue ghost, trail).",
    { skin: 2106426, shirt: 1711928, pants: 1316908, boots: 1053736, hair: 1053736, hairStyle: "short", held: "sword", heldTier: 4, height: mini ? 1.25 : 1 },
    "slash",
    (h, root, o, C) => {
      const gm = C.uniq(mat(5941503, { emissive: 3832063, emissiveIntensity: 1.2, opacity: 0.14, depthWrite: false }));
      const after = Grp(root, 0, 0, -0.5);
      const ah = M(G.box, gm, 0, 1, 0, 0.5, 1.8, 0.2, after, false);
      const eyeM = glow2(8048895, 2.5);
      M(G.box, eyeM, -0.09, 0.04, 0.2, 0.07, 0.04, 0.02, h.head, false);
      M(G.box, eyeM, 0.09, 0.04, 0.2, 0.07, 0.04, 0.02, h.head, false);
      return { afterimage: after };
    },
    "creature",
    0.7,
    (dt, st, h, s) => {
    }
  );

  // src/bosses2.ts
  var THREE6 = __toESM(require_three(), 1);
  var glow3 = (hex, i = 2) => mat(hex, { emissive: hex, emissiveIntensity: i });
  extend(
    "koningStilstand",
    "kingSlime",
    {},
    { doc: "Boss 1 Koning Stilstand (DESIGN id `boss`). state.split 0..1 = 3-way split: three lobes bulge out and separate (spawn 3 koninkje at 1). state.phase 1..3.", partsDoc: ["body", "core", "eyes", "brows", "mouth", "crown", "drips", "group", "bodyMat", "lobes", "cracks"] },
    (root, o, C, res) => {
      const r = o.size, bm = res.parts.bodyMat;
      const lobes = [], cracks = [];
      const cm = C.uniq(mat(16730730, { emissive: 16722506, emissiveIntensity: 2 }));
      for (let i = 0; i < 3; i++) {
        lobes.push(M(G.sph, bm, 0, r * 0.6, 0, 0.01, 0.01, 0.01, root, false));
        const c = M(G.box, cm, 0, r * 0.85, 0, 0.05, r * 1.4, 0.05, root, false);
        c.rotation.y = i / 3 * TAU + 0.5;
        c.visible = false;
        cracks.push(c);
      }
      const base = res.anim;
      res.parts.lobes = lobes;
      res.parts.cracks = cracks;
      res.anim = (dt, s, st, m) => {
        base(dt, s, st, m);
        const k = clamp(s.split || 0, 0, 1), P = clamp(st.phase, 1, 3), g = res.parts.group;
        const warn = P === 3 ? 0.35 + 0.3 * Math.sin(st.t * 7) : 0;
        lobes.forEach((l, i) => {
          const a = i / 3 * TAU + 0.5, rr = r * (0.55 + 1.5 * k), sz = r * (0.2 + 0.55 * k + warn * 0.1) * (k > 0 || P === 3 ? 1 : 0.01);
          l.position.set(Math.sin(a) * rr, r * 0.5 * sz / r + 0.05, Math.cos(a) * rr);
          l.scale.set(sz, sz * 0.85, sz);
          cracks[i].visible = P === 3 && k < 1 && st.dk < 0.5;
          cracks[i].scale.set(0.05 + warn * 0.04, r * 1.4, 0.05);
        });
        g.scale.multiplyScalar(1 - 0.4 * k);
      };
    }
  );
  alias("boss", "koningStilstand");
  def("motmoeder", (root, o, C) => {
    const fur = mat(col(o.fur, 9075306), { flatShading: true }), furD = mat(4865588, { flatShading: true }), pale = mat(15260872);
    const wm = C.uniq(mat(col(o.wing, 6969994), { side: THREE6.DoubleSide, roughness: 0.8, flatShading: true }));
    const wm2 = C.uniq(mat(col(o.wing2, 3813458), { side: THREE6.DoubleSide, roughness: 0.8, flatShading: true }));
    const spot = C.uniq(mat(16769658, { emissive: 16760896, emissiveIntensity: 0.8 }));
    const mid = Grp(root, 0, 2.4, 0);
    const abd = M(G.sph, fur, 0, -0.1, -1, 0.55, 0.5, 1.15, mid);
    for (let i = 0; i < 4; i++) M(G.box, furD, 0, 0.35 - i * 0.04, -0.5 - i * 0.38, 0.9 - i * 0.12, 0.08, 0.1, mid, false);
    const th = M(G.sph, fur, 0, 0.05, 0, 0.6, 0.55, 0.65, mid);
    const head = Grp(mid, 0, 0.1, 0.75);
    M(G.sph, fur, 0, 0, 0, 0.38, 0.36, 0.34, head);
    const eyeM = C.uniq(mat(16765024, { emissive: 16752672, emissiveIntensity: 1.6 }));
    const eyes = [M(G.sph, eyeM, -0.24, 0.06, 0.22, 0.14, 0.17, 0.1, head, false), M(G.sph, eyeM, 0.24, 0.06, 0.22, 0.14, 0.17, 0.1, head, false)];
    const mouthM = C.uniq(mat(16771232, { emissive: 16765024, emissiveIntensity: 0.2 }));
    const mouth = rot(M(G.cone, mouthM, 0, -0.1, 0.4, 0.07, 0.4, 0.07, head, false), Math.PI / 2 + 0.5, 0, 0);
    const ant = [];
    for (const s of [-1, 1]) {
      ant.push(rot(M(G.cone, pale, s * 0.18, 0.5, 0.15, 0.1, 0.8, 0.03, head), -0.3, 0, -s * 0.5));
    }
    const wing = (sx, big, m) => {
      const g = Grp(mid, sx * 0.4, 0.3, big ? 0.15 : -0.35);
      const L = big ? 2.3 : 1.7, W = big ? 1.6 : 1.1, z0 = big ? -0.1 : -0.3;
      const a = M(G.box, m, sx * L * 0.5, 0, z0, L, 0.04, W, g);
      const tip = M(G.box, m, sx * L * 0.85, 0, z0 - W * 0.45, L * 0.45, 0.04, W * 0.5, g);
      tip.rotation.y = sx * -0.4;
      if (big) M(G.sph, spot, sx * L * 0.65, 0.04, z0 + 0.1, 0.34, 0.04, 0.34, g, false);
      return g;
    };
    const wL = wing(-1, true, wm), wR = wing(1, true, wm), hL = wing(-1, false, wm2), hR = wing(1, false, wm2);
    const chainM = mat(5921378, { metalness: 0.8, roughness: 0.4 }), chains = [];
    for (const [x, z] of [[-0.3, 0.3], [0.3, 0.3]]) {
      const c = Grp(mid, x, -0.4, z);
      chains.push(c);
      for (let i = 0; i < 2; i++) M(G.torus, chainM, 0, -0.2 - i * 0.25, 0, 0.1, 0.1, 0.1, c, false).rotation.y = i * 1.57;
      M(G.cyl, chainM, 0, -0.85, 0, 0.1, 0.06, 0.1, c);
    }
    const dust = [];
    for (let i = 0; i < 6; i++) dust.push(M(G.oct, glow3(16771232, 1.2), 0, 0, 0, 0.05, 0.05, 0.05, root, false));
    return {
      parts: { mid, head, thorax: th, abdomen: abd, wingL: wL, wingR: wR, hindL: hL, hindR: hR, antennae: ant, eyes, mouth, chains, dust, wingMat: wm, eyeMat: eyeM },
      anim(dt, s, st) {
        const p = st.atk, d = st.dk, P = clamp(st.phase, 1, 3), t = st.t, sp = 7 + P * 2;
        const grounded = s.open ? 1 : 0;
        const f = (1 - d) * Math.sin(t * sp) * (0.75 - 0.5 * grounded);
        const dive = p > 0 ? p < 0.5 ? sm(p / 0.5) : 1 - sm((p - 0.5) / 0.4) : 0;
        mid.position.set(0, lerp(2.4 + Math.sin(t * 1.6) * 0.18 - dive * 1.9 - grounded * 1.9, 0.5, d), kf(p, -0.4, 1.4));
        mid.rotation.set(kf(p, -0.2, 0.9) + clamp(st.spd / 8, 0, 0.2), 0, d * 0.4);
        wL.rotation.z = f;
        wR.rotation.z = -f;
        hL.rotation.z = f * 0.8 + 0.1;
        hR.rotation.z = -f * 0.8 - 0.1;
        wL.rotation.y = f * 0.15;
        wR.rotation.y = -f * 0.15;
        head.rotation.x = 0.2 + Math.sin(t * 2) * 0.05;
        ant.forEach((a, i) => a.rotation.x = -0.3 + Math.sin(t * 3 + i) * 0.2);
        mouthM.emissiveIntensity = 0.2 + (s.telegraph || 0) * 2.5;
        setE0(eyeM, P === 3 ? 16726570 : 16752672, 1.6 + (P - 1) * 0.5);
        setE0(wm, P === 3 ? 5249594 : 0, 1);
        for (let i = 0; i < dust.length; i++) {
          const q = (t * 0.5 + i / dust.length) % 1, a = i * 2.4 + t * 0.6, on = P >= 2 ? 1 : 0;
          dust[i].position.set(Math.cos(a) * (1.2 + q), mid.position.y - q * 1.6 + 0.4, Math.sin(a) * (1.2 + q) - 0.3);
          dust[i].scale.setScalar(0.06 * (1 - q) * on * (1 - d));
          dust[i].rotation.y = t * 3;
        }
        chains.forEach((c, i) => c.rotation.z = Math.sin(t * 2 + i) * 0.15);
      }
    };
  }, { cat: "boss", atkDur: 1.5, doc: "Boss 2 De Motmoeder (giant moth, 4.6 wide). Flies at y~2.4; attack = dive (state.open=true keeps her landed for the punish window). state.phase: 2 adds falling glitter dust, 3 red eyes. telegraph = mouth glow (light-eating).", partsDoc: ["mid", "head", "thorax", "abdomen", "wingL", "wingR", "hindL", "hindR", "antennae", "eyes", "mouth", "chains", "dust"] });
  def("mor", (root, o, C) => {
    const sh = mat(col(o.shell, 12618298), { metalness: 0.7, roughness: 0.45, flatShading: true }), shD = mat(8018468, { metalness: 0.6, roughness: 0.5 });
    const crab = mat(col(o.body, 10111546), { flatShading: true, roughness: 0.7 }), crabL = mat(13671034, { flatShading: true });
    const barn = mat(12103840, { flatShading: true }), alg = mat(3103290, { flatShading: true });
    const b = Grp(root), S = 1;
    const shell = Grp(b, 0, 0.9, -0.9);
    shell.rotation.x = 0;
    const bell = Grp(shell);
    M(G.frus, sh, 0, 1.7, 0, 1.95, 3, 1.95, bell);
    M(G.hemi, sh, 0, 3.15, 0, 1.4, 0.9, 1.4, bell);
    const rim = M(G.torus, shD, 0, 0.2, 0, 1.97, 1.97, 1.2, bell);
    rim.rotation.x = Math.PI / 2;
    M(G.torus, shD, 0, 1.9, 0, 1.55, 1.55, 1.2, bell).rotation.x = Math.PI / 2;
    M(G.cyl, shD, 0, 4.1, 0, 0.15, 0.4, 0.15, bell);
    const clapper = Grp(bell, 0, 0.35, 0);
    M(G.cyl, shD, 0, -0.25, 0, 0.08, 0.5, 0.08, clapper);
    M(G.sph, shD, 0, -0.5, 0, 0.25, 0.25, 0.25, clapper);
    const plateM = C.uniq(mat(7004368, { emissive: 2142368, emissiveIntensity: 1.6, flatShading: true, roughness: 0.5 }));
    const plates = [];
    [[0.6, 1.2, 1.7], [-0.9, 2.2, 1.35], [0.3, 2.9, -1.15]].forEach(([x, y, z], i) => {
      const pm = M(G.dode, plateM, x * 1, y, z * 0.9, 0.5, 0.42, 0.3, bell);
      pm.lookAt(x * 3, y, z * 3);
      plates.push(pm);
      M(G.coneLo, barn, x * 1.1, y + 0.3, z * 1, 0.18, 0.3, 0.18, bell);
    });
    for (let i = 0; i < 1; i++) {
      const a = i * 1.3 + 0.4;
      M(G.coneLo, barn, Math.sin(a) * 1.5, 0.6 + i * 0.4, Math.cos(a) * 1.5, 0.16, 0.26, 0.16, bell);
    }
    M(G.sph, alg, -1.2, 0.45, 1, 0.4, 0.2, 0.3, bell, false);
    const crabB = Grp(b, 0, 0, 0);
    M(G.sph, crab, 0, 0.9, 0.9, 1.1, 0.65, 1.2, crabB);
    const face = Grp(crabB, 0, 1, 1.9);
    M(G.sph, crab, 0, 0, 0, 0.7, 0.45, 0.45, face);
    const eyeM = C.uniq(mat(16769120, { emissive: 16752672, emissiveIntensity: 1.2 })), eyes = [];
    const stalks = [];
    for (const s of [-1, 1]) {
      const g = Grp(face, s * 0.38, 0.2, 0.2);
      stalks.push(g);
      M(G.cyl, crabL, 0, 0.25, 0, 0.06, 0.5, 0.06, g);
      eyes.push(M(G.sph, eyeM, 0, 0.55, 0.03, 0.17, 0.17, 0.17, g, false));
      M(G.sphLo, EYE3, 0, 0.55, 0.16, 0.07, 0.07, 0.04, g, false);
    }
    const mouth = M(G.box, mat(2756106), 0, -0.1, 0.43, 0.7, 0.12, 0.05, face, false);
    const claw = (sx, big) => {
      const g = Grp(crabB, sx * 1.4, 1, 1.4);
      seg(g, G.cylLo, crab, 0, 0, 0, sx * 0.4, 0.1, 0.8, 0.2 * big);
      const hand = Grp(g, sx * 0.4, 0.1, 0.8);
      M(G.ico, crab, 0, 0, 0.5 * big, 0.7 * big, 0.5 * big, 0.75 * big, hand);
      const up = Grp(hand, 0, 0.12 * big, 0.8 * big), lo = Grp(hand, 0, -0.12 * big, 0.8 * big);
      rot(M(G.cone, crabL, 0, 0, 0.5 * big, 0.2 * big, 0.9 * big, 0.12 * big, up), Math.PI / 2, 0, 0);
      rot(M(G.cone, crabL, 0, 0, 0.5 * big, 0.2 * big, 0.9 * big, 0.12 * big, lo), Math.PI / 2, 0, 0);
      return { g, up, lo };
    };
    const cL = claw(-1, 1.5), cR = claw(1, 1);
    const legs = [];
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1, g = Grp(crabB, s * 1, 0.7, 1 - (i >> 1) * 0.9);
      legs.push(g);
      rot(M(G.cylLo, crab, s * 0.55, -0.3, 0, 0.11, 1.4, 0.11, g), 0, 0, s * 0.9);
    }
    const chainM = mat(4868690, { metalness: 0.8, roughness: 0.4 }), chains = [];
    for (const s of [-1, 1]) {
      const c = Grp(crabB, s * 0.9, 1.3, 0.2);
      chains.push(c);
      for (let i = 0; i < 2; i++) M(G.torus, chainM, s * 0.2 * i, 0, -i * 0.28, 0.14, 0.14, 0.14, c, false).rotation.y = i * 1.57;
    }
    return {
      parts: { body: b, crabBody: crabB, shell, bell, clapper, plates, face, mouth, eyes, stalks, clawL: cL.g, clawR: cR.g, clawLUp: cL.up, clawLLow: cL.lo, legs, chains, plateMat: plateM },
      api(m) {
        m.setPlates = (n) => plates.forEach((pl, i) => {
          pl.visible = i < n;
        });
      },
      anim(dt, s, st) {
        const a = clamp(st.spd / 5, 0, 1.3), p = st.atk, d = st.dk, P = clamp(st.phase, 1, 3), t = st.t;
        if (a > 0.03) st.ph += dt * (2 + st.spd * 0.5);
        legs.forEach((g, i) => {
          g.rotation.x = Math.sin(st.ph + i % 3 * 2.1) * 0.35 * a;
        });
        const slam = kf(p, 0.9, -0.2), ring = p > 0 ? Math.sin(clamp(p, 0, 1) * Math.PI) : 0;
        cL.g.rotation.x = -slam * 1.3 - 0.1 + Math.sin(t * 1.5) * 0.04;
        cL.g.position.y = 1 + (slam > 0 ? slam : 0) * 1.2;
        cR.g.rotation.x = Math.sin(t * 1.3 + 1) * 0.06;
        cL.up.rotation.x = -0.2 - slam * 0.2;
        cL.lo.rotation.x = 0.2;
        clapper.rotation.z = Math.sin(t * (s.telegraph ? 14 : 2)) * (0.1 + (s.telegraph || 0) * 0.5);
        bell.rotation.set(0, 0, Math.sin(t * 1.2) * 0.02 + (s.telegraph || 0) * Math.sin(t * 20) * 0.015);
        shell.position.y = 0.9 + Math.sin(t * 0.9 + 1) * 0.04;
        crabB.position.y = Math.sin(t * 0.9) * 0.05 + Math.abs(Math.cos(st.ph)) * 0.08 * a - d * 0.5;
        face.rotation.x = Math.sin(t * 0.8) * 0.04;
        stalks.forEach((g, i) => g.rotation.z = (i ? 1 : -1) * (0.15 + Math.sin(t * 1.7 + i) * 0.08));
        mouth.scale.y = 0.12 + kf(p, 0, 0.4) * 0.3;
        setE0(eyeM, P === 3 ? 16726570 : 16752672, 1.2 + (P - 1) * 0.5);
        plateM.emissiveIntensity = 1.2 + Math.sin(t * 3) * 0.4;
        chains.forEach((c, i) => c.rotation.y = Math.sin(t * 2 + i) * 0.08);
        b.rotation.z = d * 0.5;
        b.position.y = -d * 0.4;
        b.scale.y = 1 - d * 0.1;
      }
    };
  }, { cat: "boss", atkDur: 1.4, doc: "Boss 3 Mor (~4.6 tall, ~6 long): hermit crab wearing a drowned church bell. 3 glowing barnacle plates (parts.plates, model.setPlates(n)), chained. attack = claw slam; telegraph = bell clapper rings. phase 3 red eyes.", partsDoc: ["body", "crabBody", "shell", "bell", "clapper", "plates", "face", "mouth", "eyes", "stalks", "clawL", "clawR", "legs", "chains"] });
  var EYE3 = mat(922639, { roughness: 0.25 });
  def("reina", (root, o, C) => {
    const style = o.attackStyle || "slash";
    const h = buildHuman(root, { skin: "fair", shirt: 15265524, sleeve: 15265524, pants: 13621476, boots: 10135740, belt: 6978198, hair: 14739696, hairStyle: "bun", robe: 14674162, cape: 9085128, apron: 0, height: 1.08, build: "slim", held: o.style === "staff" ? "staff" : o.style === "bow" ? "bow" : "sword", heldTier: 4, hat: "none", beard: "none" });
    const root2 = Grp(root);
    const halo = Grp(root, 0, 2.25, -0.35);
    halo.rotation.x = -0.15;
    const gold = mat(14212328, { metalness: 0.9, roughness: 0.25 }), tick = mat(3820138);
    const ring = M(G.torus, gold, 0, 0, 0, 0.85, 0.85, 1.4, halo);
    ring.scale.set(0.85, 0.85, 1.4);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * TAU;
      M(G.box, tick, Math.sin(a) * 0.85, Math.cos(a) * 1.2, 0, 0.06, 0.16, 0.05, halo, false).rotation.z = -a;
    }
    const handM = C.uniq(mat(11069695, { emissive: 6340863, emissiveIntensity: 1.5 }));
    const hand1 = Grp(halo);
    const hand2 = Grp(halo);
    M(G.box, handM, 0, 0.3, 0, 0.04, 0.6, 0.04, hand1, false);
    M(G.box, handM, 0, 0.2, 0, 0.05, 0.4, 0.05, hand2, false);
    const gm = C.uniq(mat(10148095, { emissive: 4889343, emissiveIntensity: 0.6, opacity: 0, depthWrite: false, roughness: 0.1 }));
    const shield = M(G.sph, gm, 0, 1.15, 0, 1.05, 1.5, 1.05, root, false);
    const iceM = C.uniq(mat(12578815, { emissive: 6342911, emissiveIntensity: 0.9, flatShading: true, roughness: 0.2, opacity: 0.9 }));
    const ice = [];
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * 0.6;
      const m = rot(M(G.coneLo, iceM, Math.sin(a) * 0.5, 2 + Math.cos(a) * 0.1, -0.5, 0.09, 0.55, 0.09, h.body), -0.4, 0, -a * 0.6);
      m.visible = false;
      ice.push(m);
    }
    const eyeG = glow3(10148095, 2);
    M(G.box, eyeG, -0.09, 0.04, 0.2, 0.07, 0.03, 0.02, h.head, false);
    M(G.box, eyeG, 0.09, 0.04, 0.2, 0.07, 0.03, 0.02, h.head, false);
    return {
      parts: Object.assign({}, h, { halo, ring, minuteHand: hand1, hourHand: hand2, shield, shieldMat: gm, ice }),
      anim(dt, s, st) {
        const P = clamp(st.phase, 1, 3), t = st.t;
        animBiped(h, dt, st, s, style, 0.8);
        halo.position.y = 2.25 * 1.08 + Math.sin(t * 1.4) * 0.05 - st.dk * 1;
        halo.rotation.y = Math.sin(t * 0.5) * 0.1;
        hand1.rotation.z = -t * (0.3 + P * 0.4 + (s.telegraph || 0) * 3);
        hand2.rotation.z = -t * (0.03 + P * 0.04);
        gm.opacity = P === 3 ? 0.18 + 0.06 * Math.sin(t * 4) : 0;
        shield.visible = P === 3 && st.dk < 0.9;
        setE0(handM, P === 3 ? 16744608 : 6340863, 1.5 + (s.telegraph || 0) * 2);
        ice.forEach((m) => m.visible = P >= 2);
        h.body.position.y += Math.sin(t * 1.4) * 0.03 * (1 - st.dk);
        h.armL.rotation.z -= 0.15;
        h.armR.rotation.z += 0.15;
      }
    };
  }, { cat: "boss", atkDur: 0.9, defaults: { style: "slash" }, doc: "Boss 4 Reina de Volmaakte (~2.3 tall). Options: style slash|bow|staff (copies the player style; attackStyle override). halo with minute/hour hands, phase 2 ice crests, phase 3 shield dome (parts.shield) + pink hands. telegraph = hands spin faster.", partsDoc: ["body", "legL", "legR", "armL", "armR", "head", "hand", "halo", "ring", "minuteHand", "hourHand", "shield", "ice"] });

  // src/props_nature.ts
  var fm = (hex, o = {}) => mat(hex, Object.assign({ flatShading: true }, o));
  var glow4 = (hex, i = 2) => mat(hex, { emissive: hex, emissiveIntensity: i });
  function tk(st, target, dt, rate = 8) {
    st.k += ((target ? 1 : 0) - st.k) * Math.min(1, dt * rate);
    return st.k;
  }
  def("tree", (root, o, C) => {
    const sz = o.size, b = Grp(root);
    b.scale.setScalar(sz);
    const bark = fm(PAL.bark), lf = [fm(col(o.leaf, PAL.leaf)), fm(col(o.leaf2, PAL.leaf2))];
    const trunkG = Grp(b);
    M(G.frusLo, bark, 0, 0.7, 0, 0.3, 1.4, 0.3, trunkG);
    for (const a of [0.5, 2.6, 4.4]) rot(M(G.coneLo, bark, Math.sin(a) * 0.2, 0.08, Math.cos(a) * 0.2, 0.1, 0.35, 0.1, trunkG), 0.4 * Math.cos(a), 0, -0.4 * Math.sin(a));
    const can = Grp(b);
    M(G.ico, lf[0], 0, 2.1, 0, 0.95, 0.85, 0.95, can);
    M(G.ico, lf[1], -0.5, 1.75, 0.3, 0.65, 0.55, 0.65, can);
    M(G.ico, lf[1], 0.55, 1.85, -0.25, 0.6, 0.55, 0.6, can);
    M(G.ico, lf[0], 0.1, 2.65, 0.1, 0.55, 0.45, 0.55, can);
    if (o.snow) M(G.hemi, mat(PAL.snow), 0, 2.45, 0, 0.8, 0.45, 0.8, can);
    if (o.apples) for (const [x, y, z] of [[0.7, 2, 0.5], [-0.6, 1.8, 0.7], [0.2, 2.4, -0.8]]) M(G.sphLo, mat(13122090), x, y, z, 0.1, 0.1, 0.1, can, false);
    return {
      parts: { trunk: trunkG, canopy: can },
      anim(dt, s, st) {
        const k = tk(st, s.depleted, dt, 6), hit = s.hit ? 1 : 0, t = st.t;
        can.rotation.z = Math.sin(t * 0.9 + 1) * 0.015 + hit * Math.sin(t * 40) * 0.05;
        can.rotation.x = Math.sin(t * 0.7) * 0.012;
        can.visible = k < 0.5;
        trunkG.scale.y = lerp(1, 0.28, sm(k));
        trunkG.position.x = hit * Math.sin(t * 40) * 0.02;
      }
    };
  }, { cat: "nature", instance: true, defaults: { size: 1 }, doc: "Oak/birch-like tree (~3.4 tall). Options: size, leaf, leaf2, snow, apples. state.depleted = stump, state.hit = shake", partsDoc: ["trunk", "canopy"] });
  def("pine", (root, o) => {
    const sz = o.size, b = Grp(root);
    b.scale.setScalar(sz);
    M(G.cylLo, fm(PAL.bark), 0, 0.5, 0, 0.18, 1, 0.18, b);
    const g1 = fm(col(o.leaf, PAL.pine)), g2 = fm(col(o.leaf2, PAL.pine2));
    const can = Grp(b);
    for (let i = 0; i < 4; i++) {
      M(G.coneLo, i % 2 ? g2 : g1, 0, 1.2 + i * 0.7, 0, 1 - i * 0.2, 1.1, 1 - i * 0.2, can);
      if (o.snow) M(G.coneLo, mat(PAL.snow), 0, 1.38 + i * 0.7, 0, 0.84 - i * 0.18, 0.8, 0.84 - i * 0.18, can, false);
    }
    return { parts: { canopy: can }, anim(dt, s, st) {
      can.rotation.z = Math.sin(st.t * 1.1 + b.id) * 0.012 + (s.hit ? Math.sin(st.t * 40) * 0.04 : 0);
      b.scale.y = sz * (s.depleted ? 0.3 : 1);
      can.visible = !s.depleted;
    } };
  }, { cat: "nature", instance: true, defaults: { size: 1 }, doc: "Pine (~4 tall). Options: size, leaf, leaf2, snow (Klokkenpiek)", partsDoc: ["canopy"] });
  def("darkTree", (root, o, C) => {
    const sz = o.size, b = Grp(root);
    b.scale.setScalar(sz);
    const bark = fm(3024432);
    seg(b, G.cylLo, bark, 0, 0, 0, 0.25, 1.2, 0.1, 0.22);
    seg(b, G.cylLo, bark, 0.25, 1.2, 0.1, -0.1, 2.3, -0.1, 0.16);
    seg(b, G.cylLo, bark, 0.15, 1.5, 0.1, 0.9, 2.2, 0.3, 0.07);
    seg(b, G.cylLo, bark, -0.05, 2, -0.1, -0.8, 2.7, -0.2, 0.07);
    const can = Grp(b), lf = fm(col(o.leaf, 2763338)), lf2 = fm(3812954);
    M(G.ico, lf, -0.1, 2.9, 0, 1, 0.7, 1, can);
    M(G.ico, lf2, 0.7, 2.5, 0.3, 0.55, 0.4, 0.55, can);
    M(G.ico, lf2, -0.9, 2.5, -0.1, 0.5, 0.4, 0.5, can);
    const gl = C.uniq(mat(11569919, { emissive: 9462015, emissiveIntensity: 1.5 })), orbs = [];
    for (const [x, y, z] of [[0.5, 2.1, 0.6], [-0.6, 2.2, 0.4], [0.1, 1.9, -0.7]]) {
      M(G.cyl, fm(5925456), x, y + 0.25, z, 0.01, 0.4, 0.01, can, false);
      orbs.push(M(G.sphLo, gl, x, y, z, 0.1, 0.1, 0.1, can, false));
    }
    return { parts: { canopy: can, orbs }, anim(dt, s, st) {
      can.rotation.z = Math.sin(st.t * 0.8) * 0.02;
      gl.emissiveIntensity = 1.2 + Math.sin(st.t * 2) * 0.5;
      orbs.forEach((m, i) => m.position.y = 2.1 + Math.sin(st.t * 1.5 + i) * 0.04);
    } };
  }, { cat: "nature", instance: true, defaults: { size: 1 }, doc: "Twisted dark-forest tree with violet glow-fruit (Schemerwoud). Options: size, leaf", partsDoc: ["canopy", "orbs"] });
  def("deadTree", (root, o) => {
    const b = Grp(root);
    b.scale.setScalar(o.size);
    const bark = fm(o.snow ? 4866120 : 4865590);
    seg(b, G.cylLo, bark, 0, 0, 0, 0.1, 1.6, 0, 0.2);
    seg(b, G.cylLo, bark, 0.1, 1.2, 0, 0.9, 2.1, 0.2, 0.08);
    seg(b, G.cylLo, bark, 0.1, 1.5, 0, -0.7, 2.3, -0.2, 0.08);
    seg(b, G.cylLo, bark, 0.1, 1.6, 0, 0.1, 2.5, -0.3, 0.07);
    seg(b, G.cylLo, bark, 0.6, 1.8, 0.15, 0.9, 2.6, 0.3, 0.04);
    if (o.snow) for (const [x, y] of [[0.1, 1.65], [0.5, 1.85]]) M(G.hemi, mat(PAL.snow), x, y, 0, 0.2, 0.1, 0.2, b, false);
    return {};
  }, { cat: "nature", instance: true, defaults: { size: 1 }, doc: "Bare dead tree. Options: size, snow", partsDoc: [] });
  def("palm", (root, o) => {
    const b = Grp(root);
    b.scale.setScalar(o.size);
    const bark = fm(9071172), lf = fm(4885066);
    const pts = [[0, 0, 0], [0.1, 0.9, 0], [0.35, 1.7, 0], [0.75, 2.4, 0]];
    for (let i = 0; i < 3; i++) seg(b, G.cylLo, bark, pts[i][0], pts[i][1], 0, pts[i + 1][0], pts[i + 1][1], 0, 0.14 - i * 0.02);
    const crown = Grp(b, 0.75, 2.4, 0), fr = [];
    for (let i = 0; i < 7; i++) {
      const g = Grp(crown);
      g.rotation.y = i / 7 * TAU;
      fr.push(g);
      M(G.box, lf, 0, 0, 0.55, 0.28, 0.03, 1.1, g).rotation.x = 0.5;
    }
    for (const [x, z] of [[0.05, 0.1], [-0.07, -0.05]]) M(G.sphLo, fm(6965802), x, -0.1, z, 0.1, 0.1, 0.1, crown);
    return { parts: { crown, fronds: fr }, anim(dt, s, st) {
      fr.forEach((g, i) => g.rotation.x = Math.sin(st.t * 1.3 + i) * 0.05);
    } };
  }, { cat: "nature", instance: true, defaults: { size: 1 }, doc: "Coast palm (~3.2 tall). Options: size", partsDoc: ["crown", "fronds"] });
  def("bush", (root, o) => {
    const l = fm(col(o.leaf, PAL.leaf2)), l2 = fm(col(o.leaf2, PAL.moss)), b = Grp(root);
    b.scale.setScalar(o.size);
    M(G.ico, l, 0, 0.4, 0, 0.55, 0.42, 0.5, b);
    M(G.ico, l2, 0.4, 0.3, 0.2, 0.35, 0.3, 0.35, b);
    M(G.ico, l2, -0.35, 0.3, -0.2, 0.32, 0.28, 0.32, b);
    if (o.berries) for (const [x, y, z] of [[0.3, 0.55, 0.4], [-0.3, 0.5, 0.35], [0.05, 0.75, 0.1], [0.5, 0.35, -0.1]]) M(G.sphLo, mat(col(o.berries, 12593738)), x, y, z, 0.07, 0.07, 0.07, b, false);
    if (o.snow) M(G.hemi, mat(PAL.snow), 0, 0.7, 0, 0.4, 0.15, 0.36, b, false);
    return {};
  }, { cat: "nature", instance: true, defaults: { size: 1 }, doc: "Bush. Options: size, leaf, leaf2, berries (color hex => berry bush), snow", partsDoc: [] });
  def("flowers", (root, o) => {
    const cols = [15781952, 14703242, 15790320, 6982399], st = fm(4880944);
    const g = Grp(root);
    g.scale.setScalar(o.size);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.7, r = 0.1 + i % 3 * 0.12, x = Math.sin(a) * r, z = Math.cos(a) * r, h = 0.3 + i % 2 * 0.12;
      M(G.cyl, st, x, h / 2, z, 0.012, h, 0.012, g, false);
      M(G.oct, mat(col(o.color, cols[i % 4])), x, h + 0.03, z, 0.06, 0.04, 0.06, g, false);
    }
    M(G.ico, st, 0, 0.06, 0, 0.3, 0.07, 0.3, g, false);
    return { anim(dt, s, st2) {
      g.rotation.z = Math.sin(st2.t * 1.5) * 0.03;
    } };
  }, { cat: "nature", instance: true, defaults: { size: 1 }, doc: "Flower patch. Options: color, size", partsDoc: [] });
  def("reeds", (root, o) => {
    const g = Grp(root), s = fm(col(o.color, 8034890)), br = mat(6965802), blades = [];
    for (let i = 0; i < 7; i++) {
      const a = i * 2.1, r = 0.05 + i % 4 * 0.08, h = 0.9 + i % 3 * 0.3;
      const m = M(G.cylLo, s, Math.sin(a) * r, h / 2, Math.cos(a) * r, 0.02, h, 0.02, g, false);
      blades.push(m);
      if (i % 2) M(G.cylLo, br, Math.sin(a) * r, h, Math.cos(a) * r, 0.045, 0.2, 0.045, g, false);
    }
    return { anim(dt, s2, st) {
      g.rotation.z = Math.sin(st.t * 1.2) * 0.04;
    } };
  }, { cat: "nature", instance: true, doc: "Reeds / cattails (bog, coast). Options: color" });
  def("tallGrass", (root, o) => {
    const g = Grp(root), s = fm(col(o.color, 6987840)), s2 = fm(col(o.color2, 9093200));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 0.08 + i % 3 * 0.1;
      const m = rot(M(G.coneLo, i % 2 ? s : s2, Math.sin(a) * r, 0.25, Math.cos(a) * r, 0.05, 0.5 + i % 3 * 0.1, 0.02, g, false), Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2);
      m.rotation.y = a;
    }
    return { anim(dt, s3, st) {
      g.rotation.z = Math.sin(st.t * 1.8) * 0.05;
    } };
  }, { cat: "nature", instance: true, doc: "Tall grass tuft. Options: color, color2" });
  def("rock", (root, o) => {
    const c = col(o.color, PAL.stone), m = fm(c), m2 = fm(col(o.color2, PAL.stoneLight)), b = Grp(root);
    b.scale.setScalar(o.size);
    rot(M(G.dode, m, 0, 0.35, 0, 0.7, 0.5, 0.6, b), 0.2, 0.5, 0.1);
    rot(M(G.ico, m2, 0.55, 0.2, 0.25, 0.35, 0.26, 0.32, b), 0, 1, 0);
    rot(M(G.ico, m, -0.5, 0.18, -0.2, 0.3, 0.22, 0.28, b), 0.3, 2, 0);
    if (o.moss) M(G.hemi, fm(PAL.moss), 0, 0.68, 0, 0.45, 0.14, 0.4, b, false);
    if (o.snow) M(G.hemi, mat(PAL.snow), 0, 0.72, 0, 0.5, 0.2, 0.44, b, false);
    return {};
  }, { cat: "nature", instance: true, defaults: { size: 1 }, doc: "Rock cluster (~0.9 tall). Options: size (2 = boulder), color, color2, moss, snow", partsDoc: [] });
  var ORE_C = { koper: 13203274, ijzer: 11051176, steen: 10130826, zilver: 13623536, maanzilver: 10477808, vonkstaal: 11569919, zout: 15790320 };
  def("ore", (root, o, C) => {
    const kind = ORE_C[o.kind] !== void 0 ? o.kind : "koper", c = ORE_C[kind], emi = kind === "maanzilver" || kind === "vonkstaal";
    const b = Grp(root);
    b.scale.setScalar(o.size);
    const rk = fm(6973024), dull = fm(5657166);
    const body = M(G.dode, rk, 0, 0.4, 0, 0.7, 0.55, 0.62, b);
    rot(body, 0.1, 0.6, 0);
    rot(M(G.ico, rk, 0.5, 0.2, 0.3, 0.3, 0.25, 0.3, b), 0, 1, 0);
    const nug = C.uniq(mat(c, { flatShading: true, metalness: kind === "zout" ? 0 : 0.6, roughness: 0.4, emissive: emi ? c : void 0, emissiveIntensity: emi ? 0.8 : void 0 })), ng = [];
    for (const [x, y, z, s] of [[0.3, 0.72, 0.3, 0.2], [-0.35, 0.5, 0.4, 0.17], [0.1, 0.35, 0.55, 0.15], [-0.4, 0.75, -0.1, 0.16], [0.5, 0.45, -0.1, 0.14]]) ng.push(rot(M(G.oct, nug, x, y, z, s, s * 1.3, s, b), 0.3, x * 3, 0));
    return { parts: { nuggets: ng, mat: nug }, anim(dt, s, st) {
      const k = tk(st, s.depleted, dt, 6);
      ng.forEach((m) => m.visible = k < 0.5);
      b.scale.setScalar(o.size * (1 - 0.15 * k));
      if (emi) setE0(nug, c, (0.6 + Math.sin(st.t * 2) * 0.25) * (1 - k));
      const hit = s.hit ? Math.sin(st.t * 45) * 0.02 : 0;
      b.position.x = hit;
    } };
  }, { cat: "nature", instance: true, defaults: { size: 1, kind: "koper" }, doc: "Ore rock. Options: kind koper|ijzer|steen|zilver|maanzilver|vonkstaal|zout, size. state.depleted = nuggets gone, state.hit = shake", partsDoc: ["nuggets"] });
  def("iceRock", (root, o, C) => {
    const b = Grp(root);
    b.scale.setScalar(o.size);
    const im = C.uniq(mat(12578815, { flatShading: true, roughness: 0.15, opacity: 0.85, emissive: 4889343, emissiveIntensity: 0.3 }));
    rot(M(G.oct, im, 0, 0.6, 0, 0.45, 0.9, 0.45, b), 0.1, 0.4, 0.1);
    rot(M(G.oct, im, 0.5, 0.35, 0.2, 0.28, 0.6, 0.28, b), 0, 1, -0.2);
    rot(M(G.oct, im, -0.45, 0.3, -0.1, 0.25, 0.5, 0.25, b), 0.1, 2, 0.3);
    M(G.hemi, mat(PAL.snow), 0, 0, 0, 0.9, 0.12, 0.9, b, false);
    return { anim(dt, s, st) {
      im.emissiveIntensity = 0.3 + Math.sin(st.t * 1.5) * 0.12;
    } };
  }, { cat: "nature", instance: true, defaults: { size: 1 }, doc: "Ice crystal cluster (Klokkenpiek). Options: size" });
  def("saltCrystal", (root, o, C) => {
    const b = Grp(root);
    b.scale.setScalar(o.size);
    const sm22 = mat(16053488, { flatShading: true, roughness: 0.25, opacity: 0.92 });
    for (const [x, z, h, rx, rz] of [[0, 0, 0.9, 0.1, 0], [0.3, 0.1, 0.6, -0.3, 0.3], [-0.28, 0.05, 0.5, 0.2, -0.4], [0.05, -0.3, 0.55, -0.4, 0.1]]) rot(M(G.cylLo, sm22, x, h / 2, z, 0.12, h, 0.12, b), rx, 0, rz);
    M(G.dode, fm(10129280), 0, 0.1, 0, 0.5, 0.15, 0.45, b);
    return {};
  }, { cat: "nature", instance: true, defaults: { size: 1 }, doc: "Salt crystals (Zoutkust)" });
  def("shell", (root, o) => {
    const b = Grp(root);
    b.scale.setScalar(o.size);
    const c = col(o.color, 15775912), m = mat(c, { flatShading: true, roughness: 0.4 }), m2 = mat(16773344, { flatShading: true });
    const f = Grp(b, 0, 0.05, 0);
    rot(M(G.hemi, m, 0, 0, 0, 0.3, 0.2, 0.26, f), 0.3, 0, 0);
    for (let i = -2; i <= 2; i++) rot(M(G.box, m2, i * 0.1, 0.12, 0, 0.015, 0.02, 0.26, f, false), 0.3, i * 0.2, 0);
    if (o.glow) {
      const g = glow4(8060888, 1.2);
      M(G.sphLo, g, 0, 0.35, 0, 0.07, 0.07, 0.07, b, false);
    }
    return {};
  }, { cat: "nature", instance: true, defaults: { size: 1 }, doc: "Seashell. Options: color, size, glow (herinneringsschelp)" });
  def("tideMarker", (root, o, C) => {
    const b = Grp(root), post = mat(5917240), band = [3832512, 3840704, 14729280, 12599338];
    M(G.cylLo, post, 0, 1.25, 0, 0.1, 2.5, 0.1, b);
    M(G.box, mat(6969928), 0, 0.05, 0, 0.5, 0.1, 0.5, b);
    for (let i = 0; i < 4; i++) {
      M(G.box, mat(band[i]), 0, 0.55 + i * 0.5, 0.1, 0.2, 0.12, 0.04, b, false);
      M(G.box, mat(15790320), 0, 0.55 + i * 0.5, 0.125, 0.12, 0.02, 0.02, b, false);
    }
    const ptr = Grp(b, 0, 0.5, 0.14), pm = C.uniq(mat(7397631, { emissive: 3191008, emissiveIntensity: 1.2 }));
    M(G.pyr, pm, 0, 0, 0, 0.2, 0.18, 0.06, ptr, false).rotation.z = -Math.PI / 2;
    return { parts: { pointer: ptr }, anim(dt, s, st) {
      const lv = o.level !== void 0 ? o.level : s.level || 0;
      ptr.position.y = lerp(ptr.position.y, 0.5 + clamp(lv, 0, 3) * 0.5, Math.min(1, dt * 4));
    } };
  }, { cat: "nature", instance: false, defaults: { level: 0 }, doc: "Tide level post, 4 coloured bands. parts.pointer moves with option/state level 0..3 (pass state.level)", partsDoc: ["pointer"] });
  def("net", (root, o) => {
    const b = Grp(root), wood = mat(PAL.wood), rope = mat(PAL.rope), twine = mat(13154440, { opacity: 0.8 });
    for (const x of [-1.2, 1.2]) M(G.cylLo, wood, x, 0.9, 0, 0.06, 1.8, 0.06, b);
    M(G.cylLo, wood, 0, 1.7, 0, 0.03, 2.4, 0.03, b).rotation.z = Math.PI / 2;
    const sag = Grp(b);
    for (let i = 0; i < 7; i++) {
      const x = -1 + i * 0.33;
      M(G.box, twine, x, 1 - Math.sin(i / 6 * Math.PI) * -0, 0, 0.015, 1.4 - Math.sin(i / 6 * Math.PI) * 0.15, 0.015, sag, false).position.y = 0.95;
    }
    for (let j = 0; j < 4; j++) M(G.box, twine, 0, 0.5 + j * 0.3, 0, 2.2, 0.015, 0.015, sag, false);
    for (const [x, y] of [[-0.6, 0.45], [0.4, 0.5], [0.9, 0.7]]) M(G.sphLo, mat(14207136), x, y, 0.02, 0.06, 0.06, 0.06, sag, false);
    M(G.sphLo, mat(13650474), -0.9, 0.5, 0.03, 0.08, 0.08, 0.08, sag, false);
    return { parts: { sag }, anim(dt, s, st) {
      sag.rotation.z = Math.sin(st.t * 1.1) * 0.02;
      sag.rotation.x = Math.sin(st.t * 0.9) * 0.03;
    } };
  }, { cat: "prop", instance: false, doc: "Fishing net drying between two poles (2.4 wide)", partsDoc: ["sag"] });
  def("crate", (root, o) => {
    const b = Grp(root), w = mat(col(o.color, PAL.plank)), d = mat(PAL.darkWood);
    M(G.box, w, 0, 0.35, 0, 0.7, 0.7, 0.7, b);
    for (const [x, z] of [[-0.33, -0.33], [0.33, -0.33], [-0.33, 0.33], [0.33, 0.33]]) M(G.box, d, x, 0.35, z, 0.06, 0.72, 0.06, b, false);
    M(G.box, d, 0, 0.35, 0.36, 0.7, 0.06, 0.02, b, false).rotation.z = 0.7;
    return {};
  }, { cat: "prop", instance: true, doc: "Wooden crate (0.7). Options: color" });
  def("barrel", (root, o) => {
    const b = Grp(root), w = mat(col(o.color, PAL.plank)), h = mat(PAL.iron, { metalness: 0.6 });
    M(G.cyl8, w, 0, 0.4, 0, 0.32, 0.8, 0.32, b);
    M(G.cyl8, w, 0, 0.4, 0, 0.36, 0.5, 0.36, b);
    for (const y of [0.15, 0.65]) M(G.cyl8, h, 0, y, 0, 0.35, 0.05, 0.35, b, false);
    return {};
  }, { cat: "prop", instance: true, doc: "Barrel" });
  def("buoy", (root, o) => {
    const b = Grp(root, 0, 0, 0), f = Grp(b, 0, 0.25, 0);
    M(G.sph, mat(14172202), 0, 0.15, 0, 0.3, 0.3, 0.3, f);
    M(G.cyl, mat(15790320), 0, 0.15, 0, 0.31, 0.1, 0.31, f);
    M(G.cylLo, mat(3815994), 0, 0.6, 0, 0.03, 0.4, 0.03, f);
    M(G.sphLo, glow4(16765040, 1.5), 0, 0.85, 0, 0.07, 0.07, 0.07, f, false);
    return { anim(dt, s, st) {
      f.position.y = 0.25 + Math.sin(st.t * 1.6) * 0.05;
      f.rotation.z = Math.sin(st.t * 1.1) * 0.08;
    } };
  }, { cat: "prop", doc: "Bobbing buoy with lamp" });
  def("glowShroom", (root, o, C) => {
    const c = col(o.color, 7012296), cm = C.uniq(mat(c, { emissive: c, emissiveIntensity: 0.7, flatShading: true, roughness: 0.6 })), st = fm(14209216), b = Grp(root), caps = [];
    b.scale.setScalar(o.size);
    [[0, 0, 0.7, 0.42], [0.45, 0.2, 0.4, 0.28], [-0.35, 0.3, 0.3, 0.22]].forEach(([x, z, h, r]) => {
      M(G.cylLo, st, x, h / 2, z, r * 0.25, h, r * 0.25, b);
      caps.push(M(G.hemi, cm, x, h - 0.02, z, r, r * 0.7, r, b));
    });
    C.light(b, c, 0.8, 5, 0, 0.8, 0);
    for (const [x, z] of [[0.15, 0.3], [-0.2, -0.2]]) M(G.sphLo, cm, x, 0.07, z, 0.05, 0.05, 0.05, b, false);
    return { parts: { caps, glow: cm }, anim(dt, s, st2) {
      const k = 1 + Math.sin(st2.t * 1.7) * 0.25;
      cm.emissiveIntensity = 0.7 * k * (s.depleted ? 0.15 : 1);
    } };
  }, { cat: "nature", instance: false, defaults: { size: 1 }, doc: "Glowing mushroom cluster (emissive, pulses). Options: color, size, light:true adds PointLight. state.depleted = dim (picked)", partsDoc: ["caps", "glow"] });
  def("mothLamp", (root, o, C) => {
    const b = Grp(root), iron = mat(PAL.iron, { metalness: 0.5 });
    M(G.cylLo, iron, 0, 1.2, 0, 0.05, 2.4, 0.05, b);
    M(G.box, iron, 0, 0.05, 0, 0.3, 0.1, 0.3, b);
    rot(M(G.cylLo, iron, 0.28, 2.35, 0, 0.03, 0.6, 0.03, b), 0, 0, 1.2);
    const lamp = Grp(b, 0.5, 2.1, 0);
    const lm = C.uniq(mat(16769696, { emissive: 16762976, emissiveIntensity: 2.2 }));
    M(G.cyl, iron, 0, 0.17, 0, 0.14, 0.04, 0.14, lamp);
    M(G.box, lm, 0, 0, 0, 0.2, 0.26, 0.2, lamp, false);
    M(G.pyr, iron, 0, 0.17, 0, 0.3, 0.14, 0.3, lamp);
    C.light(b, 16765040, 1.2, 8, 0.5, 2.1, 0);
    const moths = [];
    for (let i = 0; i < 3; i++) {
      const g = Grp(lamp);
      moths.push(g);
      M(G.box, mat(15260864), -0.04, 0, 0, 0.07, 0.01, 0.05, g, false);
      M(G.box, mat(15260864), 0.04, 0, 0, 0.07, 0.01, 0.05, g, false);
    }
    return { parts: { lamp, moths, lampMat: lm }, anim(dt, s, st) {
      const on = s.lit === false ? 0 : 1;
      lm.emissiveIntensity = (1.8 + Math.sin(st.t * 9) * 0.2) * on;
      lamp.rotation.z = Math.sin(st.t * 1.3) * 0.03;
      moths.forEach((g, i) => {
        const a = st.t * (1.6 + i * 0.5) + i * 2.1, r = 0.3 + i * 0.06;
        g.position.set(Math.cos(a) * r, 0.1 + Math.sin(a * 1.7) * 0.2, Math.sin(a) * r);
        g.rotation.z = Math.sin(st.t * 30 + i) * 0.5;
        g.rotation.y = -a;
      });
    } };
  }, { cat: "prop", instance: false, doc: "Lamp post with orbiting moths (Schemerwoud). Options: light. state.lit=false snuffs it", partsDoc: ["lamp", "moths", "lampMat"] });
  def("lanternPost", (root, o, C) => {
    const b = Grp(root), iron = mat(PAL.iron, { metalness: 0.5, roughness: 0.5 }), lm = C.uniq(mat(16769696, { emissive: 16757575, emissiveIntensity: 2 }));
    M(G.cyl8, iron, 0, 0.1, 0, 0.16, 0.2, 0.16, b);
    M(G.cyl8, iron, 0, 1.2, 0, 0.055, 2.2, 0.055, b);
    const lamp = Grp(b, 0, 2.3, 0);
    M(G.box, iron, 0, 0, 0, 0.3, 0.05, 0.3, lamp);
    M(G.box, lm, 0, 0.2, 0, 0.22, 0.32, 0.22, lamp, false);
    M(G.pyr, iron, 0, 0.42, 0, 0.34, 0.16, 0.34, lamp);
    M(G.sphLo, iron, 0, 0.55, 0, 0.04, 0.04, 0.04, lamp, false);
    for (const [x, z] of [[-0.11, -0.11], [0.11, -0.11], [-0.11, 0.11], [0.11, 0.11]]) M(G.box, iron, x, 0.2, z, 0.025, 0.34, 0.025, lamp, false);
    C.light(b, 16765562, 1.4, 9, 0, 2.5, 0);
    return { parts: { lamp, lampMat: lm }, anim(dt, s, st) {
      const k = tk(st, s.lit !== false && s.night !== false, dt, 5);
      lm.emissiveIntensity = (0.1 + 2.2 * k) * (1 + Math.sin(st.t * 11) * 0.04);
      setE0(lm, 16757575, lm.emissiveIntensity);
    } };
  }, { cat: "prop", instance: false, doc: "Street lantern post (emissive). Options: light:true adds PointLight. state.lit/night false = dim", partsDoc: ["lamp", "lampMat"] });

  // src/props_build.ts
  var fm2 = (hex, o = {}) => mat(hex, Object.assign({ flatShading: true }, o));
  var glow5 = (hex, i = 2) => mat(hex, { emissive: hex, emissiveIntensity: i });
  var ROOF = { thatch: PAL.thatch, tile: PAL.roofRed, slate: PAL.slate };
  var WALL = mat(PAL.cream);
  var TIMB = mat(PAL.darkWood);
  var STONE = fm2(PAL.stone);
  var STONE_D = fm2(PAL.stoneDark);
  var WOOD = mat(PAL.wood);
  var PLANK = mat(PAL.plank);
  function roof(p, kind, w, d, y, h = 1.1) {
    const m = fm2(ROOF[kind] || ROOF.thatch, kind === "tile" ? { roughness: 0.7 } : {});
    M(G.gable, m, 0, y, 0, w + 0.5, h, d + 0.5, p);
    M(G.box, mat(2761240), 0, y + h, 0, 0.1, 0.08, d + 0.6, p, false);
    if (kind === "thatch") M(G.gable, fm2(11043906), 0, y - 0.02, 0, w + 0.62, h * 0.55, d + 0.62, p, false);
  }
  function winGlow(C, hex = 16765562) {
    return C.uniq(mat(hex, { emissive: hex, emissiveIntensity: 0.1 }));
  }
  function door(p, x, y, z, w = 0.7, h = 1.2) {
    M(G.box, mat(5913122), x, y + h / 2, z, w, h, 0.06, p);
    M(G.sphLo, mat(PAL.gold, { metalness: 0.8 }), x + w * 0.3, y + h * 0.5, z + 0.05, 0.04, 0.04, 0.04, p, false);
  }
  def("cottage", (root, o, C) => {
    const kind = ROOF[o.roof] !== void 0 ? o.roof : "thatch", W = 3.2, D = 2.6, H = 1.7, b = Grp(root);
    const wm = mat(col(o.wall, PAL.cream));
    const win = winGlow(C);
    M(G.box, STONE, 0, 0.2, 0, W + 0.15, 0.4, D + 0.15, b);
    M(G.box, wm, 0, 0.4 + (H - 0.4) / 2, 0, W, H - 0.4, D, b);
    for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) M(G.box, TIMB, x, H / 2 + 0.2, z, 0.14, H - 0.1, 0.14, b, false);
    M(G.box, TIMB, 0, H - 0.05, D / 2, W, 0.12, 0.1, b, false);
    roof(b, kind, W, D, H, 1.2 + (kind === "slate" ? 0.3 : 0));
    door(b, -0.7, 0.35, D / 2 + 0.01);
    M(G.box, STONE_D, -0.7, 0.36, D / 2 + 0.25, 0.9, 0.06, 0.4, b, false);
    for (const x of [0.7, -W / 2 - 0.01]) {
      const side = x < -1;
      const mm = M(G.box, win, side ? x : x, 1, side ? 0.2 : D / 2 + 0.01, side ? 0.04 : 0.55, 0.5, side ? 0.55 : 0.04, b, false);
      M(G.box, TIMB, side ? x - 0.01 : x, 1, side ? 0.2 : D / 2 + 0.03, side ? 0.05 : 0.65, 0.04, side ? 0.65 : 0.05, b, false);
    }
    M(G.box, STONE, 0.9, H + 0.7, -0.5, 0.4, 1.1, 0.4, b);
    M(G.box, STONE_D, 0.9, H + 1.3, -0.5, 0.5, 0.08, 0.5, b, false);
    const smoke = [];
    for (let i = 0; i < 3; i++) smoke.push(M(G.sphLo, mat(14342874, { opacity: 0.5 }), 0.9, H + 1.5, -0.5, 0.1, 0.1, 0.1, b, false));
    return { parts: { windows: win, smoke }, anim(dt, s, st) {
      win.emissiveIntensity = s.night ? 2.2 : 0.1;
      setE0(win, 16765562, win.emissiveIntensity);
      smoke.forEach((m, i) => {
        const q = (st.t * 0.3 + i / 3) % 1;
        m.position.set(0.9 + q * 0.4, H + 1.4 + q * 1.4, -0.5);
        m.scale.setScalar(0.1 + q * 0.18);
        m.material.opacity = 0.5 * (1 - q);
        m.visible = !!o.smoke;
      });
    } };
  }, { cat: "building", defaults: { roof: "thatch", smoke: true }, doc: "Cottage 3.2x2.6. Options: roof thatch|tile|slate, wall, smoke. state.night lights the windows. Door at front (+Z).", partsDoc: ["windows", "smoke"] });
  def("forge", (root, o, C) => {
    const b = Grp(root), win = winGlow(C, 16747056);
    M(G.box, STONE, 0, 0.9, -0.5, 3.4, 1.8, 1.4, b);
    M(G.box, STONE_D, 0, 0.1, 0.3, 3.4, 0.2, 1.8, b);
    for (const x of [-1.6, 1.6]) M(G.box, WOOD, x, 1, 1, 0.16, 2, 0.16, b);
    rot(M(G.box, fm2(PAL.slate), 0, 2.15, 0.2, 3.8, 0.1, 2.4, b), 0.28, 0, 0);
    M(G.box, STONE_D, -1, 2.6, -0.7, 0.7, 2, 0.7, b);
    M(G.box, STONE, -1, 3.6, -0.7, 0.85, 0.12, 0.85, b, false);
    M(G.box, win, -0.6, 0.8, 0.22, 1.2, 0.7, 0.05, b, false);
    M(G.box, mat(1183244), -0.6, 0.8, 0.2, 1.4, 0.9, 0.05, b, false);
    const fl = C.flame(b, -0.6, 0.55, 0.3, 0.8);
    M(G.box, mat(2763312, { metalness: 0.7, roughness: 0.4 }), 0.9, 0.35, 0.8, 0.5, 0.2, 0.9, b);
    M(G.box, mat(2763312, { metalness: 0.7, roughness: 0.4 }), 0.9, 0.55, 0.8, 0.3, 0.2, 0.6, b);
    M(G.cyl, WOOD, 0.9, 0.12, 0.8, 0.3, 0.25, 0.3, b);
    M(G.box, mat(2779802, { opacity: 0.9 }), 1.5, 0.3, 0.2, 0.5, 0.4, 0.5, b);
    M(G.box, WOOD, 1, 1.2, -1.2, 0.8, 0.1, 0.3, b, false);
    return { parts: { fire: fl, glow: win }, anim(dt, s, st) {
      win.emissiveIntensity = 1.8 + Math.sin(st.t * 12) * 0.4;
      setE0(win, 16747056, win.emissiveIntensity);
    } };
  }, { cat: "building", doc: "Forge/smithy (3.4 wide) with furnace fire, anvil, chimney. Open front +Z. Station for Smid.", partsDoc: ["fire", "glow"] });
  def("marketStall", (root, o) => {
    const b = Grp(root), c1 = col(o.color, 13123626), c2 = 15788240;
    for (const x of [-0.9, 0.9]) for (const z of [-0.5, 0.5]) M(G.cylLo, WOOD, x, z < 0 ? 1.3 : 1.1, z, 0.05, z < 0 ? 2.6 : 2.2, 0.05, b);
    for (let i = 0; i < 6; i++) rot(M(G.box, mat(i % 2 ? c2 : c1), -0.75 + i * 0.3, 2.3, 0, 0.3, 0.05, 1.3, b), 0.25, 0, 0);
    M(G.box, PLANK, 0, 0.55, 0.3, 2, 0.15, 0.7, b);
    M(G.box, WOOD, 0, 0.25, 0.3, 1.9, 0.5, 0.6, b);
    const cols = [14172202, 15249456, 6987840, 14172202, 15249456];
    for (let i = 0; i < 5; i++) M(G.sphLo, mat(cols[i]), -0.75 + i * 0.37, 0.72, 0.3 + i % 2 * 0.12, 0.13, 0.13, 0.13, b, false);
    M(G.box, PLANK, 0, 1, -0.6, 1.8, 1, 0.08, b, false);
    M(G.box, mat(15260864), 0, 1.85, 0.5, 0.9, 0.3, 0.04, b, false);
    return {};
  }, { cat: "building", doc: "Market stall with striped awning. Options: color (stripe)" });
  def("bank", (root, o, C) => {
    const b = Grp(root), win = winGlow(C), sm22 = fm2(13617336), gold = mat(PAL.gold, { metalness: 0.9, roughness: 0.3 });
    M(G.box, STONE_D, 0, 0.15, 0.2, 4.4, 0.3, 3.8, b);
    M(G.box, sm22, 0, 1.35, -0.2, 4, 2.4, 3, b);
    for (let i = 0; i < 4; i++) M(G.cyl, mat(15262418), -1.5 + i * 1, 1.35, 1.55, 0.2, 2.4, 0.2, b);
    M(G.box, mat(15262418), 0, 2.75, 1.5, 4.2, 0.25, 0.8, b);
    M(G.gable, fm2(6974072), 0, 2.95, 0.2, 4.4, 1, 3.6, b);
    M(G.box, mat(3811866), 0, 0.9, 1.6, 0.9, 1.3, 0.1, b, false);
    M(G.torus, gold, 0, 2.2, 1.95, 0.45, 0.45, 0.45, b, false);
    M(G.cyl, gold, 0, 3.7, 1, 0.3, 0.06, 0.3, b, false).rotation.x = Math.PI / 2;
    for (const x of [-1.5, 1.5]) M(G.box, win, x, 1.3, 1.52, 0.5, 0.7, 0.04, b, false);
    M(G.box, mat(6965802), 0, 0.35, 2.3, 2.8, 0.15, 0.6, b, false);
    return { parts: { windows: win }, anim(dt, s) {
      win.emissiveIntensity = s.night ? 2 : 0.1;
      setE0(win, 16765562, win.emissiveIntensity);
    } };
  }, { cat: "building", doc: "Bank: stone hall with 4 columns, gold coin sign, vault. 4.4x3.8", partsDoc: ["windows"] });
  def("tavern", (root, o, C) => {
    const b = Grp(root), win = winGlow(C), W = 4.6, D = 3.2;
    M(G.box, STONE, 0, 0.3, 0, W + 0.2, 0.6, D + 0.2, b);
    M(G.box, mat(col(o.wall, 13150328)), 0, 1.55, 0, W, 1.9, D, b);
    M(G.box, TIMB, 0, 2.55, 0, W + 0.1, 0.15, D + 0.1, b);
    M(G.box, mat(col(o.wall, 13150328)), 0, 3.2, 0, W - 0.4, 1.2, D - 0.4, b);
    for (const x of [-W / 2, 0, W / 2]) M(G.box, TIMB, x, 1.7, D / 2 + 0.01, 0.12, 3.3, 0.1, b, false);
    M(G.gable, fm2(PAL.roofRed), 0, 3.7, 0, W + 0.5, 1.3, D + 0.6, b);
    door(b, 0, 0.5, D / 2 + 0.03, 0.9, 1.3);
    for (const x of [-1.5, 1.5]) {
      M(G.box, win, x, 1.4, D / 2 + 0.02, 0.6, 0.6, 0.04, b, false);
      M(G.box, win, x, 3.2, D / 2 - 0.15, 0.6, 0.6, 0.04, b, false);
    }
    const sign = Grp(b, 2.1, 2.4, D / 2 + 0.4);
    M(G.cylLo, TIMB, 0, 0.1, -0.3, 0.03, 0.7, 0.03, sign).rotation.x = Math.PI / 2;
    M(G.box, PLANK, 0, -0.35, 0, 0.7, 0.5, 0.06, sign);
    M(G.cyl, mat(15255616), 0, -0.35, 0.04, 0.16, 0.02, 0.16, sign, false).rotation.x = Math.PI / 2;
    M(G.box, STONE_D, -1.6, 4.4, -0.8, 0.5, 1.2, 0.5, b);
    M(G.cyl8, PLANK, 2.6, 0.45, 1.8, 0.35, 0.8, 0.35, b);
    M(G.box, PLANK, -2.4, 0.4, 1.9, 0.9, 0.08, 0.5, b);
    return { parts: { sign, windows: win }, anim(dt, s, st) {
      sign.rotation.z = Math.sin(st.t * 1.6) * 0.06;
      win.emissiveIntensity = s.night ? 2.4 : 0.4;
      setE0(win, 16765562, win.emissiveIntensity);
    } };
  }, { cat: "building", doc: "Tavern 4.6x3.2, two storeys, swinging sign. Options: wall. state.night lights windows", partsDoc: ["sign", "windows"] });
  def("mill", (root, o) => {
    const b = Grp(root);
    M(G.cylLo, STONE, 0, 0.15, 0, 1.55, 0.3, 1.55, b);
    M(G.frus, mat(PAL.cream), 0, 1.8, 0, 1.2, 3.2, 1.2, b);
    M(G.cone, fm2(PAL.roofRed), 0, 4, 0, 1.45, 1.2, 1.45, b);
    door(b, 0, 0.3, 1.05, 0.7, 1.1);
    M(G.box, mat(16765562, { emissive: 16760928, emissiveIntensity: 0.3 }), 0, 2.4, 0.92, 0.35, 0.45, 0.05, b, false);
    const hub = Grp(b, 0, 3, 1.15), blades = [];
    M(G.cylLo, WOOD, 0, 0, 0, 0.14, 0.3, 0.14, hub).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const g = Grp(hub);
      g.rotation.z = i * Math.PI / 2;
      blades.push(g);
      M(G.box, WOOD, 0, 1.4, 0.05, 0.1, 2.8, 0.06, g);
      M(G.box, mat(PAL.cloth), 0.28, 1.7, 0.1, 0.5, 1.8, 0.03, g);
    }
    return { parts: { hub, blades }, anim(dt, s, st) {
      hub.rotation.z -= dt * (s.speed !== void 0 ? s.speed : 0.5);
    } };
  }, { cat: "building", doc: "Windmill (~5 tall) with spinning blades. state.speed = blade rad/s (default 0.5)", partsDoc: ["hub", "blades"] });
  def("well", (root, o) => {
    const b = Grp(root);
    M(G.cyl8, STONE, 0, 0.35, 0, 0.7, 0.7, 0.7, b);
    M(G.cyl8, mat(1718866), 0, 0.62, 0, 0.5, 0.05, 0.5, b, false);
    M(G.cyl8, STONE_D, 0, 0.72, 0, 0.78, 0.1, 0.78, b);
    for (const x of [-0.65, 0.65]) M(G.box, WOOD, x, 1.35, 0, 0.1, 1.4, 0.1, b);
    M(G.gable, fm2(PAL.roofRed), 0, 2, 0, 1.8, 0.7, 1.4, b).rotation.y = Math.PI / 2;
    M(G.cylLo, WOOD, 0, 1.5, 0, 0.05, 1.3, 0.05, b).rotation.z = Math.PI / 2;
    const rope = M(G.cylLo, mat(PAL.rope), 0, 1.15, 0, 0.012, 0.7, 0.012, b, false), bucket = M(G.cyl8, WOOD, 0, 0.8, 0, 0.14, 0.18, 0.14, b);
    return { parts: { bucket, rope }, anim(dt, s, st) {
      const y = 0.85 + (s.open ? Math.sin(st.t * 1.5) * 0.25 : 0);
      bucket.position.y = y;
      rope.position.y = 1.5 - (1.5 - y) / 2;
      rope.scale.y = 1.5 - y;
    } };
  }, { cat: "building", doc: "Village well (~2.3 tall). state.open = bucket moves" });
  def("fence", (root, o) => {
    const b = Grp(root), w = mat(col(o.color, PAL.plankLight));
    for (const x of [-0.95, 0, 0.95]) M(G.box, WOOD, x, 0.45, 0, 0.12, 0.9, 0.12, b);
    for (const y of [0.35, 0.7]) M(G.box, w, 0, y, 0, 2, 0.1, 0.07, b);
    return {};
  }, { cat: "prop", instance: true, doc: "Fence segment, 2 long along X (1 tile). Options: color" });
  def("fenceGate", (root, o) => {
    const b = Grp(root);
    for (const x of [-0.95, 0.95]) M(G.box, WOOD, x, 0.5, 0, 0.14, 1, 0.14, b);
    const g = Grp(b, -0.9, 0, 0);
    for (const y of [0.3, 0.55, 0.8]) M(G.box, PLANK, 0.9, y, 0, 1.8, 0.09, 0.06, g);
    M(G.box, PLANK, 0.9, 0.55, 0, 0.08, 0.6, 0.05, g, false).rotation.z = 0.6;
    return { parts: { gate: g }, anim(dt, s, st) {
      const k = tk(st, s.open, dt, 7);
      g.rotation.y = -k * 1.5;
    } };
  }, { cat: "prop", doc: "Fence gate, hinge on -X. state.open swings it" });
  def("bridge", (root, o) => {
    const b = Grp(root), L = o.length;
    for (let i = 0; i < Math.round(L / 0.4); i++) M(G.box, i % 2 ? PLANK : mat(PAL.plankLight), 0, 0.3, -L / 2 + 0.2 + i * 0.4, 1.9, 0.1, 0.36, b);
    for (const x of [-0.9, 0.9]) {
      M(G.box, WOOD, x, 0.2, 0, 0.14, 0.14, L, b, false);
      for (const z of [-L / 2 + 0.1, 0, L / 2 - 0.1]) {
        M(G.box, WOOD, x, 0.7, z, 0.12, 0.9, 0.12, b);
      }
      M(G.box, PLANK, x, 1, 0, 0.08, 0.08, L, b, false);
      M(G.box, PLANK, x, 0.7, 0, 0.06, 0.06, L, b, false);
    }
    return {};
  }, { cat: "prop", defaults: { length: 4 }, doc: "Plank bridge, 2 wide (X), length (Z) option default 4 (2 tiles)" });
  def("dock", (root, o) => {
    const b = Grp(root), L = o.length;
    for (let i = 0; i < Math.round(L / 0.5); i++) M(G.box, i % 3 ? PLANK : mat(PAL.plankLight), 0, 0.5, -L / 2 + 0.25 + i * 0.5, 2, 0.1, 0.46, b);
    for (const x of [-1, 1]) for (const z of [-L / 2 + 0.2, 0, L / 2 - 0.2]) {
      M(G.cylLo, WOOD, x, 0.1, z, 0.1, 1.2, 0.1, b);
    }
    M(G.box, WOOD, -1, 0.4, 0, 0.1, 0.12, L, b, false);
    M(G.box, WOOD, 1, 0.4, 0, 0.1, 0.12, L, b, false);
    M(G.cylLo, WOOD, 0.9, 0.95, L / 2 - 0.2, 0.1, 0.9, 0.1, b);
    M(G.torus, mat(PAL.rope), 0.9, 0.85, L / 2 - 0.2, 0.15, 0.15, 0.15, b, false).rotation.x = Math.PI / 2;
    return {};
  }, { cat: "prop", defaults: { length: 4 }, doc: "Pier/dock segment 2 wide, length option (Z). Water level at y=0, deck at y=0.55" });
  def("boat", (root, o) => {
    const b = Grp(root), body = Grp(b, 0, 0.15, 0), w = mat(col(o.color, 8018488)), tr = mat(col(o.trim, 2779786));
    M(G.hull, w, 0, 0.5, 0, 0.7, 0.45, 1.5, body).scale.set(0.7, 0.5, 1.5);
    for (const x of [-0.66, 0.66]) M(G.box, tr, x, 0.5, 0, 0.07, 0.07, 1.8, body, false);
    M(G.box, PLANK, 0, 0.32, 0.2, 1, 0.06, 0.2, body);
    M(G.box, PLANK, 0, 0.32, -0.5, 1, 0.06, 0.2, body);
    const oars = [];
    for (const s of [-1, 1]) {
      const g = Grp(body, s * 0.72, 0.5, 0);
      oars.push(g);
      rot(M(G.cylLo, WOOD, s * 0.35, 0, 0, 0.025, 1.2, 0.025, g), 0, 0, Math.PI / 2 - s * 0.15);
      M(G.box, PLANK, s * 0.95, -0.05, 0, 0.3, 0.02, 0.14, g, false);
    }
    const cargo = M(G.dode, mat(14207120), 0, 0.5, -0.8, 0.15, 0.12, 0.2, body, false);
    return { parts: { body, oars }, anim(dt, s, st) {
      body.position.y = 0.15 + Math.sin(st.t * 1.4) * 0.05;
      body.rotation.set(Math.sin(st.t * 1.1) * 0.03, 0, Math.sin(st.t * 1.3) * 0.05);
      oars.forEach((g, i) => g.rotation.y = s.speed ? Math.sin(st.t * 4 + i * 0.4) * 0.3 : 0);
    } };
  }, { cat: "prop", doc: "Rowing boat (2.2 long, faces +Z). Options: color, trim. state.speed rows the oars; bobs" });
  def("ruins", (root, o) => {
    const b = Grp(root), s = fm2(col(o.color, PAL.stoneLight)), d = fm2(PAL.stoneDark), mo = fm2(PAL.moss);
    M(G.box, d, 0, 0.1, 0, 4, 0.2, 3.2, b);
    M(G.cyl8, s, -1.4, 1.2, -1, 0.36, 2.4, 0.36, b);
    M(G.cyl8, s, 1.4, 0.9, -1, 0.36, 1.8, 0.36, b);
    rot(M(G.cyl8, s, 0.2, 0.3, 1, 0.36, 1.5, 0.36, b), 0, 0, 1.45);
    for (const x of [-1.4, 1.4]) M(G.box, d, x, 0.25, -1, 0.6, 0.15, 0.6, b);
    M(G.box, s, 0, 0.7, -1.5, 3, 1.2, 0.35, b);
    M(G.box, s, -0.8, 1.5, -1.5, 1.2, 0.5, 0.35, b);
    rot(M(G.box, s, 1, 1.4, -1.5, 0.8, 0.3, 0.35, b), 0, 0, -0.5);
    rot(M(G.dode, s, 1.1, 0.25, 0.6, 0.4, 0.3, 0.35, b), 0.3, 0.4, 0);
    M(G.hemi, mo, -1.4, 2.4, -1, 0.4, 0.15, 0.4, b, false);
    M(G.hemi, mo, 0, 1.3, -1.5, 0.7, 0.14, 0.3, b, false);
    M(G.arch, d, 0, 0.8, 1.2, 0.9, 0.9, 0.9, b).scale.set(0.9, 0.9, 0.9);
    return {};
  }, { cat: "building", doc: "Ruined temple court 4x3.2: broken columns, wall, arch. Options: color" });
  var DW = (o) => fm2(col(o.color, PAL.dungeon));
  var DL = (o) => fm2(col(o.trim, PAL.dungeonLight));
  def("dWall", (root, o) => {
    const b = Grp(root), m = DW(o), l = DL(o);
    M(G.box, m, 0, 1.2, 0, 2, 2.4, 2, b);
    M(G.box, l, 0, 2.45, 0, 2.1, 0.15, 2.1, b);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) M(G.box, l, (c - 0.5) * 0.9 + r % 2 * 0.35, 0.45 + r * 0.8, 1.01, 0.8, 0.06, 0.04, b, false);
    M(G.box, fm2(2762288), 0, 0.12, 0, 2.1, 0.24, 2.1, b);
    if (o.moss) M(G.hemi, fm2(PAL.moss), 0.5, 2.5, 0.3, 0.8, 0.12, 0.8, b, false);
    if (o.ice) M(G.coneLo, mat(PAL.ice, { opacity: 0.8 }), 0.6, 2.1, 1, 0.15, 0.5, 0.15, b, false).rotation.x = Math.PI;
    return {};
  }, { cat: "dungeon", instance: true, doc: "Dungeon wall block 2x2.4x2. Options: color, trim, moss, ice" });
  def("dStairs", (root, o) => {
    const b = Grp(root), m = DW(o), l = DL(o), dir = o.down ? -1 : 1;
    for (let i = 0; i < 5; i++) {
      const y = o.down ? 1 - i * 0.2 : 0.2 + i * 0.2;
      M(G.box, i % 2 ? m : l, 0, y / 2, -0.8 + i * 0.4 + 0.2, 2, y, 0.4, b);
    }
    for (const x of [-1, 1]) M(G.box, m, x, 0.7, 0, 0.12, 1.4, 2, b);
    if (o.down) M(G.box, mat(328712), 0, 0.01, 0.8, 1.9, 0.02, 0.4, b, false);
    return {};
  }, { cat: "dungeon", instance: true, defaults: { down: false }, doc: "Stairs 2x2: rising towards +Z (down:true = descending into a dark hole)" });
  def("dDoor", (root, o, C) => {
    const b = Grp(root), m = DW(o), l = DL(o);
    for (const x of [-0.85, 0.85]) M(G.box, m, x, 1.2, 0, 0.3, 2.4, 0.5, b);
    M(G.box, l, 0, 2.2, 0, 2, 0.4, 0.5, b);
    M(G.arch, l, 0, 1.55, 0.26, 0.55, 0.55, 0.55, b, false);
    const dm = mat(6965808);
    const g = Grp(b, -0.55, 0, 0);
    M(G.box, dm, 0.55, 0.9, 0, 1.1, 1.8, 0.14, g);
    for (const y of [0.4, 1.4]) M(G.box, mat(PAL.iron, { metalness: 0.6 }), 0.55, y, 0.08, 1.1, 0.08, 0.04, g, false);
    M(G.sphLo, mat(PAL.gold, { metalness: 0.8 }), 0.95, 0.9, 0.1, 0.06, 0.06, 0.04, g, false);
    return { parts: { door: g }, anim(dt, s, st) {
      const k = tk(st, s.open, dt, 6);
      g.rotation.y = -k * 1.6;
    } };
  }, { cat: "dungeon", doc: "Open-able door in a 2-wide frame; hinge -X. state.open", partsDoc: ["door"] });
  def("lockedDoor", (root, o, C) => {
    const b = Grp(root), m = DW(o), l = DL(o), iron = mat(PAL.iron, { metalness: 0.7, roughness: 0.4 }), gold = mat(PAL.gold, { metalness: 0.9, roughness: 0.3 });
    for (const x of [-0.85, 0.85]) M(G.box, m, x, 1.2, 0, 0.3, 2.4, 0.5, b);
    M(G.box, l, 0, 2.2, 0, 2, 0.4, 0.5, b);
    const gL = Grp(b, -0.7, 0, 0), gR = Grp(b, 0.7, 0, 0), dm = mat(3816006, { metalness: 0.5, roughness: 0.5 });
    M(G.box, dm, 0.35, 0.95, 0, 0.7, 1.9, 0.14, gL);
    M(G.box, dm, -0.35, 0.95, 0, 0.7, 1.9, 0.14, gR);
    for (const [g, s] of [[gL, 1], [gR, -1]]) for (const y of [0.4, 1, 1.6]) M(G.box, iron, s * 0.35, y, 0.09, 0.7, 0.1, 0.04, g, false);
    const lockG = Grp(b, 0, 1, 0.14), lc = C.uniq(mat(col(o.lock, PAL.gold), { metalness: 0.9, roughness: 0.3, emissive: 0 }));
    M(G.box, lc, 0, 0, 0, 0.36, 0.4, 0.12, lockG);
    M(G.torus, lc, 0, 0.26, 0, 0.12, 0.12, 0.12, lockG, false);
    M(G.cylLo, mat(1183244), 0, -0.02, 0.07, 0.04, 0.04, 0.02, lockG, false);
    const ch = M(G.box, iron, 0, 1, 0.1, 1.7, 0.06, 0.04, b, false);
    ch.rotation.z = 0.5;
    const ch2 = M(G.box, iron, 0, 1, 0.1, 1.7, 0.06, 0.04, b, false);
    ch2.rotation.z = -0.5;
    return { parts: { doorL: gL, doorR: gR, lock: lockG, chains: [ch, ch2] }, anim(dt, s, st) {
      const k = tk(st, s.open, dt, 5);
      gL.rotation.y = -k * 1.5;
      gR.rotation.y = k * 1.5;
      lockG.visible = k < 0.2;
      ch.visible = ch2.visible = k < 0.2;
      lockG.rotation.z = Math.sin(st.t * 2) * 0.02;
    } };
  }, { cat: "dungeon", doc: "Double door with golden lock + chains (hidden once open). Options: lock color (boss door: 0xc03030). state.open", partsDoc: ["doorL", "doorR", "lock", "chains"] });
  def("portcullis", (root, o) => {
    const b = Grp(root), m = DW(o), l = DL(o), iron = mat(PAL.iron, { metalness: 0.7, roughness: 0.4 });
    for (const x of [-0.95, 0.95]) M(G.box, m, x, 1.2, 0, 0.2, 2.4, 0.5, b);
    M(G.box, l, 0, 2.3, 0, 2, 0.3, 0.5, b);
    const g = Grp(b);
    for (let i = 0; i < 7; i++) {
      M(G.box, iron, -0.72 + i * 0.24, 1, 0, 0.06, 2, 0.06, g);
      M(G.coneLo, iron, -0.72 + i * 0.24, -0.02, 0, 0.05, 0.14, 0.05, g, false).rotation.x = Math.PI;
    }
    for (const y of [0.4, 1, 1.6]) M(G.box, iron, 0, y, 0, 1.7, 0.06, 0.06, g, false);
    return { parts: { grate: g }, anim(dt, s, st) {
      const k = tk(st, s.open, dt, 3);
      g.position.y = k * 1.9;
      g.visible = k < 0.97;
    } };
  }, { cat: "dungeon", doc: "Portcullis gate, rises on state.open", partsDoc: ["grate"] });
  def("lever", (root, o, C) => {
    const b = Grp(root), m = DW(o);
    M(G.box, m, 0, 0.25, 0, 0.6, 0.5, 0.6, b);
    M(G.box, DL(o), 0, 0.52, 0, 0.7, 0.06, 0.7, b, false);
    M(G.box, mat(2762288), 0, 0.56, 0, 0.5, 0.05, 0.2, b, false);
    const h = Grp(b, 0, 0.6, 0), lm = C.uniq(mat(13672496, { metalness: 0.6, roughness: 0.4, emissive: 0 }));
    M(G.cylLo, mat(PAL.iron, { metalness: 0.6 }), 0, 0.35, 0, 0.04, 0.7, 0.04, h);
    M(G.sphLo, lm, 0, 0.74, 0, 0.1, 0.1, 0.1, h);
    const ind = M(G.sphLo, C.uniq(mat(16730682, { emissive: 16719888, emissiveIntensity: 1.2 })), 0, 0.35, 0.32, 0.06, 0.06, 0.04, b, false);
    return { parts: { handle: h, indicator: ind }, anim(dt, s, st) {
      const k = tk(st, s.on, dt, 9);
      h.rotation.z = lerp(0.8, -0.8, k);
      ind.material.color.set(k > 0.5 ? 4259680 : 16730682);
      setE0(ind.material, k > 0.5 ? 2154560 : 16719888, 1.2);
    } };
  }, { cat: "dungeon", doc: "Floor lever: state.on flips it (handle leans -z/+z), indicator red/green", partsDoc: ["handle", "indicator"] });
  def("pressurePlate", (root, o, C) => {
    const b = Grp(root), m = DW(o);
    M(G.box, mat(2762288), 0, 0.03, 0, 1.7, 0.06, 1.7, b);
    const plate = Grp(b, 0, 0.14, 0);
    M(G.box, DL(o), 0, 0, 0, 1.4, 0.16, 1.4, plate);
    const rune = C.uniq(mat(7389439, { emissive: 3178751, emissiveIntensity: 0.4 }));
    M(G.torus, rune, 0, 0.09, 0, 0.45, 0.45, 0.45, plate, false).rotation.x = Math.PI / 2;
    M(G.box, rune, 0, 0.09, 0, 0.5, 0.01, 0.06, plate, false);
    return { parts: { plate, rune }, anim(dt, s, st) {
      const k = tk(st, s.down, dt, 12);
      plate.position.y = 0.14 - k * 0.11;
      setE0(rune, 3178751, 0.4 + k * 2.2);
      rune.emissiveIntensity = 0.4 + k * 2.2;
    } };
  }, { cat: "dungeon", instance: false, doc: "Pressure plate 1.7 sq. state.down sinks it and lights the rune", partsDoc: ["plate", "rune"] });
  def("pushBlock", (root, o, C) => {
    const b = Grp(root), m = DL(o), rune = C.uniq(mat(7389439, { emissive: 3178751, emissiveIntensity: 0.5 }));
    M(G.box, m, 0, 0.8, 0, 1.6, 1.6, 1.6, b);
    for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) M(G.box, DW(o), x, 0.8, z, 0.18, 1.62, 0.18, b, false);
    for (const y of [0.04, 1.58]) M(G.box, DW(o), 0, y, 0, 1.68, 0.12, 1.68, b, false);
    for (const sgn of [1, -1]) {
      M(G.box, rune, 0, 0.8, sgn * 0.81, 0.7, 0.1, 0.02, b, false);
      M(G.box, rune, 0, 0.8, sgn * 0.81, 0.1, 0.7, 0.02, b, false);
      M(G.box, rune, sgn * 0.81, 0.8, 0, 0.02, 0.7, 0.1, b, false);
      M(G.box, rune, sgn * 0.81, 0.8, 0, 0.02, 0.1, 0.7, b, false);
    }
    return { parts: { rune }, anim(dt, s, st) {
      rune.emissiveIntensity = 0.5 + (s.on ? 1.5 : 0) + Math.sin(st.t * 2) * 0.1;
    } };
  }, { cat: "dungeon", doc: "Pushable stone block 1.6 cube with glowing runes (state.on = brighter)", partsDoc: ["rune"] });
  def("torch", (root, o, C) => {
    const b = Grp(root);
    M(G.box, DW(o), 0, 1.5, -0.02, 0.2, 0.3, 0.1, b, false);
    M(G.cylLo, WOOD, 0, 1.35, 0.1, 0.04, 0.7, 0.04, b).rotation.x = -0.25;
    M(G.cyl8, mat(PAL.iron, { metalness: 0.6 }), 0, 1.65, 0.17, 0.07, 0.1, 0.07, b, false);
    const fl = C.flame(b, 0, 1.68, 0.17, 0.6);
    C.light(b, 16752704, 1.2, 8, 0, 1.9, 0.4);
    return { parts: { flame: fl }, anim(dt, s) {
      fl.visible = s.lit !== false;
    } };
  }, { cat: "dungeon", doc: "Wall torch (mounts on a wall facing +Z). Options: light. state.lit=false = out", partsDoc: ["flame"] });
  def("brazier", (root, o, C) => {
    const b = Grp(root), iron = mat(PAL.iron, { metalness: 0.6, roughness: 0.5 }), bowM = C.uniq(mat(2762276, { metalness: 0.5, roughness: 0.5, emissive: 0 }));
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * TAU;
      seg(b, G.cylLo, iron, Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35, Math.sin(a) * 0.12, 0.8, Math.cos(a) * 0.12, 0.04);
    }
    M(G.hull, bowM, 0, 0.98, 0, 0.5, 0.45, 0.5, b).scale.set(0.5, 0.3, 0.5);
    M(G.torus, iron, 0, 0.98, 0, 0.5, 0.5, 0.5, b, false).rotation.x = Math.PI / 2;
    const embers = C.uniq(mat(16738842, { emissive: 16730624, emissiveIntensity: 1.5 }));
    M(G.cyl8, embers, 0, 0.9, 0, 0.42, 0.04, 0.42, b, false);
    const fl = C.flame(b, 0, 0.92, 0, 1.2);
    C.light(b, 16752704, 1.8, 11, 0, 1.6, 0);
    return { parts: { flame: fl, embers }, anim(dt, s, st) {
      const k = tk(st, s.lit !== false, dt, 6);
      fl.visible = k > 0.15;
      fl.scale.setScalar(1.2 * Math.max(k, 0.01));
      setE0(embers, 16730624, 1.5 * k + 0.05);
    } };
  }, { cat: "dungeon", doc: "Standing brazier (1.3 tall). Options: light. state.lit (default true) \u2013 dims/snuffs (Motmoeder eats it)", partsDoc: ["flame", "embers"] });
  def("chest", (root, o, C) => {
    const b = Grp(root), w = mat(col(o.color, 8014374)), band = mat(col(o.trim, PAL.iron), { metalness: 0.6, roughness: 0.4 }), gold = mat(PAL.gold, { metalness: 0.9, roughness: 0.3 });
    M(G.box, w, 0, 0.3, 0, 1.1, 0.6, 0.7, b);
    for (const x of [-0.45, 0.45]) M(G.box, band, x, 0.3, 0, 0.1, 0.62, 0.72, b, false);
    const gl = C.uniq(mat(16769162, { emissive: 16760896, emissiveIntensity: 2 }));
    const inner = M(G.box, gl, 0, 0.58, 0, 0.95, 0.02, 0.55, b, false);
    const lid = Grp(b, 0, 0.6, -0.35);
    M(G.halfCyl, w, 0, 0, 0.35, 1.1, 0.35, 0.35, lid);
    for (const x of [-0.45, 0.45]) M(G.halfCyl, band, x, 0, 0.35, 0.12, 0.37, 0.37, lid, false);
    M(G.box, gold, 0, 0.2, 0.72, 0.14, 0.2, 0.06, lid, false);
    const loot = M(G.oct, glow5(16769120, 1.5), 0, 0.7, 0, 0.14, 0.18, 0.14, b, false);
    return { parts: { lid, glow: gl }, anim(dt, s, st) {
      const k = tk(st, s.open, dt, 6);
      lid.rotation.x = -k * 1.9;
      inner.visible = loot.visible = k > 0.05;
      loot.position.y = 0.72 + Math.sin(st.t * 3) * 0.04;
      loot.rotation.y = st.t * 2;
      loot.visible = k > 0.9;
    } };
  }, { cat: "dungeon", doc: "Treasure chest 1.1x0.7 (front +Z). Options: color, trim. state.open lifts the lid, shows golden glow", partsDoc: ["lid", "glow"] });
  def("crystalSwitch", (root, o, C) => {
    const b = Grp(root), m = DW(o), c = col(o.color, 5951743);
    M(G.cylLo, m, 0, 0.4, 0, 0.45, 0.8, 0.45, b);
    M(G.cylLo, DL(o), 0, 0.82, 0, 0.5, 0.08, 0.5, b);
    const cm = C.uniq(mat(c, { flatShading: true, roughness: 0.15, emissive: c, emissiveIntensity: 0.1, opacity: 0.92 }));
    const cr = Grp(b, 0, 1.45, 0);
    M(G.oct, cm, 0, 0, 0, 0.3, 0.55, 0.3, cr);
    M(G.oct, cm, 0.22, -0.2, 0.05, 0.13, 0.25, 0.13, cr);
    return { parts: { crystal: cr, mat: cm }, anim(dt, s, st) {
      const k = tk(st, s.on, dt, 8);
      cr.rotation.y = st.t * (0.4 + k);
      cr.position.y = 1.45 + Math.sin(st.t * 1.8) * 0.05;
      setE0(cm, c, 0.1 + k * 2.2);
      cm.emissiveIntensity = 0.1 + k * 2.2;
    } };
  }, { cat: "dungeon", doc: "Crystal switch on pedestal. state.on glows. Options: color", partsDoc: ["crystal"] });
  def("statue", (root, o) => {
    const b = Grp(root), m = fm2(col(o.color, 9079440)), d = fm2(5921378);
    M(G.box, d, 0, 0.25, 0, 1.2, 0.5, 1.2, b);
    if (o.pose === "king") {
      M(G.box, m, 0, 0.8, 0, 0.8, 0.6, 0.8, b);
      M(G.box, m, 0, 1.55, -0.25, 0.9, 1.4, 0.2, b);
      M(G.box, m, 0, 1.4, 0.05, 0.6, 0.8, 0.4, b);
      M(G.box, m, 0, 2, 0.05, 0.36, 0.36, 0.36, b);
      for (let i = 0; i < 3; i++) M(G.coneLo, m, -0.14 + i * 0.14, 2.3, 0.05, 0.1, 0.2, 0.1, b, false);
      for (const x of [-0.35, 0.35]) M(G.box, m, x, 1, 0.45, 0.2, 0.2, 0.5, b);
    } else {
      M(G.box, m, -0.18, 1, 0, 0.26, 1, 0.3, b);
      M(G.box, m, 0.18, 1, 0, 0.26, 1, 0.3, b);
      M(G.box, m, 0, 1.85, 0, 0.7, 0.9, 0.4, b);
      M(G.box, m, 0, 2.5, 0, 0.4, 0.4, 0.4, b);
      M(G.box, m, -0.5, 1.8, 0, 0.18, 0.9, 0.22, b);
      M(G.box, m, 0.5, 1.8, 0.2, 0.18, 0.9, 0.22, b);
      M(G.box, m, 0.5, 1.7, 0.45, 0.07, 1.5, 0.03, b, false).rotation.x = 0;
      M(G.box, m, 0, 2.65, 0, 0.44, 0.1, 0.44, b);
    }
    if (o.moss) M(G.hemi, fm2(PAL.moss), 0, 1, -0.2, 0.5, 0.2, 0.3, b, false);
    return {};
  }, { cat: "dungeon", instance: true, defaults: { pose: "knight" }, doc: "Stone statue on plinth. Options: pose knight|king (seated king, Koninkrijk), color, moss" });
  def("sigil", (root, o, C) => {
    const b = Grp(root), c = col(o.color, 16765024), sm22 = C.uniq(mat(c, { emissive: c, emissiveIntensity: 0.6 }));
    M(G.cyl, DL(o), 0, 0.02, 0, 0.9, 0.04, 0.9, b);
    M(G.torus, sm22, 0, 0.05, 0, 0.7, 0.7, 0.7, b, false).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) M(G.box, sm22, 0, 0.05, 0, 0.06, 0.01, 1.2, b, false).rotation.y = i * 1.047;
    return { anim(dt, s, st) {
      sm22.emissiveIntensity = (s.on ? 2 : 0.5) + Math.sin(st.t * 2) * 0.15;
    } };
  }, { cat: "dungeon", doc: "Floor sigil for co-op boss door (Gate). state.on = lit. Options: color" });
  def("hookRing", (root, o, C) => {
    const b = Grp(root), m = DW(o), c = C.uniq(mat(7399640, { emissive: 3195056, emissiveIntensity: 1.2, metalness: 0.6, roughness: 0.3 }));
    M(G.cyl8, m, 0, 1.2, 0, 0.35, 2.4, 0.35, b);
    M(G.cyl8, DL(o), 0, 2.45, 0, 0.45, 0.1, 0.45, b);
    const ring = Grp(b, 0, 2.2, 0.4);
    M(G.torus, c, 0, 0, 0, 0.35, 0.35, 0.35, ring).scale.set(0.35, 0.35, 0.7);
    M(G.box, DW(o), 0, 0.3, -0.2, 0.12, 0.12, 0.3, ring, false);
    return { parts: { ring }, anim(dt, s, st) {
      c.emissiveIntensity = 1.2 + Math.sin(st.t * 3) * 0.3 + (s.on ? 1.2 : 0);
      ring.rotation.z = Math.sin(st.t * 1.5) * 0.05;
    } };
  }, { cat: "dungeon", doc: "Ankerhaak hook ring on a pillar (2.5 tall); state.on = targeted", partsDoc: ["ring"] });
  function cog(parent, r, teeth, m, th = 0.2) {
    const g = Grp(parent);
    M(G.cyl, m, 0, 0, 0, r, th, r, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < teeth; i++) {
      const a = i / teeth * TAU;
      const t = M(G.box, m, Math.cos(a) * (r + 0.09 * r), Math.sin(a) * (r + 0.09 * r), 0, r * 0.28, r * 0.24, th, g, false);
      t.rotation.z = a;
    }
    const hole = mat(1709600);
    M(G.cyl8, hole, 0, 0, 0, r * 0.25, th + 0.02, r * 0.25, g, false).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      const sp = M(G.box, mat(2762288), 0, 0, 0, r * 1.4, r * 0.12, th + 0.02, g, false);
      sp.rotation.z = i * Math.PI / 4;
    }
    return g;
  }
  def("clockGear", (root, o, C) => {
    const r = o.size, br = mat(col(o.color, 12620874), { metalness: 0.8, roughness: 0.35, flatShading: true });
    const g = cog(root, r, Math.max(6, Math.round(r * 8)), br);
    g.position.y = r + 0.1;
    if (o.flat) g.rotation.x = -Math.PI / 2;
    M(G.cyl8, mat(4868690), 0, 0.05, 0, r * 0.4, 0.1, r * 0.4, root);
    return { parts: { gear: g }, anim(dt, s, st) {
      const sp = (o.speed || 0.5) * ((s.on === void 0 ? true : s.on) ? 1 : 0);
      g.rotation.z += dt * sp * (o.dir || 1);
    } };
  }, { cat: "prop", defaults: { size: 1, speed: 0.5, flat: false }, doc: "Brass cog on a post. Options: size (radius), speed, dir (-1 reverse), flat, color. Spins only while state.on !== false: frozen outside the Vonk thaw radius -> pass on:false", partsDoc: ["gear"] });
  def("clockTower", (root, o, C) => {
    const b = Grp(root), s = fm2(9079450), d = fm2(5921386), br = mat(12620874, { metalness: 0.8, roughness: 0.35 });
    M(G.box, d, 0, 0.4, 0, 3.4, 0.8, 3.4, b);
    M(G.box, s, 0, 3.2, 0, 2.6, 4.8, 2.6, b);
    M(G.box, d, 0, 5.75, 0, 3, 0.4, 3, b);
    M(G.box, mat(3816010), 0, 0.9, 1.31, 0.9, 1.3, 0.1, b, false);
    const face = Grp(b, 0, 4.2, 1.35);
    M(G.cyl, mat(15789276), 0, 0, 0, 0.95, 0.1, 0.95, face).rotation.x = Math.PI / 2;
    M(G.torus, br, 0, 0, 0.05, 0.98, 0.98, 0.98, face, false);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      M(G.box, mat(2762288), Math.sin(a) * 0.78, Math.cos(a) * 0.78, 0.07, 0.05, i % 3 ? 0.1 : 0.2, 0.02, face, false).rotation.z = -a;
    }
    const mh = Grp(face, 0, 0, 0.1), hh = Grp(face, 0, 0, 0.09);
    M(G.box, mat(1709600), 0, 0.35, 0, 0.06, 0.7, 0.03, mh, false);
    M(G.box, mat(1709600), 0, 0.22, 0, 0.09, 0.45, 0.03, hh, false);
    M(G.pyr, fm2(3824250), 0, 7, 0, 3.2, 2.6, 3.2, b);
    M(G.cylLo, br, 0, 8.4, 0, 0.05, 0.8, 0.05, b);
    const bell = Grp(b, 0, 6.4, 0);
    M(G.cyl, br, 0, 0, 0, 0.35, 0.5, 0.35, bell);
    M(G.hemi, br, 0, 0.25, 0, 0.35, 0.3, 0.35, bell);
    for (const x of [-1.4, 1.4]) M(G.box, d, x, 3.2, 1.4, 0.35, 5.2, 0.35, b);
    const gc = cog(b, 0.5, 8, br);
    gc.position.set(1.35, 2.4, 0.4);
    gc.rotation.y = Math.PI / 2;
    return { parts: { face, minuteHand: mh, hourHand: hh, bell, gear: gc }, anim(dt, s2, st) {
      const run = s2.on === void 0 ? true : s2.on;
      if (run) {
        mh.rotation.z -= dt * 0.4;
        hh.rotation.z -= dt * 0.033;
        gc.rotation.z += dt * 0.6;
      }
      bell.rotation.z = Math.sin(st.t * 2) * (s2.hit ? 0.3 : 0.02);
    } };
  }, { cat: "building", doc: "Clock tower (~9.4 tall) with face, hands, bell, cog. state.on=false freezes the clock (default running)", partsDoc: ["face", "minuteHand", "hourHand", "bell", "gear"] });
  def("clockFace", (root, o) => {
    const b = Grp(root), br = mat(12620874, { metalness: 0.8, roughness: 0.35 }), r = o.size;
    const f = Grp(b, 0, r + 0.1, 0);
    M(G.cyl, mat(15789276), 0, 0, 0, r, 0.1, r, f).rotation.x = Math.PI / 2;
    M(G.torus, br, 0, 0, 0.05, r * 1.03, r * 1.03, r * 1.03, f, false);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      M(G.box, mat(2762288), Math.sin(a) * r * 0.8, Math.cos(a) * r * 0.8, 0.07, r * 0.05, r * (i % 3 ? 0.1 : 0.2), 0.02, f, false).rotation.z = -a;
    }
    const mh = Grp(f, 0, 0, 0.1);
    M(G.box, mat(1709600), 0, r * 0.35, 0, r * 0.06, r * 0.7, 0.03, mh, false);
    M(G.box, mat(4868690), 0, 0.05, 0, r * 0.5, 0.1, 0.3, b);
    return { parts: { hand: mh }, anim(dt, s) {
      if (s.on !== false) mh.rotation.z -= dt * 0.5;
    } };
  }, { cat: "prop", defaults: { size: 1 }, doc: "Standing clock face (clock-arena numeral plate / decor). Options: size", partsDoc: ["hand"] });
  def("pendulum", (root, o) => {
    const b = Grp(root), br = mat(12620874, { metalness: 0.8, roughness: 0.35 }), p = Grp(b, 0, 3.2, 0);
    M(G.cylLo, mat(4868690), 0, 0, 0, 0.12, 0.3, 0.12, p, false).rotation.x = Math.PI / 2;
    M(G.box, mat(6974066, { metalness: 0.6 }), 0, -1.3, 0, 0.06, 2.6, 0.06, p);
    M(G.cyl, br, 0, -2.7, 0, 0.45, 0.12, 0.45, p).rotation.x = Math.PI / 2;
    M(G.box, mat(4868690), 0, 1.6, 0, 0.1, 3.2, 0.1, b);
    M(G.box, mat(4868690), 0, 0.05, 0, 1, 0.1, 0.6, b);
    return { parts: { pendulum: p }, anim(dt, s, st) {
      p.rotation.z = s.on === false ? 0.5 : Math.sin(st.t * 2.2) * 0.5;
    } };
  }, { cat: "prop", doc: "Pendulum (3.3 tall); state.on=false = frozen mid-swing", partsDoc: ["pendulum"] });
  def("momentKristal", (root, o, C) => {
    const b = Grp(root), kinds = { beach: 16767120, kite: 16747146, boy: 9095423, heart: 16738976 }, k = kinds[o.kind] !== void 0 ? o.kind : "heart", c = kinds[k];
    M(G.cyl8, fm2(4868698), 0, 0.15, 0, 0.7, 0.3, 0.7, b);
    const cm = C.uniq(mat(12578815, { flatShading: true, roughness: 0.1, emissive: 6338815, emissiveIntensity: 0.9, opacity: 0.75 }));
    const cr = Grp(b, 0, 1.4, 0);
    M(G.oct, cm, 0, 0, 0, 0.5, 1, 0.5, cr);
    const inner = C.uniq(mat(c, { emissive: c, emissiveIntensity: 1.2 }));
    if (k === "beach") {
      M(G.hemi, inner, 0, -0.35, 0, 0.3, 0.12, 0.3, cr, false);
      M(G.cylLo, inner, 0, -0.1, 0, 0.02, 0.4, 0.02, cr, false);
      M(G.hemi, mat(15231562, { emissive: 15231562, emissiveIntensity: 0.8 }), 0, 0.1, 0, 0.24, 0.12, 0.24, cr, false);
    } else if (k === "kite") {
      M(G.oct, inner, 0, 0.1, 0, 0.18, 0.28, 0.02, cr, false);
      M(G.box, inner, 0, -0.25, 0, 0.02, 0.3, 0.02, cr, false);
    } else if (k === "boy") {
      M(G.sphLo, inner, 0, 0.12, 0, 0.1, 0.1, 0.1, cr, false);
      M(G.box, inner, 0, -0.1, 0, 0.14, 0.3, 0.08, cr, false);
      M(G.cylLo, inner, 0.18, 0, 0, 0.015, 0.6, 0.015, cr, false).rotation.z = -0.4;
    } else {
      M(G.sph, inner, -0.08, 0.05, 0, 0.12, 0.12, 0.1, cr, false);
      M(G.sph, inner, 0.08, 0.05, 0, 0.12, 0.12, 0.1, cr, false);
      M(G.cone, inner, 0, -0.12, 0, 0.17, 0.22, 0.1, cr, false).rotation.z = Math.PI;
    }
    return { parts: { crystal: cr, mat: cm }, anim(dt, s, st) {
      cr.rotation.y = st.t * 0.5;
      cr.position.y = 1.4 + Math.sin(st.t * 1.6) * 0.06;
      const sh = s.hit ? 1 : 0;
      cm.emissiveIntensity = 0.9 + sh * 2 + Math.sin(st.t * 3) * 0.2;
      cr.visible = !s.depleted;
    } };
  }, { cat: "dungeon", doc: "Momentkristal (frozen memory, Reina phase 3). Options: kind beach|kite|boy|heart. state.hit brightens, state.depleted = shattered", partsDoc: ["crystal"] });

  // src/index.ts
  function registerAll(defModel) {
    for (const n of list()) defModel(n, (opts) => make(n, opts), meta(n));
  }
  var KMODELS = { ...core_exports, registerAll };

  // src/global.ts
  window.KMODELS = index_exports;
})();
