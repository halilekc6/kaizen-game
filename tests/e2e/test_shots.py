"""Screenshots for visual review (tests/shots/): title, village, forest, ruins, boss court."""
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import harness as H
from playwright.async_api import async_playwright
POSES = [('village', 34.5, 24.5, 0), ('forest', 10.5, 23.5, 0), ('ruins', 58.5, 28.5, 0), ('boss', 60.5, 41.5, 1)]

async def main():
    srv = H.serve()
    try:
        async with async_playwright() as p:
            b = await H.launch(p); errs = []
            pg = await H.open_game(b, H.url(), errors=errs)
            await pg.wait_for_timeout(1500)
            await pg.screenshot(path=os.path.join(H.SHOTS, 'title.png'))
            for name, x, y, boss in POSES:
                await pg.evaluate("""([x,y,boss])=>{window.__noRaf=true;const G=K.game;if(G.state!=='play'){G.state='class';K.newGame(0);}
                  if(boss)K.setFlag('poort_troonzaal');
                  G.P.x=x*K.T;G.P.y=y*K.T;Object.assign(K.cam,{tx:G.P.x,ty:G.P.y,yaw:0.7,pitch:0.88,dist:15});
                  let ts=performance.now();for(let i=0;i<40;i++){ts+=16.7;K.frame(ts);G.P.hp=K.maxHP();}}""", [x, y, boss])
                await pg.screenshot(path=os.path.join(H.SHOTS, name + '.png'))
            await b.close()
            assert not errs, errs[:5]
            print('PASS shots ->', H.SHOTS)
    finally:
        srv.kill()

asyncio.run(main())
