// مولّدات أسئلة المسابقات (قابلة للاختبار بدون واجهة)
import { num } from '../lib/arabic.js';
import { pickOne, shuffle, numChoices } from '../data/helpers.js';
import { allLessons } from '../data/subjects.js';

// ===== أسئلة القرآن =====
export function quranQuestion(quran, scope) {
  const s = quran[pickOne(scope) - 1];
  const types = ['complete', 'which', 'count'];
  if (s.total >= 4) types.push('next', 'complete');
  const t = pickOne(types);
  if (t === 'count') {
    return { prompt: `كم عدد آيات سورة ${s.name}؟`, choices: numChoices(s.total, { spread: 3, min: 3 }).map(num), answer: num(s.total), style: 'big' };
  }
  if (t === 'which') {
    const a = s.verses.find((v) => v.split(' ').length >= 3 && Math.random() < 0.5) || s.verses[0];
    const others = shuffle(scope.filter((x) => x !== s.id)).slice(0, 3).map((x) => quran[x - 1].name);
    if (others.length < 2) return quranQuestion(quran, scope.length > 1 ? scope : [112, 113, 114, 1]);
    return { prompt: 'من أيّ سورة هذه الآية؟', quote: a, choices: shuffle([s.name, ...others]).map((n) => `سورة ${n}`), answer: `سورة ${s.name}`, style: 'text' };
  }
  if (t === 'next') {
    const i = Math.floor(Math.random() * (s.total - 1));
    const right = s.verses[i + 1];
    const wrong = shuffle(s.verses.filter((_, k) => k !== i + 1 && k !== i)).slice(0, 2);
    return { prompt: 'ما الآية التالية؟', quote: s.verses[i], choices: shuffle([right, ...wrong]), answer: right, style: 'quran' };
  }
  // complete: أكملي الآية
  const cands = s.verses.map((v, k) => [v, k]).filter(([v]) => v.split(' ').length >= 4);
  if (!cands.length) return quranQuestion(quran, scope);
  const [v, k] = pickOne(cands);
  const w = v.split(' ');
  const cut = Math.ceil(w.length / 2);
  const first = w.slice(0, cut).join(' ');
  const rest = w.slice(cut).join(' ');
  const pool = [];
  for (const sid of shuffle(scope)) {
    for (const [ov, ok] of quran[sid - 1].verses.map((x, j) => [x, j])) {
      if (sid === s.id && ok === k) continue;
      const ow = ov.split(' ');
      if (ow.length >= 3) pool.push(ow.slice(Math.ceil(ow.length / 2)).join(' '));
      if (pool.length > 40) break;
    }
  }
  const wrong = shuffle([...new Set(pool.filter((x) => x !== rest))]).slice(0, 2);
  return { prompt: 'أكملي الآية الكريمة:', quote: `${first} ...`, choices: shuffle([rest, ...wrong]), answer: rest, style: 'quran', source: `سورة ${s.name}` };
}

// ===== أسئلة المواد من دروس الصف =====
export function subjectQuestion(grade, cat) {
  const pool = allLessons(grade).filter(({ subject, lesson }) => lesson.practice && (cat === 'mixed' || subject.id === cat || (cat === 'islamic' && subject.id === 'social')));
  for (let tries = 0; tries < 30; tries++) {
    const { lesson } = pickOne(pool.length ? pool : allLessons(grade).filter((x) => x.lesson.practice));
    const q = lesson.practice.gen(Math.min(3, 1 + Math.floor(Math.random() * 3)));
    if (q.type === 'speak' || q.type === 'order') continue;
    if (q.type === 'input') {
      return { prompt: q.prompt, big: q.big, visual: q.visual, choices: numChoices(q.answer, { spread: Math.max(3, Math.round(q.answer * 0.2)), min: 0 }).map(num), answer: num(q.answer), style: 'big' };
    }
    return { prompt: q.prompt, big: q.big, bigLtr: q.bigLtr, visual: q.visual, passage: q.passage, choices: q.choices, answer: q.answer, style: q.choiceStyle === 'emoji' ? 'emoji' : q.choiceStyle === 'en' ? 'en' : (q.choices || []).some((c) => String(c).length > 12) ? 'text' : 'big', listen: q.type === 'listen' ? { target: q.target, lang: q.lang || 'ar-SA' } : null, sayLang: q.sayLang };
  }
  return null;
}

