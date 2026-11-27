import { describe, it, expect, beforeEach, vi } from 'vitest';
import '../../src/data';
import { game } from '../../src/state';
import { newState } from '../../src/save/save';
import { defShop } from '../../src/registry';
import { CloudSync, CloudStore, pickNewer, type Backup } from '../../src/save/cloud';
import { SupabaseEconomy } from '../../src/econ/supabase';
import { SupabaseTransport, HybridTransport, splitPresence } from '../../src/net/supabase';
import { SupabaseAuth, redirectUrl, validEmail } from '../../src/auth/supabase';
import { slotTable } from '../../src/ui/account';
import { errCode } from '../../src/backend/client';
import type { Transport, TransportEvent } from '../../src/net/transport';
import type { SaveState } from '../../src/types';

const manual = () => { const q: (() => void)[] = []; return { q, sched: (f: () => void) => { q.push(f); return 0 as unknown as ReturnType<typeof setTimeout>; } }; };

describe('auth helpers', () => {
  it('redirects to the current page without query/hash', () => {
    expect(redirectUrl({ origin: 'https://halilekc6.github.io', pathname: '/kaizen-game/' })).toBe('https://halilekc6.github.io/kaizen-game/');
    expect(validEmail('a@b.be')).toBe(true); expect(validEmail('nope')).toBe(false);
  });
  it('signInWithOtp gets emailRedirectTo and display name', async () => {
    const otp = vi.fn(async () => ({ error: null }));
    const a = new SupabaseAuth({ auth: { signInWithOtp: otp } } as any, { origin: 'http://localhost:5173', pathname: '/' });
    expect((await a.signInWithEmail(' x@y.be ', 'Kaizen')).ok).toBe(true);
    expect(otp).toHaveBeenCalledWith({ email: 'x@y.be', options: { emailRedirectTo: 'http://localhost:5173/', shouldCreateUser: true, data: { display_name: 'Kaizen' } } });
    expect((await a.signInWithEmail('bad')).ok).toBe(false);
  });
  it('maps errors to codes', () => {
    expect(errCode({ message: 'name_taken' })).toBe('name_taken');
    expect(errCode({ message: 'TypeError: Failed to fetch' })).toBe('offline');
  });
  it('slot table', () => {
    const t = slotTable([{ id: 'a', slot: 3, name: 'X', class: 'boog', total_level: 9 }]);
    expect(t[0]).toBeNull(); expect(t[2]!.id).toBe('a');
  });
});

describe('CloudSync', () => {
  let S: SaveState; let calls: any[]; let reply: (args: any) => any; let m: ReturnType<typeof manual>; let sync: CloudSync;
  beforeEach(() => {
    S = newState('krijger'); calls = []; m = manual();
    reply = () => ({ ok: true, results: [], state: { gold: 0, bank: {} } });
    sync = new CloudSync(async (fn, args) => { calls.push({ fn, args: JSON.parse(JSON.stringify(args)) }); return reply(args); }, () => S, () => 0, m.sched);
    sync.reset('c1');
  });
  it('sends the pre-op snapshot first, then ops; a later save goes in the next batch', async () => {
    S.inv.hout = 3;
    sync.queueOp({ op: { t: 'deposit', item: 'hout', n: 2 }, gold: 0, bank: ['hout', 2] }, S);
    S.inv.hout = 1; sync.queueSave(S);
    reply = () => ({ ok: true, results: [{ id: 1, ok: true }], state: { gold: 7, bank: { hout: 2 } } });
    await sync.flush();
    expect(calls[0].fn).toBe('econ_batch');
    expect(calls[0].args.p_save.inv.hout).toBe(3);
    expect(calls[0].args.p_ops).toEqual([{ t: 'deposit', item: 'hout', n: 2, id: 1 }]);
    expect(S.gold).toBe(7); expect(S.bank).toEqual({ hout: 2 });
    await sync.flush();
    expect(calls[1].args.p_save.inv.hout).toBe(1); expect(calls[1].args.p_ops).toEqual([]);
    expect(sync.pending()).toBe(0);
  });
  it('reconciles gold with unsent local deltas and undoes failed ops', async () => {
    const undo = vi.fn(), fail = vi.fn();
    sync.queueOp({ op: { t: 'spend', reason: 'use', n: 5 }, gold: -5, undo, onFail: fail }, null);
    reply = () => { sync.queueOp({ op: { t: 'grant', reason: 'loot', n: 3 }, gold: 3 }, null); return { ok: true, results: [{ id: 1, ok: false, error: 'not_enough_gold' }], state: { gold: 10, bank: {} } }; };
    await sync.flush();
    expect(undo).toHaveBeenCalled(); expect(fail).toHaveBeenCalledWith('not_enough_gold');
    expect(S.gold).toBe(13);
  });
  it('keeps everything queued when offline and retries', async () => {
    sync.queueSave(S); sync.queueOp({ op: { t: 'death' }, gold: 0 }, null);
    reply = () => { throw { message: 'offline' }; };
    await sync.flush();
    expect(sync.online).toBe(false); expect(sync.pending()).toBe(2);
    reply = () => ({ ok: true, results: [], state: { gold: 0, bank: {} } });
    await sync.flush();
    expect(calls[1].args.p_save).toBeTruthy(); expect(calls[1].args.p_ops.length).toBe(1); expect(sync.online).toBe(true);
  });
});

