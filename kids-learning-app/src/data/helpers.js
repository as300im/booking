// أدوات مشتركة لتوليد الأسئلة
export const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function uniq(arr) { return [...new Set(arr)]; }

/** خيارات رقمية قريبة من الإجابة */
export function numChoices(answer, { spread = 3, count = 4, min = 0 } = {}) {
  const set = new Set([answer]);
  let guard = 0;
  while (set.size < count && guard++ < 100) {
    const d = rnd(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    const v = answer + d;
    if (v >= min) set.add(v);
  }
  return shuffle([...set]);
}

/** خيارات من بنك، مع ضمان وجود الإجابة */
export function bankChoices(answer, pool, count = 4) {
  const others = shuffle(pool.filter((x) => x !== answer)).slice(0, count - 1);
  return shuffle([answer, ...others]);
}

/** سؤال اختيار من متعدد من بنك ثابت؛ يُخلط ترتيب الخيارات */
export function fromBank(bank) {
  return () => {
    const q = pickOne(bank);
    return { type: 'mcq', ...q, choices: q.choices ? shuffle(q.choices) : q.choices };
  };
}

/** مولّد يدمج عدة مولدات */
export function mix(...gens) {
  return (level) => pickOne(gens)(level);
}

export const GIRLS = ['سارة', 'نورة', 'ريم', 'لمى', 'جود', 'رهف', 'مريم', 'لينا', 'هيا', 'دانة'];
export const ITEMS = [
  { n: 'البالونات', e: '🎈' },
  { n: 'الأقلام', e: '🖍️' },
  { n: 'الكتب', e: '📚' },
  { n: 'الوردات', e: '🌸' },
  { n: 'التمرات', e: '🌴' },
  { n: 'الكعكات', e: '🍪' },
  { n: 'النجوم', e: '⭐' },
  { n: 'التفاحات', e: '🍎' },
];

// ===== أدوات كتابة المحتوى المختصرة =====
/**
 * سؤال من بنك مختصر: [السؤال، الإجابة الصحيحة، ...خيارات خاطئة]
 * أو كائن سؤال كامل { prompt, answer, choices, visual }
 */
export function bankGen(items) {
  return () => {
    const it = pickOne(items);
    if (!Array.isArray(it)) return { type: 'mcq', choiceStyle: 'text', ...it, choices: it.choices ? shuffle(it.choices) : it.choices };
    const [prompt, answer, ...wrong] = it;
    const choices = shuffle([answer, ...wrong]);
    const long = choices.some((c) => String(c).length > 4);
    return { type: 'mcq', prompt, answer, choices, choiceStyle: long ? 'text' : 'big' };
  };
}

/** درس مختصر: الشرح نص أو [عنوان، نص، مثال]، والتمرين بنك أو دالة */
export function L(id, emoji, title, explain = [], practice = null, extra = {}) {
  const ex = (Array.isArray(explain) ? explain : [explain]).map((e) => (typeof e === 'string' ? { t: title, text: e } : Array.isArray(e) ? { t: e[0], text: e[1], ex: e[2], visual: e[3] } : e));
  let pr;
  if (Array.isArray(practice)) pr = { gen: bankGen(practice), count: Math.min(extra.count || 8, practice.length) };
  else if (typeof practice === 'function') pr = { gen: practice, count: extra.count || 8 };
  return { id, emoji, title, explain: ex, practice: pr, ...extra };
}

export const U = (title, emoji, sem, lessons) => ({ title, emoji, sem, lessons });

export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a, b) => (a * b) / gcd(a, b);
/** نص الكسر a/b (يُعرض مكدّساً في الواجهة) */
export const frac = (a, b) => `${a}/${b}`;
export function simplify(a, b) { const g = gcd(a, b); return [a / g, b / g]; }
