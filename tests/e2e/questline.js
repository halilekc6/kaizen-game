// Full solo playthrough driven frame by frame (window.__noRaf/__noRender). Evaluated in the page; returns a log.
async () => {
const out = []; const ok = m => out.push('ok ' + m);
const fail = m => { throw new Error('FAIL ' + m + ' | ' + out.join(' ; ')); };
const assert = (c, m) => { if (!c) fail(m); };
const { game: G, ui, r3, pressed, keys, mouse, cam, frame, T } = K;
window.__noRaf = true; window.__noRender = true;
await new Promise(r => setTimeout(r, 200));
let ts = performance.now();
const step = (n = 1) => { for (let i = 0; i < n; i++) { ts += 16.67; frame(ts); } };
const tap = c => { pressed[c] = true; keys[c] = true; step(); keys[c] = false; step(); };
const click = (x, y) => { mouse.x = x; mouse.y = y; mouse.down = true; mouse.clicked = true; step(); mouse.down = false; };
step(2);
const b0 = ui.titleBtn(0); click(b0.x + 10, b0.y + 10); assert(G.state === 'class', 'title->class ' + G.state);
step(2); const r = ui.cardRect(0); click(r.x + 100, r.y + 60); assert(G.state === 'play', 'class->play ' + G.state); ok('start');
const R = () => G.R, P = () => G.P, S = () => G.S;
assert(G.enemies.every(e => e.m), 'models');
const sp = R().def.spawn, seen = new Set(), qq = [[Math.floor(sp[0]), Math.floor(sp[1])]]; seen.add(qq[0].join(','));
while (qq.length) { const [c, rr] = qq.shift(); for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c + d[0], rr + d[1]], k = n.join(','); if (!seen.has(k) && !K.tileSolid(n[0], n[1], false)) { seen.add(k); qq.push(n); } } }
const goNear = (c, rr) => { for (const d of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { if (seen.has((c + d[0]) + ',' + (rr + d[1]))) { P().x = (c + d[0] + 0.5) * T; P().y = (rr + d[1] + 0.5) * T; P().kx = P().ky = 0; step(2); return; } } fail('goNear ' + c + ',' + rr); };
const findObj = (kind, f = () => true) => { const o = []; for (let rr = 0; rr < R().h; rr++) for (let c = 0; c < R().w; c++) { const x = R().obj[rr][c]; if (x && x.k === kind && f(x)) o.push([c, rr]); } return o; };
const npcAt = id => { const n = K.NPCS.get(id); return [n.x, n.y]; };
const talkTo = id => { goNear(...npcAt(id)); tap('KeyE'); assert(!!ui.dlg, 'dialoog ' + id); let g = 0; while (ui.dlg && g++ < 20) tap('KeyE'); };
const gather = (kind, item, n) => { let guard = 0; while ((S().inv[item] || 0) < n) { assert(guard++ < 400, 'gather ' + kind); P().hp = K.maxHP(); P().inv = 99;
  const l = findObj(kind, o => !(o.dep > 0)); assert(l.length, 'geen ' + kind); goNear(...l[guard % l.length]); tap('KeyE'); assert(P().action && P().action.kind === 'gather', 'gather start ' + kind);
  let f = 0; while (P().action && f++ < 60 * 40 && (S().inv[item] || 0) < n) step(10); P().action = null; } };
const station = (kind, digit, until) => { const [c, rr] = findObj(kind)[0]; goNear(c, rr); tap('KeyE'); assert(ui.win && ui.win.station === kind, 'menu ' + kind); tap('Digit' + digit);
  let f = 0; while (P().action && f < 7200) { step(10); f += 10; } assert(until(), 'station ' + kind); tap('KeyE'); assert(!ui.win, 'menu dicht'); };
const hunt = (type, key, n) => { let f = 0; while ((S().cnt[key] || 0) < n) { assert(f < 60 * 900, 'hunt ' + type + ' ' + (S().cnt[key] || 0)); P().hp = K.maxHP();
  let b = null, bd = 1e9; for (const e of G.enemies) { if (e.dead || e.type !== type) continue; const d = K.dist(e, P()); if (d < bd) { bd = d; b = e; } }
  if (b) { if (bd > (type === 'boss' ? 260 : 110)) { P().x = b.x - (type === 'boss' ? 120 : 50); P().y = b.y; if (K.tileSolid(Math.floor(P().x / T), Math.floor(P().y / T), false)) { P().x = b.hx; P().y = b.hy; } cam.tx = P().x; cam.ty = P().y; step(); }
    const p = r3.proj(b.x, b.y, 0); if (p) { mouse.x = K.clamp(p.x, 1, 759); mouse.y = K.clamp(p.y, 1, 527); mouse.down = true; } }
  step(4); f += 4; } mouse.down = false; step(2); };
const qs = id => S().q[id] && S().q[id].s;
talkTo('sato'); assert(qs('q1') === 'active', 'q1'); gather('tree', 'hout', 5); talkTo('sato'); assert(qs('q1') === 'done', 'q1 done'); ok('q1');
talkTo('wout'); gather('fishS', 'rgarnaal', 14); station('fire', 1, () => (S().cnt['make:garnaal'] || 0) >= 3); talkTo('wout'); assert(qs('q2') === 'done', 'q2'); ok('q2');
talkTo('greta'); gather('copper', 'koper', 6); station('furnace', 1, () => S().inv.bstaaf >= 3); station('anvil', 1, () => S().gear.wep === 1); talkTo('greta'); assert(qs('q3') === 'done', 'q3'); ok('q3');
talkTo('sato'); S().style = 0; hunt('slime', 'kill:slime', 8); talkTo('sato'); assert(qs('q4') === 'done', 'q4'); ok('q4 zwaard');
talkTo('greta'); S().xp.hout = K.XPT[10]; S().xp.mijn = K.XPT[10]; S().xp.smid = K.XPT[12];
gather('oak', 'eik', 3); gather('iron', 'ijzer', 8); station('furnace', 2, () => S().inv.istaaf >= 4); station('anvil', 3, () => S().gear.wep === 2); talkTo('greta'); assert(qs('q5') === 'done', 'q5'); ok('q5');
talkTo('sato'); S().style = 1; hunt('skel', 'kill:skel', 6); talkTo('sato'); assert(qs('q6') === 'done' && K.flag('poort_troonzaal'), 'q6'); ok('q6 boog');
talkTo('sato'); S().style = 2; S().xp.magie = K.XPT[15];
const boss = G.enemies.find(e => e.type === 'boss'), inCourt = () => K.inArena(boss, P());
P().x = 60.5 * T; P().y = 33.5 * T; cam.yaw = 0; step(3); keys.KeyS = true; step(90); keys.KeyS = false; assert(inCourt(), 'door poort (camera-relatief lopen) y=' + (P().y / T).toFixed(1)); ok('lopen door poort');
hunt('boss', 'kill:boss', 1); ok('boss staf');
P().x = sp[0] * T; P().y = sp[1] * T; step(3); talkTo('sato'); assert(G.state === 'win', 'win ' + G.state); click(300, 300); assert(G.state === 'play', 'verder'); ok('einde');
S().gold = 100; P().hp = 1; P().inv = 0; const e = G.enemies.find(e => e.type === 'skel' && !e.dead); P().x = e.x + 5; P().y = e.y; let f = 0; while (G.state === 'play' && f++ < 600) step();
assert(G.state === 'dead', 'dood'); assert(S().gold === 95, 'goudverlies ' + S().gold); step(240); assert(G.state === 'play', 'respawn'); ok('dood+respawn+5% goud');
K.save(); const s2 = await K.reloadSave(); assert(s2 && s2.v === 2 && s2.gear.wep === 2 && s2.q.q7.s === 'done' && s2.flags.poort_troonzaal, 'save roundtrip');
K.continueGame(); assert(G.state === 'play' && S().gear.wep === 2 && K.flag('poort_troonzaal'), 'continue'); ok('save/load');
const KS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyE', 'KeyF', 'Digit1', 'Digit2', 'Digit3', 'Escape', 'ArrowLeft', 'Enter', 'BracketRight'];
for (let i = 0; i < 6000; i++) { const c = KS[Math.floor(Math.random() * KS.length)]; if (Math.random() < 0.5) { keys[c] = true; pressed[c] = true; } else keys[c] = false;
  mouse.x = Math.random() * 960; mouse.y = Math.random() * 528; mouse.down = Math.random() < 0.3; if (Math.random() < 0.05) mouse.clicked = true; step(); }
for (const c of KS) keys[c] = false; mouse.down = false; ok('fuzz');
window.__noRender = false; for (let i = 0; i < 30; i++) { ts += 16.67; frame(ts); } ok('render na alles');
return out.join(' ; ');
}
