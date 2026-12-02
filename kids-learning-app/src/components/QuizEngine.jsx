// محرّك التمارين: اختيار من متعدد، إدخال رقم، ترتيب، قراءة جهرية، استماع
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { fmtDigits, num, toWesternDigits, compareSpeech, splitWords } from '../lib/arabic.js';
import { speak, stopSpeaking, listen, speechAvailable } from '../lib/speech.js';
import { sfx } from '../lib/sfx.js';
import { Visual, RichText } from './visuals.jsx';
import { Mascot, SpeakButton, Stars, fireConfetti, PRAISE, ENCOURAGE, pick } from './ui.jsx';
import { shuffle } from '../data/helpers.js';

export function toSpeech(text = '') {
  return toWesternDigits(String(text))
    .replace(/⬜/g, ' فراغ ')
    .replace(/\s\+\s/g, ' زائد ')
    .replace(/\s[−-]\s/g, ' ناقص ')
    .replace(/\s×\s/g, ' ضرب ')
    .replace(/\s÷\s/g, ' قسمة ')
    .replace(/\s=\s/g, ' يساوي ')
    .replace(/\s>\s/g, ' أكبر من ')
    .replace(/\s<\s/g, ' أصغر من ')
    .replace(/=\s*؟/g, ' يساوي كم ')
    .replace(/؟\s*([+−-])/g, ' كم $1');
}

const qKey = (q) => `${q.type}|${q.prompt}|${q.big || ''}|${q.target || ''}|${JSON.stringify(q.visual || '')}|${q.answer}`;

export function buildQuestions(gen, count, level = 1) {
  const out = [];
  const seen = new Set();
  let guard = 0;
  while (out.length < count && guard++ < count * 12) {
    const q = gen(level);
    const k = qKey(q);
    if (seen.has(k) && guard < count * 10) continue;
    seen.add(k);
    out.push({ ...q, key: k });
  }
  return out;
}

