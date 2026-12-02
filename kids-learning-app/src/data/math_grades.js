// الرياضيات للصفوف: الأول، الثالث، الرابع، الخامس، السادس (الصف الثاني في math.js)
import { num, getArabicDigits } from '../lib/arabic.js';
import { rnd, pickOne, shuffle, numChoices, mix, L, U, frac, simplify, gcd, lcm, GIRLS } from './helpers.js';
import {
  gCountNext, gBlocksToNum, gCompare, gAddFacts, gSubFacts, gShape2, gShape3, gMeasure, gClock, gMoneyCount,
  gData, gEvenOdd, gSkip, gFraction,
} from './math.js';

const N = num;
/** عدد كبير بفواصل الآلاف */
const NB = (n) => {
  const s = Math.abs(n).toLocaleString('en-US');
  const out = getArabicDigits() ? num(s).replace(/,/g, '٬') : s;
  return n < 0 ? `−${out}` : out;
};
const mcqN = (prompt, ans, extra = {}, spread = 3) => ({ type: 'mcq', prompt, choices: numChoices(ans, { spread, min: extra.min ?? 0 }).map((x) => (extra.fmt || N)(x)), answer: (extra.fmt || N)(ans), choiceStyle: 'big', ...extra });
const inp = (prompt, answer, extra = {}) => ({ type: 'input', prompt, answer, ...extra });
const mcqT = (prompt, answer, wrong, extra = {}) => ({ type: 'mcq', prompt, answer, choices: shuffle([answer, ...[...new Set(wrong)].filter((w) => w !== answer)].slice(0, 4)), choiceStyle: 'big', ...extra });
const EMO = ['🍎', '⭐', '🌸', '🐞', '🎈', '🍪', '🐟', '🦋'];

// ================= الصف الأول =================
const g1Count = () => { const n = rnd(1, 10), e = pickOne(EMO); return inp('كم عدد الصور؟ عُدّي بإصبعكِ 👆', n, { visual: { kind: 'emoji', text: e.repeat(n), size: 40 } }); };
const g1Teen = () => { const n = rnd(11, 20); return inp('كم نقطة في الإطارين؟', n, { visual: { kind: 'emoji', text: `${'🔴'.repeat(10)}\n${'🔵'.repeat(n - 10)}`, size: 30 }, explain: `عشرة و ${N(n - 10)} = ${N(n)}` }); };
const g1More = () => {
  const a = rnd(1, 9); let b = rnd(1, 9); if (b === a) b = a === 9 ? 8 : a + 1;
  const [e1, e2] = shuffle(EMO).slice(0, 2);
  const askMore = Math.random() < 0.5;
  const ans = (askMore ? a > b : a < b) ? e1 : e2;
  return { type: 'mcq', prompt: askMore ? 'أيّ المجموعتين أكثر؟' : 'أيّ المجموعتين أقل؟', visual: { kind: 'emoji', text: `${e1.repeat(a)}\n${e2.repeat(b)}`, size: 32 }, choices: [e1, e2], answer: ans, choiceStyle: 'emoji' };
};
const g1Add10 = () => {
  const a = rnd(0, 6), b = rnd(0, 10 - a), e = pickOne(EMO);
  return inp(`كم المجموع؟`, a + b, { big: `${N(a)} + ${N(b)} = ؟`, visual: { kind: 'emoji', text: `${e.repeat(a)} ➕ ${e.repeat(b)}`, size: 30 } });
};
const g1Sub10 = () => {
  const a = rnd(2, 10), b = rnd(1, a), e = pickOne(['🐦', '🎈', '🦋']);
  return inp(`كان هناك ${N(a)} ${e}، ثم طار ${N(b)}. كم بقي؟`, a - b, { big: `${N(a)} − ${N(b)} = ؟`, visual: { kind: 'emoji', text: e.repeat(a - b) + '🫥'.repeat(b), size: 30 } });
};
const PATS = [['🔴', '🔵'], ['🌸', '🌸', '🍃'], ['⭐', '🌙'], ['🐱', '🐶', '🐭'], ['🟨', '🟩']];
const g1Pattern = () => {
  const p = pickOne(PATS);
  const seq = Array.from({ length: 6 }, (_, i) => p[i % p.length]);
  const next = p[6 % p.length];
  return { type: 'mcq', prompt: 'ما الشكل التالي في النمط؟', visual: { kind: 'emoji', text: `${seq.join('')}❓`, size: 34 }, choices: shuffle([...new Set([...p, '🟣'])]).slice(0, 3).concat([]).filter((v, i, a) => a.indexOf(v) === i), answer: next, choiceStyle: 'emoji' };
};
const g1PatternFix = () => { const q = g1Pattern(); if (!q.choices.includes(q.answer)) q.choices = shuffle([q.answer, ...q.choices.slice(0, 2)]); return q; };
const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'];
const g1Ordinal = () => {
  const row = shuffle(['🐱', '🐶', '🐰', '🐻', '🐸']);
  const i = rnd(0, 4);
  return { type: 'mcq', prompt: `أيّ حيوان في الترتيب ${ORD[i]}؟ (نبدأ العدّ من اليمين ➡️)`, visual: { kind: 'emoji', text: row.join(' '), size: 44 }, choices: shuffle(row).slice(0, 4).includes(row[i]) ? shuffle(row).slice(0, 4) : shuffle([row[i], ...row.filter((x) => x !== row[i]).slice(0, 3)]), answer: row[i], choiceStyle: 'emoji' };
};
const g1OrdinalFix = () => { const q = g1Ordinal(); if (!q.choices.includes(q.answer)) q.choices = shuffle([q.answer, ...q.choices.filter((c) => c !== q.answer).slice(0, 3)]); return q; };

