/* Grid A* (4-neighbour), pure. blocked(c, r) decides walkability; start/goal are always allowed. */
export function findPath(w: number, h: number, blocked: (c: number, r: number) => boolean, sc: number, sr: number, gc: number, gr: number, maxNodes = 4000): [number, number][] | null {
  if (sc === gc && sr === gr) return [];
  const key = (c: number, r: number) => r * w + c, open: number[] = [key(sc, sr)], came = new Map<number, number>(), gs = new Map<number, number>([[key(sc, sr), 0]]);
  const hf = (k: number) => Math.abs((k % w) - gc) + Math.abs(Math.floor(k / w) - gr), fs = new Map<number, number>([[key(sc, sr), hf(key(sc, sr))]]);
  const goal = key(gc, gr); let n = 0;
  while (open.length && n++ < maxNodes) {
    let bi = 0; for (let i = 1; i < open.length; i++) if ((fs.get(open[i]) || 0) < (fs.get(open[bi]) || 0)) bi = i;
    const cur = open.splice(bi, 1)[0];
    if (cur === goal) { const out: [number, number][] = []; let k = cur; while (k !== key(sc, sr)) { out.unshift([k % w, Math.floor(k / w)]); k = came.get(k)!; } return out; }
    const cc = cur % w, cr = Math.floor(cur / w);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = cc + dc, r = cr + dr; if (c < 0 || r < 0 || c >= w || r >= h) continue;
      const k = key(c, r); if (k !== goal && blocked(c, r)) continue;
      const g = (gs.get(cur) || 0) + 1;
      if (g < (gs.has(k) ? gs.get(k)! : 1e9)) { came.set(k, cur); gs.set(k, g); fs.set(k, g + hf(k)); if (!open.includes(k)) open.push(k); }
    }
  }
  return null;
}
