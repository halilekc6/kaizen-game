/* skills.ts — skills and gatherable resource nodes. */
import { defSkill, defResource } from '../registry';
for (const [id, name] of [['hout', 'Houthakken'], ['mijn', 'Mijnbouw'], ['vis', 'Vissen'], ['smid', 'Smeden'], ['kook', 'Koken'],
  ['aanval', 'Aanval'], ['boog', 'Boog'], ['magie', 'Magie'], ['def', 'Verdediging']]) defSkill({ id, name });

defResource({ id: 'tree', name: 'Boom', skill: 'hout', req: 1, item: 'hout', xp: 25, n: [3, 5], start: 3, resp: 14, verb: 'Hakken', tool: 'axe', model: 'tree', empty: 'De boom is omgehakt.', minimap: '#2f6f2f' });
defResource({ id: 'oak', name: 'Eik', skill: 'hout', req: 10, item: 'eik', xp: 60, n: [3, 5], start: 4, resp: 22, verb: 'Hakken', tool: 'axe', model: 'tree', empty: 'De boom is omgehakt.', minimap: '#1f4f24' });
defResource({ id: 'copper', name: 'Koperrots', skill: 'mijn', req: 1, item: 'koper', xp: 30, n: [2, 4], start: 3, resp: 16, verb: 'Mijnen', tool: 'pick', model: 'rock', empty: 'De rots is leeg.', minimap: '#d9853b' });
defResource({ id: 'iron', name: 'IJzerrots', skill: 'mijn', req: 10, item: 'ijzer', xp: 70, n: [2, 3], start: 2, resp: 26, verb: 'Mijnen', tool: 'pick', model: 'rock', empty: 'De rots is leeg.', minimap: '#9c4a3a' });
defResource({ id: 'fishS', name: 'Garnalenplek', skill: 'vis', req: 1, item: 'rgarnaal', xp: 20, n: null, verb: 'Vissen', tool: 'rod', model: 'fishspot', blocksShots: false, ripple: 0xe6f6ff, fish: 0xf08a5d });
defResource({ id: 'fishT', name: 'Forelplek', skill: 'vis', req: 10, item: 'rforel', xp: 55, n: null, verb: 'Vissen', tool: 'rod', model: 'fishspot', blocksShots: false, ripple: 0xffe6b0, fish: 0xc8ccd0 });
