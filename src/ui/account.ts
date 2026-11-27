/* Account panel on the title screen (DOM, like the co-op lobby): magic-link login, logout, 3 cloud character
   slots (new / play / delete with confirm). Without login the canvas buttons play as guest (local save). */
import type { SupabaseClient } from '@supabase/supabase-js';
import { CLASSES } from '../registry';
import type { SaveState } from '../types';
import { getSupabase, rpc, errCode, errText } from '../backend/client';
import { session } from '../backend/session';
import { SupabaseAuth } from '../auth/supabase';
import { setAuthService, type User } from '../auth/auth';
import { LocalStore, setSaveStore } from '../save/store';
import { CloudStore, CloudSync } from '../save/cloud';
import { migrate } from '../save/save';
import { LocalEconomy, setEconomyService } from '../econ/economy';
import { SupabaseEconomy } from '../econ/supabase';
import { game } from '../state';
import { toast } from './ui';

export interface CharRow { id: string; slot: number; name: string; class: string; total_level: number }
export interface AccountHooks { begin(S: SaveState): void; newGame(clsIndex: number): void }

/** Slot table for the UI (pure): index 0..2 -> character or null. */
export function slotTable(rows: CharRow[]): (CharRow | null)[] {
  const out: (CharRow | null)[] = [null, null, null];
  for (const r of rows) if (r.slot >= 1 && r.slot <= 3) out[r.slot - 1] = r;
  return out;
}

const guestStore = new LocalStore();
/** Guest play: local save + local economy. */
export function useGuest() {
  setSaveStore(guestStore); setEconomyService(new LocalEconomy());
  session.characterId = null; session.characterName = '';
}

type View = 'loading' | 'out' | 'sent' | 'in';
const A = {
  sb: null as SupabaseClient | null, auth: null as SupabaseAuth | null, hooks: null as AccountHooks | null,
  view: 'loading' as View, email: '', msg: '', chars: [] as CharRow[], newSlot: 0, confirmDel: '', busy: false,
  sync: null as CloudSync | null
};

function el(tag: string, attrs: Record<string, string> = {}, ...kids: (Node | string)[]) {
  const e = document.createElement(tag);
  for (const k of Object.keys(attrs)) e.setAttribute(k, attrs[k]);
  for (const k of kids) e.append(k);
  return e;
}
function btn(label: string, on: () => void, cls = '') { const b = el('button', cls ? { class: cls } : {}, label) as HTMLButtonElement; b.onclick = () => { if (!A.busy) on(); }; b.disabled = A.busy; return b; }
const clsName = (id: string) => { try { const n = CLASSES.get(id).name; return n.charAt(0) + n.slice(1).toLowerCase(); } catch (e) { return id; } };

function render() {
  const box = document.getElementById('acc'); if (!box) return;
  box.replaceChildren(el('b', {}, 'ACCOUNT'));
  if (A.view === 'loading') box.append(el('div', {}, 'Laden...'));
  else if (A.view === 'out') {
    const inp = el('input', { id: 'accMail', type: 'email', maxlength: '120', placeholder: 'Uw e-mailadres' }) as HTMLInputElement;
    inp.value = A.email; inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') void login(inp.value); });
    box.append(inp, el('div', { class: 'row' }, btn('Inloggen', () => void login(inp.value))),
      el('div', { class: 'sub' }, 'Ge krijgt een link in uw mail, geen wachtwoord nodig. Zonder account speelt ge als gast (lokaal opgeslagen).'));
  } else if (A.view === 'sent') {
    box.append(el('div', {}, 'Check uw mail! Klik op de link die we naar ', el('i', {}, A.email), ' stuurden.'),
      el('div', { class: 'row' }, btn('Ander adres', () => { A.view = 'out'; A.msg = ''; render(); })));
  } else {
    const u = session.user!;
    box.append(el('div', { class: 'row who' }, el('span', {}, 'Ingelogd als ', el('b', {}, u.name || u.email || '?')), btn('Uitloggen', () => void logout())));
    slotTable(A.chars).forEach((c, i) => {
      if (c && A.confirmDel === c.id) {
        box.append(el('div', { class: 'slot' }, el('span', {}, c.name + ' echt wissen?'), btn('Ja, wis', () => void del(c)), btn('Nee', () => { A.confirmDel = ''; render(); })));
      } else if (c) {
        box.append(el('div', { class: 'slot' }, el('span', {}, c.name, el('small', {}, ' ' + clsName(c.class) + ' - totaal ' + c.total_level)),
          btn('Speel', () => void play(c)), btn('Wis', () => { A.confirmDel = c.id; render(); })));
      } else if (A.newSlot === i + 1) {
        const nm = el('input', { id: 'accNew', maxlength: '16', placeholder: 'Naam van uw held' }) as HTMLInputElement;
        nm.addEventListener('keydown', e => e.stopPropagation());
        const row = el('div', { class: 'row' });
        CLASSES.list().forEach((k, j) => row.append(btn(clsName(k.id), () => void create(i + 1, nm.value, j))));
        box.append(el('div', { class: 'slot new' }, nm, row, btn('Annuleer', () => { A.newSlot = 0; render(); })));
        setTimeout(() => nm.focus(), 0);
      } else {
        box.append(el('div', { class: 'slot' }, el('span', { class: 'sub' }, 'Slot ' + (i + 1) + ': leeg'), btn('Nieuw', () => { A.newSlot = i + 1; A.confirmDel = ''; render(); })));
      }
    });
  }
  box.append(el('div', { id: 'accMsg' }, A.msg));
}
const say = (m: string) => { A.msg = m; render(); };
async function busy<T>(f: () => Promise<T>): Promise<T | undefined> {
  A.busy = true; render();
  try { return await f(); } catch (e) { say(errText(errCode(e))); return undefined; } finally { A.busy = false; render(); }
}