export default function QuizEngine({ questions, subjectId, lessonId, onExit, onRestart, mistakesMode = false, title }) {
  const store = useStore();
  const autoRead = store.state.settings.autoRead !== false;
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState('ask'); // ask | good | bad | reveal | done
  const [tries, setTries] = useState(0);
  const [picked, setPicked] = useState([]); // اختيارات خاطئة سابقة
  const [chosen, setChosen] = useState(null);
  const [input, setInput] = useState('');
  const [order, setOrder] = useState([]);
  const [speakState, setSpeakState] = useState({ status: [], listening: false, heard: '' });
  const [score, setScore] = useState(0);
  const [log, setLog] = useState([]);
  const [msg, setMsg] = useState('');
  const recRef = useRef(null);
  const q = questions[idx];

  // تهيئة كل سؤال
  useEffect(() => {
    if (!q) return;
    setPhase('ask'); setTries(0); setPicked([]); setChosen(null); setInput(''); setOrder([]); setMsg('');
    setSpeakState({ status: q.type === 'speak' ? splitWords(q.target).map(() => 'pending') : [], listening: false, heard: '' });
    const t = setTimeout(() => {
      if (q.type === 'listen') speak(q.target, { lang: q.lang || 'ar-SA', rate: 0.8 });
      else if (autoRead) speak(q.say || toSpeech(`${q.prompt} ${q.big || ''}`), { lang: q.sayLang || 'ar-SA' });
    }, 350);
    return () => { clearTimeout(t); recRef.current?.cancel?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, questions]);

  useEffect(() => () => { stopSpeaking(); recRef.current?.cancel?.(); }, []);

  if (!q) return null;

  const total = questions.length;

  function record(correct, firstTry) {
    const pts = correct ? (firstTry ? 1 : 0.5) : 0;
    setScore((s) => s + pts);
    setLog((l) => [...l, { q, correct, firstTry }]);
    if (mistakesMode && q.mistakeKey) store.resolveMistake(q.mistakeKey, correct && firstTry);
    if ((!correct || !firstTry) && !mistakesMode) {
      const clean = { ...q }; delete clean.key;
      store.addMistake({ key: q.key, subject: subjectId, lessonId, q: clean });
    }
  }

  function onCorrect() {
    sfx.good();
    const first = tries === 0;
    record(true, first);
    setPhase('good');
    const p = pick(PRAISE);
    setMsg(p);
    if (q.sayAnswerLang) speak(String(q.answer), { lang: q.sayAnswerLang });
    else speak(p.replace(/[^؀-ۿ\s!]/g, ''));
  }

  function onWrong(choice) {
    sfx.bad();
    const t = tries + 1;
    setTries(t);
    if (choice !== undefined) setPicked((p) => [...p, choice]);
    if (t >= 2) {
      record(false, false);
      setPhase('reveal');
      setMsg(`الإجابة الصحيحة: ${fmtDigits(q.answer)}`);
      if (q.lang === 'en-US') speak(String(q.target || q.answer), { lang: 'en-US' });
      else speak(`الإجابة الصحيحة ${toSpeech(q.answer)}`);
    } else {
      setPhase('bad');
      const m = q.hint ? `💡 ${q.hint}` : pick(ENCOURAGE);
      setMsg(m);
      speak(m);
      setTimeout(() => setPhase((ph) => (ph === 'bad' ? 'ask' : ph)), 900);
    }
  }

  function check(value) {
    if (phase !== 'ask' && phase !== 'bad') return;
    const ok = String(value).trim() === String(q.answer).trim()
      || toWesternDigits(String(value)).trim() === toWesternDigits(String(q.answer)).trim();
    setChosen(value);
    if (ok) onCorrect(); else onWrong(value);
  }

  function next() {
    stopSpeaking();
    if (idx + 1 < total) setIdx(idx + 1);
    else finish();
  }

  function finish() {
    setPhase('done');
    const correct = log.filter((l) => l.correct).length;
    const wrong = log.length - correct;
    const pct = total ? score / total : 0;
    const stars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
    store.logActivity({ subject: subjectId, correct, wrong, points: Math.round(score * 2) + (stars === 3 ? 3 : 0), stars });
    if (lessonId && !mistakesMode) store.saveLesson(lessonId, { score, total });
    if (pct >= 0.7) { sfx.win(); fireConfetti(); }
  }

  // ===== شاشة النهاية =====
  if (phase === 'done') {
    const pct = total ? score / total : 0;
    const stars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
    const msgs = ['لا بأس! كل محاولة تجعلكِ أقوى 💪 لنراجع الدرس ونحاول مجدداً', 'بداية جيدة! 🌱 تدرّبي مرة أخرى لتحصلي على نجوم أكثر', 'عمل رائع! 🌸 أنتِ تتقدمين', 'ممتاز! أنتِ بطلة 🏆'];
    return (
      <div className="card center stack" style={{ padding: 26 }}>
        <div className="celebrate">{stars >= 3 ? '🏆' : stars === 2 ? '🎉' : stars === 1 ? '🌱' : '💪'}</div>
        <h2>{title || 'انتهى التمرين'}</h2>
        <div style={{ fontSize: 40 }}><Stars n={stars} /></div>
        <p className="big" style={{ fontSize: 22, fontWeight: 700 }}>{msgs[stars]}</p>
        <p className="muted">أجبتِ إجابة صحيحة عن {num(log.filter((l) => l.correct).length)} من {num(total)} — وربحتِ {num(Math.round(score * 2))} قطرة ماء 💧 لحديقتك</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          {onRestart && <button className="btn" onClick={onRestart}>🔁 مرة أخرى</button>}
          <button className="btn ghost" onClick={onExit}>✅ تم</button>
        </div>
      </div>
    );
  }

  const done = phase === 'good' || phase === 'reveal';
  const longChoices = (q.choices || []).some((c) => String(c).length > 14);

  return (
    <div>
      <div className="quiz-top">
        <button className="icon-btn" onClick={() => { stopSpeaking(); onExit(); }} aria-label="خروج">✖️</button>
        <div className="progress"><i style={{ width: `${((idx + (done ? 1 : 0)) / total) * 100}%` }} /></div>
        <b className="kbd-num">{num(idx + 1)}/{num(total)}</b>
      </div>

      {q.passage && (
        <div className="card" style={{ marginBottom: 12 }}>
          <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
            <p style={{ margin: 0, flex: 1, fontSize: 21, lineHeight: 1.9, direction: q.passageLang ? 'ltr' : undefined, textAlign: q.passageLang ? 'left' : undefined }}>{q.passage}</p>
            <SpeakButton text={q.passage} lang={q.passageLang || 'ar-SA'} />
          </div>
        </div>
      )}

      <div className={`card q-card ${phase === 'bad' ? 'shake' : ''}`}>
        <div className="row nowrap" style={{ justifyContent: 'center' }}>
          <div className="q-prompt" style={{ flex: 1 }}><RichText text={fmtDigits(q.prompt)} /></div>
          {q.type !== 'listen' && <SpeakButton text={q.say || toSpeech(`${q.prompt} ${q.big || ''}`)} lang={q.sayLang || 'ar-SA'} />}
        </div>
        {q.big && <div className="q-big" style={{ direction: q.bigLtr ? 'ltr' : 'rtl', fontFamily: q.bigLtr ? 'system-ui, sans-serif' : undefined, fontSize: q.bigLtr ? 34 : undefined, letterSpacing: q.bigLtr ? 0 : undefined }}><RichText text={q.bigLtr ? q.big : fmtDigits(q.big)} /></div>}
        <Visual v={q.visual} />

        {q.type === 'listen' && (
          <button className="btn soft xl" style={{ margin: '8px auto' }} onClick={() => speak(q.target, { lang: q.lang || 'ar-SA', rate: 0.8 })}>🔊 اسمعي مرة أخرى</button>
        )}

        {(q.type === 'mcq' || q.type === 'listen') && (
          <div className={`choices ${longChoices ? 'one' : ''}`}>
            {q.choices.map((c, i) => {
              const isAns = String(c) === String(q.answer);
              const cls = done && isAns ? 'right' : picked.includes(c) ? 'wrong' : done ? 'dim' : '';
              return (
                <button key={i} className={`choice ${cls}`} disabled={done}
                  style={{
                    fontSize: q.choiceStyle === 'emoji' ? 44 : q.choiceStyle === 'big' ? 34 : longChoices ? 21 : undefined,
                    direction: q.choiceStyle === 'en' ? 'ltr' : undefined,
                    fontFamily: q.choiceStyle === 'en' ? 'system-ui, sans-serif' : undefined,
                  }}
                  onClick={() => { sfx.tap(); if (q.choiceStyle === 'en' && q.sayAnswerLang) speak(String(c), { lang: q.sayAnswerLang }); check(c); }}>
                  {q.choiceStyle === 'en' ? c : <RichText text={fmtDigits(c)} />}
                </button>
              );
            })}
          </div>
        )}

        {q.type === 'input' && (
          <NumberPad value={input} setValue={setInput} disabled={done} onSubmit={() => input && check(input)} wrong={phase === 'bad'} />
        )}

        {q.type === 'order' && (
          <OrderTask q={q} order={order} setOrder={setOrder} disabled={done} onSubmit={(val) => check(val)} />
        )}

        {q.type === 'speak' && (
          <SpeakTask q={q} state={speakState} setState={setSpeakState} recRef={recRef} disabled={done}
            onResult={(r) => {
              if (r === null) { setMsg('لم أستطع سماعكِ. تأكدي من السماح باستعمال المايكروفون 🎤'); return; }
              if (r.score >= 0.75) onCorrect(); else onWrong();
            }} />
        )}

        {msg && (phase !== 'ask' || q.type === 'speak') && (
          <div className={`feedback ${phase === 'good' ? 'good' : 'bad'}`}>
            <span className="fi">{phase === 'good' ? '🌟' : phase === 'reveal' ? '📘' : '💡'}</span>
            <div style={{ flex: 1 }}>
              <div><RichText text={fmtDigits(msg)} /></div>
              {done && q.explain && <div style={{ fontWeight: 500, marginTop: 6, direction: q.lang === 'en-US' ? 'ltr' : undefined }}><RichText text={fmtDigits(q.explain)} /></div>}
            </div>
          </div>
        )}
      </div>

      {done && (
        <div className="row" style={{ marginTop: 14 }}>
          <Mascot size={64} mood={phase === 'good' ? 'happy' : 'wow'} />
          <button className="btn xl" style={{ flex: 1 }} onClick={() => { sfx.tap(); next(); }}>
            {idx + 1 < total ? 'التالي ⬅️' : 'النتيجة 🏁'}
          </button>
        </div>
      )}
    </div>
  );
}

function NumberPad({ value, setValue, onSubmit, disabled, wrong }) {
  const press = (d) => { if (disabled) return; sfx.tap(); setValue((v) => (v.length < 4 ? v + d : v)); };
  return (
    <div>
      <div className={`answer-box ${wrong ? 'shake' : ''}`}>{value ? num(value) : <span style={{ opacity: .3 }}>؟</span>}</div>
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
          <button key={d} disabled={disabled} onClick={() => press(d)}>{num(d)}</button>
        ))}
        <button className="k-del" disabled={disabled} onClick={() => setValue((v) => v.slice(0, -1))} style={{ gridColumn: 'span 2' }}>⌫ مسح</button>
        <button className="k-ok" disabled={disabled || !value} onClick={onSubmit} style={{ gridColumn: 'span 3' }}>✓ تحقّقي</button>
      </div>
    </div>
  );
}