describe('CloudStore', () => {
  const mem = (): Backup & { m: Record<string, SaveState> } => { const m: Record<string, SaveState> = {}; return { m, get: id => m[id] || null, set: (id, s) => { m[id] = JSON.parse(JSON.stringify(s)); }, del: id => { delete m[id]; } }; };
  it('falls back to the local backup offline and prefers the newer save', async () => {
    const b = mem(), s1 = newState('boog'); s1.time = 50; b.set('c', s1);
    const off = new CloudStore(new CloudSync(async () => ({}), () => null), 'c', async () => { throw { message: 'offline' }; }, b);
    expect((await off.load() as SaveState).time).toBe(50);
    const srv = newState('boog'); srv.time = 10; srv.gold = 99;
    const on = new CloudStore(new CloudSync(async () => ({}), () => null), 'c', async () => ({ save: srv }), b);
    const got = await on.load() as SaveState;
    expect(got.time).toBe(50); expect(got.gold).toBe(99);
    expect(pickNewer(null, null)).toBeNull();
  });
});

describe('SupabaseEconomy', () => {
  it('queues server ops for gold/shop/bank, item gathering stays local', () => {
    game.S = newState('krijger');
    const ops: any[] = []; const sync = { queueOp: (p: any, pre: any) => ops.push({ ...p.op, pre: pre && pre.inv.hout, gold: p.gold }) } as unknown as CloudSync;
    defShop({ id: 'tshop', name: 'T', stock: [{ item: 'eik', price: 10 }], buys: true });
    const e = new SupabaseEconomy(sync);
    e.addItem('hout', 3, 'gather'); expect(ops.length).toBe(0);
    e.addGold(40, 'loot');
    expect(e.buy('tshop', 'eik')).toBe(true);
    expect(e.deposit('hout', 2)).toBe(true);
    e.spendGold(1, 'death');
    expect(ops.map(o => o.t)).toEqual(['grant', 'buy', 'deposit', 'death']);
    expect(ops[0]).toMatchObject({ reason: 'loot', n: 40, gold: 40 });
    expect(ops[1].gold).toBe(-10);
    expect(ops[2].pre).toBe(3);
    expect(game.S.gold).toBe(29); expect(game.S.bank.hout).toBe(2);
  });
});

function fakeSb() {
  const h: Record<string, (x: any) => void> = {}; let subCb: (s: string) => void = () => {};
  const ch: any = { tracked: [] as any[], sent: [] as any[], state: {} as any,
    on(type: string, f: { event: string }, cb: (x: any) => void) { h[type + ':' + f.event] = cb; return ch; },
    subscribe(cb: (s: string) => void) { subCb = cb; return ch; },
    track: async (b: any) => { ch.tracked.push(b); }, untrack: async () => {}, send: async (m: any) => { ch.sent.push(m); }, presenceState: () => ch.state };
  const sb: any = { channels: [] as any[], rpcs: [] as any[],
    rpc: async (fn: string, a: any) => { sb.rpcs.push([fn, a]); return fn === 'join_coop_room' && a.p_code === 'NOPE' ? { data: null, error: { message: 'room_not_found' } } : { data: { code: 'ABCD', topic: 'coop:uuid' }, error: null }; },
    realtime: { setAuth: async () => {} },
    channel: (t: string, o: any) => { sb.channels.push([t, o]); return ch; }, removeChannel: async () => {} };
  return { sb, ch, h, sub: (s: string) => subCb(s) };
}
const tick = () => new Promise(r => setTimeout(r, 0));

