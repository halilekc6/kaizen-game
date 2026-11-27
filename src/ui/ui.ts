/* 2D overlay: HUD, side panel with extensible tabs, dialogue box with choices, generic list window
   (stations, shops, bank, anything with rows), log/toasts, title/class/dead/win screens. */
import { W, H, VW, T, TAU, SC, clamp, wrapText, font, dist } from '../core/util';
import { emit } from '../core/events';
import { sfx } from '../core/audio';
import { mouse, pressed, cam, inRect } from '../core/input';
import { game } from '../state';
import { ITEMS, ICONS, SKILLS, STATIONS, SHOPS, NPCS, OBJECTS, TABS, CLASSES, STYLES, defIcon, defTab } from '../registry';
import type { DialogLine, DialogChoice, TabArea, ItemDef } from '../types';
import { lvl, XPT, canCraft, startCraft } from '../skills';
import { cls, style, tier, maxHP, eat, enemyTop } from '../entities';
import { activeQuests, qDone, objProg, questMark, qState, questList, setFlag, objOn, turninNpc } from '../quests';
import { econ, sellPrice } from '../econ/economy';
import { net } from '../net/net';
import { r3 } from '../render/render3d';
import { mods } from '../sys/hooks';
import { cond } from '../sys/cond';

export interface ListRow { label: string; labelColor?: string; right?: string; rightColor?: string; sub?: { text: string; color?: string }[]; ok?: boolean; busy?: boolean; progress?: number; [k: string]: any }
export interface ListSpec { kind?: string; title: string; rows: ListRow[] | (() => ListRow[]); onPick(row: ListRow, index: number): void; footer?: string; onClose?(): void;
  /** custom window: own drawing / input (return true when E was consumed). rows/onPick may then be dummies. */ draw?(g: CanvasRenderingContext2D): void; update?(click: boolean): boolean; [k: string]: any }
interface Dlg { name: string; lines: DialogLine[]; i: number; onEnd: (() => void) | null; onCancel: (() => void) | null }

let g: CanvasRenderingContext2D = null as unknown as CanvasRenderingContext2D;
/** Bind the overlay canvas (browser only). */
export function initUI(cv: HTMLCanvasElement) { g = cv.getContext('2d')!; }
const PX = VW + 8, TABY = 142, CY = 172, PW = 184, PER_PAGE = 6, BAG = 28;
export const ui = {
  dlg: null as Dlg | null, win: null as (ListSpec & { page: number }) | null, tab: 'tas', banner: null as null | { s: string; t: number },
  lvlBanner: null as null | { s: string; t: number }, logs: [] as { s: string; t: number }[], zone: '', tip: '', hasSave: false, scale: 1,
  PX, CY, PW, txt, box, drawIcon,
  /** Live NPC position in px (schedules override this); null = not visible here. */
  npcPos: (id: string): { x: number; y: number } | null => { const n = NPCS.get(id); return { x: (n.x + 0.5) * T, y: (n.y + 0.5) * T }; },
  /** Overlay context for custom drawing. */ ctx: () => g
} as any;

/** Short message in the bottom-left log (max 4, fades after 7 s). */
export function log(s: string) { ui.logs.unshift({ s, t: 7 }); if (ui.logs.length > 4) ui.logs.pop(); }
/** Big centred banner text for a few seconds. */
export function toast(s: string, t?: number) { ui.banner = { s, t: t || 2.5 }; }

// ---------- drawing primitives (exported for tabs/content) ----------
function txt(s: string, x: number, y: number, size: number, color?: string, align?: CanvasTextAlign) { g.font = font(size); g.textAlign = align || 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.7)'; g.fillText(s, x + 1, y + 1.5); g.fillStyle = color || '#fff'; g.fillText(s, x, y); }
function box(x: number, y: number, w: number, h: number, fill: string, stroke?: string | null) { g.fillStyle = fill; g.fillRect(x, y, w, h); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5); } }
function drawIcon(id: string, x: number, y: number) {
  const it = ITEMS.get(id); g.save(); g.translate(x, y);
  (ICONS[it.icon] || ICONS.blob)(g, it);
  g.restore();
}

