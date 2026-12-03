# -*- coding: utf-8 -*-
"""Tests for the PC reader. Run:  python test_wafir_pc.py   (needs: pip install playwright, and Chrome or WAFIR_CHROME)"""
import json
import os
import sys
import tempfile
import threading
import unittest
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import wafir_pc as w  # noqa: E402

PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082")


def fixture_server(port=0):
    class H(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path.startswith("/img/"):
                self.send_response(200)
                self.send_header("Content-Type", "image/png")
                self.end_headers()
                self.wfile.write(PNG)
                return
            name = self.path.strip("/").split("?")[0] or "generic"
            f = HERE / "fixtures" / (name + ".html")
            if not f.exists():
                self.send_response(404)
                self.end_headers()
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(f.read_bytes())

        def log_message(self, *a):
            pass

    srv = ThreadingHTTPServer(("127.0.0.1", port), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def browser():
    from playwright.sync_api import sync_playwright

    pw = sync_playwright().start()
    path = os.environ.get("WAFIR_CHROME")
    kw = {"executable_path": path} if path else {"channel": "chrome"}
    return pw, pw.chromium.launch(headless=True, **kw)


class Extract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.srv = fixture_server()
        cls.base = f"http://127.0.0.1:{cls.srv.server_address[1]}"
        cls.pw, cls.br = browser()

    @classmethod
    def tearDownClass(cls):
        cls.br.close()
        cls.pw.stop()
        cls.srv.shutdown()

    def rows(self, name):
        pg = self.br.new_page(viewport={"width": 1100, "height": 900})
        pg.goto(f"{self.base}/{name}")
        out = pg.evaluate(w.EXTRACT_JS)
        pg.close()
        return {r["n"]: r for r in out}

    def test_generic_cards(self):
        r = self.rows("generic")
        self.assertEqual(set(r), {"قشطة بوك 170 غ", "Puck Cream 160g", "قشطة المراعي 200 غ"}, r)
        a = r["قشطة بوك 170 غ"]
        self.assertEqual((a["p"], a["o"]), (5.75, 6.5))  # arabic digits, old price struck through
        self.assertTrue(a["img"].endswith("/img/a.png"))
        self.assertEqual(r["Puck Cream 160g"]["p"], 6.95)  # "SAR 6.95"
        self.assertIsNone(r["Puck Cream 160g"]["o"])
        self.assertEqual(r["قشطة المراعي 200 غ"]["p"], 7.25)  # number and currency in separate elements

    def test_no_decoys(self):
        names = " ".join(self.rows("generic"))
        for bad in ("تقييم", "رسوم", "الحد الأدنى", "بدون سعر"):
            self.assertNotIn(bad, names)

    def test_amazon(self):
        r = self.rows("amazon")
        self.assertEqual(set(r), {"قشطة بوك معلبة 170 جرام", "Puck Cream 160g Pack of 6"}, r)
        a = r["قشطة بوك معلبة 170 جرام"]
        self.assertEqual((a["p"], a["o"]), (5.75, 6.5))
        self.assertEqual(r["Puck Cream 160g Pack of 6"]["p"], 34.5)

    def test_store_matching(self):
        st = w.DEFAULT_STORES
        self.assertEqual(w.match_store("https://www.amazon.sa/s?k=x", st), "amz")
        self.assertEqual(w.match_store("https://www.ananinja.com/sa/ar", st), "ninja")
        self.assertEqual(w.match_store("https://www.keeta.com/x", st), "keeta")
        self.assertIsNone(w.match_store("https://example.com/amazon.sa", st))


class Adb(unittest.TestCase):
    def test_parse(self):
        xml = (HERE / "fixtures" / "ui.xml").read_text(encoding="utf-8")
        got = w.parse_ui(xml)
        self.assertEqual(list(got), ["ninja"])
        r = {o["n"]: o for o in got["ninja"]}
        self.assertEqual(set(r), {"قشطة بوك 170 غ", "Puck Cream 160g", "قشطة المراعي 200 غ"}, r)
        self.assertEqual((r["قشطة بوك 170 غ"]["p"], r["قشطة بوك 170 غ"]["o"]), (5.75, 6.5))
        self.assertEqual(r["Puck Cream 160g"]["p"], 6.95)
        self.assertEqual(r["قشطة المراعي 200 غ"]["p"], 7.25)

    def test_other_apps_ignored(self):
        xml = (HERE / "fixtures" / "ui.xml").read_text(encoding="utf-8").replace("sa.ananinja.app", "com.whatsapp")
        self.assertEqual(w.parse_ui(xml), {})

    def test_banana_is_not_nana(self):
        xml = (HERE / "fixtures" / "ui.xml").read_text(encoding="utf-8").replace("sa.ananinja.app", "com.banana.game")
        self.assertEqual(w.parse_ui(xml), {})


class Storage(unittest.TestCase):
    def test_merge_and_serve(self):
        d = tempfile.mkdtemp()
        db = w.Captured(Path(d) / "c.json")
        self.assertEqual(db.add("ninja", [{"n": "قشطة بوك 170 غ", "p": 5.75, "o": 6.5, "img": "http://x/a.png"}], "قشطة"), 1)
        self.assertEqual(db.add("ninja", [{"n": "قشطة بوك 170 غ", "p": 5.5}]), 0)  # same product: updated, not added
        self.assertEqual(db.add("ninja", [{"n": "x", "p": 1}, {"n": "سلعة", "p": 99999}, {"n": "سلعة جيدة", "p": "bad"}]), 0)
        snap = db.snapshot()
        self.assertEqual(len(snap), 1)
        self.assertEqual((snap[0]["p"], snap[0].get("o"), snap[0]["q"]), (5.5, None, "قشطة"))
        self.assertEqual(len(w.Captured(Path(d) / "c.json").snapshot()), 1)  # survives restart
        srv = w.start_server(0, "tok123", db.snapshot)
        port = srv.server_address[1]
        r = urllib.request.urlopen(f"http://127.0.0.1:{port}/tok123/captured.json")
        self.assertEqual(r.headers["Access-Control-Allow-Origin"], "*")
        self.assertEqual(json.loads(r.read().decode("utf-8"))[0]["n"], "قشطة بوك 170 غ")
        with self.assertRaises(urllib.error.HTTPError) as e:
            urllib.request.urlopen(f"http://127.0.0.1:{port}/wrong/captured.json")
        self.assertEqual(e.exception.code, 404)
        srv.shutdown()


class EndToEnd(unittest.TestCase):
    """Real run of the script: opens the store page, searches, saves what it reads."""

    def test_auto_search(self):
        srv = fixture_server()
        port = srv.server_address[1]
        d = Path(tempfile.mkdtemp())
        (d / "stores.json").write_text(json.dumps({
            "amz": {"name": "أمازون", "domains": [f"127.0.0.1:{port}"], "search": f"http://127.0.0.1:{port}/amazon?k={{q}}", "home": None},
            "ninja": {"name": "نينجا", "domains": ["nonexistent.invalid"], "search": None, "home": None},
        }, ensure_ascii=False), encoding="utf-8")
        args = ["--items", "قشطة", "--once", "--headless", "--stores", str(d / "stores.json"), "--data", str(d / "c.json"),
                "--profile", str(d / "prof"), "--port", "0"]
        chrome = os.environ.get("WAFIR_CHROME")
        if chrome:
            args += ["--chrome-path", chrome]
        self.assertEqual(w.main(args), 0)
        data = json.loads((d / "c.json").read_text(encoding="utf-8"))
        self.assertEqual({(x["s"], x["n"], x["p"], x["q"]) for x in data},
                         {("amz", "قشطة بوك معلبة 170 جرام", 5.75, "قشطة"), ("amz", "Puck Cream 160g Pack of 6", 34.5, "قشطة")})
        srv.shutdown()


if __name__ == "__main__":
    unittest.main(verbosity=2)