const G1 = [
  U('الأعداد حتى ٢٠', '🔢', 1, [
    L('g1-count', '🖐️', 'العدّ حتى ١٠', [['نعدّ معاً', 'نشير بإصبعنا إلى كل صورة ونعدّ: واحد، اثنان، ثلاثة... آخر عدد نقوله هو عدد الصور.', '🍎🍎🍎 = ٣']], g1Count),
    L('g1-teen', '🔟', 'الأعداد من ١١ إلى ٢٠', [['عشرة وآحاد', 'العدد ١٤ = عشرة و ٤. والعدد ٢٠ = عشرتان.', '١٠ + ٤ = ١٤', { kind: 'tenframe', count: 10 }]], mix(g1Teen, (l) => gCountNext(1))),
    L('g1-more', '⚖️', 'أكثر وأقل', [['نقارن', 'نعدّ كل مجموعة، والعدد الأكبر يعني أكثر.']], g1More),
    L('g1-pattern', '🔁', 'الأنماط', [['ماذا يتكرر؟', 'النمط شيء يتكرر بترتيب ثابت.', '🔴🔵🔴🔵🔴 ← 🔵']], g1PatternFix),
    L('g1-ordinal', '🥇', 'الأعداد الترتيبية', [['الترتيب', 'الأول، الثاني، الثالث، الرابع، الخامس...']], g1OrdinalFix),
  ]),
  U('الجمع والطرح', '➕', 1, [
    L('g1-add10', '➕', 'الجمع حتى ١٠', [['نضمّ المجموعات', 'الجمع يعني أن نضمّ مجموعتين ونعدّ الكل.', '٣ + ٢ = ٥']], g1Add10),
    L('g1-sub10', '➖', 'الطرح حتى ١٠', [['نأخذ منها', 'الطرح يعني أن نأخذ جزءاً ونعدّ الباقي.', '٥ − ٢ = ٣']], g1Sub10),
    L('g1-add20', '🔟', 'الجمع والطرح حتى ٢٠', [['نكمل العشرة', 'نكمل إلى ١٠ ثم نضيف الباقي.', '٨ + ٥ = ٨ + ٢ + ٣ = ١٣']], mix(() => gAddFacts(2), () => gSubFacts(2))),
  ]),
  U('الأعداد حتى ١٠٠', '💯', 2, [
    L('g1-tens', '🧱', 'العشرات والآحاد', [['أعمدة ومكعبات', 'كل عمود فيه ١٠ مكعبات.', '٢ عشرات و ٣ آحاد = ٢٣', { kind: 'blocks', tens: 2, ones: 3 }]], gBlocksToNum),
    L('g1-compare', '🐊', 'مقارنة الأعداد', [['أكبر وأصغر', 'الإشارة > تعني أكبر من، و < تعني أصغر من.', '٧ > ٣']], () => gCompare(1)),
    L('g1-skip', '🦘', 'العدّ القفزي', [['بالعشرات', '١٠، ٢٠، ٣٠، ٤٠...']], () => gSkip(1)),
  ]),
  U('الهندسة والقياس والوقت والنقود', '📐', 2, [
    L('g1-shapes', '🔺', 'الأشكال', [['أشكال حولنا', 'الدائرة ⚪ والمربع ⬜ والمثلث 🔺 والمستطيل ▭']], gShape2),
    L('g1-solids', '🧊', 'المجسّمات', [['مجسّمات', 'المكعب مثل الصندوق، والكرة مثل الكرة.']], gShape3),
    L('g1-measure', '📏', 'المقارنة والقياس', [['أطول وأثقل', 'نقارن الأشياء: أطول، أقصر، أثقل، أخف.']], gMeasure),
    L('g1-clock', '🕐', 'الساعة', [['الساعة تماماً', 'عندما يشير العقرب الطويل إلى ١٢ تكون الساعة تماماً.', 'الثالثة تماماً', { kind: 'clock', h: 3, m: 0 }]], () => gClock(1)),
    L('g1-money', '💰', 'النقود', [['ريالاتي', 'نعدّ الريالات بالترتيب.']], () => gMoneyCount(1)),
  ]),
];

