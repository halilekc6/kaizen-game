# Architecture (engine contract)

TypeScript (strict) + Vite, real ES modules, Three.js `0.128.0` (npm, API of r128), no globals except the
debug handle `window.K`. Content is **data-driven**: content modules call `def*` functions that fill registries;
engine modules read the registries. New content goes in **new files under `src/content/`** (auto-loaded) and
imports everything from `src/api.ts`.

## 1. File map

| file | owns |
|---|---|
| `index.html` | shell, CSS, the two canvases (`#w3` 3D, `#c` overlay), lobby DOM |
| `src/main.ts` | boot, state machine (`title`, `class`, `play`, `dead`, `win`), frame loop, `window.K` |
| `src/api.ts` | **public API for content** (re-exports below) |
| `src/types.ts` | all definition/runtime/save types |
| `src/registry.ts` | registries + `def*` functions, `WORLD` (home/title region) |
| `src/state.ts` | runtime state `game` (`S` save, `P` player, `R` region, entities, fx), `setState`, `inGame` |
| `src/core/util.ts` | constants (`W H VW T SC TAU MAXP`), rng (`mulberry`), `hash`, math, `wrapText`, `font` |
| `src/core/events.ts` | event bus `on/off/emit` |
| `src/core/input.ts` | `keys`, `pressed` (one frame), `mouse`, `cam` (orbit), `initInput` |
| `src/core/audio.ts` | `AudioService` interface, built-in synth, `sfx`, `defMusic`, `setAudioService` |
| `src/data/*.ts` | base content: classes/styles/tiers, skills/resources, items, stations/recipes, enemies/shots, npcs, quests, object kinds, grounds + region `dal` |
| `src/content/*.ts` | new content (regions, story); `index.ts` auto-imports every file alphabetically after `src/data` |
| `src/world.ts` | region runtime (build, cache, persistence), collision, zones, portals, `enterRegion`, `travel` |
| `src/entities.ts` | player, enemies + AI loop, projectiles, combat, death/respawn, `updPlay` |
| `src/ai.ts` | built-in behaviours `slime`, `bat`, `skel`, `boss` |
| `src/skills.ts` | XP table, levels, gathering, stations/crafting, depletion |
| `src/quests.ts` | quest engine, flags, talk flow, `dialog`, reach/use objectives |
| `src/save/save.ts`, `store.ts` | save format v2, migrations, autosave; `SaveStore` boundary (`LocalStore`) |
| `src/econ/economy.ts` | `EconomyService` boundary (`LocalEconomy`): every gold/item/bank change |
| `src/auth/auth.ts` | `AuthService` boundary (`LocalAuth` no-op) |
| `src/net/transport.ts` | `Transport` boundary; `mqtt.ts` (working), `supabase.ts` (stub with TODO plan) |
| `src/net/protocol.ts` | presence encode/decode (pure); `net.ts` co-op sync + lobby |
| `src/render/render3d.ts` | renderer `r3`: scene per region, terrain/water/scatter, views, camera, lights, `setTimeOfDay` |
| `src/render/models.ts` | model builders (`defModel`) for all base content + humanoid helpers |
| `src/ui/ui.ts` | overlay: HUD, tabs, dialogue + choices, list windows (station/shop/bank), log/toast, menus |
| `src/config.ts` | env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_NET_TRANSPORT` (`mqtt`\|`supabase`) |

**Load order** (`main.ts` imports): registry → `data/index.ts` (classes, skills, items, recipes, enemies, npcs,
quests, objects, regions) → `ai.ts` → `render/models.ts` → `content/index.ts` → engine. Then `boot()`:
`initInput`, `initUI`, `initNet`, `r3.init`, `enterRegion(WORLD.title)`, load save, start loop.
Rule: modules must not touch the DOM or call other modules' functions at import time (only `def*`), so
everything also imports cleanly in Node (unit tests).

## 2. Units and coordinates
Tile = `T` = 48 world px. Logic positions (`P.x`, `e.x`, spawns in runtime) are world px; region data
(spawn, entries, portals, NPC x/y, `api.spawn`) uses **tile coords** (floats allowed; tile centre = `c+0.5`).
3D: 1 tile = 2 units, `x3d = px * SC`, `z3d = py * SC`.

## 3. Registries and `def*` API (all from `src/api.ts`)
Every `def*` returns the stored definition; redefining an id replaces it. Registries are `Registry<T>` with
`.get(id)` (throws on unknown), `.has`, `.list()`, `.map`, `.order` (definition order).

| function | shape (`?` optional) | example |
|---|---|---|
| `defItem` | `{id, name, icon?:'log'\|'ore'\|'bar'\|'shrimp'\|'fish'\|'blob'\|'bone'\|<defIcon id>, color?, heal?, price?}` (order = bag order) | `defItem({id:'veer', name:'Veer', icon:'bone', color:'#fff', price:2})` |
| `defIcon` | `(id, (g: Ctx2D, item) => void)` draws around (0,0), ~28 px | |
| `defSkill` | `{id, name}` (order = skills tab) | `defSkill({id:'alch', name:'Alchemie'})` |
| `defClass` | `{id, name, fav: skillId, desc, hp, speed, style: styleIndex, look:{shirt,pants,hair,...}}`; optional model `heroGear:<id>` | |
| `defStyle` | `{id, name, skill, base, cd, tool:'sword'\|'bow'\|'staff', melee?:{range,arc}, shot?:{kind,speed,r,life,pierce?,off,trail?,hitColor?}, sfx:[f,d,type,vol,slide]}` (hotkeys 1..n) | |
| `defTier` | `(index, {name, color, wep: dmgMult, arm: dmgTakenMult, metal:[hex,matOpts], orb:[hex,matOpts]})` | |
| `defGround` | `{id, colors:[a,b], minimap, speck?:[chance,hex], liquid?, edge?:'tree'\|'rock', edgeColors?, scatter?:{grass,flowers}\|{pebbles,color}}`; numeric id in `GROUND_ID` (definition order) | |
| `defObject` | `(id, {solid?, high?, blocksShots?: bool\|fn(o), minimap?: hex\|fn(o,groundId), model?, batch?, init?(o), interact?(o,{c,r}), prompt?(o)->string\|[text,color], canTarget?(o), persist?: fieldNames[]})`. `solid` blocks walkers (default true), `high` also flyers (default false), shots blocked by default | see lever below |
| `defResource` | `{id, name, skill, req, item, xp, n:[min,max]\|null, start?, resp?, verb, tool:'axe'\|'pick'\|'rod', model?, minimap?, blocksShots?, empty?}`; also registers object kind `id`; raises `get:<item>` | |
| `defStation` | `{id, name, verb, model?, sfx?}`; also object kind `id`; E opens its recipe list | |
| `defRecipe` | `{id, station, name, skill, req, xp, in:{item:n}, out?:{item:n}, gear?:[slot,tier], burn?}`; raises `make:<id>` | `defRecipe({id:'brood', station:'fire', name:'Brood bakken', skill:'kook', req:5, xp:30, in:{graan:2}, out:{brood:1}, burn:true})` |
| `defEnemy` | `{id, name, lvl, hp, dmg:[a,b], r, speed, xp, aggro, ai?=id, model?=id, fly?, boss? (HUD bar, excluded from separation, save on kill), heavy? (no knockback), drop?:[item,chance], gold?:[a,b], respawn?:[a,b] s, top? label height, fx?:{color,n,speed,h}, killBanner?, killLog?}` | |
| `defAI` | `(id, chase(e,c) \| {chase, idle?, onSpawn?})`, `c = {dt, tg, d, a, def, vx, vy}`; set `c.vx/c.vy` px/s. Engine handles idle wander, aggro, leash/return, sidestep, knockback, arena clamp | `defAI('wolf', (e,c) => { c.vx = Math.cos(c.a)*c.def.speed; c.vy = Math.sin(c.a)*c.def.speed; })` |
| `defShot` | `{id, speed, r, life, dmg:[a,b], h?, spin?, model?='shot:<id>'}`; fire with `spawnEShot(kind, x, y, angle, n, true)` (n spread evenly; `true` = replay on co-op followers) | |
| `defNPC` | `{id, name, region, x, y, idle, model?='npc:<id>', shop?: shopId, bank?: true}`; placed after the region generator (keep the tile free) | |
| `defQuest` | see §5 | |
| `defRegion` | see §4 | |
| `defShop` | `{id, name, stock:[{item, price, n?}], buys?}` (sell price = `floor(price/2)`) | `defShop({id:'greta', name:'SMIDSE', stock:[{item:'bstaaf', price:20}], buys:true})` + `defNPC({..., shop:'greta'})` |
| `defModel` | `(id, build(ent, at) -> view \| {build?, update?(view, ent, dt), batch?(objs, region) -> Object3D})`; a view is `{root: Object3D, mats: MeshStandardMaterial[] (white hit-flash for enemies), ...}` | |
| `defTab` | `{id, name, order, draw({x,y,w,h}), click?(mx,my,area)}`; tab width auto-fits | |
| `defMusic` | `(id, start(audioCtx) -> stopFn)`; regions name it in `ambience.music` | |

Model ids the engine looks up: object `model`/`batch`, enemy `model`, `hero`, `heroGear:<classId>`,
`npc` (delegates to `npc:<id>`), `house`, `portal`, `shot:<kind>`. Builders use `r3.GEO`
(`box sph sphLo cyl cone ico dode oct roof`), `r3.mat(hex, opts, uniq?)` (cached unless `uniq`),
`r3.M(geo, mat, x,y,z, sx,sy,sz, parent, shadow?)`, `r3.makeHuman(look)`, `r3.animHuman(view, speed, dt)`,
`r3.setGear(...)`. Object builders get `at = {X, Z, region}` (tile centre in 3D units); objects carry `o.c/o.r`.
External model packs (KMODELS) plug in by calling `defModel` with these ids.

**Enemy example (data + AI + model), in `src/content/wolf.ts`:**
```ts
import * as THREE from 'three';
import { defEnemy, defAI, defModel, r3 } from '../api';
defEnemy({ id: 'wolf', name: 'Wolf', lvl: 8, hp: 24, dmg: [3, 5], r: 14, speed: 150, xp: 35, aggro: 240, drop: ['bot', 0.3], fx: { color: '#888' } });
defAI('wolf', (e, c) => { const s = Math.sin(e.t * 3) * 0.4; c.vx = Math.cos(c.a + s) * c.def.speed; c.vy = Math.sin(c.a + s) * c.def.speed; });
defModel('wolf', {
  build: () => { const root = new THREE.Group(), fur = r3.mat(0x6a6a70, {}, true);
    const body = r3.M(r3.GEO.box, fur, 0, 0.6, 0, 1.1, 0.5, 0.4, root); return { root, mats: [fur], body }; },
  update: (v, e) => { v.body.position.y = 0.6 + Math.abs(Math.sin(e.t * 10)) * 0.08; }
});
```
(Every `mat(..., true)` in `mats` gets the white hit flash.)
Spawn it from a region: `api.spawnArea('wolf', 5, c0, r0, c1, r1)`.

## 4. Regions
```ts
defRegion({
  id, name,                      // name: fallback zone banner
  w, h, seed, generate(api),     // procedural …
  layout?: string[], legend?: { [char]: groundId | {g?, o?, p?, spawn?, extra?, entry?} }, fill?,  // … or ASCII (generate then runs as decorator)
  spawn: [x, y],                 // default arrival / fallback
  respawn?: { region?, at: [x, y], text? },   // after death (default: own spawn)
  entries?: { name: [x, y] },    // arrival points for portals/travel
  portals?: [{ x, y, w?, h?, to, entry?, flag?, locked?, model?, color? }],  // tile rect; flag gates it
  ambience?: { sky, nightSky?, fog: [near, far], hemi: [sky, ground, intensity], sun: [color, intensity], exposure?, music? },
  water?: [{ x, z, w, d, sx?, sz?, color? }],  // animated water planes (3D units)
  title?: { at: [x, y] },        // title orbit + class stage (title region only)
  groundColors?(c, r, groundId) -> [a, b] | null, sparseGrass?(c, r), zoneAt?(c, r, groundId) -> banner | null,
  workHint?                      // "someone has work" text
})
```
`api` (generator): `w h ground obj G (ground ids) R (seeded rng) rect(c0,r0,c1,r1,f) put(c,r,kind,props) clear setGround spawn(type,x,y,extra) spawnArea(type,n,c0,r0,c1,r1,extra) building(c,r,w,h,roofHex) entry(name,x,y)`.
Boss arenas: `api.spawn('boss', x, y, { arena: [c0, r0, c1, r1] })` — the enemy only targets players inside,
is immune while the attacker is outside, and is clamped to the rect.
Runtime: `getRegion(id)` builds once per session (depletion survives trips); `travel(to, entry?)` = enter + save;
`enterRegion` captures persisted object fields of the old region into `S.rs`, rebuilds the 3D scene
(old geometries/materials disposed; cached materials and shared geometries kept), respawns enemies, places
the player (entry name or `{x,y}` px; falls back to `spawn` if solid), resets net state, plays music.
The base valley is region `dal` (seed 20261111, identical layout to v1). `WORLD.home`/`WORLD.title` = `'dal'`.

**Interactable object (dungeon puzzle):** built-in `lever` = `{model:'lever', persist:['on'], interact: toggles o.on and flag o.flag}`.
Place with `api.put(c, r, 'lever', { flag: 'deur_open' })`; a `gate` with `{flag:'deur_open'}` opens when the flag is set.
Own kinds: `defObject('altaar', { interact: o => { if (useItemOn('kristal', o)) setFlag('altaar_vol'); }, prompt: () => '[E] Kristal plaatsen', model: 'altaar', persist: ['vol'] })`.

## 5. Quests and dialogue
```ts
defQuest({ id, giver: npcId, name, pre: [questIds], cond?(S),
  obj: [{ k: 'type:arg', n, l: 'label', say?: lines }],
  intro: lines, busy?: string, outro: lines,
  rew: { xp: {skill: n}, items?: {id: n}, gold?, flags?: {name: value|null}, unlocks?: [regionIds], win? },
  onStart?(q), onDone?(q) })
