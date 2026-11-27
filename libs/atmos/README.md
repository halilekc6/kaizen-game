# kaizen-atmos

Reusable atmosphere module for "Kaizen: Het Land van Stilstand": Three.js r128, TypeScript ES module.
Replaces the engine's hemisphere + sun + fog lighting with a day/night cycle, region presets, sky dome
(sun/moon discs, twinkling stars, instanced low-poly clouds), weather particles and light helpers.

Run the demo: `npm i && npm run dev` (http://localhost:5173). Panel: preset, time, weather, quality. WASD moves, H hides panel.
URL params for screenshots: `?preset=&t=&weather=&i=&still&pause&hide&q=low&frozen=&w=&h=`.

## API

```ts
import { createAtmosphere } from './atmos/src';
const atmos = createAtmosphere(scene, renderer, { preset: 'dal', time: 0.5, dayLength: 1440, quality: 'auto' });
// per frame, BEFORE renderer.render:
atmos.update(dt, { x: player.x, z: player.z, y: groundY }, camera);
```

| call | notes |
|---|---|
| `update(dt, focus{x,z,y?}, camera)` | clock, blend, lights, shadow follow (texel-snapped), sky, particles |
| `setTime(t)` / `getTime()` | 0 = midnight, 0.5 = noon (same convention as engine `setTimeOfDay`) |
| `setDayLength(s)` | default 1440 s (24 min) |
| `pause(flag=true)` / `isPaused()` | stops the clock only; particles keep moving |
| `onPhase(cb(phase,t))` | `dawn` 05:00, `day` 07:15, `dusk` 19:00, `night` 21:00; returns unsubscribe |
| `setPreset(name,{blend=2})` | seconds of cross-fade; 0 = instant. Accepts engine region ids (`schemer`, `kust`, `piek`, `d_*`) |
| `definePreset(name, spec)` | see `PresetSpec` in `src/presets.ts` (day key + partial dawn/dusk/night overrides) |
| `setWeather(type, intensity=1,{blend=4})` | `clear rain storm snow fog fireflies ash`; one active type at a time |
| `onLightning(cb({intensity,distance,delay}))` | also `opts.onLightning`; `delay` = seconds until thunder should play |
| `setFrozen(0..1 \| null)` | frozen time: particles/clouds hang, only a ~5 unit thaw radius around the focus moves. Klokkenpiek preset = 1 |
| `registerLight(light,{nightOnly,flicker})` | torches/lamps; intensity scaled by night factor, flicker 0..1 (true = 0.15). Returns unregister |
| `registerNightGlow(material)` | `emissiveIntensity` (or colour for basic materials) fades up at night. Returns unregister |
| `setQuality('low'\|'medium'\|'high'\|'auto')` | shadow map 512/1024/2048, stars, clouds, particle counts. auto adapts to frame time |
| `lights` | `{hemi, sun, player}` for tweaks. `getNightFactor()` 0..1 |
| `dispose()` | removes everything, restores previous `scene.fog/background` |

Presets: `dal`, `schemerwoud` (night keeps a lantern radius: player light 2.8 over 10 units + hemisphere floor),
`zoutkust`, `klokkenpiek` (desaturated, frozen snow), `dungeon` (no sky, torch light, dust).

## Integration into kaizen-game (render3d.ts)

1. Delete `fog`, `hemi`, `sun` creation (lines ~62-71) and `applyLight()`; keep `scene`, `renderer`, `camera`.
2. After renderer + scene exist: `atmos = createAtmosphere(scene, renderer, { preset, quality: 'auto' })`.
   It sets sRGB, ACES, PCFSoft shadows and exposure itself. The sun's shadow frustum is 60x60 following the focus.
3. In the render loop: `atmos.update(dt, {x: player.wx, z: player.wz, y: groundY}, camera)` before `renderer.render`.
   `camera.far` should be >= 250 (sky dome radius = 0.9 * far; clouds are within 170 units).
4. `setTimeOfDay(t | null)` hook -> `t === null ? atmos.pause(true) : (atmos.setTime(t), atmos.pause(true))`;
   engine event `timeofday` can be fed by `atmos.onPhase`. Region change -> `atmos.setPreset(regionId)`.
   `ambience.*` fields map to a preset: sky/nightSky -> zenith/horizon per key, `fog` -> fogNear/Far, `hemi`, `sun`, `exposure`.
5. Torches/campfires: `atmos.registerLight(pointLight, {nightOnly: true, flicker: true})`; windows/lanterns: `registerNightGlow(mat)`.
6. Lightning: `atmos.onLightning(s => audio.thunder(s.delay))`.
7. Materials need `fog: true` (default). Do not add other lights that cast shadows.

## Gotchas

- r128 applies fog AFTER tone mapping, so scene fog and sky dome use display-space (sRGB) colours; the module handles this,
  but custom ShaderMaterials with fog should do the same. Preset colours are plain sRGB hex values.
- Never toggle `light.visible` (it changes the light count and recompiles all programs); the module only changes intensity.
- No per-frame allocation: particles are GPU-simulated in a box that wraps around the focus.
- Verified (headless Chrome/SwiftShader, `memtest.py`): 6 rounds x 35 preset/weather combinations: geometries 21, textures 1,
  programs 14 constant, JS heap flat (+~0.05 MB/round, decaying). Screenshots: `shoot.py` -> `shots/`.