// ================= الصف الثالث =================
const PLACES = ['الآحاد', 'العشرات', 'المئات', 'الألوف'];
const g3Place = () => {
  const n = rnd(1000, 9999);
  const p = rnd(0, 3);
  const d = Math.floor(n / 10 ** p) % 10;
  if (d === 0 || Math.random() < 0.5) return mcqT(`ما الرقم في منزلة ${PLACES[p]} في العدد ${NB(n)}؟`, N(d), [...new Set(String(n).split('').map(Number))].map(N).concat([N((d + 1) % 10), N((d + 5) % 10)]), { choiceStyle: 'big' });
  return mcqT(`ما قيمة الرقم ${N(d)} في العدد ${NB(n)}؟`, NB(d * 10 ** p), [0, 1, 2, 3].filter((x) => x !== p).map((x) => NB(d * 10 ** x)), { explain: `الرقم ${N(d)} في منزلة ${PLACES[p]}` });
};
const g3Compare = () => {
  const a = rnd(1000, 9999); let b = a + pickOne([-1, 1]) * pickOne([1, 10, 100, 1000]);
  if (b < 1000 || b > 9999) b = rnd(1000, 9999);
  const ans = a > b ? '>' : a < b ? '<' : '=';
  return { type: 'mcq', prompt: 'اختاري الإشارة المناسبة:', big: `${NB(a)}  ⬜  ${NB(b)}`, choices: ['>', '<', '='], answer: ans, choiceStyle: 'big', explain: 'نقارن الألوف أولاً، ثم المئات، ثم العشرات، ثم الآحاد.' };
};
const g3Round = () => {
  const to = pickOne([10, 100]);
  let n = rnd(101, 9899);
  if (n % to === 0) n += 3;
  const r = Math.round(n / to) * to;
  return mcqT(`قرّبي ${NB(n)} إلى أقرب ${to === 10 ? 'عشرة' : 'مئة'}:`, NB(r), [NB(Math.floor(n / to) * to === r ? r + to : Math.floor(n / to) * to), NB(n), NB(r + (to === 10 ? 100 : 1000))]);
};
const g3AddSub = () => {
  const add = Math.random() < 0.5;
  if (add) { const a = rnd(100, 899), b = rnd(100, 999 - a); return inp('اجمعي:', a + b, { visual: { kind: 'column', a, b, op: '+' }, hint: 'ابدئي بالآحاد ثم العشرات ثم المئات، ولا تنسي إعادة التجميع' }); }
  const a = rnd(200, 999), b = rnd(100, a - 1);
  return inp('اطرحي:', a - b, { visual: { kind: 'column', a, b, op: '−' }, hint: 'إذا كان الرقم الأعلى أصغر، استلفي من المنزلة التالية' });
};
const g3MultFacts = (lv) => {
  const a = rnd(2, lv >= 2 ? 10 : 6), b = rnd(1, 10);
  return inp('جدول الضرب:', a * b, { big: `${N(a)} × ${N(b)} = ؟`, hint: `${N(a)} × ${N(b)} يعني ${N(b)} مجموعات في كل منها ${N(a)}` });
};
const g3MultProps = () => pickOne([
  () => { const a = rnd(2, 99); return mcqN(`${N(a)} × ١ = ؟`, a, { explain: 'أي عدد × ١ = العدد نفسه' }); },
  () => { const a = rnd(2, 99); return mcqN(`${N(a)} × ٠ = ؟`, 0, { explain: 'أي عدد × ٠ = ٠' }); },
  () => { const a = rnd(2, 9), b = rnd(2, 9); return inp(`خاصية الإبدال: ${N(a)} × ${N(b)} = ${N(b)} × ؟`, a); },
])();
const g3Div = () => {
  const b = rnd(2, 10), q = rnd(1, 10);
  return inp('القسمة:', q, { big: `${N(b * q)} ÷ ${N(b)} = ؟`, hint: `فكّري: ${N(b)} × كم = ${N(b * q)}؟`, explain: `لأن ${N(b)} × ${N(q)} = ${N(b * q)}` });
};
const g3WordMult = () => {
  const name = pickOne(GIRLS);
  return pickOne([
    () => { const a = rnd(3, 9), b = rnd(2, 9); return inp(`اشترت ${name} ${N(a)} علب، في كل علبة ${N(b)} أقلام. كم قلماً اشترت؟ ✏️`, a * b); },
    () => { const b = rnd(2, 9), q = rnd(2, 9); return inp(`وزّعت ${name} ${N(b * q)} تمرة على ${N(b)} أطباق بالتساوي. كم تمرة في كل طبق؟ 🌴`, q); },
  ])();
};
const g3Frac = () => pickOne([
  () => { const d = rnd(2, 8), n = rnd(1, d - 1); return { type: 'mcq', prompt: 'ما الكسر الذي يمثّل الجزء الملوّن؟', visual: { kind: 'fraction', parts: d, shaded: n, kind: d <= 6 ? 'circle' : 'rect' }, choices: shuffle([...new Set([frac(n, d), frac(d - n, d), frac(n, d + 1), frac(Math.max(1, n - 1), d)].filter((f) => f !== frac(0, d)))]), answer: frac(n, d), choiceStyle: 'big' }; },
  () => { const a = rnd(2, 6); let b = rnd(2, 8); if (a === b) b++; const big = a < b ? frac(1, a) : frac(1, b); return { type: 'mcq', prompt: 'أيّ الكسرين أكبر؟', choices: shuffle([frac(1, a), frac(1, b)]), answer: big, choiceStyle: 'big', explain: 'كلما كان المقام أصغر كان الجزء أكبر (القطع أقل عدداً).' }; },
  () => { const k = rnd(2, 4); return { type: 'mcq', prompt: `أكملي: ١/٢ = ؟/${N(2 * k)}`, choices: shuffle([...new Set([k, k + 1, 2 * k, Math.max(1, k - 1)])]).map(N), answer: N(k), choiceStyle: 'big', explain: 'الكسور المتكافئة لها القيمة نفسها.' }; },
])();
const g3Perim = () => pickOne([
  () => { const l = rnd(3, 12), w = rnd(2, 9); return inp(`مستطيل طوله ${N(l)} سم وعرضه ${N(w)} سم. ما محيطه؟`, 2 * (l + w), { explain: `المحيط = مجموع أطوال الأضلاع = ${N(l)} + ${N(w)} + ${N(l)} + ${N(w)}`, visual: { kind: 'shape', shape: 'rectangle' } }); },
  () => { const r = rnd(2, 5), c = rnd(2, 6); return inp('كم وحدة مربعة مساحة الشكل؟', r * c, { visual: { kind: 'array', rows: r, cols: c, emoji: '🟪' }, explain: `المساحة = عدد المربعات = ${N(r)} × ${N(c)}` }); },
])();
const g3Units = () => pickOne([
  () => { const m = rnd(2, 9); return inp(`${N(m)} متر = كم سنتيمتراً؟`, m * 100, { explain: '١ متر = ١٠٠ سنتيمتر' }); },
  () => { const k = rnd(2, 9); return inp(`${N(k)} كيلوجرام = كم جراماً؟`, k * 1000, { explain: '١ كيلوجرام = ١٠٠٠ جرام' }); },
  () => { const l = rnd(2, 9); return inp(`${N(l)} لتر = كم مليلتراً؟`, l * 1000, { explain: '١ لتر = ١٠٠٠ مليلتر' }); },
  () => { const h = rnd(1, 3); return inp(`${N(h)} ساعة = كم دقيقة؟`, h * 60, { explain: '١ ساعة = ٦٠ دقيقة' }); },
])();

const G3 = [
  U('القيمة المنزلية حتى ١٠٠٠٠', '🔢', 1, [
    L('g3-place', '🏠', 'القيمة المنزلية', [['أربع منازل', 'في العدد ٤٣٢١: الآحاد ١، العشرات ٢، المئات ٣، الألوف ٤.', '٤٣٢١ = ٤٠٠٠ + ٣٠٠ + ٢٠ + ١']], g3Place),
    L('g3-compare', '⚖️', 'مقارنة الأعداد وترتيبها', [['نبدأ من اليسار', 'نقارن الأرقام في المنزلة الأكبر أولاً.', '٤٥٢١ > ٤٣٩٩']], g3Compare),
    L('g3-round', '🎯', 'التقريب', [['أقرب عشرة ومئة', 'ننظر إلى الرقم على يمين المنزلة: ٥ أو أكثر نقرّب للأعلى.', '٣٤٧ ← ٣٥٠ (لأقرب عشرة) ← ٣٠٠ (لأقرب مئة)']], g3Round),
  ]),
  U('الجمع والطرح', '➕', 1, [
    L('g3-addsub', '🧮', 'جمع وطرح الأعداد من ثلاثة أرقام', [['خطوة بخطوة', 'نرتب الأعداد عمودياً، ونبدأ بالآحاد، ونعيد التجميع عند الحاجة.', '', { kind: 'column', a: 456, b: 278, op: '+', answer: 734 }]], g3AddSub),
  ]),
  U('الضرب والقسمة', '✖️', 1, [
    L('g3-mult', '✖️', 'جدول الضرب', [['الضرب جمع متكرر', '٤ × ٣ = ٣ + ٣ + ٣ + ٣ = ١٢', '', { kind: 'array', rows: 4, cols: 3, emoji: '🌸' }]], g3MultFacts, { count: 10 }),
    L('g3-multprop', '🧩', 'خصائص الضرب', [['ثلاث خصائص', 'الإبدال: ٣ × ٥ = ٥ × ٣. العنصر المحايد: أي عدد × ١ = نفسه. الصفر: أي عدد × ٠ = ٠.']], g3MultProps),
    L('g3-div', '➗', 'القسمة', [['القسمة والضرب', 'القسمة عكس الضرب: ٢٠ ÷ ٤ = ٥ لأن ٤ × ٥ = ٢٠.']], g3Div, { count: 10 }),
    L('g3-wordmult', '📖', 'مسائل على الضرب والقسمة', [['أقرأ وأفهم', 'كلمة (في كل) غالباً ضرب، و(بالتساوي) غالباً قسمة.']], g3WordMult),
  ]),
  U('الكسور والقياس', '🍕', 2, [
    L('g3-frac', '🍕', 'الكسور', [['البسط والمقام', 'المقام: عدد الأجزاء المتساوية، والبسط: عدد الأجزاء المأخوذة.', '٣/٤ : ٣ أجزاء من ٤', { kind: 'fraction', parts: 4, shaded: 3 }]], g3Frac),
    L('g3-perim', '📐', 'المحيط والمساحة', [['المحيط والمساحة', 'المحيط: طول الحدود حول الشكل. المساحة: عدد المربعات التي تغطيه.']], g3Perim),
    L('g3-units', '⚖️', 'وحدات القياس', [['تحويل الوحدات', '١ م = ١٠٠ سم، ١ كجم = ١٠٠٠ جم، ١ لتر = ١٠٠٠ مل، ١ ساعة = ٦٠ دقيقة.']], g3Units),
    L('g3-time', '⏰', 'الوقت بالدقائق', [['نقرأ الدقائق', 'العقرب الطويل: كل رقم = ٥ دقائق.', '', { kind: 'clock', h: 4, m: 25 }]], () => gClock(3)),
    L('g3-data', '📊', 'تمثيل البيانات', [['نقرأ التمثيل', 'نقرأ قيمة كل عمود ونقارن.']], gData),
  ]),
];

