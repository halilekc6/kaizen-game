"""Shared helpers for the browser tests: static server, MQTT broker, Chrome with CDN routing."""
import os, subprocess, time, socket

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHROME = os.environ.get('KAIZEN_CHROME', '/usr/bin/google-chrome')
BROKER_JS = os.environ.get('KAIZEN_BROKER', '/tmp/pj/broker.js')
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
SHOTS = os.path.join(ROOT, 'tests', 'shots')
os.makedirs(SHOTS, exist_ok=True)


def _wait_port(port, t=10):
    end = time.time() + t
    while time.time() < end:
        try:
            socket.create_connection(('127.0.0.1', port), 0.3).close()
            return
        except OSError:
            time.sleep(0.1)
    raise RuntimeError('port %d did not open' % port)


def serve(port=8773):
    """Serve dist/ under /kaizen-game/ (the GitHub Pages base path). Run `npm run build` first."""
    root = '/tmp/kaizen-serve'
    os.makedirs(root, exist_ok=True)
    link = os.path.join(root, 'kaizen-game')
    if os.path.islink(link): os.unlink(link)
    os.symlink(os.path.join(ROOT, 'dist'), link)
    p = subprocess.Popen(['python3', '-m', 'http.server', str(port), '--bind', '127.0.0.1', '-d', root],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    _wait_port(port)
    return p


def url(port=8773):
    return 'http://127.0.0.1:%d/kaizen-game/' % port


def broker(port=9100):
    p = subprocess.Popen(['node', BROKER_JS, str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    _wait_port(port)
    return p


async def launch(pw):
    return await pw.chromium.launch(executable_path=CHROME, args=ARGS)


async def open_game(browser, url, init='', errors=None, tag=''):
    """New isolated context + page (fonts stubbed: no internet in CI sandbox). Collects page errors and console errors into `errors`."""
    ctx = await browser.new_context(viewport={'width': 960, 'height': 528})
    if init:
        await ctx.add_init_script(init)
    await ctx.route('**/fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=''))
    await ctx.route('**/fonts.gstatic.com/**', lambda r: r.fulfill(status=404, body=''))
    pg = await ctx.new_page()
    if errors is not None:
        pg.on('pageerror', lambda e: errors.append(tag + 'pageerror: ' + str(e)))
        pg.on('console', lambda m: errors.append(tag + 'console: ' + m.text) if m.type == 'error' else None)
    await pg.goto(url)
    return pg