// ---------- icons ----------
defIcon('log', (g: CanvasRenderingContext2D, it: ItemDef) => { g.fillStyle = it.color; g.fillRect(-13, -6, 26, 12); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-13, 2, 26, 4); g.fillStyle = '#e0c08a'; g.beginPath(); g.ellipse(11, 0, 4, 6, 0, 0, TAU); g.fill(); });
defIcon('ore', (g: CanvasRenderingContext2D, it: ItemDef) => { g.fillStyle = '#7c7a86'; g.beginPath(); g.moveTo(-12, 8); g.lineTo(-9, -6); g.lineTo(2, -11); g.lineTo(12, -3); g.lineTo(10, 9); g.closePath(); g.fill(); g.fillStyle = it.color; g.fillRect(-6, -3, 5, 5); g.fillRect(3, 0, 5, 5); g.fillRect(-1, -8, 4, 4); });
defIcon('bar', (g: CanvasRenderingContext2D, it: ItemDef) => { g.fillStyle = it.color; g.beginPath(); g.moveTo(-13, 7); g.lineTo(-8, -6); g.lineTo(8, -6); g.lineTo(13, 7); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-7, -5, 14, 3); });
defIcon('shrimp', (g: CanvasRenderingContext2D, it: ItemDef) => { g.strokeStyle = it.color; g.lineWidth = 6; g.beginPath(); g.arc(0, 1, 8, 2.4, 6.6); g.stroke(); g.fillStyle = '#17151c'; g.fillRect(5, -6, 2, 2); });
defIcon('fish', (g: CanvasRenderingContext2D, it: ItemDef) => { g.fillStyle = it.color; g.beginPath(); g.ellipse(-2, 0, 11, 6, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(7, 0); g.lineTo(14, -7); g.lineTo(14, 7); g.closePath(); g.fill(); g.fillStyle = '#17151c'; g.fillRect(-8, -2, 2, 2); });
defIcon('blob', (g: CanvasRenderingContext2D, it: ItemDef) => { g.fillStyle = it.color; g.beginPath(); g.ellipse(0, 3, 11, 8, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-6, -2, 4, 3); });
defIcon('bone', (g: CanvasRenderingContext2D, it: ItemDef) => { g.fillStyle = it.color; g.save(); g.rotate(-0.6); g.fillRect(-11, -2, 22, 5); g.beginPath(); g.arc(-11, -2, 3.5, 0, TAU); g.arc(-11, 3, 3.5, 0, TAU); g.arc(11, -2, 3.5, 0, TAU); g.arc(11, 3, 3.5, 0, TAU); g.fill(); g.restore(); });

// ---------- list window (stations, shops, ...) ----------
/** Open a modal list. spec: {title, rows: array | () => array, onPick(row, index), footer?, onClose?}
    row: {label, labelColor, right, rightColor, sub:[{text,color}], ok (green border), busy, progress 0..1} */
ui.openList = function (spec: ListSpec) { ui.win = Object.assign({ page: 0 }, spec); };
/** Close the open list window (station/shop/bank). */
export function closeWindow() { const w = ui.win; ui.win = null; if (w && w.onClose) w.onClose(); }
ui.closeWindow = closeWindow;
const winRows = (w: ListSpec) => typeof w.rows === 'function' ? w.rows() : w.rows;
function pageRows(w: ListSpec & { page: number }) { const all = winRows(w), pages = Math.max(1, Math.ceil(all.length / PER_PAGE)); w.page = clamp(w.page, 0, pages - 1); return { all, pages, rows: all.slice(w.page * PER_PAGE, w.page * PER_PAGE + PER_PAGE) }; }
const rowRect = (i: number) => ({ x: 110, y: 150 + i * 58, w: 540, h: 52 });
/** Per-frame input for the open window. Returns true when it consumed E (closed). */
ui.updWindow = function (click: boolean): boolean {
  const w = ui.win;
  if (w.update) return w.update(click);
  const pr = pageRows(w);
  for (let i = 0; i < pr.rows.length; i++) {
    if (pressed['Digit' + (i + 1)] || pressed['Numpad' + (i + 1)] || (click && inRect(rowRect(i)))) { w.onPick(pr.rows[i], w.page * PER_PAGE + i); if (ui.win !== w) return false; }
  }
  if (pr.pages > 1) { if (pressed.BracketRight || pressed.PageDown) w.page++; if (pressed.BracketLeft || pressed.PageUp) w.page--; }
  if (pressed.Escape || pressed.KeyE) { ui.closeWindow(); game.P.action = null; return true; }
  return false;
};
function drawWindow() {
  const w = ui.win; if (w.draw) { w.draw(g); return; }
  const pr = pageRows(w), n = pr.rows.length;
  box(96, 96, 568, 82 + n * 58, 'rgba(12,11,17,.94)', '#c9a54a');
  txt(w.title, VW / 2, 122, 16, '#f2d27c');
  pr.rows.forEach((row, i) => {
    const r = rowRect(i), hv = inRect(r);
    box(r.x, r.y, r.w, r.h, row.busy ? '#3a3420' : hv ? '#2e2a3d' : '#1b1924', row.ok ? '#6fe07a' : '#35303f');
    txt('[' + (i + 1) + ']  ' + row.label, r.x + 12, r.y + 16, 9, row.labelColor || '#fff', 'left');
    if (row.right) txt(row.right, r.x + r.w - 12, r.y + 16, 7, row.rightColor || '#a9a3c0', 'right');
    let x = r.x + 12;
    for (const s of row.sub || []) { txt(s.text, x, r.y + 37, 7, s.color || '#a9a3c0', 'left'); g.font = font(7); x += g.measureText(s.text).width + 18; }
    if (row.busy && row.progress !== undefined) { g.fillStyle = '#f2c94c'; g.fillRect(r.x + 2, r.y + r.h - 5, (r.w - 4) * Math.min(1, row.progress), 3); }
  });
  const foot = (w.footer || 'Klik of druk op het cijfer. E of lopen = sluiten.') + (pr.pages > 1 ? '   [ ] pagina ' + (w.page + 1) + '/' + pr.pages : '');
  txt(foot, VW / 2, 96 + 82 + n * 58 - 18, 7, '#8a84a0');
}

/** Crafting menu for a station id. */
ui.openStation = function (id: string) {
  const st = STATIONS.get(id);
  ui.openList({
    kind: 'station', station: id, title: st.name,
    rows: () => st.recipes.map((rec): ListRow => {
      const S = game.S, P = game.P, own = rec.gear && S.gear[rec.gear[0]] >= rec.gear[1], ok = canCraft(rec), lv = lvl(rec.skill) >= rec.req;
      const busy = !!(P.action && P.action.kind === 'craft' && P.action.rec === rec);
      const sub = own ? [{ text: 'Al in bezit', color: '#6f6883' }] : Object.keys(rec.in).map(it => { const have = S.inv[it] || 0; return { text: ITEMS.get(it).name + ' ' + have + '/' + rec.in[it], color: have >= rec.in[it] ? '#6fe07a' : '#ff9a8a' }; });
      return { rec, label: rec.name, labelColor: own ? '#6f6883' : ok ? '#fff' : '#a9a3c0', right: SKILLS.get(rec.skill).name + ' ' + rec.req, rightColor: lv ? '#6fe07a' : '#ff9a8a', sub, ok, busy, progress: busy && P.action ? P.action.t / P.action.dur : undefined };
    }),
    onPick: (row: ListRow) => startCraft(row.rec)
  });
};
/** Shop window for a shop id (defShop). Buys with S.gold; sells for half price when shop.buys. */
ui.openShop = function (id: string) {
  const sh = SHOPS.get(id);
  ui.openList({
    kind: 'shop', shop: id, title: sh.name, footer: 'Klik of cijfer = kopen/verkopen. E = sluiten.',
    rows: () => {
      const S = game.S, rows: ListRow[] = [];
      for (const s of sh.stock) { const it = ITEMS.get(s.item), n = s.n || 1, can = S.gold >= s.price; rows.push({ buy: s.item, label: (n > 1 ? n + 'x ' : '') + it.name, right: s.price + ' goud', rightColor: can ? '#6fe07a' : '#ff9a8a', sub: [{ text: 'In bezit: ' + (S.inv[s.item] || 0) }], ok: can }); }
      if (sh.buys) for (const iid of ITEMS.order) { const it = ITEMS.get(iid); if (!(S.inv[iid] > 0) || !it.price) continue; rows.push({ sell: iid, label: 'Verkoop ' + it.name + ' (' + S.inv[iid] + ')', right: '+' + sellPrice(iid) + ' goud', rightColor: '#f2c94c', ok: true }); }
      return rows;
    },
    onPick(row: ListRow) {
      if (row.buy) { if (econ.buy(id, row.buy)) sfx(700, 0.06, 'square', 0.04, 200); else { log('Ge hebt niet genoeg goud of uw tas is vol.'); sfx(120, 0.1, 'square', 0.03); } }
      else if (row.sell && econ.sell(id, row.sell)) sfx(500, 0.06, 'square', 0.04, 200);
    }
  });
};
/** Bank window: deposit/withdraw one at a time (all goes through econ). */
ui.openBank = function () {
  ui.openList({
    kind: 'bank', title: 'BANK', footer: 'Klik of cijfer = 1 stuk verplaatsen. E = sluiten.',
    rows: () => {
      const S = game.S, rows: ListRow[] = [];
      for (const iid of ITEMS.order) if (S.inv[iid] > 0) rows.push({ dep: iid, label: 'Wegleggen: ' + ITEMS.get(iid).name, right: 'tas ' + S.inv[iid], ok: true });
      for (const iid of ITEMS.order) if (S.bank[iid] > 0) rows.push({ wd: iid, label: 'Ophalen: ' + ITEMS.get(iid).name, right: 'bank ' + S.bank[iid], rightColor: '#f2c94c', ok: true });
      return rows;
    },
    onPick(row: ListRow) {
      const ok = row.dep ? econ.deposit(row.dep, 1) : econ.withdraw(row.wd, 1);
      sfx(ok ? 600 : 120, 0.06, 'square', 0.03);
    }
  });
};

// ---------- dialogue ----------
const lineText = (l: DialogLine) => typeof l === 'string' ? l : l.text;
function dlgLayout() {
  const d = ui.dlg, line = d.lines[d.i], ch = ((line && line.choices) || []).filter((c: DialogChoice) => !c.if || cond(c.if));
  const h = 122 + ch.length * 22, y0 = H - 16 - h;
  return { line, ch, h, y0, rect: (j: number) => ({ x: 36, y: y0 + 96 + j * 22, w: VW - 72, h: 20 }) };
}
function dlgAdvance() {
  const d = ui.dlg; d.i++; sfx(440, 0.04, 'square', 0.03);
  if (d.i >= d.lines.length) { const f = d.onEnd; ui.dlg = null; if (f) f(); }
}
function dlgChoose(c: DialogChoice) {
  const d = ui.dlg;
  if (c.req && !cond(c.req)) { sfx(120, 0.1, 'square', 0.03); return; }
  sfx(520, 0.05, 'square', 0.03);
  if (c.flags) for (const f in c.flags) setFlag(f, c.flags[f]);
  if (c.fn) c.fn(c);
  emit('dialog:choice', c);
  if (c.decline) { ui.dlg = null; if (d.onCancel) d.onCancel(); return; }
  if (c.then) d.lines.splice(d.i + 1, 0, ...c.then.filter(l => typeof l === 'string' || !l.if || cond(l.if)));
  dlgAdvance();
}
ui.updDialog = function () {
  const L = dlgLayout();
  if (L.ch.length) {
    for (let j = 0; j < L.ch.length && j < 9; j++) if (pressed['Digit' + (j + 1)] || pressed['Numpad' + (j + 1)] || (mouse.clicked && inRect(L.rect(j)))) { dlgChoose(L.ch[j]); return; }
  } else if (pressed.KeyE || pressed.Enter || pressed.Space || mouse.clicked) dlgAdvance();
};
function drawDialog() {
  const d = ui.dlg, L = dlgLayout();
  box(20, L.y0, VW - 40, L.h, 'rgba(12,11,17,.92)', '#c9a54a');
  txt((L.line && L.line.speaker) || d.name, 40, L.y0 + 22, 14, '#f2d27c', 'left');
  wrapText(lineText(L.line), 82).forEach((l: string, j: number) => txt(l, 40, L.y0 + 50 + j * 19, 8, '#fff', 'left'));
  L.ch.forEach((c: DialogChoice, j: number) => { const r = L.rect(j), hv = inRect(r), ok = !c.req || cond(c.req); if (hv && ok) box(r.x, r.y, r.w, r.h, 'rgba(46,42,61,.9)'); txt('[' + (j + 1) + ']  ' + c.text + (ok ? '' : '  (' + (c.reqText || 'nog niet mogelijk') + ')'), r.x + 6, r.y + 10, 8, !ok ? '#6f6883' : hv ? '#ffe08a' : '#f2c94c', 'left'); });
  if (!L.ch.length && Math.floor(game.time * 2) % 2 === 0) txt('[E] verder', VW - 40, H - 30, 7, '#a9a3c0', 'right');
}

// ---------- side panel tabs ----------
const invIds = () => ITEMS.order.filter(id => game.S.inv[id] > 0);
defTab({
  id: 'tas', name: 'TAS', order: 10,
  draw(a: TabArea) {
    const S = game.S, ids = invIds();
    for (let i = 0; i < BAG; i++) {
      const x = a.x + (i % 4) * 46, y = a.y + Math.floor(i / 4) * 33, id = ids[i];
      const hv = !!id && mouse.x >= x && mouse.x < x + 42 && mouse.y >= y && mouse.y < y + 31;
      box(x, y, 42, 31, hv ? '#2e2a3d' : '#100e15', '#2f2b3a');
      if (id) { drawIcon(id, x + 21, y + 14); txt(String(S.inv[id]), x + 38, y + 25, 6, '#ffe08a', 'right'); if (hv) { const it = ITEMS.get(id); ui.tip = it.name + (it.heal ? ' (+' + it.heal + ' HP, klik)' : ''); } }
    }
    const tw = tier(S.gear.wep), ta = tier(S.gear.arm), y0 = a.y + 7 * 33 + 12;
    txt('Wapens', a.x, y0, 7, '#8a84a0', 'left'); txt(tw.name, a.x + PW, y0, 7, tw.color, 'right');
    txt('Harnas', a.x, y0 + 15, 7, '#8a84a0', 'left'); txt(S.gear.arm ? ta.name : 'Geen', a.x + PW, y0 + 15, 7, S.gear.arm ? ta.color : '#6f6883', 'right');
    txt('Goud', a.x, y0 + 30, 7, '#8a84a0', 'left'); txt(String(S.gold || 0), a.x + PW, y0 + 30, 7, '#f2c94c', 'right');
    txt('E actie   F eten   1/2/3 wapen', a.x + 92, y0 + 49, 6, '#77718c');
    txt('Spatie dash   klik aanvallen   rechtermuis camera', a.x + 92, y0 + 62, 5, '#77718c');
    wrapText(ui.tip, 28).slice(0, 2).forEach((l: string, j: number) => txt(l, a.x + 92, y0 + 80 + j * 13, 7, '#fff'));
  },
  click(mx: number, my: number, a: TabArea) {
    const ids = invIds();
    for (let i = 0; i < ids.length && i < BAG; i++) {
      const x = a.x + (i % 4) * 46, y = a.y + Math.floor(i / 4) * 33;
      if (mx >= x && mx < x + 42 && my >= y && my < y + 31) { if (ui.bagClick && ui.bagClick(ids[i])) return; if (ITEMS.get(ids[i]).heal) eat(ids[i]); else if (ui.useItem) ui.useItem(ids[i]); return; }
    }
  }
});
defTab({
  id: 'skills', name: 'SKILLS', order: 20,
  draw(a: TabArea) {
    const S = game.S;
    const rh = Math.min(37, Math.floor((a.h - 8) / Math.max(1, SKILLS.order.length)));
    SKILLS.order.forEach((sid: string, i: number) => {
      const y = a.y + i * rh, L = lvl(sid), x0 = XPT[L], x1 = XPT[L + 1] || x0 + 1, xp = S.xp[sid] || 0, fav = cls().fav === sid;
      txt(SKILLS.get(sid).name + (fav ? ' *' : ''), a.x, y + 7, 7, fav ? '#ffe08a' : '#fff', 'left'); txt('lv ' + L, a.x + PW, y + 7, 7, '#f2c94c', 'right');
      g.fillStyle = '#0b0a10'; g.fillRect(a.x, y + 17, PW, 7); g.fillStyle = '#5fb4ff'; g.fillRect(a.x, y + 17, PW * clamp((xp - x0) / (x1 - x0), 0, 1), 7);
      if (rh >= 34) txt((xp - x0) + ' / ' + (x1 - x0) + ' xp', a.x + 92, y + 31, 5, '#77718c');
      else if (mouse.x >= a.x && mouse.x < a.x + PW && mouse.y >= y && mouse.y < y + rh) ui.tip = (xp - x0) + ' / ' + (x1 - x0) + ' xp' + (ui.skillTip ? ui.skillTip(sid) : '');
    });
  }
});
defTab({
  id: 'quests', name: 'QUESTS', order: 30,
  draw(a: TabArea) {
    const S = game.S; let y = a.y + 8;
    const aq = activeQuests();
    if (!aq.length) { wrapText(workMark() ? workHint() + ' voor u. Zoek het uitroepteken.' : 'Geen open quests.', 28).forEach(l => { txt(l, a.x, y, 7, '#a9a3c0', 'left'); y += 15; }); y += 8; }
    for (const q of aq) {
      txt(q.name, a.x, y, 8, '#f2c94c', 'left'); y += 17;
      if (qDone(q)) wrapText('Ga terug naar ' + NPCS.get(turninNpc(q)).name + '.', 28).forEach(l => { txt(l, a.x, y, 7, '#6fe07a', 'left'); y += 14; });
      else for (const o of q.obj.filter(objOn)) wrapText(o.l + ' ' + objProg(q, o) + '/' + o.n + (ui.objSuffix ? ui.objSuffix(q, o) : ''), 28).forEach(l => { txt(l, a.x, y, 7, '#fff', 'left'); y += 14; });
      y += 10;
    }
    const all = questList(), done = all.filter(q => qState(q.id) === 'done').length;
    txt('Voltooid ' + done + '/' + all.length, a.x, H - 34, 7, '#8a84a0', 'left');
    txt('Gevallen ' + S.deaths + 'x', a.x, H - 18, 7, '#8a84a0', 'left');
  }
});
const tabStep = () => Math.floor((PW + 2) / TABS.length);
const tabArea = () => ({ x: PX, y: CY, w: PW, h: H - CY });
ui.panelClick = function () {
  const m = mouse;
  if (m.y >= TABY && m.y < TABY + 24) { const i = Math.floor((m.x - PX) / tabStep()); if (i >= 0 && i < TABS.length) { ui.tab = TABS[i].id; sfx(440, 0.04, 'square', 0.03); } return; }
  const t = TABS.find(t => t.id === ui.tab);
  if (t && t.click) t.click(m.x, m.y, tabArea());
};

// ---------- quest hints ----------
const npcsHere = () => NPCS.order.filter(id => NPCS.get(id).region === game.R.id);
const workMark = () => npcsHere().some(id => questMark(id) === '!');
const workHint = () => game.R.def.workHint || 'Iemand heeft werk';

// ---------- in-game overlay ----------
function drawWorldOverlay() {
  const P = game.P, S = game.S, proj = r3.proj;
  for (const r of net.remote.values()) {
    if (!r.here || Math.abs(r.x - P.x) > 900 || Math.abs(r.y - P.y) > 700) continue;
    const p = proj(r.x, r.y, 2.55); if (!p) continue;
    txt(net.name(r), p.x, p.y - 8, 7, '#8fe3ff');
    g.fillStyle = 'rgba(10,9,14,.8)'; g.fillRect(p.x - 20, p.y + 1, 40, 6); g.fillStyle = '#c93a3f'; g.fillRect(p.x - 19, p.y + 2, 38 * clamp(r.hp / r.mh, 0, 1), 4);
  }
  for (const e of game.enemies) {
    if (e.dead || e.def.boss) continue;
    if (Math.abs(e.x - P.x) > 760 || Math.abs(e.y - P.y) > 620) continue;
    const p = proj(e.x, e.y, enemyTop(e)); if (!p || p.x < 0 || p.x > VW || p.y < 0 || p.y > H) continue;
    if (e.hp < e.max) { g.fillStyle = 'rgba(10,9,14,.8)'; g.fillRect(p.x - 17, p.y - 3, 34, 6); g.fillStyle = '#e5484d'; g.fillRect(p.x - 16, p.y - 2, 32 * Math.max(0, e.hp) / e.max, 4); }
    else if (dist(e, P) < 330) txt(e.def.name + ' (lv ' + e.def.lvl + ')', p.x, p.y, 7, e.def.lvl > lvl(style().skill) + 4 ? '#ff9a8a' : '#e8e4f4');
  }
  for (const id of npcsHere()) {
    const n = NPCS.get(id), np = ui.npcPos(id); if (!np) continue; const nx = np.x, ny = np.y;
    if (Math.hypot(nx - P.x, ny - P.y) > 620) continue;
    const p = proj(nx, ny, 2.45); if (!p) continue;
    txt(n.name, p.x, p.y, 7, '#fff');
    const m = questMark(id); if (m) txt(m, p.x, p.y - 22 + Math.sin(game.time * 5) * 3, 20, m === '?' ? '#6fe07a' : '#f2c94c');
  }
  for (const f of mods.overlay) f(g);
  for (const f of game.floats) { const p = proj(f.x, f.y, f.h); if (!p) continue; g.globalAlpha = Math.min(1, f.t * 2); txt(f.s, p.x, p.y, 8, f.c); }
  g.globalAlpha = 1;
  if (P.action && game.state === 'play') {
    const A = P.action, p = proj(P.x, P.y, 2.45);
    if (p) { g.fillStyle = 'rgba(10,9,14,.8)'; g.fillRect(p.x - 22, p.y - 4, 44, 8); g.fillStyle = '#f2c94c'; g.fillRect(p.x - 21, p.y - 3, 42 * Math.min(1, A.t / A.dur), 6); }
  }
  void S;
}
function drawHUD() {
  const P = game.P, S = game.S, m = maxHP();
  box(12, 12, 194, 24, 'rgba(10,9,14,.7)', 'rgba(255,255,255,.18)');
  g.fillStyle = '#c93a3f'; g.fillRect(15, 15, 188 * clamp(P.hp / m, 0, 1), 18);
  txt('HP ' + Math.max(0, P.hp) + ' / ' + m, 109, 24.5, 8, '#fff');
  const n = net.othersTotal();
  if (n) { const h = net.othersHere(); txt('Samen online: ' + (n + 1) + ' spelers' + (h < n ? ' (' + (h + 1) + ' hier)' : ''), 12, 58, 7, '#8fe3ff', 'left'); }
  else { const t = net.statusText(); txt(t[0], 12, 58, 6, t[1], 'left'); }
  g.fillStyle = 'rgba(10,9,14,.7)'; g.fillRect(12, 40, 96, 5); g.fillStyle = P.dashCd <= 0 ? '#5fb4ff' : '#3a5f86'; g.fillRect(12, 40, 96 * clamp(1 - P.dashCd / 0.9, 0, 1), 5);
  STYLES.order.forEach((sid: string, i: number) => {
    const st = STYLES.get(sid), x = 12 + i * 78, y = H - 44, on = S.style === i;
    box(x, y, 74, 32, on ? 'rgba(46,42,61,.9)' : 'rgba(10,9,14,.65)', on ? '#f2c94c' : 'rgba(255,255,255,.18)');
    txt((i + 1) + '  ' + st.name, x + 37, y + 11, 7, on ? '#fff' : '#bdb7d2');
    txt('lv ' + lvl(st.skill), x + 37, y + 23, 6, on ? '#f2c94c' : '#8a84a0');
  });
  let ly = H - 58;
  for (const l of ui.logs) { if (l.t <= 0) continue; g.globalAlpha = Math.min(1, l.t); txt(l.s, 14, ly, 7, '#f0ecf8', 'left'); ly -= 16; }
  g.globalAlpha = 1;
  const aq = activeQuests();
  if (aq.length) {
    const q = aq[0]; let y = 20;
    txt(q.name, VW - 14, y, 8, '#f2c94c', 'right'); y += 17;
    if (qDone(q)) txt('Terug naar ' + NPCS.get(turninNpc(q)).name, VW - 14, y, 7, '#6fe07a', 'right');
    else for (const o of q.obj.filter(objOn)) { txt(o.l + ' ' + objProg(q, o) + '/' + o.n + (ui.objSuffix ? ui.objSuffix(q, o) : ''), VW - 14, y, 7, '#fff', 'right'); y += 15; }
  } else if (workMark()) txt(workHint() + ' (!)', VW - 14, 20, 7, '#f2c94c', 'right');
  const near = game.near;
  if (near && !ui.dlg && !ui.win && !P.action) {
    const d = OBJECTS.get(near.o.k); let pr = d.prompt ? d.prompt(near.o) : '[E]';
    if (typeof pr === 'string') pr = [pr, '#fff'];
    g.font = font(8); const w = g.measureText(pr[0]).width + 30; box(VW / 2 - w / 2, H - 96, w, 28, 'rgba(10,9,14,.78)', 'rgba(255,255,255,.2)'); txt(pr[0], VW / 2, H - 82, 8, pr[1]);
  }
  const b = game.enemies.find(e => e.def.boss && !e.dead && e.mode === 'chase');
  if (b) { g.fillStyle = 'rgba(10,9,14,.8)'; g.fillRect(VW / 2 - 200, 62, 400, 12); g.fillStyle = '#d64545'; g.fillRect(VW / 2 - 198, 64, 396 * Math.max(0, b.hp) / b.max, 8); txt(b.def.name.toUpperCase() + (b.phaseName ? ' - ' + b.phaseName : ''), VW / 2, 48, 14, '#fff');
    g.fillStyle = '#f2d27c'; for (const f of b.def.phaseMarks || []) g.fillRect(VW / 2 - 198 + 396 * f - 1, 62, 2, 12); }
  for (const f of mods.hud) f(g);
  if (ui.banner) { g.globalAlpha = Math.min(1, ui.banner.t); txt(ui.banner.s, VW / 2, 112, 20, '#f2d27c'); g.globalAlpha = 1; }
  if (ui.lvlBanner) { g.globalAlpha = Math.min(1, ui.lvlBanner.t); box(VW / 2 - 180, 146, 360, 36, 'rgba(10,9,14,.82)', '#f2c94c'); txt(ui.lvlBanner.s, VW / 2, 164, 9, '#ffe08a'); g.globalAlpha = 1; }
}
function drawPanel() {
  const P = game.P, R = game.R;
  box(VW, 0, W - VW, H, '#15131c', null); g.fillStyle = '#3a3546'; g.fillRect(VW, 0, 2, H);
  let mw = PW, mh = Math.round(PW * R.h / R.w);
  if (mh > 126) { mh = 126; mw = Math.round(126 * R.w / R.h); }
  const mx = PX + (PW - mw) / 2;
  g.fillStyle = '#0b0a10'; g.fillRect(mx - 2, 6, mw + 4, mh + 4);
  if (R.mini) { g.imageSmoothingEnabled = false; g.drawImage(R.mini, mx, 8, mw, mh); g.imageSmoothingEnabled = true; }
  const sx = mw / (R.w * T), sy = mh / (R.h * T);
  for (const id of npcsHere()) { const m = questMark(id), np = ui.npcPos(id); if (m && np) { g.fillStyle = m === '?' ? '#6fe07a' : '#f2c94c'; g.fillRect(mx + np.x * sx - 2, 8 + np.y * sy - 2, 5, 5); } }
  const px = mx + P.x * sx, py = 8 + P.y * sy;
  g.save(); g.translate(px, py); g.rotate(-cam.yaw); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-9, -16); g.lineTo(9, -16); g.closePath(); g.fill(); g.restore();
  for (const f of mods.minimap) f(g, mx, 8, sx, sy);
  for (const r of net.remote.values()) { if (!r.here) continue; g.fillStyle = '#8fe3ff'; g.fillRect(mx + r.x * sx - 2.5, 8 + r.y * sy - 2.5, 5, 5); }
  g.fillStyle = '#fff'; g.fillRect(px - 2.5, py - 2.5, 5, 5);
  const step = tabStep();
  TABS.forEach((t, i) => { const on = ui.tab === t.id; box(PX + i * step, TABY, step - 2, 24, on ? '#2e2a3d' : '#100e15', on ? '#f2c94c' : '#3a3546'); txt(t.name, PX + i * step + (step - 2) / 2, TABY + 12.5, 6, on ? '#fff' : '#8a84a0'); });
  ui.tip = '';
  const t = TABS.find(t => t.id === ui.tab) || TABS[0];
  t.draw(tabArea());
}