// ================= الصف الرابع =================
const g4Place = () => {
  const n = rnd(100000, 9999999);
  const p = rnd(0, 6);
  const names = ['الآحاد', 'العشرات', 'المئات', 'الآلاف', 'عشرات الآلاف', 'مئات الآلاف', 'الملايين'];
  const d = Math.floor(n / 10 ** p) % 10 || 1;
  const nn = n - (Math.floor(n / 10 ** p) % 10) * 10 ** p + d * 10 ** p;
  return mcqT(`ما قيمة الرقم ${N(d)} في العدد ${NB(nn)}؟`, NB(d * 10 ** p), [p - 1, p + 1, p + 2].filter((x) => x >= 0 && x <= 6).map((x) => NB(d * 10 ** x)), { explain: `الرقم في منزلة ${names[p]}` });
};
const g4Round = () => {
  const to = pickOne([100, 1000]);
  let n = rnd(1001, 98999); if (n % to === 0) n += 7;
  const r = Math.round(n / to) * to;
  return mcqT(`قرّبي ${NB(n)} إلى أقرب ${to === 100 ? 'مئة' : 'ألف'}:`, NB(r), [NB(r === Math.floor(n / to) * to ? r + to : Math.floor(n / to) * to), NB(Math.round(n / 10) * 10), NB(r + to * 10)]);
};
const g4Mult = (lv) => {
  if (lv >= 2 && Math.random() < 0.5) { const a = rnd(11, 49), b = rnd(11, 29); return inp('اضربي:', a * b, { visual: { kind: 'column', a, b, op: '×' }, hint: 'اضربي في الآحاد ثم في العشرات، ثم اجمعي الناتجين' }); }
  const a = rnd(12, 99), b = rnd(2, 9);
  return inp('اضربي:', a * b, { visual: { kind: 'column', a, b, op: '×' } });
};
const g4Div = () => {
  if (Math.random() < 0.6) { const b = rnd(2, 9), q = rnd(12, 99); return inp('اقسمي:', q, { big: `${N(b * q)} ÷ ${N(b)} = ؟`, hint: 'القسمة المطولة: اقسمي ثم اضربي ثم اطرحي ثم أنزلي الرقم التالي' }); }
  const b = rnd(3, 9), q = rnd(5, 30), r = rnd(1, b - 1), a = b * q + r;
  return mcqT(`${N(a)} ÷ ${N(b)} = ؟`, `${N(q)} والباقي ${N(r)}`, [`${N(q)} والباقي ${N(r + 1 < b ? r + 1 : r - 1)}`, `${N(q + 1)} والباقي ${N(r)}`, `${N(q - 1)} والباقي ${N(r)}`], { choiceStyle: 'text' });
};
const g4Frac = () => pickOne([
  () => { const a = rnd(1, 4), b = rnd(a + 1, 6), k = rnd(2, 4); return inp(`أكملي الكسر المكافئ: ${frac(a, b)} = ؟/${b * k}`, a * k, { explain: `نضرب البسط والمقام في ${N(k)}` }); },
  () => { const [a, b] = [rnd(1, 5), rnd(6, 10)]; const k = rnd(2, 4); const [sa, sb] = simplify(a * k, b * k); return { type: 'mcq', prompt: `اكتبي الكسر ${frac(a * k, b * k)} في أبسط صورة:`, choices: shuffle([...new Set([frac(sa, sb), frac(a * k, b), frac(sa + 1, sb), frac(sa, sb + 1)])]), answer: frac(sa, sb), choiceStyle: 'big', explain: 'نقسم البسط والمقام على القاسم المشترك الأكبر.' }; },
  () => { const d = rnd(5, 12); const a = rnd(1, d - 1); let b = rnd(1, d - 1); if (a === b) b = a === 1 ? 2 : a - 1; return { type: 'mcq', prompt: 'أيّ الكسرين أكبر؟', choices: shuffle([frac(a, d), frac(b, d)]), answer: frac(Math.max(a, b), d), choiceStyle: 'big', explain: 'عند تساوي المقامات، الكسر الأكبر بسطه أكبر.' }; },
])();
const g4Dec = () => pickOne([
  () => { const n = rnd(1, 9); return { type: 'mcq', prompt: `اكتبي ${frac(n, 10)} على صورة عدد عشري:`, choices: shuffle([`0.${n}`, `${n}.0`, `0.0${n}`, `${n}.1`].map(N)), answer: N(`0.${n}`), choiceStyle: 'big' }; },
  () => { const n = rnd(11, 99); return { type: 'mcq', prompt: `اكتبي ${frac(n, 100)} على صورة عدد عشري:`, choices: shuffle([`0.${n}`, `${(n / 10).toFixed(1)}`, `0.0${n % 10}`, `${n}.0`].map(N)), answer: N(`0.${n}`), choiceStyle: 'big' }; },
  () => { const a = rnd(1, 99) / 100, b = rnd(1, 99) / 100; if (a === b) return g4Dec(); return { type: 'mcq', prompt: 'أيّ العددين أكبر؟', choices: shuffle([a.toFixed(2), b.toFixed(2)].map(N)), answer: N(Math.max(a, b).toFixed(2)), choiceStyle: 'big', explain: 'نقارن الأجزاء من عشرة أولاً ثم الأجزاء من مئة.' }; },
])();
const g4Angle = () => {
  const t = pickOne(['acute', 'right', 'obtuse', 'straight']);
  const deg = t === 'acute' ? rnd(20, 75) : t === 'right' ? 90 : t === 'obtuse' ? rnd(105, 160) : 180;
  const names = { acute: 'حادّة', right: 'قائمة', obtuse: 'منفرجة', straight: 'مستقيمة' };
  return { type: 'mcq', prompt: 'ما نوع هذه الزاوية؟', visual: { kind: 'angle', deg }, choices: shuffle(Object.values(names)), answer: names[t], choiceStyle: 'text', explain: 'الحادّة أقل من ٩٠°، القائمة = ٩٠°، المنفرجة بين ٩٠° و١٨٠°، المستقيمة = ١٨٠°' };
};
const g4Area = () => {
  const l = rnd(3, 15), w = rnd(2, 12);
  return Math.random() < 0.5
    ? inp(`مستطيل طوله ${N(l)} م وعرضه ${N(w)} م. ما مساحته بالمتر المربع؟`, l * w, { explain: 'المساحة = الطول × العرض' })
    : inp(`مستطيل طوله ${N(l)} م وعرضه ${N(w)} م. ما محيطه؟`, 2 * (l + w), { explain: 'المحيط = ٢ × (الطول + العرض)' });
};
const g4Algebra = () => pickOne([
  () => { const a = rnd(2, 9), x = rnd(2, 12); return inp(`أوجدي العدد المجهول: ؟ × ${N(a)} = ${N(a * x)}`, x); },
  () => { const a = rnd(10, 60), x = rnd(5, 40); return inp(`أوجدي العدد المجهول: ؟ + ${N(a)} = ${N(a + x)}`, x); },
  () => { const s = rnd(2, 9), st = rnd(3, 12); const seq = [0, 1, 2, 3].map((i) => st + i * s); return inp(`ما قاعدة النمط؟ أضيفي كم في كل مرة: ${seq.map(N).join('، ')}`, s); },
])();