```
Objective keys: `get:<item>` (gathered), `make:<recipe>`, `kill:<enemy>`, `talk:<npc>` (talk to that NPC; its
`say` lines are shown; NPC gets `!`), `reach:<region>@<x>,<y>[,<radius tiles=1.5>]`, `use:<item>@<objectKind>`
(raised by `useItemOn`), `flag:<name>` (absolute, done while set), `gear:<slot>` with `n` = tier (absolute).
Counters live in `S.cnt` and are **snapshot-based**: only progress after accepting counts. Raise your own with `count(key)`.
Talk order per NPC: hand-in (`?`) → talk objective → busy → offer (`!`) → idle (then shop/bank).
Lines: `string | { text, speaker?, choices?: [{ text, flags?, then?: lines, decline?, fn? }] }`. Choices: keys 1..9 or
click; `flags` are set, `then` lines are inserted next, `decline` closes the dialogue without running `onEnd`
(an intro with a declining choice does not start the quest). `dialog(name, lines, onEnd?, onCancel?)` for any talk.
```ts
intro: ['Help ons?', { text: 'Gaat ge mee?', choices: [
  { text: 'Ja', flags: { hielp_reina: true }, then: ['Goed zo.'] },
  { text: 'Nee', decline: true }] }]
```

## 6. UI
`ui.openList({title, rows: ListRow[] | () => ListRow[], onPick(row, i), footer?, onClose?})` — modal list
(6 rows/page, `[`/`]` pages, digits/click pick, E/Esc/moving closes). Row: `{label, labelColor?, right?,
rightColor?, sub?: [{text,color}], ok?, busy?, progress?}`. Built on it: `ui.openStation(id)`, `ui.openShop(id)`,
`ui.openBank()`. Tabs: `defTab` (base: `tas` 28 slots + gear + gold, `skills`, `quests`). Log: `log(text)`,
banner: `toast(text, seconds?)`. Drawing helpers for tabs: `ui.txt(s,x,y,size,color,align)`, `ui.box`, `ui.drawIcon`.

## 7. Service boundaries (backend plugs in here)
| interface | file | default | swap with |
|---|---|---|---|
| `Transport` (`connect(room,{hosting})`, `setPresence(obj)`, `send(type,payload)`, `peers()`, `onMessage`, `onEvent`, `disconnect`, `newRoomCode`) | `net/transport.ts` | `MqttTransport` | `SupabaseTransport` (`VITE_NET_TRANSPORT=supabase`) or `initNet(t)` |
| `SaveStore` (`load()` raw any-version, `save(S)`, `clear()`, async) | `save/store.ts` | `LocalStore` (`kaizen_rpg_v2`, falls back to v1 key) | `setSaveStore(cloud)` |
| `AuthService` (`getUser`, `signInWithEmail`, `signOut`, `onChange`) | `auth/auth.ts` | `LocalAuth` | `setAuthService` |
| `EconomyService` (`addItem→bool`, `removeItem`, `addGold`, `spendGold`, `buy`, `sell`, `deposit`, `withdraw`) | `econ/economy.ts` | `LocalEconomy` (bag = 28 different items) | `setEconomyService` |
| `AudioService` (`unlock`, `sfx`, `playMusic`) | `core/audio.ts` | synth | `setAudioService` (KAUDIO wrapper) |
All gold/item mutations in game code go through `econ` with a reason (`gather craft loot quest eat shop bank use death`),
so a server implementation can validate them.

## 8. Co-op protocol (v2, `net/protocol.ts`)
Each client sets its presence ~10×/s. Fields: `g` (1 in game), `rg` region, `nm`, `c` class index, `x y`, `f`/`am`
(face/aim ×100), `st` style, `w a` gear tiers, `hp mh`, `dd` dead, `sw` swing counter, `ac` tool index,
`h` hits `[seq, enemyIndex, dmg, ang×100]*` (last 16), `e` enemies `[x, y, hp, flag]*` and `s` enemy shots
`[seq, kind, x, y, ang×100, n]*` (only the region host). Rules: players only see/sync players with the same `rg`;
the host of a region is the in-game player there with the smallest peer id; non-hosts apply damage locally and queue
hits, the host applies them once (sequence numbers); a kill gives credit to everyone who hit it in the last 10 s;
on any region change hit/shot bookkeeping resets. MQTT topics: `kaizen-rpg/v2/<CODE>/<peer>` (presence, `''` = left),
`.../<peer>/m` (broadcast). Test hook: `window.__brokers = {E: 'ws://127.0.0.1:9100'}`.

## 9. State and save format
`game`: `state`, `time`, `S` (save), `P` (player), `R` (region runtime), `enemies`, `shots`, `eshots`, `parts`,
`floats`, `fx`, `near`, `aimPt`, `deadT`. Save v2 (`S`):
```ts
{ v: 2, cls: classId, xp: {skill: xp}, inv: {item: n}, bank: {item: n}, gold, gear: {wep, arm}, style, hp,
  region, x, y (px), q: {questId: {s: 'active'|'done', snap: {key: n}}}, cnt: {key: n}, flags: {name: value},
  unlocked: {regionId: true}, rs: {regionId: {'c,r': {field: value}}}, deaths, time, won }
