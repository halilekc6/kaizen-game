/* Engine systems (src/sys) in Node: dungeon objects + signals, shops/bank, spells, bosses, quests extras,
   tide, freeze, light. Uses a tiny test region and drives the systems directly. */
import { describe, it, expect, beforeEach } from 'vitest';
import '../../src/data';
import '../../src/ai';
import '../../src/sys';
import { game } from '../../src/state';
import { emit } from '../../src/core/events';
import { T } from '../../src/core/util';
import { newState } from '../../src/save/save';
import { defRegion, defShop, defQuest, defNPC, defEnemy, SHOPS, ENEMIES, OBJECTS, AI } from '../../src/registry';
import { getRegion, resetWorld, capture, tileSolid } from '../../src/world';
import { makePlayer, spawnEnemies, damageEnemy, count } from '../../src/entities';
import { startQuest, objProg, qDone, dialog, talk } from '../../src/quests';
import { ui } from '../../src/ui/ui';
import { runSystems } from '../../src/sys/hooks';
import { sys, regionSys } from '../../src/sys/state';
import { sig, act, oid } from '../../src/sys/dungeon';
import { clock } from '../../src/sys/clock';
import { shopBuy, shopSell, shopPrice, bankAll } from '../../src/sys/shopui';
import { cast, cdLeft } from '../../src/sys/spells';
import { defBoss } from '../../src/sys/boss';
import { activeDecals } from '../../src/sys/visual';
import { addClue, defClue, defCollection, startEscort, escort, defEnding, playEnding } from '../../src/sys/story';
import { tideLevel, isFlooded } from '../../src/sys/tide';
import { thawedAt } from '../../src/sys/freeze';
import { isLit } from '../../src/sys/light';
import { cond } from '../../src/sys/cond';

defRegion({
  id: 'utest', name: 'Unit', fill: 'dark', layout: [
    '##########',
    '#.B..p...#',
    '#........#',
    '#.D.K.t12#',
    '#..c..W..#',
    '##########'],
  legend: {
    '#': { g: 'dark', o: 'wall' }, '.': 'dark',
    B: { g: 'dark', o: 'block' }, p: { g: 'dark', o: 'plate', p: { sig: 'plaat' } },
    D: { g: 'dark', o: 'door', p: { when: 'sig:plaat' } }, K: { g: 'dark', o: 'door', p: { lock: 'key' } },
    t: { g: 'dark', o: 'torch', p: { group: 'vuur', order: 1 } }, '1': { g: 'dark', o: 'torch', p: { group: 'vuur', order: 2 } },
    '2': { g: 'dark', o: 'torch', p: { group: 'vuur', order: 3 } },
    c: { g: 'dark', o: 'chest', p: { items: { hout: 2 }, key: 1 } }, W: { g: 'dark', o: 'waterfall' }
  },
  spawn: [1.5, 2.5],
  dark: { radius: 3 }, freeze: { radius: 2.5, source: 'true' },
  tide: { heights: ['', '', '', '', '', ''].map((_, r) => r === 2 ? '9111111119' : '9999999999'), table: [[0, 0], [10, 2]] }
});
const step = (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) { runSystems('always', dt); runSystems('update', dt); } };
function enter() { resetWorld(); game.R = getRegion('utest'); spawnEnemies(); emit('region:enter', 'utest'); }
beforeEach(() => {
  game.S = newState('krijger'); game.P = makePlayer(); game.state = 'play'; game.time = 100; ui.dlg = null; ui.win = null;
  enter(); game.P.x = 1.5 * T; game.P.y = 2.5 * T;
});

describe('dungeon objects', () => {
  it('block push slides one tile, presses the plate signal, opens the when-door, persists by id', () => {
    const b = game.R.obj[1][2]!; expect(b.k).toBe('block');
    for (let i = 0; i < 3; i++) act(b, 'push', [1, 0]);
    expect(b.c).toBe(5); expect(game.R.obj[1][5]).toBe(b);
    step(2); expect(sig('plaat')).toBe(true);
    expect(tileSolid(2, 3, false)).toBe(false); // door D opened by signal
    capture(game.R); expect(regionSys('utest').o[oid(b)]).toEqual({ c: 5, r: 1 });
    resetWorld(); const R2 = getRegion('utest'); expect(R2.obj[1][5]!.k).toBe('block'); expect(R2.obj[1][2]).toBe(null);
  });
  it('key chest gives shared key, key door consumes it', () => {
    const ch = game.R.obj[4][3]!, d = game.R.obj[3][4]!;
    expect(tileSolid(4, 3, false)).toBe(true);
    game.P.x = 3.5 * T; game.P.y = 3.5 * T;
    OBJECTS.get('chest').interact!(ch, { c: 3, r: 4 });
    expect(game.S.inv.hout).toBe(2); expect(regionSys('utest').keys).toBe(1);
    OBJECTS.get('chest').interact!(ch, { c: 3, r: 4 }); expect(game.S.inv.hout).toBe(2); // instanced: once per player
    OBJECTS.get('door').interact!(d, { c: 4, r: 3 }); expect(d.open).toBe(true); expect(regionSys('utest').keys).toBe(0);
  });
  it('ordered torches reset on wrong order and signal the group when complete', () => {
    const t1 = game.R.obj[3][6]!, t2 = game.R.obj[3][7]!, t3 = game.R.obj[3][8]!;
    act(t2, 'light'); expect(t2.lit).toBeFalsy();
    act(t1, 'light'); act(t2, 'light'); expect(sig('vuur')).toBe(false); act(t3, 'light');
    expect(sig('vuur')).toBe(true); expect(isLit(6.5 * T, 3.5 * T)).toBe(true);
  });
  it('lever with sig + timer turns off again', () => {
    const R = game.R; R.obj[2][3] = { k: 'lever', c: 3, r: 2, sig: 'hendel', timer: 1, on: false } as any; emit('region:enter', 'utest');
    act(R.obj[2][3]!, 'toggle'); expect(sig('hendel')).toBe(true); step(40); expect(sig('hendel')).toBe(false);
  });
});

