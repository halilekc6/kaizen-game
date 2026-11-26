/* enemies.ts — enemy types and enemy projectiles. Behaviours live in entities.ts (defAI), models in models.ts. */
import { defEnemy, defShot } from '../registry';
defEnemy({ id: 'slime', name: 'Slijm', lvl: 2, hp: 12, dmg: [1, 3], r: 15, speed: 60, xp: 18, aggro: 170, drop: ['slijm', 0.5], respawn: [18, 28], fx: { color: '#5fd06b' } });
defEnemy({ id: 'bat', name: 'Vleermuis', lvl: 6, hp: 16, dmg: [2, 4], r: 11, speed: 135, xp: 28, aggro: 230, fly: true, respawn: [45, 60], top: 2.1, fx: { color: '#7a5aa0', h: 1.6 } });
defEnemy({ id: 'skel', name: 'Skelet', lvl: 12, hp: 40, dmg: [4, 7], r: 14, speed: 80, xp: 60, aggro: 260, drop: ['bot', 0.6], respawn: [18, 28], top: 2.3, fx: { color: '#e8e4d4' } });
defEnemy({ id: 'boss', name: 'Koning Stilstand', lvl: 30, hp: 700, dmg: [7, 11], r: 46, speed: 60, xp: 1500, aggro: 400, fly: true, boss: true, heavy: true, respawn: [90, 90], top: 4.7,
  fx: { color: '#5fd06b', n: 70, speed: 320 }, killBanner: 'STILSTAND IS GEVALLEN', killLog: 'Ga terug naar Meester Sato.' });

defShot({ id: 'bone', speed: 230, r: 6, life: 3, dmg: [3, 6], h: 1.15, spin: 14 });
defShot({ id: 'goo', speed: 185, r: 7, life: 4, dmg: [5, 8], h: 0.9 });
