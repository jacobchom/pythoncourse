"""Run Argue the text on your own computer.

    pip install -r requirements.txt
    python server.py            then open http://localhost:8000

Needs a Claude API credential (see README.md). The quote bank, checker and
drills work without one.
"""
import json
import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

try:
    import anthropic
except ImportError:
    anthropic = None

SITE = Path(__file__).resolve().parent / "site"
MODEL = os.environ.get("CLAUDE_MODEL", "claude-opus-5-6")
EFFORT = {"default": "medium", "complex": "high"}
MAX_BODY = 400_000


def status():
    if anthropic is None:
        return {"ready": False, "reason": "Arguing needs the anthropic package. Run: pip install -r requirements.txt"}
    return {"ready": True}


class Handler(SimpleHTTPRequestHandler):
    def send_json(self, code, data):
        body = json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/status":
            return self.send_json(200, status())
        super().do_GET()

    def do_POST(self):
        # Only this page may spend your API credit.
        origin = self.headers.get("Origin")
        if self.path != "/api/ask" or (origin and origin.split("//")[-1] != self.headers.get("Host")):
            return self.send_json(404, {"error": "Not found"})
        if anthropic is None:
            return self.send_json(503, {"error": status()["reason"]})
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= MAX_BODY:
                raise ValueError
            data = json.loads(self.rfile.read(size))
            turns = [{"role": t["role"], "content": t["content"]} for t in data["turns"]
                     if t["role"] in ("user", "assistant") and isinstance(t["content"], str)]
            effort = EFFORT.get(data.get("tier"), "medium")
        except (ValueError, KeyError, TypeError):
            return self.send_json(400, {"error": "That request was not understood."})

        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.end_headers()
        try:
            with anthropic.Anthropic().beta.messages.stream(
                model=MODEL,
                max_tokens=16000,
                thinking={"type": "adaptive"},
                output_config={"effort": effort},
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",
                messages=turns,
            ) as stream:
                for text in stream.text_stream:
                    self.write(text)
                if stream.get_final_message().stop_reason == "refusal":
                    self.write("\0Claude declined to answer that. Reword your last point and try again.")
        except (BrokenPipeError, ConnectionResetError):
            pass  # Stop was pressed.
        except anthropic.AuthenticationError:
            self.write("\0The API key was not accepted.")
        except anthropic.RateLimitError:
            self.write("\0Rate limit reached. Wait a minute, then try again.")
        except anthropic.APIStatusError as e:
            self.write(f"\0Claude returned an error ({e.status_code}). Try again.")
        except anthropic.APIConnectionError:
            self.write("\0Could not reach Claude. Check your internet connection.")
        except (anthropic.AnthropicError, TypeError):
            self.write("\0No Claude credential was found. See README.md.")

    def write(self, text):
        self.wfile.write(text.encode())
        self.wfile.flush()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f"Argue the text is running at http://localhost:{port}  (Ctrl+C to stop)")
    try:
        ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=str(SITE))).serve_forever()
    except KeyboardInterrupt:
        pass
