"""
MAKKAL AI – Phase 5 Automated Chrome CDP Visual, Overflow & Interactive Verification
Pure stdlib WebSocket CDP client (zero external Python dependencies).
Tests ALL 13 required viewport widths + logos + console/network errors + Tamil & English UI + AI Chat.
"""

import base64
import json
import os
import socket
import struct
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request

CHROME_PATH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
OUT_DIR = r"C:\Users\surya\.gemini\antigravity\brain\668b8d84-e14e-4904-bc7e-31eef14590a7\screenshots"
BASE_URL = "http://127.0.0.1:3000"

VIEWPORT_WIDTHS = [320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1366, 1440, 1920]
CHECK_ROUTES = ["/", "/services", "/assistant", "/admin/login"]

os.makedirs(OUT_DIR, exist_ok=True)
for proxy_var in ["HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy"]:
    os.environ.pop(proxy_var, None)
os.environ["NO_PROXY"] = "127.0.0.1,localhost"


class StdlibWebSocket:
    def __init__(self, ws_url: str, timeout: float = 20.0):
        parsed = urllib.parse.urlparse(ws_url)
        host = parsed.hostname or "127.0.0.1"
        port = parsed.port or 80
        path = parsed.path + (f"?{parsed.query}" if parsed.query else "")
        self.sock = socket.create_connection((host, port), timeout=timeout)
        key = base64.b64encode(os.urandom(16)).decode("ascii")
        handshake = (
            f"GET {path} HTTP/1.1\r\n"
            f"Host: {host}:{port}\r\n"
            f"Upgrade: websocket\r\n"
            f"Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            f"Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(handshake.encode("ascii"))
        buf = b""
        while b"\r\n\r\n" not in buf:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise ConnectionError("WebSocket handshake EOF")
            buf += chunk
        header_end = buf.index(b"\r\n\r\n") + 4
        self.extra = buf[header_end:]

    def _read_exact(self, n: int) -> bytes:
        data = self.extra
        self.extra = b""
        while len(data) < n:
            chunk = self.sock.recv(n - len(data))
            if not chunk:
                raise ConnectionError("WebSocket unexpected EOF")
            data += chunk
        if len(data) > n:
            self.extra = data[n:]
            return data[:n]
        return data

    def send_text(self, text: str):
        payload = text.encode("utf-8")
        mask = os.urandom(4)
        header = bytearray([0x81])
        length = len(payload)
        if length < 126:
            header.append(0x80 | length)
        elif length < 65536:
            header.append(0x80 | 126)
            header.extend(struct.pack("!H", length))
        else:
            header.append(0x80 | 127)
            header.extend(struct.pack("!Q", length))
        header.extend(mask)
        masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
        self.sock.sendall(bytes(header) + masked)

    def recv_text(self) -> str:
        fragments = []
        while True:
            b1, b2 = self._read_exact(2)
            fin = (b1 & 0x80) != 0
            opcode = b1 & 0x0F
            masked = (b2 & 0x80) != 0
            length = b2 & 0x7F
            if length == 126:
                (length,) = struct.unpack("!H", self._read_exact(2))
            elif length == 127:
                (length,) = struct.unpack("!Q", self._read_exact(8))
            mask_key = self._read_exact(4) if masked else b""
            payload = self._read_exact(length)
            if masked:
                payload = bytes(b ^ mask_key[i % 4] for i, b in enumerate(payload))
            if opcode == 0x8:
                raise ConnectionError("WebSocket closed")
            if opcode == 0x9:
                continue
            if opcode in (0x1, 0x0, 0x2):
                fragments.append(payload)
                if fin:
                    return b"".join(fragments).decode("utf-8")

    def close(self):
        try:
            self.sock.close()
        except Exception:
            pass


class CDPSession:
    def __init__(self, ws_url: str):
        self.ws = StdlibWebSocket(ws_url, timeout=20.0)
        self.msg_id = 0
        self.console_errors = []
        self.page_errors = []
        self.failed_requests = []

    def send(self, method: str, params=None):
        self.msg_id += 1
        cid = self.msg_id
        self.ws.send_text(json.dumps({"id": cid, "method": method, "params": params or {}}))
        deadline = time.time() + 20
        while time.time() < deadline:
            msg = json.loads(self.ws.recv_text())
            if "method" in msg:
                m = msg["method"]
                p = msg.get("params", {})
                if m == "Runtime.consoleAPICalled" and p.get("type") == "error":
                    args = [str(a.get("value", a.get("description", ""))) for a in p.get("args", [])]
                    self.console_errors.append(" ".join(args))
                elif m == "Runtime.exceptionThrown":
                    self.page_errors.append(json.dumps(p.get("exceptionDetails", {}))[:300])
                elif m == "Network.responseReceived":
                    status = p.get("response", {}).get("status", 200)
                    url = p.get("response", {}).get("url", "")
                    if status >= 500:
                        self.failed_requests.append(f"{status} {url}")
            if msg.get("id") == cid:
                if "error" in msg:
                    raise RuntimeError(f"CDP error on {method}: {msg['error']}")
                return msg.get("result", {})
        raise TimeoutError(f"CDP timeout on {method}")

    def close(self):
        self.ws.close()


def http_get_json(url: str):
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(url, timeout=10) as resp:
        return json.loads(resp.read().decode("utf-8"))


def run_via_devtools():
    user_data_dir = tempfile.mkdtemp(prefix="phase5_cdp_")
    port = 9229
    proc = subprocess.Popen(
        [
            CHROME_PATH,
            "--headless=new",
            f"--remote-debugging-port={port}",
            "--disable-gpu",
            "--no-sandbox",
            "--disable-dev-shm-usage",
            f"--user-data-dir={user_data_dir}",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    targets = None
    for _ in range(25):
        try:
            targets = http_get_json(f"http://127.0.0.1:{port}/json/list")
            if targets:
                break
        except Exception:
            time.sleep(0.3)
    if not targets:
        proc.kill()
        raise RuntimeError("Chrome CDP endpoint did not start on port 9229")

    try:
        page_target = next((t for t in targets if t.get("type") == "page"), targets[0])
        cdp = CDPSession(page_target["webSocketDebuggerUrl"])
        cdp.send("Page.enable")
        cdp.send("Runtime.enable")
        cdp.send("Network.enable")

        results = {"matrix": [], "logos": [], "interactive": {}, "errors": {}}

        for width in VIEWPORT_WIDTHS:
            height = 844 if width < 768 else 900
            cdp.send(
                "Emulation.setDeviceMetricsOverride",
                {"width": width, "height": height, "deviceScaleFactor": 1, "mobile": width < 768},
            )
            for route in CHECK_ROUTES:
                cdp.send("Page.navigate", {"url": f"{BASE_URL}{route}"})
                time.sleep(0.85)
                cdp.send(
                    "Runtime.evaluate",
                    {"expression": "const f=document.querySelector('footer'); if(f) f.scrollIntoView({behavior:'instant'}); else window.scrollTo(0, document.body.scrollHeight);", "returnByValue": True},
                )
                time.sleep(0.45)
                cdp.send(
                    "Runtime.evaluate",
                    {"expression": "window.scrollTo(0, 0);", "returnByValue": True},
                )
                # Poll until images finish decoding (up to 4s max)
                for _ in range(16):
                    ready = cdp.send(
                        "Runtime.evaluate",
                        {
                            "expression": "document.readyState === 'complete' && Array.from(document.querySelectorAll('img')).every(i => i.complete && i.naturalWidth > 0)",
                            "returnByValue": True,
                        },
                    )
                    if ready.get("result", {}).get("value") is True:
                        break
                    time.sleep(0.25)

                eval_res = cdp.send(
                    "Runtime.evaluate",
                    {
                        "expression": """(() => {
                            const html = document.documentElement;
                            const imgs = Array.from(document.querySelectorAll('img')).map(img => ({
                                alt: img.alt,
                                src: img.getAttribute('src'),
                                complete: img.complete,
                                naturalWidth: img.naturalWidth,
                                width: Math.round(img.getBoundingClientRect().width),
                                height: Math.round(img.getBoundingClientRect().height),
                            }));
                            return {
                                scrollWidth: html.scrollWidth,
                                innerWidth: window.innerWidth,
                                overflow: html.scrollWidth > window.innerWidth,
                                mainPresent: Boolean(document.getElementById('main-content')),
                                title: document.title,
                                imgs,
                            };
                        })()""",
                        "returnByValue": True,
                    },
                )
                val = eval_res.get("result", {}).get("value", {})
                results["matrix"].append(
                    {
                        "width": width,
                        "route": route,
                        "scrollWidth": val.get("scrollWidth"),
                        "innerWidth": val.get("innerWidth"),
                        "overflow": val.get("overflow"),
                        "mainPresent": val.get("mainPresent"),
                        "brokenImgs": [
                            i for i in val.get("imgs", []) if not i.get("complete") or (i.get("naturalWidth") or 0) == 0
                        ],
                    }
                )
                if width in (320, 375, 768, 1280, 1440):
                    safe_route = route.strip("/").replace("/", "_") or "home"
                    shot = cdp.send("Page.captureScreenshot", {"format": "png"})
                    out_file = os.path.join(OUT_DIR, f"phase5_{safe_route}_{width}.png")
                    with open(out_file, "wb") as f:
                        f.write(base64.b64decode(shot["data"]))

                if width in (375, 1440):
                    results["logos"].extend(
                        [
                            {"width": width, "route": route, **i}
                            for i in val.get("imgs", [])
                            if "makkal" in (i.get("alt") or "").lower() or "icon" in (i.get("src") or "").lower()
                        ]
                    )

        # Interactive check 1: Bilingual switch Tamil <-> English on Home at 1440x900
        cdp.send("Emulation.setDeviceMetricsOverride", {"width": 1440, "height": 900, "deviceScaleFactor": 1, "mobile": False})
        cdp.send("Page.navigate", {"url": f"{BASE_URL}/"})
        time.sleep(1.2)
        h1_ta = cdp.send("Runtime.evaluate", {"expression": "document.querySelector('h1')?.textContent || ''", "returnByValue": True})
        results["interactive"]["tamilH1"] = h1_ta.get("result", {}).get("value")

        cdp.send(
            "Runtime.evaluate",
            {
                "expression": """(() => {
                    const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.trim() === 'English');
                    if (btn) btn.click();
                    return Boolean(btn);
                })()""",
                "returnByValue": True,
            },
        )
        time.sleep(0.8)
        en_shot = cdp.send("Page.captureScreenshot", {"format": "png"})
        with open(os.path.join(OUT_DIR, "phase5_home_english_1440.png"), "wb") as f:
            f.write(base64.b64decode(en_shot["data"]))
        h1_en = cdp.send("Runtime.evaluate", {"expression": "document.querySelector('h1')?.textContent || ''", "returnByValue": True})
        results["interactive"]["englishH1"] = h1_en.get("result", {}).get("value")

        # Switch back to Tamil
        cdp.send(
            "Runtime.evaluate",
            {
                "expression": """(() => {
                    const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.trim() === 'தமிழ்');
                    if (btn) btn.click();
                    return Boolean(btn);
                })()""",
                "returnByValue": True,
            },
        )
        time.sleep(0.6)
        ta_shot = cdp.send("Page.captureScreenshot", {"format": "png"})
        with open(os.path.join(OUT_DIR, "phase5_home_tamil_1440.png"), "wb") as f:
            f.write(base64.b64decode(ta_shot["data"]))

        # Interactive check 2: AI Assistant Tanglish query
        cdp.send("Page.navigate", {"url": f"{BASE_URL}/assistant?q=jaathi%20certificate%20epdi%20vangurathu"})
        time.sleep(3.0)
        ai_shot = cdp.send("Page.captureScreenshot", {"format": "png"})
        with open(os.path.join(OUT_DIR, "phase5_assistant_tanglish_1440.png"), "wb") as f:
            f.write(base64.b64decode(ai_shot["data"]))
        ai_body = cdp.send(
            "Runtime.evaluate",
            {"expression": "document.body.innerText.slice(0, 1200)", "returnByValue": True},
        )
        results["interactive"]["assistantSnippet"] = ai_body.get("result", {}).get("value")

        results["errors"] = {
            "consoleErrors": cdp.console_errors,
            "pageErrors": cdp.page_errors,
            "failed5xxRequests": cdp.failed_requests,
        }
        cdp.close()
        print(json.dumps(results, ensure_ascii=False, indent=2))
        overflow_fails = [m for m in results["matrix"] if m["overflow"] or not m["mainPresent"] or m["brokenImgs"]]
        if overflow_fails or results["errors"]["pageErrors"] or results["errors"]["failed5xxRequests"]:
            sys.exit(1)
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


if __name__ == "__main__":
    run_via_devtools()
