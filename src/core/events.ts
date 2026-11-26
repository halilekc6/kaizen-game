/* Tiny event bus. Event names are listed in docs/ARCHITECTURE.md. */
type Handler = (a?: any, b?: any, c?: any) => void;
const handlers: Record<string, Handler[]> = {};

export function on(ev: string, fn: Handler): () => void { (handlers[ev] || (handlers[ev] = [])).push(fn); return () => off(ev, fn); }
export function off(ev: string, fn: Handler): void { const l = handlers[ev]; if (l) { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } }
export function emit(ev: string, a?: unknown, b?: unknown, c?: unknown): void {
  const l = handlers[ev]; if (!l) return;
  for (const fn of l.slice()) { try { fn(a, b, c); } catch (e) { console.error('[event ' + ev + ']', e); } }
}
