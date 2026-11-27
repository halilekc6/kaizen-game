# Kaizen: Het Land van Stilstand — Design Document v2

Status: design only, not yet implemented. Target: browser, Three.js r128, procedural low-poly, 2-player co-op over MQTT.
Scope: 4 regions, 20 main quests, 16 side quests, 12 skills, 10 spells, 6 gear tiers, 4 dungeons, 4 bosses (+3 mini-bosses), 3–5 hours of play.

Conventions used throughout this document:
- **ids** are lowercase ascii, no spaces. Region ids: `dal`, `schemer`, `kust`, `piek`. Dungeon map ids: `d_ruines`, `d_tempel`, `d_kathedraal`, `d_toren`. Rooms: `d_ruines/R3`.
- Coordinates are **tiles** (`T=48px`), written `region/x,y` (x = column, y = row).
- Times are **in-game clock** (`hh:mm`) unless marked "s" (real seconds).
- Existing ids from `index.html` are kept: skills `hout mijn vis smid kook aanval boog magie def`; items `hout eik koper ijzer bstaaf istaaf rgarnaal garnaal rforel forel slijm bot`; enemies `slime bat skel boss`; NPCs `sato greta wout`; quests `q1..q7`.
- All in-game text is informal Flemish Dutch (ge/gij/uw). Lines are final copy unless marked `[TODO]`.

---

## 1. Design pillars

Five pillars, each extracted from the research (sources in Appendix A).

| # | Pillar | What it means here | Inspired by |
|---|---|---|---|
| P1 | **Eén regio, één regel** | Every region has ONE core rule (light, tide, frozen time; the valley's is "push and restore"). The rule is taught safely in the overworld, developed in side content, twisted in the dungeon, combined with earlier rules in the dungeon's last rooms, and finally *tested* by the boss. The dungeon item is a key that opens the next region. | Zelda dungeons are built around the item found inside, and the boss is beaten with that item (Game Developer, Zelda dungeon article; Dragon Roost Cavern analysis). Kingdom Hearts gives every world its own gimmick (moonlight-only vulnerability in Port Royal). Celeste-style "one mechanic per chapter". |
| P2 | **Elke regio een ander soort verhaal** | Quest *structure* changes per region, not just the setting: valley = open hub + restoration; forest = whodunit investigation with clues; coast = faction choice + planning around the tide clock; mountain = ascent where earlier choices pay off. | OSRS: chained objectives, split MacGuffins, varied rewards (Tales from the Lamp). TotK: each region suffers its own phenomenon caused by one master plan. Witcher 3: choices with no obvious answer and delayed consequences. |
| P3 | **Lees het, leer het, straf het** | Every dangerous attack has an anticipation phase (0.6–1.2 s), a ground decal and a sound. Every boss has explicit punish windows. Later phases *reuse* earlier lessons with a twist instead of resetting. Failure must be explainable. | Telegraphing article (anticipation pause, VFX + SFX), Boss Battle Design and Structure (8-beat structure, stun windows, arena pressure), FromSoftware analysis (punish window vs bait, arenas as teachers, phases that reuse lessons), boss phase article (escalate density/speed, not randomness). |
| P4 | **Een dorp dat leeft en reageert** | NPCs follow hourly schedules, shops open and close, rain changes routines, idle lines ("barks") change with story progress, and the valley is visibly rebuilt by the player. | Majora's Mask: a small world made intricate by schedules and time-tied side quests. Stardew Valley: daily routines and the Community Center restoration loop (general knowledge; wiki pages could not be fetched). |
| P5 | **Samen sterker, nooit afhankelijk** | Co-op is the "Comfort" atom: everything is soloable, but two players make it easier and more fun. Bosses add a "Gate" (both present) and a few mechanics that are faster with two. Quest progress, choices and loot are per player. | The Four Atoms of Cooperative Games (Gate / Comfort / Class / Job). |

Supporting principles (not pillars, but applied everywhere):
- **Connections and shortcuts** between areas so players build a mental map; secrets reward revisits (PC Gamer Metroidvania article, Hollow Knight).
- **Puzzles with readable intent and low punishment for failure**; no hidden-only solutions (Celeste lessons; OSRS "bad puzzle" criticism). Water-Temple criticism applied: the water-level control is always in one visible central place.
- **Light as a resource**, not a filter: it costs fuel and attracts trouble (Kate Plays, light & darkness).

---

## 2. Story bible

### 2.1 The world: Vloeiland

Vloeiland is a land where everything used to *flow*. Under the ground runs **De Stroom**, an invisible current of change. It springs from the **Hartklok**, an ancient clock on top of the **Klokkenpiek**, built by the **Uurwevers** three centuries ago. The Stroom splits in three:
- the **groeistroom** (growth) feeds the valley: crops grow, people learn, the seasons turn;
- the **lichtstroom** (light) feeds the Schemerwoud: trees glow, the moths carry light from branch to branch;
- the **getijdenstroom** (tide) feeds the coast: the sea breathes in and out twice a day.

Each generation one person carries the **Vonk**, a small ember of the Hartklok. The *Vonkdrager* keeps the Stroom moving: where the Vonk burns, time and change are possible. A *Meester* teaches each Vonkdrager. The last Meester is **Sato**.

### 2.2 History (timeline)

| When | Event |
|---|---|
| ~300 years ago | The Uurwevers build the Hartklok. Vonkdragers begin. |
| 15 years ago | **De Grote Springvloed.** Reina (then 17), Sato's student and Vonkdrager, visits Brakhaven with her little brother **Wouter** (8). A storm tide hits. She raises the Vonk to hold back the sea and fails. Wouter is swept away. She concludes: *change takes things from you; only what stands still is safe.* She leaves the Vonk on Sato's doorstep and climbs the Klokkenpiek. |
| 13 years ago | Sato finds a half-drowned boy on the shore of the valley lake (the lake connects to the sea through underground channels; "de zee geeft terug"). The boy remembers nothing except "Wou…". The fishermen raise him: **Wout**. Sato suspects who he is and tells no one. |
| 10 years ago | Reina starts the ritual of **De Eeuwige Middag**: stop the Hartklok at noon so that nothing ever changes again. To do it she must siphon the three currents. She builds **Koning Stilstand** (a slime construct) and sets him on the valley's growth spring like a doorstop: the valley grows lazy and content with "goed genoeg". She binds the **Motmoeder** in the forest to drink its light. She chains **Mor**, the ancient tide-beast, in the cathedral under the sea so the tides go erratic. |
| Now (game start) | Kaizen (21) arrives in the valley as Sato's new student. |

### 2.3 Antagonists and motives

- **Reina "de Volmaakte"** — main antagonist. Not evil; terrified. She believes that if nothing moves, nothing can be lost. She is a perfectionist: precise, calm, cutting. Her tower is spotless. She refers to people by their function. She does not know Wouter survived.
  > "Alles wat beweegt, gaat ooit verloren. Ik heb dat één keer gezien. Eén keer is genoeg."
- **Koning Stilstand** (Ch1 boss) — a construct of "good enough". Lazy, soothing, wants you to sit down.
  > "Rustig maar. Het is goed zo. Het is altijd goed zo."
- **De Motmoeder** (Ch2 boss) — once the forest's light-carrier, now bound and starving, she eats light. Tragic, alien.
- **Mor, het Getijdenbeest** (Ch3 boss) — a colossal hermit crab who wears a drowned church bell as its shell and "breathes" the tides. Chained and in pain; violent because of it.
- **Grey humans** — Oude Brem (sacrifices villagers to save his village), Havenmeester Baert (rigid law that protects but starves), Zwarte Nel (smuggler who feeds people by breaking the law).

### 2.4 Main characters (12)

| id | Name | Where | Role | Personality | Speech-style line |
|---|---|---|---|---|---|
| `sato` | Meester Sato | Dal | Mentor, quest hub | Dry, sparse words, warm under the surface. Hides a 13-year-old guilt. | "Elke dag een klein beetje beter, Kaizen. Meer is het niet." |
| `greta` | Smid Greta | Dal | Smith, shop | Blunt, loud, proud of good work, secretly soft. | "Een slecht zwaard is erger dan geen zwaard. Geen zwaard weet ge tenminste dat ge niet hebt." |
| `wout` | Visser Wout | Dal → Ch4 ally | Fisherman; secretly Reina's brother | Laid-back, jokes, hums a tune he can't place. | "De forel bijt pas als ge genoeg geduld hebt. Ik heb er veel. Geduld, bedoel ik. Geen forel." |
| `fien` | Fien | Dal | Market stall, gossip | Fast talker, knows everyone's business, cheerful. | "Ge hebt het niet van mij, maar Greta heeft gisteren gezongen. Gezongen!" |
| `joris` | Joris | Dal | Banker (De Kluis) | Nervous, precise, loves numbers, sleepwalks. | "Veertig vakken gratis. Meer kost geld. Alles kost geld. Dat is het mooie eraan." |
| `lieve` | Lieve | Everywhere | Travelling cartographer, map/waystone vendor | Enthusiastic, chaotic, always slightly lost herself. | "Ik teken alles wat nog niet getekend is. De laatste tien jaar is dat zowat alles." |
| `mira` | Mira | Schemerwoud | Herbalist, Kruidenkunde teacher, shop | Sleeps by day, sharp-tongued, loyal. | "Als ge mij overdag wakker maakt, hebt ge best een goeie reden. En koffie." |
| `brem` | Oude Brem | Schemerwoud | Village elder, culprit of the mystery | Gentle voice, heavy secret, pragmatic. | "Drie mensen, of een heel dorp. Wat had gij gedaan?" |
| `baert` | Havenmeester Baert | Zoutkust | Harbour master, faction A | Rigid, honest, traumatised by the Springvloed. | "Die dijk is het enige dat tussen deze stad en de volgende vloed staat." |
| `nel` | Zwarte Nel | Zoutkust | Smuggler captain, faction B | Sardonic, generous with her own people, hates being thanked. | "Mijn mensen hebben honger, Kaizen. De dijk eet geen vis." |
| `tikker` | Tikker | Klokkenpiek | Clockwork owl, Hartklok keeper; companion in Ch4 | Fussy, pedantic, funny; immune to frozen time. | "Tik. Tik. Ah! Iets dat beweegt! Wat een opluchting." |
| `reina` | Reina de Volmaakte | Klokkenpiek | Final antagonist | See above. | "Gij noemt dat stilstand. Ik noem het veiligheid." |

Minor NPCs (data only, few lines): `hanne` (weaver, Mosdorp), `pol` (old woodcutter, Mosdorp), `tijl` (kid, Mosdorp), `staf` (farmer, Dal, appears after restoration), `lotte` (innkeeper, Dal, after restoration), dog `bas` (Dal, follows the player for 20 s when petted).

### 2.5 Plot across 4 chapters

**Hoofdstuk 1 — Het Stille Dal (`dal`).** Kaizen learns to chop, fish, smith and fight. The village is half asleep: people say "het is goed genoeg zo". Kaizen fights through the ruins (now a real dungeon), finds Sato's old **Lantaarn**, and defeats Koning Stilstand. His crown bears a seal: *a sun standing still at noon*. Sato recognises it and goes quiet. Line that frames the whole game: "Hij was geen koning. Hij was een deurstop." The village wakes: the bank reopens, a cartographer arrives, villagers start rebuilding (side quest s1). The east road opens.

**Hoofdstuk 2 — Het Schemerwoud (`schemer`).** The forest is losing its light; darkness creeps from the north. In the stilt village **Mosdorp** three people have vanished. Kaizen investigates (lantern-only footprints, a diary, moth scales) and finds that elder Brem has been handing villagers to the Motmoeder in exchange for keeping Mosdorp's fires lit. Choice: expose him or let him make amends. In the **Tempel van het Laatste Licht** Kaizen wins the **Zonnespiegel**, frees the cocooned villagers and defeats the Motmoeder. Her body leaves a **Lichtkern**, not of this forest: stolen light, hidden. Someone is draining the land.

**Hoofdstuk 3 — De Zoutkust (`kust`).** The tides have gone mad: they still follow a clock, but a clock that runs wild. Brakhaven is split between Baert (harbour law, seawall taxes) and Zwarte Nel (smugglers feeding the poor). Kaizen must choose who to help to reach the **Verzonken Kathedraal**, reachable only at low tide. Inside: the **Ankerhaak**, and Mor, chained to its own bell. After Mor, the sea gives back **herinneringsschelpen**: visions of a girl with a Vonk and her little brother, and a lullaby (three notes up, one down). Wout recognises the song. Sato confesses everything: Reina was his student, the previous Vonkdrager; Wout is her brother; he knew and stayed silent out of fear.

**Hoofdstuk 4 — De Klokkenpiek (`piek`).** The sun stops at noon: **De Eeuwige Middag** has begun. Sato gives Kaizen the Vonk Reina left behind. Allies gathered by earlier choices join. On the mountain everything is frozen mid-motion; only near the Vonk does time move. In **De Volmaakte Toren** Kaizen climbs through frozen puzzles to the clock room and fights Reina, who copies Kaizen's own moves "perfectly". Wout speaks to her mid-fight. Defeated, she cannot hold the moment any more.

### 2.6 The twists

1. **The king was a doorstop** (end Ch1): Koning Stilstand was placed, not born. Sets up a hidden mastermind.
2. **The kidnapper is the protector** (Ch2): Brem's betrayal is an act of care; there is no clean answer.
3. **Wout is Wouter** (Ch3): the comic-relief fisherman from minute 5 of the game is the antagonist's lost brother. Seeded early: Wout hums the tune in idle barks from Ch1 ("hm-hm-hm… hm. Van waar ken ik dat toch?"), the music box in side quest s7 plays the same 4 notes, and Reina's tower has a child's drawing of a boy with a fishing rod.
4. **Sato knew** (Ch3): the mentor who preaches "keep moving" stood still out of fear for 13 years. Not villainy; human.

### 2.7 The ending

After Reina falls, Wout reaches her. Final choice (`choice:einde`):
- **`vonk_terug`** — "Geef haar de Vonk terug." Reina becomes a beginner again. She and Wout go down the mountain together; in the epilogue she shows up at Sato's door asking for lesson one.
- **`vonk_gehouden`** — "Houd de Vonk. Ze moet eerst leren leven zonder." Kaizen stays Vonkdrager. Reina walks down with Wout without the Vonk; in the epilogue she works on Baert's seawall (or Nel's boats, per `kust_kant`), building something that will someday break, "en dat is goed".

Both endings: the Hartklok ticks, the sun moves, and for the first time in the game the player sees a **sunset** (a 40 s scripted camera pan while the sky goes from `#f6e7b0` to `#ff8a5c` to `#1b1f3a`). Epilogue cards (text on dark background, 4–6 s each) depend on flags `brem_lot`, `kust_kant`, `einde`, `s13_*`. Last line, Sato:
> "Het is niet af, Kaizen. Het is nooit af. Dat is net het goeie nieuws."
> "Morgen weer."

The game then continues (post-game): time runs, tides return, all side content stays available, title "Vonkdrager" shown under the name.

### 2.8 Tone rules for writers

