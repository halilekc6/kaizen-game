import { describe, it, expect, beforeEach } from 'vitest';
import '../../src/data';
import '../../src/ai';
import { game } from '../../src/state';
import { XPT, levelFor } from '../../src/skills';
import { playerDamage, armourDamage } from '../../src/entities';
import { newState, migrate } from '../../src/save/save';
import { QUESTS, SHOPS, defShop } from '../../src/registry';
import { objProg, qAvail, qDone, questMark, startQuest, completeQuest, flag, setFlag, talk } from '../../src/quests';
import { encodePresence, decodePresence, flat, maxSeq } from '../../src/net/protocol';
import { LocalEconomy, BAG_SLOTS } from '../../src/econ/economy';
import { getRegion, resetWorld } from '../../src/world';
import { ui } from '../../src/ui/ui';
import type { Player } from '../../src/types';

const fakePlayer = () => ({ x: 0, y: 0, r: 12, hp: 10, action: null } as unknown as Player);
beforeEach(() => { game.S = newState('krijger'); game.P = fakePlayer(); ui.dlg = null; ui.win = null; });

describe('xp curve', () => {
  it('matches the RS-like table', () => {
    expect(XPT[2]).toBe(80); expect(XPT[3]).toBe(80 + 90);
    expect(levelFor(0)).toBe(1); expect(levelFor(79)).toBe(1); expect(levelFor(80)).toBe(2);
    expect(levelFor(XPT[10])).toBe(10); expect(levelFor(1e12)).toBe(99);
    for (let l = 2; l < 99; l++) expect(XPT[l + 1]).toBeGreaterThan(XPT[l]);
  });
});

describe('combat math', () => {
  it('player damage scales with level, tier and roll', () => {
    expect(playerDamage(5, 1, 1, 1)).toBe(5);
    expect(playerDamage(5, 11, 1.4, 1.1)).toBe(Math.round(5 * 1.6 * 1.4 * 1.1));
    expect(playerDamage(1, 1, 1, 0.1)).toBe(1);
  });
  it('armour never reduces below 1', () => { expect(armourDamage(10, 0.6)).toBe(6); expect(armourDamage(1, 0.6)).toBe(1); });
});

describe('quest engine', () => {
  const q1 = () => QUESTS.get('q1'), q2 = () => QUESTS.get('q2'), q3 = () => QUESTS.get('q3');
  it('availability follows prerequisites and markers', () => {
    expect(qAvail(q1())).toBe(true); expect(qAvail(q2())).toBe(false);
    expect(questMark('sato')).toBe('!'); expect(questMark('wout')).toBe('');
  });
  it('counters are snapshot-based', () => {
    game.S.cnt['get:hout'] = 7;           // gathered before accepting: does not count
    startQuest(q1());
    expect(objProg(q1(), q1().obj[0])).toBe(0);
    game.S.cnt['get:hout'] += 5;
    expect(qDone(q1())).toBe(true); expect(questMark('sato')).toBe('?');
  });
  it('rewards: xp, items, flags; gear objective is absolute', () => {
    startQuest(q1()); game.S.cnt['get:hout'] = 5; completeQuest(q1());
    expect(game.S.q.q1.s).toBe('done'); expect(game.S.xp.hout).toBe(60);
    startQuest(q3()); expect(qDone(q3())).toBe(false); game.S.gear.wep = 1; expect(qDone(q3())).toBe(true);
    const q6 = QUESTS.get('q6'); game.S.q.q6 = { s: 'active', snap: { 'kill:skel': 0 } }; game.S.cnt['kill:skel'] = 6; completeQuest(q6);
    expect(flag('poort_troonzaal')).toBe(true);
  });
  it('talk flow opens intro dialogue, accepting on end', () => {
    talk('sato'); expect(ui.dlg && ui.dlg.name).toBe('Meester Sato');
    ui.dlg!.onEnd!(); expect(game.S.q.q1.s).toBe('active');
  });
  it('flags set/clear', () => { setFlag('x', 3); expect(game.S.flags.x).toBe(3); setFlag('x', false); expect(flag('x')).toBe(false); });
});

