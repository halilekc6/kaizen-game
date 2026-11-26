/* Content registries and the def* functions that fill them. Content modules only call these;
   engine modules read the registries. Re-defining an id replaces the entry (mods/tests). */
import type {
  ItemDef, SkillDef, ClassDef, StyleDef, TierDef, GroundDef, ObjectDef, ResourceDef, StationDef, RecipeDef, EnemyDef, AIDef,
  ShotDef, NPCDef, QuestDef, RegionDef, ShopDef, ModelDef, TabDef, MapObj
} from './types';

/** Insertion-ordered registry. */
export class Registry<T> {
  readonly map: Record<string, T> = {};
  readonly order: string[] = [];
  set(id: string, v: T): T { if (!(id in this.map)) this.order.push(id); this.map[id] = v; return v; }
  get(id: string): T { const v = this.map[id]; if (v === undefined) throw new Error('unknown id "' + id + '"'); return v; }
  has(id: string): boolean { return id in this.map; }
  list(): T[] { return this.order.map(id => this.map[id]); }
}

export const ITEMS = new Registry<ItemDef>();
export const SKILLS = new Registry<SkillDef>();
export const CLASSES = new Registry<ClassDef>();
export const STYLES = new Registry<StyleDef>();
export const GROUNDS = new Registry<GroundDef>();
export const OBJECTS = new Registry<ObjectDef>();
export const RESOURCES = new Registry<ResourceDef>();
export const STATIONS = new Registry<StationDef>();
export const RECIPES = new Registry<RecipeDef>();
export const ENEMIES = new Registry<EnemyDef>();
export const SHOTS = new Registry<ShotDef>();
export const NPCS = new Registry<NPCDef>();
export const QUESTS = new Registry<QuestDef>();
export const REGIONS = new Registry<RegionDef>();
export const SHOPS = new Registry<ShopDef>();
export const AI: Record<string, AIDef> = {};
export const MODELS: Record<string, ModelDef> = {};
export const TABS: TabDef[] = [];
export const TIERS: TierDef[] = [];
export const ICONS: Record<string, (g: CanvasRenderingContext2D, it: ItemDef) => void> = {};
/** Ground id -> numeric tile value. */
export const GROUND_ID: Record<string, number> = {};
/** Region ids for new games and the title backdrop. */
export const WORLD = { home: 'dal', title: 'dal' };

function need(o: object, keys: string[], what: string) {
  for (const k of keys) if ((o as Record<string, unknown>)[k] === undefined) throw new Error(what + ': missing "' + k + '" in ' + JSON.stringify(o).slice(0, 120));
}
type Opt<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export function defItem(d: Opt<ItemDef, 'icon' | 'color'>): ItemDef { need(d, ['id', 'name'], 'defItem'); return ITEMS.set(d.id, { icon: 'blob', color: '#cccccc', ...d }); }
export function defSkill(d: SkillDef): SkillDef { need(d, ['id', 'name'], 'defSkill'); return SKILLS.set(d.id, d); }
export function defClass(d: ClassDef): ClassDef { need(d, ['id', 'name', 'hp', 'speed', 'look'], 'defClass'); return CLASSES.set(d.id, d); }
export function defStyle(d: StyleDef): StyleDef { need(d, ['id', 'name', 'skill', 'base', 'cd', 'tool'], 'defStyle'); return STYLES.set(d.id, d); }
export function defTier(i: number, d: TierDef): TierDef { TIERS[i] = d; return d; }
export function defGround(d: GroundDef): GroundDef {
  need(d, ['id', 'colors', 'minimap'], 'defGround');
  if (!(d.id in GROUND_ID)) GROUND_ID[d.id] = GROUNDS.order.length;
  d.index = GROUND_ID[d.id];
  return GROUNDS.set(d.id, d);
}
export const groundDef = (i: number): GroundDef => GROUNDS.map[GROUNDS.order[i]];
export function defObject(id: string, d: Omit<ObjectDef, 'id'> = {}): ObjectDef { return OBJECTS.set(id, { ...d, id }); }

/* Engine callbacks used by generated object kinds; installed by skills.ts / quests.ts to avoid import cycles. */
export const hooks = {
  startGather: (_o: MapObj, _at: { c: number; r: number }) => { /* set by skills.ts */ },
  openStation: (_id: string) => { /* set by skills.ts */ },
  lvl: (_skill: string) => 1
};

