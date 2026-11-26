"""Two browsers over a local MQTT broker: lobby code, see each other, shared enemy kill + shared credit,
per-region sync (players in different regions don't see each other; each region has its own host)."""
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import harness as H
from playwright.async_api import async_playwright
D = os.path.dirname(__file__)
INIT = "window.__brokers={E:'ws://127.0.0.1:9100'};"
VIEW = "()=>({rem:[...K.net.remote.values()].filter(r=>r.here).map(r=>[K.net.name(r),r.cls,!!r.m]),host:K.net.isHost,R:K.game.R.id})"

async def wait_for(pg, js, t=8):
    for _ in range(int(t / 0.25)):
        if await pg.evaluate(js): return True
        await asyncio.sleep(0.25)
    return False

async def main():
    srv, brk = H.serve(), H.broker()
    try:
        async with async_playwright() as p:
            b = await H.launch(p); errs = []
            A = await H.open_game(b, H.url(), INIT, errs, 'A:')
            B = await H.open_game(b, H.url(), INIT, errs, 'B:')
            await asyncio.sleep(1.5)
            for pg in (A, B): await pg.evaluate(open(os.path.join(D, 'testkamer.js')).read())
            await A.fill('#lbName', 'Kaizen'); await A.click('#lbHost')
            assert await wait_for(A, "()=>/code:/i.test(document.getElementById('lbStat').textContent)"), 'host code'
            code = (await A.inner_text('#lbStat')).split('code: ')[1][:4]
            await B.fill('#lbName', 'Jonas'); await B.fill('#lbCode', code.lower()); await B.click('#lbJoin')
            assert await wait_for(B, "()=>/erbonden/.test(document.getElementById('lbStat').textContent)"), 'join'
            await A.evaluate("()=>{K.game.state='class';K.newGame(0);K.game.P.x=35*K.T;K.game.P.y=24*K.T;}")
            await B.evaluate("()=>{K.game.state='class';K.newGame(1);K.game.P.x=36.5*K.T;K.game.P.y=24.6*K.T;}")
            assert await wait_for(A, "()=>[...K.net.remote.values()].some(r=>r.here&&r.m)") and await wait_for(B, "()=>[...K.net.remote.values()].some(r=>r.here&&r.m)"), 'see each other'
            ra, rb = await A.evaluate(VIEW), await B.evaluate(VIEW)
            print(ra, rb)
            assert ra['rem'] == [['Jonas', 1, True]] and rb['rem'] == [['Kaizen', 0, True]] and ra['host'] != rb['host']
            print('ok see each other, one host')
            Hp, C = (A, B) if ra['host'] else (B, A)
            idx = await C.evaluate("()=>{const e=K.game.enemies.find(e=>e.type==='slime'&&!e.dead);K.game.P.x=e.x-40;K.game.P.y=e.y;return e.i}")
            await Hp.evaluate(f"()=>{{const e=K.game.enemies[{idx}];K.game.P.x=e.x+40;K.game.P.y=e.y;}}")
            await Hp.evaluate(f"()=>{{const e=K.game.enemies[{idx}];K.damageEnemy(e,3,0,0);}}")
            for _ in range(8):
                await C.evaluate(f"()=>{{const e=K.game.enemies[{idx}];if(!e.dead)K.damageEnemy(e,4,0,0);}}"); await asyncio.sleep(0.4)
            assert await wait_for(Hp, f"()=>K.game.enemies[{idx}].dead"), 'host sees kill'
            assert await wait_for(C, f"()=>K.game.enemies[{idx}].dead"), 'client sees kill'
            kh, kc = await Hp.evaluate("()=>K.game.S.cnt['kill:slime']||0"), await C.evaluate("()=>K.game.S.cnt['kill:slime']||0")
            print('kill credit host/client', kh, kc); assert kh == 1 and kc == 1
            print('ok shared kill + credit')
            await B.evaluate("()=>K.travel('testkamer')")
            assert await wait_for(A, "()=>![...K.net.remote.values()].some(r=>r.here)"), 'A no longer sees B'
            assert await wait_for(B, "()=>K.net.isHost&&![...K.net.remote.values()].some(r=>r.here)"), 'B alone + host in testkamer'
            assert await A.evaluate("()=>K.net.isHost&&K.net.othersTotal()===1&&K.net.othersHere()===0")
            print('ok per-region sync + per-region host')
            await B.evaluate("()=>K.travel('dal','terug')")
            assert await wait_for(A, "()=>[...K.net.remote.values()].some(r=>r.here&&r.m)"), 'see again'
            print('ok back together')
            await A.bring_to_front(); await asyncio.sleep(0.5)
            await A.screenshot(path=os.path.join(H.SHOTS, 'coop.png'))
            await b.close()
            assert not errs, errs[:5]
            print('PASS coop')
    finally:
        srv.kill(); brk.kill()

asyncio.run(main())