describe('save migration', () => {
  it('v1 -> v2', () => {
    const v1 = { v: 1, cls: 2, xp: { hout: 100 }, inv: { hout: 3 }, wep: 1, arm: 2, style: 1, hp: 20, x: 100, y: 200, q: { q6: { s: 'done' } }, cnt: {}, deaths: 4, time: 50, won: false };
    const s = migrate(v1)!;
    expect(s.v).toBe(2); expect(s.cls).toBe('magier'); expect(s.gear).toEqual({ wep: 1, arm: 2 }); expect(s.region).toBe('dal');
    expect(s.flags.poort_troonzaal).toBe(true); expect(s.gold).toBe(0); expect(s.bank).toEqual({});
  });
  it('rejects junk and keeps valid v2', () => {
    expect(migrate(null)).toBeNull(); expect(migrate({ v: 99 })).toBeNull(); expect(migrate({ v: 2, cls: 'nope' })).toBeNull();
    const s = newState('boog'); expect(migrate(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
});

describe('net protocol', () => {
  const L = { classes: 3, styles: 3, tiers: 3, tools: 5, homeRegion: 'dal' };
  it('round-trips presence', () => {
    const enc = encodePresence({ rg: 'dal', nm: 'Jo', c: 1, x: 10.4, y: 20.6, face: 1.234, aim: -0.5, st: 2, w: 1, a: 0, hp: 9, mh: 30, dead: false, sw: 4, ac: 2, hits: flat([[1, 3, 5, 100]]), enemies: null, shots: null });
    const dec = decodePresence(JSON.parse(JSON.stringify(enc)), L)!;
    expect(dec).toMatchObject({ rg: 'dal', nm: 'Jo', c: 1, x: 10, y: 21, st: 2, w: 1, dead: false, ac: 2, hits: [1, 3, 5, 100] });
    expect(dec.face).toBeCloseTo(1.23); expect(maxSeq(dec.hits, 4)).toBe(1);
  });
  it('clamps and rejects bad input', () => {
    expect(decodePresence({ g: 0 }, L)).toBeNull(); expect(decodePresence([1], L)).toBeNull(); expect(decodePresence({ g: 1, x: 'a', y: 1 }, L)).toBeNull();
    const d = decodePresence({ g: 1, x: 1, y: 1, c: 99, st: -4, w: 7, nm: '<b>x</b>' }, L)!;
    expect([d.c, d.st, d.w, d.nm, d.rg]).toEqual([2, 0, 2, 'bxb', 'dal']);
    expect(encodePresence(null)).toEqual({ g: 0 });
  });
});

describe('economy', () => {
  it('bag holds 28 different items', () => {
    const ec = new LocalEconomy();
    for (let i = 0; i < BAG_SLOTS; i++) game.S.inv['x' + i] = 1;
    expect(ec.addItem('hout', 1, 'gather')).toBe(false);
    expect(ec.addItem('x3', 2, 'gather')).toBe(true); expect(game.S.inv.x3).toBe(3);
  });
  it('shop buy/sell and bank', () => {
    const ec = new LocalEconomy();
    if (!SHOPS.has('t')) defShop({ id: 't', name: 'T', stock: [{ item: 'garnaal', price: 10 }], buys: true });
    expect(ec.buy('t', 'garnaal')).toBe(false);
    game.S.gold = 25; expect(ec.buy('t', 'garnaal')).toBe(true); expect(game.S.gold).toBe(15); expect(game.S.inv.garnaal).toBe(1);
    expect(ec.sell('t', 'garnaal')).toBe(true); expect(game.S.gold).toBe(18); expect(game.S.inv.garnaal).toBeUndefined();
    game.S.inv.hout = 4; expect(ec.deposit('hout', 3)).toBe(true); expect(game.S.bank.hout).toBe(3);
    expect(ec.withdraw('hout', 5)).toBe(false); expect(ec.withdraw('hout', 3)).toBe(true); expect(game.S.inv.hout).toBe(4);
  });
});

describe('region "dal" generation', () => {
  it('is deterministic (seeded) with the known layout', () => {
    resetWorld(); const a = getRegion('dal'); resetWorld(); const b = getRegion('dal');
    const sig = (R: typeof a) => JSON.stringify([R.ground, R.obj.map(r => r.map(o => o && o.k)), R.spawns.map(s => [s.type, s.x, s.y])]);
    expect(sig(a)).toBe(sig(b));
    const kinds: Record<string, number> = {};
    for (const row of a.obj) for (const o of row) if (o) kinds[o.k] = (kinds[o.k] || 0) + 1;
    expect([a.w, a.h, a.spawns.length]).toEqual([70, 48, 30]);
    expect(kinds).toMatchSnapshot();
  });
});
