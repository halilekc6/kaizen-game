/* Supabase Realtime transport — STUB, to be implemented by the backend.
   Plan (one Realtime channel per room, e.g. `room:<CODE>`):
   - connect(room): supabase.channel('room:' + room, { config: { presence: { key: selfId }, broadcast: { self: false } } })
       .on('presence', { event: 'sync' }, ...) -> refresh PeerTable from channel.presenceState()
       .on('presence', { event: 'join' | 'leave' }, ...) -> fire peer-joined / peer-left
       .on('broadcast', { event: 'msg' }, ({ payload }) -> onMessage(payload.from, payload.type, payload.payload))
       .subscribe(status => 'SUBSCRIBED' -> fire({kind:'open'}), errors -> fire({kind:'failed', reason:'connect'}))
   - setPresence(data): throttle to <= 10/s; channel.track(data). Presence carries the same fields as the
     MQTT presence (see protocol.ts) so net.ts stays unchanged. Consider sending the host's enemy array
     via broadcast instead of presence if payload size becomes an issue.
   - send(type, payload): channel.send({ type: 'broadcast', event: 'msg', payload: { from: selfId, type, payload } })
   - newRoomCode(): 4 letters (no broker prefix needed); optionally reserve it via an edge function.
   - Config: config.supabaseUrl / config.supabaseAnonKey (src/config.ts). Load @supabase/supabase-js lazily. */
import type { Transport, TransportEvent, PeerInfo } from './transport';
import { PeerTable } from './transport';

export class SupabaseTransport implements Transport {
  readonly selfId = 's' + Math.random().toString(36).slice(2, 10);
  private code = '';
  private table = new PeerTable(() => { /* TODO fire peer-left */ });
  private evs: ((e: TransportEvent) => void)[] = [];
  constructor(readonly url: string, readonly anonKey: string) {}
  newRoomCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; return c; }
  room() { return this.code; }
  connected() { return false; /* TODO */ }
  peers(): ReadonlyMap<string, PeerInfo> { return this.table.map; }
  onEvent(cb: (e: TransportEvent) => void) { this.evs.push(cb); }
  onMessage(_cb: (from: string, type: string, payload: unknown) => void) { /* TODO */ }
  setPresence(_data: object) { /* TODO channel.track */ }
  send(_type: string, _payload: unknown) { /* TODO channel.send */ }
  disconnect() { this.table.clear(); /* TODO channel.unsubscribe */ }
  connect(room: string) {
    this.code = room;
    // TODO: implement with @supabase/supabase-js Realtime (see header).
    for (const f of this.evs) f({ kind: 'failed', reason: 'no-library' });
  }
}