const G4 = [
  U('الأعداد الكبيرة', '🔢', 1, [
    L('g4-place', '🏢', 'القيمة المنزلية حتى الملايين', [['المنازل الكبيرة', 'نقسم العدد إلى مجموعات من ثلاثة أرقام: الآحاد، الآلاف، الملايين.', '٢٬٥٣٤٬١٠٠ : مليونان وخمسمئة وأربعة وثلاثون ألفاً ومئة']], g4Place),
    L('g4-round', '🎯', 'التقريب والتقدير', [['أقرب مئة وألف', 'ننظر إلى الرقم على يمين المنزلة المطلوبة.', '٤٬٦٥٠ ← ٥٬٠٠٠ (لأقرب ألف)']], g4Round),
  ]),
  U('الضرب والقسمة', '✖️', 1, [
    L('g4-mult', '✖️', 'الضرب في رقم ورقمين', [['الضرب العمودي', 'نضرب الآحاد ثم العشرات، ونحمل عند الحاجة.', '٢٣ × ٤ = ٩٢']], g4Mult),
    L('g4-div', '➗', 'القسمة على رقم واحد', [['القسمة المطولة', 'نقسم، نضرب، نطرح، ننزل. وما يتبقى أقل من المقسوم عليه هو الباقي.', '٢٩ ÷ ٤ = ٧ والباقي ١']], g4Div),
    L('g4-alg', '🔍', 'الجبر والأنماط', [['العدد المجهول', 'نستعمل العملية العكسية لإيجاد المجهول.', '؟ × ٦ = ٤٢ ← ٤٢ ÷ ٦ = ٧']], g4Algebra),
  ]),
  U('الكسور والأعداد العشرية', '🍕', 2, [
    L('g4-frac', '🍕', 'الكسور المتكافئة وتبسيطها', [['نفس القيمة', 'نضرب أو نقسم البسط والمقام في العدد نفسه.', '٢/٣ = ٤/٦ = ٦/٩']], g4Frac),
    L('g4-dec', '🔟', 'الأعداد العشرية', [['الأجزاء من عشرة ومئة', 'العدد ٠٫٧ = ٧/١٠، والعدد ٠٫٢٥ = ٢٥/١٠٠.']], g4Dec),
  ]),
  U('الهندسة والقياس', '📐', 2, [
    L('g4-angle', '📐', 'الزوايا', [['أنواع الزوايا', 'حادّة أقل من ٩٠°، قائمة ٩٠°، منفرجة أكبر من ٩٠°.', '', { kind: 'angle', deg: 90 }]], g4Angle),
    L('g4-area', '⬛', 'المحيط والمساحة', [['قانونان', 'مساحة المستطيل = الطول × العرض. محيطه = ٢ × (الطول + العرض).']], g4Area),
  ]),
];

