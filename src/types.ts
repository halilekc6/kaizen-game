/* Shared type definitions: content definitions (registries), runtime entities and the save format. */
import type * as THREE from 'three';

export type Hex = number;
export type FlagVal = boolean | number | string;
/** Arguments for sfx(): frequency, duration, oscillator type, volume, pitch slide, delay. */
export type SfxArgs = [number, number?, OscillatorType?, number?, number?, number?];
export type MatOpts = Record<string, unknown>;

// ---------- content definitions ----------
export interface ItemDef { id: string; name: string; icon: string; color: string; heal?: number; price?: number; /** quest/key item: Sleutelring, no slot, not sellable */ q?: boolean;
  /** usable: timed buff [id, seconds] (kracht, licht, zout, vorst, ...) */ buff?: [string, number]; /** lantern fuel when used */ oil?: number }
export interface SkillDef { id: string; name: string }
export interface HumanLook { shirt: Hex; pants?: Hex; skin?: Hex; boots?: Hex; belt?: Hex; eye?: Hex; hair?: Hex; uniq?: boolean }
export interface ClassDef { id: string; name: string; fav: string; desc: string; hp: number; speed: number; color?: string; style: number; look: HumanLook }
export interface ShotSpec { kind: string; speed: number; r: number; life: number; pierce?: boolean; off: number; trail?: string; hitColor?: string }
export interface StyleDef { id: string; name: string; skill: string; base: number; cd: number; tool: string; melee?: { range: number; arc: number }; shot?: ShotSpec; sfx: SfxArgs }
export interface TierDef { name: string; color: string; wep: number; arm: number; /** equip level: weapon = best of Aanval/Boog/Magie, armour = Verdediging */ req?: number; metal: [Hex, MatOpts]; orb: [Hex, MatOpts] }
export interface GroundDef {
  id: string; index?: number; colors: [Hex, Hex]; speck?: [number, Hex]; liquid?: boolean; minimap: string;
  edge?: 'tree' | 'rock'; edgeColors?: [Hex, Hex]; scatter?: { grass?: number; flowers?: number; pebbles?: number; color?: Hex };
  /** ice: pushed blocks slide until blocked (in freeze regions only while frozen) */ slide?: boolean;
}

