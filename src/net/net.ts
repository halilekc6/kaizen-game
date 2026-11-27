/* Co-op game sync on top of a Transport. Region-aware: players only see players in the same region, and the
   enemy host of a region is the in-game player there with the smallest peer id. Non-hosts send their hits
   (sequence numbered); the host simulates enemies and publishes their state and enemy shot log. */
import { clamp, T, angLerp } from '../core/util';
import { game, inGame } from '../state';
import { CLASSES, STYLES, TIERS, WORLD } from '../registry';
import type { RemotePlayer, View } from '../types';
import type { Transport, TransportEvent } from './transport';
import { MqttTransport } from './mqtt';
import { SupabaseTransport, HybridTransport } from './supabase';
import { getSupabase } from '../backend/client';
import { session } from '../backend/session';
import { encodePresence, decodePresence, flat, maxSeq, type PeerState, type Limits } from './protocol';
import { config } from '../config';
import { style, maxHP, makeShot, applyDamage, killFx, creditKill, hitAge, nearestPlayer, spawnEShot } from '../entities';
import { actionTool, TOOLS } from '../skills';
import { r3 } from '../render/render3d';

interface Remote extends RemotePlayer { st0: PeerState | null; raw: unknown }

export const net = {
  remote: new Map<string, Remote>(), isHost: true, wasHost: true, hostPeer: null as string | null,
  hits: [] as number[][], hitSeq: 0, shotLog: [] as (number | string)[][], shotSeq: 0,
  applied: new Map<string, number>(), shotSeen: new Map<string, number>(), swing: 0, sendT: 0, status: '',
  transport: null as unknown as Transport,
  get me() { return net.transport.selfId; },
  othersHere() { let n = 0; for (const r of net.remote.values()) if (r.ing && r.here) n++; return n; },
  othersTotal() { let n = 0; for (const r of net.remote.values()) if (r.ing) n++; return n; },
  name(r: RemotePlayer) { const s = (r as Remote).st0; return (s && s.nm) || 'Vriend'; },
  statusText(): [string, string] {
    const t = net.transport;
    if (t && t.connected()) { const n = t.peers().size + 1; return ['Multiplayer: code ' + t.room() + ', ' + n + ' verbonden' + (n <= 1 ? ' (wacht op vriend)' : ''), '#8fe3ff']; }
    if (net.status) return ['Multiplayer: ' + net.status, '#f2c94c'];
    return ['Alleen spelen. Samen spelen? Gebruik het vak linksonder op het titelscherm.', '#a9a3b8'];
  },
  /** Non-host: remember a hit for the host to apply (last 16 kept). */
  queueHit(i: number, d: number, ang: number) {
    net.hitSeq++; net.hits.push([net.hitSeq, i, d, Math.round(ang * 100)]);
    if (net.hits.length > 16) net.hits.shift();
  },
  /** Host: remember an enemy shot pattern so followers can replay it (last 8 kept). */
  logShot(kind: string, x: number, y: number, a: number, n: number) {
    if (!net.isHost) return;
    net.shotSeq++; net.shotLog.push([net.shotSeq, kind, Math.round(x), Math.round(y), Math.round(a * 100), n]);
    if (net.shotLog.length > 8) net.shotLog.shift();
  },
  /** Region change: forget everything tied to the previous region. */
  onRegionChange() {
    net.hits = []; net.shotLog = []; net.applied.clear(); net.shotSeen.clear();
    for (const r of net.remote.values()) { r.here = false; if (r.m) { r3.dropView(r.m); r.m = null; } }
  },
  tick(dt: number) { readPeers(dt); hostCalc(); if (net.isHost) hostApply(); else follow(dt); send(dt); },
  idle(dt: number) {
    if (net.remote.size) { for (const r of net.remote.values()) if (r.m) r3.dropView(r.m); net.remote.clear(); }
    net.isHost = true; net.wasHost = true;
    send(dt);
  }
};

