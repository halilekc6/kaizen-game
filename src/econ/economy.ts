/* Economy boundary. Every change to gold, inventory or bank goes through `econ`, so a server-authoritative
   implementation (e.g. Supabase edge functions) can replace LocalEconomy without touching game logic.
   Methods apply optimistically and return whether the change was allowed. */
import { game } from '../state';
import { emit } from '../core/events';
import { ITEMS, SHOPS } from '../registry';

export type EconReason = 'gather' | 'craft' | 'loot' | 'quest' | 'eat' | 'shop' | 'bank' | 'use' | 'death' | 'admin';
/** Bag size: number of different items carried (owner decision: 28 like RuneScape). */
export const BAG_SLOTS = 28;

export interface EconomyService {
  /** Adds items; false when the bag (28 different items) is full. */
  addItem(id: string, n: number, reason: EconReason): boolean;
  removeItem(id: string, n: number, reason: EconReason): boolean;
  addGold(n: number, reason: EconReason): void;
  spendGold(n: number, reason: EconReason): boolean;
  /** Buy one stock entry of a shop. */
  buy(shopId: string, itemId: string): boolean;
  /** Sell one item to a shop for floor(price/2). */
  sell(shopId: string, itemId: string): boolean;
  deposit(itemId: string, n: number): boolean;
  withdraw(itemId: string, n: number): boolean;
}

/** Pure sell price rule (shared with a future server implementation). */
export const sellPrice = (id: string) => Math.floor((ITEMS.get(id).price || 0) / 2);

export class LocalEconomy implements EconomyService {
  addItem(id: string, n: number, reason: EconReason) {
    const S = game.S;
    if (!(S.inv[id] > 0) && Object.keys(S.inv).filter(k => S.inv[k] > 0).length >= BAG_SLOTS) { emit('bag:full', id, n, reason); return false; }
    S.inv[id] = (S.inv[id] || 0) + n; emit('item', id, n, reason); return true;
  }
  removeItem(id: string, n: number, reason: EconReason) {
    const S = game.S; if ((S.inv[id] || 0) < n) return false;
    S.inv[id] -= n; if (!S.inv[id]) delete S.inv[id]; emit('item', id, -n, reason); return true;
  }
  addGold(n: number, reason: EconReason) { const S = game.S; S.gold = Math.max(0, (S.gold || 0) + n); emit('gold', n, reason); }
  spendGold(n: number, reason: EconReason) { const S = game.S; if ((S.gold || 0) < n) return false; S.gold -= n; emit('gold', -n, reason); return true; }
  buy(shopId: string, itemId: string) {
    const s = SHOPS.get(shopId).stock.find(x => x.item === itemId); if (!s) return false;
    if ((game.S.gold || 0) < s.price || !this.addItem(itemId, s.n || 1, 'shop')) return false;
    this.spendGold(s.price, 'shop'); emit('shop:buy', shopId, itemId); return true;
  }
  sell(shopId: string, itemId: string) {
    const sh = SHOPS.get(shopId), p = sellPrice(itemId);
    if (!sh.buys || p <= 0 || !this.removeItem(itemId, 1, 'shop')) return false;
    this.addGold(p, 'shop'); emit('shop:sell', shopId, itemId); return true;
  }
  deposit(itemId: string, n: number) {
    if (!this.removeItem(itemId, n, 'bank')) return false;
    const B = game.S.bank; B[itemId] = (B[itemId] || 0) + n; emit('bank', itemId, n); return true;
  }
  withdraw(itemId: string, n: number) {
    const B = game.S.bank; if ((B[itemId] || 0) < n || !this.addItem(itemId, n, 'bank')) return false;
    B[itemId] -= n; if (!B[itemId]) delete B[itemId]; emit('bank', itemId, -n); return true;
  }
}

export let econ: EconomyService = new LocalEconomy();
export function setEconomyService(e: EconomyService) { econ = e; }
