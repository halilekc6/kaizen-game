/* Entry point: boot, state machine (title, class, play, dead, win) and the frame loop. */
import { W, H, clamp, MAXP } from './core/util';
import { emit } from './core/events';
import { sfx } from './core/audio';
import { initInput, pressed, mouse, cam, keys, endInputFrame, inRect } from './core/input';
import { game, inGame, setState } from './state';
import { CLASSES, WORLD } from './registry';
import type { SaveState } from './types';
import './data';
import './ai';
import './sys';
import './render/models';
import './sys/models';
import './content';
import { enterRegion, resetWorld } from './world';
import { makePlayer, updPlay, respawn } from './entities';
import { r3 } from './render/render3d';
import { net, initNet } from './net/net';
import { ui, initUI } from './ui/ui';
import { newState, loadGame, save, resetAutosave } from './save/save';
import * as api from './api';
import { initAccount, useGuest } from './ui/account';

let saved: SaveState | null = null;

/** Start playing with game.S (new or loaded). */
export function begin() {
  resetWorld();
  game.P = makePlayer();
  enterRegion(game.S.region, { x: game.S.x, y: game.S.y });
  if (r3.ok) r3.setPlayer(game.S.cls);
  ui.reset(); resetAutosave();
  setState('play');
  emit('game:start');
}
export function newGame(clsIndex: number) {
  game.S = newState(CLASSES.order[clsIndex]);
  begin(); save(); ui.hasSave = true;
}
export function continueGame() {
  if (!saved) return false;
  game.S = JSON.parse(JSON.stringify(saved)); begin(); return true;
}

function update(dt: number) {
  game.time += dt;
  if (game.fx.shake > 0) game.fx.shake = Math.max(0, game.fx.shake - dt * 40);
  ui.tick(dt);
  for (const p of game.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.h = Math.max(0.03, p.h + p.vh * dt); p.vh -= 9 * dt; p.vx *= 0.96; p.vy *= 0.96; p.life -= dt; }
  game.parts = game.parts.filter(p => p.life > 0);
  if (game.parts.length > MAXP) game.parts.splice(0, game.parts.length - MAXP);
  for (const f of game.floats) { f.h += 1.1 * dt; f.t -= dt; }
  game.floats = game.floats.filter(f => f.t > 0);
  const st = game.state;
  if (!r3.ok) { /* no WebGL: static message only */ }
  else if (st === 'title') {
    if (ui.hasSave) {
      if (pressed.Enter || (mouse.clicked && inRect(ui.titleBtn(0)))) { useGuest(); if (continueGame()) sfx(520, 0.1); else ui.hasSave = false; }
      else if (mouse.clicked && inRect(ui.titleBtn(1))) { useGuest(); setState('class'); sfx(520, 0.1); }
    } else if (pressed.Enter || (mouse.clicked && inRect(ui.titleBtn(0)))) { useGuest(); setState('class'); sfx(520, 0.1); }
  } else if (st === 'class') {
    let i = -1;
    for (let j = 0; j < CLASSES.order.length && j < 9; j++) if (pressed['Digit' + (j + 1)] || pressed['Numpad' + (j + 1)]) i = j;
    if (i < 0 && mouse.clicked) i = ui.hoverCard();
    if (i >= 0) { sfx(660, 0.12); newGame(i); }
    else if (pressed.Escape) setState('title');
  } else if (st === 'play') updPlay(dt);
  else if (st === 'dead') { game.deadT -= dt; if (game.deadT <= 0) respawn(); }
  else if (st === 'win') { if (mouse.clicked || pressed.Enter || pressed.KeyE) { if (!(ui.winClick && ui.winClick())) { setState('play'); save(); } } }
  if (r3.ok && inGame()) net.tick(dt); else net.idle(dt);
  endInputFrame();
}

const hooks = window as unknown as { __noRaf?: boolean; __noRender?: boolean };
let last = 0;
/** One frame. Tests set window.__noRaf / __noRender and call K.frame(ts) themselves. */
export function frame(ts: number) {
  const dt = Math.min(0.033, Math.max(0, (ts - last) / 1000)); last = ts;
  update(dt);
  if (r3.ok) { if (!hooks.__noRender) r3.render(dt); else r3.updateCamera(dt); }
  if (!hooks.__noRender) ui.draw();
  if (!hooks.__noRaf) requestAnimationFrame(frame);
}

function resize() {
  const wrap = document.getElementById('wrap')!, cv = document.getElementById('c') as HTMLCanvasElement;
  const b = wrap.getBoundingClientRect();
  const f = clamp((b.width || W) / W * (window.devicePixelRatio || 1), 1, 2.5);
  ui.scale = f; cv.width = Math.round(W * f); cv.height = Math.round(H * f);
  r3.resize(f);
}

async function boot() {
  const cv = document.getElementById('c') as HTMLCanvasElement;
  initInput(cv); initUI(cv); initNet();
  r3.init();
  enterRegion(WORLD.title);
  saved = await loadGame(); ui.hasSave = !!saved;
  window.addEventListener('beforeunload', () => { if (game.state === 'play') save(); });
  void initAccount({ begin: S => { game.S = S; begin(); }, newGame });
  resize(); window.addEventListener('resize', resize);
  requestAnimationFrame(frame);
}

/** Debug/test handle (window.K): engine state and API. Not used by the game itself. */
(window as unknown as { K: unknown }).K = { ...api, game, ui, net, r3, keys, pressed, mouse, cam, frame, begin, newGame, continueGame, reloadSave: async () => { saved = await loadGame(); ui.hasSave = !!saved; return saved; } };
void boot();
