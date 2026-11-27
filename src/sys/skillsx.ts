/* Skills 10-12 (§5.4): Kruidenkunde, Runenmaken, Behendigheid + level-unlock tables (log "Nieuw:" on level-up,
   hasUnlock(id), tooltip in the skills tab), Behendigheid passive speed, agility shortcuts (objects that carry the
   player along a path for XP), rune altars (station helper), usable buff items, combat level. */
import { T, clamp } from '../core/util';
import { on } from '../core/events';
import { sfx } from '../core/audio';
import { game } from '../state';
import { ITEMS, SKILLS, defSkill, defStation, defRecipe, defObject } from '../registry';
import type { MapObj } from '../types';
import { lvl, addXP } from '../skills';
import { maxHP } from '../entities';
import { econ } from '../econ/economy';
import { log, ui, toast } from '../ui/ui';
import { defCondTerm, cmpArg, cmp } from './cond';
import { defSystem, mods } from './hooks';
import { sys, addBuff, buffLeft } from './state';
import { addOil } from './light';
import { SWIM_MULT } from './tide';

defSkill({ id: 'kruid', name: 'Kruidenkunde' });
defSkill({ id: 'runen', name: 'Runenmaken' });
defSkill({ id: 'behendig', name: 'Behendigheid' });
defCondTerm('lvl', arg => { const [id, op, n] = cmpArg(arg); return SKILLS.has(id) && cmp(lvl(id), op, n); });

export interface Unlock { lvl: number; text: string; id?: string }
export const UNLOCKS: Record<string, Unlock[]> = {};
/** Level-unlock table of a skill (shown on level-up and in the skills tab). id = name for hasUnlock(). */
export function defUnlocks(skill: string, list: Unlock[]) { UNLOCKS[skill] = list.slice().sort((a, b) => a.lvl - b.lvl); }
export function hasUnlock(id: string) { for (const s in UNLOCKS) for (const u of UNLOCKS[s]) if (u.id === id) return lvl(s) >= u.lvl; return false; }
export const nextUnlock = (skill: string) => (UNLOCKS[skill] || []).find(u => u.lvl > lvl(skill)) || null;
defCondTerm('unlock', hasUnlock);
on('level', (sk: string, L: number) => { for (const u of UNLOCKS[sk] || []) if (u.lvl === L) log('Nieuw (' + SKILLS.get(sk).name + ' ' + L + '): ' + u.text); });
ui.skillTip = (sk: string) => { const n = nextUnlock(sk); return n ? '. Op ' + n.lvl + ': ' + n.text : ''; };
/** Display-only combat level (§5.4). */
export const combatLevel = () => Math.floor((lvl('aanval') + lvl('boog') + lvl('magie')) / 3 * 0.5 + lvl('def') * 0.5);

// ---- design unlock tables (data; content may redefine) ----
defUnlocks('kruid', [{ lvl: 1, text: 'heelkruid, maanbloem, genezingsdrank' }, { lvl: 5, text: 'lichtdrank' }, { lvl: 8, text: 'lampolie' }, { lvl: 12, text: 'zeewier' }, { lvl: 15, text: 'krachtdrank' }, { lvl: 20, text: 'zoutdrank' }, { lvl: 26, text: 'ijsbloem, vorstwering' }, { lvl: 30, text: 'grote genezing' }, { lvl: 35, text: '15% kans op 2 dranken', id: 'kruid_dubbel' }]);
defUnlocks('runen', [{ lvl: 1, text: 'luchtrune' }, { lvl: 5, text: 'aarderune' }, { lvl: 10, text: 'vuurrune' }, { lvl: 15, text: 'waterrune' }, { lvl: 20, text: 'levensrune' }, { lvl: 25, text: 'x2 lucht/aarde', id: 'runen_x2_1' }, { lvl: 30, text: 'tijdrune' }, { lvl: 35, text: 'x2 vuur/water', id: 'runen_x2_2' }, { lvl: 40, text: 'x2 leven', id: 'runen_x2_3' }]);
defUnlocks('behendig', [{ lvl: 1, text: '+0,4% snelheid per level' }, { lvl: 5, text: 'boomstambrug' }, { lvl: 12, text: 'lianenzwaai' }, { lvl: 20, text: 'rotsklimmen' }, { lvl: 25, text: 'touwklimmen' }, { lvl: 30, text: 'ijsrichel' }, { lvl: 40, text: '-20% zwemvertraging', id: 'zwem' }]);
defUnlocks('magie', [{ lvl: 5, text: 'Windstoot' }, { lvl: 10, text: 'Heling (na q11)' }, { lvl: 12, text: 'Huiswaarts (na q8)' }, { lvl: 15, text: 'Lichtbol (na q9)' }, { lvl: 20, text: 'Vuurbal' }, { lvl: 22, text: 'Getijdenschild (na q16)' }, { lvl: 26, text: 'Bliksemketting' }, { lvl: 30, text: 'Trage Seconde (na q18)' }, { lvl: 35, text: 'Vonk van Kaizen' }, { lvl: 40, text: '-10% runenkost' }]);
defUnlocks('def', [{ lvl: 10, text: 'knockback -50%', id: 'def_kb' }, { lvl: 20, text: 'Standvastig: geen boss-knockback', id: 'def_stand' }, { lvl: 30, text: '-10% schade', id: 'def_10' }, { lvl: 40, text: '+1 HP/s buiten gevecht', id: 'def_regen' }]);