/** A map object instance on one tile. Kind-specific fields are free-form. */
export interface MapObj { k: string; c: number; r: number; [field: string]: any }
export type Dyn = boolean | ((o: MapObj) => boolean);
export interface TileRef { c: number; r: number }
export interface ObjectDef {
  id: string;
  solid?: Dyn; high?: Dyn; blocksShots?: Dyn;
  minimap?: string | null | ((o: MapObj, ground: string) => string | null);
  model?: string; batch?: string;
  init?(o: MapObj): void;
  interact?(o: MapObj, at: TileRef): void;
  prompt?(o: MapObj): string | [string, string];
  canTarget?(o: MapObj): boolean;
  persist?: string[];
  /** Fields saved per object id (survive moves, e.g. pushed blocks). Engine adds c,r for movable kinds. */ sysPersist?: string[];
  /** Co-op: interactions are executed by the region host (dungeon objects). */ hostAuth?: boolean;
  /** Player attack / spell touched this object: how = 'melee'|'shot'|'fire'|'wind'|'beam'|'hook'. */ onHit?(o: MapObj, how: string): void;
  /** Light radius in tiles while lit (light system). */ light?: number | ((o: MapObj) => number);
  /** Every frame while the object is in the current region (host and followers). */ tick?(o: MapObj, dt: number): void;
}
export interface ResourceDef {
  id: string; name: string; skill: string; req: number; item: string; xp: number; n: [number, number] | null; start?: number; resp?: number;
  verb: string; tool: string; model?: string; minimap?: string | null; blocksShots?: boolean; empty?: string; ripple?: Hex; fish?: Hex;
}
export interface RecipeDef { id: string; station: string; name: string; skill: string; req: number; xp: number; in: Record<string, number>; out?: Record<string, number>; gear?: [string, number]; burn?: boolean }
export interface StationDef { id: string; name: string; verb: string; model?: string; minimap?: string | null; sfx?: SfxArgs; recipes: RecipeDef[] }
export interface EnemyDef {
  id: string; name: string; lvl: number; hp: number; dmg: [number, number]; r: number; speed: number; xp: number; aggro: number;
  ai: string; model: string; fly?: boolean; boss?: boolean; heavy?: boolean; drop?: [string, number]; gold?: [number, number];
  respawn: [number, number]; top?: number; fx?: { color?: string; n?: number; speed?: number; h?: number }; killBanner?: string; killLog?: string;
  /** only damageable while lit (light system) */ needsLight?: boolean; /** aggro only by noise within this radius (px) */ hears?: number;
  /** can enter flooded tide tiles */ swims?: boolean; /** never frozen in freeze regions */ noFreeze?: boolean; /** damage taken from beams */ beamMult?: number;
  /** Ankerhaak hit handler */ onHook?(e: Enemy): void; /** fraction marks drawn on the boss bar (set by defBoss) */ phaseMarks?: number[];
}
export interface ShotDef { id: string; speed: number; r: number; life: number; dmg: [number, number]; h?: number; spin?: number; model: string }
export interface AICtx { dt: number; tg: { x: number; y: number }; d: number; a: number; def: EnemyDef; vx: number; vy: number }
export interface AIDef { id: string; chase(e: Enemy, c: AICtx): void; idle?(e: Enemy, c: AICtx): void; onSpawn?(e: Enemy): void }
export interface NPCDef { id: string; name: string; region: string; x: number; y: number; idle: string; model: string; shop?: string; bank?: boolean; /** line when talked to while home/asleep */ sleep?: string }

export interface DialogChoice { text: string; flags?: Record<string, FlagVal | null>; then?: DialogLine[]; decline?: boolean; fn?(c: DialogChoice): void; /** shown only when cond */ if?: string; /** greyed out unless cond */ req?: string; reqText?: string }
export type DialogLine = string | { text: string; speaker?: string; choices?: DialogChoice[]; /** line shown only when cond */ if?: string };
export interface Objective { k: string; n: number; l: string; say?: DialogLine[]; /** exists only while cond */ if?: string; /** progresses only while cond (e.g. 'time:22-04') */ when?: string; /** timer in seconds; on expiry progress resets */ t?: number }
export interface QuestRewards { xp: Record<string, number>; items?: Record<string, number>; gold?: number; flags?: Record<string, FlagVal | null>; unlocks?: string[]; win?: boolean; /** 'spell:id' | 'region:id' | 'flag:x=y' | 'clue:id' */ unlock?: string[]; /** play this ending (defEnding) */ ending?: string }
export interface QuestDef {
  id: string; giver: string; name: string; pre: string[]; cond?(S: SaveState): boolean; obj: Objective[];
  intro: DialogLine[]; busy?: string; outro: DialogLine[]; rew: QuestRewards; onStart?(q: QuestDef): void; onDone?(q: QuestDef): void;
  /** 'giver' (default) | 'auto' (completes itself) | npcId */ turnin?: string; /** lines for talk:<npc> objectives */ talk?: Record<string, DialogLine[]>; type?: string;
  /** called when a timed objective runs out */ onFail?(q: QuestDef, o: Objective): void;
}
export interface ShopDef {
  id: string; name: string; stock: { item: string; price: number; n?: number; if?: string }[]; buys?: boolean | string[] | ((item: string) => boolean);
  /** opening hours [open, close] (wraps midnight, e.g. [18, 8]) */ hours?: [number, number]; /** extra open condition */ open?: string; closed?: string;
  /** price multipliers while cond holds */ mods?: { when: string; mult: number }[]; /** sell value multiplier of item price (default 0.5) */ sellMult?: number;
}