describe('SupabaseTransport', () => {
  it('hosts via RPC, splits presence/broadcast and merges peers', async () => {
    const f = fakeSb(); let now = 1000;
    const t = new SupabaseTransport(async () => f.sb, () => now); const evs: TransportEvent[] = []; t.onEvent(e => evs.push(e));
    t.connect('----', { hosting: true }); await tick(); await tick();
    expect(f.sb.rpcs[0][0]).toBe('create_coop_room');
    expect(f.sb.channels[0][0]).toBe('coop:uuid'); expect(f.sb.channels[0][1].config.private).toBe(true);
    f.sub('SUBSCRIBED');
    expect(t.connected()).toBe(true); expect(t.room()).toBe('ABCD'); expect(evs.some(e => e.kind === 'open')).toBe(true);
    t.setPresence({ g: 1, x: 5, h: [1, 0, 3, 0], e: null, s: null });
    expect(f.ch.tracked).toEqual([{ g: 1, x: 5 }]);
    expect(f.ch.sent[0]).toMatchObject({ event: 'st', payload: { from: t.selfId, h: [1, 0, 3, 0] } });
    now += 50; t.setPresence({ g: 1, x: 6, h: null, e: null, s: null });
    expect(f.ch.tracked.length).toBe(1);                       // throttled to 10/s
    expect(f.ch.sent.length).toBe(2);                          // clears the hit list once
    now += 100; t.setPresence({ g: 1, x: 6, h: null, e: null, s: null });
    expect(f.ch.tracked.length).toBe(2); expect(f.ch.sent.length).toBe(2);
    f.ch.state = { p2: [{ g: 1, x: 9, presence_ref: 'r' }] }; f.h['presence:sync']({});
    f.h['broadcast:st']({ payload: { from: 'p2', e: [1, 2, 3, 0] } });
    expect(t.peers().get('p2')!.data).toEqual({ g: 1, x: 9, h: null, e: [1, 2, 3, 0], s: null });
    expect(evs.some(e => e.kind === 'peer-joined')).toBe(true);
    const got: any[] = []; t.onMessage((a, b, c) => got.push([a, b, c]));
    f.h['broadcast:msg']({ payload: { from: 'p2', type: 'hi', payload: 1 } }); expect(got).toEqual([['p2', 'hi', 1]]);
    f.ch.state = {}; f.h['presence:sync']({});
    expect(t.peers().size).toBe(0); expect(evs.some(e => e.kind === 'peer-left')).toBe(true);
  });
  it('splitPresence', () => { expect(splitPresence({ g: 0 })).toEqual({ base: { g: 0 }, extra: null }); });
  it('hybrid: cloud when logged in, MQTT fallback for unknown codes, MQTT for guests', async () => {
    const f = fakeSb(); const cloud = new SupabaseTransport(async () => f.sb);
    const mq = { selfId: 'k1', connect: vi.fn(), disconnect: vi.fn(), connected: () => false, room: () => '', setPresence: vi.fn(), send: vi.fn(), peers: () => new Map(), onMessage: vi.fn(), onEvent: vi.fn(), newRoomCode: () => 'EXYZ' } as unknown as Transport;
    let logged = true; const h = new HybridTransport(cloud, mq, () => logged);
    h.connect('NOPE', { hosting: false }); await tick(); await tick();
    expect((mq.connect as any).mock.calls[0][0]).toBe('NOPE'); expect(h.usingCloud()).toBe(false);
    logged = false; expect(h.newRoomCode()).toBe('EXYZ');
  });
});