mods.speed.push(() => 1 + 0.004 * (lvl('behendig') - 1));
SWIM_MULT.push(() => hasUnlock('zwem') ? 1.2 : 1, () => buffLeft('zout') > 0 ? 2 : 1);
mods.dmgOut.push(() => buffLeft('kracht') > 0 ? 1.15 : 1);
mods.dmgIn.push(d => hasUnlock('def_10') ? d * 0.9 : d);
mods.hurt.push(() => { const P = game.P; if (hasUnlock('def_kb')) { P.kx *= 0.5; P.ky *= 0.5; } });
let regenT = 0;
defSystem({ id: 'skillsx', order: 50, update(dt) { const P = game.P; if (hasUnlock('def_regen') && P.combatT <= 0) { regenT += dt; if (regenT >= 1) { regenT = 0; P.hp = Math.min(maxHP(), P.hp + 1); } } else regenT = 0; } });

// ---- usable items: buffs and lantern oil ----
ui.useItem = (id: string) => {
  const it = ITEMS.get(id);
  if (!it.buff && !it.oil) return;
  if (!econ.removeItem(id, 1, 'use')) return;
  if (it.buff) { addBuff(it.buff[0], it.buff[1]); log(it.name + ': ' + it.buff[1] + ' s actief.'); }
  if (it.oil) { addOil(it.oil); log('Lantaarn bijgevuld.'); }
  sfx(500, 0.1, 'triangle', 0.04, 200);
};

// ---- rune altars ----
/** Rune altar = station with one recipe: runensteen -> rune (x2 from `doubleAt` Runenmaken). */
export function defRuneAltar(id: string, d: { name: string; rune: string; req: number; xp: number; doubleAt?: number; stone?: string; model?: string }) {
  defStation({ id, name: d.name, verb: 'Runen maken', model: d.model || 'altar', sfx: [880, 0.12, 'sine', 0.05, 300] });
  defRecipe({ id: id + '_1', station: id, name: ITEMS.has(d.rune) ? ITEMS.get(d.rune).name : d.rune, skill: 'runen', req: d.req, xp: d.xp, in: { [d.stone || 'runensteen']: 1 }, out: { [d.rune]: 1 } });
  if (d.doubleAt) defRecipe({ id: id + '_2', station: id, name: (ITEMS.has(d.rune) ? ITEMS.get(d.rune).name : d.rune) + ' x2', skill: 'runen', req: d.doubleAt, xp: d.xp, in: { [d.stone || 'runensteen']: 1 }, out: { [d.rune]: 2 } });
}

// ---- agility shortcuts ----
/** Shortcut object: {req, to:[c,r] (tile), xp, dur (s), path?: [[c,r],...], name}. First use gives 5x XP. */
let carry: { o: MapObj; pts: [number, number][]; t: number; dur: number } | null = null;
defObject('shortcut', {
  model: 'shortcut', minimap: '#c9a54a',
  interact(o) {
    if (lvl('behendig') < (o.req || 1)) { log('Ge hebt Behendigheid ' + (o.req || 1) + ' nodig.'); sfx(120, 0.1, 'square', 0.03); return; }
    const P = game.P, pts: [number, number][] = [[P.x, P.y], ...((o.path || []) as [number, number][]).map(([c, r]) => [(c + 0.5) * T, (r + 0.5) * T] as [number, number]), [(o.to[0] + 0.5) * T, (o.to[1] + 0.5) * T]];
    carry = { o, pts, t: 0, dur: o.dur || 1.2 };
  },
  prompt: o => lvl('behendig') < (o.req || 1) ? ['Behendigheid ' + (o.req || 1) + ' nodig', '#ff9a8a'] : '[E] ' + (o.name || 'Doorsteek')
});
mods.solid.push((_c, _r, _f, who) => carry && who === 'player' ? false : null);
mods.noAttack.push(() => carry ? '...' : null);
defSystem({
  id: 'shortcut', order: 5,
  always(dt) {
    if (!carry) return;
    const P = game.P, k = clamp((carry.t += dt) / carry.dur, 0, 1), n = carry.pts.length - 1, f = k * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
    const a = carry.pts[i], b = carry.pts[i + 1]; P.x = a[0] + (b[0] - a[0]) * u; P.y = a[1] + (b[1] - a[1]) * u; P.kx = P.ky = 0; P.inv = Math.max(P.inv, 0.2);
    if (k >= 1) {
      const o = carry.o, key = game.R.id + '/' + o.c + ',' + o.r, s = sys(), first = !s.sc[key];
      s.sc[key] = 1; addXP('behendig', (o.xp || 30) * (first ? 5 : 1)); if (first) toast('NIEUWE DOORSTEEK', 2);
      carry = null;
    }
  }
});
on('region:enter', () => { carry = null; });