/** Gatherable node; also registers an object kind with the same id. */
export function defResource(d: ResourceDef): ResourceDef {
  need(d, ['id', 'name', 'skill', 'req', 'item', 'xp', 'verb', 'tool'], 'defResource');
  RESOURCES.set(d.id, d);
  defObject(d.id, {
    model: d.model, minimap: d.minimap === undefined ? null : d.minimap, blocksShots: d.blocksShots !== false,
    init(o) { if (o.left === undefined) o.left = d.start || (d.n ? d.n[0] : 1); o.dep = 0; },
    canTarget: o => !(o.dep > 0),
    interact: (o, at) => hooks.startGather(o, at),
    prompt() {
      if (hooks.lvl(d.skill) < d.req) return [d.name + ': ' + SKILLS.get(d.skill).name + ' ' + d.req + ' nodig', '#ff9a8a'];
      return '[E] ' + d.verb + ' (' + d.name + ')';
    }
  });
  return d;
}
/** Crafting station; also registers an object kind. Recipes attach via defRecipe({station}). */
export function defStation(d: Opt<StationDef, 'recipes'>): StationDef {
  need(d, ['id', 'name', 'verb'], 'defStation');
  const st = STATIONS.set(d.id, { recipes: [], ...d });
  defObject(d.id, { model: d.model || d.id, minimap: d.minimap || null, interact: () => hooks.openStation(d.id), prompt: () => '[E] ' + d.verb });
  return st;
}
export function defRecipe(d: RecipeDef): RecipeDef {
  need(d, ['id', 'station', 'name', 'skill', 'req', 'xp', 'in'], 'defRecipe');
  const st = STATIONS.get(d.station);
  const i = st.recipes.findIndex(r => r.id === d.id);
  if (i >= 0) st.recipes[i] = d; else st.recipes.push(d);
  return RECIPES.set(d.id, d);
}
export function defEnemy(d: Opt<EnemyDef, 'ai' | 'model' | 'respawn'>): EnemyDef {
  need(d, ['id', 'name', 'lvl', 'hp', 'dmg', 'r', 'speed', 'xp', 'aggro'], 'defEnemy');
  return ENEMIES.set(d.id, { ai: d.id, model: d.id, respawn: [18, 28], ...d });
}
/** Enemy behaviour; a bare function is the chase handler. */
export function defAI(id: string, d: Omit<AIDef, 'id'> | AIDef['chase']): AIDef {
  const def: AIDef = typeof d === 'function' ? { id, chase: d } : { ...d, id };
  AI[id] = def; return def;
}
export function defShot(d: Opt<ShotDef, 'model'>): ShotDef { need(d, ['id', 'speed', 'r', 'life', 'dmg'], 'defShot'); return SHOTS.set(d.id, { model: 'shot:' + d.id, ...d }); }
export function defNPC(d: Opt<NPCDef, 'model'>): NPCDef { need(d, ['id', 'name', 'region', 'x', 'y', 'idle'], 'defNPC'); return NPCS.set(d.id, { model: 'npc:' + d.id, ...d }); }
export function defQuest(d: Opt<QuestDef, 'pre'> & { rew?: Partial<QuestDef['rew']> }): QuestDef {
  need(d, ['id', 'giver', 'name', 'obj', 'intro', 'outro'], 'defQuest');
  return QUESTS.set(d.id, { ...d, pre: d.pre || [], rew: { ...(d.rew || {}), xp: (d.rew && d.rew.xp) || {} } });
}
export function defRegion(d: RegionDef): RegionDef {
  need(d, ['id', 'name'], 'defRegion');
  if (!d.layout) need(d, ['w', 'h', 'generate'], 'defRegion');
  return REGIONS.set(d.id, d);
}
export function defShop(d: ShopDef): ShopDef { need(d, ['id', 'name', 'stock'], 'defShop'); return SHOPS.set(d.id, d); }
/** 3D model; a bare function is the build function. */
export function defModel(id: string, d: Omit<ModelDef, 'id'> | ModelDef['build']): ModelDef {
  const def: ModelDef = typeof d === 'function' ? { id, build: d } : { ...d, id } as ModelDef;
  MODELS[id] = def; return def;
}
export function defTab(d: TabDef): TabDef {
  need(d, ['id', 'name', 'draw'], 'defTab');
  const i = TABS.findIndex(t => t.id === d.id);
  if (i >= 0) TABS[i] = d; else TABS.push(d);
  TABS.sort((a, b) => (a.order || 0) - (b.order || 0));
  return d;
}
export function defIcon(id: string, fn: (g: CanvasRenderingContext2D, it: ItemDef) => void) { ICONS[id] = fn; return fn; }