// ================= الصف الخامس =================
const dec = (x, p = 2) => Number(x.toFixed(p));
const g5Dec = () => pickOne([
  () => { const a = rnd(10, 999) / 100, b = rnd(10, 999) / 100; const s = dec(a + b); return { type: 'mcq', prompt: 'اجمعي:', big: `${N(a.toFixed(2))} + ${N(b.toFixed(2))} = ؟`, choices: shuffle([...new Set([s, dec(s + 0.1), dec(s - 0.01), dec(s + 1)])].map((x) => N(x.toFixed(2)))), answer: N(s.toFixed(2)), choiceStyle: 'big', hint: 'رتّبي الفاصلة العشرية تحت الفاصلة' }; },
  () => { let a = rnd(100, 999) / 100, b = rnd(10, 99) / 100; if (b > a) [a, b] = [b, a]; const s = dec(a - b); return { type: 'mcq', prompt: 'اطرحي:', big: `${N(a.toFixed(2))} − ${N(b.toFixed(2))} = ؟`, choices: shuffle([...new Set([s, dec(s + 0.1), dec(s + 0.01), dec(Math.abs(s - 1))])].map((x) => N(x.toFixed(2)))), answer: N(s.toFixed(2)), choiceStyle: 'big' }; },
  () => { const a = rnd(11, 999) / 100, m = pickOne([10, 100]); const r = dec(a * m, 2); return { type: 'mcq', prompt: `${N(a.toFixed(2))} × ${N(m)} = ؟`, choices: shuffle([...new Set([r, dec(r / 10), dec(r * 10), dec(a + m)])].map((x) => N(String(x)))), answer: N(String(r)), choiceStyle: 'big', explain: `عند الضرب في ${N(m)} تتحرك الفاصلة ${m === 10 ? 'منزلة واحدة' : 'منزلتين'} إلى اليمين.` }; },
])();
const g5FracAdd = () => {
  const d1 = pickOne([2, 3, 4, 5, 6]), d2 = pickOne([2, 3, 4, 6, 8]);
  const a = rnd(1, d1 - 1), b = rnd(1, d2 - 1);
  const sub = Math.random() < 0.4 && a / d1 > b / d2;
  const D = lcm(d1, d2), A = a * (D / d1) + (sub ? -1 : 1) * b * (D / d2);
  const [sa, sd] = simplify(A, D);
  const ans = frac(sa, sd);
  const wrong = [frac(a + (sub ? -b : b), d1 + d2), frac(sa + 1, sd), frac(sa, sd + 1)].filter((w) => w !== ans && !w.startsWith('0') && !w.includes('-'));
  return { type: 'mcq', prompt: sub ? 'اطرحي (بأبسط صورة):' : 'اجمعي (بأبسط صورة):', big: `${frac(a, d1)} ${sub ? '−' : '+'} ${frac(b, d2)} = ؟`, choices: shuffle([ans, ...new Set(wrong)]).slice(0, 4), answer: ans, choiceStyle: 'big', hint: 'وحّدي المقامات أولاً باستعمال المضاعف المشترك الأصغر', explain: `المقام الموحد ${N(D)}` };
};
const g5Fix = (g) => () => { const q = g(); if (!q.choices.includes(q.answer)) q.choices = shuffle([q.answer, ...q.choices.slice(0, 3)]); return q; };
const g5Mixed = () => {
  const w = rnd(1, 4), d = rnd(2, 6), n = rnd(1, d - 1);
  const imp = frac(w * d + n, d);
  return { type: 'mcq', prompt: `حوّلي العدد الكسري ${N(w)} و ${frac(n, d)} إلى كسر غير فعلي:`, choices: shuffle([...new Set([imp, frac(w + n, d), frac(w * n + d, d), frac(w * d + n, d + 1)])]), answer: imp, choiceStyle: 'big', explain: `(${N(w)} × ${N(d)}) + ${N(n)} = ${N(w * d + n)}` };
};
const g5GcfLcm = () => {
  const a = rnd(2, 12) * pickOne([1, 2, 3]), b = rnd(2, 12) * pickOne([1, 2]);
  return Math.random() < 0.5
    ? inp(`ما القاسم المشترك الأكبر (ق.م.أ) للعددين ${N(a)} و ${N(b)}؟`, gcd(a, b))
    : inp(`ما المضاعف المشترك الأصغر (م.م.أ) للعددين ${N(a % 12 + 2)} و ${N(b % 10 + 2)}؟`, lcm(a % 12 + 2, b % 10 + 2));
};
const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const g5Prime = () => { const n = rnd(2, 60); return { type: 'mcq', prompt: `هل العدد ${N(n)} أوّلي أم غير أوّلي؟`, choices: ['أوّلي', 'غير أوّلي'], answer: isPrime(n) ? 'أوّلي' : 'غير أوّلي', choiceStyle: 'text', explain: 'العدد الأولي له عاملان فقط: ١ والعدد نفسه.' }; };
const g5Ops = () => pickOne([
  () => { const a = rnd(2, 9), b = rnd(2, 9), c = rnd(2, 9); return inp(`احسبي بترتيب العمليات: ${N(a)} + ${N(b)} × ${N(c)}`, a + b * c, { explain: 'نضرب أولاً ثم نجمع' }); },
  () => { const a = rnd(2, 9), b = rnd(2, 9), c = rnd(2, 9); return inp(`احسبي: (${N(a)} + ${N(b)}) × ${N(c)}`, (a + b) * c, { explain: 'نبدأ بما داخل الأقواس' }); },
  () => { const b = rnd(2, 6), c = rnd(2, 6), a = b * c + rnd(1, 30); return inp(`احسبي: ${N(a)} − ${N(b)} × ${N(c)}`, a - b * c, { explain: 'الضرب قبل الطرح' }); },
])();
const g5Volume = () => { const l = rnd(2, 10), w = rnd(2, 8), h = rnd(2, 6); return inp(`متوازي مستطيلات أبعاده ${N(l)} سم و ${N(w)} سم و ${N(h)} سم. ما حجمه بالسنتيمتر المكعب؟`, l * w * h, { visual: { kind: 'shape', shape: 'cube' }, explain: 'الحجم = الطول × العرض × الارتفاع' }); };
const g5Mean = () => { const k = rnd(3, 5); const m = rnd(5, 30); const arr = Array.from({ length: k - 1 }, () => m + rnd(-4, 4)); arr.push(m * k - arr.reduce((a, b) => a + b, 0)); if (arr.some((x) => x < 0)) return g5Mean(); return inp(`ما المتوسط الحسابي للأعداد: ${shuffle(arr).map(N).join('، ')}؟`, m, { explain: 'المتوسط = مجموع القيم ÷ عددها' }); };
const PROB = [
  ['احتمال أن تشرق الشمس غداً:', 'مؤكد', 'مستحيل', 'ممكن'],
  ['احتمال أن يكون في الأسبوع ٩ أيام:', 'مستحيل', 'مؤكد', 'ممكن'],
  ['سحب كرة حمراء من كيس فيه كرات حمراء وزرقاء:', 'ممكن', 'مستحيل', 'مؤكد'],
  ['الحصول على العدد ٧ عند رمي مكعب أرقام (١ إلى ٦):', 'مستحيل', 'ممكن', 'مؤكد'],
  ['الحصول على عدد أقل من ٧ عند رمي مكعب أرقام:', 'مؤكد', 'ممكن', 'مستحيل'],
];
const g5Prob = () => { const [p, a, ...w] = pickOne(PROB); return { type: 'mcq', prompt: p, choices: shuffle([a, ...w]), answer: a, choiceStyle: 'text' }; };

