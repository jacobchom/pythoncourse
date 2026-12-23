"""Run: python tests/test_server.py   (no key needed; Claude is faked)"""
import json, sys, threading, urllib.error, urllib.request
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server

calls = []
class Stream:
    def __init__(self, stop): self.stop, self.text_stream = stop, iter(["Prove ", "it."])
    def __enter__(self): return self
    def __exit__(self, *a): return False
    def get_final_message(self): return type("M", (), {"stop_reason": self.stop})
class Fake:
    stop = "end_turn"
    def __init__(self): self.beta = self.messages = self
    def stream(self, **k): calls.append(k); return Stream(Fake.stop)
server.anthropic.Anthropic = Fake

s = ThreadingHTTPServer(("127.0.0.1", 0), partial(server.Handler, directory=str(server.SITE)))
threading.Thread(target=s.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{s.server_port}"
def post(body, **h):
    try: return urllib.request.urlopen(urllib.request.Request(url + "/api/ask", json.dumps(body).encode(), h)).read().decode()
    except urllib.error.HTTPError as e: return e.code
turn = {"turns": [{"role": "user", "content": "hi"}], "tier": "complex"}
assert json.load(urllib.request.urlopen(url + "/api/status"))["ready"]
assert post(turn) == "Prove it." and calls[0]["output_config"] == {"effort": "high"}
assert post({"nope": 1}) == 400
assert post(turn, Origin="https://evil.example") == 404
Fake.stop = "refusal"; assert "\0Claude declined" in post(turn)
print("ok: server")
