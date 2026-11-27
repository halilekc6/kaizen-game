/* Shop and bank windows (§5.2, §5.3) on the EconomyService boundary. Shop: KOPEN / VERKOPEN tabs, click = 1,
   shift-click = 10, opening hours (closed line), price modifiers by condition, per-shop buy rules and sell
   multiplier, quest items (q) never sellable. Bank: 28-slot bag next to the bank grid, click = 1, shift = all of that
   item, "Alles wegleggen" (everything except food and quest items). Gold shown in both. */
import { VW, H } from '../core/util';
import { emit } from '../core/events';
import { sfx } from '../core/audio';
import { pressed, key, inRect } from '../core/input';
import { game } from '../state';
import { ITEMS, SHOPS, NPCS } from '../registry';
import type { ShopDef } from '../types';
import { dialog } from '../quests';
import { econ, sellPrice, BAG_SLOTS } from '../econ/economy';
import { ui, log } from '../ui/ui';
import { cond } from './cond';
import { shopOpen, hoursText } from './clock';

/** Bank options: slots = max different items in the bank (0 = unlimited). */
export const BANK = { slots: 0 };
const shift = () => key('ShiftLeft') || key('ShiftRight');
/** Effective buy price of a stock entry (shop modifiers applied). */
export function shopPrice(sh: ShopDef, base: number) { let m = 1; for (const md of sh.mods || []) if (cond(md.when)) m *= md.mult; return Math.max(1, Math.round(base * m)); }
export function shopBuys(sh: ShopDef, id: string) {
  const it = ITEMS.get(id); if (it.q || !it.price) return false;
  const b = sh.buys; if (!b) return false; if (b === true) return true;
  if (Array.isArray(b)) return b.some(x => x === id || (x.endsWith('*') && id.startsWith(x.slice(0, -1))));
  return b(id);
}
export const shopSellPrice = (sh: ShopDef, id: string) => sh.sellMult === undefined ? sellPrice(id) : Math.floor((ITEMS.get(id).price || 0) * sh.sellMult);
/** Buy one stock entry through econ (custom price: spendGold + addItem). */
export function shopBuy(shopId: string, itemId: string): boolean {
  const sh = SHOPS.get(shopId), s = sh.stock.find(x => x.item === itemId); if (!s || (s.if && !cond(s.if))) return false;
  const p = shopPrice(sh, s.price);
  if (p === s.price) return econ.buy(shopId, itemId);
  if ((game.S.gold || 0) < p || !econ.addItem(itemId, s.n || 1, 'shop')) return false;
  econ.spendGold(p, 'shop'); emit('shop:buy', shopId, itemId); return true;
}
export function shopSell(shopId: string, itemId: string): boolean {
  const sh = SHOPS.get(shopId); if (!shopBuys(sh, itemId)) return false;
  if (sh.sellMult === undefined && sh.buys === true) return econ.sell(shopId, itemId);
  const p = shopSellPrice(sh, itemId); if (p <= 0 || !econ.removeItem(itemId, 1, 'shop')) return false;
  econ.addGold(p, 'shop'); emit('shop:sell', shopId, itemId); return true;
}

const X0 = 70, Y0 = 70, WW = VW - 140, HH = H - 150, CW = 86, CH = 52;
const cell = (i: number, cols: number, x0: number, y0: number) => ({ x: x0 + (i % cols) * (CW + 4), y: y0 + Math.floor(i / cols) * (CH + 4), w: CW, h: CH });
function frame(title: string) {
  ui.box(X0, Y0, WW, HH, 'rgba(12,11,17,.95)', '#c9a54a');
  ui.txt(title, X0 + 16, Y0 + 20, 14, '#f2d27c', 'left');
  ui.txt('Goud: ' + (game.S.gold || 0), X0 + WW - 16, Y0 + 20, 9, '#f2c94c', 'right');
}
function tabBtn(i: number) { return { x: X0 + 16 + i * 120, y: Y0 + 38, w: 112, h: 22 }; }
function itemCell(r: { x: number; y: number; w: number; h: number }, id: string, top: string, topColor: string, sub: string, ok: boolean) {
  const hv = inRect(r); ui.box(r.x, r.y, r.w, r.h, hv ? '#2e2a3d' : '#1b1924', ok ? (hv ? '#f2c94c' : '#35303f') : '#2a2630');
  ui.drawIcon(id, r.x + 20, r.y + 20); ui.txt(top, r.x + r.w - 6, r.y + 12, 6, topColor, 'right'); ui.txt(sub, r.x + r.w - 6, r.y + 28, 5, '#a9a3c0', 'right');
  const nm = ITEMS.get(id).name; ui.txt(nm.length > 14 ? nm.slice(0, 13) + '.' : nm, r.x + 6, r.y + 44, 5, ok ? '#fff' : '#6f6883', 'left');
  if (hv) ui.hoverName = nm;
}
const PAGE = 18, COLS = 6;

