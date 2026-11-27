/* Co-op messaging for the systems, on top of net.transport.send/onMessage (message types are prefixed 'k.').
   Region host (net.isHost) owns dungeon objects, bosses and region rules; the session host (lowest in-game peer id)
   owns the clock and weather. Solo play: both are "me". */
import { net } from '../net/net';
import { game, inGame } from '../state';
import { defSystem } from './hooks';

type Handler = (from: string, p: any) => void;
const handlers: Record<string, Handler[]> = {};
let bound: unknown = null;
function bind() {
  const t = net.transport; if (!t || t === bound) return; bound = t;
  t.onMessage((from, type, p) => {
    if (typeof type !== 'string' || !type.startsWith('k.') || from === net.me || !inGame()) return;
    for (const f of handlers[type.slice(2)] || []) { try { f(from, p); } catch (e) { console.error('[sync ' + type + ']', e); } }
  });
}
/** Listen for a system message from another player. */
export function onNet(type: string, fn: Handler) { (handlers[type] || (handlers[type] = [])).push(fn); }
/** Broadcast a system message (no-op when offline). */
export function netSend(type: string, payload: unknown) {
  bind(); const t = net.transport;
  if (t && t.connected() && inGame()) t.send('k.' + type, payload);
}
export const coop = {
  /** Another player is in my region. */
  here: () => net.othersHere() > 0,
  /** I simulate this region (enemies, dungeon objects, boss). */
  host: () => net.isHost,
  /** I own the global clock/weather. */
  sessionHost(): boolean { if (!net.transport) return true; const me = net.me; for (const r of net.remote.values()) if (r.ing && r.peer < me) return false; return true; },
  /** Remote players in my region (positions in px). */
  peersHere: () => [...net.remote.values()].filter(r => r.ing && r.here && !r.dd),
  /** Players (me + remotes) in my region. */
  playersHere(): { x: number; y: number; me: boolean; peer: string }[] {
    const o = coop.peersHere().map(r => ({ x: r.x, y: r.y, me: false, peer: r.peer }));
    if (game.P && game.state === 'play') o.unshift({ x: game.P.x, y: game.P.y, me: true, peer: net.transport ? net.me : '' });
    return o;
  }
};
defSystem({ id: 'sync', order: -100, always: bind });
