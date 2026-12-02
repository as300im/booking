// الألعاب التعليمية: سباق الحساب، فقاعات الحروف، الذاكرة، التهجئة، نجمة القراءة
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { num, compareSpeech, splitWords, fmtDigits } from '../lib/arabic.js';
import { speak, listen, speechAvailable, stopSpeaking } from '../lib/speech.js';
import { sfx } from '../lib/sfx.js';
import { pickOne, shuffle, numChoices } from '../data/helpers.js';
import { quickMath } from '../data/math_grades.js';
import { VOCAB } from '../data/english.js';
import { FIRST_LETTER } from '../data/arabic_grades.js';
import { Hud, EndScreen, useCountdown, useRecord } from './common.jsx';
import { RichText } from '../components/visuals.jsx';

const AR_LETTERS = [['ا', 'ألف'], ['ب', 'باء'], ['ت', 'تاء'], ['ث', 'ثاء'], ['ج', 'جيم'], ['ح', 'حاء'], ['خ', 'خاء'], ['د', 'دال'], ['ذ', 'ذال'], ['ر', 'راء'], ['ز', 'زاي'], ['س', 'سين'], ['ش', 'شين'], ['ص', 'صاد'], ['ض', 'ضاد'], ['ط', 'طاء'], ['ظ', 'ظاء'], ['ع', 'عين'], ['غ', 'غين'], ['ف', 'فاء'], ['ق', 'قاف'], ['ك', 'كاف'], ['ل', 'لام'], ['م', 'ميم'], ['ن', 'نون'], ['ه', 'هاء'], ['و', 'واو'], ['ي', 'ياء']];
const EN_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const AR_WORDS = FIRST_LETTER.map(([, w, e]) => [w, e]);
const EN_WORDS = Object.values(VOCAB).flat().filter(([w]) => !w.includes(' ') && w.length <= 7);
const READ_BY_GRADE = {
  1: ['بَابٌ', 'قَلَمٌ', 'وَرْدَةٌ', 'بَيْتٌ', 'شَمْسٌ', 'قَمَرٌ', 'سَمَكَةٌ', 'نَحْلَةٌ', 'جَمَلٌ', 'كِتَابٌ'],
  2: ['مَدْرَسَةٌ', 'حَدِيقَةٌ', 'أُحِبُّ أُمِّي', 'التَّمْرُ لَذِيذٌ', 'المَسْجِدُ النَّبَوِيُّ', 'أَغْسِلُ يَدَيَّ', 'الشَّمْسُ مُشْرِقَةٌ', 'أُحِبُّ وَطَنِي'],
  3: ['الأَمَانَةُ صِفَةٌ جَمِيلَةٌ', 'أُحَافِظُ عَلَى نَظَافَةِ مَدْرَسَتِي', 'النَّخْلَةُ شَجَرَةٌ مُبَارَكَةٌ', 'يَسْقُطُ المَطَرُ مِنَ الغُيُومِ'],
  4: ['المَاءُ سِرُّ الحَيَاةِ', 'العِلْمُ نُورٌ يُضِيءُ الطَّرِيقَ', 'نُحَافِظُ عَلَى المُمْتَلَكَاتِ العَامَّةِ', 'الرِّيَاضُ عَاصِمَةُ المَمْلَكَةِ'],
  5: ['وَحَّدَ المَلِكُ عَبْدُالعَزِيزِ المَمْلَكَةَ', 'الصِّدْقُ يَهْدِي إِلَى البِرِّ', 'كَانَ الجَوُّ جَمِيلاً فِي الصَّبَاحِ'],
  6: ['جَاءَ الطَّالِبُ مُسْرِعاً إِلَى المَدْرَسَةِ', 'النَّحْلَةُ حَشَرَةٌ نَافِعَةٌ', 'العِلْمُ يَبْنِي بُيُوتاً لا عِمَادَ لَهَا'],
};
const COLORS = ['#ff5fa2', '#8b5cf6', '#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#14b8a6'];