ui.openShop = function (id: string) {
  const sh = SHOPS.get(id);
  if (!shopOpen(id)) {
    const npc = NPCS.list().find(n => n.shop === id);
    dialog(npc ? npc.name : sh.name, [(sh.closed || 'We zijn toe. Kom morgen terug.') + ' (open ' + hoursText(id) + ')']);
    return;
  }
  const st = { tab: 0, page: 0 };
  const buyList = () => sh.stock.filter(s => !s.if || cond(s.if));
  const sellList = () => ITEMS.order.filter(i => game.S.inv[i] > 0 && shopBuys(sh, i));
  ui.openList({
    kind: 'shop', shop: id, title: sh.name, rows: [], onPick() { /* custom */ },
    draw() {
      frame(sh.name); ui.hoverName = '';
      ['KOPEN', 'VERKOPEN'].forEach((t, i) => { const r = tabBtn(i), on = st.tab === i, dis = i === 1 && !sh.buys; ui.box(r.x, r.y, r.w, r.h, on ? '#2e2a3d' : '#100e15', on ? '#f2c94c' : '#3a3546'); ui.txt(t, r.x + r.w / 2, r.y + 11, 7, dis ? '#4a4458' : on ? '#fff' : '#8a84a0'); });
      const S = game.S, y0 = Y0 + 70;
      if (st.tab === 0) buyList().slice(st.page * PAGE, st.page * PAGE + PAGE).forEach((s, i) => { const p = shopPrice(sh, s.price); itemCell(cell(i, COLS, X0 + 16, y0), s.item, p + ' g', S.gold >= p ? '#6fe07a' : '#ff9a8a', 'heb ' + (S.inv[s.item] || 0), S.gold >= p); });
      else sellList().slice(st.page * PAGE, st.page * PAGE + PAGE).forEach((iid, i) => itemCell(cell(i, COLS, X0 + 16, y0), iid, '+' + shopSellPrice(sh, iid) + ' g', '#f2c94c', 'x' + S.inv[iid], true));
      ui.txt((ui.hoverName ? ui.hoverName + '   ' : '') + 'Klik = 1, Shift+klik = 10.  Tab/1/2 wisselt.  E = sluiten', X0 + WW / 2, Y0 + HH - 14, 6, '#8a84a0');
    },
    update(click: boolean) {
      if (pressed.Digit1) st.tab = 0; if ((pressed.Digit2 || pressed.Tab) && sh.buys) st.tab = st.tab ? 0 : 1;
      if (pressed.BracketRight) st.page++; if (pressed.BracketLeft) st.page = Math.max(0, st.page - 1);
      if (click) {
        for (let i = 0; i < 2; i++) if (inRect(tabBtn(i)) && (i === 0 || sh.buys)) { st.tab = i; st.page = 0; }
        const list: string[] = st.tab === 0 ? buyList().map(s => s.item) : sellList();
        list.slice(st.page * PAGE, st.page * PAGE + PAGE).forEach((iid, i) => {
          if (!inRect(cell(i, COLS, X0 + 16, Y0 + 70))) return;
          let n = shift() ? 10 : 1, done = 0;
          while (n-- > 0 && (st.tab === 0 ? shopBuy(id, iid) : shopSell(id, iid))) done++;
          if (done) sfx(st.tab ? 500 : 700, 0.06, 'square', 0.04, 200); else { sfx(120, 0.1, 'square', 0.03); if (st.tab === 0) log('Ge hebt niet genoeg goud of uw tas zit vol.'); }
        });
      }
      if (pressed.Escape || pressed.KeyE) { ui.closeWindow(); return true; }
      return false;
    }
  });
};

