/* MQTT-over-websocket transport (public brokers). Room code = broker letter + 3 letters.
   Topics: kaizen-rpg/v2/<CODE>/<peer> (retained-less presence JSON, '' = left), kaizen-rpg/v2/<CODE>/<peer>/m (broadcast). */
import type { Transport, TransportEvent, PeerInfo } from './transport';
import { PeerTable } from './transport';

type MqttClient = { publish(t: string, p: string, o?: object): void; subscribe(t: string | string[], o: object, cb: (err: unknown) => void): void; end(force?: boolean): void; on(ev: string, cb: (...a: any[]) => void): void };
const BROKERS: Record<string, string> = { E: 'wss://broker.emqx.io:8084/mqtt', H: 'wss://broker.hivemq.com:8884/mqtt', M: 'wss://test.mosquitto.org:8081' };
const PREFIX = 'kaizen-rpg/v2/';
/** Tests may inject local brokers: window.__brokers = {E: 'ws://127.0.0.1:9100'}. */
const brokers = (): Record<string, string> => (window as unknown as { __brokers?: Record<string, string> }).__brokers || BROKERS;

export class MqttTransport implements Transport {
  readonly selfId = 'k' + Math.random().toString(36).slice(2, 10);
  private cli: MqttClient | null = null;
  private open = false;
  private code = '';
  private mine = '{}';
  private table = new PeerTable(id => this.fire({ kind: 'peer-left', room: this.code, id }));
  private evs: ((e: TransportEvent) => void)[] = [];
  private msgs: ((from: string, type: string, payload: unknown) => void)[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    window.addEventListener('beforeunload', () => { try { if (this.cli && this.open) this.cli.publish(this.topic(), '', { qos: 0 }); } catch (e) { /* unloading */ } });
  }
  private fire(e: TransportEvent) { for (const f of this.evs) f(e); }
  private topic(id?: string) { return PREFIX + this.code + '/' + (id || this.selfId); }
  newRoomCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c = Object.keys(brokers())[0]; for (let i = 0; i < 3; i++) c += A[Math.floor(Math.random() * A.length)]; return c; }
  room() { return this.code; }
  connected() { return this.open; }
  peers(): ReadonlyMap<string, PeerInfo> { return this.table.map; }
  onEvent(cb: (e: TransportEvent) => void) { this.evs.push(cb); }
  onMessage(cb: (from: string, type: string, payload: unknown) => void) { this.msgs.push(cb); }
  setPresence(data: object) {
    this.mine = JSON.stringify(data);
    if (this.cli && this.open) { try { this.cli.publish(this.topic(), this.mine, { qos: 0 }); } catch (e) { /* dropped frame */ } }
  }
  send(type: string, payload: unknown) {
    if (this.cli && this.open) { try { this.cli.publish(this.topic() + '/m', JSON.stringify({ type, payload }), { qos: 0 }); } catch (e) { /* dropped */ } }
  }
  disconnect() {
    if (this.cli) { try { if (this.open) this.cli.publish(this.topic(), '', { qos: 0 }); this.cli.end(true); } catch (e) { /* closing anyway */ } }
    this.cli = null; this.open = false; this.table.clear();
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }
  connect(code: string, opts: { hosting?: boolean } = {}) { void this.start(code, !!opts.hosting); }

  private async start(code: string, hosting: boolean) {
    let lib: { connect(url: string, o: object): MqttClient };
    try { const m = await import('mqtt'); lib = ((m as unknown as { default?: typeof lib }).default || m) as typeof lib; }
    catch (e) { this.fire({ kind: 'failed', reason: 'no-library' }); return; }
    this.disconnect(); this.code = code;
    const url = brokers()[code[0]];
    if (!url) { this.fire({ kind: 'failed', reason: 'invalid-room' }); return; }
    this.fire({ kind: 'connecting', room: code, hosting });
    let cli: MqttClient;
    try { cli = lib.connect(url, { clientId: this.selfId, clean: true, keepalive: 20, reconnectPeriod: 3000, connectTimeout: 8000, will: { topic: this.topic(), payload: '', qos: 0, retain: false } }); }
    catch (e) { this.fire({ kind: 'failed', reason: 'connect' }); return; }
    this.cli = cli; let ok = false;
    const to = setTimeout(() => {
      if (ok || this.cli !== cli) return;
      if (hosting) { const ks = Object.keys(brokers()), i = ks.indexOf(code[0]); if (i + 1 < ks.length) { void this.start(ks[i + 1] + code.slice(1), true); return; } }
      this.fire({ kind: 'failed', reason: 'timeout' });
    }, 9000);
    cli.on('connect', () => {
      if (this.cli !== cli) return; ok = true; clearTimeout(to);
      cli.subscribe([PREFIX + code + '/+', PREFIX + code + '/+/m'], { qos: 0 }, err => {
        if (err) { this.fire({ kind: 'failed', reason: 'subscribe' }); return; }
        this.open = true;
        this.fire({ kind: 'open', room: code, hosting });
        this.setPresence(JSON.parse(this.mine));
      });
    });
    cli.on('message', (tp: string, buf: { toString(): string }) => {
      if (this.cli !== cli) return;
      const parts = tp.split('/'), isMsg = parts[parts.length - 1] === 'm', id = isMsg ? parts[parts.length - 2] : parts[parts.length - 1];
      if (!id || id === this.selfId) return;
      const txt = buf.toString();
      if (isMsg) { try { const m = JSON.parse(txt); for (const f of this.msgs) f(id, String(m.type), m.payload); } catch (e) { /* ignore junk */ } return; }
      if (!txt) { this.table.delete(id); return; }
      let pr: unknown; try { pr = JSON.parse(txt); } catch (e) { return; }
      if (!pr || typeof pr !== 'object' || Array.isArray(pr)) return;
      if (this.table.set(id, pr)) this.fire({ kind: 'peer-joined', room: code, id });
    });
    cli.on('offline', () => { if (this.cli === cli) { this.open = false; this.fire({ kind: 'offline', room: code }); } });
    cli.on('error', () => { /* reconnect handles it */ });
    if (!this.timer) this.timer = setInterval(() => this.table.expire(), 1000);
  }
}
