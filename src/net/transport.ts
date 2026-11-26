/* Multiplayer transport boundary. The game only needs: a room, my latest presence (state snapshot that peers
   keep per player), optional broadcast messages, and the set of peers with their latest presence.
   Implementations: MqttTransport (public brokers, current default) and SupabaseTransport (Realtime presence +
   broadcast, to be completed by the backend). */

export interface PeerInfo { data: unknown; t: number }
/** Machine-readable status; net.ts turns it into UI text. */
export type TransportEvent =
  | { kind: 'connecting'; room: string; hosting: boolean }
  | { kind: 'open'; room: string; hosting: boolean }
  | { kind: 'peer-joined'; room: string; id: string }
  | { kind: 'peer-left'; room: string; id: string }
  | { kind: 'offline'; room: string }
  | { kind: 'failed'; reason: 'no-library' | 'invalid-room' | 'timeout' | 'subscribe' | 'connect' };

export interface Transport {
  /** Stable id of this client for the session. */
  readonly selfId: string;
  /** New room code this transport can connect to (shown to the player, 4 letters). */
  newRoomCode(): string;
  /** Join a room. hosting=true may try fallbacks (e.g. another broker) and change the room code. */
  connect(room: string, opts?: { hosting?: boolean }): void;
  disconnect(): void;
  connected(): boolean;
  room(): string;
  /** Replace my presence; peers see only the latest one. Called ~10x per second while in game. */
  setPresence(data: object): void;
  /** Broadcast a message to all peers in the room (not stored). */
  send(type: string, payload: unknown): void;
  /** Current peers (excluding me) with their latest presence. */
  peers(): ReadonlyMap<string, PeerInfo>;
  onMessage(cb: (from: string, type: string, payload: unknown) => void): void;
  onEvent(cb: (ev: TransportEvent) => void): void;
}

/** Shared helper for implementations: peer map with an 8 s presence timeout. */
export class PeerTable {
  readonly map = new Map<string, PeerInfo>();
  constructor(private onLeave: (id: string) => void) {}
  set(id: string, data: unknown): boolean { const isNew = !this.map.has(id); this.map.set(id, { data, t: Date.now() }); return isNew; }
  delete(id: string) { if (this.map.delete(id)) this.onLeave(id); }
  expire(ms = 8000) { const now = Date.now(); for (const [id, p] of this.map) if (now - p.t > ms) this.delete(id); }
  clear() { this.map.clear(); }
}
