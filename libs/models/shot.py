import sys, json
from playwright.sync_api import sync_playwright
# usage: shot.py out.png "query" [w h]
out, qs = sys.argv[1], sys.argv[2]
w = int(sys.argv[3]) if len(sys.argv) > 3 else 1600; h = int(sys.argv[4]) if len(sys.argv) > 4 else 900
import http.server, threading, socketserver, os, functools
os.chdir(os.path.dirname(os.path.abspath(__file__)))
H = functools.partial(http.server.SimpleHTTPRequestHandler)
class Q(H.func):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), Q); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': w, 'height': h}); logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: logs.append('pageerror: ' + str(e)))
    pg.goto(f'http://127.0.0.1:{port}/gallery.html?{qs}'); pg.wait_for_function('window.__frames>8', timeout=90000); pg.wait_for_timeout(500)
    pg.screenshot(path=out); print('errors:', pg.evaluate('window.__errors'), logs[:10]); b.close()
