from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width':480,'height':270})
    errs=[]
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    cdp = pg.context.new_cdp_session(pg)
    pg.goto('http://127.0.0.1:5199/?w=480&h=270&hide&q=low&step=0.05')
    pg.wait_for_function('window.__demo && window.__demo.frames()>10', timeout=120000)
    def snap():
        cdp.send('HeapProfiler.collectGarbage'); 
        h = cdp.send('Runtime.getHeapUsage')['usedSize']
        i = pg.evaluate('(()=>{const i=__demo.renderer.info;return [i.memory.geometries,i.memory.textures,i.programs.length]})()')
        return round(h/1e6,2), i
    def wait(n=6):
        f=pg.evaluate('__demo.frames()'); pg.wait_for_function(f'__demo.frames()>{f+n}', timeout=120000)
    presets=['dal','schemerwoud','zoutkust','klokkenpiek','dungeon']; ws=['clear','rain','storm','snow','fog','fireflies','ash']
    # warm-up round compiles shader variants
    res=[]
    for rnd in range(6):
        for pr in presets:
            for w in ws:
                pg.evaluate(f'__demo.setPreset("{pr}",0.2); __demo.atmos.setWeather("{w}",1,{{blend:0.2}}); __demo.atmos.setTime({(rnd*0.23)%1})')
                wait(3)
        pg.evaluate('__demo.atmos.setQuality("low");__demo.atmos.setQuality("medium");__demo.atmos.setQuality("high");__demo.atmos.setQuality("low")')
        wait(3)
        res.append(snap()); print('round',rnd,res[-1])
    print('errors',errs)
    b.close()
