"""Serve the game locally and open it in a browser:  python play.py"""
import functools
import http.server
import pathlib
import threading
import webbrowser


class Handler(http.server.SimpleHTTPRequestHandler):
    # Windows registries sometimes map .js to text/plain, which browsers refuse for modules.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    root = str(pathlib.Path(__file__).resolve().parent)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=root))
    url = f"http://127.0.0.1:{server.server_port}/"
    print(f"Fall Line is running at {url}  (Ctrl+C to stop)")
    threading.Timer(0.5, webbrowser.open, [url]).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