- Fantasy first. The improvement theme is in names (Kaizen, Stilstand, Volmaakt), in Sato's few lines and in the antagonist's psychology. Nobody gives speeches about self-improvement. Max one "wisdom" line per Sato dialogue.
- Humour is warm and character-driven (Fien's gossip, Joris's numbers, Tikker's pedantry, Lieve getting lost). Never mocking the player.
- Flemish: ge/gij/uw, "awel", "allez", "amai", "efkes", "seffens", "plezant", "ambetant", "goesting" — sparingly, max ~1 per 3 lines. Nel and Greta speak most dialect, Reina and Baert the least.

---

## 3. Regions

Overview of the variety (P1 + P2):

| Region | Core rule | Quest structure | Mood | Dungeon item | Boss twist |
|---|---|---|---|---|---|
| `dal` Het Stille Dal | **Duwen & herstellen**: pushable blocks, levers, keys; rebuild the village | Open hub, tutorial chain, restoration | Warm, pastoral, waking up | Lantaarn | Lure his unstoppable charge into pillars; split phase |
| `schemer` Het Schemerwoud | **Licht & donker**: lantern fuel, light radius, stealth by sound | Whodunit investigation with clues + moral choice | Hushed, eerie, firefly-lit | Zonnespiegel (reflect beams) | Boss only hittable in light; protect/relight braziers; beam her in the dark |
| `kust` De Zoutkust | **Getij**: the map floods/drains on the clock | Faction choice + planning around tide times + timed runs | Salty, lively, windy, shanties | Ankerhaak (grapple) | Strip armour with the hook while the arena floods per phase |
| `piek` De Klokkenpiek | **Bevroren tijd**: world frozen, only the Vonk radius moves | Ascent with allies; earlier choices pay off | Silent, golden, sublime | (Vonk is given) → Zandloper reward | Duel vs a mirror of your own moves; sweeping clock hand; thaw her crystals |

Region graph (gating, Hollow Knight-style interconnection; the valley stays the hub):

```
            [piek] Klokkenpiek
               ^  Klokkenpad (dal/56,2): needs lichtkern + getijdenkern (q18)
               |
[kust] <--- [schemer] <--- [dal] (hub)
 Schaduwpas      Oostweg (dal/83,23): q8 done + lantaarn
 (schemer/30,63): zonnespiegel lights the sun seal (q12 done)
 Return: Huiswaarts spell (Magie 12) and Lieve's waystones (s15) to dal/plein.
```

### 3.1 Het Stille Dal (`dal`) — expanded

**Mood.** Late-summer pastoral that visibly wakes up over Ch1. Before q7 the village is desaturated by 25% and NPC walk speed is 70%; after q7 full colour and normal speed (cheap, strong "the village breathes again" moment).

**Palette.**
| Element | Hex |
|---|---|
| Grass | `#4f7a36` (existing) |
| Path | `#9a8462` |
| Water | `#2f6a95` |
| Sky (day) | `#8ec9ff` |
| Sky (night) | `#10162e` |
| Fog | `#cfe6ff` (day), `#1a2240` (night) |
| Sun light | `#fff2d6`, intensity 1.0 |
| Moon light | `#8fa6ff`, intensity 0.25 |

**Size.** 84 × 48 tiles (existing 70 × 48 + 14 new columns on the **east** side, so all existing coordinates stay valid). Village rect widens from c29–41 to c26–43.

```
x: 0        12        27  29       43 44      58         70           83
y0 ###################################################################
   # oaks   | forest  | fields  .   | QUARRY copper | iron  [P]      #   [P]=Klokkenpad gate (56,2)
   # (c<12) |         | slimes  .   |  steenkevers  | bats            #
y18#        |         |     +--VILLAGE--+           |                 #
y23#=Westpad===========[H] [ plein ]  [K]===========Oostweg============> (83,23) -> schemer
   #  wolves at night |  [S] [G] [F] [W]|   RUINS (49-66,22-33)  | Lieve's camp (74,20)
   #                  +-----------------+   skeletons            | log-bridge shortcut (78,30) Beh.5
y32#   slimes      ~~~ LAKE (22-48,32-46) ~~~ [M]ill(45,35)  [gate 60,34] -> d_ruines
   #                ~~~~~~~~~~~~~~~~~~~~~~~                       |
y47###################################################################
S=Sato's house (30,19)  G=Greta's smithy (38,19)  W=Wout's hut (29,26)  F=Fien's stall (33,22)
K=De Kluis / bank (40,26)  H=Herberg (26,19, ruin until s1)  M=Molen (ruin until s1)
```

**Landmarks.** De Oude Eik (giant oak at 8,10, Lieve viewpoint), the quarry rim (56,4), the lake pier (34,31), the ruins' broken arch (57,23), the Klokkenpad gate (56,2, glowing seal after q17).

**Core mechanic: duwen & herstellen** (intro → develop → twist → combine):
- *Intro:* a pushable boulder blocks the west forest path at (20,23); pushing it is the first thing the player learns (Sato points at it in q1's busy line is unchanged; add a sign "Duw met lopen").
- *Develop:* `d_ruines` R2 — push a block onto a pressure plate.
- *Twist:* R3 — a lever opens a grate for 8 s (timed).
- *Combine:* R5 — the Lantaarn + order puzzle.
- *Restoration (village twist):* side quest s1 lets the player donate materials and gold to rebuild 3 buildings (Herberg, Molen, Marktplein). Each rebuilt building changes the map (new mesh, new NPC, new service). This is the valley's "visible progress" loop.

**Resources (new in dal).** `runensteen` rocks in the quarry (Mijnbouw 1, 8 nodes at 46–50, 3–6), `heelkruid` bushes (Kruidenkunde 1, 6 nodes in fields), Koningsforel spot (pier, only 05:00–07:00, s4).

**Enemies (new).** `wolf` (night only, packs of 3 in the west forest and fields), `kever` (quarry). Mini-boss `mosgolem` in `d_ruines`. See §5.7 for stats.
- `wolf`: circles the player at 3 tiles for 1.5–2.5 s, then crouches **0.5 s** (lowered body, growl sfx 140 Hz) and lunges 4 tiles at 420 px/s. Pack members lunge staggered by 0.6 s. Flees at 25% HP to the nearest tree line and despawns at dawn.
- `kever` (Steenkever): armoured front (120° cone takes ×0.25). Every 5–7 s it rolls into a ball (rattle sfx, **0.7 s**) and charges in a straight line until it hits an obstacle; on hitting a rock or wall it is flipped for **2 s** (takes ×2). Teaches "bait into walls" for the boss.

**NPCs.** sato, greta, wout, fien, joris (from q8), lieve (q8 onward; wanders), staf + lotte + dog bas (after s1). Schedules in §5.11.

**Dungeon: `d_ruines` — De Ruïnes van de Uurwevers.** Entered via the gate at `dal/60,34` (opens on q6 accept). Rooms are 16 × 11 tiles; door positions N/E/S/W at room-edge centres.

```
            [R7 Troonzaal BOSS]
                   |  (grote sleutel)
 [R4 Mosgolem]-[R6 Voorzaal]
       |             |
 [R3 Kerker]   [R5 Crypte (dark)]
       |             |
 [R2 Blokken]--[R1 Voorhal]--(entrance S)
```

| Room | Content | Puzzle / lock | Reward |
|---|---|---|---|
| R1 Voorhal | 2 `skel`. Doors W (open), N (locked, small key), E (blocked by rubble, opens from the other side later = shortcut). | Small-key door N. | — |
| R2 Blokkenzaal | 1 pushable block, 1 pressure plate, 4 `slime`. | Push block onto plate → chest appears. Room resets on exit (block back). | Small key |
| R3 Kerkergang | Long corridor with spike grate. Lever at W end. | Lever opens grate for 8 s; run through (tick-tock sfx). A second lever on the far side keeps it open permanently (one-way shortcut). | — |
| R4 Mosgolem-zaal | Mini-boss `mosgolem`. | Arena. | Chest: **Lantaarn** (quest item), 60 gold |
| R5 Donkere Crypte | Pitch dark (ambient 0.05). 3 unlit braziers + wall carvings showing a sun rising: left, middle, right. Lantern now lights a 3-tile radius (fuel does not drain in this dungeon: soft intro to the forest rule). | Light braziers in the carved order (wrong order = all go out, no damage). | Chest: grote sleutel |
| R6 Voorzaal | Statue of a seated king, rubble to R1 E (push open = shortcut), 2 `skel`, boss door. | Grote sleutel. Gate check: in co-op, door opens when both players stand on the two floor sigils (or after 10 s if the partner is in another region). | — |
| R7 Troonzaal | Boss arena 10 × 10 (existing court geometry, moved into the dungeon map). | — | Boss chest: `kroonscherf`, 250 gold |

**Boss: Koning Stilstand (`boss`).** Arena: 10 × 10 tiles, four **Stilstandszuilen** (pillars, 60 HP-equivalent, only breakable by the boss's charge) at (2,2), (7,2), (2,7), (7,7) inside the arena. While ≥1 pillar stands, the king regenerates **4 HP/s per standing pillar** (green tether lines from pillar to king make this readable). Lesson from `kever`: his charge cannot stop.
- **Phase 1 (100–60%)** "Goed genoeg":
  - *Slijmstorm*: body inflates **0.6 s** (scale 1→1.15, low tone 200 Hz), then 12 slime shots in a ring (existing). Gap of 2 missing shots aligned to the player's position at telegraph start (choice: dodge through the gap).
  - *Logge Stormloop*: red line decal on the floor from king toward the player **0.6 s** (existing wind-up 0.45 s → raise to 0.6 s), charge 440 px/s for 0.55 s. If he hits a pillar: pillar breaks, king stunned **3 s**, takes ×2 damage (punish window). If he hits a wall: stunned 1 s.
  - Cycle: ring, charge, ring, charge… cooldown 2.3 s.
- **Phase 2 (60–25%)** "Zitten blijven": crown flies up and slams down at the player's position: shadow circle radius 90 px grows over **1.2 s**, 12 damage, spawns 3 `slime`. Charges now chain twice (second wind-up 0.45 s). Ring shot cooldown 1.5 s (existing enrage).
- **Phase 3 (<25%)** "Uiteenvallen": splits into three **Koninkjes** (60 HP each, speed 90, contact damage 5–7). If all three are not dead within **10 s** of the first death, survivors re-merge into the king at 15% HP (once; then the next split must be cleared within 15 s). Clear co-op moment.
- Line on intro: "Rustig maar. Het is goed zo. Het is altijd goed zo." On P2: "Waarom blijft ge toch staan? Ga zitten." On death: "Ze… gaat… boos zijn…"
- Co-op: HP 700 → 1120.

**Travel out.** Oostweg east edge (83,23) → `schemer/1,32`. Requires `q8` accepted and `lantaarn` in inventory; otherwise a thorn wall with text "Het is daar pikdonker. Zonder licht gaat ge daar niet in."

---

### 3.2 Het Schemerwoud (`schemer`)

**Mood.** Permanent dusk under a dense canopy. Silent except for drips and distant wingbeats. Pockets of warm firelight (Mosdorp) in a cold blue forest. Eerie, never horror-gory.

**Palette.**
| Element | Hex |
|---|---|
| Ground (moss) | `#2f3d2a`, path `#4a4638` |
| Bog water | `#2b3a33` |
| Sky | `#2a2f3f` (day) / `#0d1018` (night) |
| Fog | `#1b2228`, near 6 tiles, far 16 tiles (day) / near 4, far 11 (night) |
| Ambient light | `#3a4a5a`, intensity 0.30 (day) / 0.12 (night) |
| Lantern / brazier light | `#ffc86b` |
| Glow mushrooms, wisps | `#7fffd4`, `#b9f6ff` |
| Shades (schimmen) | `#0a0a12` body, `#6a5acd` eyes |

**Size.** 64 × 64 tiles.

```
x: 0        10      20      28    36        50          63
y0 ##############################################################
   #                       [ TEMPEL ingang (32,9) ]             #
   #  Dwaallichtpoel        noordbos: blinde wachters           #
   #  (8,12) wisps          (dark, no braziers)                 #
y20#            liana shortcut (24,18) Beh.12                   #
   #   +--MOSDORP--+                                            #
y32>==[ stilts, 6 ]========path======[Lantaarnboom (32,30)]     #   entry from dal at (1,32)
   #  [ braziers  ]   Mira's hut (14,36)                        #
   #   +-----------+                     VEEN (40-60,40-58)     #
   #  schemerhout grove (6-18,44-56)     veenkool, paling       #
   #                                     veenkruipers           #
y63########################[ SCHADUWPAS (30,63) ]################  -> kust
```

**Landmarks.** De Lantaarnboom (huge dead tree whose hollow trunk is a waystone after s15), Mosdorp on stilts with rope bridges, the Dwaallichtpoel (pond of hovering wisps), the Tempel steps, the Schaduwpas's sun seal (stone disc with a carved sun).

**Core mechanic: licht & donker.**
- **Lantaarn** (toggle `L`): when on, light radius **3 tiles**; when off, the player sees only 1 tile + lit areas. Fuel `olie` 0–100; drains **1 per 4 s** while on (100 fuel = 6.7 min). One `olie` item = +25 fuel. Bought (Fien 8 g, Mira 6 g) or crafted (Kruidenkunde 8: `dwaallichtstof` + `flesje`).
- **Light sources:** braziers (`vuurschaal`, permanent once lit, radius 4), glow mushrooms (`gloeizwam`, pick up → 60 s light radius 2 when held/dropped), Lichtbol spell (radius 3, 40 s), lightning (during `onweer` weather, whole map lit for 0.3 s every 8–15 s).
- **Rule for enemies:** `schim` (shade) is **invulnerable unless standing in light**. `dwaallicht` (wisp) is attracted to light (aggro 300 px if the lantern is on, 80 px if off). `wachter` (Blinde Wachter) is blind and hunts by **sound**: moving at full speed makes noise radius 3 tiles; holding `Shift` walks at 50% speed with noise radius 1; attacks and gathering make noise radius 4. Attacking an unaware Wachter from behind = sneak attack ×2.
- *Intro:* q9 — relight 3 braziers; shades in light vs dark (safe, near the village).
- *Develop:* q10 — footprints visible only in lantern light; wisps punish keeping the lantern on.
- *Twist:* s7 — the north forest is dark and full of Wachters: turn the lantern **off** and sneak.
- *Combine:* `d_tempel` — mirrors + Zonnespiegel + darkness + shades.

**Resources.** `schemerhout` (Houthakken 18, grove SW), `veenkool` (Mijnbouw 18, bog rocks), `paling` spot (Vissen 16, bog, **only 20:00–05:00**), `gloeizwam` (anyone, 10 nodes, respawn 90 s), `maanbloem` (Kruidenkunde 1, only visible **20:00–05:00**), vuuraltaar (Runenmaken 10, at 44,20) and levensaltaar (Runenmaken 20, inside the Lantaarnboom).

**Enemies (new).** `dwaallicht`, `schim`, `kruiper`, `wachter`. Mini-boss `schimridder`. Boss `motmoeder`.
- `dwaallicht` (wisp): floats toward light; at 1.5 tiles it flickers **1.0 s** (white strobe + rising whine), then explodes radius 60 px, 8–10 dmg, drains 25 lantern fuel. Killing it before the explosion drops `dwaallichtstof`.
- `schim` (shade): invulnerable outside light (hit text "geen effect" in grey). In darkness +30% speed. Attacks: claw swipe (0.4 s wind-up). Takes ×3 from Zonnespiegel beams. Night: spawn count ×1.5.
- `kruiper` (Veenkruiper): hidden in bog tiles. When a player is within 2 tiles: bubbles **1.2 s**, then erupts and grabs: player rooted **1.5 s**, 6–9 dmg. Exposed for 4 s after, then re-burrows.
- `wachter` (Blinde Wachter): patrols a fixed loop. On hearing noise: turns toward it, screams **0.8 s** (fan decal 60°), then charges 6 tiles at 260 px/s. If the charge hits a tree it is stunned 2 s. Loses interest after 4 s of silence.

**NPCs.** mira, brem, hanne/pol/tijl (after rescue), lieve (camp at the Lantaarnboom from q10).

**Dungeon: `d_tempel` — Tempel van het Laatste Licht.** Entrance `schemer/32,9`. Theme: light beams. All beam logic is grid-based (beam travels tile to tile in 4 or 8 directions; mirrors are diagonal and rotate 90° per `E` press).

```
                 [R7 Motmoeder BOSS]
                        |
 [R4 Schimridder]--[R6 Cocon-zaal]
        |                |
 [R3 Cocon-gang]   [R5 Tweestralen]
        |                |
 [R2 Schimmengang]-[R1 Zonnepoort]--(entrance S)
```

| Room | Content | Puzzle / lock | Reward |
|---|---|---|---|
| R1 Zonnepoort | A shaft of sunlight hits the floor; 1 rotatable mirror; crystal on the N door. | Rotate mirror so the beam hits the crystal → N door opens. (Teaches beams.) | — |
| R2 Schimmengang | 4 `schim` in a dark corridor; a fixed beam crosses it diagonally. | Lure shades into the beam (they become hittable and take ×3 while in it). W door opens when all dead. | Small key |
| R3 Cocon-gang | Cocoon with **Hanne**; 3 `dwaallicht`; 2 braziers. | Cut the cocoon (hold `E` 2 s) while wisps come. Lantern must stay on to see the cocoon → wisp pressure. If `brem_lot=boete`, Brem opens a side door here from R1 (skips R2). | Hanne freed |
| R4 Schimridder | Mini-boss `schimridder` in a ring of 4 braziers. | Arena. | **Zonnespiegel** |
| R5 Tweestralen | Two crystals, one sun shaft, 2 fixed mirrors, small-key door to R6. | Hold the Zonnespiegel (player reflects the beam in the facing direction, 8 dirs) to split the path: fixed mirrors hit crystal A, player's mirror holds crystal B. Both lit simultaneously for 3 s → chest. Co-op: one player mirrors, other guards; solo: crystal A stays lit for 6 s once hit (timed). | Grote sleutel |
| R6 Cocon-zaal | Cocoons with **Pol** and **Tijl**; 2 `schim`; boss door. | Free both. Tijl's outro triggers (q11 complete). | — |
| R7 Glade of the Moth | Boss arena: circle radius 9 tiles, 6 braziers on the rim at 60° intervals, one moon-shaft (fixed light beam source) at the centre that the Zonnespiegel can redirect. | — | `lichtkern`, 400 gold |

Mini-boss `schimridder` (Schimridder): a knight of shadow. Only damageable in light. Every 8 s he extinguishes the nearest brazier with a sword sweep (**1.0 s** raised sword, wind sfx). Player relights with `E` (1 s). Attack: 3-hit combo (0.5 s wind-up, 0.3 s between hits), recovery 1.2 s (punish window). On death drops the Zonnespiegel.

**Boss: De Motmoeder (`motmoeder`).** Arena R7. Lesson tested: light management + mirror.
- **Phase 1 (100–60%)** "Honger":
  - *Duikvlucht*: she flies high (untargetable, shadow on ground). Wing-buzz sfx + shadow circle on the player's position **1.0 s**, then she dives (10–14 dmg) and **lands for 2.5 s**. If she lands inside a lit radius she is *verblind* (dazzled): stunned **3 s**, ×1.5 damage. If she lands in darkness she is invulnerable and swipes (0.5 s).
  - *Lichtvraat*: every 15 s she flies to a lit brazier and starts eating it (**2.0 s**, brazier dims visibly). Dealing 30 damage to her (in light) interrupts; otherwise the brazier goes out. Player can relight (1 s with lantern).
- **Phase 2 (60–25%)** "Stof":
  - *Schubbenwolk*: 3 powder circles (radius 1.5 tiles) appear around the player, **1.5 s** telegraph (falling glitter), then clouds that halve your light radius for 6 s and deal 2 dmg/s.
  - Summons 4 `dwaallicht`-like mothlets (`motje`, 20 HP) that fly to braziers and snuff them in 3 s each.
  - Dive cooldown shortens from 6 s to 4 s.
- **Phase 3 (<25%)** "Nacht": she eats all braziers at once (scripted, 2 s). Total darkness except player light. Only the central moon-shaft remains. She circles at the rim. The player must hold the Zonnespiegel to aim the moon beam at her (beam follows facing direction; she moves at 160 px/s). Each 1.0 s of beam contact = stun 4 s, ×2 damage. Braziers can be relit again during her stun (choice: relight for safety, or deal damage).
- Lines: intro "…licht… zoveel licht in één klein lijfje…" P3: "Donker. Eindelijk stil." Death: "Ik droeg het… van tak tot tak… ik wou het alleen… terug…"
- Co-op: HP 1600 → 2560; one player can relight while the other beams.

**Travel out.** Schaduwpas `schemer/30,63`: a stone sun seal. Requires `q12` done: reflect any beam onto it with the Zonnespiegel (one fixed sun shaft next to it) → rocks part → `kust/12,1`.

---

### 3.3 De Zoutkust (`kust`)

**Mood.** Bright, windy, salty. Gulls, flags, shanty rhythms. Danger comes with the water. Brakhaven is cramped, colourful and arguing with itself.

**Palette.**
| Element | Hex |
|---|---|
| Dry sand | `#e2cf9b`; wet sand (h ≤ tide+1) `#b7a275` |
| Rock / cliffs | `#6f6a62` |
| Shallow sea | `#2f7fa6`; deep sea `#1c4f6e`; foam `#e8f4f8` |
| Sky | `#a9dcf2` (day), `#141c33` (night), storm `#5a6672` |
| Fog | `#e8f4f8`, far 30 tiles (day) |
| Sun light | `#fff7e0`, intensity 1.1 |
| Town roofs | `#c0392b`, `#2e86c1`, `#f4d03f` |

**Size.** 90 × 40 tiles (wide coastline, sea to the south).

```
x: 0    8          30        45        62         70          89
y0 ######[12,1 from schemer]####### cliffs ####################
   #   +---BRAKHAVEN (8-30,3-14)---+          dunes        #
   #   | kade, getijdenpaal (20,12)|     [ZEEGROT (70,12)]  #  water altar, only L0-1
   #   | havenkantoor (24,6)        |      dunes / krabben   #
   #   | Zwarte Markt kelder (12,8) |                        #
   #   +----------------------------+                       #
y15#  beach h2 ..... dunes h3 ..... rock-climb (52,16) Beh.20  #
y22#  ZOUTBANK h0/h1   [wrak Ankerhaven (40,26) h0]  tide pools (shells) #
y30#  ~~~~ sea h-1 ~~~~~~~ sandbar h0 ~~~ [KATHEDRAAL (62,33) h0] ~~~  #
y39#############################################################
```

**Landmarks.** De Getijdenpaal (big painted pole on the quay: shows current tide level 0–3 with coloured bands, and the next low tide time), the wreck of the Ankerhaven (broken mast visible even at high tide), the Kathedraal spire sticking out of the sea, Baert's seawall (dijk) along the town's south edge, the Zeegrot.

**Core mechanic: het getij.**
- Every tile has a height `h` (−1, 0, 1, 2, 3). Global `tide` level 0–3. A tile is **water** when `h < tide`. `h = −1` is always sea. Town is `h = 3` and never floods except in storms (tide 4 is storm-only and floods the quay `h = 3`).
- Tide follows the clock (12 h cycle, two per day), stepping every in-game hour with a 20 s visual transition (water plane height lerp + tile colour change):

| Hour | 00 | 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tide | 2 | 3 | 3 | 3 | 2 | 1 | 1 | 0 | 0 | 0 | 1 | 2 |
(Repeats for 12–23. So low tide 07:00–09:59 and 19:00–21:59; high 01:00–03:59 and 13:00–15:59.)
- Story conceit: before q16 the cycle is "wild": each step has a 25% chance to skip ahead or back one level (the clock "slaat op hol"). After Mor is freed, the tide is exact. This makes the "fixed it" moment felt and makes later tide planning reliable.
- **Rising water on a player:** tile becomes water → player swims (speed 40%, cannot attack or use items, cannot carry quest crates — they float back to the nearest dry tile). No damage, but `zoutgeest`s spawn in water at tide ≥ 2.
- **Wachtbank** (bench at the quay, at the Zeegrot and at the cathedral rock): sit with `E` → time ×8 until you stand up or are hit. Co-op: only speeds up while **both** players sit (otherwise shows "Wacht op uw maat").
- *Intro:* q13 — fetch the log from a wreck at low tide.
- *Develop:* s10 bottles appear at low tide; s11 timed crate run before high tide.
- *Twist:* `d_kathedraal` — the player controls the water level inside.
- *Combine:* hook + tide + stealth (Nel path in q14 uses Schemerwoud-style stealth: guards with lantern cones at night).

**Resources.** `drijfhout` (Houthakken 24, washes up on h0 tiles at low tide, 8 nodes respawn per tide), `maanzilver` (Mijnbouw 25, rocks in the Zeegrot and on h0 reefs, low tide only), `makreel` spot (Vissen 22, quay, **tide ≥ 2**), `kreeftenkorf` placement (Vissen 26: place a lobster pot on h0 tile at low tide, collect `rkreeft` after the next high tide), `zeewier` (Kruidenkunde 12, h0/h1 tiles), water altar (Runenmaken 15, Zeegrot).

**Enemies (new).** `meeuw`, `krab`, `zoutgeest`, `rifrover`. Mini-boss `organist`. Boss `mor`.
- `meeuw` (gull): swarms of 3. Swoops (shadow 0.6 s). On hit, steals 1 random cooked fish from the inventory and flies away (fish icon above it); kill it within 20 s to get it back. Comic and annoying by design; s9 deals with them.
- `krab` (Rotskrab): moves sideways. Shell front ×0.2. **Ankerhaak** flips it (belly up 3 s, ×2). Pincer snap: claws open **0.6 s** then snap 1 tile ahead.
- `zoutgeest` (drowned ghost): only at tide ≥ 2, spawns on/near water, passes through walls. *Golfgreep*: swirling water decal around the player **1.0 s**, then pulls the player 2 tiles toward it. Fades at tide ≤ 1.
- `rifrover` (wreck raider): human. Night + low tide on the Zoutbank and wrecks. Throws a burning bottle: target circle **1.1 s** (arc), leaves fire 3 s (3 dmg/s). Melee cutlass (0.4 s). At 25% HP runs to water and swims away (no loot). If `kust_kant=baert`, 50% fewer rifrovers (Baert's patrols).

**NPCs.** baert, nel, lieve (on the Zoutbank in q13), harbour guards (2, generic), Nel's crew (2, generic).

**Dungeon: `d_kathedraal` — De Verzonken Kathedraal.** Entrance `kust/62,33` is an `h = 0` tile, so it is only reachable at tide 0 (07:00–09:59 or 19:00–21:59); a Wachtbank on the cathedral rock lets players wait for it. Once inside, the outside tide no longer matters. Inside, the water level is **local** and controlled by one **Klokkentouw** (bell rope) in the central hub R2 with three positions: Laag / Midden / Hoog (Water-Temple idea; fix for the criticism: only one control, always in the hub, a painted indicator on every door shows which level opens it).

```
        [R8 Mor BOSS]
             |
 [R6 Galerij]-[R7 Voorkoor]
      |            |
 [R5 Orgel]-----[R2 SCHIP hub + Klokkentouw]-----[R3 Crypte]
                   |              |
               [R1 Narthex]   [R4 Koorgang]
                (entrance)
```

| Room | Opens at | Content / puzzle | Reward |
|---|---|---|---|
| R1 Narthex | any | 2 `krab`. Sign explains the bell rope. | — |
| R2 Schip (hub) | any | Klokkentouw: pull to cycle Laag→Midden→Hoog (3 s bell animation; water plane moves over 4 s). Galleries at 3 heights connect the side rooms. | — |
| R3 Crypte | Laag | Dry floor; 4 sarcophagi; pushable stone onto plate; 2 `zoutgeest` appear if the player sets water to Hoog while inside (they flood up; teaches). | Small key 1 |
| R4 Koorgang | Midden | Floating crates (pushable on water, they float at Midden). Push crates to make a bridge across a gap; at Laag they sit on the floor and block. | Small key 2 |
| R5 Orgelzaal | Midden | Mini-boss `organist`. | **Ankerhaak** |
| R6 Galerij | Hoog | Hook points (`haakpunt`, brass rings) across a flooded nave; hook from ring to ring. A `krab` on a ledge: flip it with the hook. | Grote sleutel |
| R7 Voorkoor | Hoog | Boss door; grote sleutel. Two hook rings that must be pulled at the same time to open (solo: pull one, it stays for 4 s; co-op: both). | — |
| R8 Bell-pit | — | Boss arena. | `getijdenkern`, herinneringsschelp #1, 600 gold |

Mini-boss `organist` (De Verdronken Organist): a drowned ghost at an organ. Plays chords: each chord = a pattern of floor tiles lighting **1.0 s** before erupting with water (columns or checkerboard, readable). Between songs (every 3 chords) he is solid and hittable for 4 s. Drops the Ankerhaak.

**Boss: Mor, het Getijdenbeest (`mor`).** Arena: round flooded bell-pit, radius 10 tiles, 6 stone platforms (h=1..3) and 4 hook rings on pillars. The arena tide rises one level per phase (shrinking safe ground = escalation). Mor's shell is a drowned church bell covered with **3 barnacle plates**.
- **Phase 1 (100–65%), tide 0** "Pijn":
  - *Klauwslag*: a claw rises **0.8 s** (red rectangle 2 × 4 tiles), slams (14–20 dmg).
  - *Klokgalm*: Mor strikes its own bell: expanding ring shockwave (speed 300 px/s) with **one gap** of 45°, marked by a bright foam streak **0.8 s** beforehand. Stand in the gap.
  - Shell takes ×0.2. **Ankerhaak** a barnacle plate (glowing teal) → rip it off (hold 1.5 s; co-op: two hooks = 0.6 s). Each plate removed exposes a soft spot for 6 s (×1.5). 3 plates.
- **Phase 2 (65–30%), tide 1** "Vloed": half the floor floods. Mor submerges: a bubble trail **1.2 s** shows its path, then it bursts out and charges along it. Spawns 2 `krab` every 20 s. The player uses hook rings to zip between dry platforms. Mor surfaces after each charge for 3 s with its face exposed (punish).
- **Phase 3 (<30%), tide 2** "Klok": only 4 platforms dry. Mor clings to the central pillar and its eye-stalks come out. *Getijdengolf*: whole arena sweep from one side, **1.5 s** warning (water pulling back from that side), safe only behind the platform rocks. To finish: hook the bell's crown ring and pull it off (hold 3 s solo, 1.5 s co-op; Mor's claw slam targets you while pulling). Bell off → Mor's soft body is exposed for 8 s windows; repeat until dead.
- Lines (environmental, no speech): it groans in low synth tones. On death, the chain breaks with a bell toll; Mor crawls back into the sea alive (it was never evil). The arena drains. A glowing shell lies where it sat.
- Co-op: HP 2800 → 4480.

**Travel.** Back to forest via `kust/12,1`. Up to the mountain: there is no direct route; the Klokkenpad is in the valley (hub return, the valley visibly changed).

---

### 3.4 De Klokkenpiek (`piek`)

**Mood.** Golden, silent, sublime. The sun hangs at noon; snowflakes hang mid-air; a climber is frozen mid-step, a bird mid-flap. Only around the Vonk do things move and make sound. It should feel like walking through a held breath.

**Palette.**
| Element | Hex |
|---|---|
| Snow | `#e9eef3`; ice `#a8d8f0`; rock `#5c6470` |
| Sky (frozen noon) | `#f6e7b0` |
| Fog | `#dfe9f2`, far 24 tiles |
| Sun light | `#ffe9a6`, intensity 1.2, fixed direction (no shadow change) |
| Vonk light / thawed tint | `#ff8a3d` |
| Frozen object tint | desaturate 60% + `#cfe8ff` overlay |
| Reina's tower | `#f4f1ea` marble, `#c9a03a` gold trim |

**Size.** 40 × 80 tiles (vertical climb, entrance at the bottom).

```
x: 0      10        20        30     39
y0 #########################################
   #   [ DE VOLMAAKTE TOREN (14-26,1-8) ]  #
   #        tower door (20,9)               #
y12#   SPIEGELMEER frozen lake (8-30,12-20)  ijsvis, ijsbloem
y24#   TANDRADKLOOF giant gears (6-34,24-36) spiders, 2 gear gates
y40#   IJSVAL frozen waterfall (18-22,40-46)  bridge only when frozen
y48#   ice ledge shortcut (30,50) Beh.30     #
y55#   HOOGWACHT frozen village (8-30,55-66) Tikker, frozen people (s13)
y70#   switchback path, klokwerk guards      #
y79###########[ KLOKKENPAD (20,79) ]########  <- dal/56,2
```

**Landmarks.** The tower, the Spiegelmeer (lake that reflects the frozen sun), the giant gears of the Tandradkloof, the IJsval, Hoogwacht's frozen market (a juggler with balls mid-air).

**Core mechanic: bevroren tijd en de Vonk.**
- The whole region is **frozen**. Frozen objects keep their state: a frozen waterfall is walkable ice; frozen gears don't turn; frozen enemies are inert statues (solid, block paths); frozen people can't talk.
- The **Vonk** (always on, no fuel) creates a **thaw radius of 2.5 tiles** around its carrier. Inside: objects run (waterfall flows → not walkable; gears turn; enemies wake up and fight; snow falls). Leaving the radius: objects re-freeze after **1.5 s** (visible frost creeping in).
- **Vonkhouder** (pedestals, 1–3 per puzzle): press `E` to place the Vonk; it keeps that area thawed until recalled (`E` at the pedestal or press `V` anywhere to recall: it flies back in 1.5 s). While it's placed the player is unprotected: in **vriesvelden** (blue-tinted zones) the player takes frost damage 3/s and moves at 70% speed outside the Vonk radius. That is the tradeoff (positional resource, different from the forest's fuel resource).
- Ice physics: pushable blocks on frozen floor **slide until they hit something** (classic ice puzzle); on thawed floor they move 1 tile.
- Co-op: each player has their own Vonk (Sato gives one to each; lore: "De Vonk splitst als ze gedeeld wordt"). Thawing a frozen partner (caught in Reina's freeze) takes 1.5 s within 2 tiles.
- *Intro:* q18 at Hoogwacht — walk past frozen people; thaw a stuck gate.
- *Develop:* IJsval — the bridge exists only frozen, but the gate behind it needs a thawed waterwheel: place the Vonk at the wheel, cross the frozen bridge without it (frost damage zone, short).
- *Twist:* `d_toren` F2/F3 — ice sliding + split thaw.
- *Combine:* F5 — Vonk + Zonnespiegel + Ankerhaak in one room.

**Resources.** `ijsden` (Houthakken 30, trees must be thawed to chop), `tijdkristal` (Mijnbouw 31, crystal veins in the Tandradkloof, only minable while thawed; each strike re-freezes it for 1 s), `ijsvis` (Vissen 31, Spiegelmeer: thaw a hole with the Vonk placed on the lake pedestal), `ijsbloem` (Kruidenkunde 26), tijdaltaar (Runenmaken 30, Hoogwacht chapel).

**Enemies (new).** `spin`, `schildknaap`, `sneeuwschim`, `echo`. Boss `reina`.
- `spin` (Tandradspin): clockwork spider. Fast skitter, shoots a web (**0.5 s** rear-up) → slows 40% for 3 s. Frozen when outside thaw; wakes in the Vonk radius.
- `schildknaap` (Klokwerk Schildknaap): moves only on the **tick**: 1 tile per 1.0 s (audible tick). Shield front (×0.25). Overhead halberd strike: halberd glows **0.9 s** (on the tick before), hits 3 tiles ahead on the next tick. Placing the Vonk away from it re-freezes it after 1.5 s = a way to bypass.
- `sneeuwschim` (frost spirit): only active outside thaw radii (it *is* the cold). Icicle volley: 3 icicles fan, **0.7 s** telegraph (ice glints). Inside a Vonk radius it takes ×2 and is slowed; outside ×0.5. Teaches "bring the fight into the warmth".
- `echo`: a shadowy copy of the player. Copies the player's *last used weapon style* and repeats the player's last 3 attacks with a 0.8 s delay (blue afterimage shows the incoming copy). Mini-boss version in F4 (600 HP); 2 regular ones in F5 (200 HP). Teaches Reina's phase 1.

**NPCs.** tikker (Hoogwacht, then follows the player as a non-combat companion in `d_toren`, gives one hint per room on `H`), allies from q18 (at the tower door, see q19), frozen people (s13).

**Dungeon: `d_toren` — De Volmaakte Toren.** Vertical: 6 floors, stairs between them. Spotless marble; Reina's perfectionism as environmental storytelling (labels on everything, a wall of crossed-out drafts, a child's drawing of a boy with a fishing rod in F4, carefully framed).

| Floor | Content / puzzle | Ally effect | Reward |
|---|---|---|---|
| F1 Hal | 4 frozen `schildknaap`. Placing the Vonk on the door pedestal opens the door but wakes 2 guards. | Baert's guards (`kust_kant=baert`) or Nel's smoke bombs (`=nel`): the 2 guards are held/blinded; skip fight. | — |
| F2 IJsglijzaal | Frozen floor; 3 pushable blocks that slide; 2 plates. Thaw radius makes blocks stop where you want (they only slide outside the radius). | — | Small key |
| F3 Tandwielhal | Two gears on opposite walls must turn simultaneously to lift the gate. Vonkhouder at gear A; player walks to gear B through a vriesveld (frost damage). Co-op: one each. | Brem/Hanne (`brem_lot`): their lantern warms the vriesveld (no frost damage). | — |
| F4 Spiegelgang | Mini-boss `echo_mini` (600 HP). Child's drawing on the wall (inspect: "Een tekening. Een jongetje met een hengel. Onderaan, in nette letters: 'W.'"). | Wout comments: "Die hengel… da's een slechte hengel. Zo hield ik hem vroeger ook." | Grote sleutel |
| F5 Zandloperzaal | Final exam: a sun shaft must reach a crystal through a frozen waterfall (thaw it so light passes), via a mirror on a ledge reachable only by Ankerhaak. 2 `echo`, 1 `sneeuwschim`. | — | — |
| F6 Klokzaal | Boss arena (clock face). | — | `zandloper` (trophy, Magie +5% dmg), 1000 gold |

**Boss: Reina de Volmaakte (`reina`).** Arena: a clock face, radius 10 tiles, 12 numerals around the rim (each a small plate), one long clock hand anchored at the centre.
- **Phase 1 (100–65%)** "De Volmaakte Leerling": she mirrors you. She uses the weapon style the player last used (sword / bow / staff variants), repeats the player's last 3 attacks with a **0.8 s** delay (blue afterimage + crystalline chime). Her own combo: 3 strikes (0.5 s wind-up, 0.25 s between), then a **1.2 s recovery** (she adjusts her gloves: "Bijna.") = punish window. Switching styles mid-fight confuses her mirror for 2 s (reward for using all three weapons, which the game trains from q4).
- **Phase 2 (65–30%)** "De Klok": the clock hand sweeps around the arena: one rotation per **8 s**, telegraphed by a ticking that speeds up; the 90° wedge behind the hand is a **freeze zone** for 2 s (player frozen 2 s if caught; partner can thaw in 1.5 s). *Volmaakte Middag*: 4 random numerals glow **1.0 s**, then sun pillars strike them (radius 1.5 tiles, 18–26 dmg). She stays near the centre and only takes ×1 damage when the hand is on her side (she "doesn't move out of the way" — her flaw).
- **Phase 3 (<30%)** "Eén Seconde": every 10 s she freezes the entire arena (white flash, 0.5 s warning: all sound cuts). Only the player's Vonk radius stays thawed. Her shield is invulnerable; 4 **Momentkristallen** (frozen moments: a beach, a kite, a little boy, the Hartklok) appear at the numerals 12/3/6/9. The player must bring the Vonk (carry or place on the numeral pedestal) to a crystal for **2 s** to shatter it; each crystal = −25% shield. She keeps attacking during unfrozen seconds. When all 4 break: she kneels (end).
- Mid-fight scripted beat at 50%: Wout calls out (one dialogue line on screen, no pause): "Rei! Drie omhoog, één omlaag!" — for 4 s she stops attacking (breather, midpoint beat).
- Lines: P1 start "Hij heeft u goed geleerd. Ge zijt hier geraakt." P2 "Ge zijt goed. Maar ge maakt fouten. Ik zie ze allemaal." P3 "Eén seconde. Eén perfecte seconde. Meer vraag ik niet!"
- Co-op: HP 4200 → 6720; she mirrors whichever player hit her last.

**Travel.** `dal/56,2` Klokkenpad gate → `piek/20,79`. Requires q18 objective `use:kernen@klokkenpad` (both `lichtkern` and `getijdenkern`).

---

## 4. Quests

### 4.0 Data format

Quest object (extends the existing `QUESTS` entries; existing fields keep their meaning):

```js
{ id, naam, giver, pre:[questIds|'flag=value'], region, type,
  obj:[{k:'kind:arg', n:1, l:'label', if:'flag=value', when:'hh-hh', t:secs}],
  rew:{xp:{skill:n}, gold:n, items:{id:n}, unlock:['spell:id','region:id','shop:id','flag:x=y']},
  intro:[...], busy:'...', outro:[...],
  outroBy:'npcId'|'verteller'|'flag:kust_kant',   // default: giver
  turnin:'giver'|'auto'|'npcId',                  // default: 'giver'
  talk:{npcId:[lines]},                           // lines spoken when an obj talk:npcId is active
  choices:{flag:{at:'npcId', prompt:'...', opts:[{t:'...', v:'value', req:'...', lines:[...]}]}} }
```

Objective kinds (`k`):

| Kind | Meaning | Notes |
|---|---|---|
| `get:item` | gathered/picked up N since accept | existing |
| `make:item` | crafted N since accept | existing |
| `gear:slot` | own tier ≥ n (`abs:true`) | existing |
| `kill:enemy` | killed N since accept | co-op: credit to every player within 800 px of the kill |
| `talk:npc` | talked to npc while objective active | uses `talk[npc]` lines |
| `reach:region/x,y` or `reach:dungeon/room` | stand within 1.5 tiles / enter room | |
| `use:item@object` | used item on object type N times | `use:hand@cocon` for bare-hand interactions |
| `deliver:item@npc` | hand in N items (removed) | |
| `clue:clueId` | found clue (inspect with E) | `clue:any` with `n` counts distinct clues |
| `choice:flag` | flag has any value | set by a `choices` node |
| `flag:name` | scripted flag set | |
| `escort:npc@region/x,y` | npc reached the target alive | npc follows at 1.5 tiles, 40 HP, enemies target it |
| `score:minigame` | minigame score ≥ n | |
| `collect:set` | N distinct items of a collection set | |

Attributes: `if` (objective only exists when the flag matches), `when` (objective can only progress in that clock window), `t` (timer in real seconds; on expiry the objective resets with a message).

Quest types used (variety check, P2): **G**ather, **C**raft, **K**ill, **E**scort, **I**nvestigation, **Ch**oice, **T**imed, **D**elivery chain, **P**uzzle/dungeon, **B**oss, **Co**llection, **M**inigame, **R**estoration, **S**tealth, **X** exploration.

### 4.1 Main questline (20 quests)

| id | Name | Ch | Giver | Pre | Type |
|---|---|---|---|---|---|
| q1 | De eerste stap | 1 | sato | — | G |
| q2 | Vuur en vis | 1 | wout | q1 | G/C |
| q3 | Brons | 1 | greta | q1 | C |
| q4 | Slijmplaag | 1 | sato | q1 | K |
| q5 | IJzer | 1 | greta | q3 | C |
| q6 | De ruïnes | 1 | sato | q4, q5 | P |
| q7 | Koning Stilstand | 1 | sato | q6 | B |
| q8 | Het zegel van de middagzon | 1→2 | sato | q7 | D/X |
| q9 | Waar het licht ophoudt | 2 | mira | q8 | mechanic intro |
| q10 | De verdwenenen | 2 | mira | q9 | I/Ch |
| q11 | Tempel van het Laatste Licht | 2 | mira | q10 | P |
| q12 | De Motmoeder | 2 | auto | q11 | B |
| q13 | Brakhaven bij eb | 3 | baert | q12 | T/X |
| q14 | Twee kapiteins | 3 | baert | q13 | Ch/S/T |
| q15 | De Verzonken Kathedraal | 3 | flag:kust_kant | q14 | P |
| q16 | Mor, het Getijdenbeest | 3 | auto | q15 | B |
| q17 | Wat de zee teruggaf | 3 | auto | q16 | Co/I (twist) |
| q18 | De eeuwige middag | 4 | sato | q17 | D/rally |
| q19 | De Volmaakte Toren | 4 | tikker | q18 | P |
| q20 | Reina | 4 | auto | q19 | B/Ch (ending) |

#### q1–q5 (existing, unchanged text)

Keep the current objectives and dialogue from `index.html`. Changes: add gold to rewards (q1 `gold:10`, q2 `gold:15`, q3 `gold:20`, q4 `gold:25`, q5 `gold:40`). q4 intro gets one extra line after the existing ones (seeds day/night): "En blijf 's nachts uit het bos. Daar lopen wolven, sinds het dorp niet meer oplet."

#### q6 — De ruïnes (rewritten)

- giver `sato` · pre `[q4,q5]` · region `dal` → `d_ruines` · type P
- obj:
  - `reach:d_ruines/R1` — "De ruïnes binnengegaan"
  - `get:lantaarn` n1 — "Sato's lantaarn gevonden"
  - `reach:d_ruines/R6` — "De voorzaal van de troonzaal bereikt"
- rew: `xp{def:300, aanval:150, boog:150, magie:150}`, `gold:60`
- turnin: `giver`
- intro:
  1. "In het oosten liggen de ruïnes. Vroeger was dat een tempel van de Uurwevers. Nu zit Koning Stilstand er op zijn troon, helemaal achteraan."
  2. "De poort in het zuiden van de ruïnes gaat open voor wie er hard genoeg tegen duwt."
  3. "Binnen vindt ge deuren die niet open willen en blokken die al honderd jaar op dezelfde plek liggen. Duw ertegen. Kijk naar de muren, die vertellen meer dan ik."
  4. "Ergens daarbinnen ligt een lantaarn die van mij was. Breng ze mee. Ge gaat ze nodig hebben."
- busy: "De poort ligt in het zuiden van de ruïnes. Zoek de lantaarn, en kom terug voor ge naar de troon gaat."
- outro:
  1. "Mijn lantaarn. Ik heb ze daar laten liggen op een dag dat ik niet meer verder durfde."
  2. "Ze brandt nog. Natuurlijk brandt ze nog."
  3. "De troonzaal is vlak achter die voorzaal. Eet iets, slaap als ge moet. Hij gaat nergens naartoe. Dat is net zijn probleem."

#### q7 — Koning Stilstand (rewritten outro, no more `win`)

- giver `sato` · pre `[q6]` · type B
- obj: `kill:boss` n1 — "Koning Stilstand verslagen"
- rew: `xp{def:500}`, `gold:250`, `items{kroonscherf:1}`, `unlock:['flag:ch1_done=1']` (remove `win:true`)
- intro (keep the existing two lines, add one):
  3. "Kijk naar zijn pilaren. Iets dat niet kan stoppen, kunt ge laten botsen."
- busy: "De troonzaal ligt achter de voorzaal in de ruïnes."
- outro:
  1. "Hij is weg. Voelt ge het? Het dorp ademt weer."
  2. "Laat mij die scherf eens zien."
  3. "…Dat zegel. Een zon die stilstaat op de middag."
  4. "Ik dacht dat ik dat teken nooit meer zou zien."
  5. "Ga rusten, Kaizen. Morgen vertel ik u meer. Misschien."
- On complete: village colour/speed restore (§3.1), Joris opens the bank, Lieve spawns at the plein, barks update.

#### q8 — Het zegel van de middagzon

- giver `sato` · pre `[q7]` · region `dal` → `schemer` · type D/X
- obj:
  - `talk:joris` — "Joris in de Kluis bezocht"
  - `talk:lieve` — "De kaartenmaakster ontmoet"
  - `get:olie` n3 — "Lampolie gekocht"
  - `reach:schemer/3,32` — "Het Schemerwoud betreden"
- rew: `xp{def:200, behendigheid:150}`, `gold:50`, `unlock:['spell:huiswaarts','region:schemer']`
- turnin `auto`, outroBy `verteller`
- intro:
  1. "Dat zegel hoort bij iemand die ik lang geleden gekend heb. Meer zeg ik er nu niet over."
  2. "Wat ik wel weet: de Stilstand was geen koning. Hij was een deurstop. Iemand heeft hem hier neergezet om ons dal stil te houden."
  3. "In het oosten ligt het Schemerwoud. Daar verdwijnt al jaren het licht. Dat is geen toeval."
  4. "Er is een kaartenmaakster in het dorp aangekomen. Ze wil u spreken. En Joris heeft zijn Kluis terug opengedaan, nu er weer volk op straat is."
  5. "Koop olie bij Fien voor de lantaarn. In dat bos is licht geen luxe."
- busy: "Joris, de kaartenmaakster, olie bij Fien. Dan de Oostweg op."
- talk:
  - joris: ["Ah! Een klant! Mijn eerste in… wacht… negen jaar en vier maanden.", "Welkom in de Kluis. Wat ge hier binnenbrengt, ligt hier veiliger dan in uw broekzak. Geloof mij, ik heb broekzakken gezien.", "Veertig vakken, gratis. Meer kost geld. Alles kost geld. Dat is het mooie eraan."]
  - lieve: ["Hela! Gij zijt degene die de Stilstand heeft platgeslagen? Amai. Ik had u groter verwacht.", "Lieve. Kaartenmaakster. Ik teken alles wat nog niet getekend is, en de laatste tien jaar is dat zowat alles, want niemand ging nog ergens naartoe.", "Ik trek mee naar het oosten. Ge gaat mij overal tegenkomen. Meestal verloren, maar toch.", "Als ge een mooi uitzichtpunt vindt, zeg het mij. Ik maak er een wegsteen van, dan kunt ge daar later naartoe springen."] → starts side quest s15
- outro (verteller):
  1. "Achter u valt het licht van het dal weg tussen de bomen."
  2. "Het enige dat hier nog beweegt, is het licht van uw lantaarn."
- Also on accept: Sato teaches the spell Huiswaarts ("Als ge ooit terug moet: lucht en aarde, en denk aan thuis. Dan zijt ge hier." — 1 extra line when Magie ≥ 12; otherwise "Als ge wat meer magie kent, leer ik u de weg naar huis.").

#### q9 — Waar het licht ophoudt

- giver `mira` (stands at Mosdorp's west entrance `schemer/9,32` on first arrival, then moves to her hut) · pre `[q8]` · type mechanic intro
- obj:
  - `use:lantaarn@vuurschaal` n3 — "Vuurschalen aangestoken"
  - `kill:schim` n4 — "Schimmen verslagen"
  - `talk:brem` — "Met Oude Brem gesproken"
- rew: `xp{magie:300, def:400}`, `gold:120`, `items{olie:4}`, `unlock:['spell:lichtbol','shop:mira']`
- intro:
  1. "Blijf staan. …Ge hebt licht bij. Dan zijt ge geen schim."
  2. "Mira. Ik maak drankjes en ik slaap overdag. Als ge mij ooit wakker maakt, hebt ge best een goeie reden."
  3. "Mosdorp leeft van zijn vuurschalen. Drie zijn er vannacht uitgegaan. Steek ze terug aan met uw lantaarn."
  4. "En onthoud dit: een schim kunt ge alleen raken als hij in het licht staat. In het donker gaan uw pijlen er dwars door. Ge kunt dat van mij leren, of op de pijnlijke manier."
- busy: "Drie vuurschalen, vier schimmen, en spreek daarna met Oude Brem. Hij is de dorpsoudste."
- talk:
  - brem: ["Een vreemdeling met een lantaarn. Het is lang geleden.", "Welkom in Mosdorp. Blijf zolang ge wilt.", "Maar ga 's nachts niet naar het noorden. Daar is niets meer voor ons.", "…Niets."]
- outro:
  1. "Brem heeft u ontvangen? Hij is voorzichtig, de laatste tijd. Voorzichtiger dan anders."
  2. "Er zijn mensen verdwenen. Drie, in één seizoen. Brem zegt dat ze het bos in gelopen zijn."
  3. "Ik geloof er niks van. En nu ik u bezig heb gezien: gij misschien ook niet."
  4. "Hier, iets voor uw staf. Vuur en lucht samen geven een lichtbol. Handiger dan olie, als ge de runen hebt."

#### q10 — De verdwenenen (mystery)

- giver `mira` · pre `[q9]` · type I/Ch
- Clues (each an inspectable object; inspecting sets `clue:<id>` and shows the text):

| clue id | Where | How found | Text |
|---|---|---|---|
| `kaarsvet` | Hanne's empty house `schemer/12,29` | inspect the doorstep | "Zwart kaarsvet op de drempel. Niemand in Mosdorp brandt zwarte kaarsen. Behalve op de dag van een begrafenis." |
| `voetsporen` | from Hanne's house north to Brem's house `schemer/17,27` | **only visible in lantern light** (glowing prints in a 3-tile radius); inspect the last print | "De sporen gaan niet naar het bos. Ze gaan naar het huis van Brem. En dan weer naar buiten, naar het noorden. Twee paar voeten. Eén paar sleept." |
| `dagboek` | Pol's hut, under the bed `schemer/20,35` | inspect | "'Brem zegt dat het offer de mot tevreden houdt. Eén per seizoen. Ik heb gezegd dat ik oud ben en dat het mij niet uitmaakt. Als het maar niet de kleine is.' — Pol" |
| `schubben` | on a coat in Brem's porch `schemer/17,28` | pick up `motschubben`, then `deliver:motschubben@mira` to identify | Mira: "Motschubben. Van een grote. Héél grote. Ik verkoop ze als poeder, maar deze zijn vers. Die heeft iemand van dichtbij gezien." |
| `speelgoed` | at the Tempel steps `schemer/31,11` | inspect (north forest, Wachters patrol nearby) | "Een houten paardje. Tijl liet het nooit los. Iemand heeft het hier laten vallen, of achtergelaten als teken." |

- obj:
  - `clue:any` n3 — "Aanwijzingen gevonden (3 van 5)"
  - `flag:beschuldiging=brem` — "De schuldige aangesproken" (completes only for the value `brem`; a wrong accusation sets the flag to `mira` and the objective stays open)
  - `choice:brem_lot` (`if:'beschuldiging=brem'`) — "Over Brem beslist"
- rew: `xp{magie:500, def:400, kruidenkunde:200}`, `gold:200`, `unlock:['flag:tempel_open=1']`; if `brem_lot=boete`: `items{tempelsleutel:1}`
- intro:
  1. "Hanne de weefster. Oude Pol. En de kleine Tijl, acht jaar. Allemaal weg, zonder een woord."
  2. "Ik ben een kruidenvrouw, geen speurneus. Maar gij hebt een lantaarn en goeie ogen."
  3. "Zoek in hun huizen. Kijk met licht, er zijn dingen die ge in het donker niet ziet. En als ge iets vindt dat ge niet snapt, breng het naar mij."
  4. "Als ge weet wie erachter zit, zeg het dan in zijn gezicht. Niet in het mijne."
- busy (dynamic): 0–2 clues: "Hanne woonde aan de westkant, Pol bij het water. Kijk ook naar wat er tussen de huizen ligt." / ≥3 clues: "Ge weet genoeg om iemand aan te spreken. Zijt ge zeker? Dan doe het."
- choices:
  - `beschuldiging` (at `brem` or `mira`; prompt "Wie neemt de mensen mee?"):
    - "Gij, Brem." → `brem`. req: clues include `dagboek` or `voetsporen`; else lines: ["Ik? Een oude man met een slechte heup? Kom terug als ge meer hebt dan een gevoel."] and the choice stays open.
    - "Mira." → `mira` (red herring, low punishment): Mira: ["Ik. Omdat ik motschubben verkoop.", "…Ik had beter verwacht van iemand die ik zelf heb binnengelaten.", "Zoek verder. En kom pas terug als ge het meent."]. Sets `mira_boos=1` (Mira's shop +25% until s5 is done). The choice stays open for Brem.
    - "Ik weet het nog niet." → no flag.
  - Confrontation lines (after `beschuldiging=brem`), Brem:
    1. "…Ge hebt goed gezocht."
    2. "Ja. Ik heb ze naar de tempel gebracht. Hanne. Pol. En de kleine."
    3. "De Motmoeder eet het licht van dit bos. Elke nacht wat meer. Ze heeft mij een belofte gedaan: één slaper per seizoen, en Mosdorp houdt zijn vuurschalen."
    4. "Ze leven nog. Ingesponnen. Ze slapen. Zolang ze slapen, blijft het licht hier branden."
    5. "Zeg mij nu eens, vreemdeling. Drie mensen, of een heel dorp. Wat had gij gedaan?"
  - `brem_lot` (at `brem`; prompt "Wat doet ge met Brem?"):
    - "Het dorp moet dit weten." → `publiek`. Brem: ["Dan is het zo. Ik ga het zelf zeggen. Dat ben ik ze tenminste verschuldigd."]. After q11: Brem leaves Mosdorp (hut empty, door boarded), Mira: "Ze hebben hem het dorp uitgezet. Ik weet niet of ik blij moet zijn."
    - "Maak het zelf goed. Help mij ze terug te halen." → `boete`. Brem: ["Ik had niet gedacht dat iemand mij nog een kans zou geven.", "Hier. De sleutel van de zijdeur. Die brengt u voorbij de eerste gang.", "Ik wacht aan de tempeltrap. Als ze buitenkomen, wil ik de eerste zijn die ze zien. Ook als ze mij slaan."]
- outro (Mira): ["Het is dus waar.", "Breng ze terug, Kaizen. Alle drie. De rest lossen we hier zelf op, zoals een dorp dat doet."]

#### q11 — Tempel van het Laatste Licht

- giver `mira` · pre `[q10]` · region `d_tempel` · type P
- obj:
  - `reach:d_tempel/R1` — "De tempel binnengegaan"
  - `use:hand@cocon` n3 — "Slapers bevrijd"
  - `get:zonnespiegel` n1 — "De Zonnespiegel gevonden"
- rew: `xp{magie:600, def:500}`, `gold:150`, `unlock:['spell:heling']`
- turnin `auto`, outroBy `tijl` (fires when the last cocoon is cut, in R6)
- intro: ["De tempel is van vóór Mosdorp. Hij is gebouwd om licht te bewaren, niet om het op te eten.", "Er hangen spiegels binnen, zeggen de oude verhalen. Gebruik ze. En neem olie mee. Veel olie."]
- busy: "De tempel ligt in het noorden, voorbij de Blinde Wachters. Doe uw lantaarn uit als ge erlangs sluipt."
- Rescue lines: Hanne (R3): ["Waar… is het al ochtend?", "Nee. Hier is het nooit ochtend. Ik weet de weg naar buiten wel, ga gij maar verder."] · Pol (R6): ["Ah. Ze heeft mij nog niet opgegeten. Dat is plezant nieuws voor een oude man."]
- outro (tijl):
  1. "Zijt gij een schim? …Nee. Ge hebt een lamp. Schimmen hebben geen lampen."
  2. "Ze zit daarachter. De grote mot. Ze zingt als ze honger heeft."
  3. "Ze zingt nu."

#### q12 — De Motmoeder

- auto-start on q11 complete · type B
- obj: `kill:motmoeder` n1 — "De Motmoeder verslagen"
- rew: `xp{def:900, aanval:300, boog:300, magie:300}`, `gold:400`, `items{lichtkern:1}`, `unlock:['region:kust','flag:ch2_done=1']`
- turnin `mira`
- outro (Mira):
  1. "Het licht komt terug. Kijk naar de bomen, Kaizen. Ze gloeien weer, zoals toen ik klein was."
  2. "En wat is dat, in uw hand? Een kern van licht. Die komt niet uit dit bos. Die is gestolen, en hier verstopt."
  3. "Iemand heeft ons licht weggezogen en die mot gebruikt als rietje."
  4. "De Schaduwpas, in het zuiden. Daarachter ligt de kust. Ik hoor al maanden dat de zee daar tekeergaat zonder reden. Als ik gij was, keek ik daar."
- Brem/Hanne line after q12 depending on `brem_lot` (bark).

#### q13 — Brakhaven bij eb

- giver `baert` (at the town gate `kust/14,3`) · pre `[q12]` · type T/X
- obj:
  - `reach:kust/40,26` — "Het wrak van de Ankerhaven bereikt"
  - `get:scheepslog` n1 — "Het scheepslog gevonden"
- rew: `xp{behendigheid:400, vis:300}`, `gold:150`, `unlock:['flag:wachtbank=1']`
- intro:
  1. "Halt. Brakhaven is gesloten voor… ah. Gij zijt die van Mosdorp. Het nieuws reist hier sneller dan de vloed."
  2. "Havenmeester Baert. Ik zorg dat deze stad niet in zee schuift. Dat is de laatste tijd een dagtaak."
  3. "Het tij is zot geworden. Vroeger twee keer eb, twee keer vloed, zo stipt als een klok. Nu is het nog altijd een klok, maar ene die op hol slaat."
  4. "Bij laagwater ligt het wrak van de Ankerhaven droog op de Zoutbank. Daarin zit het scheepslog. Haal het. En kijk naar het water: als het stijgt, stijgt het snel."
  5. "De getijdenpaal op de kade zegt u wanneer. Of ge gaat op die bank zitten wachten. Daar staat ze voor."
- busy: "Laag water: gaan. Hoog water: hier blijven, of zwemmen. Kijk naar de paal."
- outro:
  1. "Het log. Laatste notitie: 'Het water luistert naar de klok in de kathedraal.'"
  2. "De Verzonken Kathedraal. Natuurlijk. Ze ligt al vijftien jaar onder water, sinds de Springvloed."
  3. "Bij het laagste water komt ge er misschien bij. Maar ge hebt de Tijkaart nodig om de weg over de bank te vinden, en de havensleutel voor de poort."
  4. "De sleutel heb ik. De Tijkaart heeft Zwarte Nel gestolen. Ga maar eens met haar praten. Of beter: niet."

#### q14 — Twee kapiteins (faction choice)

- giver `baert` · pre `[q13]` · type Ch/S/T
- obj:
  - `talk:nel` — "Zwarte Nel gesproken"
  - `choice:kust_kant` — "Een kant gekozen"
  - `get:smokkelkist` n3 `if:'kust_kant=baert'` `when:'07-10,19-22'` — "Smokkelkisten in beslag genomen" (crates in 3 tidal caves on h0; must be carried back before the tide rises; a crate dropped in water floats back to its cave)
  - `deliver:smokkelkist@baert` n3 `if:'kust_kant=baert'`
  - `get:havensleutel` n1 `if:'kust_kant=nel'` `when:'22-05'` — "De havensleutel gestolen" (stealth: Baert's office `kust/24,6`, 2 guards with 60° lantern cones; caught = escorted out, retry; uses Schemerwoud lessons)
  - `deliver:havensleutel@nel` n1 `if:'kust_kant=nel'`
- rew: `xp{behendigheid:500, def:500}`, `gold:300`, `items{tijkaart:1}`, plus `baert`: `items{havensleutel:1}`, `unlock:['shop:havenwinkel_korting']`; `nel`: (she returns the key to you), `unlock:['shop:zwartemarkt']`
- intro (Baert): ["Ge gaat naar Nel. Ze gaat u vertellen dat ik een tiran ben.", "Luister naar haar als ge wilt. Maar kom daarna naar mij."]
- talk:
  - nel: ["Kijk eens aan, de held van het bos. Komt ge mij de les lezen voor Baert?", "Zwarte Nel. Ja, ik smokkel. Zout, vis, drank, wat ge maar wilt. Weet ge waarom?", "Sinds het tij zot doet, mogen we van Baert niet meer uitvaren. Te gevaarlijk, zegt hij. En hij heft belasting op alles wat binnenkomt, om zijn dijk te betalen.", "Mijn mensen hebben honger, Kaizen. De dijk eet geen vis.", "Ik heb de Tijkaart. Hij heeft de sleutel. Eén van ons gaat u helpen. Kies maar."]
  - baert (after talking to Nel): ["Vijftien jaar geleden stond ik op die kade. Ik zag een muur van water. Ik zag een meisje dat probeerde hem tegen te houden met haar blote hand.", "Ze kon het niet. Niemand kan dat. Daarom bouw ik een dijk.", "Elke vis die Nel binnensmokkelt, is een steen die ik niet kan betalen. Zo simpel is dat. En zo ambetant."]
- choices:
  - `kust_kant` (at `nel` or `baert`; prompt "Wie help ik?"):
    - "Baert. Die dijk redt levens." → `baert`. Baert: ["Goed. Nel verstopt haar kisten in de grotten op de Zoutbank. Haal er drie, bij laagwater. Dan heeft ze niks meer om mee te onderhandelen."]
    - "Nel. Eerst eten, dan dijken." → `nel`. Nel: ["Ha. Ik wist dat ge verstandig waart.", "Baerts sleutel hangt in zijn kantoor. 's Nachts staan er twee wachters met lantaarns. Ge kent dat spelletje, zeggen ze in Mosdorp. Licht uit, en stil zijn."]
    - "Ik denk er nog over na." → no flag.
- outro (outroBy `flag:kust_kant`):
  - baert: ["Drie kisten. Nel zit vast, voorlopig. Ze zal mij haten. Dat is goed, dan weet ik tenminste dat ze nog leeft.", "Hier is de Tijkaart, en mijn sleutel. Wees voorzichtig in die kathedraal. Wat daar ligt, ligt daar niet zomaar."]
  - nel: ["Kijk aan. De grote Baert, beroofd door een student.", "De Tijkaart, en zijn sleutel. Ik heb er een kopie van laten maken, voor de zekerheid. Grapje. Half.", "En Kaizen? Bedankt. Zeg dat tegen niemand."]
- Consequences (delayed, P2/Witcher): see §5.12 flag table.

#### q15 — De Verzonken Kathedraal

- giver: whoever was chosen (outro of q14 auto-offers q15) · pre `[q14]` · region `d_kathedraal` · type P
- obj:
  - `reach:d_kathedraal/R1` `when:'07-10,19-22'` — "De kathedraal binnengegaan bij laagwater"
  - `get:ankerhaak` n1 — "De Ankerhaak gevonden"
  - `reach:d_kathedraal/R7` — "Het voorkoor bereikt"
- rew: `xp{behendigheid:600, def:600}`, `gold:200`
- turnin `auto`, outroBy `verteller`
- intro (baert): ["De Tijkaart toont een pad over de zandbank dat alleen bij het laagste water droog ligt. Volg de palen."] / (nel): ["Volg de palen op de bank. Mijn grootvader heeft ze gezet. Hij was ook smokkelaar. Het zit in de familie, zoals platvoeten."]
- busy: "Bij laagwater: de palen volgen, naar de toren in zee."
- outro (verteller): ["Achter de grote deur hoort ge iets zwaars bewegen. Een klok die luidt, onder water. Steeds opnieuw, alsof iets zichzelf probeert wakker te houden."]

#### q16 — Mor, het Getijdenbeest

- auto-start · type B
- obj: `kill:mor` n1 — "Mor bevrijd" (Mor is not killed but freed: on 0 HP the chain breaks, Mor crawls into the sea)
- rew: `xp{def:1200, aanval:400, boog:400, magie:400}`, `gold:600`, `items{getijdenkern:1, schelp1:1}`, `unlock:['spell:getijdenschild','flag:getij_stabiel=1','flag:ch3_boss=1']`
- turnin `flag:kust_kant` (baert or nel)
- outro (baert): ["Het water… het gedraagt zich. Voor het eerst in maanden.", "Wat hebt ge daar? Een kern. Ze voelt aan als laagwater in uw hand. Koud, en geduldig."] / (nel): ["Hoort ge dat? Dat is de zee die gewoon terug zee is.", "Wat is dat, in uw hand? Als ik ze zou verkopen, zou ik rijk zijn. Hou ze maar. Ik ben vandaag royaal."]
- Common follow-up line: "En die schelp? Ze gloeit. Zoiets heb ik nog nooit gezien."

#### q17 — Wat de zee teruggaf (twist)

- auto-start when `schelp1` is picked up · type Co/I
- Holding a shell near the sea at low tide shows its vision (dark screen, 3–4 lines, soft lullaby: 4 notes, three up, one down: E4 G4 B4 → A4).
- Shell locations: `schelp1` (Mor's arena, given), `schelp2` tide pool `kust/48,28` (h0), `schelp3` tide pool `kust/72,24` (h0), `schelp4` Zeegrot back wall `kust/74,12` (only at tide 0).
- Visions:
  - 1: "Een meisje met een vonk in haar hand. Een jongetje op haar schouders.", "'Hoger, Rei! Hoger!'", "'Als ge zo blijft roepen, zet ik u af, Wouter.' Ze zet hem niet af."
  - 2: "Hetzelfde meisje leert hem een liedje. Drie noten omhoog, één omlaag.", "'Als ge ooit bang zijt, zingt ge dit. Dan kom ik.'"
  - 3: "Een muur van water. Het meisje steekt haar hand omhoog. De vonk brandt fel.", "Het water stopt niet."
  - 4: "Het meisje, alleen op het strand. Haar hand is zwart van de vonk.", "'Nooit meer. Ik laat nooit meer iets bewegen dat ik niet kan tegenhouden.'"
- obj:
  - `collect:schelpen` n4 — "Herinneringsschelpen gevonden"
  - `talk:wout` — "Wout de schelpen getoond"
  - `talk:sato` — "Sato's verhaal gehoord"
- rew: `xp{magie:800, vis:400}`, `gold:100`, `unlock:['flag:ch3_done=1']`
- turnin `auto` (after `talk:sato`), outroBy `sato`
- talk:
  - wout:
    1. "Kaizen. Ge kijkt raar. Hebt ge iets verkeerd gegeten?"
    2. (player shows shells, Wout listens) "…Dat liedje."
    3. "Drie omhoog, één omlaag. Dat zing ik al heel mijn leven. Ik heb nooit geweten van waar het kwam."
    4. "Rei. Rei… na."
    5. "Ik had een zus. Ik had een zus, en ik ben haar vergeten."
    6. "Ga naar Sato. Ik zie aan uw gezicht dat ge hetzelfde denkt als ik."
  - sato:
    1. "Ga zitten."
    2. "Reina was mijn leerling. Vóór u. De beste die ik ooit gehad heb. Te goed, misschien. Ze kon niet leven met iets dat ze niet perfect kon."
    3. "Na de Springvloed heeft ze de Vonk op mijn drempel gelegd en is ze de berg op gegaan. Twee jaar later vond ik een jongen aan ons meer. Half verdronken, zonder naam."
    4. "Ik wist het, Kaizen. Ik wist het, en ik heb het niemand gezegd. Niet aan hem. Niet aan haar."
    5. "Ik was bang dat ze hem zou komen halen. Dat ze hem zou bevriezen in één perfect moment, waar hem nooit meer iets kon overkomen. Dat ze hem zou 'redden'."
    6. "Dus heb ik stilgezeten. Dertien jaar. Ik, die u leer dat ge moet blijven bewegen."
- outro (sato): ["Nu weet ge het.", "Ga slapen. Morgen…", "…Als er nog een morgen komt."]
- On complete: next time the clock passes 12:00 (or immediately after the dialogue if it is daytime), event **Eeuwige Middag**: banner "DE ZON STAAT STIL", world clock frozen at 12:00 (see §5.9), q18 offered by Sato.

#### q18 — De eeuwige middag

- giver `sato` · pre `[q17]` · type D/rally
- obj:
  - `talk:wout` — "Wout gaat mee"
  - `talk:brem` `if:'brem_lot=boete'` / `talk:hanne` `if:'brem_lot=publiek'` — "Hulp uit het Schemerwoud"
  - `talk:baert` `if:'kust_kant=baert'` / `talk:nel` `if:'kust_kant=nel'` — "Hulp van de kust"
  - `use:kernen@klokkenpad` n1 — "De kernen in het Klokkenpad gelegd"
  - `reach:piek/20,58` — "Hoogwacht bereikt"
- rew: `xp{def:800, behendigheid:600}`, `items{vonk:1}` (given on accept), `unlock:['region:piek','spell:trageseconde']`
- turnin `tikker`
- intro (sato):
  1. "Kijk naar boven."
  2. "De zon beweegt niet meer. Ze heeft het gedaan. De Eeuwige Middag."
  3. "Dit is van haar." (Kaizen krijgt: de Vonk)
  4. "Ze heeft hem op mijn drempel gelegd op de dag dat ze stopte. Ik heb hem vijftien jaar bewaard. Ik had hem u veel eerder moeten geven."
  5. "Waar de Vonk brandt, beweegt de tijd. Daarbuiten niet meer. Op de berg is alles bevroren."
  6. "Neem Wout mee. En wie u nog iets verschuldigd is: vraag het nu."
  7. "Het Klokkenpad begint achteraan in de groeve. De twee kernen die ge meebracht hebt, zijn de sleutel. Ze heeft ze gestolen. Breng ze terug."
- busy: "Wout. Uw vrienden in het bos en aan de kust. De groeve. De berg."
- talk:
  - wout: ["Natuurlijk ga ik mee. Ze is mijn zus. Denk ik. Ik weet niet eens hoe ze eruitziet.", "Ik neem mijn hengel mee. Ge weet nooit."]
  - brem: ["Ik heb een dorp in het donker laten zitten uit angst. Ik ga niet nog eens thuis zitten terwijl iemand anders het licht gaat halen."]
  - hanne: ["Brem is weg. Maar ik heb een lantaarn, en ik ben het slapen beu. Ik kom mee."]
  - baert: ["Mijn wachters gaan mee. Een bevroren toren is ook maar een gebouw met een deur."]
  - nel: ["Een toren vol tijdkristallen? Ik zou wel heel dom zijn als ik niet meeging.", "…En ik ben u nog iets schuldig. Zeg het tegen niemand."]
- outro (tikker):
  1. "Tik. Tik. Ah! Iets dat beweegt! Wat een opluchting. Ik dacht dat ik de laatste was."
  2. "Tikker. Uurwachter van de Hartklok, derde klasse, gepensioneerd. Ik ben van tandwielen, ik bevries niet. Handig, nu."
  3. "Ze zit in de toren. Ze heeft de Hartklok stilgezet om precies twaalf uur, nul minuten, nul seconden. Heel netjes. Dat moet ik haar nageven."

#### q19 — De Volmaakte Toren

- giver `tikker` · pre `[q18]` · region `d_toren` · type P
- obj:
  - `reach:d_toren/F1` — "De toren binnengegaan"
  - `kill:echo_mini` n1 — "Uw echo verslagen"
  - `reach:d_toren/F6` — "De klokzaal bereikt"
- rew: `xp{magie:1000, def:800}`, `gold:300`, `unlock:['spell:vonkvankaizen']`
- turnin `auto`, outroBy `wout`
- intro (tikker):
  1. "De toren is een klok. Een klok is een puzzel die zichzelf de hele tijd oplost. Behalve nu."
  2. "Zet de Vonk op een vonkhouder en hij blijft daar branden, ook als ge wegwandelt. Maar dan staat gij in de kou."
  3. "Kies goed waar ge warm wilt zijn. Dat is eigenlijk de hele toren."
- busy: "Omhoog. Altijd omhoog. Druk op H als ge vastzit, dan zeg ik iets slims."
- Tikker hints per floor (one each on `H`): F1 "Deuren openen voor warmte. Wachters ook, helaas." F2 "Op ijs stopt niets vanzelf. Behalve in uw buurt." F3 "Twee wielen, één Vonk. Ge zult even koud moeten hebben." F4 "Hij doet alles wat gij doet. Doe dan eens iets anders." F5 "Licht gaat niet door ijs. Wel door water."
- outro (wout): ["Ze is daarbinnen. Ik voel het. …Is dat raar? Ik ken haar niet eens.", "Laat mij eerst met haar praten, als het kan.", "En als het niet kan… doe wat ge moet doen."]

#### q20 — Reina

- auto-start · type B/Ch
- obj:
  - `kill:reina` n1 — "Reina verslagen"
  - `choice:einde` — "De Vonk"
- rew: `xp{def:2000, aanval:600, boog:600, magie:600}`, `gold:1000`, `items{zandloper:1}`, `unlock:['flag:win=1','title:vonkdrager']`
- Pre-fight (Reina):
  1. "Kaizen. Sato's nieuwe leerling. Hij heeft u goed geleerd: ge zijt hier geraakt."
  2. "Kijk rond. Niemand wordt hier ouder. Niemand verliest hier nog iets. Elk moment is perfect, omdat het nooit eindigt."
  3. "Gij noemt dat stilstand. Ik noem het veiligheid."
  - Wout: "Rei."
  - Reina: "…Nee."
  - Reina: "Nee. Hij is weg. Ik heb hem zien gaan. Dit is een truc van Sato."
  - Wout (hums): "Drie omhoog. Eén omlaag."
  - Reina: "…Stop."
  - Reina: "Als dat waar is, dan heb ik vijftien jaar…"
  - Reina: "Nee. Dan is het des te meer waard om dit vast te houden. Nu ik het terug heb, laat ik het niet meer los!"
- Phase lines: see §3.4.
- After defeat (Reina kneels):
  1. Reina: "Ik kan het niet tegenhouden. Ik heb het nooit gekund."
  2. Wout: "Dat moest ook niet, Rei. Ge moest alleen maar terugkomen."
  3. Reina: "Ik weet niet hoe dat moet. Terugkomen. Iets beginnen dat niet af is."
- choices:
  - `einde` (prompt "De Vonk brandt in uw hand."):
    - "Geef haar de Vonk terug. 'Begin opnieuw. Klein.'" → `vonk_terug`. Reina: ["Klein…", "Ik weet niet eens meer hoe klein eruitziet.", "…Dan leer ik dat. Morgen."]
    - "Houd de Vonk. 'Leer eerst leven zonder.'" → `vonk_gehouden`. Reina: ["Dat is… eerlijk.", "Hij is beter bij iemand die hem niet vastklemt."]
- After the choice: the Hartklok ticks, sunset sequence, epilogue cards (§5.12), credits.

### 4.2 Side quests (16)

| id | Name | Region | Giver | Pre | Type |
|---|---|---|---|---|---|
| s1 | Het dorp ontwaakt | dal | fien | q7 | R/D |
| s2 | Wolven bij nacht | dal | staf | s1 stage 1 | K/T/E |
| s3 | Gretas meesterstuk | dal + all | greta | q12 | D chain/C |
| s4 | De vis van de eeuw | dal | wout | q2, Vissen 15 | M/T |
| s5 | Mira's brouwsels | schemer | mira | q9 | G/C (skill intro) |
| s6 | Dwaallichten vangen | schemer | tijl | q11 | Co/S |
| s7 | Het lied van de Blinde Wachter | schemer | pol | q11 | S/M |
| s8 | Tijls schat | schemer | tijl | s6 | I/puzzle/E |
| s9 | Meeuwenplaag | kust | nel or baert | q13 | C/K (comic) |
| s10 | Flessenpost | kust | lieve | q13 | Co/T |
| s11 | De smokkelroute | kust | nel or baert | q14 | T |
| s12 | Runen van de diepte | kust | baert or nel | q13 | G/C (skill intro) |
| s13 | Bevroren momenten | piek | tikker | q18 | Ch |
| s14 | Tikkers tandwielen | piek | tikker | q18 | Co |
| s15 | Lieves grote kaart | all | lieve | q8 | X |
| s16 | Het mysterie van de Kluis | dal | joris | q8 | I (comic) |

#### s1 — Het dorp ontwaakt (restoration, 3 stages)

- giver `fien` · pre `[q7]`
- Each stage is a delivery to the building site sign (`use:item@bouwbord`). Rebuilding plays a 3 s "construction" (scaffold boxes pop, hammer sfx) and swaps meshes.

| Stage | Building | Deliver | Unlocks |
|---|---|---|---|
| 1 | Herberg (26,19) | `hout`×20, `bstaaf`×5, 150 gold | Innkeeper `lotte`; bed = sleep to 06:00; cooking range (no-burn +10%); farmer `staf` and dog `bas` arrive |
| 2 | Molen (45,35) | `eik`×15, `istaaf`×4, `forel`×5, 300 gold | `meel` sold at Fien; recipe `brood` (Koken 20) |
| 3 | Marktplein (plein) | `schemerhout`×10, `sstaaf`×3, 500 gold | Fien's full stock; weekly market on day % 4 == 0 (Lieve + a travelling merchant with rare items) |

- obj: `use:hand@bouwbord_herberg` → `use:hand@bouwbord_molen` → `use:hand@bouwbord_markt` (each stage is its own sub-quest `s1a`/`s1b`/`s1c`, offered after the previous one; using the sign removes the listed items and gold if all are present)
- rew per stage: `xp{smid:300|600|900, hout:300|600|900}`, items `brood:5` (stage 2), title "Dorpsbouwer" (stage 3)
- intro (fien): ["Hebt ge het gemerkt? Mensen lopen weer rond. Greta heeft gisteren gezongen. Gezongen! Ge hebt het niet van mij.", "Maar kijk naar de herberg. Een geraamte. De molen: een hoop planken.", "Als wij het dorp terug op gang willen, moet er gebouwd worden. Ik heb het geld niet. Gij hebt armen."]
- busy: "Het bord bij de herberg zegt wat er nog nodig is. Ik heb het zelf geschilderd. Mooi, hé?"
- outro stage 1 (lotte): ["Lotte. Ik had hier vroeger de herberg, voor iedereen het opgaf. Nu heb ik ze terug.", "Een bed voor u, altijd. En als ge kookt bij mij, verbrandt er minder. Mijn fornuis is beter dan uw kampvuur, geen belediging."] · stage 2 (fien): ["Meel! Brood! Weet ge hoe lang ik geen vers brood gegeten heb? Ik ga wenen. Niet kijken."] · stage 3 (sato): ["Ik ben door het dorp gewandeld. Het voelt anders. Luider.", "Dat is uw werk. Niet het mijne."]

#### s2 — Wolven bij nacht

- giver `staf` · pre `[s1a]` · obj: `kill:wolf` n6 `when:'21-05'`, `escort:bas@dal/27,24` (the dog ran into the forest; find him at `dal/9,30` and lead him back at night) · rew `xp{def:400, boog:200}`, `gold:120`, `items{wolfspels:2}`
- intro: ["Staf. Ik heb schapen gehad. Twaalf. Nu nog negen.", "'s Nachts komen de wolven uit het bos. En Bas, mijn hond, is ze gisteren achterna gelopen. Dom beest. Ik zie hem graag.", "Haal hem terug. En als ge toch bezig zijt: zes wolven minder, en ik slaap weer."]
- busy: "Het is pas 's nachts dat ze komen. Wacht tot het donker is."
- outro: ["Bas! Allez, kom hier, stinkerd.", "Bedankt, Kaizen. Hij gaat u vanaf nu achternalopen als ge hem aait. Sorry daarvoor."]

#### s3 — Gretas meesterstuk (cross-region delivery chain)

- giver `greta` · pre `[q12]` · obj (in order): `deliver:veenkool@greta` n5; `deliver:wachterhoorn@greta` n1 (for the hilt); `deliver:maanzilver@greta` n3 (pre q13); `deliver:ijskristal@greta` n2 (pre q18); `talk:greta`
- rew: `xp{smid:2500}`, `gold:300`, item `meesterzwaard` (sword style +8% damage, cosmetic gold blade), unlock recipe hint "Vonkstaal"
- intro: ["Kaizen. Ik heb een probleem. Ik ben goed.", "Ik ben te goed voor dit dal. Ik wil één keer in mijn leven iets smeden waar ik zelf van schrik.", "Daarvoor heb ik dingen nodig die hier niet liggen. Kool uit het veen, om heter te stoken. En de rest zeg ik u als ge zover zijt."]
- step lines: after kool: "Goed. Nu iets hards voor het gevest. Ze zeggen dat de Blinde Wachters hoorns hebben als staal." · after hoorn: "Ik hoor dat er aan de kust zilver ligt dat bij maanlicht glanst. Dat wil ik." · after zilver: "Het laatste. Iets kouds dat niet smelt. Ge weet waar ge moet zijn, denk ik. Ik niet. Ik ben nooit verder geweest dan de groeve."
- outro: ["Hier. Mijn meesterstuk.", "Kijk er niet te lang naar, ge gaat het nog niet verdienen. Grapje. Ge verdient het.", "…Dat is de eerste keer dat ik iets maak en denk: dat kan nog beter. En dat ik daar blij van word."]

#### s4 — De vis van de eeuw (fishing contest minigame)

- giver `wout` · pre `[q2]`, Vissen ≥ 15
- Minigame `vangwedstrijd`: at the pier, 05:00–07:00 only, a "Koningsforel" shadow appears. Fishing triggers a tension bar (hold `E` to reel, release when the bar enters red; 3 tension phases, 20 s total). Score = remaining line strength (0–100).
- obj: `score:vangwedstrijd` n60 `when:'05-07'`
- rew: `xp{vis:1500, kook:300}`, `gold:150`, item `koningsforel` (heal 35, or sell 120)
- intro: ["Ge kent de legende van de Koningsforel? Nee? Goed, want ik heb ze zelf verzonnen.", "Maar het beest bestaat. Elke ochtend, net als de zon opkomt, aan de steiger. Ik zie hem al jaren. Hij lacht mij uit.", "Vang hem. Voor mij. Ik heb geen kracht meer in mijn armen, alleen nog in mijn verhalen."]
- busy: "Vroeg opstaan. Tussen vijf en zeven. De Koningsforel staat niet op voor luie mensen."
- outro: ["Ge hebt hem. Ge hebt hem echt.", "Hm-hm-hm… hm. Sorry. Als ik blij ben, zing ik dat liedje. Ik weet niet eens van waar ik het ken." (seeds twist)]

#### s5 — Mira's brouwsels (Kruidenkunde intro)

- giver `mira` · pre `[q9]` · obj: `get:maanbloem` n3 `when:'20-05'`, `get:heelkruid` n3, `make:drank_heel` n2, `make:drank_licht` n1
- rew: `xp{kruidenkunde:800}`, `gold:80`, `items{flesje:10}`, clears `mira_boos`
- intro: ["Ge hebt toch een beetje verstand? Dan leer ik u brouwen.", "Heelkruid groeit overal waar het een beetje licht is. Maanbloem enkel 's nachts. Ze gloeit, ge kunt ze niet missen. Tenzij ge blind zijt. Of een Wachter.", "Kook ze in een flesje aan mijn ketel. Eén voor wonden, één voor licht. Probeer niet te ontploffen."]
- busy: "Maanbloem enkel 's nachts. Heelkruid overal. Mijn ketel staat achter mijn hut."
- outro: ["Niet slecht. Een beetje troebel. Mijn eerste was paars en zong.", "Houd die flesjes. Een kruidenvrouw zonder flesjes is gewoon iemand die in het bos planten plukt."]

#### s6 — Dwaallichten vangen (collection + stealth twist)

- giver `tijl` · pre `[q11]` · obj: `use:pot@dwaallicht` n6 — catch wisps with an empty jar (`dwaallichtpot`, Tijl gives 6) while the **lantern is OFF** (wisps flee if your lantern is on within 3 tiles, inverse of usual)
- rew: `xp{behendigheid:400, magie:300}`, `gold:60`, item `lichtpot` (placeable light, radius 2, permanent, 1 per region)
- intro: ["Ik ben niet meer bang van het donker. Echt niet. Bijna niet.", "Als ik zes dwaallichten in een pot heb, heb ik altijd licht. Ook als iedereen slaapt.", "Maar ze vliegen weg van lampen. Ge moet ze vangen in het donker. Durft gij dat?"]
- busy: "Lamp uit. Stil zijn. Pot erover. Zo doet ge dat."
- outro: ["Zes! Kijk hoe ze dansen!", "Hier, ge moogt er één houden. Niet laten vallen. Ze bijten niet. Een beetje."]

#### s7 — Het lied van de Blinde Wachter (stealth + melody minigame)

- giver `pol` · pre `[q11]` · obj: `reach:schemer/40,6` (Pol's old cabin in the north forest, 4 Wachters patrol), `get:speeldoos` n1, `score:melodie` n4 (replay the 4-note tune on Pol's chimes: keys 1–4 map to 4 pitches; the music box plays it first: E G B A, i.e. Reina's lullaby), `deliver:speeldoos@pol`
- rew: `xp{behendigheid:700, def:300}`, `gold:150`; playing the music box near a Wachter puts it to sleep for 20 s (reusable item `speeldoos`, cd 60 s)
- intro: ["Mijn hut ligt in het noordbos. Daar heb ik een speeldoos laten staan, van mijn vrouw zaliger.", "Er lopen nu Wachters rond. Ze zien niks, maar ze horen alles. Een scheet op honderd meter. Ik spreek uit ervaring.", "Lamp uit. Langzaam stappen. Haal ze voor mij, ik ben te oud om stil te zijn."]
- busy: "Shift ingedrukt houden, dan stapt ge stil. En niet vechten als het niet moet."
- outro: ["Dat liedje. Mijn vrouw kende het van een meisje dat hier ooit langskwam, jaren geleden. Een meisje met een vonk in haar hand.", "Raar, hé, wat een mens onthoudt." (seeds twist)]

#### s8 — Tijls schat (riddle hunt + escort)

- giver `tijl` · pre `[s6]` · Riddle clues lead to 3 spots: (1) "Waar de grootste boom geen bladeren heeft" → Lantaarnboom; (2) "Waar het water slaapt en niet beweegt" → bog centre `schemer/50,50`; (3) "Waar de stenen naar de zon kijken" → Schaduwpas sun seal. Wrong spot: Tijl says "Warm… nee, koud. Ijskoud."
- obj: `clue:raadsel1`, `clue:raadsel2`, `clue:raadsel3`, `escort:tijl@schemer/16,32` (Tijl follows you from the seal back to Mosdorp; 2 `kruiper` ambushes)
- rew: `xp{behendigheid:500, def:400}`, `gold:250` ("de schat": a pouch of old coins), item `houten_zwaardje` (cosmetic)
- intro: ["Mijn opa heeft een schat verstopt. Hij heeft mij drie raadsels gegeven. Ik heb er nul opgelost.", "Gij zijt groot en ge hebt een lamp. Samen gaat dat lukken. Maar ik wil mee als ge hem vindt. Dat is de regel."]
- busy: "Lees de raadsels nog eens. Opa was niet zo slim, het is meestal gewoon wat er staat."
- outro: ["Oude munten! We zijn rijk! Ik toch. Gij een beetje.", "Hier, de helft. Nee, wacht, gij hebt het meeste werk gedaan. Neem maar meer. Niet alles."]

#### s9 — Meeuwenplaag (comic craft + kill)

- giver: `nel` if `kust_kant=nel`, else `baert` · pre `[q13]` · obj: `kill:meeuw` n8, `make:vogelverschrikker` n1 (Smeden 20: 2 `drijfhout`, 1 `istaaf`, 1 `wolfspels`), `use:vogelverschrikker@kade` n1
- rew: `xp{boog:600, smid:400}`, `gold:200`; gulls no longer spawn in Brakhaven town tiles
- intro (nel): ["Die meeuwen. Die. Meeuwen. Ze hebben vanochtend een hele makreel uit mijn hand gepakt. Uit mijn hand!", "Schiet er een paar uit de lucht en zet iets op de kade waar ze schrik van hebben. Iets lelijks. Iets dat op Baert lijkt."] / (baert): ["De meeuwen stelen vis van de kraampjes. Dat is diefstal, en diefstal is mijn bevoegdheid.", "Ik kan geen meeuw arresteren. Gij kunt er wel een paar neerhalen. En een vogelverschrikker bouwen."]
- outro (nel): "Kijk hoe hij daar staat. Ik ga hem Baertje noemen." / (baert): "Netjes. Ik heb er een naambord op gehangen. Officieel personeel nu."

#### s10 — Flessenpost (collection on the tide clock)

- giver `lieve` · pre `[q13]` · Six bottles wash up one at a time on h0 tiles, one per low tide (each low tide spawns the next bottle at a fixed spot). Letters tell a love story between a lighthouse keeper and a baker across the bay; twist in the last letter: they were writing to each other while living 3 houses apart, too shy to knock.
- obj: `collect:flessenpost` n6
- rew: `xp{behendigheid:600, vis:300}`, `gold:180`, title "Postbode van de zee"
- Letters (short): 1 "Gij bakt de beste broden van de baai. Ik ruik ze tot in mijn vuurtoren. — V." · 2 "Ge ruikt mijn broden? Dan zijt ge dichterbij dan ge denkt. — B." · 3 "Ik zie uw licht elke nacht. Het is het enige dat nog draait in deze stad. — B." · 4 "Zullen we ooit afspreken? Ik ben verlegen. Heel. — V." · 5 "Ik ook. Laten we nog wat flessen schrijven. Dat is veiliger. — B." · 6 "Ik heb uw schrift herkend op het boodschappenlijstje bij de bakker naast mij. Bent gij… mijn buurvrouw? — V."
- intro (lieve): ["Ik heb op de bank een fles gevonden met een brief in. Romantisch! Ik heb hem natuurlijk gelezen.", "Er zijn er meer, denk ik. Elke keer als het water zakt, spoelt er één aan. Verzamel ze! Ik wil weten hoe het afloopt."]
- busy: "Bij elk laagwater een nieuwe fles. Kijk naar de paal."
- outro: ["Ze woonden drie huizen van elkaar. DRIE.", "Ik ga ze allebei een kaart van de straat geven. Met een pijl."]

#### s11 — De smokkelroute (timed)

- giver: `nel` if `kust_kant=nel`, else `baert` · pre `[q14]` · obj: `get:kist_zout` n1 (at `kust/66,30`, h0), `reach:kust/20,12` `t:240` (carry it across the Zoutbank in 4 real minutes, starting at tide 0; tide rises during the run; carrying = speed 85%, cannot attack) — fail: crate floats back
- rew: `xp{behendigheid:900}`, `gold:350` (nel) / `gold:250` + Havenwinkel `-5%` extra (baert)
- intro (nel): ["Eén kist zout ligt nog op de oostbank. Als ge ze binnenbrengt voor het water komt, is het van u. Bijna allemaal."] / (baert): ["Er ligt nog een smokkelkist op de oostbank. In beslag nemen. Voor het water ze meeneemt. De wet wacht niet op het tij."]
- busy: "Vier minuten. Als de kist nat wordt, drijft ze terug. Dat is natuurkunde, geen pech."
- outro (nel): "Hier is uw deel. Ge zijt een natuurtalent. Ik zeg dat niet tegen veel mensen. Tegen niemand eigenlijk." / (baert): "In beslag genomen. Goed werk. Ik schrijf het in mijn rapport. Ik schrijf uw naam juist."

#### s12 — Runen van de diepte (Runenmaken intro)

- giver: `baert` if `kust_kant=baert`, else `nel` · pre `[q13]` · obj: `get:runensteen` n10 (dal quarry or bought), `reach:kust/74,12` `when:'07-10,19-22'` (Zeegrot, low tide), `make:rune_water` n10, `make:rune_lucht` n10 (lucht altar in dal ruins entrance)
- rew: `xp{runen:900, magie:300}`, `gold:150`, `items{rune_vuur:10, rune_aarde:10}`
- intro (baert): ["In de Zeegrot staat een altaar van de Uurwevers. De oude magiërs maakten daar waterrunen.", "Neem runensteen mee en ga bij laagwater. Bij hoogwater is die grot een aquarium, en gij zijt de vis."] / (nel): ["Runen, daar betalen magiërs goed voor. In de Zeegrot staat een altaar. Bij eb kunt ge erin.", "Maak er een stapel van. Wat ge niet gebruikt, koop ik. Aan een eerlijke prijs. Ongeveer."]
- busy: "Runensteen. Laagwater. Grot. Altaar. In die volgorde."
- outro: "Een stapel runen. Nu kunt ge die staf eens echt gebruiken."

#### s13 — Bevroren momenten (moral choice ×3)

- giver `tikker` · pre `[q18]` · Three frozen people in Hoogwacht can be thawed by standing next to them with the Vonk for 3 s, which lets them talk. Each asks to be left frozen or set free. Each is a separate choice flag.
- People and choices:
  - `s13_danser` — a dancer frozen mid-twirl at her wedding: "Laat mij hier. Dit is de gelukkigste seconde van mijn leven. Als de tijd weer loopt, wordt ze een herinnering." Options: "Laat haar." (`bevroren`) / "Een herinnering is ook iets waard." (`vrij`) — vrij: epilogue "Ze danste nog drie uur, en vond het daarna wel genoeg."
  - `s13_genezer` — a healer frozen beside a sick child: "Als de tijd loopt, sterft ze. Zo staat ze stil, maar ze leeft." Options: "Ik laat ze bevroren." (`bevroren`) / "Mira's Grote genezing. Probeer het." (`vrij`, requires `drank_grootheel` in inventory; consumed) — vrij: child lives; bevroren: epilogue "Na de Middag kwam de koorts terug. Maar Mira was er al, met een flesje." (both endings humane; choice still weighs)
  - `s13_dief` — a thief frozen mid-escape with a stolen loaf: "Bevroren word ik niet gepakt." Options: "Gij blijft hier." (`bevroren`) / "Ga. En betaal dat brood terug." (`vrij`) — vrij: epilogue "Hij betaalde. Twee keer. Hij kon niet rekenen."
- obj: `choice:s13_danser`, `choice:s13_genezer`, `choice:s13_dief`
- rew: `xp{magie:900}`, `gold:200`
- intro (tikker): ["In Hoogwacht staan drie mensen die ik ken. Kenden. Kennen? Grammatica is lastig als de tijd stilstaat.", "Met de Vonk kunt ge ze even wakker maken. Vraag wat ze willen. En dan… beslist gij. Niet ik. Ik ben maar een uil."]
- busy: "De danseres op het plein, de genezer in het huis met de groene deur, en de dief op het dak. Natuurlijk op het dak."
- outro: ["Ge hebt gekozen. Ik ga niet zeggen of dat goed was. Een klok zegt ook niet of het een goed uur is."]

#### s14 — Tikkers tandwielen (collection)

- giver `tikker` · pre `[q18]` · obj: `collect:tandwielen` n5 (3 from `spin` drops 40%, 1 in the IJsval cave, 1 on the frozen juggler's cart in Hoogwacht)
- rew: `xp{smid:800, behendigheid:400}`, Tikker upgrade: hint on `H` also highlights the next interactable object for 5 s; Tikker fixes the Hoogwacht waystone
- intro: ["Ik mis vijf tandwielen. Ze zijn eruit gevallen toen de tijd stopte. Van de schrik.", "Zonder die wieltjes kan ik niet goed wijzen. Ik wijs dan een beetje naar links. Altijd naar links."]
- busy: "Vijf tandwielen. Spinnen hebben er soms in hun buik. Vraag mij niet waarom."
- outro: ["Tik. Tik-tak. Tik-tak! Oh, dat is beter. Dat is véél beter.", "Nu kan ik u precies zeggen wat ge moet doen. Of tenminste in welke richting ge moet twijfelen."]

#### s15 — Lieves grote kaart (exploration)

- giver `lieve` · pre `[q8]` · 12 viewpoints (`uitzicht`), inspect with `E` (camera pans out 3 s, Lieve sketch sound):
  - dal: De Oude Eik (8,10), Groeverand (56,4), Steiger (34,31)
  - schemer: Lantaarnboom (32,30), Dwaallichtpoel (8,12), Tempeltrap (32,10)
  - kust: Getijdenpaal (20,12), Wrakmast (40,25), Kathedraalrots (62,31)
  - piek: Hoogwacht-toren (18,56), IJsval (20,42), Spiegelmeer (19,14)
- obj: `collect:uitzicht` n12 (rewards every 3: unlocks the waystone of that region: dal plein, Lantaarnboom, Getijdenpaal, Hoogwacht; waystones = free teleport between unlocked ones)
- rew (final): `xp{behendigheid:1500}`, `gold:400`, item `lieves_kaart` (full minimap in all regions)
- intro: see q8 talk. busy: "Elk uitzicht dat ge mij brengt, wordt een lijntje op mijn kaart. En een wegsteen voor u. Eerlijk is eerlijk."
- outro: ["Klaar. Het eerste volledige kaartje van Vloeiland in tien jaar.", "Kijk: hier is het dal, hier het bos, de kust, de berg. En hier, in de hoek, een tekeningetje van u. Niet lachen."]

#### s16 — Het mysterie van de Kluis (comic investigation)

- giver `joris` · pre `[q8]` · Gold keeps vanishing from the vault at night. Clues: `natte_voetsporen` (lantern-visible, vault floor), `muntje_in_bed` (Joris's own bed), `fien_getuige` (talk to Fien at night: "Ik zag Joris om drie uur 's nachts met een zak over het plein lopen. In zijn pyjama. Hij zong."). Watch Joris at 03:00 (`reach:dal/40,26` `when:'02-04'`) → he sleepwalks to the lake pier and buries coins under it.
- obj: `clue:any` n3, `reach:dal/34,31` `when:'02-04'`, `choice:joris_waarheid`
- choices `joris_waarheid` (at joris, prompt "Wat zeg ik tegen Joris?"): "De waarheid: gij zijt de dief." (`waar`) → Joris: ["Ik? Ik… ik droom al jaren dat de Kluis overstroomt. Dat ik alles moet redden.", "Dus red ik het. In mijn slaap. Onder de steiger.", "Dat is zo gênant dat ik u gratis vakken ga geven, als ge het tegen niemand zegt."] / "Het was een meeuw. Een slimme meeuw." (`meeuw`) → Joris: ["Een meeuw! Ik wist het! Ik ga een slot zetten op het dakraam.", "…Kaizen, waarom is mijn pyjama nat?"]
- rew: `xp{behendigheid:400}`, `gold:150`, `items{kluissleutel:1}` (unlocks Kluiskisten in all regions); `waar`: bank +20 slots free; `meeuw`: Joris keeps sleepwalking, 1 random coin pouch (20–40 gold) can be found under the pier each in-game night
- intro: ["Kaizen. Kaizen. Er verdwijnt geld uit de Kluis. 's Nachts. Elke nacht een beetje.", "Ik heb alles drie keer geteld. Vier keer. Ik heb mijn telling geteld.", "Zoek uit wie het doet. Discreet. Ik heb een reputatie. Ik ben de enige bank in het dal, maar toch."]
- busy: "Kijk 's nachts. Dieven werken 's nachts. Dat weet iedereen. Zelfs ik."

---

## 5. Systems

### 5.1 Economy

**Currency:** `goud` (gold), shown as a coin icon + number in the side panel. Gold is a counter (`S.gold`), not an inventory item.

**Sources.** Enemy gold drops (§5.7), quest rewards (≈3,990 main + ≈2,740 side), selling items, s16 pier pouches (if `joris_waarheid=meeuw`), s8 treasure.
**Sinks.** Shops (oil, potions, runes, bars, teleports), village restoration s1 (950 total), bank expansions (1,600 total), Lieve's maps (4 × 50), death penalty (lose **5% of carried gold**, never banked gold; the "deposit your gold" reason to use the bank).

**Pricing rule.** Every item has a value `v`. Shops sell at `v` (× shop modifier). Players sell at `floor(0.4·v)` to any shop. Exceptions: Greta buys ores and bars at `0.5·v`; the Zwarte Markt buys everything at `0.55·v`. Quest items (`q:true`) cannot be sold or banked-out-of-reach (they live on the Sleutelring).

**Item value table** (`heal` = HP restored; `(c)` = cooked/crafted).

| id | Name | v | Notes |
|---|---|---|---|
| hout / eik / schemerhout / drijfhout / ijsden | Logs | 4 / 10 / 22 / 30 / 45 | |
| koper / ijzer / veenkool / maanzilver / tijdkristal | Ores | 6 / 15 / 20 / 50 / 80 | |
| runensteen | Runensteen | 3 | |
| bstaaf / istaaf / sstaaf / mstaaf / vstaaf | Bars | 18 / 40 / 70 / 130 / 220 | |
| rgarnaal → garnaal | Garnaal | 3 → 6 | heal 4 |
| rforel → forel | Forel | 8 → 15 | heal 10 |
| rpaling → paling | Paling | 14 → 26 | heal 16 |
| rmakreel → makreel | Makreel | 18 → 32 | heal 20 |
| rkrabvlees → krabvlees | Krabvlees | 20 → 36 | heal 22 |
| rkreeft → kreeft | Kreeft | 30 → 55 | heal 28 |
| rijsvis → ijsvis | IJsvis | 40 → 70 | heal 34 |
| meel → brood | Brood | 4 → 12 | heal 8 |
| koningsforel | Koningsforel | 120 | heal 35 |
| stoofpot (c) | Kaizen-stoofpot | 110 | heal 40 + 2 HP/s for 10 s |
| heelkruid / maanbloem / zeewier / ijsbloem | Herbs | 5 / 15 / 10 / 30 | |
| flesje | Leeg flesje | 4 | |
| drank_heel / drank_grootheel | Genezing / Grote genezing | 30 / 120 | heal 25 / 60 |
| drank_licht | Lichtdrank | 45 | light radius +1 tile, 120 s |
| drank_kracht | Krachtdrank | 70 | +15% damage, 120 s |
| drank_zout | Zoutdrank | 60 | swim speed 80%, immune to Golfgreep, 120 s |
| drank_vorst | Vorstwering | 90 | no frost damage, 120 s |
| olie | Lampolie | 8 | +25 lantern fuel |
| rune_lucht / aarde / vuur / water / leven / tijd | Runes | 4 / 5 / 6 / 7 / 15 / 40 | |
| slijm / bot / veer | Drops | 2 / 4 / 2 | |
| wolfspels / dwaallichtstof / schimmenrest / kruiperschub / wachterhoorn | Drops | 12 / 8 / 10 / 16 / 40 | |
| zoutparel / tandwiel / klokwerkveer / ijskristal | Drops | 60 / 25 / 45 / 35 | |
| kreeftenkorf | Kreeftenkorf | 60 | reusable tool |
| huiswaartsrol | Huiswaarts-rol | 30 | one-shot teleport to `dal/plein` (no Magie needed) |
| rookbom | Rookbom | 50 | 3 s smoke: enemies in 3 tiles lose aggro |
| kaart_dal/schemer/kust/piek | Lieve's kaart | 50 | reveals that region's minimap |

**Quest / key items (Sleutelring, `q:true`, no slot, cannot be sold):** lantaarn, zonnespiegel, ankerhaak, vonk, kroonscherf, lichtkern, getijdenkern, scheepslog, tijkaart, havensleutel, smokkelkist, kist_zout, motschubben, tempelsleutel, speeldoos, dwaallichtpot, schelp1–4, kluissleutel, zandloper, dungeon keys (`key_<dungeon>` count, `bigkey_<dungeon>` bool).

### 5.2 Shops

Shop UI: list of rows (icon, name, price, stock ∞ unless noted), click to buy 1, shift-click buy 10; "Verkopen" tab lists inventory with sell price. Closed shops: NPC line "We zijn toe. Kom morgen terug." + opening hours.

| Shop id | NPC | Where | Hours | Stock (price) | Unlock / modifiers |
|---|---|---|---|---|---|
| `fien` | Fien | dal, stall (33,22); rain → under the Herberg awning (27,22) after s1a | 08:00–19:00 | olie 8, flesje 5, heelkruid 7, runensteen 3, garnaal 6, huiswaartsrol 30. After s1b: meel 4, brood 12. After s1c: forel 18, drank_heel 35, kreeftenkorf 65, kaart_dal 50 | olie from q7 |
| `greta` | Greta | dal, smithy (38,21) | 07:00–20:00 | koper 6, ijzer 15, bstaaf 18, istaaf 40. After q12: veenkool 22, sstaaf 75 | buys ores/bars at 0.5·v |
| `mira` | Mira | schemer, hut (14,36) | **18:00–08:00** (she sleeps by day; waking her 08–18 = one funny line, no shop) | olie 6, flesje 4, heelkruid 5, maanbloem 18, drank_heel 30, drank_licht 45. After s5: drank_kracht 75, drank_grootheel 130 | +25% while `mira_boos=1` |
| `haven` | Havenwinkel (clerk, generic) | kust, quay (18,10) | 06:00–18:00 | rune_lucht 4, rune_aarde 5, rune_vuur 6, rune_water 7, kreeftenkorf 60, drank_zout 60, makreel 32, olie 8 | `kust_kant=baert` −15% (−20% after s11); `=nel` +15% |
| `zwartemarkt` | Zwarte Nel (or her crew) | kust, cellar (12,8) | 22:00–04:00 | rune_leven 18, rune_tijd 120, maanzilver 60, rookbom 50, zoutparel 75 | only if `kust_kant=nel`; buys everything at 0.55·v |
| (vendor) | Lieve | wherever she stands | always | kaart_<region> 50, huiswaartsrol 25 | — |

### 5.3 Inventory and bank

- **Tas (inventory):** 20 slots. Stackables (resources, food, potions, runes) stack to 50 per slot. Tools stay in the existing tool belt (`TOOLS`). Gear is not an item (keep the current tier system). Quest items on the Sleutelring (no slots). Full bag: gathering stops with "Uw tas zit vol." (MUST, this is what makes the bank meaningful).
- **De Kluis** (bank), Joris, `dal/40,26`, open 08:00–18:00 (opens on q7 complete). 40 slots free, unlimited stack per slot. Buy +20 slots for 400 gold, +20 more for 1,200 gold. s16 `waar` gives +20 free (max 100). Gold can be deposited. "Alles in de kluis" button deposits all non-food stackables.
- **Kluiskisten** (deposit/withdraw chests linked to the bank, 24/7): `dal/41,27` (outside the bank), `schemer/16,31`, `kust/22,9`, `piek/20,60`. Unlocked by `kluissleutel` (s16). Before s16 the bank is valley-only (a small planning layer, OSRS-like).
- **Co-op:** each player has their own bank (stored in their own save). No trading system (NICE: give item to partner via `G` near them, see §7).

### 5.4 Skills (12)

Existing 9 + **Kruidenkunde** (`kruidenkunde`, herblore), **Runenmaken** (`runen`, runecrafting), **Behendigheid** (`behendigheid`, agility). Same XP curve (`XPT`). Class favourites unchanged. Combat level shown = floor((aanval+boog+magie)/3·0.5 + def·0.5) for display only.

Unlock table (level → unlock). "—" = nothing new.

| Skill | 1 | 5 | 10 | 15 | 20 | 25 | 30 | 35 | 40 |
|---|---|---|---|---|---|---|---|---|---|
| Houthakken | hout | — | eik | — | schemerhout (18) | drijfhout (24) | ijsden | +10% double log | +5% speed |
| Mijnbouw | koper, runensteen | — | ijzer | — | veenkool (18) | maanzilver | tijdkristal (31) | +10% double ore | +5% speed |
| Vissen | garnaal | — | forel | Koningsforel minigame, paling (16) | makreel (22) | kreeftenkorf (26) | ijsvis (31) | +10% catch speed | rare `gouden_vis` 1% (v 300) |
| Smeden | brons staaf/wapens(2)/harnas(4) | — | ijzer staaf, wapens (12), harnas (15) | — | staal staaf (18), wapens, harnas (21) | maanzilver staaf, wapens (27), harnas (28) | vonkstaal staaf (31), wapens (32), harnas (34) | −10% bar cost (1 in 10 free) | meesterzwaard repaint |
| Koken | garnaal | — | forel | paling (16) | brood (18), makreel (22) | krabvlees (24), kreeft (26) | ijsvis (31) | stoofpot (34) | burn chance 0 |
| Aanval | zwaard | — | **Zwaai** (360° spin, 1.5× dmg, cd 6 s) | — | **Doorstoot** (dash 3 tiles + hit, cd 5 s) | — | **Zware slag** (hold 0.8 s, 3× dmg, breaks shields) | — | +5% crit |
| Boog | boog | — | **Dubbelschot** (2 arrows, cd 4 s) | — | **Doorboorpijl** (pierces 3, cd 6 s) | — | **Pijlregen** (circle r 2 tiles, 6 hits, cd 15 s) | — | +5% crit |
| Magie | staf (Vonkschicht) | Windstoot | Heling | Lichtbol (q9), Huiswaarts (12, q8) | Vuurbal | Getijdenschild (22, q16), Bliksemketting (26) | Trage Seconde (q18) | Vonk van Kaizen (q19) | −10% rune cost |
| Verdediging | +3 HP/level (existing) | — | knockback −50% | — | **Standvastig**: immune to boss knockback | — | −10% damage taken | — | +1 HP/s regen out of combat |
| Kruidenkunde | heelkruid, maanbloem, drank_heel | drank_licht | olie (craft) (8), zeewier (12) | drank_kracht | drank_zout | ijsbloem (26) | drank_grootheel, drank_vorst (26) | 2 potions per brew 15% | — |
| Runenmaken | rune_lucht | rune_aarde | rune_vuur | rune_water | rune_leven | ×2 lucht/aarde | rune_tijd | ×2 vuur/water | ×2 leven |
| Behendigheid | +0.4% move speed per level (passive) | log bridge `dal/78,30` | — | liana swing `schemer/24,18` (12) | rock climb `kust/52,16` | rope climb `piek/12,70` | ice ledge `piek/30,50` | — | −20% swim slow |

XP sources for new skills: Kruidenkunde (gather herb 10–40 xp; brew 25–120 xp), Runenmaken (5/6/7/8/14/30 xp per rune), Behendigheid (shortcut use 30–120 xp, first use ×5; Lieve viewpoints 100 each; quest xp).

Kruidenkunde stations: `ketel` (cauldron) at Mira's hut, Herberg (after s1a), Brakhaven quay, Hoogwacht chapel.

### 5.5 Spells and runes

Model: **runes as ammunition** (RS-like, no mana bar). The staff basic attack (Vonkschicht) is free, as now. Spells are cast with keys `Q` (selected spell) and `Tab` (cycle unlocked spells); co-op heals are the main team tool. Runes are crafted at altars (`runensteen` ×1 → rune ×1, or ×2 at high levels) or bought.

Altars: lucht (`dal`, ruins entrance 58,24), aarde (`dal`, quarry 50,8), vuur (`schemer/44,20`), leven (`schemer`, inside the Lantaarnboom 32,30), water (`kust` Zeegrot 74,12, low tide only), tijd (`piek` Hoogwacht chapel 14,58).

| id | Spell | Magie lvl | Unlock | Cost | Effect | Cooldown |
|---|---|---|---|---|---|---|
| `vonkschicht` | Vonkschicht | 1 | start | free | staff projectile (existing, base 6) | 0.6 s |
| `windstoot` | Windstoot | 5 | level | 2 lucht | cone 90°, 2.5 tiles: 8 + lvl·0.5 dmg, knockback 120 px; extinguishes fire | 4 s |
| `heling` | Heling | 10 | q11 | 1 leven, 1 water | heal 20 + lvl HP to self and partner within 3 tiles | 12 s |
| `huiswaarts` | Huiswaarts | 12 | q8 | 1 lucht, 1 aarde | 3 s channel (interrupted by damage), teleport to `dal/plein` | 60 s |
| `lichtbol` | Lichtbol | 15 | q9 | 1 vuur, 1 lucht | floating light orb, radius 3 tiles, 40 s, follows the caster; makes schimmen hittable; lights braziers it touches | 20 s |
| `vuurbal` | Vuurbal | 20 | level | 2 vuur, 1 aarde | projectile, 40 + lvl dmg, AoE radius 1.5 tiles; burns webs | 3 s |
| `getijdenschild` | Getijdenschild | 22 | q16 | 2 water | bubble absorbs 40 + lvl dmg for 8 s; immune to Golfgreep | 25 s |
| `bliksemketting` | Bliksemketting | 26 | level | 2 lucht, 1 vuur, 1 water | hits target + 3 chained (2.5 tiles), 30 + lvl each | 6 s |
| `trageseconde` | Trage Seconde | 30 | q18 | 1 tijd, 2 lucht | enemies within 4 tiles slowed 60% for 5 s (bosses 30%) | 30 s |
| `vonkvankaizen` | Vonk van Kaizen | 35 (or 30 after q19) | q19 | 2 tijd, 2 leven | 2 s channel, 150 + 3·lvl dmg in radius 4, thaws everything in 6 tiles for 10 s | 90 s |

Note: `vonkvankaizen` unlocks at q19 regardless of level 35 if Magie ≥ 30 (so non-mages can still reach it near the end; 35 for the default rule).

### 5.6 Gear tiers (6)

Gear is per-player state (`S.wep`, `S.arm` tier index), as now. Weapon tier applies to all three styles (keep). Equip requirement: weapon = highest of Aanval/Boog/Magie ≥ req; armour = Verdediging ≥ req. Crafting requirement = Smeden level.

| Tier | Name | Bar recipe (furnace) | Weapons (anvil) | Armour (anvil) | Equip req | WMULT | AMULT | Colour |
|---|---|---|---|---|---|---|---|---|
| 0 | Oefen | — | — | — | 1 | 1.0 | 1.0 | `#b08a5a` |
| 1 | Brons | bstaaf: 2 koper (Smid 1) | 3 bstaaf + 2 hout (2) | 4 bstaaf + 3 slijm (4) | 1 | 1.4 | 0.8 | `#cd7f32` |
| 2 | IJzer | istaaf: 2 ijzer (10) | 4 istaaf + 3 eik (12) | 6 istaaf + 4 bot (15) | 10 | 2.0 | 0.6 | `#d9dee3` |
| 3 | Staal | sstaaf: 1 istaaf + 2 veenkool (18) | 4 sstaaf + 3 schemerhout (20) | 6 sstaaf + 4 kruiperschub (21) | 18 | 2.6 | 0.5 | `#8fa3b8` |
| 4 | Maanzilver | mstaaf: 2 maanzilver + 1 veenkool (25) | 4 mstaaf + 3 drijfhout (27) | 6 mstaaf + 2 zoutparel (28) | 25 | 3.3 | 0.42 | `#c9e4ff` |
| 5 | Vonkstaal | vstaaf: 1 sstaaf + 1 tijdkristal (31) | 4 vstaaf + 3 ijsden (32) | 6 vstaaf + 3 ijskristal (34) | 31 | 4.0 | 0.35 | `#ff8a3d` (emissive) |

Smithing XP per craft: bars 30/70/110/160/230; weapons 100/300/550/850/1200; armour 120/400/700/1000/1500. Vonkstaal needs a furnace thawed by the Vonk: the Hoogwacht forge (`piek/22,60`) or the valley furnace (works normally; tijdkristal is just carried down).

Damage sanity check with the existing formula `base·(1+0.06·(lvl−1))·WMULT·rnd(0.7,1.1)`, sword base 5, cd 0.4 s (avg roll 0.9):

| At boss | Style lvl | Tier | Avg hit | DPS (sword) | Boss HP solo | Pure DPS time |
|---|---|---|---|---|---|---|
| Koning Stilstand | 15 | IJzer | 16.6 | 41 | 700 | 17 s |
| Motmoeder | 22 | Staal | 26 | 66 | 1600 | 24 s |
| Mor | 27 | Maanzilver | 37 | 93 | 2800 | 30 s |
| Reina | 32 | Vonkstaal | 51 | 128 | 4200 | 33 s |

With vulnerability windows (≈35–45% uptime), real fights last ≈1.5 / 2.5 / 3 / 4 minutes. Co-op HP ×1.6 keeps co-op fights ~20% shorter than solo.

### 5.7 Enemy stat table (all enemies)

Speed in px/s, aggro in px (T = 48). `dmg` is before armour (AMULT). Gold: `chance range`. Night = only spawns 21:00–05:00.

| id | Name | Region | Lvl | HP | Dmg | Speed | XP | Aggro | r | Behaviour summary | Drops | Gold |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `slime` | Slijm | dal | 2 | 12 | 1–3 | 60 | 18 | 170 | 15 | hop-chase (existing) | slijm 50% | 60% 1–3 |
| `bat` | Vleermuis | dal | 6 | 16 | 2–4 | 135 | 28 | 230 | 11 | weaving flyer (existing) | veer 30% | 50% 2–5 |
| `wolf` | Wolf | dal (night) | 8 | 30 | 3–5 | 150 | 38 | 260 | 14 | circle, 0.5 s crouch, lunge; packs of 3; flee 25% | wolfspels 40% | 60% 3–8 |
| `kever` | Steenkever | dal quarry | 10 | 45 | 4–6 | 70 (roll 300) | 50 | 200 | 16 | armoured front; 0.7 s rattle, roll-charge; flipped 2 s on wall hit | koper ×2 100%, ijzer 30% | 50% 4–10 |
| `skel` | Skelet | dal ruins | 12 | 40 | 4–7 | 80 | 60 | 260 | 14 | kite + bone throw (existing) | bot 60%, runensteen ×3 20% | 70% 5–12 |
| `mosgolem` | Mosgolem (mini) | d_ruines R4 | 16 | 260 | 6–10 | 55 | 400 | room | 30 | slam (1.0 s circle r 70), boulder throw (0.8 s), fist stuck 1.5 s after slam | lantaarn (quest) | 100% 60 |
| `koninkje` | Koninkje | d_ruines R7 | 20 | 60 | 5–7 | 90 | 40 | room | 20 | boss split phase | — | — |
| `boss` | Koning Stilstand | d_ruines R7 | 30 | 700 | 7–11 | 60 | 1500 | room | 46 | §3.1 | kroonscherf | 100% 250 |
| `dwaallicht` | Dwaallicht | schemer | 14 | 20 | 8–10 | 110 | 70 | 300 lit / 80 dark | 10 | drawn to light, 1.0 s flicker, explode r 60, −25 fuel | dwaallichtstof 60% | — |
| `schim` | Schim | schemer | 16 | 70 | 5–8 | 100 (130 dark) | 90 | 240 | 13 | invulnerable outside light; ×3 from beams; night ×1.5 count | schimmenrest 40% | 60% 6–14 |
| `kruiper` | Veenkruiper | schemer bog | 18 | 90 | 6–9 | 60 | 110 | 96 | 16 | 1.2 s bubbles, erupt + root 1.5 s, exposed 4 s | kruiperschub 50% | 60% 8–16 |
| `wachter` | Blinde Wachter | schemer north | 20 | 160 | 9–14 | 90 (charge 260) | 160 | sound | 20 | hunts noise; 0.8 s scream fan, charge; sneak attack ×2 | wachterhoorn 30% | 80% 15–30 |
| `schimridder` | Schimridder (mini) | d_tempel R4 | 22 | 500 | 8–12 | 100 | 700 | room | 22 | snuffs braziers (1.0 s), 3-hit combo, 1.2 s recovery | zonnespiegel | 100% 80 |
| `motje` | Motje | d_tempel R7 | 18 | 20 | 2–3 | 140 | 15 | room | 9 | flies to braziers, snuffs in 3 s | — | — |
| `motmoeder` | De Motmoeder | d_tempel R7 | 34 | 1600 | dive 10–14 / swipe 6–9 | 160 (air) | 3000 | room | 50 | §3.2 | lichtkern | 100% 400 |
| `meeuw` | Meeuw | kust | 18 | 18 | 1–2 | 170 | 40 | 200 | 10 | swoop (0.6 s shadow), steals cooked fish | veer 70% | — |
| `krab` | Rotskrab | kust | 22 | 130 | 8–12 | 75 | 170 | 180 | 18 | sideways; front ×0.2; hook flips 3 s; 0.6 s pincer | rkrabvlees 70% | 60% 10–20 |
| `zoutgeest` | Zoutgeest | kust (tide ≥ 2) | 24 | 150 | 10–15 | 95 | 190 | 260 | 16 | phases walls; Golfgreep pull (1.0 s) | zoutparel 25% | 60% 14–28 |
| `rifrover` | Rifrover | kust (night, low tide) | 26 | 200 | 11–16 | 110 | 220 | 280 | 15 | fire bottle (1.1 s circle, fire 3 s), cutlass; flees to sea 25% | maanzilver 20%, rookbom 10% | 90% 25–50 |
| `organist` | Verdronken Organist (mini) | d_kathedraal R5 | 28 | 900 | 12–18 | 0 | 1100 | room | 24 | chord tile eruptions (1.0 s), hittable 4 s every 3 chords | ankerhaak | 100% 120 |
| `mor` | Mor, het Getijdenbeest | d_kathedraal R8 | 38 | 2800 | claw 14–20 / charge 12–16 | 200 (charge 380) | 5000 | room | 70 | §3.3 | getijdenkern, schelp1 | 100% 600 |
| `spin` | Tandradspin | piek | 30 | 220 | 12–18 | 140 | 280 | 240 | 14 | web (0.5 s) slow 40% 3 s; frozen outside thaw | tandwiel 40% | 60% 20–40 |
| `schildknaap` | Klokwerk Schildknaap | piek, d_toren | 32 | 320 | 16–24 | 1 tile / 1.0 s tick | 330 | 200 | 18 | shield front ×0.25; 0.9 s glow then halberd on tick | klokwerkveer 30% | 70% 30–60 |
| `sneeuwschim` | Sneeuwschim | piek, d_toren | 31 | 180 | 10–14 (+slow) | 120 | 300 | 260 | 14 | 3-icicle fan (0.7 s); ×2 in thaw, ×0.5 outside | ijskristal 50% | 50% 18–35 |
| `echo` / `echo_mini` | Echo / Echo (mini, F4) | d_toren | 34 | 200 / 600 | player dmg ×0.7 | 110 | 350 / 1400 | room | 15 | copies last style + last 3 attacks, 0.8 s delay | — / grote sleutel | — / 100% 150 |
| `reina` | Reina de Volmaakte | d_toren F6 | 45 | 4200 | mirror 14–20 / sun pillar 18–26 | 150 | 8000 | room | 20 | §3.4 | zandloper | 100% 1000 |

Respawn: normal enemies 18–28 s (existing), night spawns re-roll each night, mini-bosses and bosses don't respawn (re-fightable post-game via a "Herinnering" statue at each dungeon entrance: NICE). Global night modifier: aggro +20%.

### 5.8 Recipes (cooking, brewing, runes)

| Station | Recipe | Skill lvl | In | Out | XP |
|---|---|---|---|---|---|
| fire / Herberg range | garnaal, forel, paling, makreel, krabvlees, kreeft, ijsvis | 1/10/16/22/24/26/31 | raw ×1 | cooked ×1 (burn chance 40% at req → 0% at req+15) | 25/60/90/120/140/160/200 |
| Herberg range / Molen | brood | 18 | meel ×1 | brood ×1 | 80 |
| Herberg range | stoofpot | 34 | ijsvis + brood + heelkruid | stoofpot | 300 |
| ketel | drank_heel | Kruid 1 | heelkruid + flesje | ×1 | 25 |
| ketel | drank_licht | 5 | maanbloem + flesje | ×1 | 40 |
| ketel | olie | 8 | dwaallichtstof + flesje | olie ×2 | 30 |
| ketel | drank_kracht | 15 | heelkruid ×2 + schimmenrest + flesje | ×1 | 70 |
| ketel | drank_zout | 20 | zeewier ×2 + flesje | ×1 | 85 |
| ketel | drank_vorst | 26 | ijsbloem + veenkool + flesje | ×1 | 110 |
| ketel | drank_grootheel | 30 | heelkruid ×2 + zoutparel + flesje | ×1 | 140 |
| altars | runes | see §5.5 | runensteen ×1 | rune ×1 (×2 per §5.4) | 5/6/7/8/14/30 |
| anvil | vogelverschrikker (s9) | Smid 20 | drijfhout ×2, istaaf, wolfspels | ×1 (quest) | 200 |

### 5.9 Day/night cycle

- **Clock:** 1 in-game hour = 60 real seconds; 1 day = 24 min. Start of a new save: 08:00. Clock is host-authoritative in co-op (synced every 5 s).
- **Phases:**

| Phase | Hours | Sun / moon | Sky top → horizon (dal) | Gameplay |
|---|---|---|---|---|
| Ochtend | 05:00–07:00 | sun 0.3 → 0.9, `#ffb27a` | `#2b3a67` → `#ffb27a` | Koningsforel (s4); wolves despawn at 05:30 |
| Dag | 07:00–19:00 | sun 1.0 `#fff2d6` | `#8ec9ff` → `#cfe6ff` | shops open |
| Avond | 19:00–21:00 | sun 0.9 → 0.2, `#ff8a5c` | `#ff8a5c` → `#4a3b6b` | NPCs walk home |
| Nacht | 21:00–05:00 | moon 0.25 `#8fa6ff`, ambient 0.35 | `#10162e` | night spawns, glow herbs, Zwarte Markt, Mira open, aggro +20% |

- **What changes at night:** wolves (dal), schimmen ×1.5 + maanbloem + paling (schemer), rifrovers + Zwarte Markt (kust), most NPCs indoors (house door tiles; talking at the door gives a sleepy line), shops closed (except Mira and the Zwarte Markt), torches in the village light up (max 6 real point lights; the rest emissive).
- **Sleeping:** Herberg bed (after s1a) or Mosdorp guest hut: choose "Tot de ochtend (05:00)" or "Tot de avond (20:00)". Fade out 1.5 s. Co-op: both players must use a bed within 10 s.
- **Wachtbank:** time ×8 while seated (kust benches; also one at the dal pier after s1c).
- **De Eeuwige Middag (Ch4):** from q17 complete until q20 complete, the clock is frozen at 12:00 everywhere: no night spawns, shops stay open, tide fixed at level 1, no weather. Sky gets a golden tint `#f6e7b0`, and ambient sound drops by 50% outside the Vonk radius (unsettling). Tide- and night-gated side quests pause and show "(wacht tot de tijd weer loopt)" in the log. After the ending the clock resumes at 18:30 (so the sunset happens right away).

### 5.10 Weather

Rolled per region every 6 in-game hours (00/06/12/18). Transitions over 30 s.

| Region | Weather (chance) | Effects |
|---|---|---|
| dal | helder 60%, regen 25%, mist 15% | regen: fishing catch rate +15%, outdoor campfire burn chance +10%, NPCs shelter (schedule override), particles (500 lines max). mist: fog near 10 tiles; wolves can spawn by day in the west forest |
| schemer | mist 50%, motregen 30%, onweer 20% | mist: all light radii −1 tile. motregen: lantern fuel drain ×1.25. onweer: lightning every 8–15 s lights the whole map 0.3 s (shades hittable in that flash); after each thunder clap, player noise is masked for 2 s (Wachters can't hear) |
| kust | zon 50%, wind 30%, storm 20% | wind: arrows drift 15° downwind, gulls ×2. storm: tide +1 (max 4, quay floods), waves push players inland 30 px/s on h ≤ 1, no quay fishing, rifrovers don't spawn. Storms never start 06:00–10:00 or 18:00–22:00 (protects the low-tide windows) |
| piek | frozen (Ch4); post-game: sneeuw 50%, helder 50% | frozen: snowflakes hang still, move only inside the Vonk radius |

### 5.11 Living village: schedules and barks

Schedule format (Stardew-like): `npc: [{h:start, at:'x,y', act:'idle|work|walk|sleep|shop'}...]`, `rain:` override list, `cond:` alternative schedule when a flag is set. NPCs walk between points with simple tile pathing (A* on the walkable grid, max 1 path request per NPC per 2 s).

| NPC | 06–08 | 08–12 | 12–13 | 13–19 | 19–21 | 21–06 | Rain |
|---|---|---|---|---|---|---|---|
| sato | meditates at the pier (34,31) | plein (35,22) | eats at home | plein | walks the lake shore | home (30,19) | stays home (door) |
| greta | opens smithy | anvil (38,21) "work" (hammer sfx every 2 s) | herberg* | anvil | herberg* (sings if s1c done) | home | anvil (she doesn't care) |
| wout | fishing at pier (34,31) | east lake shore (44,38) | pier | pier, hums the lullaby | fire (33,27) cooking | hut (29,26) | under the Kluis porch |
| fien | sets up stall | stall (33,22) | stall | stall | gossiping at herberg* / Greta | home | stall under the Herberg awning* |
| joris | home | Kluis (40,26) | Kluis | Kluis | counts coins at the window | home; 02–04 sleepwalks to the pier until s16 | Kluis |
| lotte* | herberg | herberg | herberg | herberg | herberg | herberg | herberg |
| staf* + bas | field (24,26) | field | field | field | home | home; bas sleeps at the door | home |
| mira | goes to bed | asleep (hut) | asleep | asleep, 17–18 wakes | ketel (15,36) | shop open; herb walk 01–03 | same |
| brem | vuurschalen round | porch (17,28) | porch | village | vuurschalen round | home | porch |
| baert | quay inspection | office (24,6) | quay | seawall (16,14) | office | home (patrols 23–01) | office |
| nel | asleep (ship) | ship (10,12) | quay | ship | quay drinks | Zwarte Markt 22–04 | ship |
| lieve | follows story: plein (Ch1), Lantaarnboom (Ch2), Zoutbank (q13) / quay (Ch3), Hoogwacht (Ch4) | | | | | sleeps by her camp fire | wherever she is, under a tarp |

`*` = only after s1a (Herberg rebuilt). Before that, those slots fall back to "home".

**Barks** (idle lines, 1 random per talk when no quest dialogue applies) change with story stage `stage = 0 (pre q7) | 1 (Ch1 done) | 2 (Ch2 done) | 3 (Ch3 done) | 4 (Eeuwige Middag) | 5 (post-game)`. Minimum 2 barks per NPC per stage. Examples:
- fien 0: "Niks nieuws. Er is nooit nieuws. Dat is het nieuws." · 1: "Ge hebt het niet van mij, maar Greta heeft gisteren gezongen. Gezongen!" · 3: "Zeggen ze nu echt dat Wout een zus heeft? Ik weet alles, en dát wist ik niet. Ik ben ontgoocheld in mezelf." · 4: "Het is al drie dagen middag. Ik weet niet meer wanneer ik moet eten. Dus ik eet de hele tijd."
- greta 0: "Zonder erts geen staven, zonder staven geen wapens." · 2: "Staal. Eindelijk iets dat terugvecht als ik erop sla."
- wout 0: "Hm-hm-hm… hm. Van waar ken ik dat toch?" · 3: "Rei. Ik zeg het soms luidop, om te horen hoe het klinkt." · 5: "Ze heeft gisteren een vis gevangen. Een kleine. Ze was er heel kwaad om. Ik heb haar nog nooit zo gelukkig gezien."
- sato 0: "Elke dag een klein beetje beter, Kaizen. Meer is het niet." · 3: "…" (he doesn't look up) · 5: "Ik heb vandaag iets nieuws geprobeerd. Het mislukte. Dat was lang geleden."
- joris 1: "Rente! Ik heb rente uitgevonden. Ik denk het toch. Niemand heeft het mij ooit verteld." · 4: "Als de tijd stilstaat, groeit de rente niet. Dit is een ramp. Een persoonlijke ramp."

### 5.12 Flags and consequences

| Flag | Values | Set by | Delayed consequences |
|---|---|---|---|
| `mira_boos` | 0/1 | q10 wrong accusation | Mira's shop +25% until s5 done; 2 cold barks |
| `brem_lot` | `publiek` / `boete` | q10 | publiek: Brem gone after q11, Hanne is the Ch4 ally (warms F3 vriesveld). boete: tempelsleutel (skip R2), Brem waits at the temple steps, Brem is the Ch4 ally (same F3 effect), epilogue differs |
| `kust_kant` | `baert` / `nel` | q14 | baert: Havenwinkel −15%, Zwarte Markt never opens, 50% fewer rifrovers, Nel jailed (Ch4 ally: Baert's guards hold F1). nel: Zwarte Markt open, Havenwinkel +15%, Baert humiliated but still helps (Ch4 ally: Nel's smoke bombs blind F1 guards, +5 rookbom) |
| `s13_danser/genezer/dief` | `bevroren` / `vrij` | s13 | epilogue cards only |
| `joris_waarheid` | `waar` / `meeuw` | s16 | waar: +20 bank slots. meeuw: nightly coin pouch under the pier |
| `einde` | `vonk_terug` / `vonk_gehouden` | q20 | epilogue + title; `vonk_gehouden` keeps the Vonk item post-game (thaw ability usable everywhere for puzzles/fun) |

Epilogue cards (shown in this order; 1 line each, picked by flags):
1. Dal: s1c done → "Het dal is luid geworden. Fien klaagt erover. Ze is nog nooit zo gelukkig geweest." / not done → "Het dal ontwaakte traag. Maar het ontwaakte."
2. Schemerwoud: boete → "Brem draagt elke nacht de vuurschalen rond. Niemand heeft het hem gevraagd." / publiek → "Hanne woont nu in het huis van Brem. Ze heeft de ramen opengezet."
3. Kust: baert → "Baert liet de vissers weer uitvaren toen het tij gekalmeerd was. Nel ontsnapte na een week. Hij zocht niet heel hard." / nel → "Nel betaalde haar eerste belasting ooit. Ze liet het inlijsten. Baert ook."
4. Hoogwacht: one line per s13 `vrij` choice (see s13), else "Hoogwacht ontdooide. Sommigen waren er blij om."
5. Reina: vonk_terug → "Een week later stond er een vrouw aan Sato's deur. 'Les één,' zei ze. 'Alstublieft.'" / vonk_gehouden → "Reina bouwt nu mee aan de dijk. Ze zegt dat hij ooit gaat breken. Ze zegt het met een glimlach."
6. Always: "En Kaizen? Die stond de volgende ochtend vroeg op."

### 5.13 Music (procedural WebAudio)

One small sequencer: 16-step patterns, 3–4 voices (lead, bass, pad, percussion), oscillators `sine|triangle|square|sawtooth` with ADSR gain envelopes, a low-pass filter per voice, optional noise buffer for percussion/wind. Master music volume 0.25 default (separate from sfx). Crossfade 2 s on region/state change. Layers: **explore**, **night** (filtered, fewer notes), **combat** (adds drums + bass octave when an enemy is in chase mode within 400 px), **boss** (own pattern).

Leitmotif: **the lullaby** `E4 G4 B4 → A4` ("drie omhoog, één omlaag"). Appears hidden in Wout's hut (music box style: sine, high octave), in s7, in the shells, in Reina's phase 3 (slowed, minor), and in the ending (full, major).

| Context | Scale / mode (mood) | Tempo | Instruments | Notes |
|---|---|---|---|---|
| dal day | G Ionian / Mixolydian (bright, driven) | 96 | triangle lead, square pluck (low-pass 1.2 kHz), sine bass | before q7: only bass + sparse lead (the valley is "stuck"); after q7: full arrangement |
| dal night | G Dorian (melancholy-hopeful) | 72 | sine lead, soft pad, crickets (noise bursts) | |
| d_ruines | E Phrygian (dark, foreboding) | 80 | low square drone, sparse triangle bells | |
| boss Stilstand | E Phrygian | 120 | sawtooth bass, square stabs; the tempo drops 10% in P2 ("lazy") and jumps to 140 in P3 | |
| schemer | D Aeolian/Dorian (mournful, mysterious) | 64 | sine pad with slow LFO, plucked sine drips (random, every 1–3 s), distant low drum | near Mosdorp: add warm triangle melody |
| d_tempel | D Locrian (unsettling) | 60 | detuned sines, whispery noise | silence for 2 s when the lantern turns off |
| boss Motmoeder | D Phrygian | 128 | sawtooth arps, fluttering tremolo pad (wingbeats) | P3: everything drops except a heartbeat kick |
| kust day | A Mixolydian, 6/8 shanty | 112 | square accordion-ish lead (pulse), sine bass "oom-pah", noise waves | high tide: add bass drone; storm: minor variant |
| kust night | A Dorian | 84 | sparser, plus Zwarte Markt fiddle (sawtooth, low-pass) near the cellar | |
| d_kathedraal | A Aeolian | 70 | organ: 3 detuned squares, long release; bell toll every 8 bars | |
| boss Mor | A Phrygian | 132 | heavy saw bass, bell hits on the downbeat | tempo +5 per phase |
| piek (frozen) | F Lydian (wonder, floaty) | 60 | FM-like sine bells (2 osc ratio 3.5), ticking clock percussion | music only plays inside the Vonk radius; outside: muffled (low-pass 400 Hz) |
| d_toren | F Lydian → F Locrian on F5 | 70 | bells + pizzicato triangle | |
| boss Reina | E Phrygian dominant / Harmonic minor | 140 | everything from previous regions, layered (her "perfect" collage); P3: the lullaby in minor | at the kneel: all stops, single sine lullaby |
| ending | G Ionian | 88 | lullaby in major, full band | sunset |

### 5.14 Co-op design

Goal (P5): two friends play the whole game together; everything is soloable.
- **Authority.** Generalise the current host logic per region: each region/dungeon map has a **region owner** = the lowest peer id present in that map. The owner simulates enemies, puzzle objects (blocks, levers, doors, mirrors, water level, braziers), tide/weather rolls are global and done by the session host. When the owner leaves, the next player in that map takes over from the last synced snapshot (2 Hz state snapshot of map objects).
- **Players in different regions** is allowed. Each sees their own map; the minimap shows the partner's region name.
- **Quest progress is per player.** Kill objectives credit every player within 800 px of the kill. `get:` and `make:` count only for the player who does it. Talk/choice dialogs are local: each player has their own dialog box (the partner sees a speech bubble "… praat met Mira").
- **Choices** are stored in each player's own save. The *world* (which shop is open, whether Brem is in Mosdorp) is rendered from the **region owner's** flags; the guest's quest log still reflects the guest's own choices. If they differ, the guest sees a small note in the log: "(In de wereld van uw maat koos hij anders.)" Simple, honest, no merge logic.
- **Gating.** A guest may follow the host into a region they haven't unlocked ("meeliften"): they can fight and gather, but quests there stay locked until their own prerequisites are met. Dungeon bosses: the boss door opens when all players in the dungeon stand on the door sigils (Gate atom), or after 10 s if the partner is in another map.
- **Dungeon state** is shared (blocks, levers, doors). **Small keys** are shared per dungeon (party key ring stored on the region owner and mirrored to both saves on pickup), so nobody soft-locks. **Dungeon items and boss chests** are instanced: each player opens their own copy (like OSRS loot).
- **Bosses:** HP ×1.6 with 2 players. Mechanics with a co-op bonus: Stilstand split (two damage sources), Motmoeder (one relights, one beams), Mor (two hooks halve pull times), Reina (thawing each other from freeze). A player who dies in a boss arena respawns at the arena door after 10 s if the partner is still alive (instead of at the village), and the boss does not reset.
- **Shared light/thaw:** a partner's lantern, Lichtbol or Vonk counts as light/thaw for both (enemies in either radius are hittable).
- **Time:** clock, tide and weather are global and come from the session host. Sleep and Wachtbank need both players.
- **Revive (SHOULD):** a downed player (0 HP) in co-op has 8 s where the partner can hold `E` for 2 s next to them to revive at 30% HP; otherwise normal death.
- **Spells:** Heling also heals the partner within 3 tiles; Getijdenschild is self only.
- **Network budget:** new synced fields are small: per player `region`, `lantern on/off`, `vonk position`, `hook line`; per region a 2 Hz object-state array (≤ 64 objects × 2 bytes); boss state (phase, current attack id, telegraph start time) so both clients draw the same telegraphs.

---

## 6. Pacing

Target: **≈3 h 20 min main path, ≈4 h 45 min with all side quests.**

| Chapter | Main quests | Side quests available | Minutes (main / with sides) | Expected levels at the boss (main style / Def / Smid) | Gear at boss | Gold earned (cumulative, approx.) |
|---|---|---|---|---|---|---|
| 1 Het Stille Dal | q1–q8 | s1a, s2, s4, s15 (start), s16 | 60 / 85 | 14–16 / 12–15 / 15 | IJzer | 600 |
| 2 Het Schemerwoud | q9–q12 | s1b, s3 (start), s5–s8 | 45 / 65 | 22–24 / 20 / 18–20 | Staal | 2,000 |
| 3 De Zoutkust | q13–q17 | s1c, s9–s12 | 55 / 80 | 27–30 / 26 / 25–27 | Maanzilver | 4,500 |
| 4 De Klokkenpiek | q18–q20 | s3 (end), s13, s14, s15 (end) | 40 / 55 | 32–35 / 31 / 28–32 | Maanzilver or Vonkstaal | 7,000 |

Derivation (single-style player, existing XP curve; kill XP goes to the style used, 40% to Def):
- Lvl 15 = 2,788 XP, lvl 22 = 7,397, lvl 27 = 14,148, lvl 32 = 26,585.
- Ch1 ≈ 1,700 XP from kills + mini-boss 400 + quest XP ≈ 600 → ~14 before Stilstand, ~18 after (+1,500).
- Ch2 ≈ 30 kills × ~100 + Schimridder 700 + quests ≈ 1,300 → ~23 at Motmoeder.
- Ch3 ≈ 25 kills × ~190 + Organist 1,100 + quests ≈ 2,000 → ~29 at Mor.
- Ch4 ≈ 20 kills × ~300 + Echo 1,400 + quests ≈ 2,600 → ~34 at Reina.
- Smithing is the slowest skill: Vonkstaal (31+) needs ~10 extra minutes of smelting in Ch4 or s3's 2,500 XP. **Reina is tuned to be beatable with Maanzilver** (tier 4); Vonkstaal is the reward for skillers. Tuning knob: `XPMUL` per skill (default 1.0); raise Smeden to 1.3 if playtests lag.

Time per region visit is deliberately different (P2): the valley is long and open, the forest short and tense, the coast long with waiting/planning, the mountain short and intense.

Boss difficulty curve (solo, at expected level, with 10 food): Stilstand 1–2 tries, Motmoeder 1–3, Mor 2–3, Reina 2–4.

---

## 7. Implementation notes

### 7.1 Pure data (no new engine work beyond loaders)

Quests + dialogue (§4), item table + values (§5.1), shops (§5.2), skill unlocks (§5.4), spells table (§5.5), gear tiers (§5.6, extends `TIER/WMULT/AMULT`), enemy stats (§5.7, extends `EN`), recipes (§5.8, extends `STATIONS`), schedules and barks (§5.11), flags and epilogue cards (§5.12), palettes per region (§3), music patterns (§5.13), weather tables (§5.10), map layouts (ASCII in §3 → tile generators per region like the current `genWorld`).

Recommended file split (still one HTML for deployment if wanted, but code organised as): `data/regions.js`, `data/quests.js`, `data/items.js`, `data/enemies.js`, `data/npcs.js`, `data/music.js`; engine modules per mechanic below.

### 7.2 New engine mechanics (ranked)

| # | Mechanic | Priority | Spec |
|---|---|---|---|
| 1 | **Multi-map + region transitions** | MUST | `MAPS[id] = {w,h,gen(), palette, music, fog, portals:[{x,y,to:'map/x,y', req:fn}], spawns, ambient}`. Entering a portal: 0.4 s fade, dispose old meshes (geometries are shared, so only meshes/instances), build new map, place player. `S.map` saved. Dungeon maps are normal maps whose rooms are 16×11 sub-rects; camera clamps to the current room (Zelda-style) with a 0.3 s slide on room change. |
| 2 | **Save v2 + migration** | MUST | `kaizen_rpg_v2`: adds `map, gold, flags{}, bank{}, bankSlots, spells[], time, keys{}, clues{}`. Migrate v1: keep xp/inv/q/gear; if `q7` done → `flags.ch1_done=1`; inventory beyond 20 slots → bank. |
| 3 | **Quest engine v2** | MUST | Implements §4.0 (kinds, `if`, `when`, `t`, `turnin`, `outroBy`, `talk`, `choices`). Flags live in `S.flags`. Quest log shows only objectives whose `if` matches. |
| 4 | **Dialogue choices** | MUST | Dialog box gets up to 4 options (keys 1–4 or click). Option can have `req` (greyed out with reason) and sets a flag. |
| 5 | **Gold, inventory slots, shops, bank** | MUST | §5.1–5.3. UI: reuse the side panel; shop/bank as a centre overlay like the crafting menu (`craft` overlay pattern already exists). |
| 6 | **Clock + day/night lighting** | MUST | `S.time` minutes; sun/moon directional light intensity + colour, hemisphere/ambient, sky/fog colour lerps per §5.9; `onHour(h)` event bus (spawns, tides, schedules, shops). Freeze flag for the Eeuwige Middag. |
| 7 | **Dungeon objects** | MUST | Tile objects: `door{lock:'key'|'bigkey'|'switch:id'|'sigil'}`, `chest{loot, instanced}`, `plate{target}`, `block{pushable, slides:onIce}` (grid move 0.25 s, reset on room exit), `lever{target, timer}`, `brazier{lit, order}`, `crystal{lit→target}`, `pedestal`(Vonkhouder), `hookring`, `rope`(Klokkentouw). One generic `signal` system: sources (plate, lever, crystal, brazier set) → targets (door, chest spawn, water level). |
| 8 | **Boss / telegraph framework** | MUST | Boss = phases `[{hpBelow, attacks:[...], onEnter}]`; attack = `{tele:{shape:'circle|line|cone|rect|ring_gap', size, dur}, then:fn, recover}`. Ground decals: pooled flat meshes (max 24), red `#ff4040` at 0.35 opacity filling up over the telegraph duration. Sound cue at telegraph start. Co-op: owner sends `{attackId, startT, target}`; clients render identical decals. Co-op HP ×1.6. |
| 9 | **Light system** (`schemer`, d_ruines R5) | MUST | Logical: list of light sources `{x,y,r}` (player lantern, braziers, Lichtbol, gloeizwam, beams as lit tiles). `isLit(x,y)`. Enemies with `needsLight` ignore damage when `!isLit`. Visual: low ambient + fog, ONE dynamic point light on the player's lantern, braziers use emissive mesh + 3 nearest get real point lights (budget 6). Fuel UI bar under HP. Footprints/clues with `visibleInLight`. |
| 10 | **Tide system** (`kust`) | MUST | `hgt[r][c]` per tile; `tide` from clock (§3.3 table, wild-mode before q16); on change: recompute walkable (`h < tide` → water), lerp a water plane to `tide·0.25` units over 20 s, recolour wet sand. Player on new water → `swim` state (speed 40%, no attack). Entities with `tideMin` spawn only when tide ≥ value. Getijdenpaal shows level + next low tide. |
| 11 | **Freeze / Vonk system** (`piek`, `d_toren`, Reina P2/P3) | MUST | Sources: each player's Vonk (or pedestal if placed), radius 2.5 tiles. Each `freezable` object computes `thawed = dist < r` with 1.5 s re-freeze delay. Frozen: AI skipped, animation paused, tinted. Waterfall tile: walkable if frozen. Ice floor: blocks slide until blocked when not thawed. `vriesveld` zones: 3 dmg/s + 70% speed outside thaw. Snow particles update only inside thaw radius (cheap and very visual). |
| 12 | **Zonnespiegel beams** | MUST | Grid ray trace from each beam source each 0.1 s: step tile by tile in 8 dirs; mirrors reflect (orientation `/` or `\`, rotate with E); player with Zonnespiegel equipped reflects in facing direction; stop at walls; mark lit tiles (feeds the light system); hit crystals/enemies. Render as a stretched emissive box per segment (≤ 12 segments). |
| 13 | **Ankerhaak** | MUST | Aim with mouse, range 6 tiles, cd 0.8 s. Raycast; hits `hookring` → pull player to it (0.3 s, passes over water/gaps), hits `pullable` (crate, krab, barnacle plate, bell ring, lever) → pull toward player or "hold to rip" (progress bar). Render: thin cylinder line + small box head. |
| 14 | **Co-op region ownership** | MUST | §5.14: per-map owner, 2 Hz object-state snapshot, boss attack sync, shared dungeon keys, instanced chests, credit radius. Extends existing `NET.isHost` logic from "one host" to "owner per map". |
| 15 | **NPC schedules + pathing** | SHOULD | §5.11 data; A* on walkable grid (max 1 request / NPC / 2 s, path cached); door tiles hide NPC when "home". Rain override. |
| 16 | **Spells, runes, altars, spell bar** | SHOULD | §5.5. `Q` cast selected, `Tab` cycle; altar = station with recipe `runensteen → rune`. |
| 17 | **New skills** (Kruidenkunde, Runenmaken, Behendigheid) | SHOULD | Add to `SKILLS`; `ketel` station; shortcuts = objects with `req` that move the player along a fixed path (0.8–2 s animation) and give XP. |
| 18 | **Stealth / noise** | SHOULD | Player noise radius per action (§3.2); `wachter` AI hears `noise > 0 within radius`; guards in q14 Nel path use a 60° vision cone (lantern) instead. Fallback if cut: Wachters become normal aggro enemies; q14 Nel path becomes a timed sneak (no cones). |
| 19 | **Village restoration** (s1) | SHOULD | Building sites with `stage` flag; mesh swap + "construction" particle pop; new NPCs spawn by flag. Plus desaturation of the valley before q7 (post-process-free: lerp material colours toward grey by 25% at build time). |
| 20 | **Weather** | SHOULD | §5.10. Rain: one `THREE.LineSegments` with ≤ 500 lines recycled around the camera. Fog/mist: fog distance change. Lightning: ambient spike 0.3 s. Storm: tide +1, wind push. |
| 21 | **Procedural music sequencer** | SHOULD | §5.13. 16-step patterns, 4 voices, layer crossfades. Reuse the existing `sfx()` oscillator code path; schedule notes with `AudioContext.currentTime` lookahead (100 ms). |
| 22 | **Time skip** (bed, Wachtbank) | SHOULD | Multiply clock speed (×8) or fade-and-set; co-op requires both. |
| 23 | **Ending + epilogue cards** | SHOULD | Sunset sequence (camera pan + sky lerp 40 s) and text cards from flags (§5.12). Minimal version: cards only. |
| 24 | **Revive in co-op** | SHOULD | §5.14. |
| 25 | **Minimap per region + Lieve maps + waystones** | SHOULD | Current minimap canvas per map; fog-of-war until `kaart_<region>`; waystone = teleport menu. |
| 26 | **Minigames** (fishing tension, melody) | NICE | s4 tension bar; s7 4-key melody. Fallback: s4 = catch during the window with Vissen ≥ 15; s7 = just deliver the box. |
| 27 | **Gull theft, item give to partner, Herinnering statues** | NICE | Small extras. |

### 7.3 Performance budget (browser, procedural geometry)

- Per map alive enemies ≤ 40 (Ch1 currently ~29); dungeon rooms ≤ 8 enemies.
- Dynamic point lights ≤ 6 (Three r128 forward renderer recompiles shaders when the light count changes: **keep the count constant**, move/disable lights by setting intensity 0 instead of adding/removing).
- Trees/rocks via `InstancedMesh` per type per map; decals and projectiles pooled.
- Particles ≤ 600 total; rain ≤ 500 line segments.
- Map sizes stay ≤ 90 × 80 tiles; dungeon maps ≤ 4 × 3 rooms of 16 × 11.
- Network: object state 2 Hz, player 10 Hz (existing), boss events on change only.

### 7.4 Recommended milestones

1. **M1 Foundations + Ch1:** #1–8, #14, Stilstand rework, d_ruines, gold/shops/bank, q6–q8 rewrite, s1a, s16. (Biggest step; everything after is mostly one mechanic + data per region.)
2. **M2 Ch2:** #9, #12, #18, Schemerwoud data, d_tempel, q9–q12, s5–s8.
3. **M3 Ch3:** #10, #13, #22, Zoutkust data, d_kathedraal, q13–q17, s9–s12.
4. **M4 Ch4 + ending:** #11, #23, Klokkenpiek data, d_toren, q18–q20, s13–s14.
5. **M5 Life & polish:** #15–17, #19–21, #24–27, s1b–c, s2–s4, s15.

### 7.5 Open technical risks

- Shader recompiles from changing light counts (see 7.3) — biggest perf trap in the forest.
- Tide walkability changes under enemies: enemies on a newly flooded tile are pushed to the nearest dry tile or despawn (zoutgeest excepted).
- Co-op ownership hand-off mid-boss: freeze the boss for 1 s while the new owner takes the snapshot.
- Dialogue text length: the existing dialog box must wrap lines up to ~140 characters; some lines above are near that.

---

## Appendix A. Sources

Research summaries were paraphrased; principles were adapted to this game.

1. Game Developer — "Depicting the level design of a Legend of Zelda dungeon" (keys as items/puzzles, hub-and-spoke layout, boss beaten with the dungeon item). https://gamedeveloper.com/design/depicting-the-level-design-of-a-legend-of-zelda-dungeon
2. Zelda Dungeon — "Brilliance in Level Design: Wind Waker's Dragon Roost Cavern" (item taught by use, visual language for item targets, boss built on the item, environmental storytelling). https://www.zeldadungeon.net/?p=10933
3. Zelda Dungeon — "Brilliance in Level Design: Ocarina of Time's Water Temple" (water levels, vertical hub, and its criticisms: confusion, tedious controls, luck-based hazards). https://www.zeldadungeon.net/?p=11084
4. Boris the Brave — "Lock and Key Dungeons" (key types: items, upgrades, passwords, event flags; hard vs soft requirements; mission graphs). https://www.boristhebrave.com/2021/02/27/lock-and-key-dungeons
5. Primed Pixel — "Lessons I've Learnt From Celeste's Level Design" (level story arc, readable intent, safety vs length, multiple solutions). https://primedpixel.github.io/posts/lessons-ive-learnt-from-celestes-level-design/
6. Tales from the Lamp — "[Theory] Old School RuneScape & Tabletop Quest Design" (chained objectives, split MacGuffins, varied rewards, good vs bad puzzles, memorable NPCs). https://talesfromthelamp.substack.com/p/theory-old-school-runescape-and-tabletop
7. AppTrigger — "Top 10 most iconic quests in Old School RuneScape" (Mourning's End Part II light/mirror puzzle). https://apptrigger.com/top-10-most-iconic-quests-old-school-runescape/2
8. Game Developer — "Enemy attacks and telegraphing" (anticipation pause, multi-channel cues, fairness after a clear tell). https://www.gamedeveloper.com/design/enemy-attacks-and-telegraphing
9. Game Developer — "Boss Battle Design and Structure" (boss as test and story, 8-beat structure, stun/weak-spot windows, escalation, arena pressure). https://www.gamedeveloper.com/design/boss-battle-design-and-structure
10. molbv — "Boss phases: readable, learnable, beatable" (escalate by density/speed, resource economy across phases, fair hitboxes). https://molbv.github.io/blog/2025-07-08-boss-phases.html
11. Spawning Point — "Why FromSoft games keep landing: design discipline analysis" (readable failure, punish window vs invitation, arenas as teachers, phases reusing lessons). https://spawningpoint.com/article/why-fromsoft-games-keep-landing-design-discipline-analysis
12. Notebookcheck — "The Witcher 3 story director explains how to make a truly great quest" (no obvious answer, delayed/uncertain consequences, no easy moral categories). https://www.notebookcheck.net/The-Witcher-3-story-director-explains-how-to-make-a-truly-great-quest.1400273.0.html
13. PC Gamer — "How The Witcher 3's best quest was made" (Bloody Baron: grey character, investigation, misdirection, branching outcomes). https://www.pcgamer.com/uk/how-the-witcher-3s-best-quest-was-made
14. PC Gamer — "How to design a great Metroidvania map" (distinct area themes, landmarks justify layout, loose gating, many connections). https://pcgamer.com/how-to-design-a-great-metroidvania-map
15. SUPERJUMP — "Getting Lost (by Design) in Hollow Knight" (area identity, ability gates, diegetic maps via a travelling cartographer). https://www.superjumpmagazine.com/getting-lost-by-design-in-hollow-knight/
16. Twinfinite — Kingdom Hearts diverse gameplay per world (world-specific mechanics, e.g. moonlight-only vulnerability). https://twinfinite.net/2018/10/kingdom-hearts-diverse-gameplay-always-elevated-above-other-jrpgs/
17. Nintendo — "Ask the Developer, The Legend of Zelda: Tears of the Kingdom", part 3 (dungeons unique to their regions vs BotW's similar Divine Beasts). https://www.nintendo.com/th/interview/totk/03.html
18. Zelda Dungeon Wiki — "Regional Phenomena" (four regions, each with its own phenomenon tied to one companion, one overarching plot). https://zeldadungeon.net/wiki/Regional_Phenomena
19. Zelda Dungeon — "How Majora's Mask Succeeded by Crafting a Small But Intricate World" (hourly schedules, time-tied side quests, emotional payoffs). https://www.zeldadungeon.net/?p=161756
20. Kate Plays — "Light & Darkness: the first resources" (light as clock and resource, push-your-luck, darkness as hostile default). https://kateplays.substack.com/p/light-and-darkness-the-first-resources
21. TV Tropes — "Tide Level" (rising/falling water opening and closing paths; Water Temple, Oracle games, Shoal Cave examples). https://tvtropes.org/pmwiki/pmwiki.php/Main/TideLevel
22. Game Developer — "The four atoms of cooperative video games" (Gate, Comfort, Class, Job). https://gamedeveloper.com/design/the-four-atoms-of-cooperative-video-games
23. Musical U — "The many moods of musical modes" (mode → mood mapping used in §5.13). https://musical-u.com/learn/the-many-moods-of-musical-modes

Not fetched (general design knowledge used instead, flagged here for honesty): Stardew Valley schedule/Community Center specifics (wiki pages were not reachable), Spyro world themes, Elden Ring specifics beyond source 11.
