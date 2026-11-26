"""Region transitions: travel to a test region, 3D scene rebuilt, portal back, lever state persisted per region, save keeps region."""
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import harness as H
from playwright.async_api import async_playwright
D = os.path.dirname(__file__)

JS = """async () => {
const out=[], A=(c,m)=>{if(!c)throw new Error('FAIL '+m+' | '+out.join(';'));};
const {game:G,keys,pressed,frame,T}=K; window.__noRaf=true;
let ts=performance.now(); const step=n=>{for(let i=0;i<(n||1);i++){ts+=16.67;frame(ts);}};
const tap=c=>{pressed[c]=true;keys[c]=true;step();keys[c]=false;step();};
G.state='class'; K.newGame(1); step(5);
const geo0=K.r3.stats().geometries;
K.travel('testkamer','aankomst'); step(5);
A(G.R.id==='testkamer'&&G.S.region==='testkamer','in testkamer'); A(G.enemies.length===1&&G.enemies[0].m,'enemy+model');
A(Math.floor(G.P.x/T)===2&&Math.floor(G.P.y/T)===4,'entry point'); out.push('travel');
G.P.x=3.5*T;G.P.y=3.5*T; step(2); A(G.near&&G.near.o.k==='lever','lever near'); tap('KeyE'); A(K.flag('test_hendel'),'lever flag'); out.push('lever');
G.P.x=6.5*T;G.P.y=5.5*T; step(2); G.P.x=7.5*T; step(3);
A(G.R.id==='dal','portal back '+G.R.id); A(Math.abs(G.P.x-34.5*T)<2,'arrived at entry'); out.push('portal');
const geo1=K.r3.stats().geometries; A(geo1<=geo0+5,'geometries freed '+geo0+'->'+geo1); out.push('dispose '+geo0+'->'+geo1);
K.travel('testkamer'); step(3); const lv=G.R.obj[2][3]; A(lv.on===true,'lever persisted'); 
K.save(); const s=await K.reloadSave(); A(s.region==='testkamer'&&s.rs.testkamer['3,2'].on===true,'save region state');
K.continueGame(); step(3); A(G.R.id==='testkamer'&&G.R.obj[2][3].on===true,'continue in region'); out.push('save');
window.__noRender=false; step(5);
return out.join(' ; ');
}"""

async def main():
    srv = H.serve()
    try:
        async with async_playwright() as p:
            b = await H.launch(p); errs = []
            pg = await H.open_game(b, H.url(), errors=errs)
            await pg.wait_for_timeout(1200)
            await pg.evaluate(open(os.path.join(D, 'testkamer.js')).read())
            print(await pg.evaluate(JS))
            await pg.screenshot(path=os.path.join(H.SHOTS, 'testkamer.png'))
            await b.close()
            assert not errs, errs[:5]
            print('PASS regions')
    finally:
        srv.kill()

asyncio.run(main())