export const GAMES = [
  { id: 'race', icon: '🏎️', name: 'سباق الحساب', desc: 'أجيبي بسرعة لتفوز سيارتكِ', color: '#8b5cf6' },
  { id: 'bubbles', icon: '🫧', name: 'فقاعات الحروف', desc: 'اسمعي وفرقعي الفقاعة الصحيحة', color: '#0ea5e9' },
  { id: 'memory', icon: '🧠', name: 'لعبة الذاكرة', desc: 'طابقي الصورة مع كلمتها', color: '#ff5fa2' },
  { id: 'spell', icon: '🐝', name: 'نحلة التهجئة', desc: 'كوّني الكلمة من حروفها', color: '#f59e0b' },
  { id: 'read', icon: '🌟', name: 'نجمة القراءة', desc: 'اقرئي بصوتكِ واجمعي النجوم', color: '#22c55e' },
];

export function GameRunner({ id, onExit }) {
  const [round, setRound] = useState(0);
  const props = { key: round, onExit, onReplay: () => setRound((r) => r + 1) };
  if (id === 'race') return <MathRace {...props} />;
  if (id === 'bubbles') return <Bubbles {...props} />;
  if (id === 'memory') return <Memory {...props} />;
  if (id === 'spell') return <Spell {...props} />;
  if (id === 'read') return <ReadStar {...props} />;
  return null;
}

// ================= سباق الحساب =================
function MathRace({ onExit, onReplay }) {
  const { state } = useStore();
  const grade = state.profile.grade || 2;
  const [prev, save] = useRecord(`race-${grade}`);
  const [started, setStarted] = useState(false);
  const [over, setOver] = useState(false);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [streak, setStreak] = useState(0);
  const [q, setQ] = useState(() => makeQ());
  const [flash, setFlash] = useState('');
  const GOAL = 15;
  function makeQ() { const [expr, ans] = quickMath(grade); return { expr, ans, choices: numChoices(ans, { spread: Math.max(3, Math.round(ans * 0.15)), min: 0 }) }; }
  const finish = () => { setOver(true); save(score, { subject: 'math', correct, wrong }); };
  const [left] = useCountdown(60, started && !over, finish);
  const pick = (c) => {
    if (over) return;
    if (c === q.ans) {
      sfx.good();
      const st = streak + 1; setStreak(st);
      setScore((s) => s + 10 + Math.min(20, st * 2)); setCorrect((x) => x + 1); setFlash('good');
      if (correct + 1 >= GOAL) { setTimeout(() => { setOver(true); save(score + 30, { subject: 'math', correct: correct + 1, wrong }); }, 300); }
    } else { sfx.bad(); setStreak(0); setWrong((x) => x + 1); setFlash('bad'); }
    setTimeout(() => setFlash(''), 300);
    setQ(makeQ());
  };
  if (over) {
    const stars = correct >= GOAL ? 3 : correct >= 10 ? 2 : correct >= 5 ? 1 : 0;
    return <EndScreen score={score} best={prev} stars={stars} msg={correct >= GOAL ? 'وصلتِ خط النهاية! 🏁' : undefined} onReplay={onReplay} onExit={onExit}><p>إجابات صحيحة: {num(correct)} — خاطئة: {num(wrong)}</p></EndScreen>;
  }
  return (
    <div>
      <Hud title="🏎️ سباق الحساب" score={score} left={left} total={60} onExit={onExit} extra={streak >= 3 ? <span className="pill">🔥×{num(streak)}</span> : null} />
      <div className="track"><span className="car" style={{ insetInlineStart: `calc(${(correct / GOAL) * 85}% + 4px)` }}>🏎️</span><span className="flag">🏁</span></div>
      {!started ? (
        <div className="card center stack">
          <div style={{ fontSize: 70 }}>🏎️</div>
          <h2>أجيبي عن {num(GOAL)} سؤالاً قبل انتهاء الوقت!</h2>
          <p className="muted">كل إجابة صحيحة تُقدّم سيارتكِ، والإجابات المتتالية تعطيكِ نقاطاً إضافية 🔥</p>
          <button className="btn xl" onClick={() => { sfx.start(); setStarted(true); }}>ابدئي السباق 🚦</button>
        </div>
      ) : (
        <div className={`card q-card ${flash === 'bad' ? 'shake' : flash === 'good' ? 'pop' : ''}`}>
          <div className="q-big" style={{ fontSize: 56 }}><RichText text={`${q.expr} = ؟`} /></div>
          <div className="choices">
            {q.choices.map((c) => <button key={c} className="choice" style={{ fontSize: 36 }} onClick={() => pick(c)}>{num(c)}</button>)}
          </div>
        </div>
      )}
    </div>
  );
}

