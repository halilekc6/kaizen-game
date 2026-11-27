import json, os, http.server, threading, socketserver, functools
from playwright.sync_api import sync_playwright
os.chdir(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=socketserver.TCPServer(('127.0.0.1',0),Q); port=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(); pg.goto(f'http://127.0.0.1:{port}/gallery.html?only=x'); pg.wait_for_timeout(1500)
    data=pg.evaluate("(()=>{const K=window.KMODELS;return K.list().map(n=>{const m=K.meta(n),k=K.make(n);return {n,cat:m.cat,doc:m.doc||'',parts:m.partsDoc||Object.keys(k.parts),def:m.defaults||{},meshes:k.stats().meshes}})})()")
    b.close()
cats=['humanoid','creature','boss','nature','building','prop','dungeon']
out=['''# KMODELS: procedural low-poly models for "Kaizen: Het Land van Stilstand"

Three.js r128, primitives only (no textures/files). 1 tile = 2 units, human ~2 tall, feet/base on y=0, models face +Z. sRGB hex colours are converted to linear; shared geometry/material caches; flat shading on foliage/rocks.

## Use

```ts
import * as THREE from 'three';
import { registerAll, make } from './src/index';
registerAll((name, factory, meta) => defModel(name, factory, meta)); // factory(opts) -> {root, update, parts}
const m = make('human', { hat: 'wizard', robe: 0x5a3a8a });
scene.add(m.root);
m.update(dt, { speed, t, attacking, hurtFlash, dead, phase });   // all optional
```
`npm run build` produces `models.js` (global `window.KMODELS`, needs global THREE). `gallery.html?cat=creature&state=attack` shows models (states: idle move attack hurt dead open closed; params cat, only, spec, phase, split, telegraph, tilt, zoom, cols, sp). `python3 shot.py out.png "query" [w h]` takes a headless screenshot.

State fields: `speed` (units/s), `t`, `attacking` (true = loop, or number 0..1), `hurtFlash` (>0 flashes white; the spec's `hurt`), `dead`, `phase` 1..3 (bosses), `telegraph` 0..1 (red glow before big attacks), props: `on open down lit night depleted hit`, `split` (Koning Stilstand). `model.parts` holds named animatable parts. Every model <= 40 meshes. Options `light:true` add PointLights (budget them).

Hero: `make('hero', {cls:'krijger|boogschutter|magier', tier:0-5 (oefen brons ijzer staal maanzilver vonkstaal), tool:'sword|bow|staff|axe|pickaxe|rod|hammer|lantern|grapple'})`, `model.setGear(tier, tool, armor)`.
Human options: skin hair hairStyle(short long bun ponytail spiky mohawk bald) shirt sleeve pants boots belt eye hat(none hood wizard helmet straw crown cap) hatColor plume beard(none short long mustache) beardColor cape apron robe build(normal stout slim) height held heldTier attackStyle.

DESIGN enemy ids available: slime bat wolf kever skel mosgolem koninkje boss dwaallicht schim kruiper wachter schimridder motje motmoeder meeuw krab zoutgeest rifrover organist mor spin schildknaap sneeuwschim echo echo_mini reina (plus generic names).

''']
for c in cats:
    out.append(f'## {c}\n')
    for d in data:
        if d['cat']!=c: continue
        out.append(f"- **{d['n']}** ({d['meshes']} meshes): {d['doc']}  \n  parts: `{', '.join(d['parts'])}`" + (f"  \n  defaults: `{json.dumps(d['def'])}`" if d['def'] else ''))
    out.append('')
open('README.md','w').write('\n'.join(out)); print(len(data))