export interface Portal { x: number; y: number; w?: number; h?: number; to: string; entry?: string; flag?: string; locked?: string; model?: string; color?: Hex }
export interface Ambience { sky?: Hex; nightSky?: Hex; fog?: [number, number]; hemi?: [Hex, Hex, number]; sun?: [Hex, number]; exposure?: number; music?: string | null }
export interface LegendEntry { g?: string; o?: string; p?: Record<string, unknown>; spawn?: string; extra?: Record<string, unknown>; entry?: string }
export interface RegionDef {
  id: string; name: string; w?: number; h?: number; seed?: number; fill?: string;
  layout?: string[]; legend?: Record<string, string | LegendEntry>;
  generate?(api: RegionApi): void;
  spawn?: [number, number]; respawn?: { region?: string; at: [number, number]; text?: string };
  title?: { at: [number, number] };
  ambience?: Ambience;
  water?: { x: number; z: number; w: number; d: number; sx?: number; sz?: number; color?: Hex }[];
  entries?: Record<string, [number, number]>;
  portals?: Portal[];
  workHint?: string;
  /** darkness: light system active */ dark?: DarkCfg; /** tide flooding */ tide?: TideCfg; /** time freeze with thaw radius */ freeze?: FreezeCfg;
  /** Zelda-like rooms: camera clamps to the room, room:enter events, block reset */ rooms?: { w: number; h: number; x0?: number; y0?: number };
  /** fixed clock for this region (minutes) while cond */ clock?: { fixed: number; when?: string };
  /** minimap fog of war until cond (e.g. 'item:kaart_dal') */ fogOfWar?: string;
  groundColors?(c: number, r: number, ground: string): [Hex, Hex] | null;
  sparseGrass?(c: number, r: number): boolean;
  zoneAt?(c: number, r: number, ground: string | null): string | null;
}
export interface DarkCfg { radius?: number; drain?: number; lantern?: string; fuelItem?: string; fuelPer?: number; ambient?: number }
export interface TideCfg { heights: string[] | ((c: number, r: number) => number); table?: [number, number][]; level?: () => number; swim?: number; color?: Hex; max?: number }
export interface FreezeCfg { radius?: number; delay?: number; source?: string; fields?: [number, number, number, number][]; fieldDps?: number }
export interface Spawn { type: string; x: number; y: number; arena?: [number, number, number, number]; /** exists only while cond (e.g. 'phase:nacht', 'tide:>=2') */ when?: string; [k: string]: unknown }
export interface Building { c: number; r: number; w: number; h: number; roof: Hex }
export interface RegionApi {
  region: Region; w: number; h: number; ground: number[][]; obj: (MapObj | null)[][];
  G: Record<string, number>; R: () => number;
  rect(c0: number, r0: number, c1: number, r1: number, f: (c: number, r: number) => void): void;
  put(c: number, r: number, kind: string, props?: Record<string, unknown> | null): MapObj;
  clear(c: number, r: number): void;
  setGround(c: number, r: number, g: string | number): void;
  spawn(type: string, x: number, y: number, extra?: Record<string, unknown>): void;
  spawnArea(type: string, n: number, c0: number, r0: number, c1: number, r1: number, extra?: Record<string, unknown>): void;
  building(c: number, r: number, w: number, h: number, roof: Hex): void;
  entry(name: string, x: number, y: number): void;
}
/** Runtime state of a loaded region. */
export interface Region {
  id: string; def: RegionDef; w: number; h: number; ground: number[][]; obj: (MapObj | null)[][];
  spawns: Spawn[]; buildings: Building[]; entries: Record<string, [number, number]>; portals: Portal[];
  depl: MapObj[]; mini: HTMLCanvasElement | null;
}

/** 3D view returned by a model builder. */
export interface View { root: THREE.Object3D; mats: THREE.MeshStandardMaterial[]; [k: string]: any }
export interface ModelDef {
  id: string;
  build?(ent: any, at: any): any;
  update?(v: any, ent: any, dt: number): void;
  batch?(list: MapObj[], R: Region): THREE.Object3D | null;
}
export interface TabArea { x: number; y: number; w: number; h: number }
export interface TabDef { id: string; name: string; order?: number; draw(a: TabArea): void; click?(mx: number, my: number, a: TabArea): void }