const toolList = () => [''].concat(Object.keys(TOOLS), ['craft']);
const limits = (): Limits => ({ classes: CLASSES.order.length, styles: STYLES.order.length, tiers: TIERS.length, tools: toolList().length, homeRegion: WORLD.home });
const myName = () => { if (session.characterName) return session.characterName; const el = document.getElementById('lbName') as HTMLInputElement | null; return (el && el.value || '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 16); };

function readPeers(dt: number) {
  const seen = new Set<string>(), here = game.R.id, W = game.R.w * T, H = game.R.h * T, L = limits();
  for (const [id, info] of net.transport.peers()) {
    let r = net.remote.get(id);
    if (!r || r.raw !== info.data) {
      const ps = decodePresence(info.data, L);
      if (!ps) continue;
      if (!r) { r = { peer: id, x: ps.x, y: ps.y, tx: ps.x, ty: ps.y, face: 0, tf: 0, spd: 0, swing: 0, sw: ps.sw, pres: null, m: null, cls: -1, rg: null, here: false, ing: true, st: 0, w: 0, a: 0, hp: 0, mh: 1, dd: false, tool: '', st0: null, raw: null }; net.remote.set(id, r); }
      if (ps.rg !== r.rg) { net.applied.delete(id); net.shotSeen.delete(id); r.rg = ps.rg; r.sw = ps.sw; r.x = ps.x; r.y = ps.y; }
      r.raw = info.data; r.st0 = ps; r.ing = true; r.here = ps.rg === here;
      r.tx = clamp(ps.x, 0, W); r.ty = clamp(ps.y, 0, H); r.tf = ps.face; r.st = ps.st; r.w = ps.w; r.a = ps.a; r.hp = ps.hp; r.mh = ps.mh; r.dd = ps.dead;
      r.tool = toolList()[ps.ac] || '';
      if (r.here && (r.cls !== ps.c || !r.m)) { if (r.m) r3.dropView(r.m); r.m = r3.ok ? r3.heroView(CLASSES.order[ps.c]) : null; r.cls = ps.c; }
      if (!r.here && r.m) { r3.dropView(r.m as View); r.m = null; }
      if (ps.sw !== r.sw) {
        r.sw = ps.sw; r.swing = 0.28;
        const sh = style(r.st).shot;
        if (r.here && sh) game.shots.push(makeShot(sh, r.x, r.y, ps.aim, r.st, true));
      }
    }
    seen.add(id);
    const f = Math.min(1, dt * 12), ox = r.x, oy = r.y;
    if (Math.hypot(r.tx - r.x, r.ty - r.y) > 300) { r.x = r.tx; r.y = r.ty; } else { r.x += (r.tx - r.x) * f; r.y += (r.ty - r.y) * f; }
    r.spd = r.spd * 0.7 + (dt > 0 ? Math.hypot(r.x - ox, r.y - oy) / dt : 0) * 0.3;
    r.face = angLerp(r.face, r.tf, Math.min(1, dt * 14)); r.swing -= dt;
  }
  for (const [id, r] of net.remote) if (!seen.has(id)) { if (r.m) r3.dropView(r.m); net.remote.delete(id); }
}
function hostCalc() {
  let host: string | null = inGame() ? net.me : null;
  for (const r of net.remote.values()) if (r.ing && r.here && (!host || r.peer < host)) host = r.peer;
  net.hostPeer = host;
  net.isHost = !host || host === net.me;
  if (net.isHost && !net.wasHost) {
    for (const r of net.remote.values()) if (r.here) net.applied.set(r.peer, maxSeq(r.st0 && r.st0.hits, 4));
    for (const e of game.enemies) { if (e.mode === 'chase' && !nearestPlayer(e.x, e.y)) e.mode = 'idle'; if (e.dead && !(e.resp > 0)) e.resp = 10; }
  }
  net.wasHost = net.isHost;
}
function hostApply() {
  for (const r of net.remote.values()) {
    if (!r.here) continue;
    const h = r.st0 && r.st0.hits; if (!h) continue;
    const last = net.applied.get(r.peer);
    if (last === undefined) { net.applied.set(r.peer, maxSeq(h, 4)); continue; }
    let mx = last;
    for (let i = 0; i + 3 < h.length; i += 4) {
      const sq = h[i] | 0; if (sq <= last) continue; mx = Math.max(mx, sq);
      const e = game.enemies[h[i + 1] | 0], d = clamp(h[i + 2] | 0, 0, 500);
      if (e && d > 0) applyDamage(e, d, (Number(h[i + 3]) || 0) / 100);
    }
    net.applied.set(r.peer, mx);
  }
}
function follow(dt: number) {
  const hr = net.hostPeer ? net.remote.get(net.hostPeer) : undefined, ps = hr && hr.here ? hr.st0 : null, EN = game.enemies;
  if (ps && ps.enemies && ps.enemies.length === EN.length * 4) {
    const E = ps.enemies;
    for (let i = 0; i < EN.length; i++) {
      const e = EN[i], x = Number(E[i * 4]) || 0, y = Number(E[i * 4 + 1]) || 0, hp = Number(E[i * 4 + 2]) || 0, fl = E[i * 4 + 3] | 0;
      if (fl === 2) { if (!e.dead) { e.dead = true; killFx(e); creditKill(e); } continue; }
      if (e.dead) { e.dead = false; e.x = x; e.y = y; }
      e.nx = x; e.ny = y;
      if (hp < e.hp - 0.5 && !(hitAge(e.i) < 0.3)) e.flash = 0.12;
      e.hp = Math.min(e.max, hp);
      e.mode = fl === 1 || fl === 4 ? 'chase' : fl === 3 ? 'return' : 'idle'; e.wind = fl === 4 ? 1 : 0;
    }
    const sl = ps.shots;
    if (sl && net.hostPeer) {
      const last = net.shotSeen.get(net.hostPeer);
      let mx = last === undefined ? 0 : last;
      for (let i = 0; i + 5 < sl.length; i += 6) {
        const sq = Number(sl[i]) | 0;
        if (last === undefined) { mx = Math.max(mx, sq); continue; }
        if (sq <= last) continue; mx = Math.max(mx, sq);
        spawnEShot(String(sl[i + 1]), Number(sl[i + 2]) || 0, Number(sl[i + 3]) || 0, (Number(sl[i + 4]) || 0) / 100, clamp(Number(sl[i + 5]) | 0, 1, 24), false);
      }
      net.shotSeen.set(net.hostPeer, mx);
    }
  }
  for (const e of EN) {
    if (e.dead) continue;
    e.t += dt; e.flash -= dt;
    e.kx *= Math.pow(0.0005, dt); e.ky *= Math.pow(0.0005, dt);
    if (Math.hypot(e.nx - e.x, e.ny - e.y) > 250) { e.x = e.nx; e.y = e.ny; }
    else { const f = Math.min(1, dt * 10); e.x += (e.nx - e.x) * f + e.kx * dt; e.y += (e.ny - e.y) * f + e.ky * dt; }
  }
}
function send(dt: number) {
  net.sendT -= dt;
  const t = net.transport;
  if (!t || !t.connected() || net.sendT > 0) return;
  net.sendT = 0.1;
  if (!inGame()) { t.setPresence(encodePresence(null)); return; }
  const P = game.P, S = game.S, host = net.isHost && net.othersHere() > 0;
  const E: number[] = [];
  if (host) for (const e of game.enemies) E.push(Math.round(e.x), Math.round(e.y), Math.max(0, Math.ceil(e.hp)), e.dead ? 2 : e.wind > 0 ? 4 : e.mode === 'chase' ? 1 : e.mode === 'return' ? 3 : 0);
  t.setPresence(encodePresence({
    rg: game.R.id, nm: myName(), c: CLASSES.order.indexOf(S.cls), x: P.x, y: P.y, face: P.face, aim: P.aim, st: S.style, w: S.gear.wep, a: S.gear.arm,
    hp: P.hp, mh: maxHP(), dead: game.state === 'dead', sw: net.swing, ac: Math.max(0, toolList().indexOf(actionTool(P.action))),
    hits: flat(net.hits), enemies: host ? E : null, shots: host ? flat(net.shotLog) : null
  }));
}

// ---------- lobby (DOM) ----------
function setStatus(t: string) { net.status = t; const el = document.getElementById('lbStat'); if (el) el.textContent = t; }
function statusFor(ev: TransportEvent): string | null {
  switch (ev.kind) {
    case 'connecting': return ev.hosting ? 'Code aanmaken...' : 'Verbinden met ' + ev.room + '...';
    case 'open': return ev.hosting ? 'Uw code: ' + ev.room + '. Geef die aan uw vriend.' : 'Verbonden met code ' + ev.room + '. Wachten op uw vriend...';
    case 'peer-joined': return 'Vriend verbonden (code ' + ev.room + '). Start of laad een spel.';
    case 'peer-left': return net.transport.connected() ? 'Vriend is weg. Code: ' + ev.room : null;
    case 'offline': return 'Verbinding weg, opnieuw proberen...';
    case 'failed': return ({ 'no-library': 'Multiplayer-bibliotheek niet geladen. Check uw internet.', 'invalid-room': 'Ongeldige code.', timeout: 'Geen verbinding met de server. Probeer een ander netwerk.', subscribe: 'Fout bij inschrijven. Probeer opnieuw.', connect: 'Verbindingsfout. Probeer opnieuw.' } as Record<string, string>)[ev.reason];
  }
}
/** Pick the transport (config) and wire the lobby box. */
export function initNet(t?: Transport) {
  // Supabase rooms when logged in (or always with VITE_NET_TRANSPORT=supabase), MQTT otherwise.
  const cloudOk = !!config.supabaseUrl && !!config.supabaseAnonKey && !/REPLACE/.test(config.supabaseAnonKey);
  net.transport = t || (cloudOk ? new HybridTransport(new SupabaseTransport(getSupabase), new MqttTransport(), () => config.transport === 'supabase' || !!session.user) : new MqttTransport());
  net.transport.onEvent(ev => { const s = statusFor(ev); if (s) setStatus(s); });
  const nm = document.getElementById('lbName') as HTMLInputElement;
  const storeName = () => { try { localStorage.setItem('kaizen_name', myName()); } catch (e) { /* private mode */ } };
  try { nm.value = localStorage.getItem('kaizen_name') || ''; } catch (e) { /* private mode */ }
  (document.getElementById('lbHost') as HTMLButtonElement).onclick = () => { storeName(); net.transport.connect(net.transport.newRoomCode(), { hosting: true }); };
  (document.getElementById('lbJoin') as HTMLButtonElement).onclick = () => {
    storeName();
    const c = ((document.getElementById('lbCode') as HTMLInputElement).value || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (c.length !== 4) { setStatus('Typ de code van 4 letters.'); return; }
    net.transport.connect(c, { hosting: false });
  };
  nm.addEventListener('change', storeName);
}