// ================= فقاعات الحروف =================
function Bubbles({ onExit, onReplay }) {
  const { state } = useStore();
  const grade = state.profile.grade || 2;
  const [mode, setMode] = useState(null);
  const [prev, save] = useRecord(`bubbles-${mode || 'ar'}`);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const [round, setRound] = useState(null);
  const [stats, setStats] = useState({ c: 0, w: 0 });
  const pool = useMemo(() => {
    if (mode === 'ar') return AR_LETTERS.map(([l, n]) => ({ show: l, say: `حرف ال${n}`, lang: 'ar-SA' }));
    if (mode === 'en') return EN_LETTERS.map((l) => ({ show: l, say: l, lang: 'en-US' }));
    if (mode === 'num') return Array.from({ length: grade <= 2 ? 21 : 100 }, (_, i) => ({ show: num(i), say: String(i), lang: 'ar-SA' }));
    if (mode === 'arw') return AR_WORDS.map(([w]) => ({ show: w, say: w, lang: 'ar-SA', small: true }));
    if (mode === 'enw') return EN_WORDS.map(([w]) => ({ show: w, say: w, lang: 'en-US', small: true }));
    return [];
  }, [mode, grade]);
  const roundRef = useRef(0);
  const newRound = () => {
    const my = ++roundRef.current;
    setTimeout(() => { if (my === roundRef.current) newRound(); }, 15000); // إذا طارت الفقاعات كلها
    const target = pickOne(pool);
    const items = shuffle([target, ...shuffle(pool.filter((p) => p.show !== target.show)).slice(0, 4)]).map((it, i) => ({
      ...it, id: `${Date.now()}-${i}`, left: 4 + i * 19 + Math.random() * 4, delay: Math.random() * 1.2, dur: 9 + Math.random() * 4, color: COLORS[(i + Math.floor(Math.random() * 7)) % COLORS.length],
    }));
    setRound({ target, items, popped: [] });
    setTimeout(() => speak(target.say, { lang: target.lang, rate: 0.85 }), 250);
  };
  useEffect(() => { if (mode) newRound(); }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { roundRef.current = -1; }, []);
  const finish = () => { roundRef.current = -1; setOver(true); stopSpeaking(); save(score, { subject: mode?.startsWith('en') ? 'english' : mode === 'num' ? 'math' : 'arabic', correct: stats.c, wrong: stats.w }); };
  const [left] = useCountdown(60, !!mode && !over, finish);
  const tap = (it) => {
    if (it.show === round.target.show) {
      sfx.pop(); sfx.good();
      setScore((s) => s + 10); setStats((x) => ({ ...x, c: x.c + 1 }));
      setRound((r) => ({ ...r, popped: [...r.popped, it.id] }));
      setTimeout(newRound, 450);
    } else { sfx.bad(); setStats((x) => ({ ...x, w: x.w + 1 })); setScore((s) => Math.max(0, s - 2)); }
  };
  if (!mode) {
    const modes = [['ar', '🔤 الحروف العربية'], ['num', '🔢 الأرقام'], ['arw', '📖 كلمات عربية'], ['en', '🅰️ English letters'], ['enw', '🔠 English words']];
    return (
      <div>
        <Hud title="🫧 فقاعات الحروف" score={0} onExit={onExit} />
        <div className="card center stack">
          <div style={{ fontSize: 70 }}>🫧</div>
          <h2>سأقول حرفاً أو كلمة، فرقعي الفقاعة الصحيحة!</h2>
          <div className="grid grid-2">{modes.map(([k, l]) => <button key={k} className="btn soft" onClick={() => { sfx.start(); setMode(k); }}>{l}</button>)}</div>
        </div>
      </div>
    );
  }
  if (over) return <EndScreen score={score} best={prev} stars={stats.c >= 15 ? 3 : stats.c >= 9 ? 2 : stats.c >= 4 ? 1 : 0} onReplay={onReplay} onExit={onExit}><p>فرقعتِ {num(stats.c)} فقاعة صحيحة 🫧</p></EndScreen>;
  return (
    <div>
      <Hud title="🫧 فقاعات" score={score} left={left} total={60} onExit={onExit} />
      <div className="row" style={{ justifyContent: 'center', marginBottom: 10 }}>
        <button className="btn soft" onClick={() => round && speak(round.target.say, { lang: round.target.lang, rate: 0.85 })}>🔊 اسمعي مرة أخرى</button>
      </div>
      <div className="bubbles">
        {round?.items.map((it) => (
          <button key={it.id} className={`bubble-item ${round.popped.includes(it.id) ? 'popped' : ''}`}
            style={{ left: `${it.left}%`, bottom: -100, background: it.color, animationDuration: `${it.dur}s`, animationDelay: `${it.delay}s`, fontSize: it.small ? 20 : 38, direction: it.lang === 'en-US' ? 'ltr' : 'rtl' }}
            onClick={() => tap(it)}>{it.show}</button>
        ))}
      </div>
    </div>
  );
}

