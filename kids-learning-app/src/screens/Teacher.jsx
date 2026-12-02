import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { useNav, TopBar, MascotSays, toast } from '../components/ui.jsx';
import { streamTeacher, hasAi } from '../lib/ai.js';
import { listen, speak, stopSpeaking, speechAvailable } from '../lib/speech.js';
import { fmtDigits } from '../lib/arabic.js';
import { sfx } from '../lib/sfx.js';

const SUGGEST = [
  'كيف أجمع ٣٨ + ٢٧؟ 🧮',
  'ما الفرق بين التاء المربوطة والمفتوحة؟ 🎀',
  'احكي لي قصة قصيرة عن الصدق 📖',
  'لماذا تحتاج النباتات إلى الشمس؟ 🌻',
  'علّميني ٣ كلمات إنجليزية جديدة 🔤',
  'ما فضل قراءة القرآن؟ 📖',
];

export default function Teacher({ initial, context }) {
  const store = useStore();
  const { state } = store;
  const nav = useNav();
  const [msgs, setMsgs] = useState(() => (context ? [] : state.chat || []));
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState('');
  const [listening, setListening] = useState(false);
  const [autoVoice, setAutoVoice] = useState(true);
  const [micOk, setMicOk] = useState(true);
  const recRef = useRef(null);
  const endRef = useRef(null);
  const sentInitial = useRef(false);
  const ai = hasAi(state);

  useEffect(() => { speechAvailable().then(setMicOk); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs, live]);
  useEffect(() => {
    if (initial && !sentInitial.current && ai) { sentInitial.current = true; send(initial); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { recRef.current?.cancel(); stopSpeaking(); }, []);

  const send = async (q) => {
    const question = (q ?? text).trim();
    if (!question || busy) return;
    if (!ai) { toast('يحتاج ولي الأمر إلى إضافة مفتاح المعلمة الذكية 🔒'); return; }
    setText('');
    sfx.pop();
    const next = [...msgs, { role: 'user', content: question }];
    setMsgs(next);
    setBusy(true); setLive('');
    try {
      const history = next.slice(-12).map((m) => ({ role: m.role, content: m.content }));
      const answer = await streamTeacher(state, history, (snap) => setLive(snap), context ? `سياق الدرس الحالي: ${context}` : '');
      const done = [...next, { role: 'assistant', content: answer }];
      setMsgs(done);
      if (!context) store.update((s) => { s.chat = done.slice(-30); });
      if (autoVoice) speak(answer);
    } catch (e) {
      setMsgs([...next, { role: 'assistant', content: `⚠️ ${e.message}` }]);
    } finally {
      setBusy(false); setLive('');
    }
  };

  const mic = () => {
    if (listening) { recRef.current?.stop(); return; }
    setListening(true);
    sfx.start();
    recRef.current = listen({
      lang: 'ar-SA',
      maxMs: 15000,
      onPartial: (alts) => setText(alts[0] || ''),
      onFinal: (alts) => {
        setListening(false);
        if (alts === null) { toast('اسمحي باستعمال المايكروفون 🎤'); return; }
        const t = alts?.[0];
        if (t) send(t);
      },
    });
  };

  return (
    <div>
      <TopBar back={!!context} title="👩‍🏫 المعلمة نور" sub="اسألي أي سؤال عن دروسكِ"
        right={<button className="icon-btn" onClick={() => { setAutoVoice(!autoVoice); stopSpeaking(); }} aria-label="الصوت">{autoVoice ? '🔊' : '🔇'}</button>} />

      {!ai && (
        <div className="notice" style={{ marginBottom: 12 }}>
          🔒 لتفعيل المعلمة الذكية يضيف ولي الأمر مفتاح Claude API من <button className="link" onClick={() => nav.go('parent')}>ركن ولي الأمر</button>.
        </div>
      )}

      {msgs.length === 0 && !busy && (
        <div className="stack">
          <MascotSays>مرحباً يا {state.profile.name}! أنا المعلمة نور 🌷 اكتبي سؤالكِ أو اضغطي على المايكروفون وتكلّمي.</MascotSays>
          <div className="row">
            {SUGGEST.map((s) => <button key={s} className="chip" onClick={() => send(s)}>{s}</button>)}
          </div>
        </div>
      )}

      <div className="chat" style={{ marginTop: 12 }}>
        {msgs.map((m, i) => (
          <div key={i} className={`msg ${m.role === 'user' ? 'me' : 'ai'}`}>
            {fmtDigits(m.content)}
            {m.role === 'assistant' && (
              <div><button className="link small" onClick={() => speak(m.content)}>🔊 اسمعي</button></div>
            )}
          </div>
        ))}
        {busy && <div className="msg ai">{live ? fmtDigits(live) : '... ✍️'}</div>}
        <div ref={endRef} />
      </div>

      <div className="composer">
        {micOk && (
          <button className={`icon-btn ${listening ? 'pulse' : ''}`} style={{ background: listening ? 'var(--c-bad)' : 'var(--primary)', color: '#fff' }} onClick={mic} aria-label="تحدّثي">
            {listening ? '⏹️' : '🎤'}
          </button>
        )}
        <textarea rows={1} placeholder={listening ? 'أستمع إليكِ...' : 'اكتبي سؤالكِ هنا...'} value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <button className="icon-btn" style={{ background: 'var(--c-ok)', color: '#fff' }} disabled={busy || !text.trim()} onClick={() => send()} aria-label="إرسال">⬅️</button>
      </div>
      {msgs.length > 0 && !context && (
        <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => { setMsgs([]); store.update((s) => { s.chat = []; }); }}>🧹 محادثة جديدة</button>
      )}
    </div>
  );
}
