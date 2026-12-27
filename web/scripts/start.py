"""Start the extracted archive on loopback. A stable origin keeps game saves accessible."""
from pathlib import Path
import functools, http.server, webbrowser

static = Path(__file__).resolve().parent
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(static))
try:
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 5210), handler)
except OSError:
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    print('Port 5210 is busy. Saves on this temporary port are separate.')
with server:
    link = f'http://127.0.0.1:{server.server_port}/'
    print('Porto Lume:', link, '· Game:',link+'game/', '· Stop with Ctrl+C')
    webbrowser.open(link)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
