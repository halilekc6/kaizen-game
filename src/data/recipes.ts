/* recipes.ts — crafting stations and their recipes (menu order = definition order). */
import { defStation, defRecipe } from '../registry';
defStation({ id: 'furnace', name: 'OVEN', verb: 'Smelten', sfx: [820, 0.08, 'square', 0.04, -300] });
defStation({ id: 'anvil', name: 'AAMBEELD', verb: 'Smeden', sfx: [820, 0.08, 'square', 0.04, -300] });
defStation({ id: 'fire', name: 'KAMPVUUR', verb: 'Koken' });

defRecipe({ id: 'bstaaf', station: 'furnace', name: 'Bronzen staaf', skill: 'smid', req: 1, xp: 30, in: { koper: 2 }, out: { bstaaf: 1 } });
defRecipe({ id: 'istaaf', station: 'furnace', name: 'IJzeren staaf', skill: 'smid', req: 10, xp: 70, in: { ijzer: 2 }, out: { istaaf: 1 } });

defRecipe({ id: 'w1', station: 'anvil', name: 'Bronzen wapens', skill: 'smid', req: 2, xp: 100, in: { bstaaf: 3, hout: 2 }, gear: ['wep', 1] });
defRecipe({ id: 'a1', station: 'anvil', name: 'Bronzen harnas', skill: 'smid', req: 4, xp: 120, in: { bstaaf: 4, slijm: 3 }, gear: ['arm', 1] });
defRecipe({ id: 'w2', station: 'anvil', name: 'IJzeren wapens', skill: 'smid', req: 12, xp: 300, in: { istaaf: 4, eik: 3 }, gear: ['wep', 2] });
defRecipe({ id: 'a2', station: 'anvil', name: 'IJzeren harnas', skill: 'smid', req: 15, xp: 400, in: { istaaf: 6, bot: 4 }, gear: ['arm', 2] });

defRecipe({ id: 'garnaal', station: 'fire', name: 'Garnaal koken', skill: 'kook', req: 1, xp: 25, in: { rgarnaal: 1 }, out: { garnaal: 1 }, burn: true });
defRecipe({ id: 'forel', station: 'fire', name: 'Forel koken', skill: 'kook', req: 10, xp: 60, in: { rforel: 1 }, out: { forel: 1 }, burn: true });
