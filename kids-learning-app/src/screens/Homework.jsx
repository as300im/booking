import { useEffect, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { useNav, TopBar, MascotSays, Stars, SpeakButton, fireConfetti } from '../components/ui.jsx';
import { takePhoto, pickPhoto } from '../lib/media.js';
import { analyzeHomework, explainPage, hasAi } from '../lib/ai.js';
import { fmtDigits, num } from '../lib/arabic.js';
import { speak } from '../lib/speech.js';
import { sfx } from '../lib/sfx.js';

const LOADING = ['المعلمة نور تقرأ واجبكِ... 👓', 'أتأكد من كل إجابة... ✏️', 'أجهّز لكِ الشرح... 📘', 'تقريباً انتهيت... 🌟'];
const STATUS = {
  correct: { icon: '✅', label: 'صحيحة' },
  wrong: { icon: '❌', label: 'تحتاج تصحيح' },
  unanswered: { icon: '⬜', label: 'لم تُحل' },
  unclear: { icon: '🔍', label: 'غير واضحة' },
};

export default function Homework() {
  const store = useStore();
  const { state } = store;
  const nav = useNav();
  const [photo, setPhoto] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [li, setLi] = useState(0);
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState('check');
  const [err, setErr] = useState('');
  const [explained, setExplained] = useState('');
  const ai = hasAi(state);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setLi((i) => (i + 1) % LOADING.length), 2500);
    return () => clearInterval(t);
  }, [busy]);

  const get = async (fn) => {
    setErr('');
    try {
      const p = await fn();
      if (p) { setPhoto(p); setResult(null); sfx.pop(); }
    } catch (e) {
      if (!String(e?.message || '').toLowerCase().includes('cancel')) setErr('تعذّر فتح الكاميرا. تأكدي من السماح للتطبيق باستعمالها.');
    }
  };

  const runExplain = async () => {
    setBusy(true); setErr(''); setResult(null); setExplained('');
    try {
      const t = await explainPage(state, photo.base64, photo.mediaType, note);
      setExplained(t);
      store.logActivity({ subject: 'homework', points: 3 });
      speak(t.split('\n').slice(0, 3).join(' '));
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  const run = async (m) => {
    setMode(m); setBusy(true); setErr(''); setResult(null); setExplained('');
    try {
      const r = await analyzeHomework(state, photo.base64, photo.mediaType, m, note);
      setResult(r);
      const counts = { correct: 0, wrong: 0 };
      r.items.forEach((it) => { if (it.status === 'correct') counts.correct++; if (it.status === 'wrong') counts.wrong++; });
      store.update((s) => {
        s.progress.homework.unshift({ at: Date.now(), mode: m, subject: r.subject, stars: r.stars, ...counts, total: r.items.length, encouragement: r.encouragement, parent_note: r.parent_note });
        if (s.progress.homework.length > 50) s.progress.homework.length = 50;
      });
      store.logActivity({ subject: 'homework', correct: counts.correct, wrong: counts.wrong, points: 3, stars: m === 'check' ? Math.max(0, Math.min(3, r.stars)) : 0 });
      if (m === 'check' && r.stars >= 2) { sfx.win(); fireConfetti(); }
      speak(r.encouragement);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <TopBar back={false} title="📸 صوّري واجبكِ" sub="أصحّح لكِ وأشرح الحل خطوة بخطوة" />

      {!ai && (
        <div className="notice">
          🔒 هذه الميزة تحتاج تفعيل "المعلمة الذكية". يضيف ولي الأمر مفتاح Claude API من <button className="link" onClick={() => nav.go('parent')}>ركن ولي الأمر</button>.
        </div>
      )}

      {!photo && (
        <>
          <MascotSays>صوّري صفحة الواجب بوضوح، في مكان مضيء، واجعلي الصفحة مستقيمة 📄✨</MascotSays>
          <div className="grid grid-2">
            <button className="btn xl" onClick={() => get(takePhoto)}>📷 التقطي صورة</button>
            <button className="btn xl soft" onClick={() => get(pickPhoto)}>🖼️ من المعرض</button>
          </div>
        </>
      )}

      {photo && (
        <div className="card stack">
          <img className="hw-photo" src={photo.dataUrl} alt="صورة الواجب" />
          {!busy && !result && !explained && (
            <>
              <input className="input" placeholder="ملاحظة (اختياري): مثلاً صفحة ٢٣ تمرين ٤" value={note} onChange={(e) => setNote(e.target.value)} />
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                <button className="btn ok" disabled={!ai} onClick={() => run('check')}>✅ صحّحي حلّي</button>
                <button className="btn" disabled={!ai} onClick={() => run('teach')}>💡 علّميني خطوة بخطوة</button>
                {state.settings.allowSolve && <button className="btn warn" disabled={!ai} onClick={() => run('solve')}>📝 حلّي التمرين معي</button>}
                <button className="btn soft" disabled={!ai} onClick={runExplain}>📖 اشرحي لي هذه الصفحة</button>
              </div>
              <button className="btn ghost sm" onClick={() => { setPhoto(null); setResult(null); }}>🔄 صورة أخرى</button>
            </>
          )}
          {busy && (
            <div className="center stack" style={{ padding: 20 }}>
              <span className="loader" />
              <div className="status-line">{LOADING[li]}</div>
            </div>
          )}
        </div>
      )}

      {err && <div className="notice">⚠️ {err}</div>}

      {explained && (
        <div className="card stack">
          <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
            <h2 style={{ flex: 1, margin: 0 }}>📖 شرح الصفحة</h2>
            <SpeakButton text={explained} />
          </div>
          <div className="selectable" style={{ whiteSpace: 'pre-wrap', fontSize: 20, lineHeight: 1.9 }}>{fmtDigits(explained)}</div>
          <div className="row">
            <button className="btn" onClick={() => { setPhoto(null); setExplained(''); setNote(''); }}>📷 صفحة أخرى</button>
            <button className="btn ghost" onClick={() => setExplained('')}>↩️ رجوع</button>
          </div>
        </div>
      )}

      {result && (
        <>
          <div className="card center stack">
            <div className="chip" style={{ alignSelf: 'center' }}>{result.subject}</div>
            {mode === 'check' && <div style={{ fontSize: 40 }}><Stars n={Math.max(0, Math.min(3, result.stars))} /></div>}
            <div className="row nowrap" style={{ justifyContent: 'center' }}>
              <h2 style={{ margin: 0 }}>{fmtDigits(result.encouragement)}</h2>
              <SpeakButton text={result.encouragement} />
            </div>
            {mode === 'check' && (
              <div className="row" style={{ justifyContent: 'center' }}>
                <span className="chip">✅ {num(result.items.filter((x) => x.status === 'correct').length)} صحيحة</span>
                <span className="chip">❌ {num(result.items.filter((x) => x.status === 'wrong').length)} للتصحيح</span>
              </div>
            )}
          </div>
          {result.items.map((it, i) => <HwItem key={i} it={it} mode={mode} />)}
          <div className="row">
            <button className="btn" onClick={() => { setPhoto(null); setResult(null); setNote(''); }}>📷 واجب آخر</button>
            <button className="btn ghost" onClick={() => setResult(null)}>↩️ نفس الصورة بطريقة أخرى</button>
          </div>
        </>
      )}

      {!photo && state.progress.homework.length > 0 && (
        <div className="card">
          <h3>📅 واجباتي السابقة</h3>
          {state.progress.homework.slice(0, 8).map((h, i) => (
            <div key={i} className="toggle">
              <span>{new Date(h.at).toLocaleDateString('ar-SA')} — {h.subject}</span>
              <span>{h.mode === 'check' ? <Stars n={h.stars} /> : h.mode === 'teach' ? '💡 تعلّم' : '📝 حل'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function HwItem({ it, mode }) {
  const [showHint, setShowHint] = useState(false);
  const [showSol, setShowSol] = useState(mode !== 'teach');
  const st = STATUS[it.status] || STATUS.unclear;
  const sayText = `${it.question}. ${it.status === 'wrong' ? `الإجابة الصحيحة: ${it.correct_answer}.` : ''} ${it.explanation}`;
  return (
    <div className={`card hw-item ${mode === 'check' ? it.status : ''}`}>
      <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <h3>{mode === 'check' && st.icon} سؤال {fmtDigits(it.number)}</h3>
          <div style={{ fontSize: 20, fontWeight: 600 }} className="selectable">{fmtDigits(it.question)}</div>
        </div>
        <SpeakButton text={sayText} />
      </div>
      {mode === 'check' && it.child_answer && <div className="muted" style={{ marginTop: 6 }}>إجابتكِ: <b>{fmtDigits(it.child_answer)}</b> — {st.label}</div>}
      {it.hint && (mode === 'teach' || it.status !== 'correct') && (
        showHint
          ? <div className="example-box" style={{ fontSize: 18 }}>💡 {fmtDigits(it.hint)}</div>
          : <button className="btn soft sm" style={{ marginTop: 8 }} onClick={() => { setShowHint(true); speak(it.hint); }}>💡 أعطيني تلميحاً</button>
      )}
      {(it.status !== 'correct' || mode !== 'check') && (
        showSol ? (
          <div style={{ marginTop: 10 }}>
            {it.steps?.length > 0 && (
              <ol className="steps">{it.steps.map((s, k) => <li key={k}>{fmtDigits(s)}</li>)}</ol>
            )}
            <div className="feedback good" style={{ marginTop: 8 }}><span className="fi">✔️</span><div>الإجابة: {fmtDigits(it.correct_answer)}</div></div>
            {it.explanation && <p style={{ marginBottom: 0 }}>{fmtDigits(it.explanation)}</p>}
          </div>
        ) : (
          <button className="btn sm" style={{ marginTop: 8, marginInlineStart: 8 }} onClick={() => setShowSol(true)}>👀 اعرضي الحل</button>
        )
      )}
      {mode === 'check' && it.status === 'correct' && it.explanation && <p className="muted" style={{ marginBottom: 0 }}>{fmtDigits(it.explanation)}</p>}
    </div>
  );
}
