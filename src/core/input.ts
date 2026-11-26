/* Keyboard/mouse state and camera orbit controls. initInput() attaches listeners (browser only). */
import { W, H, clamp } from './util';
import { audio } from './audio';

export const keys: Record<string, boolean> = {};
export const pressed: Record<string, boolean> = {};
export const mouse = { x: W / 2, y: H / 2, down: false, clicked: false, inside: true };
export const cam = { yaw: 0.7, pitch: 0.88, dist: 15, drag: null as null | { x: number; y: number; yaw: number; pitch: number }, tx: 0, ty: 0 };
export const key = (c: string) => !!keys[c];
export const inRect = (r: { x: number; y: number; w: number; h: number }) => mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h;
/** Clears one-frame input; called at the end of every update. */
export function endInputFrame() { for (const c in pressed) delete pressed[c]; mouse.clicked = false; }

export function initInput(cv: HTMLCanvasElement) {
  window.addEventListener('keydown', e => {
    const t = e.target as HTMLElement | null;
    if (t && t.tagName === 'INPUT') return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (!keys[e.code]) pressed[e.code] = true;
    keys[e.code] = true; audio.unlock();
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });
  window.addEventListener('blur', () => { for (const c in keys) keys[c] = false; mouse.down = false; cam.drag = null; });
  const mpos = (e: MouseEvent) => { const b = cv.getBoundingClientRect(); mouse.x = (e.clientX - b.left) * W / b.width; mouse.y = (e.clientY - b.top) * H / b.height; };
  cv.addEventListener('mousemove', e => {
    mpos(e); mouse.inside = true;
    if (cam.drag) { cam.yaw = cam.drag.yaw - (mouse.x - cam.drag.x) * 0.009; cam.pitch = clamp(cam.drag.pitch + (mouse.y - cam.drag.y) * 0.004, 0.4, 1.3); }
  });
  cv.addEventListener('mouseleave', () => { mouse.inside = false; });
  cv.addEventListener('mousedown', e => {
    mpos(e); audio.unlock(); try { cv.focus(); } catch (_) { /* ignore */ }
    if (e.button === 2 || e.button === 1) { cam.drag = { x: mouse.x, y: mouse.y, yaw: cam.yaw, pitch: cam.pitch }; return; }
    mouse.down = true; mouse.clicked = true;
  });
  window.addEventListener('mouseup', e => { if (e.button === 2 || e.button === 1) cam.drag = null; else mouse.down = false; });
  cv.addEventListener('wheel', e => { e.preventDefault(); cam.dist = clamp(cam.dist + Math.sign(e.deltaY) * 1.6, 9, 34); }, { passive: false });
  cv.addEventListener('contextmenu', e => e.preventDefault());
}