describe('shops and bank', () => {
  beforeEach(() => { defShop({ id: 'ut', name: 'UT', stock: [{ item: 'olie', price: 8 }], buys: ['hout'], mods: [{ when: 'boos', mult: 1.25 }], hours: [8, 19], sellMult: 0.4 }); game.S.gold = 100; });
  it('buys with modifiers, sells by rule', () => {
    expect(shopBuy('ut', 'olie')).toBe(true); expect(game.S.gold).toBe(92);
    game.S.flags.boos = true; expect(shopPrice(SHOPS.get('ut'), 8)).toBe(10); shopBuy('ut', 'olie'); expect(game.S.gold).toBe(82);
    game.S.inv.hout = 1; expect(shopSell('ut', 'olie')).toBe(false); expect(shopSell('ut', 'hout')).toBe(true); expect(game.S.gold).toBe(82 + 1);
  });
  it('closed shop shows a line instead of the window', () => { clock.set(22); ui.openShop('ut'); expect(ui.win).toBe(null); expect(ui.dlg).not.toBe(null); });
  it('bank all keeps food and quest items', () => { game.S.inv = { hout: 3, garnaal: 2, lantaarn: 1 }; bankAll(); expect(game.S.bank.hout).toBe(3); expect(game.S.inv.garnaal).toBe(2); expect(game.S.inv.lantaarn).toBe(1); });
});

describe('spells', () => {
  it('costs runes, sets cooldown, needs level', () => {
    expect(cast('windstoot')).toBe(false);
    game.S.xp.magie = 1e6; game.S.inv.rune_lucht = 2;
    expect(cast('windstoot')).toBe(true); expect(cdLeft('windstoot')).toBeGreaterThan(3);
    expect(cast('windstoot')).toBe(false);
  });
  it('heling needs its quest unless unlocked by a reward', () => { game.S.xp.magie = 1e6; game.S.inv.rune_leven = 1; game.S.inv.rune_water = 1; expect(cast('heling')).toBe(false); emit('unlock:spell', 'heling'); expect(cast('heling')).toBe(true); });
});

describe('boss framework', () => {
  it('phases by hp, telegraphs, hits the player in the shape', () => {
    defEnemy({ id: 'utboss', name: 'UT', lvl: 1, hp: 100, dmg: [1, 1], r: 20, speed: 0, xp: 1, aggro: 999 });
    defBoss('utboss', { phases: [{ hpBelow: 1, name: 'een', attacks: ['slam'] }, { hpBelow: 0.5, name: 'twee', attacks: ['slam'] }], attacks: { slam: { tele: { shape: 'circle', r: 1, dur: 0.5 }, dmg: [5, 5], recover: 0.2 } } });
    expect(ENEMIES.get('utboss').phaseMarks).toEqual([0.5]);
    game.R.spawns.push({ type: 'utboss', x: 4 * T, y: 2 * T }); spawnEnemies();
    const e = game.enemies.find(x => x.type === 'utboss')!; e.mode = 'chase'; e.B = null;
    const ai = AI.utboss, c = () => ({ dt: 0.1, tg: game.P, d: 10, a: 0, def: e.def, vx: 0, vy: 0 });
    game.P.x = 4 * T; game.P.y = 2 * T; game.P.inv = 0; const hp0 = game.P.hp;
    for (let i = 0; i < 20; i++) { ai.chase(e, c()); step(1, 0.1); }
    expect(e.phaseName).toBe('een'); expect(game.P.hp).toBeLessThan(hp0);
    e.hp = 40; ai.chase(e, c()); expect(e.phaseName).toBe('twee');
    expect(activeDecals()).toBeLessThanOrEqual(24);
  });
});

