// المسابقات: القرآن، لغتي، العلوم، الدراسات الإسلامية، English، الرياضيات، عامة — فردي أو تحدّي العائلة
import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { num, fmtDigits } from '../lib/arabic.js';
import { speak, stopSpeaking } from '../lib/speech.js';
import { sfx } from '../lib/sfx.js';
import { GRADE_NAMES } from '../data/subjects.js';
import { quranQuestion, subjectQuestion } from './questions.js';
import { loadQuran, planFor, reviewFor } from '../data/quranMeta.js';
import { Hud, useCountdown } from './common.jsx';
import { fireConfetti } from '../components/ui.jsx';
import { RichText, Visual } from '../components/visuals.jsx';
import { toSpeech } from '../components/QuizEngine.jsx';

export const CATEGORIES = [
  { id: 'quran', icon: '📖', name: 'مسابقة القرآن', color: '#10b981' },
  { id: 'arabic', icon: '📚', name: 'لغتي', color: '#ff5fa2' },
  { id: 'science', icon: '🔬', name: 'العلوم', color: '#0ea5e9' },
  { id: 'islamic', icon: '🕌', name: 'ديني', color: '#f59e0b' },
  { id: 'english', icon: '🔤', name: 'English', color: '#f97316' },
  { id: 'math', icon: '🔢', name: 'الرياضيات', color: '#8b5cf6' },
  { id: 'mixed', icon: '🌈', name: 'منوّعة', color: '#14b8a6' },
];
const PLAYER_COLORS = ['#ff5fa2', '#3b82f6'];
const Q_TIME = 20;