```
Add a version: bump `SAVE_VERSION`, add `MIGRATE[old](s) -> s'`, keep `migrate()` pure. Autosave every 5 s,
on quest start/finish, crafting gear, boss kill, travel, respawn and page unload. Death: respawn per region config,
lose 5% of carried gold (`DEATH_GOLD_LOSS`).

## 10. Events (`on(name, fn)`)
`state (new, old)`, `game:start`, `region:leave (id)`, `region:enter (id)`, `xp (skill, amt)`, `level (skill, lvl)`,
`item (id, n, reason)`, `gold (n, reason)`, `bag:full (id)`, `bank (id, n)`, `shop:buy|shop:sell (shop, item)`,
`gather (resource, item)`, `craft (recipe)`, `kill (type, enemy)`, `death`, `respawn`, `quest:start|quest:done (id)`,
`flag (name, value)`, `unlock (region)`, `dialog:choice (choice)`, `object:use (obj, item?)`, `save (S)`, `timeofday (t)`.

## 11. Rendering hooks
`setTimeOfDay(t | null)`: 0 = midnight, 0.5 = noon, `null` = fixed region ambience (default). Scales sun/hemisphere,
blends sky/fog to `ambience.nightSky`. `r3.stats()` for GPU counters. Scatter (grass/flowers/pebbles) and edge
trees/boulders are instanced meshes.

