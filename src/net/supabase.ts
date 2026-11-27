/* Supabase Realtime transport. One private channel per co-op room (topic 'coop:<room uuid>', access checked by
   RLS on realtime.messages: only members of a live room). Room codes come from the create_coop_room /
   join_coop_room RPCs. Same semantics as MqttTransport for net.ts:
   - player state (everything except h/e/s) via Presence, tracked at most 10x/s and only when changed;
   - the volatile host/hit parts (h hits, e enemies, s enemy shots) via Broadcast 'st' with every update;
   - send(type, payload) via Broadcast 'msg'.
   peers() returns presence merged with the peer's latest 'st', a new object on every change. */
import type { SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';
import type { Transport, TransportEvent, PeerInfo } from './transport';
import { PeerTable } from './transport';
import { errCode } from '../backend/client';

const VOLATILE = ['h', 'e', 's'] as const;
type Obj = Record<string, unknown>;

/** Split a presence object into the tracked part and the broadcast part (pure). */
export function splitPresence(data: Obj): { base: Obj; extra: Obj | null } {
  const base: Obj = {}, extra: Obj = {}; let any = false;
  for (const k of Object.keys(data)) {
    if ((VOLATILE as readonly string[]).includes(k)) { extra[k] = data[k]; if (data[k] != null) any = true; } else base[k] = data[k];
  }
  return { base, extra: any ? extra : null };
}

export class SupabaseTransport implements Transport {
  readonly selfId = 's' + Math.random().toString(36).slice(2, 10);
  private code = '';
  private ch: RealtimeChannel | null = null;
  private sb: SupabaseClient | null = null;
  private open = false;
  private base = new Map<string, Obj>();
  private extra = new Map<string, Obj | null>();
  private table = new PeerTable(id => this.fire({ kind: 'peer-left', room: this.code, id }));
  private evs: ((e: TransportEvent) => void)[] = [];
  private msgs: ((from: string, type: string, payload: unknown) => void)[] = [];
  private lastBase = ''; private lastTrack = 0; private hadExtra = false; private pendingBase: Obj | null = null;
  private gen = 0;
  constructor(private getSb: () => Promise<SupabaseClient | null>, private now = () => Date.now()) {}

  private fire(e: TransportEvent) { for (const f of this.evs) f(e); }
  newRoomCode() { return '----'; /* the server picks the code (create_coop_room) */ }
  room() { return this.code; }
  connected() { return this.open; }
  peers(): ReadonlyMap<string, PeerInfo> { return this.table.map; }
  onEvent(cb: (e: TransportEvent) => void) { this.evs.push(cb); }
  onMessage(cb: (from: string, type: string, payload: unknown) => void) { this.msgs.push(cb); }

  setPresence(data: object) {
    const { base, extra } = splitPresence(data as Obj);
    if (!this.ch || !this.open) { this.pendingBase = base; return; }
    if (extra || this.hadExtra) { void this.ch.send({ type: 'broadcast', event: 'st', payload: { from: this.selfId, ...(extra || { h: null, e: null, s: null }) } }); }
    this.hadExtra = !!extra;
    const j = JSON.stringify(base), t = this.now();
    if (j === this.lastBase) return;
    if (t - this.lastTrack < 100) { this.pendingBase = base; return; }
    this.lastBase = j; this.lastTrack = t; this.pendingBase = null;
    void this.ch.track(base);
  }
  send(type: string, payload: unknown) {
    if (this.ch && this.open) void this.ch.send({ type: 'broadcast', event: 'msg', payload: { from: this.selfId, type, payload } });
  }
  disconnect() {
    this.gen++;
    if (this.ch) { const ch = this.ch; try { void ch.untrack(); } catch (e) { /* closing */ } if (this.sb) void this.sb.removeChannel(ch); }
    this.ch = null; this.open = false; this.base.clear(); this.extra.clear(); this.table.clear(); this.lastBase = ''; this.hadExtra = false;
  }
  connect(room: string, opts: { hosting?: boolean } = {}) { void this.start(room, !!opts.hosting); }

  private upd(id: string) {
    if (id === this.selfId) return;
    const b = this.base.get(id); if (!b) return;
    if (this.table.set(id, { ...b, ...(this.extra.get(id) || {}) })) this.fire({ kind: 'peer-joined', room: this.code, id });
  }
  private async start(room: string, hosting: boolean) {
    this.disconnect(); const gen = this.gen;
    const sb = await this.getSb();
    if (!sb) { this.fire({ kind: 'failed', reason: 'no-library' }); return; }
    this.sb = sb;
    this.fire({ kind: 'connecting', room, hosting });
    let r: { code: string; topic: string };
    try {
      const res = hosting ? await sb.rpc('create_coop_room') : await sb.rpc('join_coop_room', { p_code: room });
      if (res.error) throw res.error;
      r = res.data as { code: string; topic: string };
    } catch (e) {
      const c = errCode(e);
      this.fire({ kind: 'failed', reason: c === 'room_not_found' || c === 'invalid_code' ? 'invalid-room' : c === 'offline' ? 'timeout' : 'connect' });
      return;
    }
    if (gen !== this.gen) return;
    this.code = r.code;
    try { await sb.realtime.setAuth(); } catch (e) { /* uses the anon key; RLS then refuses */ }
    const ch = sb.channel(r.topic, { config: { private: true, presence: { key: this.selfId }, broadcast: { self: false } } });
    this.ch = ch;
    ch.on('presence', { event: 'sync' }, () => {
      if (this.ch !== ch) return;
      const st = ch.presenceState() as Record<string, Obj[]>, seen = new Set<string>();
      for (const id of Object.keys(st)) {
        const metas = st[id]; if (!metas || !metas.length || id === this.selfId) continue;
        const m = { ...metas[metas.length - 1] }; delete m.presence_ref;
        this.base.set(id, m); seen.add(id); this.upd(id);
      }
      for (const id of [...this.base.keys()]) if (!seen.has(id)) { this.base.delete(id); this.extra.delete(id); this.table.delete(id); }
    });
    ch.on('broadcast', { event: 'st' }, ({ payload }) => {
      const p = payload as Obj; const id = String(p && p.from || ''); if (!id || id === this.selfId) return;
      const ex: Obj = {}; for (const k of VOLATILE) ex[k] = p[k] ?? null;
      this.extra.set(id, ex); this.upd(id);
    });
    ch.on('broadcast', { event: 'msg' }, ({ payload }) => {
      const p = payload as Obj; const id = String(p && p.from || ''); if (!id || id === this.selfId) return;
      for (const f of this.msgs) f(id, String(p.type), p.payload);
    });
    const to = setTimeout(() => { if (this.ch === ch && !this.open) this.fire({ kind: 'failed', reason: 'timeout' }); }, 9000);
    ch.subscribe(status => {
      if (this.ch !== ch) return;
      if (status === 'SUBSCRIBED') {
        clearTimeout(to); this.open = true; this.fire({ kind: 'open', room: this.code, hosting });
        if (this.pendingBase) { const b = this.pendingBase; this.pendingBase = null; this.lastBase = JSON.stringify(b); this.lastTrack = this.now(); void ch.track(b); }
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(to);
        if (this.open) { this.open = false; this.fire({ kind: 'offline', room: this.code }); } else this.fire({ kind: 'failed', reason: 'subscribe' });
      } else if (status === 'CLOSED' && this.open) { this.open = false; this.fire({ kind: 'offline', room: this.code }); }
    });
  }
}

/** Supabase rooms when logged in, MQTT otherwise. A typed code that is not a Supabase room is retried on MQTT
    (so a logged-in player can join a guest's MQTT room). */
export class HybridTransport implements Transport {
  private active: Transport;
  private evs: ((e: TransportEvent) => void)[] = [];
  private msgs: ((from: string, type: string, payload: unknown) => void)[] = [];
  private fallback = '';
  constructor(private cloud: Transport, private mqtt: Transport, private useCloud: () => boolean) {
    this.active = mqtt;
    for (const t of [cloud, mqtt]) {
      t.onEvent(e => {
        if (t !== this.active) return;
        if (t === this.cloud && e.kind === 'failed' && e.reason === 'invalid-room' && this.fallback) {
          const c = this.fallback; this.fallback = ''; this.active = this.mqtt; this.mqtt.connect(c, { hosting: false }); return;
        }
        for (const f of this.evs) f(e);
      });
      t.onMessage((a, b, c) => { if (t === this.active) for (const f of this.msgs) f(a, b, c); });
    }
  }
  get selfId() { return this.active.selfId; }
  usingCloud() { return this.active === this.cloud; }
  newRoomCode() { return (this.useCloud() ? this.cloud : this.mqtt).newRoomCode(); }
  connect(room: string, opts: { hosting?: boolean } = {}) {
    this.active.disconnect();
    this.active = this.useCloud() ? this.cloud : this.mqtt;
    this.fallback = this.active === this.cloud && !opts.hosting ? room : '';
    this.active.connect(room, opts);
  }
  disconnect() { this.active.disconnect(); }
  connected() { return this.active.connected(); }
  room() { return this.active.room(); }
  setPresence(d: object) { this.active.setPresence(d); }
  send(type: string, payload: unknown) { this.active.send(type, payload); }
  peers() { return this.active.peers(); }
  onEvent(cb: (e: TransportEvent) => void) { this.evs.push(cb); }
  onMessage(cb: (from: string, type: string, payload: unknown) => void) { this.msgs.push(cb); }
}
