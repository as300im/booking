#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
وفّر - قارئ الأسعار للكمبيوتر

يقرأ الأسعار والأسماء والصور من صفحات متاجر التوصيل المفتوحة في متصفحك أنت
(أو من تطبيقات أندرويد على محاكي/جوال متصل عبر adb)، ويعرضها لتطبيق وفّر على
جوالك عبر الواي فاي. لا يستخدم أي API ولا يتجاوز أي حماية: يقرأ فقط ما يظهر
أمامك على الشاشة.

أمثلة:
  python wafir_pc.py                         يسألك عن الأغراض ثم يبحث ويقرأ
  python wafir_pc.py --items "قشطة,لبن"      بدون سؤال
  python wafir_pc.py --watch                 يقرأ أي صفحة متجر تفتحها بنفسك
  python wafir_pc.py --adb                   يقرأ تطبيقات أندرويد عبر adb
"""
import argparse
import json
import os
import random
import re
import secrets
import socket
import subprocess
import sys
import threading
import time
import xml.etree.ElementTree as ET
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, urlparse

HERE = Path(__file__).resolve().parent

DEFAULT_STORES = {
    "amz": {"name": "أمازون", "domains": ["amazon.sa"], "search": "https://www.amazon.sa/s?k={q}", "home": "https://www.amazon.sa/"},
    "ninja": {"name": "نينجا", "domains": ["ananinja.com"], "search": None, "home": "https://www.ananinja.com/"},
    "keeta": {"name": "كيتا", "domains": ["keeta"], "search": None, "home": None},
    "nana": {"name": "نعناع", "domains": ["nana.sa"], "search": None, "home": "https://www.nana.sa/"},
    "tal": {"name": "طلبات", "domains": ["talabat.com"], "search": None, "home": "https://www.talabat.com/"},
}

CAPTCHA_HINTS = ("captcha", "robot check", "enter the characters you see", "are you a human",
                 "verify you are human", "تحقق من أنك", "لست روبوتا", "لست روبوت")

# JavaScript run inside the page. It only reads what is visible on the page.
EXTRACT_JS = r"""
() => {
  const AR = '٠١٢٣٤٥٦٧٨٩', FA = '۰۱۲۳۴۵۶۷۸۹';
  const norm = s => String(s == null ? '' : s)
    .replace(/[٠-٩]/g, d => AR.indexOf(d)).replace(/[۰-۹]/g, d => FA.indexOf(d))
    .replace(/٫/g, '.').replace(/٬/g, ',')
    .replace(/[ ‎‏‪-‮]/g, ' ').replace(/\s+/g, ' ').trim();
  const CUR = '(?:SAR|SR|ر\\s?\\.?\\s?س|﷼|ريال)';
  const NUM = '(\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d{1,5}(?:[.,]\\d{1,2})?)';
  const reA = new RegExp('^' + CUR + '\\s*' + NUM + '$', 'i');
  const reB = new RegExp('^' + NUM + '\\s*' + CUR + '$', 'i');
  const price = t => {
    t = norm(t).replace(/[.\s]+$/, '');
    if (!t || t.length > 28) return null;
    const m = t.match(reA) || t.match(reB);
    if (!m) return null;
    let s = m[1];
    if (s.includes(',') && s.includes('.')) s = s.replace(/,/g, '');
    else if (/^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
    else s = s.replace(',', '.');
    const v = parseFloat(s);
    return isFinite(v) && v > 0 ? v : null;
  };
  const vis = e => {
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const cs = getComputedStyle(e);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  };
  const abs = u => { try { return new URL(u, location.href).href; } catch (e) { return null; } };

  // Amazon result pages have a stable structure
  const az = [...document.querySelectorAll('[data-component-type="s-search-result"]')];
  if (az.length) {
    const out = [];
    for (const c of az) {
      const h = c.querySelector('h2');
      const n = h ? norm(h.textContent) : '';
      const pe = c.querySelector('.a-price:not(.a-text-price) .a-offscreen');
      const oe = c.querySelector('.a-text-price .a-offscreen');
      const im = c.querySelector('img.s-image');
      const p = pe ? price(pe.textContent) : null;
      if (!n || !p) continue;
      out.push({n, p, o: oe ? price(oe.textContent) : null, img: im ? abs(im.currentSrc || im.src) : null});
    }
    if (out.length) return out;
  }

  const struck = e => {
    for (let a = e, i = 0; a && i < 3; a = a.parentElement, i++) {
      if (['DEL', 'S', 'STRIKE'].includes(a.tagName)) return true;
      if (((getComputedStyle(a).textDecorationLine) || '').includes('line-through')) return true;
      const cn = typeof a.className === 'string' ? a.className : '';
      if (/(^|[\s_-])(old|was|before|strike|original|crossed|prev)([\s_-]|$)/i.test(cn)) return true;
    }
    return false;
  };
  const leaves = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|SVG|PATH|TITLE)$/i.test(e.tagName)) continue;
    const t = e.textContent;
    if (!t || t.length > 40 || price(t) == null) continue;
    let inner = false;
    for (const c of e.children) { const ct = c.textContent; if (ct && ct.length <= 40 && price(ct) != null) { inner = true; break; } }
    if (inner || !vis(e)) continue;
    leaves.push({e, p: price(t), old: struck(e)});
  }
  const cur = leaves.filter(l => !l.old);
  const BAD = /^(أضف|اضف|إضافة|اضافة|add|add to cart|cart|السلة|خصم|off|تقييم|rating|توصيل|delivery|عرض|offer|see all|عرض الكل|المزيد|more|search|بحث|sponsored|ممول|مموّل|نفذت الكمية|غير متوفر|out of stock)$/i;
  const FEE = /رسوم|التوصيل|توصيل|الحد الأدنى|الضريبة|المجموع|الإجمالي|\b(delivery|minimum|fee|fees|tax|total|subtotal)\b/i;
  const isName = t => {
    t = norm(t);
    if (t.length < 3 || t.length > 140) return false;
    if (((t.match(/\p{L}/gu)) || []).length < 3) return false;
    if (price(t) != null || BAD.test(t) || FEE.test(t)) return false;
    return true;
  };
  const imgOf = a => {
    let best = null, ba = 0;
    for (const i of a.querySelectorAll('img')) {
      const r = i.getBoundingClientRect();
      if (r.width < 40 || r.height < 40) continue;
      const src = i.currentSrc || i.src || i.getAttribute('data-src') || '';
      if (!src || src.startsWith('data:')) continue;
      if (r.width * r.height > ba) { ba = r.width * r.height; best = src; }
    }
    return best ? abs(best) : null;
  };
  const nameOf = a => {
    const h = a.querySelector('h1,h2,h3,h4,h5,h6,[role=heading]');
    if (h && isName(h.textContent)) return norm(h.textContent);
    let best = null;
    const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const t = norm(n.data);
      if (!isName(t)) continue;
      const pe = n.parentElement;
      if (pe && pe.closest('button,[role=button],script,style')) continue;
      if (!best || t.length > best.length) best = t;
    }
    if (!best) { const im = a.querySelector('img[alt]'); if (im && isName(im.alt)) best = norm(im.alt); }
    return best;
  };
  const out = [], seen = new Set();
  for (const l of cur) {
    let a = l.e.parentElement, card = null;
    for (let i = 0; a && a !== document.body && i < 9; i++, a = a.parentElement) {
      if (cur.filter(x => a.contains(x.e)).length > 1) break;
      const nm = nameOf(a);
      if (nm) { card = {a, nm, img: imgOf(a)}; if (card.img) break; }
    }
    if (!card) continue;
    const olds = leaves.filter(x => x.old && card.a.contains(x.e)).map(x => x.p).filter(v => v > l.p);
    const key = card.nm + '|' + l.p;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({n: card.nm, p: l.p, o: olds.length ? Math.max(...olds) : null, img: card.img});
  }
  return out;
}
"""


def say(msg):
    print(msg, flush=True)


def now_ms():
    return int(time.time() * 1000)


# ---------------------------------------------------------------- storage
class Captured:
    """Everything read so far, kept in memory and in captured.json."""

    def __init__(self, path, limit=400):
        self.path = Path(path)
        self.limit = limit
        self.lock = threading.Lock()
        self.items = {}
        try:
            for it in json.loads(self.path.read_text(encoding="utf-8")):
                self.items[it["s"] + "|" + it["n"]] = it
        except Exception:
            pass

    def add(self, sid, offers, q=None):
        added = 0
        t = now_ms()
        with self.lock:
            for o in offers:
                try:
                    n = re.sub(r"\s+", " ", str(o["n"])).strip()
                    p = float(o["p"])
                except Exception:
                    continue
                if not (3 <= len(n) <= 160) or not (0 < p < 5000):
                    continue
                key = sid + "|" + n
                it = self.items.get(key)
                if it is None:
                    it = self.items[key] = {"s": sid, "n": n}
                    added += 1
                it["p"] = round(p, 2)
                old = o.get("o")
                if old and float(old) > p:
                    it["o"] = round(float(old), 2)
                else:
                    it.pop("o", None)
                if o.get("img"):
                    it["img"] = o["img"]
                if q:
                    it["q"] = q
                it["t"] = t
            self._save_locked()
        return added

    def snapshot(self):
        with self.lock:
            return sorted(self.items.values(), key=lambda x: -x.get("t", 0))[: self.limit]

    def _save_locked(self):
        data = sorted(self.items.values(), key=lambda x: -x.get("t", 0))[: self.limit]
        keep = {it["s"] + "|" + it["n"] for it in data}
        self.items = {k: v for k, v in self.items.items() if k in keep}
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        os.replace(tmp, self.path)


# ---------------------------------------------------------------- LAN server
def make_handler(token, provider):
    base = "/" + token

    class H(BaseHTTPRequestHandler):
        def _send(self, code, body, ctype="application/json; charset=utf-8"):
            data = body if isinstance(body, bytes) else body.encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def do_OPTIONS(self):
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Headers", "*")
            self.end_headers()

        def do_GET(self):
            path = self.path.split("?", 1)[0]
            if path == base + "/captured.json":
                self._send(200, json.dumps(provider(), ensure_ascii=False))
            elif path == base + "/ping":
                self._send(200, '{"ok":true}')
            else:
                self._send(404, '{"error":"not found"}')

        def log_message(self, *a):
            pass

    return H


def start_server(port, token, provider):
    srv = ThreadingHTTPServer(("0.0.0.0", port), make_handler(token, provider))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except Exception:
        return "127.0.0.1"
    finally:
        s.close()


# ---------------------------------------------------------------- browser mode
def match_store(url, stores):
    try:
        netloc = urlparse(url).netloc.lower()
    except Exception:
        return None
    for sid, st in stores.items():
        for d in st.get("domains") or []:
            if d and d.lower() in netloc:
                return sid
    return None


def looks_blocked(page):
    try:
        text = (page.title() + " " + page.inner_text("body")[:1200]).lower()
    except Exception:
        return False
    return any(h in text for h in CAPTCHA_HINTS)


def wait_if_blocked(page, name):
    if not looks_blocked(page):
        return
    say(f"  [{name}] الموقع يطلب التحقق منك (كابتشا). حلّه بنفسك في المتصفح، وبعدها أكمل تلقائياً…")
    for _ in range(150):
        time.sleep(2)
        if not looks_blocked(page):
            return
    say(f"  [{name}] ما انحلّ التحقق، أتخطى هذه الصفحة.")


def extract(page, sid, st, db, q=None):
    try:
        rows = page.evaluate(EXTRACT_JS)
    except Exception:
        return 0  # the page is navigating; we will read it on the next round
    if not rows:
        return 0
    added = db.add(sid, rows, q)
    if added:
        say(f"  [{st['name']}] +{added} منتج جديد ({len(rows)} على الصفحة)")
    return added


def launch_browser(pw, args):
    profile = str(Path(args.profile).resolve())
    common = dict(headless=args.headless, locale="ar-SA", no_viewport=not args.headless)
    attempts = []
    if args.chrome_path:
        attempts.append(dict(executable_path=args.chrome_path))
    else:
        attempts += [dict(channel="chrome"), dict(channel="msedge"), dict()]
    last = None
    for extra in attempts:
        try:
            return pw.chromium.launch_persistent_context(profile, **common, **extra)
        except Exception as e:  # try the next browser
            last = e
    say("ما قدرت أفتح متصفح. ثبّت Google Chrome، أو شغّل الأمر: python -m playwright install chromium")
    raise SystemExit(f"{last}")


def run_browser(args, stores, db):
    from playwright.sync_api import sync_playwright

    items = [x.strip() for x in re.split(r"[،,\n]", args.items or "") if x.strip()]
    if not items and not args.watch and sys.stdin.isatty():
        raw = input("اكتب الأغراض مفصولة بفاصلة (أو اتركها فاضية لقراءة الصفحات اللي تفتحها بنفسك): ")
        items = [x.strip() for x in re.split(r"[،,]", raw) if x.strip()]

    with sync_playwright() as pw:
        ctx = launch_browser(pw, args)
        tabs = {}

        def tab_for(sid, url):
            pg = tabs.get(sid)
            if pg is None or pg.is_closed():
                pg = ctx.pages[0] if (not tabs and ctx.pages and ctx.pages[0].url in ("about:blank", "")) else ctx.new_page()
                tabs[sid] = pg
            pg.goto(url, wait_until="domcontentloaded", timeout=45000)
            return pg

        try:
            if items:
                say("الأغراض: " + "، ".join(items))
                manual = []
                for sid, st in stores.items():
                    if st.get("search"):
                        continue
                    if st.get("home"):
                        manual.append(sid)
                for sid in manual:
                    try:
                        tab_for(sid, stores[sid]["home"])
                        say(f"افتحت {stores[sid]['name']}. ابحث فيه بنفسك عن الأغراض، وأنا أقرأ النتائج.")
                    except Exception as e:
                        say(f"  ما قدرت أفتح {stores[sid]['name']}: {e}")
                for q in items:
                    for sid, st in stores.items():
                        if not st.get("search"):
                            continue
                        say(f"أبحث عن «{q}» في {st['name']}…")
                        try:
                            pg = tab_for(sid, st["search"].replace("{q}", quote(q)))
                            time.sleep(3.5)
                            wait_if_blocked(pg, st["name"])
                            extract(pg, sid, st, db, q)
                            for _ in range(4):  # scroll like a person to load more results
                                pg.mouse.wheel(0, 900)
                                time.sleep(1.2)
                                extract(pg, sid, st, db, q)
                        except Exception as e:
                            say(f"  تعذر البحث في {st['name']}: {str(e)[:120]}")
                        time.sleep(random.uniform(2.5, 4))
                if args.once:
                    return
            say("أقرأ أي صفحة متجر مفتوحة. تصفّح كالعادة (Ctrl+C للإيقاف)…")
            while True:
                pages = [p for p in ctx.pages if not p.is_closed()]
                if not pages:
                    say("انغلق المتصفح.")
                    return
                for pg in pages:
                    sid = match_store(pg.url, stores)
                    if sid:
                        wait_if_blocked(pg, stores[sid]["name"])
                        extract(pg, sid, stores[sid], db)
                pages[0].wait_for_timeout(int(args.interval * 1000))
        except KeyboardInterrupt:
            say("تم الإيقاف.")
        finally:
            try:
                ctx.close()
            except Exception:
                pass


# ---------------------------------------------------------------- adb mode (Android apps on an emulator or phone)
ADB_PKG = {"ninja": ["ninja"], "keeta": ["keeta"], "amz": ["com.amazon.mshop"], "nana": ["nana"], "tal": ["talabat"]}
_DIG = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹٫٬", "01234567890123456789.,")
_CUR = r"(?:SAR|SR|ر\s?\.?\s?س|﷼|ريال)"
_NUM = r"(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{1,5}(?:[.,]\d{1,2})?)"
_P_A = re.compile(r"^" + _CUR + r"\s*" + _NUM + r"$", re.I)
_P_B = re.compile(r"^" + _NUM + r"\s*" + _CUR + r"$", re.I)
_P_IN = re.compile(_CUR + r"\s*" + _NUM + "|" + _NUM + r"\s*" + _CUR, re.I)
_P_DEC = re.compile(r"^\d{1,4}[.,]\d{2}$")
_P_INT = re.compile(r"^\d{1,4}$")
_P_CURONLY = re.compile(r"^" + _CUR + r"$", re.I)
_NOT_NAME = re.compile(r"^(أضف|اضف|إضافة|اضافة|add|add to cart|cart|السلة|خصم|off|تقييم|rating|توصيل|delivery|عرض|offer|see all|عرض الكل|المزيد|more|search|بحث)$", re.I)


_FEE = re.compile(r"رسوم|التوصيل|توصيل|الحد الأدنى|الضريبة|المجموع|الإجمالي|\b(delivery|minimum|fee|fees|tax|total|subtotal)\b", re.I)


def a_norm(s):
    return re.sub(r"\s+", " ", (s or "").translate(_DIG).replace(" ", " ")).strip()


def a_num(s):
    if "," in s and "." in s:
        s = s.replace(",", "")
    elif re.fullmatch(r"\d{1,3}(,\d{3})+", s):
        s = s.replace(",", "")
    else:
        s = s.replace(",", ".")
    return float(s)


def a_price(t, with_sibling_currency=False):
    t = a_norm(t).rstrip(". ")
    if not t or len(t) > 28:
        return None
    m = _P_A.match(t) or _P_B.match(t)
    if m:
        return a_num(next(g for g in m.groups() if g))
    if _P_DEC.match(t):
        return a_num(t)
    if with_sibling_currency and _P_INT.match(t):
        return a_num(t)
    return None


def a_is_name(t):
    if not (3 <= len(t) <= 140) or len(re.findall(r"[^\W\d_]", t)) < 3:
        return False
    return not (_P_CURONLY.match(t) or _NOT_NAME.match(t.lower()) or _FEE.search(t) or a_price(t) is not None)


def a_bounds(n):
    v = re.findall(r"\d+", n.get("bounds", ""))
    return tuple(int(x) for x in v) if len(v) == 4 else None


def a_text(n):
    return a_norm(n.get("text") or n.get("content-desc") or "")


def parse_ui(xml_text, pkg_filter=None):
    """Returns {store_id: [offer, ...]} read from a uiautomator dump."""
    root = ET.fromstring(xml_text)
    parent = {c: p for p in root.iter() for c in p}
    nodes = [n for n in root.iter("node")]
    if not nodes:
        return {}
    pkg = nodes[0].get("package", "")
    for n in nodes:
        if n.get("package"):
            pkg = n.get("package")
            break
    sid = None
    low = pkg.lower()
    for s, keys in ADB_PKG.items():
        if any(k in low for k in keys) and "banana" not in low:
            sid = s
    if sid is None:
        return {}
    b0 = a_bounds(nodes[0])
    H = (b0[3] - b0[1]) if b0 else 2400
    found, seen = [], set()

    def sibling_cur(n):
        p = parent.get(n)
        return p is not None and any(_P_CURONLY.match(a_text(c)) for c in p if c.tag == "node")

    for n in nodes:
        t = a_text(n)
        if not t:
            continue
        if len(t) > 8:  # name and price inside one text
            ms = list(_P_IN.finditer(t))
            if ms:
                rest = _P_IN.sub(" ", t)
                rest = re.sub(r"\s+", " ", re.sub(r"[،,|•·\n]+", " ", rest)).strip()
                if a_is_name(rest):
                    vals = [a_num(next(g for g in m.groups() if g)) for m in ms]
                    key = (rest, min(vals))
                    if key not in seen:
                        seen.add(key)
                        found.append({"n": rest, "p": min(vals), "o": max(vals) if max(vals) > min(vals) else None})
                    continue
        p = a_price(t, sibling_cur(n))
        if p is None or p <= 0:
            continue
        a = parent.get(n)
        for _ in range(7):
            if a is None or a.tag != "node":
                break
            b = a_bounds(a)
            if b and (b[3] - b[1]) > H * 0.6:
                break
            name, prices = None, []
            for s in a.iter("node"):
                st = a_text(s)
                if not st:
                    continue
                pv = a_price(st, sibling_cur(s))
                if pv is not None:
                    prices.append(pv)
                elif a_is_name(st) and (name is None or len(st) > len(name)):
                    name = st
            if name:
                key = (name, min(prices))
                if key not in seen:
                    seen.add(key)
                    found.append({"n": name, "p": min(prices), "o": max(prices) if max(prices) > min(prices) else None})
                break
            a = parent.get(a)
    return {sid: found} if found else {}


def adb_dump(adb):
    try:
        r = subprocess.run([adb, "exec-out", "uiautomator", "dump", "/dev/tty"], capture_output=True, timeout=30)
        out = r.stdout.decode("utf-8", "replace")
        i, j = out.find("<?xml"), out.rfind("</hierarchy>")
        if i >= 0 and j > i:
            return out[i: j + len("</hierarchy>")]
        subprocess.run([adb, "shell", "uiautomator", "dump", "/sdcard/wafir_ui.xml"], capture_output=True, timeout=30)
        r = subprocess.run([adb, "exec-out", "cat", "/sdcard/wafir_ui.xml"], capture_output=True, timeout=30)
        return r.stdout.decode("utf-8", "replace") or None
    except FileNotFoundError:
        raise SystemExit("ما لقيت adb. ثبّت Android platform-tools، أو مرّر المسار بـ --adb-path")
    except Exception:
        return None


def run_adb(args, stores, db):
    adb = args.adb_path or "adb"
    say("أقرأ تطبيقات التوصيل المفتوحة على جهاز أندرويد (محاكي أو جوال بكابل). افتح التطبيق وابحث فيه. Ctrl+C للإيقاف.")
    try:
        while True:
            xml = adb_dump(adb)
            if xml:
                try:
                    for sid, offers in parse_ui(xml).items():
                        added = db.add(sid, offers)
                        if added:
                            say(f"  [{stores.get(sid, {}).get('name', sid)}] +{added} منتج جديد ({len(offers)} على الشاشة)")
                except ET.ParseError:
                    pass
            time.sleep(args.interval)
    except KeyboardInterrupt:
        say("تم الإيقاف.")


# ---------------------------------------------------------------- main
def load_stores(path):
    p = Path(path)
    if not p.exists():
        p.write_text(json.dumps(DEFAULT_STORES, ensure_ascii=False, indent=2), encoding="utf-8")
        return dict(DEFAULT_STORES)
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
        return {k: {**DEFAULT_STORES.get(k, {}), **v} for k, v in data.items()}
    except Exception as e:
        raise SystemExit(f"ملف المتاجر {p} فيه خطأ: {e}")


def get_token(path, forced=None):
    if forced:
        return forced
    p = Path(path)
    try:
        return json.loads(p.read_text(encoding="utf-8"))["token"]
    except Exception:
        tok = secrets.token_hex(3)
        p.write_text(json.dumps({"token": tok}), encoding="utf-8")
        return tok


def main(argv=None):
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    ap = argparse.ArgumentParser(description="وفّر - قارئ الأسعار للكمبيوتر")
    ap.add_argument("--items", help="الأغراض مفصولة بفاصلة")
    ap.add_argument("--watch", action="store_true", help="اقرأ الصفحات التي تفتحها بنفسك فقط")
    ap.add_argument("--adb", action="store_true", help="اقرأ تطبيقات أندرويد عبر adb بدل المتصفح")
    ap.add_argument("--adb-path")
    ap.add_argument("--serve-only", action="store_true", help="شغّل الخادم فقط (للاختبار)")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--token")
    ap.add_argument("--data", default=str(HERE / "captured.json"))
    ap.add_argument("--stores", default=str(HERE / "stores.json"))
    ap.add_argument("--profile", default=str(HERE / "profile"))
    ap.add_argument("--chrome-path")
    ap.add_argument("--headless", action="store_true")
    ap.add_argument("--interval", type=float, default=3.0)
    ap.add_argument("--once", action="store_true", help="ابحث مرة واحدة ثم اخرج (للاختبار)")
    args = ap.parse_args(argv)

    stores = load_stores(args.stores)
    token = get_token(HERE / "wafir_pc.json", args.token)
    if args.serve_only:
        data_path = Path(args.data)
        provider = lambda: json.loads(data_path.read_text(encoding="utf-8"))
        db = None
    else:
        db = Captured(args.data)
        provider = db.snapshot
    try:
        start_server(args.port, token, provider)
    except OSError as e:
        raise SystemExit(f"ما قدرت أفتح المنفذ {args.port}: {e}")
    ip = lan_ip()
    say("=" * 60)
    say(f"في وفّر على الجوال: ربط الكمبيوتر ثم اكتب:   {ip}:{args.port}/{token}")
    say("(الجوال والكمبيوتر على نفس الواي فاي. لو ظهر تنبيه جدار الحماية اضغط «السماح».)")
    say("=" * 60)
    if args.serve_only:
        try:
            while True:
                time.sleep(3600)
        except KeyboardInterrupt:
            return 0
    if args.adb:
        run_adb(args, stores, db)
    else:
        run_browser(args, stores, db)
    return 0


if __name__ == "__main__":
    sys.exit(main())
