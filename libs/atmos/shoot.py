import sys, json
from playwright.sync_api import sync_playwright
cases = {
 'noon_dal': 'preset=dal&t=0.5&pause&still',
 'night_schemerwoud': 'preset=schemerwoud&t=0.0&pause&still',
 'storm_zoutkust': 'preset=zoutkust&t=0.55&weather=storm&i=1&pause&still',
 'klokkenpiek': 'preset=klokkenpiek&t=0.5&pause&still',
 'dusk_dal': 'preset=dal&t=0.8&pause&still',
 'dungeon': 'preset=dungeon&t=0.5&pause&still',
}
names = sys.argv[1:] or list(cases)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for n in names:
        pg = b.new_page(viewport={'width':960,'height':540})
        errs=[]
        pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://127.0.0.1:5199/?w=960&h=540&hide&{cases[n]}')
        pg.wait_for_function('window.__demo && window.__demo.frames()>40', timeout=120000)
        pg.wait_for_timeout(1500)
        pg.screenshot(path=f'shots/{n}.png')
        print(n, 'errors:', errs[:5])
        pg.close()
    b.close()
