// لوح الكتابة: تتبّع الحروف والأرقام بالإصبع مع تقييم الدقة، ومرسم حر
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { TopBar, Stars, fireConfetti } from '../components/ui.jsx';
import { speak } from '../lib/speech.js';
import { sfx } from '../lib/sfx.js';
import { num } from '../lib/arabic.js';

const AR = [['ا', 'ألف'], ['ب', 'باء'], ['ت', 'تاء'], ['ث', 'ثاء'], ['ج', 'جيم'], ['ح', 'حاء'], ['خ', 'خاء'], ['د', 'دال'], ['ذ', 'ذال'], ['ر', 'راء'], ['ز', 'زاي'], ['س', 'سين'], ['ش', 'شين'], ['ص', 'صاد'], ['ض', 'ضاد'], ['ط', 'طاء'], ['ظ', 'ظاء'], ['ع', 'عين'], ['غ', 'غين'], ['ف', 'فاء'], ['ق', 'قاف'], ['ك', 'كاف'], ['ل', 'لام'], ['م', 'ميم'], ['ن', 'نون'], ['ه', 'هاء'], ['و', 'واو'], ['ي', 'ياء']];
const DIG = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'].map((d, i) => [d, ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'][i]]);
const EN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((c) => [c, c]);
const WORDS = [['قلم', 'قلم'], ['باب', 'باب'], ['شمس', 'شمس'], ['بيت', 'بيت'], ['نور', 'نور'], ['سمك', 'سمك']];
const SETS = { ar: { name: 'الحروف', list: AR, font: '"Tajawal", sans-serif', lang: 'ar-SA' }, words: { name: 'كلمات', list: WORDS, font: '"Tajawal", sans-serif', lang: 'ar-SA' }, num: { name: 'الأرقام', list: DIG, font: '"Baloo Bhaijaan 2", sans-serif', lang: 'ar-SA' }, en: { name: 'English', list: EN, font: 'system-ui, sans-serif', lang: 'en-US' }, draw: { name: '🎨 مرسمي' } };
const COLORS = ['#ff5fa2', '#8b5cf6', '#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#111827', '#92400e'];

