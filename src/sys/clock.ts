/* Day/night clock (§5.9): 1 in-game hour = 60 real seconds, 24-min day, starts 08:00. Phases with events,
   per-region fixed clocks (Klokkenpiek), time skip (bed, bench), weather rolls (logic only) and the
   atmosphere hook for the visual library (sky/fog/rain are NOT drawn here; by default setTimeOfDay is driven).
   Session host is authoritative in co-op (synced every 5 s). */
import { emit, on } from '../core/events';
import { game } from '../state';
import { SHOPS, defObject } from '../registry';
import { setTimeOfDay } from '../render/render3d';
import { dialog } from '../quests';
import { log, toast } from '../ui/ui';
import { sys } from './state';
import { cond, defCondTerm, cmpArg, cmp } from './cond';
import { defSystem } from './hooks';
import { onNet, netSend, coop } from './sync';

export const DAY = 1440;
export interface PhaseDef { id: string; name: string; from: number; to: number }
/** Phases in hours (wrap allowed). Replace entries to retune. */
export const PHASES: PhaseDef[] = [
  { id: 'ochtend', name: 'Ochtend', from: 5, to: 7 }, { id: 'dag', name: 'Dag', from: 7, to: 19 },
  { id: 'avond', name: 'Avond', from: 19, to: 21 }, { id: 'nacht', name: 'Nacht', from: 21, to: 5 }
];
/** Is minute-of-day m inside [from, to) hours (wraps midnight)? (pure) */
export function inHours(m: number, from: number, to: number) { const h = m / 60; return from <= to ? h >= from && h < to : h >= from || h < to; }
/** 'hh-hh' or 'hh:mm-hh:mm', comma separated windows (pure). */
export function inWindow(spec: string, m: number): boolean {
  const toH = (s: string) => { const [h, mm] = s.split(':'); return +h + (+(mm || 0)) / 60; };
  return spec.split(',').some(w => { const [a, b] = w.split('-'); return inHours(m, toH(a), toH(b)); });
}
export const phaseAt = (m: number) => (PHASES.find(p => inHours(m, p.from, p.to)) || PHASES[1]).id;

export interface AtmosphereState { minutes: number; t: number; day: number; phase: string; region: string; frozen: boolean; weather: string | null }
/** Visual library hooks: called ~4x per second with the current clock/weather state. */
export const ATMOSPHERE: ((s: AtmosphereState) => void)[] = [];
export function onAtmosphere(fn: (s: AtmosphereState) => void) { ATMOSPHERE.push(fn); }

let seated = false;
const remoteSeat = new Map<string, number>();
const sleepReq = new Map<string, { h: number; t: number }>();
export const clock = {
  /** game minutes per real second (1 = design speed). */ speed: 1,
  /** drive render3d setTimeOfDay from the clock (set false when an atmosphere library takes over). */ driveLighting: true,
  total: () => sys().clock,
  /** Region-fixed clock (RegionDef.clock) applies here? */
  frozen(): boolean { const c = game.R && game.R.def.clock; return !!c && cond(c.when); },
  /** Minute of the day as seen in the current region. */
  now(): number { const c = game.R && game.R.def.clock; return c && cond(c.when) ? c.fixed % DAY : ((sys().clock % DAY) + DAY) % DAY; },
  day: () => Math.floor(sys().clock / DAY),
  hour: () => Math.floor(clock.now() / 60),
  phase: () => phaseAt(clock.now()),
  isNight: () => clock.phase() === 'nacht',
  text(mm0?: number): string { const m = mm0 === undefined ? clock.now() : mm0, h = Math.floor(m / 60), mm = Math.floor(m % 60); return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm; },
  /** Set the time of day (keeps the day). */
  set(h: number, m = 0) { const s = sys(); s.clock = Math.floor(s.clock / DAY) * DAY + h * 60 + m; broadcast(); fire(); },
  /** Jump forward to the next hh:00 (sleeping). */
  skipTo(h: number) { const s = sys(), cur = ((s.clock % DAY) + DAY) % DAY; let add = h * 60 - cur; if (add <= 0) add += DAY; s.clock += add; broadcast(); fire(); emit('clock:skip', h); }
};
defCondTerm('time', arg => inWindow(arg, clock.now()));
defCondTerm('phase', arg => arg.split(',').includes(clock.phase()));
defCondTerm('night', () => clock.isNight());
defCondTerm('day', arg => { const [, op, n] = cmpArg('d' + arg); return cmp(clock.day(), op, n); });

// ---- weather (logic + events only) ----
export interface WeatherDef { id: string; p: number }
export const WEATHER: Record<string, WeatherDef[]> = {};
/** Weather table per region, rolled every 6 in-game hours by the session host (event 'weather' (region, id)). */
export function defWeather(region: string, list: WeatherDef[]) { WEATHER[region] = list; }
export const weather = (region = game.R ? game.R.id : '') => sys().wx[region] || (WEATHER[region] ? WEATHER[region][0].id : null);
defCondTerm('weather', arg => { const w = weather(); return !!w && arg.split(',').includes(w); });
function rollWeather() {
  const s = sys();
  for (const r in WEATHER) {
    let x = Math.random(), pick = WEATHER[r][0].id;
    for (const w of WEATHER[r]) { if (x < w.p) { pick = w.id; break; } x -= w.p; }
    if (s.wx[r] !== pick) { s.wx[r] = pick; emit('weather', r, pick); }
  }
}

