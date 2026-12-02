import { useRef, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { useNav, TopBar, SpeakButton, Stars, MascotSays } from '../components/ui.jsx';
import { Visual } from '../components/visuals.jsx';
import { findLesson } from '../data/subjects.js';
import { fmtDigits, num } from '../lib/arabic.js';
import { speak, stopSpeaking } from '../lib/speech.js';
import { toSpeech } from '../components/QuizEngine.jsx';
import { sfx } from '../lib/sfx.js';
import VideoPanel from '../components/VideoPanel.jsx';

export default function Lesson({ id }) {
  const { state } = useStore();
  const nav = useNav();
  const found = findLesson(id);
  const [tab, setTab] = useState('explain');
  const [reading, setReading] = useState(false);
  const readingRef = useRef(0);
  if (!found) return null;
  const { subject, lesson, grade } = found;
  const pr = state.progress.lessons[id];

  const readAll = async () => {
    if (reading) { readingRef.current++; stopSpeaking(); setReading(false); return; }
    const my = ++readingRef.current;
    setReading(true);
    for (const c of lesson.explain) {
      if (my !== readingRef.current) return;
      await speak(toSpeech(`${c.t}. ${c.text}. ${c.ex || ''}`), { lang: c.lang || lesson.lang || 'ar-SA', key: 'readall' });
    }
    if (my === readingRef.current) setReading(false);
  };

  return (
    <div>
      <TopBar title={`${lesson.emoji} ${lesson.title}`} sub={subject.name} right={pr && <Stars n={pr.stars} />} />
      <div className="pill-tabs">
        {[['explain', '📘 الشرح'], ['practice', '✏️ تدرّبي'], ['videos', '🎬 فيديوهات'], ['ask', '👩‍🏫 اسألي المعلمة']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => { sfx.tap(); readingRef.current++; stopSpeaking(); setReading(false); setTab(k); }}>{l}</button>
        ))}
      </div>

      {tab === 'explain' && (
        <div className="stack">
          <button className={`btn soft block ${reading ? 'pulse' : ''}`} onClick={readAll}>{reading ? '⏹️ إيقاف القراءة' : '🔊 اقرئي لي الدرس كاملاً'}</button>
          {lesson.explain.map((c, i) => (
            <div key={i} className="card explain-card">
              <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <h2>{fmtDigits(c.t)}</h2>
                  <div className="big" style={{ whiteSpace: 'pre-line', direction: c.lang === 'en-US' ? 'ltr' : undefined, textAlign: c.lang === 'en-US' ? 'left' : undefined }}>{fmtDigits(c.text)}</div>
                </div>
                <SpeakButton text={toSpeech(`${c.text}. ${c.ex || ''}`)} lang={c.lang || lesson.lang || 'ar-SA'} />
              </div>
              {c.visual && <Visual v={c.visual} />}
              {c.ex && <div className="example-box">✨ {fmtDigits(c.ex)}</div>}
            </div>
          ))}
          {lesson.practice && (
            <button className="btn xl block" onClick={() => { sfx.tap(); nav.go('practice', { lessonId: id }); }}>✏️ فهمتُ! هيا نتدرّب</button>
          )}
        </div>
      )}

      {tab === 'practice' && (
        <div className="card center stack">
          <div style={{ fontSize: 70 }}>✏️</div>
          <h2>تمرين: {lesson.title}</h2>
          <p className="muted">
            {pr ? `حاولتِ ${num(pr.attempts)} مرات — أفضل نتيجة ${num(Math.round(pr.best * 100))}٪ — المستوى ${num(pr.level || 1)}` : 'الأسئلة تتغيّر في كل مرة، وتصبح أصعب كلما أتقنتِ!'}
          </p>
          <button className="btn xl block" onClick={() => nav.go('practice', { lessonId: id })}>ابدئي التمرين 🚀</button>
        </div>
      )}

      {tab === 'videos' && <VideoPanel subject={subject} lesson={lesson} grade={grade} />}

      {tab === 'ask' && (
        <div className="stack">
          <MascotSays>هل عندكِ سؤال عن درس «{lesson.title}»؟ المعلمة الذكية ستشرح لكِ بطريقة سهلة 🌟</MascotSays>
          {[`اشرحي لي درس ${lesson.title} بطريقة سهلة مع مثال`, `أعطيني ٣ أمثلة جديدة عن ${lesson.title}`, `اعملي لي سؤالاً صعباً قليلاً عن ${lesson.title}`].map((p) => (
            <button key={p} className="quick" onClick={() => nav.go('teacher', { initial: p, context: `${subject.name} — ${lesson.title}: ${lesson.explain.map((c) => c.text).join(' ')}` })}>
              <span className="qi">💬</span><span className="qt">{p}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