export default function Competitions({ onExit }) {
  const store = useStore();
  const { state } = store;
  const grade = state.profile.grade || 2;
  const [cat, setCat] = useState(null);
  const [mode, setMode] = useState('solo');
  const [names, setNames] = useState([state.profile.name || 'أنا', 'ماما']);
  const [quran, setQuran] = useState(null);
  const [game, setGame] = useState(null);
  useEffect(() => { loadQuran().then(setQuran); }, []);

  const scope = useMemo(() => {
    const plan = state.settings.customPlan?.length ? state.settings.customPlan : [...planFor(grade, 1), ...planFor(grade, 2)];
    const base = [...new Set([...plan, ...reviewFor(grade)])];
    return base.length >= 4 ? base : [1, 112, 113, 114, 108, 103];
  }, [grade, state.settings.customPlan]);

  const makeQuestions = (n) => {
    const out = [];
    let g = 0;
    while (out.length < n && g++ < n * 5) {
      const q = cat === 'quran' ? quranQuestion(quran, scope) : subjectQuestion(grade, cat);
      if (q && !out.some((x) => x.prompt === q.prompt && (x.quote || x.big) === (q.quote || q.big))) out.push(q);
    }
    return out;
  };

  const start = () => {
    sfx.start();
    const total = mode === 'family' ? 10 : 10;
    setGame({ qs: makeQuestions(total), i: 0, scores: [0, 0], hearts: 3, streak: 0, answered: null, correct: 0 });
  };

  if (!cat) {
    return (
      <div>
        <Hud title="🏆 المسابقات" score={state.progress.games?.competeTotal?.best || 0} onExit={onExit} />
        <div className="card stack">
          <h2 className="center">اختاري المسابقة 🏆</h2>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
            {CATEGORIES.map((c) => {
              const best = state.progress.games?.[`compete-${c.id}`]?.best;
              return (
                <button key={c.id} className="game-card" style={{ background: c.color }} onClick={() => { sfx.tap(); setCat(c.id); }}>
                  <span className="gi">{c.icon}</span><b>{c.name}</b>{best ? <small>🏅 أفضل نتيجة: {num(best)}</small> : <small>الصف {GRADE_NAMES[grade]}</small>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const C = CATEGORIES.find((c) => c.id === cat);
  if (!game) {
    return (
      <div>
        <Hud title={`${C.icon} ${C.name}`} score={0} onExit={() => setCat(null)} />
        <div className="card center stack">
          <div style={{ fontSize: 80 }}>{C.icon}</div>
          <h2>{C.name}</h2>
          <p className="muted">١٠ أسئلة — لكل سؤال {num(Q_TIME)} ثانية — الإجابة الأسرع تعطي نقاطاً أكثر ⚡</p>
          <div className="seg" style={{ justifyContent: 'center' }}>
            <button className={mode === 'solo' ? 'on' : ''} onClick={() => setMode('solo')}>👧 لوحدي (٣ قلوب ❤️)</button>
            <button className={mode === 'family' ? 'on' : ''} onClick={() => setMode('family')}>👨‍👩‍👧 تحدّي العائلة</button>
          </div>
          {mode === 'family' && (
            <div className="grid grid-2">
              {[0, 1].map((k) => <input key={k} className="input" style={{ borderColor: PLAYER_COLORS[k] }} value={names[k]} onChange={(e) => setNames(names.map((n, j) => (j === k ? e.target.value : n)))} placeholder={`اللاعب ${k + 1}`} />)}
            </div>
          )}
          {cat === 'quran' && <p className="small muted">الأسئلة من سور مقرّرك والسور التي حفظتِها سابقاً 📖</p>}
          <button className="btn xl" disabled={cat === 'quran' && !quran} onClick={start}>ابدئي المسابقة 🚀</button>
        </div>
      </div>
    );
  }

  return <Match key={game.qs.length + cat} game={game} setGame={setGame} mode={mode} names={names} cat={cat} C={C} onExit={() => { stopSpeaking(); setGame(null); }} />;
}

function Match({ game, setGame, mode, names, cat, C, onExit }) {
  const store = useStore();
  const { qs, i, scores, hearts, answered } = game;
  const q = qs[i];
  const player = mode === 'family' ? i % 2 : 0;
  const over = i >= qs.length || (mode === 'solo' && hearts <= 0);
  const [left, setLeft] = useCountdown(Q_TIME, !over && !answered, () => choose(null));
  useEffect(() => { setLeft(Q_TIME); if (q?.listen) setTimeout(() => speak(q.listen.target, { lang: q.listen.lang, rate: 0.85 }), 300); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  function choose(c) {
    if (answered || over) return;
    const ok = c !== null && String(c) === String(q.answer);
    const pts = ok ? 100 + left * 5 + Math.min(100, game.streak * 20) : 0;
    if (ok) sfx.good(); else sfx.bad();
    setGame((g) => ({ ...g, answered: { choice: c, ok }, scores: g.scores.map((s, k) => (k === player ? s + pts : s)), hearts: ok || mode === 'family' ? g.hearts : g.hearts - 1, streak: ok ? g.streak + 1 : 0, correct: g.correct + (ok ? 1 : 0) }));
  }
  const next = () => setGame((g) => ({ ...g, i: g.i + 1, answered: null }));

  useEffect(() => {
    if (!over) return;
    const best = Math.max(...scores);
    store.update((s) => {
      const k = `compete-${cat}`;
      const r = ((s.progress.games ||= {})[k] ||= { best: 0, plays: 0 });
      r.plays += 1; r.best = Math.max(r.best, mode === 'solo' ? scores[0] : best);
    });
    store.logActivity({ subject: cat === 'mixed' ? 'compete' : cat, correct: game.correct, wrong: qs.length - game.correct, points: Math.min(15, Math.round(best / 150)), stars: game.correct >= 8 ? 2 : game.correct >= 5 ? 1 : 0 });
    if (game.correct >= 6) { sfx.win(); fireConfetti(); }
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  if (over) {
    const pct = game.correct / qs.length;
    const medal = pct >= 0.8 ? '🥇' : pct >= 0.6 ? '🥈' : pct >= 0.4 ? '🥉' : '💪';
    return (
      <div className="card center stack" style={{ padding: 26 }}>
        {mode === 'family' ? (
          <>
            <div className="medal">{scores[0] === scores[1] ? '🤝' : '🏆'}</div>
            <h2>{scores[0] === scores[1] ? 'تعادل رائع!' : `الفائز: ${names[scores[0] > scores[1] ? 0 : 1]} 🎉`}</h2>
            <div className="row" style={{ justifyContent: 'center' }}>
              {[0, 1].map((k) => <span key={k} className="player-badge" style={{ background: PLAYER_COLORS[k], fontSize: 20 }}>{names[k]}: {num(scores[k])}</span>)}
            </div>
          </>
        ) : (
          <>
            <div className="medal">{medal}</div>
            <h2>{hearts <= 0 ? 'انتهت القلوب! حاولي مرة أخرى 💪' : pct >= 0.8 ? 'ميدالية ذهبية! أنتِ بطلة 🏆' : 'أحسنتِ المحاولة!'}</h2>
            <p style={{ fontSize: 22, fontWeight: 800 }}>النقاط: {num(scores[0])} — صحيحة: {num(game.correct)} من {num(qs.length)}</p>
          </>
        )}
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn" onClick={() => setGame(null)}>🔁 مسابقة جديدة</button>
          <button className="btn ghost" onClick={onExit}>✅ تم</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Hud title={`${C.icon} ${num(i + 1)}/${num(qs.length)}`} score={scores[player]} left={left} total={Q_TIME} onExit={onExit}
        extra={mode === 'solo' ? <span className="pill">{[0, 1, 2].map((k) => <span key={k} className={`heart ${k >= hearts ? 'lost' : ''}`}>❤️</span>)}</span> : <span className="player-badge" style={{ background: PLAYER_COLORS[player] }}>دور {names[player]}</span>} />
      {q.passage && <div className="card" style={{ marginBottom: 10 }}><p style={{ margin: 0, fontSize: 19 }}>{q.passage}</p></div>}
      <div className={`card q-card ${answered && !answered.ok ? 'shake' : ''}`}>
        <div className="row nowrap" style={{ justifyContent: 'center' }}>
          <div className="q-prompt" style={{ flex: 1 }}><RichText text={fmtDigits(q.prompt)} /></div>
          <button className="speak-btn" onClick={() => (q.listen ? speak(q.listen.target, { lang: q.listen.lang, rate: 0.85 }) : speak(q.quote || toSpeech(`${q.prompt} ${q.big || ''}`), { lang: q.sayLang || 'ar-SA' }))}>🔊</button>
        </div>
        {q.quote && <div className="mushaf" style={{ fontSize: 28, padding: '10px 14px', textAlign: 'center' }}>{q.quote}</div>}
        {q.big && <div className="q-big" style={{ direction: q.bigLtr ? 'ltr' : 'rtl', fontSize: q.bigLtr ? 30 : undefined }}><RichText text={q.bigLtr ? q.big : fmtDigits(q.big)} /></div>}
        <Visual v={q.visual} />
        <div className={`choices ${q.style === 'quran' || q.style === 'text' ? 'one' : ''}`}>
          {q.choices.map((c, k) => {
            const isAns = String(c) === String(q.answer);
            const cls = answered ? (isAns ? 'right' : answered.choice === c ? 'wrong' : 'dim') : '';
            return (
              <button key={k} className={`choice ${cls} ${q.style === 'quran' ? 'quran-choice' : ''}`} disabled={!!answered}
                style={{ fontSize: q.style === 'emoji' ? 44 : q.style === 'text' ? 21 : q.style === 'quran' ? 24 : undefined, direction: q.style === 'en' ? 'ltr' : undefined, fontFamily: q.style === 'en' ? 'system-ui, sans-serif' : undefined }}
                onClick={() => choose(c)}>{q.style === 'en' || q.style === 'quran' ? c : <RichText text={fmtDigits(c)} />}</button>
            );
          })}
        </div>
        {answered && (
          <div className={`feedback ${answered.ok ? 'good' : 'bad'}`}>
            <span className="fi">{answered.ok ? '🌟' : answered.choice === null ? '⏰' : '💡'}</span>
            <div>{answered.ok ? (game.streak >= 3 ? `أحسنتِ! سلسلة ${num(game.streak)} إجابات صحيحة 🔥` : 'أحسنتِ! كلما أسرعتِ زادت النقاط ⚡') : answered.choice === null ? 'انتهى الوقت!' : 'الإجابة الصحيحة مظلّلة بالأخضر'}{q.source ? ` — ${q.source}` : ''}</div>
          </div>
        )}
      </div>
      {answered && <button className="btn xl block" style={{ marginTop: 12 }} onClick={next}>{i + 1 < qs.length ? 'السؤال التالي ⬅️' : 'النتيجة 🏁'}</button>}
    </div>
  );
}
