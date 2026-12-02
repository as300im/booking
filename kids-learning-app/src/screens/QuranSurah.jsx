// شاشة السورة: استماع وتكرار، تلقين (اسمعي وردّدي) مع تصحيح الكلمات، وتسميع للحفظ
import { useEffect, useRef, useState } from 'react';
import { useStore, todayKey } from '../lib/store.jsx';
import { TopBar, toast, fireConfetti, Modal, MascotSays } from '../components/ui.jsx';
import { loadQuran, loadIndex, pageOf, juzOf, RECITERS, BASMALA } from '../data/quranMeta.js';
import { playAyah, playBasmala, stopAudio, preload } from '../lib/quranAudio.js';
import { bestAlignment, num } from '../lib/arabic.js';
import { listen, stopSpeaking, speechAvailable, speak } from '../lib/speech.js';
import { askTeacherOnce, hasAi } from '../lib/ai.js';
import { sfx } from '../lib/sfx.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const REVIEW_STEPS = [1, 3, 7, 14, 30];
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return todayKey(d); };

export default function QuranSurah({ id, mode: initialMode, ayah: startAyah }) {
  const store = useStore();
  const { state } = store;
  const [quran, setQuran] = useState(null);
  const [mode, setMode] = useState(initialMode || 'talqeen');
  const [cur, setCur] = useState(startAyah ? startAyah - 1 : 0);
  const [index, setIndex] = useState(null);
  const [status, setStatus] = useState({}); // ayahIndex -> statuses[]
  const [phase, setPhase] = useState('idle'); // idle playing listening good retry finished
  const [running, setRunning] = useState(false);
  const [hideLevel, setHideLevel] = useState(1);
  const [hints, setHints] = useState({});
  const [repeat, setRepeat] = useState(state.settings.repeatCount || 1);
  const [heard, setHeard] = useState('');
  const [micOk, setMicOk] = useState(true);
  const [meaning, setMeaning] = useState(null);
  const [showHelp, setShowHelp] = useState(false);
  const [sessionStats, setSessionStats] = useState({ passed: 0, tried: 0, scores: [] });
  const runRef = useRef(0);
  const statsRef = useRef({ passed: 0 });
  const recRef = useRef(null);
  const ayahRefs = useRef([]);

  useEffect(() => { loadQuran().then(setQuran); loadIndex().then(setIndex); speechAvailable().then(setMicOk); }, []);
  useEffect(() => () => { runRef.current++; stopAudio(); recRef.current?.cancel(); stopSpeaking(); }, []);
  useEffect(() => { ayahRefs.current[cur]?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [cur, quran]);

  if (!quran) return <div className="center" style={{ paddingTop: 80 }}><span className="loader" /></div>;
  const surah = quran[id - 1];
  const words = surah.verses.map((v) => v.split(' '));
  const total = surah.total;
  const reciter = state.settings.reciter;
  const recName = (RECITERS.find((r) => r.id === reciter) || RECITERS[0]).name;
  const showBasmala = id !== 1 && id !== 9;
  const fontCls = state.settings.quranFont === 'xbig' ? 'xbig' : state.settings.quranFont === 'normal' ? '' : 'big';

  const stopAll = () => {
    runRef.current++;
    stopAudio();
    recRef.current?.cancel();
    setRunning(false);
    setPhase('idle');
  };

  const saveAyah = (a, fn) => store.update((s) => {
    const sp = (s.progress.quran[id] ||= { ayahs: {} });
    const rec = (sp.ayahs[a + 1] ||= { ok: 0, mem: 0, tries: 0 });
    fn(rec, sp);
    sp.last = Date.now();
  });

  /** يستمع للطفلة مرة واحدة ويعيد نتيجة المقارنة */
  const listenOnce = (a, my) => new Promise((resolve) => {
    setHeard('');
    const w = words[a];
    recRef.current = listen({
      lang: 'ar-SA',
      maxMs: Math.min(30000, 4000 + w.length * 1100),
      onPartial: (alts) => {
        if (my !== runRef.current) return;
        const r = bestAlignment(w, alts, { partial: true });
        setStatus((s) => ({ ...s, [a]: r.status.map((x) => (x === 'ok' ? 'ok' : '')) }));
        setHeard(alts[0] || '');
      },
      onFinal: (alts) => {
        if (alts === null) { resolve(null); return; }
        const r = bestAlignment(w, alts || []);
        setHeard(r.heard || alts?.[0] || '');
        resolve(r);
      },
    });
  });

  // ===== التلقين: الشيخ يقرأ ثم الطفلة تردد =====
  const runTalqeen = async (start = cur) => {
    if (!micOk) { toast('التعرّف على الصوت غير متاح، سنكتفي بالاستماع'); }
    const my = ++runRef.current;
    setRunning(true);
    await stopSpeaking();
    try {
      if (start === 0 && showBasmala) { setPhase('playing'); await playBasmala(quran, reciter); }
      for (let a = start; a < total; a++) {
        if (my !== runRef.current) return;
        setCur(a);
        setStatus((s) => ({ ...s, [a]: [] }));
        let tries = 0;
        for (;;) {
          if (my !== runRef.current) return;
          setPhase('playing');
          if (a + 1 < total) preload(quran, reciter, id, a + 2);
          await playAyah(quran, reciter, id, a + 1);
          if (my !== runRef.current) return;
          if (!micOk) { await sleep(Math.min(12000, 1500 + words[a].length * 700)); break; }
          sfx.start();
          setPhase('listening');
          const r = await listenOnce(a, my);
          if (my !== runRef.current) return;
          if (r === null) { toast('اسمحي للتطبيق باستعمال المايكروفون 🎤'); stopAll(); return; }
          tries++;
          setStatus((s) => ({ ...s, [a]: r.status }));
          setSessionStats((st) => ({ ...st, tried: st.tried + 1, scores: [...st.scores, r.score] }));
          saveAyah(a, (rec) => { rec.tries += 1; if (r.score >= 0.8) rec.ok += 1; });
          if (r.score >= 0.8) {
            sfx.good();
            setPhase('good');
            setSessionStats((st) => ({ ...st, passed: st.passed + 1 })); statsRef.current.passed += 1;
            await sleep(1300);
            break;
          }
          sfx.bad();
          setPhase('retry');
          await sleep(1900);
          if (tries >= 3) break;
        }
      }
      finishSession(my);
    } catch (e) {
      console.warn(e);
      toast('تعذّر تشغيل التلاوة. تأكدي من اتصال الإنترنت 📶');
      stopAll();
    }
  };

  // ===== الاستماع والتكرار =====
  const runListen = async (start = cur) => {
    const my = ++runRef.current;
    setRunning(true);
    await stopSpeaking();
    try {
      if (start === 0 && showBasmala) { setPhase('playing'); await playBasmala(quran, reciter); }
      for (let a = start; a < total; a++) {
        if (my !== runRef.current) return;
        setCur(a);
        for (let r = 0; r < repeat; r++) {
          if (my !== runRef.current) return;
          setPhase('playing');
          if (a + 1 < total) preload(quran, reciter, id, a + 2);
          await playAyah(quran, reciter, id, a + 1);
          if (r < repeat - 1) await sleep(500);
        }
      }
      if (my === runRef.current) { setRunning(false); setPhase('idle'); store.logActivity({ subject: 'quran', points: 2 }); }
    } catch {
      toast('تعذّر تشغيل التلاوة. تأكدي من اتصال الإنترنت 📶');
      stopAll();
    }
  };

  // ===== التسميع: الطفلة تقرأ من حفظها =====
  const runTest = async () => {
    if (!micOk) { toast('التعرّف على الصوت غير متاح على هذا الجهاز'); return; }
    const my = ++runRef.current;
    const a = cur;
    setRunning(true);
    sfx.start();
    setPhase('listening');
    const r = await listenOnce(a, my);
    if (my !== runRef.current) return;
    setRunning(false);
    if (r === null) { toast('اسمحي للتطبيق باستعمال المايكروفون 🎤'); setPhase('idle'); return; }
    setStatus((s) => ({ ...s, [a]: r.status }));
    setSessionStats((st) => ({ ...st, tried: st.tried + 1, scores: [...st.scores, r.score], passed: st.passed + (r.score >= 0.8 ? 1 : 0) })); if (r.score >= 0.8) statsRef.current.passed += 1;
    saveAyah(a, (rec) => { rec.tries += 1; rec.mem = Math.max(rec.mem || 0, r.score); });
    if (r.score >= 0.8) {
      sfx.good();
      setPhase('good');
      await sleep(1200);
      if (my !== runRef.current) return;
      if (a + 1 < total) { setCur(a + 1); setPhase('idle'); }
      else checkMastery();
    } else {
      sfx.bad();
      setPhase('retry');
    }
  };

  const checkMastery = () => {
    let mastered = false;
    store.update((s) => {
      const sp = (s.progress.quran[id] ||= { ayahs: {} });
      const all = Array.from({ length: total }, (_, i) => sp.ayahs[i + 1]?.mem || 0);
      if (all.every((m) => m >= 0.8)) {
        mastered = true;
        if (!sp.mastered) { sp.mastered = true; sp.masteredAt = Date.now(); sp.reviewStep = 0; }
        else sp.reviewStep = Math.min(REVIEW_STEPS.length - 1, (sp.reviewStep || 0) + 1);
        sp.reviewDue = addDays(REVIEW_STEPS[sp.reviewStep || 0]);
        // إعادة التهيئة للمراجعة القادمة
        Object.values(sp.ayahs).forEach((x) => { x.mem = 0; });
      }
    });
    setPhase('finished');
    if (mastered) { sfx.win(); fireConfetti(); speak(`ما شاء الله! أتقنتِ سورة ${surah.name}`); }
    store.logActivity({ subject: 'quran', correct: statsRef.current.passed, points: mastered ? 15 : 5, stars: mastered ? 3 : 1 });
    statsRef.current.passed = 0;
  };

  const finishSession = (my) => {
    if (my !== runRef.current) return;
    setRunning(false);
    setPhase('finished');
    sfx.win(); fireConfetti();
    store.logActivity({ subject: 'quran', correct: statsRef.current.passed, points: 5 + Math.min(10, total), stars: 1 });
    statsRef.current.passed = 0;
  };

  const hidden = (a, i) => {
    if (mode !== 'test') return false;
    const st = status[a]?.[i];
    if (st === 'ok' || st === 'bad' || st === 'miss') return false;
    if ((hints[a] || 0) > i) return false;
    if (hideLevel === 1) return i % 3 === 1;
    if (hideLevel === 2) return i > 0;
    return true;
  };

  const switchMode = (m) => { stopAll(); statsRef.current.passed = 0; setMode(m); setStatus({}); setHints({}); setMeaning(null); setSessionStats({ passed: 0, tried: 0, scores: [] }); };

  const explain = async (whole) => {
    if (!hasAi(state)) { setMeaning({ error: 'لتفعيل شرح المعاني، يضيف ولي الأمر مفتاح الذكاء الاصطناعي من ركن ولي الأمر 🔒' }); return; }
    setMeaning({ loading: true });
    const prompt = whole
      ? `اشرحي لطفلة في الصف الثاني الابتدائي معنى سورة ${surah.name} وما تعلّمنا إياه، بأسلوب قصصي بسيط وقصير، مستندة إلى التفسير الميسر.`
      : `اشرحي لطفلة في الصف الثاني الابتدائي معنى هذه الآية من سورة ${surah.name} (الآية ${cur + 1}): «${surah.verses[cur]}» بكلمات بسيطة جداً، مستندة إلى التفسير الميسر، ثم اذكري درساً جميلاً نتعلمه منها.`;
    try {
      const text = await askTeacherOnce(state, prompt);
      setMeaning({ text });
    } catch (e) {
      setMeaning({ error: e.message });
    }
  };

  const avgScore = sessionStats.scores.length ? sessionStats.scores.reduce((x, y) => x + y, 0) / sessionStats.scores.length : 0;

  return (
    <div>
      <TopBar title={`سورة ${surah.name}`} sub={`${num(total)} آية — ${recName}${index ? ` — الجزء ${num(juzOf(index, id, cur + 1))} — صفحة ${num(pageOf(index, id, cur + 1))}` : ''}`} onBack={undefined}
        right={<button className="icon-btn" onClick={() => setShowHelp(true)} aria-label="مساعدة">❔</button>} />

      <div className="pill-tabs">
        {[['talqeen', '🔁 اسمعي وردّدي'], ['listen', '🎧 استماع وتكرار'], ['test', '🧠 سمّعي حفظكِ'], ['meaning', '💡 المعنى']].map(([k, l]) => (
          <button key={k} className={mode === k ? 'on' : ''} onClick={() => { sfx.tap(); switchMode(k); }}>{l}</button>
        ))}
      </div>

      {mode === 'test' && (
        <div className="seg" style={{ marginBottom: 10 }}>
          {[[1, 'إخفاء بعض الكلمات'], [2, 'أول كلمة فقط'], [3, 'إخفاء الآية']].map(([v, l]) => (
            <button key={v} className={hideLevel === v ? 'on' : ''} onClick={() => { setHideLevel(v); setStatus({}); setHints({}); }}>{l}</button>
          ))}
        </div>
      )}

      <div className={`mushaf ${fontCls}`}>
        <div className="surah-head">﴿ سورة {surah.name} ﴾</div>
        {showBasmala && <div className="basmala">{BASMALA}</div>}
        {surah.verses.map((v, a) => (
          <span key={a} ref={(el) => (ayahRefs.current[a] = el)} className={`ayah ${a === cur ? 'cur' : ''}`}
            onClick={() => { if (!running) { setCur(a); setPhase('idle'); } }}>
            {words[a].map((w, i) => {
              const st = status[a]?.[i];
              const cls = hidden(a, i) ? 'hide' : st === 'ok' ? 'ok' : st === 'bad' ? 'bad' : st === 'miss' ? 'miss' : '';
              return <span key={i} className={`w ${cls}`}>{w}{' '}</span>;
            })}
            <span className="ayah-num">{num(a + 1)}</span>{' '}
          </span>
        ))}
      </div>

      {mode === 'meaning' ? (
        <div className="card stack" style={{ marginTop: 14 }}>
          <div className="row">
            <button className="btn" onClick={() => explain(false)}>💡 معنى الآية {num(cur + 1)}</button>
            <button className="btn soft" onClick={() => explain(true)}>📖 معنى السورة كاملة</button>
          </div>
          <p className="small muted">اضغطي على أي آية لاختيارها.</p>
          {meaning?.loading && <div className="center"><span className="loader" /></div>}
          {meaning?.error && <div className="notice">{meaning.error}</div>}
          {meaning?.text && (
            <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
              <p className="selectable" style={{ flex: 1, whiteSpace: 'pre-wrap', fontSize: 20, margin: 0 }}>{meaning.text}</p>
              <button className="speak-btn" onClick={() => speak(meaning.text)}>🔊</button>
            </div>
          )}
        </div>
      ) : (
        <div className="player-bar stack">
          <div className="status-line">
            {phase === 'playing' && '🎧 استمعي جيداً للشيخ...'}
            {phase === 'listening' && (mode === 'test' ? '🎤 اقرئي الآية من حفظكِ...' : '🎤 دوركِ! ردّدي الآية')}
            {phase === 'good' && '🌟 أحسنتِ! قراءة صحيحة'}
            {phase === 'retry' && (mode === 'test' ? '🔴 الكلمات الحمراء تحتاج مراجعة. حاولي مجدداً' : '🔁 لنسمعها مرة أخرى ونحاول')}
            {phase === 'finished' && `🏁 انتهت السورة! متوسط الدقة ${num(Math.round(avgScore * 100))}٪`}
            {phase === 'idle' && (mode === 'listen' ? 'اضغطي ▶️ للاستماع' : mode === 'test' ? 'اضغطي 🎤 ثم اقرئي الآية المظلّلة' : 'اضغطي ▶️ لنبدأ التلقين')}
          </div>
          {heard && phase !== 'playing' && <div className="center small muted">سمعتُ: «{heard}»</div>}

          <div className="row" style={{ justifyContent: 'center', gap: 14 }}>
            <button className="icon-btn" disabled={running} onClick={() => { setCur(Math.min(total - 1, cur + 1)); setPhase('idle'); }} aria-label="الآية التالية">⏭️</button>
            {mode === 'test' ? (
              <button className={`mic-btn ${phase === 'listening' ? 'listening' : ''}`} onClick={() => (phase === 'listening' ? recRef.current?.stop() : runTest())} aria-label="ابدئي التسميع">
                {phase === 'listening' ? '⏹️' : '🎤'}
              </button>
            ) : running ? (
              <>
                {phase === 'listening' && <button className="btn ok" onClick={() => recRef.current?.stop()}>✋ انتهيت</button>}
                <button className="mic-btn listening" onClick={stopAll} aria-label="إيقاف">⏸️</button>
              </>
            ) : (
              <button className="mic-btn" onClick={() => (mode === 'listen' ? runListen(cur) : runTalqeen(cur))} aria-label="ابدئي">▶️</button>
            )}
            <button className="icon-btn" disabled={running} onClick={() => { setCur(Math.max(0, cur - 1)); setPhase('idle'); }} aria-label="الآية السابقة">⏮️</button>
          </div>

          <div className="row" style={{ justifyContent: 'center' }}>
            {mode === 'listen' && (
              <div className="seg">
                {[1, 3, 5].map((n) => <button key={n} className={repeat === n ? 'on' : ''} onClick={() => setRepeat(n)}>كرّري {num(n)}×</button>)}
              </div>
            )}
            {mode === 'test' && (
              <>
                <button className="btn ghost sm" onClick={() => setHints((h) => ({ ...h, [cur]: (h[cur] || 0) + 1 }))}>💡 تلميح</button>
                <button className="btn ghost sm" onClick={async () => { try { await playAyah(quran, reciter, id, cur + 1); } catch { toast('تأكدي من الإنترنت'); } }}>🔊 اسمعي الآية</button>
              </>
            )}
            {mode === 'talqeen' && !running && <span className="small muted">يقرأ الشيخ الآية ← تردّدين ← أصحّح لكِ ← ننتقل للتالية</span>}
          </div>
          {!micOk && <div className="notice small">التعرّف على الصوت يحتاج تطبيق Google على الجهاز والسماح بالمايكروفون.</div>}
        </div>
      )}

      {showHelp && (
        <Modal onClose={() => setShowHelp(false)}>
          <h2>كيف أحفظ السورة؟ 🌟</h2>
          <ol style={{ fontSize: 19, lineHeight: 1.9 }}>
            <li><b>🎧 استماع وتكرار:</b> استمعي لكل آية ٣ مرات وأنتِ تنظرين إليها.</li>
            <li><b>🔁 اسمعي وردّدي:</b> يقرأ الشيخ وتردّدين خلفه، وألوّن الكلمات: <span className="w ok">صحيحة</span> <span className="w bad">خطأ</span> <span className="w miss">ناقصة</span>.</li>
            <li><b>🧠 سمّعي حفظكِ:</b> أخفي بعض الكلمات وتقرئين من حفظكِ، ثم أخفي أكثر حتى تحفظي الآية كاملة.</li>
            <li>عند إتقان السورة تحصلين على وسام، وأذكّركِ بمراجعتها بعد ١ ثم ٣ ثم ٧ أيام 🔔</li>
          </ol>
          <MascotSays>ملاحظة لولي الأمر: التصحيح الآلي يتحقق من الكلمات، أما أحكام التجويد الدقيقة فتحتاج متابعة معلمة القرآن 🌷</MascotSays>
          <button className="btn block" style={{ marginTop: 12 }} onClick={() => setShowHelp(false)}>فهمت 👍</button>
        </Modal>
      )}
    </div>
  );
}
