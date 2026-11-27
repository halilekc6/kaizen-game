/* Co-op revive (§5.14): at 0 HP with a partner in the region the player is downed for 8 s (can't move or attack);
   the partner holds E for 2 s next to them to revive at 30% HP; otherwise the normal death follows. */
import { T } from '../core/util';
import { key } from '../core/input';
import { game } from '../state';
import { maxHP, floatText, hurtPlayer } from '../entities';
import { net } from '../net/net';
import { log, ui } from '../ui/ui';
import { defSystem, mods } from './hooks';
import { onNet, netSend, coop } from './sync';

export const REVIVE = { window: 8, hold: 2, hp: 0.3 };
let downT = 0, force = false, holdT = 0;
const downed = new Map<string, number>();
export const isDowned = () => downT > 0;
mods.death.push(() => {
  if (force || !coop.here()) return false;
  const P = game.P; P.hp = 1; downT = REVIVE.window; P.inv = 0.5; netSend('dn', { rg: game.R.id, on: 1 }); log('Ge ligt neer! Uw maat kan u rechtzetten (E).'); return true;
});
mods.speed.push(() => downT > 0 ? 0 : 1);
mods.noAttack.push(() => downT > 0 ? 'Ge ligt neer.' : null);
onNet('dn', (f, p) => { if (p && p.on && p.rg === game.R.id) downed.set(f, game.time); else downed.delete(f); });
onNet('rv', (_f, p) => { if (!p || p.to !== net.me || downT <= 0) return; downT = 0; const P = game.P; P.hp = Math.max(1, Math.round(maxHP() * REVIVE.hp)); P.inv = 1.5; floatText(P.x, P.y, 'recht!', '#6fe07a', 2.2); netSend('dn', { rg: game.R.id, on: 0 }); });
defSystem({
  id: 'revive', order: 8,
  always(dt) {
    const P = game.P;
    if (downT > 0) { P.inv = Math.max(P.inv, 0.2); downT -= dt; if (downT <= 0) { force = true; P.inv = 0; hurtPlayer(1e5, P.x, P.y); force = false; netSend('dn', { rg: game.R.id, on: 0 }); } }
    let near: string | null = null;
    for (const [peer, t0] of downed) { const r = net.remote.get(peer); if (!r || !r.here || game.time - t0 > REVIVE.window + 1) { downed.delete(peer); continue; } if (Math.hypot(r.x - P.x, r.y - P.y) < 1.5 * T) near = peer; }
    if (near && key('KeyE') && downT <= 0) { holdT += dt; if (holdT >= REVIVE.hold) { holdT = 0; netSend('rv', { to: near }); downed.delete(near); } } else holdT = 0;
  }
});
mods.hud.push(g => {
  if (downT > 0) { ui.txt('NEERGESLAGEN ' + Math.ceil(downT) + ' s', 380, 140, 14, '#ff9a8a'); }
  if (holdT > 0) { g.fillStyle = '#6fe07a'; g.fillRect(330, 410, 100 * holdT / REVIVE.hold, 6); ui.txt('Rechtzetten...', 380, 398, 7, '#fff'); }
  else if ([...downed.keys()].some(p => { const r = net.remote.get(p); return !!r && Math.hypot(r.x - game.P.x, r.y - game.P.y) < 1.5 * T; })) ui.txt('Houd E ingedrukt om uw maat recht te zetten', 380, 398, 7, '#ffe08a');
});