## 12. How-tos (each is a new file in `src/content/`)
- **Region:** `defRegion({...})` (§4) + a portal in both regions (`portals` + `entries`; to add a portal to `dal`
  from content: `REGIONS.get('dal').portals!.push({x, y, to:'moeras', entry:'zuid'})`). Gate it with `flag`.
- **Enemy:** `defEnemy` + `defAI` + `defModel` (§3), spawn in a region generator/legend.
- **Item / recipe:** `defItem`, `defRecipe({station, ...})` (new station: `defStation` + `defModel(stationId, ...)`).
- **Quest with choices:** `defQuest` (§5) with a `giver` from `defNPC` (+ `defModel('npc:<id>', () => r3.makeHuman({...}))`).
- **Interactable:** `defObject` with `interact`, `prompt`, `persist`, `model` (§4).
- **UI tab:** `defTab({id:'kaart', name:'KAART', order:40, draw(a){ ui.txt('...', a.x, a.y, 7) }})`.
- **Shop / bank:** `defShop` + NPC `shop: id`, or NPC `bank: true`; or call `ui.openShop(id)` / `ui.openBank()` from an object.

## 13. Tests
See `tests/README.md`: Vitest unit tests (`npm test`) and Playwright browser tests (`python3 tests/e2e/run_all.py`).
