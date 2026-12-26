"""Run the downloaded Porto Lume static site from its own directory."""
from pathlib import Path
import functools,http.server,webbrowser
p=Path(__file__).resolve().parent
handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(p))
with http.server.ThreadingHTTPServer(('127.0.0.1',0),handler) as server:
    link=f'http://127.0.0.1:{server.server_port}/'
    print('Porto Lume:',link,'· Stop with Ctrl+C')
    webbrowser.open(link)
    try:server.serve_forever()
    except KeyboardInterrupt:pass