const G5 = [
  U('الأعداد العشرية', '🔟', 1, [
    L('g5-dec', '🔢', 'العمليات على الأعداد العشرية', [['الفاصلة العشرية', 'عند الجمع والطرح نرتب الفاصلة تحت الفاصلة. وعند الضرب في ١٠ نحرك الفاصلة منزلة لليمين.', '٢٫٣٥ × ١٠ = ٢٣٫٥']], g5Dec),
    L('g5-ops', '🧮', 'ترتيب العمليات', [['الأولويات', 'الأقواس أولاً، ثم الضرب والقسمة، ثم الجمع والطرح.', '٣ + ٤ × ٢ = ١١']], g5Ops),
  ]),
  U('نظرية الأعداد والكسور', '🍕', 1, [
    L('g5-prime', '🔑', 'الأعداد الأولية والمركبة', [['عوامل العدد', 'العدد الأولي له عاملان فقط مثل ٢، ٣، ٥، ٧، ١١. والمركب له أكثر من عاملين مثل ٤، ٦، ٩.']], g5Prime),
    L('g5-gcf', '🧩', 'ق.م.أ و م.م.أ', [['القاسم والمضاعف', 'ق.م.أ: أكبر عدد يقسم العددين. م.م.أ: أصغر عدد يقبل القسمة على العددين.', 'ق.م.أ (١٢، ١٨) = ٦ ، م.م.أ (٤، ٦) = ١٢']], g5GcfLcm),
    L('g5-fracadd', '➕', 'جمع الكسور وطرحها', [['توحيد المقامات', 'نوحّد المقامات ثم نجمع البسوط ونبسّط.', '١/٢ + ١/٣ = ٣/٦ + ٢/٦ = ٥/٦']], g5Fix(g5FracAdd)),
    L('g5-mixed', '🔄', 'الأعداد الكسرية', [['كسر غير فعلي', 'نضرب العدد الكلي في المقام ونضيف البسط.', '٢ و ١/٣ = ٧/٣']], g5Mixed),
  ]),
  U('القياس والإحصاء', '📊', 2, [
    L('g5-volume', '🧊', 'الحجم', [['حجم متوازي المستطيلات', 'الحجم = الطول × العرض × الارتفاع، ويُقاس بالوحدات المكعبة.']], g5Volume),
    L('g5-mean', '📊', 'المتوسط الحسابي', [['المتوسط', 'نجمع القيم ونقسم على عددها.', '(٤ + ٦ + ٨) ÷ ٣ = ٦']], g5Mean),
    L('g5-prob', '🎲', 'الاحتمال', [['مؤكد وممكن ومستحيل', 'المؤكد سيحدث حتماً، والمستحيل لا يمكن أن يحدث، والممكن قد يحدث.']], g5Prob),
  ]),
];

// ================= الصف السادس =================
const g6Ratio = () => {
  const k = rnd(2, 6), a = rnd(1, 7), b = rnd(1, 7);
  if (a === b) return g6Ratio();
  const [sa, sb] = simplify(a, b);
  return { type: 'mcq', prompt: `اكتبي النسبة ${N(a * k)} : ${N(b * k)} في أبسط صورة:`, choices: shuffle([...new Set([`${N(sa)} : ${N(sb)}`, `${N(sb)} : ${N(sa)}`, `${N(a * k)} : ${N(b)}`, `${N(sa + 1)} : ${N(sb)}`])]), answer: `${N(sa)} : ${N(sb)}`, choiceStyle: 'big', explain: `نقسم الحدين على ${N(gcd(a * k, b * k))}` };
};
const g6Percent = () => pickOne([
  () => { const p = pickOne([10, 20, 25, 50, 75]), base = pickOne([20, 40, 60, 80, 100, 200]); return inp(`كم يساوي ${N(p)}٪ من ${N(base)}؟`, (p * base) / 100, { explain: `${N(p)}٪ = ${frac(p, 100)}` }); },
  () => { const f = pickOne([[1, 2, 50], [1, 4, 25], [3, 4, 75], [1, 5, 20], [1, 10, 10], [2, 5, 40]]); return { type: 'mcq', prompt: `حوّلي الكسر ${frac(f[0], f[1])} إلى نسبة مئوية:`, choices: shuffle([...new Set([f[2], f[2] + 5, f[2] * 2 > 100 ? f[2] - 10 : f[2] * 2, f[1] * 10])]).map((x) => `${N(x)}٪`), answer: `${N(f[2])}٪`, choiceStyle: 'big' }; },
  () => { const price = pickOne([40, 60, 80, 100, 120, 200]), p = pickOne([10, 25, 50]); return inp(`فستان سعره ${N(price)} ريالاً عليه خصم ${N(p)}٪. كم ريالاً قيمة الخصم؟ 👗`, (price * p) / 100); },
])();
const INT = (n) => (n < 0 ? `(−${N(-n)})` : N(n));
const g6Integers = () => pickOne([
  () => { const a = rnd(-9, 9), b = rnd(-9, 9); const s = a + b; return { type: 'mcq', prompt: 'اجمعي العددين الصحيحين:', big: `${INT(a)} + ${INT(b)} = ؟`, choices: shuffle([...new Set([s, -s, a - b, s + 1])]).map((x) => (x < 0 ? `−${N(-x)}` : N(x))), answer: s < 0 ? `−${N(-s)}` : N(s), choiceStyle: 'big', hint: 'تخيلي خط الأعداد: الموجب نتحرك يميناً والسالب يساراً' }; },
  () => { const a = rnd(-15, 15); let b = rnd(-15, 15); if (a === b) b++; const big = Math.max(a, b); return { type: 'mcq', prompt: 'أيّ العددين أكبر؟', choices: shuffle([a, b]).map((x) => (x < 0 ? `−${N(-x)}` : N(x))), answer: big < 0 ? `−${N(-big)}` : N(big), choiceStyle: 'big', explain: 'العدد الذي على يمين الآخر في خط الأعداد هو الأكبر، و −٢ أكبر من −٥.' }; },
])();
const g6Eq = () => pickOne([
  () => { const x = rnd(2, 30), a = rnd(2, 40); return inp(`حلّي المعادلة: س + ${N(a)} = ${N(x + a)}`, x, { explain: `س = ${N(x + a)} − ${N(a)}` }); },
  () => { const x = rnd(2, 12), a = rnd(2, 9); return inp(`حلّي المعادلة: ${N(a)} س = ${N(a * x)}`, x, { explain: `س = ${N(a * x)} ÷ ${N(a)}` }); },
  () => { const x = rnd(5, 40), a = rnd(2, x - 1); return inp(`حلّي المعادلة: س − ${N(a)} = ${N(x - a)}`, x); },
])();
const g6Exp = () => { const b = rnd(2, 10), e = b <= 3 ? rnd(2, 4) : 2; return inp(`احسبي: ${N(b)}^${N(e)}`, b ** e, { explain: `${N(b)} مضروب في نفسه ${N(e)} مرات` }); };
const g6Area = () => pickOne([
  () => { const b = rnd(2, 12) * 2, h = rnd(2, 12); return inp(`مثلث قاعدته ${N(b)} سم وارتفاعه ${N(h)} سم. ما مساحته؟`, (b * h) / 2, { visual: { kind: 'shape', shape: 'triangle' }, explain: 'مساحة المثلث = ١/٢ × القاعدة × الارتفاع' }); },
  () => { const b = rnd(3, 15), h = rnd(2, 10); return inp(`متوازي أضلاع قاعدته ${N(b)} سم وارتفاعه ${N(h)} سم. ما مساحته؟`, b * h, { visual: { kind: 'shape', shape: 'rhombus' }, explain: 'المساحة = القاعدة × الارتفاع' }); },
])();
const g6Stats = () => {
  const arr = Array.from({ length: 5 }, () => rnd(1, 20));
  const sorted = [...arr].sort((a, b) => a - b);
  return pickOne([
    () => inp(`ما الوسيط للبيانات: ${arr.map(N).join('، ')}؟`, sorted[2], { explain: `نرتب: ${sorted.map(N).join('، ')} ← العدد في الوسط` }),
    () => inp(`ما المدى للبيانات: ${arr.map(N).join('، ')}؟`, sorted[4] - sorted[0], { explain: 'المدى = أكبر قيمة − أصغر قيمة' }),
    () => { const m = rnd(1, 9); const a2 = shuffle([m, m, m, rnd(10, 15), rnd(16, 20)]); return inp(`ما المنوال للبيانات: ${a2.map(N).join('، ')}؟`, m, { explain: 'المنوال هو القيمة الأكثر تكراراً' }); },
  ])();
};
const g6FracMult = () => pickOne([
  () => { const d = pickOne([2, 3, 4, 5]), n = rnd(1, d - 1), w = d * rnd(2, 8); return inp(`كم يساوي ${frac(n, d)} من ${N(w)}؟`, (n * w) / d, { explain: `${N(w)} ÷ ${N(d)} × ${N(n)}` }); },
  () => { const a = rnd(1, 4), b = rnd(a + 1, 6), c = rnd(1, 4), d = rnd(c + 1, 6); const [sn, sd] = simplify(a * c, b * d); const ans = frac(sn, sd); return { type: 'mcq', prompt: 'اضربي (بأبسط صورة):', big: `${frac(a, b)} × ${frac(c, d)} = ؟`, choices: shuffle([...new Set([ans, frac(a + c, b + d), frac(a * d, b * c), frac(sn + 1, sd)])]), answer: ans, choiceStyle: 'big', explain: 'نضرب البسط في البسط والمقام في المقام' }; },
])();

