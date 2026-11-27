/* Condition expressions used everywhere content needs "only if": dialogue lines, choices, quest pre/obj `if`,
   NPC schedules, spawns, signals.
   Grammar:  expr = term ('&' term | '|' term)*   ('&' binds tighter than '|'), term = '!'? atom, parentheses allowed.
   Atoms:    name            flag is set (truthy)
             name=value      flag equals value (string compare; `name=0` also matches an unset flag)
             name!=value     not equal
             prefix:arg      registered term, e.g. q:q7 (quest done), qa:q7 (active), sig:deur (signal),
                             time:07-10,19-22 (clock window), phase:nacht, item:olie>=2, lvl:magie>=15, region:kust
   Example:  'kust_kant=nel & !q:s11 | time:22-04' */
import { game } from '../state';
import type { FlagVal } from '../types';

export type CondFn = (arg: string) => boolean;
const TERMS: Record<string, CondFn> = {};
/** Register an atom prefix ('q', 'time', ...). */
export function defCondTerm(prefix: string, fn: CondFn) { TERMS[prefix] = fn; }

export const flagVal = (name: string): FlagVal | undefined => game.S && game.S.flags ? game.S.flags[name] : undefined;

function atom(a: string): boolean {
  a = a.trim(); if (!a) return true;
  if (a === 'true') return true; if (a === 'false') return false;
  const ne = a.indexOf('!='), eq = a.indexOf('=');
  const colon = a.indexOf(':');
  if (colon > 0 && (eq < 0 || colon < eq)) {
    const p = a.slice(0, colon), fn = TERMS[p];
    if (fn) return fn(a.slice(colon + 1));
  }
  if (ne > 0) { const v = flagVal(a.slice(0, ne).trim()); return String(v === undefined ? 0 : v) !== a.slice(ne + 2).trim(); }
  if (eq > 0) { const v = flagVal(a.slice(0, eq).trim()), want = a.slice(eq + 1).trim(); return String(v === undefined || v === false ? 0 : v === true ? 1 : v) === want || (v === true && want === 'true'); }
  return !!flagVal(a);
}
function tokens(s: string): string[] { return s.split(/(\(|\)|&|\|)/).map(t => t.trim()).filter(Boolean); }
/** Evaluate a condition expression (empty / undefined = true). A function is called directly. */
export function cond(expr: string | ((() => boolean)) | undefined | null): boolean {
  if (expr === undefined || expr === null || expr === '') return true;
  if (typeof expr === 'function') return !!expr();
  const tk = tokens(expr); let i = 0;
  const or = (): boolean => { let v = and(); while (tk[i] === '|') { i++; const w = and(); v = v || w; } return v; };
  const and = (): boolean => { let v = un(); while (tk[i] === '&') { i++; const w = un(); v = v && w; } return v; };
  const un = (): boolean => {
    let t = tk[i++] || '';
    if (t === '(') { const v = or(); if (tk[i] === ')') i++; return v; }
    let neg = false; while (t.startsWith('!') && !t.startsWith('!=')) { neg = !neg; t = t.slice(1).trim(); }
    if (t === '' && tk[i] === '(') { i++; const v = or(); if (tk[i] === ')') i++; return neg ? !v : v; }
    const v = atom(t); return neg ? !v : v;
  };
  return or();
}
/** Compare helper for 'id>=n' style args: returns [id, op, n]. */
export function cmpArg(arg: string): [string, string, number] {
  const m = /^([^<>=]+)(>=|<=|>|<|==)?(-?[\d.]+)?$/.exec(arg.trim());
  if (!m) return [arg, '>=', 1];
  return [m[1].trim(), m[2] || '>=', m[3] === undefined ? 1 : +m[3]];
}
export function cmp(v: number, op: string, n: number) { return op === '>=' ? v >= n : op === '<=' ? v <= n : op === '>' ? v > n : op === '<' ? v < n : v === n; }

defCondTerm('item', arg => { const [id, op, n] = cmpArg(arg); const S = game.S; return cmp((S.inv[id] || 0) + ((S.ring && S.ring[id]) || 0), op, n); });
defCondTerm('flag', arg => !!flagVal(arg));
defCondTerm('region', arg => !!game.R && game.R.id === arg);
defCondTerm('gold', arg => { const [, op, n] = cmpArg('g' + arg); return cmp(game.S.gold || 0, op, n); });
