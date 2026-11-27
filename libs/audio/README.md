# KAUDIO: procedural music + SFX

Web Audio only: no files, libraries or network. Build: `npx esbuild src/index.ts --bundle --format=esm --outfile=dist/kaudio.esm.js`
(`dist/kaudio.js` is an IIFE, global `KAUDIO`). Type-check: `npx tsc -p .`. Tests: `python3 tools/render.py tracks|sfx|all` (headless Chrome, writes WAVs to `renders/`).

## API (`AudioService`, `src/index.ts`)
```ts
const audio = new AudioService({ ctx? /* inject OfflineAudioContext */, seed? });
audio.unlock();                          // user gesture; creates/resumes AudioContext. Calls before unlock are remembered (music) or dropped (sfx)
audio.setVolume(master, music, sfx);     // 0..1 each (undefined = unchanged)
audio.mute(true|false|undefined);        // toggle when no arg
audio.music.play('dal', { fade: 2 });    // aliases ok: schemerwoud, zoutkust, klokkenpiek, moeras, bergen ...
audio.music.stop(fade);
audio.setIntensity(0..1);                // combat layer (percussion + brass/strings stabs) fades over ANY non-stinger track
audio.setTimeOfDay(0..1);                // 0 day .. 1 night; dal/zoutkust auto-switch to dal_night/kust_night at >= 0.75 (6 s crossfade), darker filter
audio.setListener(x, y);
audio.sfx('hit_flesh', { x, y, listenerX, listenerY, volume, pitch });   // world units: full volume < 160, silent > 760, pan +-0.85 over 420
const h = audio.loop('rain_loop', { volume, x, y }); h.setVolume(v, fade); h.setPosition(x, y, lx, ly); h.stop(fade);
audio.stats();                           // { activeSources, createdSources, activeVoices, droppedVoices, loops }
audio.prerender(seconds, { events: [{ t, intensity, timeOfDay, play, fade }] });  // OfflineAudioContext only, then ctx.startRendering()
audio.defTrack(id, spec);                // add/replace a track (data: TrackSpec in types.ts)
```
Engine compatibility (`core/audio.ts` `AudioService`): `unlock()`, `playMusic(id | null)` (unknown ids go silent with a warning) and the legacy numeric
`sfx(f, d, type, vol, slide, delay)` are implemented, so `setAudioService(createAudio())` works as a drop-in.
Stingers (`victory levelup quest death lullaby`) play once over the current music and duck it.

Tracks: title dal dal_night schemer(woud) kust(zoutkust) kust_night piek(klokkenpiek) grot dungeon combat boss boss_reina shop ending victory levelup quest death lullaby.
Reina's lullaby (E G B, A) recurs in dal, kust_night, piek, boss_reina, ending and the lullaby stinger. Music is data (sections, roman-numeral chords, scale-degree
phrases) plus generative variation per cycle (alternative forms, phrase variation, answer melodies, dropped parts), so loops do not repeat identically.
Voice limiting: per-sfx polyphony caps, 28 global sfx voices (oldest stolen), music voice pool; all nodes are disconnected when their sources end.

## SFX names
swing_sword hit_flesh hit_metal bow_shot arrow_hit fireball_cast fireball_hit ice_cast heal dash step_grass step_stone step_snow step_water chop mine fish_cast
fish_catch smelt smith_hammer cook_sizzle burn eat coin buy sell bank_open ui_click ui_open ui_close quest_new door_open door_locked lever pressure_plate block_push
chest_open key_pickup splash enemy_slime enemy_bat enemy_skeleton enemy_growl enemy_moth enemy_crab boss_roar boss_slam player_hurt player_death level_up.
Loops: rain_loop wind_loop fire_crackle_loop water_loop night_crickets_loop tide_loop.

## Event -> sound
| Event | Sound |
|---|---|
| `region:enter` | `music.play(region.ambience.music)`; ambience loops by region (dal: wind; schemerwoud: crickets at night; zoutkust: tide + wind; klokkenpiek: wind) |
| `timeofday` | `setTimeOfDay(t)` (use 0 at noon, 1 at midnight) |
| enemy aggro/combat start / end | `setIntensity(1)` / `setIntensity(0)` after ~4 s of no combat; boss fight: `music.play('boss')` (`boss_reina` for Reina) |
| melee swing / bow / spell cast | `swing_sword` / `bow_shot` / `fireball_cast`, `ice_cast`; hits: `hit_flesh`, `hit_metal` (armoured), `arrow_hit`, `fireball_hit` |
| `dash`, `heal` | `dash`, `heal` |
| enemy attack/idle | `enemy_slime/bat/skeleton/growl/moth/crab` at enemy x,y (spatial) |
| player damaged / `death` | `player_hurt` / `player_death` + stinger `death` |
| `kill` boss | stinger `victory` |
| `level` | `level_up` + stinger `levelup` |
| `quest:start` / `quest:done` | `quest_new` + stinger `quest` / stinger `victory` |
| `gather` | `chop` (wood), `mine` (ore), `fish_cast` then `fish_catch`; `splash` on water entry |
| `craft` | `smelt`, `smith_hammer`, `cook_sizzle` (success), `burn` (failure); `item` eat: `eat` |
| `gold` +/- , `shop:buy`, `shop:sell`, `bank` | `coin`, `buy`, `sell`, `bank_open` |
| UI | `ui_click`, `ui_open`, `ui_close` |
| `object:use` | `door_open`, `door_locked`, `lever`, `pressure_plate`, `block_push`, `chest_open`; `key_pickup` on key `item` |
| footsteps | `step_grass/stone/snow/water` by ground type, every ~0.35 s of movement, quiet at pitch 0.9..1.1 |
| shop dialog | `music.play('shop')`, back to region music on close |
| `ending` | `music.play('ending')` |