const G6 = [
  U('النسبة والتناسب والنسبة المئوية', '⚖️', 1, [
    L('g6-ratio', '⚖️', 'النسبة', [['مقارنة كميتين', 'النسبة تقارن بين كميتين، ونكتبها في أبسط صورة.', '٦ : ٩ = ٢ : ٣']], g6Ratio),
    L('g6-percent', '💯', 'النسبة المئوية', [['من مئة', 'النسبة المئوية جزء من ١٠٠.', '٢٥٪ من ٨٠ = ٢٠']], g6Percent),
  ]),
  U('الأعداد الصحيحة والجبر', '➖', 1, [
    L('g6-int', '🌡️', 'الأعداد الصحيحة', [['موجبة وسالبة', 'الأعداد السالبة أقل من الصفر مثل درجات الحرارة تحت الصفر.', '−٣ + ٥ = ٢']], g6Integers),
    L('g6-eq', '⚖️', 'المعادلات', [['نوازن الميزان', 'نجد قيمة (س) باستعمال العملية العكسية.', 'س + ٧ = ١٥ ← س = ٨']], g6Eq),
    L('g6-exp', '🚀', 'الأسس', [['الضرب المتكرر', '٢ أس ٣ = ٢ × ٢ × ٢ = ٨']], g6Exp),
  ]),
  U('الكسور والهندسة والإحصاء', '📐', 2, [
    L('g6-fracmult', '🍕', 'ضرب الكسور', [['بسط × بسط', 'نضرب البسطين والمقامين ثم نبسّط.', '٢/٣ × ٣/٤ = ٦/١٢ = ١/٢']], g6FracMult),
    L('g6-area', '🔺', 'مساحة المثلث ومتوازي الأضلاع', [['قانونان', 'مساحة المثلث = ١/٢ × القاعدة × الارتفاع. ومتوازي الأضلاع = القاعدة × الارتفاع.']], g6Area),
    L('g6-stats', '📊', 'الوسيط والمنوال والمدى', [['مقاييس البيانات', 'الوسيط: العدد في الوسط بعد الترتيب. المنوال: الأكثر تكراراً. المدى: الفرق بين الأكبر والأصغر.']], g6Stats),
  ]),
];

const meta = { id: 'math', name: 'الرياضيات', emoji: '🔢', color: 'var(--c-math)', hex: '#8b5cf6' };
export const MATH_GRADES = { 1: { ...meta, units: G1 }, 3: { ...meta, units: G3 }, 4: { ...meta, units: G4 }, 5: { ...meta, units: G5 }, 6: { ...meta, units: G6 } };

/** مولد سريع حسب الصف (للألعاب والمسابقات) */
export function quickMath(grade) {
  const g = Math.max(1, Math.min(6, grade));
  if (g === 1) { const a = rnd(0, 10), b = rnd(0, 10 - a); return Math.random() < 0.6 ? [`${N(a)} + ${N(b)}`, a + b] : [`${N(a + b)} − ${N(b)}`, a]; }
  if (g === 2) { const a = rnd(5, 50), b = rnd(1, 40); return Math.random() < 0.5 ? [`${N(a)} + ${N(b)}`, a + b] : [`${N(a + b)} − ${N(b)}`, a]; }
  if (g === 3) { const a = rnd(2, 10), b = rnd(2, 10); return Math.random() < 0.6 ? [`${N(a)} × ${N(b)}`, a * b] : [`${N(a * b)} ÷ ${N(a)}`, b]; }
  if (g === 4) { const a = rnd(11, 30), b = rnd(2, 9); return Math.random() < 0.5 ? [`${N(a)} × ${N(b)}`, a * b] : [`${N(a * b)} ÷ ${N(b)}`, a]; }
  const a = rnd(2, 12), b = rnd(2, 12), c = rnd(2, 9);
  return pickOne([[`${N(a)} × ${N(b)} + ${N(c)}`, a * b + c], [`${N(a * b)} ÷ ${N(b)} + ${N(c)}`, a + c], [`${N(a)}^2`, a * a], [`(${N(a)} + ${N(b)}) × ${N(c)}`, (a + b) * c]]);
}
export { gEvenOdd, gFraction };
