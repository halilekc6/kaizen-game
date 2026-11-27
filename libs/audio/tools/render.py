import json, base64, sys, struct, os
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
JS = open(os.path.join(ROOT, 'dist/kaudio.js')).read()
SECS = 15
PAGE = """
async function wav(buf){const n=buf.length,ch=buf.numberOfChannels,sr=buf.sampleRate;const d=[];for(let c=0;c<ch;c++)d.push(buf.getChannelData(c));
 let sum=0,peak=0,dc=0;for(let c=0;c<ch;c++){for(let i=0;i<n;i++){const v=d[c][i];sum+=v*v;dc+=v;const a=Math.abs(v);if(a>peak)peak=a;}}
 let aq=0,an=0;const q4=sr/4;for(let s=0;s+q4<=n;s+=q4){let q=0;for(let i=s;i<s+q4;i++){const v=d[0][i];q+=v*v;}if(Math.sqrt(q/q4)>0.0018){aq+=q;an+=q4;}}const arms=an?Math.sqrt(aq/an):0;
 const rms=Math.sqrt(sum/(n*ch)),mean=dc/(n*ch);
 // 1s window rms min/max for stability
 const w=sr,wr=[];for(let s=2*sr;s+w<=n;s+=w){let q=0;for(let i=s;i<s+w;i++){const v=d[0][i];q+=v*v;}wr.push(Math.sqrt(q/w));}
 const out=new Int16Array(n*ch);for(let i=0;i<n;i++)for(let c=0;c<ch;c++)out[i*ch+c]=Math.max(-1,Math.min(1,d[c][i]))*32767;
 const h=new DataView(new ArrayBuffer(44));const S=(o,s)=>{for(let i=0;i<4;i++)h.setUint8(o+i,s.charCodeAt(i));};
 S(0,'RIFF');h.setUint32(4,36+out.length*2,true);S(8,'WAVE');S(12,'fmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,ch,true);h.setUint32(24,sr,true);h.setUint32(28,sr*ch*2,true);h.setUint16(32,ch*2,true);h.setUint16(34,16,true);S(36,'data');h.setUint32(40,out.length*2,true);
 const bytes=new Uint8Array(44+out.length*2);bytes.set(new Uint8Array(h.buffer),0);bytes.set(new Uint8Array(out.buffer),44);
 let bin='';for(let i=0;i<bytes.length;i+=0x8000)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));
 return {arms,rms,peak,mean,wmin:wr.length?Math.min(...wr):0,wmax:wr.length?Math.max(...wr):0,b64:btoa(bin)};}
window.job=async function(kind,id,secs,opt){
  const sr=44100,ctx=new OfflineAudioContext(2,Math.ceil(sr*secs),sr);
  const a=new KAUDIO.AudioService({ctx,seed:7,master:1,music:1,sfx:1});
  if(kind==='track'){a.music.play(id,{fade:0.01});a.prerender(secs,opt||{});}
  else if(kind==='sfx'){a.sfx(id,{});a.prerender(secs,{});}
  else if(kind==='loop'){a.loop(id);a.prerender(secs,{});}
  else if(kind==='spam'){for(let i=0;i<300;i++){a.sfx(KAUDIO.ALL.sfx[i%KAUDIO.ALL.sfx.length],{volume:1});}a.prerender(secs,{});}
  const buf=await ctx.startRendering();const r=await wav(buf);
  const st=a.stats();return Object.assign(r,{stats:st});
};
"""
def run(jobs, outdir):
    os.makedirs(outdir, exist_ok=True); res = {}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg = b.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.set_content('<html><body></body></html>'); pg.add_script_tag(content=JS); pg.add_script_tag(content=PAGE)
        for kind, id_, secs, opt in jobs:
            try:
                r = pg.evaluate('([k,i,s,o])=>job(k,i,s,o)', [kind, id_, secs, opt])
            except Exception as e:
                res[(kind,id_,json.dumps(opt)+str(secs))] = {'error': str(e)[:200]}; continue
            open(os.path.join(outdir, f'{kind}_{id_}.wav'), 'wb').write(base64.b64decode(r.pop('b64')))
            res[(kind, id_, json.dumps(opt)+str(secs))] = r
        b.close()
    return res, errs
if __name__ == '__main__':
    which = sys.argv[1] if len(sys.argv) > 1 else 'tracks'
    tracks = ['title','dal','schemerwoud','zoutkust','klokkenpiek','dungeon','combat','boss','shop','victory','levelup','quest','death','grot','boss_reina','ending','lullaby']
    sfx = json.loads(os.popen("node -e \"const s=require('fs').readFileSync('%s/src/types.ts','utf8');const m=s.match(/SFX_NAMES = \\\\[([\\\\s\\\\S]*?)\\\\]/)[1];console.log(JSON.stringify(m.match(/'(\\\\w+)'/g).map(x=>x.slice(1,-1))))\"" % ROOT).read())
    loops = ['rain_loop','wind_loop','fire_crackle_loop','water_loop','night_crickets_loop','tide_loop']
    jobs = []
    if which in ('tracks','all'):
        jobs += [('track', t, SECS, {}) for t in tracks]
        jobs += [('track', 'dal', SECS, {'intensity': 1}), ('track', 'boss', SECS, {'intensity': 1}), ('track','dal',SECS,{'timeOfDay':1}),('track','zoutkust',SECS,{'timeOfDay':1}),('track','schemerwoud',SECS,{'timeOfDay':1}),('track','title',20,{}),('track','title',60,{})]
    if which in ('sfx','all'):
        jobs += [('sfx', s, 3, None) for s in sfx] + [('loop', l, 6, None) for l in loops] + [('spam', 'all', 6, None)]
    res, errs = run(jobs, os.path.join(ROOT, 'renders'))
    db = lambda x: 20*__import__('math').log10(max(x, 1e-9))
    for (k, i, o), r in res.items():
        if 'error' in r: print(k, i, 'ERROR', r['error']); continue
        flag = []
        if r['peak'] >= 0.999: flag.append('CLIP')
        if r['rms'] < 0.003: flag.append('SILENT')
        if abs(r['mean']) > 0.005: flag.append('DC')
        s = r['stats']
        print(f"{k:5} {i:12}{o[:22]:22} act {db(r['arms']):6.1f}dB rms {db(r['rms']):6.1f}dB peak {db(r['peak']):6.1f}dB dc {r['mean']:+.5f} win[{db(r['wmin']):.0f},{db(r['wmax']):.0f}] src {s['activeSources']}/{s['createdSources']} vox {s['activeVoices']} drop {s['droppedVoices']} {' '.join(flag)}")
    print('CONSOLE:', errs[:10] or 'none')
