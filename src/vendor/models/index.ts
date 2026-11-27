import * as core from './core';
import './humanoids';
import './creatures';
import './bosses';
import './enemies';
import './bosses2';
import './props_nature';
import './props_build';

export * from './core';
export { SKIN, TIER_NAMES, HERO_CLASSES } from './humanoids';
export type { HumanOptions, HeroOptions } from './humanoids';

/** Register every model with the game's registry: defModel(name, factory(opts) -> {root, update, parts}, meta). */
export function registerAll(defModel: (name: string, factory: (opts?: Record<string, any>) => core.KModel, meta: core.ModelMeta) => void) {
  for (const n of core.list()) defModel(n, (opts) => core.make(n, opts), core.meta(n));
}
export const KMODELS = { ...core, registerAll };
