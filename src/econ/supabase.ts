/* Server-authoritative economy: applies every change optimistically (LocalEconomy rules), then queues the
   matching op on CloudSync. Item changes from gathering/crafting/loot stay local and are bounded by the
   server's save validation; gold, shop and bank changes go through RPC ops and are reconciled. */
import { game } from '../state';
import { SHOPS } from '../registry';
import { LocalEconomy, sellPrice, type EconReason } from './economy';
import { clone, type CloudSync } from '../save/cloud';
import { errText } from '../backend/client';

const grantReason = (r: EconReason) => (r === 'quest' ? 'quest' : r === 'loot' ? 'loot' : 'misc');

export class SupabaseEconomy extends LocalEconomy {
  private depth = 0;
  constructor(private sync: CloudSync, private toast: (s: string) => void = () => {}) { super(); }
  private fail = (c: string) => this.toast(errText(c));
  private inner<T>(f: () => T): T { this.depth++; try { return f(); } finally { this.depth--; } }
  private inv(id: string, d: number) { const S = game.S; S.inv[id] = (S.inv[id] || 0) + d; if (S.inv[id] <= 0) delete S.inv[id]; }

  addGold(n: number, reason: EconReason) {
    super.addGold(n, reason);
    if (this.depth || n <= 0) return;
    this.sync.queueOp({ op: { t: 'grant', reason: grantReason(reason), key: '*', n: Math.round(n) }, gold: n }, null);
  }
  spendGold(n: number, reason: EconReason) {
    const ok = super.spendGold(n, reason);
    if (ok && !this.depth && n > 0) this.sync.queueOp({ op: reason === 'death' ? { t: 'death' } : { t: 'spend', reason, n: Math.round(n) }, gold: -n, onFail: this.fail }, null);
    return ok;
  }
  buy(shopId: string, itemId: string) {
    const pre = clone(game.S), s = SHOPS.get(shopId).stock.find(x => x.item === itemId);
    const ok = this.inner(() => super.buy(shopId, itemId));
    if (ok && s) this.sync.queueOp({ op: { t: 'buy', shop: shopId, item: itemId, n: 1 }, gold: -s.price, undo: () => this.inv(itemId, -(s.n || 1)), onFail: this.fail }, pre);
    return ok;
  }
  sell(shopId: string, itemId: string) {
    const pre = clone(game.S);
    const ok = this.inner(() => super.sell(shopId, itemId));
    if (ok) this.sync.queueOp({ op: { t: 'sell', shop: shopId, item: itemId, n: 1 }, gold: sellPrice(itemId), undo: () => this.inv(itemId, 1), onFail: this.fail }, pre);
    return ok;
  }
  deposit(itemId: string, n: number) {
    const pre = clone(game.S);
    const ok = this.inner(() => super.deposit(itemId, n));
    if (ok) this.sync.queueOp({ op: { t: 'deposit', item: itemId, n }, gold: 0, bank: [itemId, n], undo: () => this.inv(itemId, n), onFail: this.fail }, pre);
    return ok;
  }
  withdraw(itemId: string, n: number) {
    const pre = clone(game.S);
    const ok = this.inner(() => super.withdraw(itemId, n));
    if (ok) this.sync.queueOp({ op: { t: 'withdraw', item: itemId, n }, gold: 0, bank: [itemId, -n], undo: () => this.inv(itemId, -n), onFail: this.fail }, pre);
    return ok;
  }
}
