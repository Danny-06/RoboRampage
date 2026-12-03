"""Serve the original game to Ruffle's web build on this PC only, for the Phase 2 reference run.

usage: python -I -u tools/serve_reference.py <project folder> [port]

Reads only. Binds to 127.0.0.1. URL layout:
  /site/...                                   -> original/site/...           (the portal's folder layout)
  /ruffle/...                                 -> .tools/ruffle/nightly-2026-12-02/web/...
  /site/games/robo-rampage/es/play.html?swf=X -> a generated page that plays X with Ruffle, placed beside the SWF
                                                 so relative URLs (assets/waves.json) resolve as on the site
  /log                                        -> POST: the page sends Ruffle's console lines; printed here
Anything else is 404. Nothing outside the two folders above is reachable (paths are resolved and checked).
Every response carries a Content-Security-Policy that keeps the browser's requests on this server. That covers
the browser build only: Ruffle desktop pointed at this server still fetches whatever the SWF asks for.
"""
import html
import http.server
import os
import sys
import urllib.parse

RUFFLE = os.path.join('.tools', 'ruffle', 'nightly-2026-12-02', 'web')
GAME_DIR = '/site/games/robo-rampage/es/'
CSP = ("default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; connect-src 'self'; "
       "img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; "
       "worker-src 'self' blob:; font-src 'self' data:")
TYPES = {'.swf': 'application/x-shockwave-flash', '.wasm': 'application/wasm', '.js': 'text/javascript',
         '.json': 'application/json', '.map': 'application/json', '.html': 'text/html; charset=utf-8'}

PAGE = """<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>reference: {swf}</title>
<style>body{{margin:0;background:#222;color:#ccc;font:12px monospace}} #p{{width:600px;height:600px}}</style>
<script>
window.RufflePlayer = window.RufflePlayer || {{}};
window.RufflePlayer.config = {{ autoplay: "on", unmuteOverlay: "hidden", splashScreen: false,
  letterbox: "off", logLevel: "info", allowNetworking: "all", publicPath: "/ruffle/" }};
// Forward console lines to the server so they can be kept with the reference run.
(function() {{
  for (const level of ["log", "info", "warn", "error"]) {{
    const orig = console[level].bind(console);
    console[level] = function(...a) {{
      orig(...a);
      try {{ navigator.sendBeacon("/log", level + " " + a.map(String).join(" ")); }} catch (e) {{}}
    }};
  }}
  window.addEventListener("error", e => navigator.sendBeacon("/log", "pageerror " + e.message));
}})();
</script>
<script src="/ruffle/ruffle.js"></script>
</head><body>
<div id="p"></div>
<script>
const ruffle = window.RufflePlayer.newest();
const player = ruffle.createPlayer();
player.style.width = "600px"; player.style.height = "600px";
document.getElementById("p").appendChild(player);
player.load({{ url: "{swf}", parameters: {params} }}).catch(e => console.error("load failed", e));
</script>
</body></html>
"""


def main():
    root = os.path.abspath(sys.argv[1])
    port = int(sys.argv[2]) if len(sys.argv) > 2 else 8765
    mounts = {'/site/': os.path.join(root, 'original', 'site'), '/ruffle/': os.path.join(root, RUFFLE)}
    for d in mounts.values():
        if not os.path.isdir(d):
            sys.exit('missing folder: ' + d)

    class Handler(http.server.BaseHTTPRequestHandler):
        def send(self, code, body, ctype='text/plain; charset=utf-8'):
            self.send_response(code)
            self.send_header('Content-Type', ctype)
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-store')
            # Keep every request the page or Ruffle makes on this server (gameloader.swf asks www.miniclip.com).
            self.send_header('Content-Security-Policy', CSP)
            self.end_headers()
            if self.command != 'HEAD':
                self.wfile.write(body)

        def do_HEAD(self):
            self.do_GET()

        def do_POST(self):
            if self.path != '/log':
                return self.send(404, b'not found')
            n = min(int(self.headers.get('Content-Length', '0')), 20000)
            line = self.rfile.read(n).decode('utf-8', 'replace')
            print('[page] ' + line.replace('\n', ' | '), flush=True)
            self.send(204, b'')

        def do_GET(self):
            url = urllib.parse.urlsplit(self.path)
            path = urllib.parse.unquote(url.path)
            if path == GAME_DIR + 'play.html':
                q = urllib.parse.parse_qs(url.query)
                swf = q.get('swf', ['roborampage_original.swf'])[0]
                if '/' in swf or '\\' in swf or not swf.endswith('.swf'):
                    return self.send(400, b'bad swf name')
                params = {k: v[0] for k, v in q.items() if k != 'swf'}
                import json
                page = PAGE.format(swf=html.escape(swf), params=json.dumps(params))
                return self.send(200, page.encode('utf-8'), TYPES['.html'])
            for prefix, folder in mounts.items():
                if path.startswith(prefix):
                    full = os.path.realpath(os.path.join(folder, path[len(prefix):]))
                    if os.path.commonpath([full, os.path.realpath(folder)]) != os.path.realpath(folder):
                        return self.send(403, b'outside the served folder')
                    if not os.path.isfile(full):
                        return self.send(404, b'not found')
                    with open(full, 'rb') as fh:
                        body = fh.read()
                    ext = os.path.splitext(full)[1].lower()
                    return self.send(200, body, TYPES.get(ext, 'application/octet-stream'))
            return self.send(404, b'not found')

        def log_message(self, fmt, *args):
            print('[http] ' + (fmt % args), flush=True)

    server = http.server.ThreadingHTTPServer(('127.0.0.1', port), Handler)
    print('serving on http://127.0.0.1:%d%splay.html' % (port, GAME_DIR), flush=True)
    server.serve_forever()


if __name__ == '__main__':
    main()
