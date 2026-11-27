# KMODELS: procedural low-poly models for "Kaizen: Het Land van Stilstand"

Three.js r128, primitives only (no textures/files). 1 tile = 2 units, human ~2 tall, feet/base on y=0, models face +Z. sRGB hex colours are converted to linear; shared geometry/material caches; flat shading on foliage/rocks.

## Use

```ts
import * as THREE from 'three';
import { registerAll, make } from './src/index';
registerAll((name, factory, meta) => defModel(name, factory, meta)); // factory(opts) -> {root, update, parts}
const m = make('human', { hat: 'wizard', robe: 0x5a3a8a });
scene.add(m.root);
m.update(dt, { speed, t, attacking, hurtFlash, dead, phase });   // all optional
```
`npm run build` produces `models.js` (global `window.KMODELS`, needs global THREE). `gallery.html?cat=creature&state=attack` shows models (states: idle move attack hurt dead open closed; params cat, only, spec, phase, split, telegraph, tilt, zoom, cols, sp). `python3 shot.py out.png "query" [w h]` takes a headless screenshot.

State fields: `speed` (units/s), `t`, `attacking` (true = loop, or number 0..1), `hurtFlash` (>0 flashes white; the spec's `hurt`), `dead`, `phase` 1..3 (bosses), `telegraph` 0..1 (red glow before big attacks), props: `on open down lit night depleted hit`, `split` (Koning Stilstand). `model.parts` holds named animatable parts. Every model <= 40 meshes. Options `light:true` add PointLights (budget them).

Hero: `make('hero', {cls:'krijger|boogschutter|magier', tier:0-5 (oefen brons ijzer staal maanzilver vonkstaal), tool:'sword|bow|staff|axe|pickaxe|rod|hammer|lantern|grapple'})`, `model.setGear(tier, tool, armor)`.
Human options: skin hair hairStyle(short long bun ponytail spiky mohawk bald) shirt sleeve pants boots belt eye hat(none hood wizard helmet straw crown cap) hatColor plume beard(none short long mustache) beardColor cape apron robe build(normal stout slim) height held heldTier attackStyle.

DESIGN enemy ids available: slime bat wolf kever skel mosgolem koninkje boss dwaallicht schim kruiper wachter schimridder motje motmoeder meeuw krab zoutgeest rifrover organist mor spin schildknaap sneeuwschim echo echo_mini reina (plus generic names).


## humanoid

- **human** (16 meshes): Generic NPC. Options: skin, hair, hairStyle, shirt, sleeve, pants, boots, belt, eye, hat, hatColor, plume, beard, beardColor, cape, apron, robe, build, height, held, heldTier, attackStyle  
  parts: `body, legL, legR, armL, armR, torso, head, hand, handL, cape?`  
  defaults: `{"skin": "tan", "hair": 3811866, "hairStyle": "short", "shirt": 3894949, "pants": 3878950, "hat": "none", "beard": "none"}`
- **hero** (32 meshes): Player hero. Options: cls (krijger|boogschutter|magier), tier 0-5, armor 0-5, tool, skin, hair, hairStyle. API: model.setGear(tier, tool?, armor?), model.getGear()  
  parts: `body, legL, legR, armL, armR, head, hand, handL, cape?, tools, tool`  
  defaults: `{"cls": "krijger", "tier": 0}`

## creature

- **slime** (5 meshes): Options: color, core, size (radius, 0.625 = game slime)  
  parts: `body, eyes, group`  
  defaults: `{"size": 0.625}`
- **bat** (9 meshes): Options: color, wing  
  parts: `mid, wingL, wingR`
- **skeleton** (28 meshes): Options: color, eyes, helmet(bool)  
  parts: `jaw, body, legL, legR, armL, armR, head, hand, handL, torso`
- **skeletonArcher** (28 meshes): Options: color, eyes, hood  
  parts: `jaw, body, legL, legR, armL, armR, head, hand, handL, torso`
- **wolf** (21 meshes): Options: color, mane, belly, eyes, size (1 = ~1.5 long). Snow wolf: {color:0xe8eef2, mane:0xc8d4dc}; dire: {color:0x3a3638, eyes:0xff3a2a, size:1.3}  
  parts: `body, head, jaw, tail, legs`
- **spider** (25 meshes): Options: color, legs, mark, size (1 = ~2 wide). Crystal-cave: {color:0x4a3a6a, mark:0x9a6aff}  
  parts: `body, abdomen, legs, fangs`
- **wisp** (8 meshes): Options: color (glow), core, light (adds a PointLight). Swamp: 0x9aff7a, cave: 0xc08aff  
  parts: `float, core, glow, tail, motes, light`
- **mossGolem** (20 meshes): Options: stone, moss, eyes. ~2.6 tall  
  parts: `body, head, torso, leftArm, rightArm, legL, legR`
- **frogman** (23 meshes): Options: color, belly, spear(bool). Attack = tongue lash + spear jab  
  parts: `body, head, tongue, leftArm, rightArm, legs`
- **harpy** (22 meshes): Mountain storm harpy (bird). Options: color, tips, chest. Flies at y~1.8, dives on attack  
  parts: `float, head, wingL, wingR, tail, talons`
- **elemental** (15 meshes): Options: kind ice|crystal, color, light  
  parts: `float, core, torso, head, leftHand, rightHand, shards, orbit`
- **wraith** (15 meshes): Transparent ghost. Options: color, eyes, light. Death = fades out while rising  
  parts: `float, robe, head, leftArm, rightArm, tatters, light`
- **mimic** (27 meshes): Options: wood, trim. Idle = looks like a closed chest (twitches)  
  parts: `body, lid, tongue`
- **mushroom** (21 meshes): Options: cap, spots, stem. Cave variant: {cap:0x3a8ab0, spots:0x9af0ff}. Attack = spore puff  
  parts: `body, cap, spores`
- **rat** (14 meshes): Options: color, size (1 = ~0.9 long)  
  parts: `body, head, tail`
- **skel** (28 meshes): DESIGN id skel (Skelet)  
  parts: `jaw, body, legL, legR, armL, armR, head, hand, handL, torso`
- **mosgolem** (20 meshes): DESIGN id mosgolem (mini-boss, ~2.6 tall)  
  parts: `body, head, torso, leftArm, rightArm, legL, legR`
- **dwaallicht** (8 meshes): Dwaallicht (wisp). option light:true adds PointLight  
  parts: `float, core, glow, tail, motes, light`  
  defaults: `{"color": 11202815, "core": 16777215}`
- **schim** (15 meshes): Schim (shade); dark wraith with violet eyes  
  parts: `float, robe, head, leftArm, rightArm, tatters, light`  
  defaults: `{"color": 2762048, "eyes": 11832063}`
- **zoutgeest** (15 meshes): Zoutgeest (salt ghost); pale teal wraith  
  parts: `float, robe, head, leftArm, rightArm, tatters, light`  
  defaults: `{"color": 10143940, "eyes": 15269883}`
- **sneeuwschim** (15 meshes): Sneeuwschim (snow shade); icy wraith  
  parts: `float, robe, head, leftArm, rightArm, tatters, light`  
  defaults: `{"color": 12573936, "eyes": 7393535}`
- **spin** (25 meshes): Tandradspin; brass spider with gear mark  
  parts: `body, abdomen, legs, fangs`  
  defaults: `{"color": 6969928, "mark": 14198858}`
- **kever** (15 meshes): Steenkever. Options: color, plate. Attack = roll into a ball.  
  parts: `shell, head, legs, pivot`
- **koninkje** (9 meshes): Koninkje: small crowned slime (boss split child). Options: color, size  
  parts: `body, crown, group`  
  defaults: `{"size": 0.4}`
- **kruiper** (14 meshes): Veenkruiper (bog creeper). Options: color. Attack = erupt/root  
  parts: `body, eyes, mouth, tentacles, bubbles`
- **wachter** (19 meshes): Blinde Wachter (~2.8 tall). Options: skin, armor. Charge = high state.speed  
  parts: `body, torso, head, legL, legR, armL, armR, club, ears`
- **motje** (13 meshes): Motje (small moth). Options: color, wing  
  parts: `mid, wingL, wingR, abdomen, thorax, antennae`
- **meeuw** (10 meshes): Meeuw (gull). Options: color, wing. Attack = swoop  
  parts: `mid, head, wingL, wingR`
- **krab** (20 meshes): Rotskrab. Options: color, belly. Attack = claw pinch  
  parts: `body, clawL, clawR, legs`
- **rifrover** (28 meshes): Rifrover (reef robber): pirate with bandana, cutlass hand and fire bottle (parts.bottle).  
  parts: `body, legL, legR, armL, armR, head`
- **schildknaap** (38 meshes): Klokwerk Schildknaap: brass clockwork squire with tower shield (parts.shield) and sword; moves in ticks.  
  parts: `body, legL, legR, armL, armR, head`
- **echo** (24 meshes): Echo: translucent shadow copy of the player. option tool (default sword), mini=bigger (1.25x). parts.afterimage (blue ghost, trail).  
  parts: `body, legL, legR, armL, armR, head`
- **echo_mini** (24 meshes): Echo: translucent shadow copy of the player. option tool (default sword), mini=bigger (1.25x). parts.afterimage (blue ghost, trail).  
  parts: `body, legL, legR, armL, armR, head`

## boss

- **kingSlime** (23 meshes): Boss 1: Koning Stilstand. phase 1 green, 2 teal (angrier), 3 red, crown askew. Attack = jump slam. Use state.telegraph while winding up  
  parts: `body, core, eyes, brows, mouth, crown, drips, group, bodyMat`  
  defaults: `{"size": 1.92}`
- **swampHag** (34 meshes): Boss 2: Moerasheks (tree witch, ~3.9 tall). phase colors eyes green/yellow/red, roots heave in phase 3. Attack = right-arm sweep. Options: bark, moss, light  
  parts: `body, upper, head, leftArm, rightArm, leftForearm, rightForearm, lantern, roots, hair`
- **frostGiant** (34 meshes): Boss 3: Vorstreus (~4.7 tall). Ice pauldrons grow in phase 2, club grows per phase. Attack = overhead smash. Options: skin, fur, beard, ice  
  parts: `body, torso, head, beard, leftArm, rightArm, leftForearm, rightForearm, club, clubHead, legL, legR, shoulderIce, phaseIce, iceMat`
- **shadowKnight** (31 meshes): Boss 4: Schaduwridder (~3 tall, crystal knight). Phase 2: crystals orbit; phase 3: crystals turn red-pink, cape torn. Attack = two-handed overhead. Options: armor, crystal, cape, light  
  parts: `body, head, leftArm, rightArm, sword, blade, cape, legL, legR, helmCrystals, backCrystals, orbit, crystalMat, visorMat`
- **schimridder** (31 meshes): Schimridder mini-boss (dark knight)  
  parts: `body, head, leftArm, rightArm, sword, blade, cape, legL, legR, helmCrystals, backCrystals, orbit, crystalMat, visorMat`  
  defaults: `{"crystal": 4864650}`
- **organist** (31 meshes): Verdronken Organist (mini-boss): translucent drowned ghost at a pipe organ. parts.organ, keys, pipes. Idle: plays; attack = chord slam.  
  parts: `body, legL, legR, armL, armR, head`
- **koningStilstand** (29 meshes): Boss 1 Koning Stilstand (DESIGN id `boss`). state.split 0..1 = 3-way split: three lobes bulge out and separate (spawn 3 koninkje at 1). state.phase 1..3.  
  parts: `body, core, eyes, brows, mouth, crown, drips, group, bodyMat, lobes, cracks`  
  defaults: `{"size": 1.92}`
- **boss** (29 meshes): Boss 1 Koning Stilstand (DESIGN id `boss`). state.split 0..1 = 3-way split: three lobes bulge out and separate (spawn 3 koninkje at 1). state.phase 1..3.  
  parts: `body, core, eyes, brows, mouth, crown, drips, group, bodyMat, lobes, cracks`  
  defaults: `{"size": 1.92}`
- **motmoeder** (34 meshes): Boss 2 De Motmoeder (giant moth, 4.6 wide). Flies at y~2.4; attack = dive (state.open=true keeps her landed for the punish window). state.phase: 2 adds falling glitter dust, 3 red eyes. telegraph = mouth glow (light-eating).  
  parts: `mid, head, thorax, abdomen, wingL, wingR, hindL, hindR, antennae, eyes, mouth, chains, dust`
- **mor** (40 meshes): Boss 3 Mor (~4.6 tall, ~6 long): hermit crab wearing a drowned church bell. 3 glowing barnacle plates (parts.plates, model.setPlates(n)), chained. attack = claw slam; telegraph = bell clapper rings. phase 3 red eyes.  
  parts: `body, crabBody, shell, bell, clapper, plates, face, mouth, eyes, stalks, clawL, clawR, legs, chains`
- **reina** (37 meshes): Boss 4 Reina de Volmaakte (~2.3 tall). Options: style slash|bow|staff (copies the player style; attackStyle override). halo with minute/hour hands, phase 2 ice crests, phase 3 shield dome (parts.shield) + pink hands. telegraph = hands spin faster.  
  parts: `body, legL, legR, armL, armR, head, hand, halo, ring, minuteHand, hourHand, shield, ice`  
  defaults: `{"style": "slash"}`

## nature

- **tree** (8 meshes): Oak/birch-like tree (~3.4 tall). Options: size, leaf, leaf2, snow, apples. state.depleted = stump, state.hit = shake  
  parts: `trunk, canopy`  
  defaults: `{"size": 1}`
- **pine** (5 meshes): Pine (~4 tall). Options: size, leaf, leaf2, snow (Klokkenpiek)  
  parts: `canopy`  
  defaults: `{"size": 1}`
- **darkTree** (13 meshes): Twisted dark-forest tree with violet glow-fruit (Schemerwoud). Options: size, leaf  
  parts: `canopy, orbs`  
  defaults: `{"size": 1}`
- **deadTree** (5 meshes): Bare dead tree. Options: size, snow  
  parts: ``  
  defaults: `{"size": 1}`
- **palm** (12 meshes): Coast palm (~3.2 tall). Options: size  
  parts: `crown, fronds`  
  defaults: `{"size": 1}`
- **bush** (3 meshes): Bush. Options: size, leaf, leaf2, berries (color hex => berry bush), snow  
  parts: ``  
  defaults: `{"size": 1}`
- **flowers** (11 meshes): Flower patch. Options: color, size  
  parts: ``  
  defaults: `{"size": 1}`
- **reeds** (10 meshes): Reeds / cattails (bog, coast). Options: color  
  parts: ``
- **tallGrass** (9 meshes): Tall grass tuft. Options: color, color2  
  parts: ``
- **rock** (3 meshes): Rock cluster (~0.9 tall). Options: size (2 = boulder), color, color2, moss, snow  
  parts: ``  
  defaults: `{"size": 1}`
- **ore** (7 meshes): Ore rock. Options: kind koper|ijzer|steen|zilver|maanzilver|vonkstaal|zout, size. state.depleted = nuggets gone, state.hit = shake  
  parts: `nuggets`  
  defaults: `{"size": 1, "kind": "koper"}`
- **iceRock** (4 meshes): Ice crystal cluster (Klokkenpiek). Options: size  
  parts: ``  
  defaults: `{"size": 1}`
- **saltCrystal** (5 meshes): Salt crystals (Zoutkust)  
  parts: ``  
  defaults: `{"size": 1}`
- **shell** (6 meshes): Seashell. Options: color, size, glow (herinneringsschelp)  
  parts: ``  
  defaults: `{"size": 1}`
- **tideMarker** (11 meshes): Tide level post, 4 coloured bands. parts.pointer moves with option/state level 0..3 (pass state.level)  
  parts: `pointer`  
  defaults: `{"level": 0}`
- **glowShroom** (8 meshes): Glowing mushroom cluster (emissive, pulses). Options: color, size, light:true adds PointLight. state.depleted = dim (picked)  
  parts: `caps, glow`  
  defaults: `{"size": 1}`

## building

- **cottage** (22 meshes): Cottage 3.2x2.6. Options: roof thatch|tile|slate, wall, smoke. state.night lights the windows. Door at front (+Z).  
  parts: `windows, smoke`  
  defaults: `{"roof": "thatch", "smoke": true}`
- **forge** (16 meshes): Forge/smithy (3.4 wide) with furnace fire, anvil, chimney. Open front +Z. Station for Smid.  
  parts: `fire, glow`
- **marketStall** (19 meshes): Market stall with striped awning. Options: color (stripe)  
  parts: ``
- **bank** (14 meshes): Bank: stone hall with 4 columns, gold coin sign, vault. 4.4x3.8  
  parts: `windows`
- **tavern** (20 meshes): Tavern 4.6x3.2, two storeys, swinging sign. Options: wall. state.night lights windows  
  parts: `sign, windows`
- **mill** (15 meshes): Windmill (~5 tall) with spinning blades. state.speed = blade rad/s (default 0.5)  
  parts: `hub, blades`
- **well** (9 meshes): Village well (~2.3 tall). state.open = bucket moves  
  parts: `bucket, rope`
- **ruins** (13 meshes): Ruined temple court 4x3.2: broken columns, wall, arch. Options: color  
  parts: ``
- **clockTower** (40 meshes): Clock tower (~9.4 tall) with face, hands, bell, cog. state.on=false freezes the clock (default running)  
  parts: `face, minuteHand, hourHand, bell, gear`

## prop

- **net** (18 meshes): Fishing net drying between two poles (2.4 wide)  
  parts: `sag`
- **crate** (6 meshes): Wooden crate (0.7). Options: color  
  parts: ``
- **barrel** (4 meshes): Barrel  
  parts: ``
- **buoy** (4 meshes): Bobbing buoy with lamp  
  parts: ``
- **mothLamp** (12 meshes): Lamp post with orbiting moths (Schemerwoud). Options: light. state.lit=false snuffs it  
  parts: `lamp, moths, lampMat`
- **lanternPost** (10 meshes): Street lantern post (emissive). Options: light:true adds PointLight. state.lit/night false = dim  
  parts: `lamp, lampMat`
- **fence** (5 meshes): Fence segment, 2 long along X (1 tile). Options: color  
  parts: ``
- **fenceGate** (6 meshes): Fence gate, hinge on -X. state.open swings it  
  parts: `gate`
- **bridge** (22 meshes): Plank bridge, 2 wide (X), length (Z) option default 4 (2 tiles)  
  parts: ``  
  defaults: `{"length": 4}`
- **dock** (18 meshes): Pier/dock segment 2 wide, length option (Z). Water level at y=0, deck at y=0.55  
  parts: ``  
  defaults: `{"length": 4}`
- **boat** (10 meshes): Rowing boat (2.2 long, faces +Z). Options: color, trim. state.speed rows the oars; bobs  
  parts: `body, oars`
- **clockGear** (15 meshes): Brass cog on a post. Options: size (radius), speed, dir (-1 reverse), flat, color. Spins only while state.on !== false: frozen outside the Vonk thaw radius -> pass on:false  
  parts: `gear`  
  defaults: `{"size": 1, "speed": 0.5, "flat": false}`
- **clockFace** (16 meshes): Standing clock face (clock-arena numeral plate / decor). Options: size  
  parts: `hand`  
  defaults: `{"size": 1}`
- **pendulum** (5 meshes): Pendulum (3.3 tall); state.on=false = frozen mid-swing  
  parts: `pendulum`

## dungeon

- **dWall** (9 meshes): Dungeon wall block 2x2.4x2. Options: color, trim, moss, ice  
  parts: ``
- **dStairs** (7 meshes): Stairs 2x2: rising towards +Z (down:true = descending into a dark hole)  
  parts: ``  
  defaults: `{"down": false}`
- **dDoor** (8 meshes): Open-able door in a 2-wide frame; hinge -X. state.open  
  parts: `door`
- **lockedDoor** (16 meshes): Double door with golden lock + chains (hidden once open). Options: lock color (boss door: 0xc03030). state.open  
  parts: `doorL, doorR, lock, chains`
- **portcullis** (20 meshes): Portcullis gate, rises on state.open  
  parts: `grate`
- **lever** (6 meshes): Floor lever: state.on flips it (handle leans -z/+z), indicator red/green  
  parts: `handle, indicator`
- **pressurePlate** (4 meshes): Pressure plate 1.7 sq. state.down sinks it and lights the rune  
  parts: `plate, rune`
- **pushBlock** (15 meshes): Pushable stone block 1.6 cube with glowing runes (state.on = brighter)  
  parts: `rune`
- **torch** (5 meshes): Wall torch (mounts on a wall facing +Z). Options: light. state.lit=false = out  
  parts: `flame`
- **brazier** (8 meshes): Standing brazier (1.3 tall). Options: light. state.lit (default true) – dims/snuffs (Motmoeder eats it)  
  parts: `flame, embers`
- **chest** (9 meshes): Treasure chest 1.1x0.7 (front +Z). Options: color, trim. state.open lifts the lid, shows golden glow  
  parts: `lid, glow`
- **crystalSwitch** (4 meshes): Crystal switch on pedestal. state.on glows. Options: color  
  parts: `crystal`
- **statue** (9 meshes): Stone statue on plinth. Options: pose knight|king (seated king, Koninkrijk), color, moss  
  parts: ``  
  defaults: `{"pose": "knight"}`
- **sigil** (5 meshes): Floor sigil for co-op boss door (Gate). state.on = lit. Options: color  
  parts: ``
- **hookRing** (4 meshes): Ankerhaak hook ring on a pillar (2.5 tall); state.on = targeted  
  parts: `ring`
- **momentKristal** (5 meshes): Momentkristal (frozen memory, Reina phase 3). Options: kind beach|kite|boy|heart. state.hit brightens, state.depleted = shattered  
  parts: `crystal`
