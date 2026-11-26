/* regions.ts — ground types and region "dal" (the valley: village, forest, quarry, lake, ruins, throne court). */
import { defGround, defRegion, WORLD } from '../registry';
// Definition order fixes the numeric tile ids (grass 0, path 1, water 2, sand 3, rock 4, dark 5).
defGround({ id: 'grass', colors: [0x58803a, 0x6c8e42], speck: [0.08, 0x8a8a4a], minimap: '#4f7a36', edge: 'tree', scatter: { grass: 3, flowers: 0.16 } });
defGround({ id: 'path', colors: [0x8e7756, 0xa48c66], minimap: '#9a8462' });
defGround({ id: 'water', colors: [0x4a5a3e, 0x4a5a3e], minimap: '#2f6a95', liquid: true });
defGround({ id: 'sand', colors: [0xc4ac7e, 0xd4bf92], minimap: '#cbb689' });
defGround({ id: 'rock', colors: [0x75716a, 0x86827a], minimap: '#7a766f', edgeColors: [0x6e6a64, 0x7e7a72], scatter: { pebbles: 0.45, color: 0x8a867e } });
defGround({ id: 'dark', colors: [0x4b4650, 0x57525c], minimap: '#4a4450', scatter: { pebbles: 0.45, color: 0x5a5560 } });

WORLD.home = 'dal';   // new games start here
WORLD.title = 'dal';  // shown behind the title and class screens

const inVillage = (c: number, r: number) => c >= 29 && c <= 41 && r >= 18 && r <= 28;

defRegion({
  id: 'dal', name: 'Het Dal', w: 70, h: 48, seed: 20261111,
  spawn: [34.5, 24.5],
  respawn: { region: 'dal', at: [34.5, 24.5], text: 'Meester Sato heeft u opgelapt.' },
  title: { at: [35.5, 24.5] },
  ambience: { sky: 0xa8c8e4, fog: [40, 100], hemi: [0xdcecff, 0x5a5838, 0.75], sun: [0xffecd0, 2.3], exposure: 1.05, music: null },
  water: [{ x: 71, z: 79, w: 58, d: 34, sx: 29, sz: 17, color: 0x2c6688 }],
  entries: {},
  portals: [],
  workHint: 'Iemand in het dorp heeft werk',
  groundColors: (c, _r, g) => g === 'grass' && c < 19 ? [0x4a6c32, 0x5a7a36] : null,
  sparseGrass: inVillage,
  zoneAt(c, r, g) {
    if (inVillage(c, r)) return 'HET DORP';
    if (c >= 55 && c <= 66 && r >= 34 && r <= 45) return 'TROONZAAL VAN STILSTAND';
    if (g === 'rock') return 'DE GROEVE';
    if (g === 'dark') return 'DE RUÏNES';
    if (c < 19) return 'HET BOS';
    if (r >= 33 && c >= 24 && c <= 46) return 'HET MEER';
    return 'DE VELDEN';
  },
  generate(api) {
    const { R, G, rect, put, ground, obj, w: MW, h: MH } = api;
    rect(44, 2, 67, 15, (c, r) => { ground[r][c] = G.rock; });
    rect(48, 22, 67, 45, (c, r) => { ground[r][c] = G.dark; });
    rect(22, 32, 48, 46, (c, r) => {
      const d = Math.pow((c - 35) / 8, 2) + Math.pow((r - 39.5) / 4.2, 2);
      if (d < 1) ground[r][c] = G.water; else if (d < 1.5 && ground[r][c] === G.grass) ground[r][c] = G.sand;
    });
    const path = (c0: number, r0: number, c1: number, r1: number) => rect(c0, r0, c1, r1, (c, r) => { if (ground[r][c] !== G.water) ground[r][c] = G.path; });
    path(4, 23, 33, 24); path(35, 10, 36, 21); path(35, 10, 46, 11); path(35, 25, 36, 34); path(37, 23, 52, 24);
    rect(32, 21, 38, 25, (c, r) => { ground[r][c] = G.path; });
    const free = (c: number, r: number) => !obj[r][c] && ground[r][c] !== G.path && ground[r][c] !== G.water && !inVillage(c, r);
    rect(0, 0, MW - 1, MH - 1, (c, r) => { if (c < 2 || r < 2 || c >= MW - 2 || r >= MH - 2) put(c, r, 'edge'); });
    rect(2, 2, 27, 45, (c, r) => {
      if (!free(c, r) || ground[r][c] !== G.grass) return;
      if (R() < (c < 19 ? 0.17 : 0.05)) { const oak = c < 12 && R() < 0.6; put(c, r, oak ? 'oak' : 'tree'); }
    });
    rect(28, 2, 43, 17, (c, r) => { if (free(c, r) && ground[r][c] === G.grass && R() < 0.05) put(c, r, 'tree'); });
    rect(45, 3, 66, 14, (c, r) => {
      if (!free(c, r)) return;
      if (c <= 56) { if (R() < 0.11) put(c, r, 'copper'); } else if (c >= 58) { if (R() < 0.13) put(c, r, 'iron'); }
    });
    rect(49, 26, 66, 32, (c, r) => { if (free(c, r) && R() < 0.08) put(c, r, 'wall'); });
    rect(55, 34, 66, 45, (c, r) => { if (c === 55 || c === 66 || r === 34 || r === 45) put(c, r, 'wall', { court: true }); else obj[r][c] = null; });
    put(60, 34, 'gate', { flag: 'poort_troonzaal' }); put(61, 34, 'gate', { flag: 'poort_troonzaal' });
    api.building(30, 19, 3, 2, 0x8e3a30); api.building(38, 19, 3, 2, 0x4a5d78); api.building(29, 26, 3, 2, 0x6a7a34);
    put(38, 21, 'anvil'); put(40, 21, 'furnace'); put(33, 27, 'fire');
    const topW = (c: number) => { for (let r = 0; r < MH; r++) if (ground[r][c] === G.water) return r; return -1; };
    const botW = (c: number) => { for (let r = MH - 1; r >= 0; r--) if (ground[r][c] === G.water) return r; return -1; };
    const rightW = (r: number) => { for (let c = MW - 1; c >= 0; c--) if (ground[r][c] === G.water) return c; return -1; };
    for (const c of [31, 34, 38]) put(c, topW(c), 'fishS');
    for (const r of [38, 41]) put(rightW(r), r, 'fishT');
    put(33, botW(33), 'fishT');
    api.spawnArea('slime', 9, 19, 6, 27, 17); api.spawnArea('slime', 6, 19, 28, 26, 33);
    api.spawnArea('bat', 6, 58, 3, 66, 14);
    api.spawnArea('skel', 8, 49, 25, 66, 32);
    api.spawn('boss', 61, 40, { arena: [56, 35, 66, 45] });
  }
});