function OrderTask({ q, order, setOrder, onSubmit, disabled }) {
  const tiles = useMemo(() => q.tiles.map((t, i) => ({ t, i })), [q]);
  const joiner = q.joiner ?? ' ';
  const assembled = order.map((i) => tiles[i].t).join(joiner);
  useEffect(() => {
    if (order.length === tiles.length && !disabled) {
      const t = setTimeout(() => onSubmit(assembled), 350);
      return () => clearTimeout(t);
    }
  }, [order]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!disabled) setOrder([]); }, [q.key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div>
      <div className="slot-line">
        <div className="tiles" style={{ minHeight: 64 }}>
          {joiner === '' ? (
            <div className="q-big" style={{ fontSize: 52, direction: q.ltr ? 'ltr' : undefined, fontFamily: q.ltr ? 'system-ui, sans-serif' : undefined }}>{assembled || <span style={{ opacity: .3 }}>…</span>}</div>
          ) : order.length ? order.map((i, k) => (
            <button key={k} className="tile" disabled={disabled} onClick={() => setOrder(order.filter((_, j) => j !== k))}>{fmtDigits(tiles[i].t)}</button>
          )) : <span className="muted" style={{ alignSelf: 'center' }}>اضغطي على الكلمات بالترتيب</span>}
        </div>
      </div>
      <div className="tiles">
        {tiles.map(({ t, i }) => (
          <button key={i} className={`tile ${order.includes(i) ? 'used' : ''}`} disabled={disabled || order.includes(i)}
            onClick={() => { sfx.pop(); setOrder([...order, i]); }}>{fmtDigits(t)}</button>
        ))}
      </div>
      {!disabled && order.length > 0 && (
        <button className="btn ghost sm" onClick={() => setOrder([])}>↩️ ابدئي من جديد</button>
      )}
    </div>
  );
}