ui.openBank = function () {
  const st = { page: 0 };
  const bagIds = () => ITEMS.order.filter(i => game.S.inv[i] > 0);
  const bankIds = () => ITEMS.order.filter(i => game.S.bank[i] > 0);
  const allBtn = { x: X0 + 16, y: Y0 + HH - 40, w: 160, h: 22 };
  const BC = 5, BPAGE = 25, bx = X0 + 16 + 4 * 46 + 24;
  const bagCell = (i: number) => ({ x: X0 + 16 + (i % 4) * 46, y: Y0 + 48 + Math.floor(i / 4) * 33, w: 42, h: 31 });
  const deposit = (iid: string, all: boolean) => {
    const B = game.S.bank, n = all ? game.S.inv[iid] : 1;
    if (BANK.slots && !(B[iid] > 0) && Object.keys(B).filter(k => B[k] > 0).length >= BANK.slots) { log('De bank zit vol.'); return false; }
    return econ.deposit(iid, n);
  };
  ui.openList({
    kind: 'bank', title: 'BANK', rows: [], onPick() { /* custom */ },
    draw() {
      frame('DE KLUIS'); ui.hoverName = '';
      const S = game.S, bag = bagIds();
      ui.txt('Tas ' + bag.length + '/' + BAG_SLOTS, X0 + 16, Y0 + 40, 6, '#a9a3c0', 'left');
      for (let i = 0; i < BAG_SLOTS; i++) { const r = bagCell(i), id = bag[i], hv = !!id && inRect(r); ui.box(r.x, r.y, r.w, r.h, hv ? '#2e2a3d' : '#100e15', '#2f2b3a'); if (id) { ui.drawIcon(id, r.x + 21, r.y + 14); ui.txt(String(S.inv[id]), r.x + 38, r.y + 25, 6, '#ffe08a', 'right'); if (hv) ui.hoverName = ITEMS.get(id).name; } }
      const bk = bankIds();
      ui.txt('Bank ' + bk.length + (BANK.slots ? '/' + BANK.slots : '') + ' soorten', bx, Y0 + 40, 6, '#a9a3c0', 'left');
      bk.slice(st.page * BPAGE, st.page * BPAGE + BPAGE).forEach((iid, i) => itemCell(cell(i, BC, bx, Y0 + 48), iid, 'x' + S.bank[iid], '#f2c94c', '', true));
      const hv = inRect(allBtn); ui.box(allBtn.x, allBtn.y, allBtn.w, allBtn.h, hv ? '#3c341e' : '#1b1924', '#c9a54a'); ui.txt('Alles wegleggen', allBtn.x + allBtn.w / 2, allBtn.y + 11, 7, '#fff');
      ui.txt((ui.hoverName ? ui.hoverName + '   ' : '') + 'Klik = 1, Shift+klik = alles.  [ ] pagina.  E = sluiten', X0 + WW / 2, Y0 + HH - 14, 6, '#8a84a0');
    },
    update(click: boolean) {
      if (pressed.BracketRight) st.page++; if (pressed.BracketLeft) st.page = Math.max(0, st.page - 1);
      if (click) {
        const bag = bagIds();
        for (let i = 0; i < bag.length && i < BAG_SLOTS; i++) if (inRect(bagCell(i))) sfx(deposit(bag[i], shift()) ? 600 : 120, 0.06, 'square', 0.03);
        bankIds().slice(st.page * BPAGE, st.page * BPAGE + BPAGE).forEach((iid, i) => { if (inRect(cell(i, BC, bx, Y0 + 48))) sfx(econ.withdraw(iid, shift() ? game.S.bank[iid] : 1) ? 600 : 120, 0.06, 'square', 0.03); });
        if (inRect(allBtn)) { bankAll(); sfx(600, 0.08, 'square', 0.04); }
      }
      if (pressed.Escape || pressed.KeyE) { ui.closeWindow(); return true; }
      return false;
    }
  });
  /** Deposit everything except food and quest items. */
  function bankAll() { for (const iid of bagIds()) { const it = ITEMS.get(iid); if (!it.heal && !it.q) deposit(iid, true); } }
};
/** Deposit everything except food and quest items (also used by "kluiskist" objects). */
export function bankAll() { for (const iid of ITEMS.order) { const n = game.S.inv[iid] || 0, it = ITEMS.get(iid); if (n > 0 && !it.heal && !it.q) econ.deposit(iid, n); } }