describe('quest extras', () => {
  beforeEach(() => { defNPC({ id: 'utn', name: 'UTN', region: 'nowhere', x: 0, y: 0, idle: 'hoi' }); });
  it('clues, collections, cond objectives, auto turn-in', () => {
    defClue({ id: 'c1', name: 'Voetspoor', text: 'x', group: 'moord' }); defCollection('set1', ['hout', 'eik']);
    const q = defQuest({ id: 'utq', giver: 'utn', name: 'UTQ', turnin: 'auto', obj: [{ k: 'clue:#moord', n: 1, l: 'a' }, { k: 'collect:set1', n: 2, l: 'b' }, { k: 'cond:item:hout>=1', n: 1, l: 'c' }], intro: [], outro: [], rew: { xp: {} } });
    startQuest(q); expect(qDone(q)).toBe(false);
    addClue('c1'); game.S.inv.hout = 1; game.S.bank.eik = 1; expect(qDone(q)).toBe(true);
    step(10); expect(game.S.q.utq.s).toBe('done');
  });
  it('timed objective resets, windowed objective only counts in its window, if hides', () => {
    const q = defQuest({ id: 'utt', giver: 'utn', name: 'T', obj: [{ k: 'kill:slime', n: 2, l: 'k', t: 5 }, { k: 'get:hout', n: 1, l: 'h', when: 'phase:nacht' }, { k: 'flag:nooit', n: 1, l: 'x', if: 'nooit_actief' }], intro: [], outro: [], rew: { xp: {} } });
    startQuest(q);
    count('kill:slime'); expect(objProg(q, q.obj[0])).toBe(1);
    step(10); game.S.time += 10; step(10); expect(objProg(q, q.obj[0])).toBe(0);
    clock.set(12); count('get:hout'); expect(objProg(q, q.obj[1])).toBe(0); clock.set(23); count('get:hout'); expect(objProg(q, q.obj[1])).toBe(1);
    count('kill:slime'); count('kill:slime'); expect(qDone(q)).toBe(true);
  });
  it('dialogue lines and choices honour if/req', () => {
    game.S.flags.a = 1;
    dialog('X', ['een', { text: 'twee', if: 'b' }, { text: 'kies', choices: [{ text: 'ok', req: 'b' }, { text: 'ja', if: 'a' }] }]);
    expect(ui.dlg.lines.length).toBe(2);
  });
  it('escort arrives and counts', () => {
    startEscort({ npc: 'utn', to: { region: 'utest', x: 1, y: 2, r: 2 } }); expect(escort()).not.toBe(null);
    step(5); expect(escort()).toBe(null); expect(game.S.cnt['escort:utn@utest/1,2']).toBe(1);
  });
  it('ending plays its cards by condition and sets flags', () => {
    defEnding({ id: 'e1', title: 'EINDE', flags: { einde: 'vonk_terug' }, cards: [{ text: 'a' }, { when: 'nope', text: 'b' }, { text: 'c' }] });
    playEnding('e1'); expect(game.state).toBe('win'); expect(game.S.flags.einde).toBe('vonk_terug');
    expect(ui.winClick()).toBe(true); expect(ui.winClick()).toBe(true); expect(ui.winClick()).toBe(false);
    expect(cond('ending:e1')).toBe(true);
  });
  it('talk to a shop npc at night: closed line', () => {
    defShop({ id: 'nacht', name: 'N', stock: [], hours: [8, 18] }); defNPC({ id: 'utshop', name: 'S', region: 'nowhere', x: 0, y: 0, idle: 'hoi', shop: 'nacht' });
    clock.set(23); talk('utshop'); const f = ui.dlg.onEnd; ui.dlg = null; f(); expect(ui.win).toBe(null); expect(String(ui.dlg.lines[0])).toContain('toe');
  });
});

describe('region mechanics', () => {
  it('tide floods tiles from the table; enemies cannot enter, player swims', () => {
    clock.set(9); step(20); expect(tideLevel()).toBe(0); expect(isFlooded(3, 2)).toBe(false);
    clock.set(11); step(20); expect(tideLevel()).toBe(2); expect(isFlooded(3, 2)).toBe(true);
    expect(tileSolid(3, 2, false)).toBe(true);
  });
  it('freeze: waterfall frozen outside the thaw radius is walkable, thawed near the player', () => {
    const wf = game.R.obj[4][6]!; game.P.x = 1.5 * T; game.P.y = 1.5 * T; game.time += 5; step(3);
    expect(wf.frozen).toBe(true); expect(tileSolid(6, 4, false)).toBe(false);
    game.P.x = 6.5 * T; game.P.y = 3.5 * T; step(1); expect(thawedAt(6.5 * T, 4.5 * T)).toBe(true); expect(wf.frozen).toBe(false);
  });
  it('needsLight enemies are immune in the dark', () => {
    defEnemy({ id: 'utschim', name: 'S', lvl: 1, hp: 50, dmg: [1, 1], r: 10, speed: 0, xp: 1, aggro: 1, needsLight: true, noFreeze: true });
    game.R.spawns.push({ type: 'utschim', x: 8.5 * T, y: 1.5 * T }); spawnEnemies(); sys().lantern = false;
    const e = game.enemies.find(x => x.type === 'utschim')!; damageEnemy(e, 10, 0, 0); expect(e.hp).toBe(50);
  });
});