function SpeakTask({ q, state, setState, recRef, onResult, disabled }) {
  const words = splitWords(q.target);
  const [avail, setAvail] = useState(true);
  useEffect(() => { speechAvailable().then(setAvail); }, []);

  const start = () => {
    if (state.listening) { recRef.current?.stop(); return; }
    sfx.start();
    setState((s) => ({ ...s, listening: true, heard: '' }));
    recRef.current = listen({
      lang: q.lang || 'ar-SA',
      maxMs: 4000 + words.length * 1500,
      onPartial: (alts) => {
        const r = compareSpeech(q.target, alts, q.lang);
        setState((s) => ({ ...s, status: r.status.map((x) => (x === 'ok' ? 'ok' : 'pending')), heard: alts[0] }));
      },
      onFinal: (alts) => {
        if (alts === null) { setState((s) => ({ ...s, listening: false })); onResult(null); return; }
        const r = compareSpeech(q.target, alts || [], q.lang);
        setState({ status: r.status, listening: false, heard: r.heard || alts?.[0] || '' });
        onResult(r);
      },
    });
  };

  return (
    <div className="stack">
      <div className="q-big" style={{ fontSize: words.length > 3 ? 34 : 50, lineHeight: 1.8, direction: q.lang === 'en-US' ? 'ltr' : undefined, fontFamily: q.lang === 'en-US' ? 'system-ui, sans-serif' : undefined, letterSpacing: 0 }}>
        {words.map((w, i) => (
          <span key={i} className={`w ${state.status[i] === 'ok' ? 'ok' : state.status[i] === 'bad' ? 'bad' : state.status[i] === 'miss' ? 'miss' : ''}`}>{w}{' '}</span>
        ))}
      </div>
      <div className="row" style={{ justifyContent: 'center' }}>
        <SpeakButton text={q.target} lang={q.lang || 'ar-SA'} label="اسمعي القراءة الصحيحة" />
        <button className={`mic-btn ${state.listening ? 'listening' : ''}`} disabled={disabled || !avail} onClick={start} aria-label="ابدئي القراءة">
          {state.listening ? '⏹️' : '🎤'}
        </button>
      </div>
      <div className="status-line">{state.listening ? 'أستمع إليكِ... 👂' : !avail ? 'المايكروفون غير متاح على هذا الجهاز' : 'اضغطي على المايكروفون واقرئي'}</div>
      {state.heard && <div className="muted small">سمعتُ: «{state.heard}»</div>}
      {!avail && !disabled && <button className="btn ghost sm" onClick={() => onResult({ score: 1 })}>تخطّي ⬅️</button>}
    </div>
  );
}

export { shuffle };
