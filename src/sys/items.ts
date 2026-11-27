/* System items (§5.1): runes (spell ammo), rune essence, lantern oil, buff potions and Sleutelring key items. */
import { defItem, defIcon } from '../registry';
import type { ItemDef } from '../types';
import { TAU } from '../core/util';

defIcon('rune', (g: CanvasRenderingContext2D, it: ItemDef) => { g.fillStyle = '#5a5560'; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill(); g.strokeStyle = it.color; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-5, 6); g.lineTo(0, -7); g.lineTo(5, 6); g.stroke(); });
defIcon('potion', (g: CanvasRenderingContext2D, it: ItemDef) => { g.fillStyle = '#d8e4ee'; g.fillRect(-3, -12, 6, 6); g.fillStyle = it.color; g.beginPath(); g.arc(0, 3, 9, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-5, -1, 3, 4); });
defIcon('key', (g: CanvasRenderingContext2D, it: ItemDef) => { g.strokeStyle = it.color; g.lineWidth = 3; g.beginPath(); g.arc(-6, 0, 5, 0, TAU); g.moveTo(-1, 0); g.lineTo(12, 0); g.moveTo(8, 0); g.lineTo(8, 5); g.stroke(); });
for (const [id, name, color, price] of [['rune_lucht', 'Luchtrune', '#dff4ff', 4], ['rune_aarde', 'Aarderune', '#8a6a3a', 5], ['rune_vuur', 'Vuurrune', '#ff7b1c', 6], ['rune_water', 'Waterrune', '#4aa8ff', 7], ['rune_leven', 'Levensrune', '#6fe07a', 15], ['rune_tijd', 'Tijdrune', '#f2d27c', 40]] as [string, string, string, number][])
  defItem({ id, name, icon: 'rune', color, price });
defItem({ id: 'runensteen', name: 'Runensteen', icon: 'ore', color: '#b8a8ff', price: 3 });
defItem({ id: 'flesje', name: 'Leeg flesje', icon: 'potion', color: '#cfe8ff', price: 4 });
defItem({ id: 'olie', name: 'Lampolie', icon: 'potion', color: '#ffb347', price: 8, oil: 25 });
defItem({ id: 'drank_heel', name: 'Genezingsdrank', icon: 'potion', color: '#e5484d', price: 30, heal: 25 });
defItem({ id: 'drank_grootheel', name: 'Grote genezing', icon: 'potion', color: '#ff2a5a', price: 120, heal: 60 });
defItem({ id: 'drank_licht', name: 'Lichtdrank', icon: 'potion', color: '#fff2a0', price: 45, buff: ['licht', 120] });
defItem({ id: 'drank_kracht', name: 'Krachtdrank', icon: 'potion', color: '#ff8a3d', price: 70, buff: ['kracht', 120] });
defItem({ id: 'drank_zout', name: 'Zoutdrank', icon: 'potion', color: '#4aa8ff', price: 60, buff: ['zout', 120] });
defItem({ id: 'drank_vorst', name: 'Vorstwering', icon: 'potion', color: '#cfe8ff', price: 90, buff: ['vorst', 120] });
for (const [id, name, color] of [['lantaarn', 'Lantaarn', '#ffb347'], ['vonk', 'De Vonk', '#ff8a3d'], ['ankerhaak', 'Ankerhaak', '#8a7a5a'], ['zonnespiegel', 'Zonnespiegel', '#fff2a0']])
  defItem({ id, name, icon: 'key', color, q: true });