async function login(email: string) {
  A.email = email.trim();
  const nm = (document.getElementById('lbName') as HTMLInputElement | null)?.value.trim();
  await busy(async () => {
    const r = await A.auth!.signInWithEmail(A.email, nm && nm.length >= 3 ? nm : undefined);
    if (r.ok) { A.view = 'sent'; A.msg = ''; } else A.msg = r.error || errText('error');
  });
}
async function logout() { await busy(async () => { await A.auth!.signOut(); }); setUser(null); }
async function refresh() {
  const { data, error } = await A.sb!.from('characters').select('id,slot,name,class,total_level').order('slot');
  if (error) throw { message: errCode(error) };
  A.chars = (data || []) as CharRow[];
}
async function create(slot: number, name: string, clsIndex: number) {
  const r = await busy(async () => rpc<{ id: string; name: string; class: string }>(A.sb!, 'create_character', { p_slot: slot, p_name: name.trim(), p_class: CLASSES.order[clsIndex] }));
  if (!r) return;
  A.newSlot = 0; A.msg = '';
  startCloud(r.id, r.name);
  A.hooks!.newGame(clsIndex);
}
async function del(c: CharRow) {
  await busy(async () => { await rpc(A.sb!, 'delete_character', { p_character_id: c.id }); A.confirmDel = ''; await refresh(); });
}
function startCloud(id: string, name: string): CloudStore {
  const call = (fn: string, args: Record<string, unknown>) => rpc(A.sb!, fn, args);
  if (!A.sync) {
    A.sync = new CloudSync(call, () => (game.S && session.characterId ? game.S : null));
    A.sync.onError = c => { if (c === 'offline') toast('Geen verbinding: we bewaren lokaal en proberen opnieuw.', 3); else if (/_too_fast|regression/.test(c)) console.warn('save refused:', c); };
  }
  A.sync.reset(id);
  const st = new CloudStore(A.sync, id, call);
  setSaveStore(st); setEconomyService(new SupabaseEconomy(A.sync, s => toast(s, 2.5)));
  session.characterId = id; session.characterName = name;
  return st;
}
async function play(c: CharRow) {
  const st = startCloud(c.id, c.name);
  const raw = await busy(() => st.load());
  if (raw === undefined) { useGuest(); return; }
  const S = migrate(raw);
  if (S && S.cls === c.class) A.hooks!.begin(S); else A.hooks!.newGame(Math.max(0, CLASSES.order.indexOf(c.class)));
}

function setUser(u: User | null) {
  session.user = u; A.view = u ? 'in' : 'out'; A.confirmDel = ''; A.newSlot = 0;
  if (u) void busy(refresh); else render();
}

/** Boot: restore the session (also after returning from the magic link). Hidden when Supabase is not configured. */
export async function initAccount(hooks: AccountHooks) {
  A.hooks = hooks;
  const box = document.getElementById('acc'); if (!box) return;
  A.sb = await getSupabase();
  if (!A.sb) { box.remove(); return; }
  A.auth = new SupabaseAuth(A.sb); setAuthService(A.auth);
  render();
  try { setUser(await A.auth.getUser()); } catch (e) { A.view = 'out'; say(errText('offline')); }
  A.auth.onChange(u => { if ((u && u.id) !== (session.user && session.user.id)) setUser(u); });
}