// ================= لعبة الذاكرة =================
function Memory({ onExit, onReplay }) {
  const { state } = useStore();
  const grade = state.profile.grade || 2;
  const [theme, setTheme] = useState(null);
  const [prev, save] = useRecord(`memory-${theme || 'ar'}`);
  const [cards, setCards] = useState([]);
  const [open, setOpen] = useState([]);
  const [done, setDone] = useState([]);
  const [moves, setMoves] = useState(0);
  const [over, setOver] = useState(false);
  const start = (t) => {
    let pairs;
    if (t === 'ar') pairs = shuffle(AR_WORDS).slice(0, 6).map(([w, e]) => [e, w]);
    else if (t === 'en') pairs = shuffle(EN_WORDS).slice(0, 6).map(([w, e]) => [e, w]);
    else { const seen = new Set(); pairs = []; let g = 0; while (pairs.length < 6 && g++ < 50) { const [ex, a] = quickMath(grade); if (seen.has(a)) continue; seen.add(a); pairs.push([ex, num(a)]); } }
    const cs = shuffle(pairs.flatMap(([a, b], i) => [{ id: `${i}a`, pair: i, face: a, en: t === 'en' && false }, { id: `${i}b`, pair: i, face: b, en: t === 'en' }]));
    setCards(cs); setTheme(t); setOpen([]); setDone([]); setMoves(0);
  };
  const flip = (c) => {
    if (open.length === 2 || open.includes(c.id) || done.includes(c.pair)) return;
    sfx.tap();
    if (c.en) speak(c.face, { lang: 'en-US' });
    const o = [...open, c.id];
    setOpen(o);
    if (o.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = o.map((id) => cards.find((x) => x.id === id));
      if (a.pair === b.pair) {
        setTimeout(() => {
          sfx.good();
          const d = [...done, a.pair]; setDone(d); setOpen([]);
          if (d.length === 6) { setOver(true); const sc = Math.max(10, 200 - (moves + 1 - 6) * 10); save(sc, { subject: theme === 'math' ? 'math' : theme === 'en' ? 'english' : 'arabic', correct: 6 }); }
        }, 450);
      } else setTimeout(() => { sfx.bad(); setOpen([]); }, 900);
    }
  };
  if (!theme) {
    return (
      <div>
        <Hud title="🧠 الذاكرة" score={0} onExit={onExit} />
        <div className="card center stack">
          <div style={{ fontSize: 70 }}>🧠</div>
          <h2>اقلبي البطاقات وطابقي كل صورة مع كلمتها</h2>
          <div className="grid grid-3">
            <button className="btn soft" onClick={() => start('ar')}>📚 عربي</button>
            <button className="btn soft" onClick={() => start('en')}>🔤 English</button>
            <button className="btn soft" onClick={() => start('math')}>🔢 حساب</button>
          </div>
        </div>
      </div>
    );
  }
  if (over) { const sc = Math.max(10, 200 - (moves - 6) * 10); return <EndScreen score={sc} best={prev} stars={moves <= 9 ? 3 : moves <= 13 ? 2 : 1} onReplay={onReplay} onExit={onExit}><p>أنهيتِ اللعبة في {num(moves)} محاولة 👏</p></EndScreen>; }
  return (
    <div>
      <Hud title="🧠 الذاكرة" score={done.length * 10} onExit={onExit} extra={<span className="pill">🔄 {num(moves)}</span>} />
      <div className="mem-grid">
        {cards.map((c) => {
          const shown = open.includes(c.id) || done.includes(c.pair);
          return (
            <button key={c.id} className={`mem-card ${shown ? 'flip' : ''} ${done.includes(c.pair) ? 'done' : ''}`} onClick={() => flip(c)}>
              <div className="in"><div className="f">🌸</div><div className="b" style={{ fontSize: [...c.face].length <= 2 ? 46 : c.face.length > 8 ? 18 : 24, direction: c.en ? 'ltr' : undefined }}><RichText text={c.face} /></div></div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ================= نحلة التهجئة =================
const AR_SPELL = [['باب', '🚪'], ['قلم', '✏️'], ['شمس', '☀️'], ['قمر', '🌙'], ['بيت', '🏠'], ['نخلة', '🌴'], ['سمكة', '🐟'], ['وردة', '🌹'], ['كتاب', '📖'], ['جمل', '🐪'], ['أرنب', '🐇'], ['مسجد', '🕌'], ['تفاحة', '🍎'], ['فراشة', '🦋'], ['نحلة', '🐝'], ['سيارة', '🚗']];
function Spell({ onExit, onReplay }) {
  const [lang, setLang] = useState(null);
  const [prev, save] = useRecord(`spell-${lang || 'ar'}`);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [stats, setStats] = useState({ c: 0, w: 0 });
  const [words] = useState(() => ({ ar: shuffle(AR_SPELL).slice(0, 8), en: shuffle(EN_WORDS).slice(0, 8) }));
  const [picked, setPicked] = useState([]);
  const [status, setStatus] = useState('');
  const list = lang ? words[lang] : [];
  const cur = list[i];
  const tiles = useMemo(() => {
    if (!cur) return [];
    const extra = lang === 'ar' ? shuffle('بتثجحدرسعفقلمنهوي'.split('')).slice(0, 2) : shuffle('abcdefghijklmnoprstuw'.split('')).slice(0, 2);
    return shuffle([...cur[0].split(''), ...extra]).map((t, k) => ({ t, k }));
  }, [cur, lang]);
  useEffect(() => { if (cur) { setPicked([]); setStatus(''); setTimeout(() => speak(cur[0], { lang: lang === 'en' ? 'en-US' : 'ar-SA', rate: 0.8 }), 300); } }, [cur]); // eslint-disable-line react-hooks/exhaustive-deps
  const word = picked.map((k) => tiles.find((x) => x.k === k).t).join('');
  useEffect(() => {
    if (!cur || status) return;
    if (word.length === cur[0].length) {
      if (word === cur[0]) { sfx.good(); setStatus('good'); setScore((s) => s + 20); setStats((x) => ({ ...x, c: x.c + 1 })); }
      else { sfx.bad(); setStatus('bad'); setStats((x) => ({ ...x, w: x.w + 1 })); }
    }
  }, [word]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = () => {
    if (i + 1 >= list.length) { save(score, { subject: lang === 'en' ? 'english' : 'arabic', correct: stats.c, wrong: stats.w }); setI(list.length); return; }
    setI(i + 1);
  };
  if (!lang) {
    return (
      <div>
        <Hud title="🐝 التهجئة" score={0} onExit={onExit} />
        <div className="card center stack">
          <div style={{ fontSize: 70 }}>🐝</div>
          <h2>اسمعي الكلمة وانظري للصورة، ثم كوّنيها من الحروف</h2>
          <div className="grid grid-2"><button className="btn soft" onClick={() => setLang('ar')}>📚 كلمات عربية</button><button className="btn soft" onClick={() => setLang('en')}>🔤 English words</button></div>
        </div>
      </div>
    );
  }
  if (i >= list.length) return <EndScreen score={score} best={prev} stars={stats.c >= 7 ? 3 : stats.c >= 5 ? 2 : stats.c >= 3 ? 1 : 0} onReplay={onReplay} onExit={onExit}><p>تهجّيتِ {num(stats.c)} كلمات صحيحة من {num(list.length)} 🐝</p></EndScreen>;
  return (
    <div>
      <Hud title={`🐝 ${num(i + 1)}/${num(list.length)}`} score={score} onExit={onExit} />
      <div className={`card q-card ${status === 'bad' ? 'shake' : ''}`}>
        <div style={{ fontSize: 96 }}>{cur[1]}</div>
        <button className="btn soft sm" onClick={() => speak(cur[0], { lang: lang === 'en' ? 'en-US' : 'ar-SA', rate: 0.8 })}>🔊 اسمعي الكلمة</button>
        <div className="slot-line" style={{ margin: '14px 0' }}>
          <div className="q-big" style={{ fontSize: 52, minHeight: 70, direction: lang === 'en' ? 'ltr' : 'rtl', fontFamily: lang === 'en' ? 'system-ui, sans-serif' : undefined }}>
            {word || <span style={{ opacity: .3 }}>{'_ '.repeat(cur[0].length)}</span>}
          </div>
        </div>
        <div className="tiles">
          {tiles.map(({ t, k }) => (
            <button key={k} className={`tile ${picked.includes(k) ? 'used' : ''}`} disabled={!!status || picked.includes(k)} onClick={() => { sfx.pop(); setPicked([...picked, k]); }} style={{ fontFamily: lang === 'en' ? 'system-ui, sans-serif' : undefined }}>{t}</button>
          ))}
        </div>
        <div className="row" style={{ justifyContent: 'center' }}>
          {!status && picked.length > 0 && <button className="btn ghost sm" onClick={() => setPicked(picked.slice(0, -1))}>⌫ تراجع</button>}
          {!status && <button className="btn ghost sm" onClick={() => { const nextLetter = cur[0][picked.length]; const t = tiles.find((x) => x.t === nextLetter && !picked.includes(x.k)); if (t) setPicked([...picked, t.k]); setScore((s) => Math.max(0, s - 5)); }}>💡 تلميح</button>}
          {status === 'bad' && <button className="btn warn" onClick={() => { setPicked([]); setStatus(''); }}>🔁 حاولي مجدداً</button>}
          {status && <button className="btn" onClick={next}>{status === 'good' ? 'رائع! التالي ⬅️' : 'التالي ⬅️'}</button>}
        </div>
        {status === 'bad' && <div className="feedback bad"><span className="fi">💡</span><div>الكلمة الصحيحة: <b style={{ direction: lang === 'en' ? 'ltr' : 'rtl', display: 'inline-block' }}>{cur[0]}</b></div></div>}
        {status === 'good' && <div className="feedback good"><span className="fi">🌟</span><div>أحسنتِ! تهجئة صحيحة</div></div>}
      </div>
    </div>
  );
}

// ================= نجمة القراءة =================
function ReadStar({ onExit, onReplay }) {
  const { state } = useStore();
  const grade = state.profile.grade || 2;
  const [lang, setLang] = useState(null);
  const [prev, save] = useRecord(`read-${lang || 'ar'}`);
  const [items] = useState(() => ({ ar: shuffle(READ_BY_GRADE[grade] || READ_BY_GRADE[2]).slice(0, 6), en: shuffle(EN_WORDS).slice(0, 6).map(([w]) => w) }));
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [res, setRes] = useState(null);
  const [listening, setListening] = useState(false);
  const [avail, setAvail] = useState(true);
  const [stats, setStats] = useState({ c: 0, w: 0 });
  const recRef = useRef(null);
  useEffect(() => { speechAvailable().then(setAvail); return () => recRef.current?.cancel(); }, []);
  const list = lang ? items[lang] : [];
  const target = list[i];
  const L = lang === 'en' ? 'en-US' : 'ar-SA';
  const go = () => {
    if (listening) { recRef.current?.stop(); return; }
    setListening(true); setRes(null); sfx.start();
    recRef.current = listen({
      lang: L, maxMs: 9000,
      onFinal: (alts) => {
        setListening(false);
        if (alts === null) { setRes({ err: true }); return; }
        const r = compareSpeech(target, alts || [], L);
        setRes(r);
        if (r.score >= 0.75) { sfx.good(); setScore((s) => s + Math.round(r.score * 30)); setStats((x) => ({ ...x, c: x.c + 1 })); } else { sfx.bad(); setStats((x) => ({ ...x, w: x.w + 1 })); }
      },
    });
  };
  const next = () => { setRes(null); if (i + 1 >= list.length) { save(score, { subject: lang === 'en' ? 'english' : 'arabic', correct: stats.c, wrong: stats.w }); } setI(i + 1); };
  if (!lang) {
    return (
      <div>
        <Hud title="🌟 نجمة القراءة" score={0} onExit={onExit} />
        <div className="card center stack">
          <div style={{ fontSize: 70 }}>🌟</div>
          <h2>اقرئي الكلمات والجمل بصوتكِ، وأنا أستمع وأعطيكِ النجوم!</h2>
          {!avail && <div className="notice">التعرّف على الصوت غير متاح على هذا الجهاز.</div>}
          <div className="grid grid-2"><button className="btn soft" onClick={() => setLang('ar')}>📚 بالعربية</button><button className="btn soft" onClick={() => setLang('en')}>🔤 In English</button></div>
        </div>
      </div>
    );
  }
  if (i >= list.length) return <EndScreen score={score} best={prev} stars={stats.c >= 5 ? 3 : stats.c >= 3 ? 2 : stats.c >= 1 ? 1 : 0} onReplay={onReplay} onExit={onExit} />;
  const words = splitWords(target);
  return (
    <div>
      <Hud title={`🌟 ${num(i + 1)}/${num(list.length)}`} score={score} onExit={onExit} />
      <div className="card q-card stack">
        <div className="q-big" style={{ fontSize: words.length > 3 ? 34 : 50, lineHeight: 1.8, direction: lang === 'en' ? 'ltr' : 'rtl', fontFamily: lang === 'en' ? 'system-ui, sans-serif' : undefined, letterSpacing: 0 }}>
          {words.map((w, k) => <span key={k} className={`w ${res?.status?.[k] === 'ok' ? 'ok' : res?.status?.[k] === 'bad' ? 'bad' : res?.status?.[k] === 'miss' ? 'miss' : ''}`}>{w} </span>)}
        </div>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="speak-btn" onClick={() => speak(target, { lang: L, rate: 0.85 })} aria-label="اسمعي">🔊</button>
          <button className={`mic-btn ${listening ? 'listening' : ''}`} disabled={!avail} onClick={go}>{listening ? '⏹️' : '🎤'}</button>
        </div>
        <div className="status-line">{listening ? 'أستمع إليكِ... 👂' : res?.err ? 'اسمحي باستعمال المايكروفون 🎤' : res ? (res.score >= 0.75 ? `رائع! ${'⭐'.repeat(res.score >= 0.95 ? 3 : 2)}` : 'لنحاول مرة أخرى 💪') : 'اضغطي المايكروفون واقرئي'}</div>
        {res && !res.err && <button className="btn" onClick={next}>التالي ⬅️</button>}
        {!avail && <button className="btn ghost" onClick={next}>تخطّي</button>}
      </div>
    </div>
  );
}

export { fmtDigits };