export default function Writing() {
  const store = useStore();
  const [set, setSet] = useState('ar');
  const [i, setI] = useState(0);
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(22);
  const [result, setResult] = useState(null);
  const guideRef = useRef(null);
  const drawRef = useRef(null);
  const strokes = useRef([]);
  const drawing = useRef(false);
  const S = SETS[set];
  const item = S.list?.[i % S.list.length];
  const isDraw = set === 'draw';

  const dims = () => {
    const c = drawRef.current;
    const r = c.getBoundingClientRect();
    return { w: Math.round(r.width * devicePixelRatio), h: Math.round(r.height * devicePixelRatio) };
  };

  const drawGuide = () => {
    const g = guideRef.current;
    if (!g) return;
    const { w, h } = dims();
    g.width = w; g.height = h;
    const ctx = g.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    // خطوط الكراسة
    ctx.strokeStyle = 'rgba(150,120,180,.25)'; ctx.lineWidth = 2 * devicePixelRatio; ctx.setLineDash([10, 10]);
    [0.3, 0.7].forEach((y) => { ctx.beginPath(); ctx.moveTo(0, h * y); ctx.lineTo(w, h * y); ctx.stroke(); });
    ctx.setLineDash([]);
    if (isDraw || !item) return;
    ctx.fillStyle = 'rgba(160,140,190,.28)';
    ctx.font = fontFor(w, h);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.direction = set === 'en' ? 'ltr' : 'rtl';
    ctx.fillText(item[0], w / 2, h * 0.52);
  };
  const fontFor = (w) => `700 ${Math.round(w * (set === 'words' ? 0.3 : 0.62))}px ${S.font}`;

  const redraw = () => {
    const c = drawRef.current;
    if (!c) return;
    const { w, h } = dims();
    if (c.width !== w) { c.width = w; c.height = h; }
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const s of strokes.current) {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.size * devicePixelRatio;
      ctx.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
      ctx.beginPath();
      s.pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  };

  useEffect(() => {
    strokes.current = []; setResult(null);
    document.fonts?.ready.then(() => { drawGuide(); redraw(); });
    drawGuide(); redraw();
    if (item && !isDraw) speak(set === 'en' ? item[1] : set === 'num' ? `الرقم ${item[1]}` : set === 'words' ? `اكتبي كلمة ${item[1]}` : `حرف ال${item[1]}`, { lang: S.lang });
    const onR = () => { drawGuide(); redraw(); };
    window.addEventListener('resize', onR);
    return () => window.removeEventListener('resize', onR);
  }, [set, i]); // eslint-disable-line react-hooks/exhaustive-deps

  const pos = (e) => {
    const r = drawRef.current.getBoundingClientRect();
    return [(e.clientX - r.left) * devicePixelRatio, (e.clientY - r.top) * devicePixelRatio];
  };
  const down = (e) => {
    e.preventDefault();
    drawRef.current.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    strokes.current.push({ color: color === 'erase' ? '#000' : color, erase: color === 'erase', size: isDraw ? size : 26, pts: [pos(e)] });
    redraw();
  };
  const move = (e) => {
    if (!drawing.current) return;
    strokes.current[strokes.current.length - 1].pts.push(pos(e));
    redraw();
  };
  const up = () => { drawing.current = false; };

  const evaluate = () => {
    const { w, h } = dims();
    const scale = 0.25;
    const W = Math.round(w * scale), H = Math.round(h * scale);
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.scale(scale, scale); return [c, x]; };
    // قناع الحرف (مع هامش تسامح)
    const [mc, mx] = mk();
    mx.font = fontFor(w, h); mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.direction = set === 'en' ? 'ltr' : 'rtl';
    mx.fillStyle = '#000'; mx.strokeStyle = '#000'; mx.lineWidth = 34 * devicePixelRatio; mx.lineJoin = 'round';
    mx.fillText(item[0], w / 2, h * 0.52); mx.strokeText(item[0], w / 2, h * 0.52);
    // الحرف نفسه (لقياس التغطية)
    const [gc, gx] = mk();
    gx.font = fontFor(w, h); gx.textAlign = 'center'; gx.textBaseline = 'middle'; gx.direction = mx.direction;
    gx.fillStyle = '#000'; gx.fillText(item[0], w / 2, h * 0.52);
    // رسم الطفلة (بسماكة إضافية للتغطية)
    const [uc, ux] = mk();
    const [ucw, uxw] = mk();
    for (const [c, x, extra] of [[uc, ux, 0], [ucw, uxw, 40]]) {
      void c;
      x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#000';
      for (const s of strokes.current) {
        if (s.erase) continue;
        x.lineWidth = (s.size + extra) * devicePixelRatio;
        x.beginPath(); s.pts.forEach(([a, b], k) => (k ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke();
      }
    }
    const A = (c) => c.getContext('2d').getImageData(0, 0, W, H).data;
    const m = A(mc), g = A(gc), u = A(uc), uw = A(ucw);
    let drawn = 0, inside = 0, glyph = 0, covered = 0;
    for (let k = 3; k < m.length; k += 4) {
      if (u[k] > 0) { drawn++; if (m[k] > 0) inside++; }
      if (g[k] > 0) { glyph++; if (uw[k] > 0) covered++; }
    }
    if (drawn < 20) { setResult({ msg: 'ارسمي فوق الحرف بإصبعكِ أولاً ✍️', stars: 0 }); return; }
    const precision = inside / drawn;
    const recall = glyph ? covered / glyph : 0;
    const score = (2 * precision * recall) / (precision + recall || 1);
    const stars = score >= 0.8 ? 3 : score >= 0.62 ? 2 : score >= 0.45 ? 1 : 0;
    const msg = stars === 3 ? 'خط جميل جداً! 🌟' : stars === 2 ? 'أحسنتِ! حاولي أن تكوني أدق قليلاً ✨' : stars === 1 ? 'بداية جيدة، تتبّعي الخط الرمادي 🙂' : 'لنحاول مرة أخرى على الخط الرمادي 💪';
    setResult({ msg, stars, score });
    speak(msg.replace(/[^؀-ۿ\s!]/g, ''));
    if (stars >= 2) { sfx.good(); if (stars === 3) fireConfetti(); } else sfx.bad();
    store.logActivity({ subject: 'arabic', correct: stars >= 2 ? 1 : 0, wrong: stars < 2 ? 1 : 0, points: stars, stars: stars >= 2 ? 1 : 0 });
  };

  return (
    <div className="stack">
      <TopBar title="✍️ لوح الكتابة" sub={isDraw ? 'ارسمي ما تحبين' : 'تتبّعي الشكل بإصبعكِ'} />
      <div className="pill-tabs">
        {Object.entries(SETS).map(([k, v]) => <button key={k} className={set === k ? 'on' : ''} onClick={() => { sfx.tap(); setSet(k); setI(0); }}>{v.name}</button>)}
      </div>
      {!isDraw && (
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="icon-btn" onClick={() => setI((i + 1) % S.list.length)} aria-label="التالي">➡️</button>
          <div className="q-big" style={{ minWidth: 120, textAlign: 'center', direction: set === 'en' ? 'ltr' : 'rtl' }}>{item?.[0]}</div>
          <button className="icon-btn" onClick={() => setI((i - 1 + S.list.length) % S.list.length)} aria-label="السابق">⬅️</button>
          <span className="small muted">{num((i % S.list.length) + 1)}/{num(S.list.length)}</span>
        </div>
      )}
      <div className="trace-wrap">
        <canvas ref={guideRef} />
        <canvas ref={drawRef} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} />
      </div>
      {isDraw && (
        <div className="row" style={{ justifyContent: 'center' }}>
          {COLORS.map((c) => <button key={c} className={`color-dot ${color === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label="لون" />)}
          <button className={`icon-btn ${color === 'erase' ? 'pulse' : ''}`} onClick={() => setColor('erase')} aria-label="ممحاة">🧽</button>
          <div className="seg">{[10, 22, 40].map((sz) => <button key={sz} className={size === sz ? 'on' : ''} onClick={() => setSize(sz)}>{sz === 10 ? 'رفيع' : sz === 22 ? 'وسط' : 'عريض'}</button>)}</div>
        </div>
      )}
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn ghost" onClick={() => { strokes.current = []; setResult(null); redraw(); }}>🧹 امسحي</button>
        <button className="btn ghost" onClick={() => { strokes.current.pop(); redraw(); }}>↩️ تراجع</button>
        {!isDraw && <button className="btn ok" onClick={evaluate}>✅ تحقّقي</button>}
        {!isDraw && result?.stars >= 2 && <button className="btn" onClick={() => setI((i + 1) % S.list.length)}>التالي ⬅️</button>}
      </div>
      {result && (
        <div className={`feedback ${result.stars >= 2 ? 'good' : 'bad'}`} style={{ justifyContent: 'center' }}>
          <span className="fi"><Stars n={result.stars} /></span><div>{result.msg}</div>
        </div>
      )}
    </div>
  );
}