// ---------- menus ----------
ui.titleBtn = (i: number) => ({ x: W / 2 - 170, y: 330 + i * 56, w: 340, h: 44 });
ui.cardRect = function (i: number) {
  const n = CLASSES.order.length;
  let cx = W / 2 + (i - (n - 1) / 2) * 210;
  const pos = r3.ok && r3.classHeroX(i);
  if (pos) { const p = r3.proj(pos.x / SC, pos.z / SC, 0); if (p) cx = p.x; }
  return { x: cx - 104, y: 332, w: 208, h: 150 };
};
ui.hoverCard = function () {
  const m = mouse;
  for (let i = 0; i < CLASSES.order.length; i++) { const r = ui.cardRect(i); if (m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y - 210 && m.y <= r.y + r.h) return i; }
  return -1;
};
function drawTitle() {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(8,8,14,.15)'); gr.addColorStop(0.6, 'rgba(8,8,14,.55)'); gr.addColorStop(1, 'rgba(8,8,14,.85)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  txt('KAIZEN', W / 2, 150, 70, '#f2d27c');
  txt('HET LAND VAN STILSTAND', W / 2, 222, 20, '#efe8d8');
  txt('Elke dag 1% beter.', W / 2, 262, 10, '#cfc8b8');
  const labels = ui.hasSave ? ['VERDER SPELEN', 'NIEUW SPEL'] : ['NIEUW SPEL'];
  labels.forEach((l, i) => { const r = ui.titleBtn(i), hv = inRect(r); box(r.x, r.y, r.w, r.h, hv ? 'rgba(60,52,30,.9)' : 'rgba(14,12,18,.8)', hv || i === 0 ? '#c9a54a' : 'rgba(255,255,255,.25)'); txt(l, W / 2, r.y + r.h / 2 + 1, 14, '#fff'); });
  if (ui.hasSave) txt('Een nieuw spel overschrijft uw opgeslagen spel.', W / 2, 460, 7, '#a9a3b8');
  txt('Uw spel wordt automatisch opgeslagen in deze browser.', W / 2, 484, 7, '#a9a3b8');
}
function drawClass() {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(8,8,14,.55)'); gr.addColorStop(0.25, 'rgba(8,8,14,0)'); gr.addColorStop(0.62, 'rgba(8,8,14,0)'); gr.addColorStop(1, 'rgba(8,8,14,.85)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  txt('WIE IS KAIZEN?', W / 2, 46, 22, '#f2d27c');
  txt('Ge kunt later alle wapens en skills trainen. Dit kiest uw sterkste kant.', W / 2, 82, 8, '#e8e2d4');
  const hv = ui.hoverCard();
  CLASSES.order.forEach((id, i) => {
    const c = CLASSES.get(id), r = ui.cardRect(i), on = hv === i;
    box(r.x, r.y, r.w, r.h, on ? 'rgba(46,40,24,.92)' : 'rgba(12,11,17,.82)', on ? '#c9a54a' : 'rgba(255,255,255,.2)');
    txt(c.name, r.x + r.w / 2, r.y + 24, 15, '#fff');
    txt('HP ' + c.hp + '   snelheid ' + c.speed, r.x + r.w / 2, r.y + 54, 7, '#f2c94c');
    wrapText(c.desc, 30).forEach((l: string, j: number) => txt(l, r.x + r.w / 2, r.y + 82 + j * 17, 7, '#d4cee4'));
    txt(String(i + 1), r.x + 14, r.y + 16, 7, '#77718c');
  });
  txt('Klik op een held of druk 1 / 2 / 3', W / 2, 506, 8, '#cfc8b8');
}
function drawDead() {
  g.fillStyle = 'rgba(8,7,12,' + clamp((2.8 - game.deadT) / 1.2, 0, 0.8) + ')'; g.fillRect(0, 0, VW, H);
  txt('GEVALLEN', VW / 2, H / 2 - 30, 40, '#e5484d');
  txt('Ge wordt wakker in het dorp. Niets verloren, behalve tijd.', VW / 2, H / 2 + 22, 8, '#e8e2f0');
}
function drawWin() {
  const S = game.S;
  g.fillStyle = 'rgba(8,7,12,.86)'; g.fillRect(0, 0, W, H);
  const m = Math.floor(S.time / 60);
  txt('STILSTAND VERSLAGEN', W / 2, 130, 32, '#f2d27c');
  txt('Het dorp beweegt weer.', W / 2, 186, 11, '#fff');
  const tot = SKILLS.order.reduce((a: number, s: string) => a + lvl(s), 0);
  txt('Speeltijd ' + Math.floor(m / 60) + 'u ' + (m % 60) + 'm   -   totaal level ' + tot + '   -   ' + S.deaths + 'x gevallen', W / 2, 232, 8, '#e8e2f0');
  txt('Een game van Kaizen.', W / 2, 296, 10, '#bdb7c8');
  txt('Klaar zijt ge nooit. Uw skills gaan tot 99.', W / 2, 322, 8, '#bdb7c8');
  if (Math.floor(game.time * 2) % 2 === 0) txt('KLIK OM VERDER TE SPELEN', W / 2, 410, 14, '#fff');
}

