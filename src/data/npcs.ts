/* npcs.ts — NPCs. Placed on their tile after the region generator runs; keep that tile free. */
import { defNPC } from '../registry';
defNPC({ id: 'sato', name: 'Meester Sato', region: 'dal', x: 35, y: 22, idle: 'Elke dag een klein beetje beter, Kaizen. Meer is het niet.' });
defNPC({ id: 'greta', name: 'Smid Greta', region: 'dal', x: 39, y: 22, idle: 'Zonder erts geen staven, zonder staven geen wapens.' });
defNPC({ id: 'wout', name: 'Visser Wout', region: 'dal', x: 37, y: 27, idle: 'De forel bijt pas als ge genoeg geduld hebt.' });
