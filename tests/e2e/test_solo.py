"""Solo: full questline, death + gold penalty, save/load round-trip, input fuzz, no console errors."""
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import harness as H
from playwright.async_api import async_playwright

async def main():
    srv = H.serve()
    try:
        async with async_playwright() as p:
            b = await H.launch(p); errs = []
            pg = await H.open_game(b, H.url(), errors=errs)
            await pg.wait_for_timeout(1500)
            res = await pg.evaluate(open(os.path.join(os.path.dirname(__file__), 'questline.js')).read())
            print(res)
            await b.close()
            assert not errs, errs[:5]
            print('PASS solo')
    finally:
        srv.kill()

asyncio.run(main())