// ---------- runtime ----------
export interface Action { kind: 'gather' | 'craft'; t: number; dur: number; o?: MapObj; c?: number; r?: number; rec?: RecipeDef }
export interface Player {
  x: number; y: number; r: number; hp: number; aim: number; face: number; cdT: number; inv: number; dashT: number; dashCd: number;
  dx: number; dy: number; kx: number; ky: number; action: Action | null; eatCd: number; regen: number; combatT: number; swing: number; spd: number; portalLock: boolean;
  /** movement intent this frame (unit vector, world axes) */ ix?: number; iy?: number;
}
export interface Enemy {
  i: number; type: string; def: EnemyDef; x: number; y: number; hx: number; hy: number; nx: number; ny: number; r: number; hp: number; max: number;
  mode: 'idle' | 'chase' | 'return'; t: number; flash: number; kx: number; ky: number; cd: number; wx: number; wy: number; wt: number; rt: number;
  dead: boolean; resp: number; charge: number; wind: number; cvx: number; cvy: number; side: number; sideT: number; fa: number; lx: number; ly: number; spd: number;
  throwT: number; arena: { x0: number; y0: number; x1: number; y1: number } | null; m?: View; [k: string]: unknown;
}
export interface PShot { x: number; y: number; vx: number; vy: number; r: number; pierce: boolean; hit: Set<Enemy> | null; st: number; life: number; ang: number; kind: string; vis: boolean; m?: THREE.Object3D }
export interface EShot { x: number; y: number; vx: number; vy: number; r: number; life: number; kind: string; dmg: [number, number]; ang: number; m?: THREE.Object3D }
export interface Particle { x: number; y: number; h: number; vx: number; vy: number; vh: number; life: number; max: number; color: string }
export interface FloatText { x: number; y: number; h: number; s: string; c: string; t: number }
export interface RemotePlayer {
  peer: string; x: number; y: number; tx: number; ty: number; face: number; tf: number; spd: number; swing: number; sw: unknown;
  pres: Presence | null; m: View | null; cls: number; rg: string | null; here: boolean; ing: boolean;
  st: number; w: number; a: number; hp: number; mh: number; dd: boolean; tool: string;
}
/** Co-op presence message (see net/protocol.ts). */
export interface Presence {
  g: 0 | 1; rg?: string; nm?: string; c?: number; x?: number; y?: number; f?: number; am?: number; st?: number; w?: number; a?: number;
  hp?: number; mh?: number; dd?: 0 | 1; sw?: number; ac?: number; h?: number[] | null; e?: number[] | null; s?: (number | string)[] | null;
}

export type GameStateName = 'title' | 'class' | 'play' | 'dead' | 'win';

// ---------- save ----------
export interface QuestState { s: 'active' | 'done'; snap?: Record<string, number>; /** private progress for when/t objectives */ p?: Record<string, number>; /** timer deadlines (S.time) */ tm?: Record<string, number> }
export interface SaveState {
  v: 2; cls: string; xp: Record<string, number>; inv: Record<string, number>; bank: Record<string, number>; gold: number;
  gear: { wep: number; arm: number; [slot: string]: number }; style: number; hp: number;
  region: string; x: number; y: number; q: Record<string, QuestState>; cnt: Record<string, number>;
  flags: Record<string, FlagVal>; unlocked: Record<string, boolean>; rs: Record<string, Record<string, Record<string, unknown>>>;
  deaths: number; time: number; won: boolean;
  /** engine systems state (clock, dungeon objects, clues, spells, lantern...), see src/sys/state.ts */ sys?: Record<string, any>;
  /** Sleutelring: quest/key items without a bag slot */ ring?: Record<string, number>;
}