/** Per-frame timers for banners, logs. */
ui.tick = function (dt: number) {
  if (ui.banner) { ui.banner.t -= dt; if (ui.banner.t <= 0) ui.banner = null; }
  if (ui.lvlBanner) { ui.lvlBanner.t -= dt; if (ui.lvlBanner.t <= 0) ui.lvlBanner = null; }
  for (const l of ui.logs) l.t -= dt;
};
ui.reset = function () { ui.dlg = null; ui.win = null; ui.banner = null; ui.lvlBanner = null; ui.zone = ''; ui.tab = 'tas'; ui.logs = []; };

ui.draw = function () {
  const lb = document.getElementById('lobby')!, want = game.state === 'title' && r3.ok ? 'block' : 'none';
  if (lb.style.display !== want) lb.style.display = want;
  const ac = document.getElementById('acc'); if (ac && ac.style.display !== want) ac.style.display = want;
  g.setTransform(ui.scale, 0, 0, ui.scale, 0, 0); g.clearRect(0, 0, W, H); g.globalAlpha = 1;
  if (!r3.ok) {
    g.fillStyle = '#0f0d15'; g.fillRect(0, 0, W, H);
    txt('KAIZEN', W / 2, 180, 40, '#f2c94c');
    txt('Deze game heeft WebGL nodig. Open hem in een recente Chrome, Edge, Firefox of Safari.', W / 2, 280, 9, '#fff');
    return;
  }
  const st = game.state;
  if (st === 'title') drawTitle();
  else if (st === 'class') drawClass();
  else {
    drawWorldOverlay(); drawHUD(); drawPanel();
    if (ui.win) drawWindow();
    if (ui.dlg) drawDialog();
    if (st === 'dead') drawDead();
    else if (st === 'win') (ui.winDraw || drawWin)(g);
  }
};

/** Shorthand for content: open a generic list window. */
export const openList = (spec: ListSpec) => ui.openList(spec);
