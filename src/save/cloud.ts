/* Cloud persistence + economy sync over the econ_batch RPC.
   CloudSync keeps ONE ordered queue: the latest save snapshot and the economy ops made since. A batch is
   [save snapshot taken BEFORE the batch's first op, ops...]; the server applies the save first, then the ops,
   so its copy of the inventory ends up equal to the client's. Gold and bank are server-owned: every reply
   reconciles them (server value + still-unsent local deltas). Offline: a local backup per character is kept
   and the queue is retried with backoff. */
import type { SaveState } from '../types';
import type { SaveStore } from './store';

export interface Op { t: 'buy' | 'sell' | 'deposit' | 'withdraw' | 'grant' | 'spend' | 'death'; [k: string]: unknown }
export interface Pending { op: Op; gold: number; bank?: [string, number]; undo?: () => void; onFail?: (code: string) => void }
export interface ServerState { gold: number; bank: Record<string, number>; rev?: number }
export type RpcCall = (fn: string, args: Record<string, unknown>) => Promise<any>;
export interface Backup { get(id: string): SaveState | null; set(id: string, s: SaveState): void; del(id: string): void }

export const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o));
const code = (e: unknown) => (e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : 'error');

export const localBackup: Backup = {
  get(id) { try { return JSON.parse(localStorage.getItem('kaizen_cloud_' + id) || 'null'); } catch (e) { return null; } },
  set(id, s) { try { localStorage.setItem('kaizen_cloud_' + id, JSON.stringify(s)); } catch (e) { /* full/blocked */ } },
  del(id) { try { localStorage.removeItem('kaizen_cloud_' + id); } catch (e) { /* blocked */ } }
};

export class CloudSync {
  charId: string | null = null;
  online = true;
  /** Save snapshot for the head of the next batch. */
  private snap: SaveState | null = null;
  /** Save made after queued ops: goes into the batch after them. */
  private after: SaveState | null = null;
  private ops: Pending[] = [];
  private busy = false;
  private last = -1e9;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private seq = 0;
  /** Min ms between batches (server: 40 batches/min). */
  gap = 1600;
  onState: ((st: ServerState) => void) | null = null;
  onError: ((code: string) => void) | null = null;

  constructor(private call: RpcCall, private getS: () => SaveState | null, private now = () => Date.now(),
              private sched: (f: () => void, ms: number) => ReturnType<typeof setTimeout> = (f, ms) => setTimeout(f, ms)) {}

  pending() { return this.ops.length + (this.snap ? 1 : 0) + (this.after ? 1 : 0); }
  reset(charId: string | null) { this.charId = charId; this.snap = this.after = null; this.ops = []; this.online = true; }

  queueSave(S: SaveState) {
    if (this.ops.length) this.after = clone(S); else this.snap = clone(S);
    this.schedule();
  }
  /** pre = save snapshot from before the local optimistic change (needed for item ops). */
  queueOp(p: Pending, pre: SaveState | null) {
    if (!this.ops.length && pre) this.snap = clone(pre);
    p.op.id = ++this.seq;
    this.ops.push(p);
    this.schedule();
  }
  private schedule(delay?: number) {
    if (this.timer || this.busy) return;
    const wait = delay !== undefined ? delay : Math.max(0, this.last + this.gap - this.now());
    this.timer = this.sched(() => { this.timer = null; void this.flush(); }, wait);
  }
  async flush(): Promise<void> {
    if (this.busy || !this.charId || (!this.snap && !this.ops.length && !this.after)) return;
    this.busy = true; this.last = this.now();
    const save = this.snap, sent = this.ops.splice(0, 25);
    this.snap = null;
    if (!this.ops.length && this.after) { this.snap = this.after; this.after = null; }
    let retry: number | undefined;
    try {
      const r = await this.call('econ_batch', { p_character_id: this.charId, p_save: save, p_client_version: save ? save.v : null, p_ops: sent.map(p => p.op) });
      this.online = true;
      const res: { id?: number; ok: boolean; error?: string }[] = (r && r.results) || [];
      for (const p of sent) {
        const x = res.find(q => q.id === p.op.id);
        if (x && !x.ok) { if (p.undo) p.undo(); if (p.onFail) p.onFail(x.error || 'error'); }
      }
      if (r && r.save && r.save.ok === false && this.onError) this.onError(String(r.save.error));
      if (r && r.state) this.reconcile(r.state);
    } catch (e) {
      const c = code(e);
      if (c === 'offline' || c === 'error' || c === 'rate_limited') {
        // put everything back in order; a newer snapshot (taken after the sent ops) goes behind them
        const newest = this.after || this.snap;
        if (sent.length) { this.snap = save; this.after = newest; } else this.snap = this.snap || save;
        this.ops = sent.concat(this.ops);
        if (c !== 'rate_limited') this.online = false;
        retry = c === 'rate_limited' ? 3000 : 5000;
      } else {
        for (const p of sent) { if (p.undo) p.undo(); if (p.onFail) p.onFail(c); }
      }
      if (this.onError) this.onError(c);
    } finally {
      this.busy = false;
      if (this.snap || this.ops.length || this.after) this.schedule(retry);
    }
  }
  /** Server gold/bank + local deltas of ops not sent yet. */
  reconcile(st: ServerState) {
    const S = this.getS(); if (!S) return;
    let g = Number(st.gold) || 0; const bank: Record<string, number> = { ...(st.bank || {}) };
    for (const p of this.ops) { g += p.gold; if (p.bank) { const [k, n] = p.bank; bank[k] = (bank[k] || 0) + n; if (bank[k] <= 0) delete bank[k]; } }
    S.gold = Math.max(0, g); S.bank = bank;
    if (this.onState) this.onState(st);
  }
}

/** Newest of the server save and the local backup (by playtime). */
export function pickNewer(server: SaveState | null, backup: SaveState | null): SaveState | null {
  if (!server) return backup; if (!backup) return server;
  return (backup.time || 0) > (server.time || 0) ? backup : server;
}

/** SaveStore for one cloud character. */
export class CloudStore implements SaveStore {
  constructor(private sync: CloudSync, readonly charId: string, private call: RpcCall, private backup: Backup = localBackup) {}
  async load(): Promise<unknown | null> {
    const b = this.backup.get(this.charId);
    try {
      const r = await this.call('load_character', { p_character_id: this.charId });
      const s = pickNewer(r && r.save, b);
      if (s && b && s === b && r && r.save) { s.gold = r.save.gold; s.bank = r.save.bank; }  // server owns gold/bank
      return s;
    } catch (e) { if (code(e) === 'offline' || code(e) === 'error') return b; throw e; }
  }
  async save(S: SaveState) { this.backup.set(this.charId, S); this.sync.queueSave(S); }
  async clear() { this.backup.del(this.charId); }
}