// ---- events, sync ----
let lastHour = -1, lastPhase = '', lastSlot = -1, visT = 0, sendT = 0;
function fire() {
  const m = clock.now(), h = Math.floor(m / 60), ph = phaseAt(m);
  if (h !== lastHour) { const first = lastHour < 0; lastHour = h; if (!first) emit('clock:hour', h); }
  if (ph !== lastPhase) { const old = lastPhase; lastPhase = ph; emit('clock:phase', ph, old); }
}
function broadcast() { if (coop.sessionHost()) netSend('clk', { m: sys().clock, wx: sys().wx }); }
onNet('clk', (_f, p) => { if (!p || typeof p.m !== 'number' || coop.sessionHost()) return; const s = sys(); s.clock = p.m; if (p.wx && typeof p.wx === 'object') for (const r in p.wx) if (s.wx[r] !== p.wx[r]) { s.wx[r] = String(p.wx[r]); emit('weather', r, s.wx[r]); } fire(); });
onNet('seat', (f, p) => { if (p && p.on) remoteSeat.set(f, Date.now()); else remoteSeat.delete(f); });
onNet('sleep', (f, p) => { if (p && typeof p.h === 'number') { sleepReq.set(f, { h: p.h, t: Date.now() }); trySleep(); } });

export function atmosphere(): AtmosphereState {
  const m = clock.now();
  return { minutes: m, t: m / DAY, day: clock.day(), phase: phaseAt(m), region: game.R ? game.R.id : '', frozen: clock.frozen(), weather: weather() };
}
defSystem({
  id: 'clock', order: -50,
  always(dt) {
    const s = sys();
    let sp = clock.speed;
    if (seated) { const all = coop.peersHere().every(r => remoteSeat.has(r.peer)); if (all) sp *= 8; }
    s.clock += dt * sp;
    fire();
    const slot = Math.floor(s.clock / 360);
    if (slot !== lastSlot) { if (lastSlot >= 0 && coop.sessionHost()) { rollWeather(); broadcast(); } lastSlot = slot; }
    sendT -= dt; if (sendT <= 0) { sendT = 5; broadcast(); }
    visT -= dt;
    if (visT <= 0) { visT = 0.25; const a = atmosphere(); if (clock.driveLighting) setTimeOfDay(a.t); for (const f of ATMOSPHERE) f(a); }
    if (seated && game.P && game.P.spd > 1) { seated = false; netSend('seat', { on: 0 }); log('Ge staat op.'); }
  }
});
on('game:start', () => { lastHour = -1; lastPhase = ''; lastSlot = -1; seated = false; fire(); });
on('region:enter', () => { lastPhase = ''; lastHour = -1; fire(); });

// ---- shops: opening hours ----
/** Shop open now? (ShopDef.hours window + ShopDef.open cond) */
export function shopOpen(id: string): boolean {
  const sh = SHOPS.get(id);
  if (sh.open && !cond(sh.open)) return false;
  return !sh.hours || inHours(clock.now(), sh.hours[0], sh.hours[1]);
}
export const hoursText = (id: string) => { const h = SHOPS.get(id).hours; return h ? (h[0] < 10 ? '0' : '') + h[0] + ':00-' + (h[1] < 10 ? '0' : '') + h[1] + ':00' : 'altijd'; };

// ---- bed / bench objects (time skip) ----
function trySleep() {
  const me = sleepReq.get('me'); if (!me) return;
  const now = Date.now(), others = coop.peersHere();
  if (others.some(r => { const q = sleepReq.get(r.peer); return !q || now - q.t > 10000; })) { log('Wacht tot uw maat ook in bed ligt (10 s).'); return; }
  sleepReq.clear(); toast('Zzz...', 1.5);
  if (coop.sessionHost()) clock.skipTo(me.h);
}
/** Sleep until hour h (co-op: every player in the region must use a bed within 10 s). */
export function sleepUntil(h: number) { sleepReq.set('me', { h, t: Date.now() }); netSend('sleep', { h }); trySleep(); }
defObject('bed', {
  model: 'bed', minimap: '#8a5a3a',
  interact: o => dialog('Bed', [{ text: 'Hoe lang wilt ge slapen?', choices: (o.hours || [5, 20]).map((h: number) => ({ text: 'Tot ' + (h < 10 ? '0' : '') + h + ':00', fn: () => sleepUntil(h) })).concat([{ text: 'Niet slapen', decline: true }]) }]),
  prompt: () => '[E] Slapen'
});
defObject('bench', {
  model: 'bench', minimap: '#8a6a4a',
  interact: () => { seated = true; netSend('seat', { on: 1 }); log('Ge gaat zitten. De tijd gaat sneller (wandel om op te staan).'); },
  prompt: () => seated ? 'Ge zit (' + clock.text() + ')' : '[E] Zitten en wachten'
});
