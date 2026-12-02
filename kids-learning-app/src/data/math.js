// الرياضيات — الصف الثاني الابتدائي (مولدات تمارين تكيّفية + شرح بالصور)
import { num } from '../lib/arabic.js';
import { rnd, pickOne, shuffle, numChoices, bankChoices, mix, GIRLS, ITEMS } from './helpers.js';

const N = num;

// ===== مولدات =====
const gCountNext = (lv) => {
  const max = lv === 1 ? 50 : 99;
  const n = rnd(1, max - 1);
  const after = Math.random() < 0.5;
  const ans = after ? n + 1 : n - 1;
  return { type: 'input', prompt: after ? `ما العدد الذي يأتي بعد ${N(n)}؟` : `ما العدد الذي يأتي قبل ${N(n)}؟`, answer: ans, visual: { kind: 'numberline', from: Math.max(0, n - 3), to: Math.max(0, n - 3) + 6, mark: ans } };
};
const gCountBetween = () => {
  const n = rnd(2, 98);
  return { type: 'input', prompt: `ما العدد الذي يقع بين ${N(n - 1)} و ${N(n + 1)}؟`, answer: n };
};
const gBlocksToNum = (lv) => {
  const t = rnd(1, 9), o = rnd(0, 9);
  return { type: 'input', prompt: 'ما العدد الذي تمثله المكعبات؟', visual: { kind: 'blocks', tens: t, ones: o }, answer: t * 10 + o, hint: `عُدّي الأعمدة (عشرات) ثم المكعبات الصغيرة (آحاد)`, explain: `${N(t)} عشرات و ${N(o)} آحاد = ${N(t * 10 + o)}` };
};
const gPlaceDigit = () => {
  const n = rnd(11, 99);
  const askTens = Math.random() < 0.5;
  const d = askTens ? Math.floor(n / 10) : n % 10;
  return { type: 'mcq', prompt: `في العدد ${N(n)}، ما الرقم الموجود في منزلة ${askTens ? 'العشرات' : 'الآحاد'}؟`, choices: shuffle([...new Set([d, askTens ? n % 10 : Math.floor(n / 10), (d + 1) % 10, (d + 5) % 10])]).map(N), answer: N(d), explain: `منزلة الآحاد على اليمين، ومنزلة العشرات على يسارها.` };
};
const gExpanded = () => {
  const t = rnd(1, 9), o = rnd(1, 9);
  return { type: 'input', prompt: `${N(t * 10)} + ${N(o)} = ؟`, answer: t * 10 + o, explain: `الصيغة الممتدة: ${N(t * 10 + o)} = ${N(t * 10)} + ${N(o)}` };
};
const gEvenOdd = (lv) => {
  const n = rnd(1, lv === 1 ? 20 : 99);
  const even = n % 2 === 0;
  return { type: 'mcq', prompt: `هل العدد ${N(n)} زوجي أم فردي؟`, visual: n <= 20 ? { kind: 'emoji', text: '🧦'.repeat(n), size: 26 } : null, choices: ['زوجي', 'فردي'], answer: even ? 'زوجي' : 'فردي', explain: even ? `${N(n)} زوجي لأن آحاده (${N(n % 10)}) من الأرقام ٠، ٢، ٤، ٦، ٨` : `${N(n)} فردي لأن آحاده (${N(n % 10)}) من الأرقام ١، ٣، ٥، ٧، ٩` };
};
const gCompare = (lv) => {
  const max = lv === 1 ? 50 : lv === 2 ? 99 : 999;
  let a = rnd(1, max), b = rnd(1, max);
  if (Math.random() < 0.15) b = a;
  const ans = a > b ? '>' : a < b ? '<' : '=';
  return { type: 'mcq', prompt: `اختاري الإشارة المناسبة:`, big: `${N(a)}  ⬜  ${N(b)}`, choices: ['>', '<', '='], answer: ans, choiceStyle: 'big', explain: a === b ? 'العددان متساويان' : `${N(Math.max(a, b))} أكبر من ${N(Math.min(a, b))}، وفتحة الإشارة تتجه دائماً نحو العدد الأكبر 🐊` };
};
const gOrder = () => {
  const nums = shuffle([...new Set(Array.from({ length: 6 }, () => rnd(10, 99)))]).slice(0, 4);
  const sorted = [...nums].sort((x, y) => x - y);
  return { type: 'order', prompt: 'رتّبي الأعداد من الأصغر إلى الأكبر:', tiles: shuffle(nums.map(N)), answer: sorted.map(N).join(' '), joiner: ' ' };
};
const gSkip = (lv) => {
  const step = pickOne(lv === 1 ? [2, 5, 10] : [2, 3, 5, 10]);
  const start = step * rnd(0, 5);
  const seq = Array.from({ length: 5 }, (_, i) => start + i * step);
  const hide = rnd(2, 4);
  const shown = seq.map((v, i) => (i === hide ? '؟' : N(v))).join('، ');
  return { type: 'input', prompt: `أكملي النمط (العدّ القفزي بـ ${N(step)}):`, big: shown, answer: seq[hide], explain: `نضيف ${N(step)} في كل مرة.` };
};
const gAddFacts = (lv) => {
  const max = lv === 1 ? 10 : 20;
  const a = rnd(0, Math.min(10, max)), b = rnd(0, max - a);
  return { type: 'input', prompt: 'احسبي:', big: `${N(a)} + ${N(b)} = ؟`, answer: a + b, visual: a + b <= 10 && lv === 1 ? { kind: 'tenframe', count: a + b } : null, hint: 'ابدئي بالعدد الأكبر ثم عُدّي للأمام' };
};
const gDoubles = () => {
  const a = rnd(1, 10);
  const near = Math.random() < 0.5;
  return near
    ? { type: 'input', prompt: 'استعملي الحقائق المتشابهة (المضاعفات) + ١:', big: `${N(a)} + ${N(a + 1)} = ؟`, answer: 2 * a + 1, explain: `${N(a)} + ${N(a)} = ${N(2 * a)}، ثم نضيف ١ = ${N(2 * a + 1)}` }
    : { type: 'input', prompt: 'المضاعفات:', big: `${N(a)} + ${N(a)} = ؟`, answer: 2 * a };
};
const gAdd3 = () => {
  const a = rnd(1, 9), b = rnd(1, 9), c = rnd(1, 9);
  return { type: 'input', prompt: 'اجمعي الأعداد الثلاثة:', big: `${N(a)} + ${N(b)} + ${N(c)} = ؟`, answer: a + b + c, hint: 'ابحثي عن عددين مجموعهما ١٠ وابدئي بهما' };
};
const gCommut = () => {
  const a = rnd(2, 9), b = rnd(2, 9);
  return { type: 'input', prompt: 'خاصية الإبدال: أكملي', big: `${N(a)} + ${N(b)} = ${N(b)} + ؟`, answer: a, explain: 'تغيير ترتيب العددين في الجمع لا يغيّر الناتج.' };
};
const gWordAdd = (lv) => {
  const name = pickOne(GIRLS), it = pickOne(ITEMS);
  const a = rnd(lv === 1 ? 2 : 10, lv === 1 ? 9 : 40), b = rnd(2, lv === 1 ? 9 : 30);
  return { type: 'input', prompt: `كان عدد ${it.n} مع ${name} ${N(a)}، ثم أعطتها أمها ${N(b)}. كم أصبح عدد ${it.n} معها؟ ${it.e}`, answer: a + b, explain: `${N(a)} + ${N(b)} = ${N(a + b)}` };
};
const gSubFacts = (lv) => {
  const max = lv === 1 ? 10 : 20;
  const a = rnd(2, max), b = rnd(0, a);
  return { type: 'input', prompt: 'احسبي:', big: `${N(a)} − ${N(b)} = ؟`, answer: a - b, visual: lv === 1 ? { kind: 'numberline', from: 0, to: Math.max(10, a), jumps: [] } : null, hint: 'عُدّي للخلف على خط الأعداد' };
};
const gFactFamily = () => {
  const a = rnd(2, 9), b = rnd(2, 9), s = a + b;
  const v = rnd(0, 2);
  if (v === 0) return { type: 'input', prompt: 'العدد المفقود:', big: `${N(a)} + ؟ = ${N(s)}`, answer: b, explain: `لأن ${N(s)} − ${N(a)} = ${N(b)}` };
  if (v === 1) return { type: 'input', prompt: 'العدد المفقود:', big: `؟ − ${N(a)} = ${N(b)}`, answer: s };
  return { type: 'mcq', prompt: `أيّ جملة تنتمي إلى عائلة الحقائق: ${N(a)}، ${N(b)}، ${N(s)}؟`, choices: shuffle([`${N(s)} − ${N(b)} = ${N(a)}`, `${N(s)} + ${N(b)} = ${N(s + b)}`, `${N(a)} − ${N(b)} = ${N(Math.abs(a - b))}`]), answer: `${N(s)} − ${N(b)} = ${N(a)}`, choiceStyle: 'text' };
};
const gWordSub = (lv) => {
  const name = pickOne(GIRLS), it = pickOne(ITEMS);
  const a = rnd(lv === 1 ? 6 : 20, lv === 1 ? 18 : 90), b = rnd(1, Math.min(a - 1, lv === 1 ? 9 : 40));
  return { type: 'input', prompt: `كان عدد ${it.n} مع ${name} ${N(a)}، فأهدت صديقتها ${N(b)}. كم بقي معها؟ ${it.e}`, answer: a - b, explain: `${N(a)} − ${N(b)} = ${N(a - b)}` };
};
const gAdd2 = (regroup) => () => {
  let a, b;
  for (;;) {
    a = rnd(11, 79); b = rnd(11, 89 - a + 10);
    const carry = (a % 10) + (b % 10) >= 10;
    if (a + b <= 99 && carry === regroup) break;
  }
  const carry = (a % 10) + (b % 10) >= 10 ? '1 ' : null;
  return { type: 'input', prompt: 'اجمعي:', visual: { kind: 'column', a, b, op: '+' }, answer: a + b, hint: regroup ? 'اجمعي الآحاد أولاً، وإذا زاد المجموع عن ٩ أعيدي التجميع: انقلي عشرة إلى منزلة العشرات' : 'اجمعي الآحاد مع الآحاد، ثم العشرات مع العشرات', explain: regroup ? `${N(a % 10)} + ${N(b % 10)} = ${N((a % 10) + (b % 10))}، نكتب ${N(((a % 10) + (b % 10)) % 10)} ونحمل ١ إلى العشرات` : null, carry };
};
const gSub2 = (regroup) => () => {
  let a, b;
  for (;;) {
    a = rnd(20, 99); b = rnd(10, a - 1);
    const borrow = (a % 10) < (b % 10);
    if (borrow === regroup) break;
  }
  return { type: 'input', prompt: 'اطرحي:', visual: { kind: 'column', a, b, op: '−' }, answer: a - b, hint: regroup ? 'إذا كان رقم الآحاد في الأعلى أصغر، استلفي عشرة من منزلة العشرات' : 'اطرحي الآحاد من الآحاد، ثم العشرات من العشرات', explain: regroup ? `نستلف عشرة: ${N((a % 10) + 10)} − ${N(b % 10)} = ${N((a % 10) + 10 - (b % 10))}` : null };
};
const gRound = () => {
  let n = rnd(11, 98);
  if (n % 10 === 0) n += 1;
  const r = Math.round(n / 10) * 10;
  return { type: 'mcq', prompt: `قرّبي العدد ${N(n)} إلى أقرب عشرة:`, visual: { kind: 'numberline', from: Math.floor(n / 10) * 10, to: Math.floor(n / 10) * 10 + 10, mark: null }, choices: shuffle([...new Set([Math.floor(n / 10) * 10, Math.floor(n / 10) * 10 + 10, n])]).map(N), answer: N(r), explain: n % 10 >= 5 ? `الآحاد ${N(n % 10)} (٥ أو أكثر) فنقرّب للأعلى` : `الآحاد ${N(n % 10)} (أقل من ٥) فنقرّب للأسفل` };
};
const gCheckSub = () => {
  const a = rnd(30, 99), b = rnd(10, a - 5), d = a - b;
  return { type: 'input', prompt: `تحقّقي من الطرح بالجمع: إذا كان ${N(a)} − ${N(b)} = ${N(d)} فإن ${N(d)} + ${N(b)} = ؟`, answer: a, explain: 'الجمع والطرح عمليتان متعاكستان.' };
};
const gMoneyCount = (lv) => {
  const pool = lv === 1 ? [1, 1, 2, 5, 1, 2] : [1, 2, 5, 10, 5, 10, 50];
  const items = Array.from({ length: rnd(2, lv === 1 ? 4 : 5) }, () => pickOne(pool)).sort((x, y) => y - x);
  const total = items.reduce((s, x) => s + x, 0);
  return { type: 'input', prompt: 'كم ريالاً هنا؟', visual: { kind: 'money', items }, answer: total, hint: 'ابدئي بالورقة النقدية الأكبر، ثم أكملي العدّ' };
};
const gHalala = () => {
  const v = rnd(0, 3);
  if (v === 0) return { type: 'mcq', prompt: 'الريال الواحد = كم هللة؟', choices: [N(100), N(10), N(50), N(1000)], answer: N(100), explain: 'الريال = ١٠٠ هللة' };
  const items = shuffle([0.5, 0.25, 0.25, 0.1, 0.1, 0.05].slice(0, rnd(2, 4)));
  const total = Math.round(items.reduce((s, x) => s + x * 100, 0));
  return { type: 'input', prompt: 'كم هللة في المجموع؟', visual: { kind: 'money', items }, answer: total };
};
const gMoneyWord = () => {
  const price = rnd(3, 40), paid = pickOne([10, 20, 50].filter((x) => x > price) || [50]);
  const name = pickOne(GIRLS);
  return { type: 'input', prompt: `اشترت ${name} قصة بـ ${N(price)} ريالاً، ودفعت ${N(paid)} ريالاً. كم ريالاً الباقي؟ 📕`, answer: paid - price };
};
const timeText = (h, m) => {
  const hh = ['', 'الواحدة', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة', 'الحادية عشرة', 'الثانية عشرة'][h];
  if (m === 0) return `${hh} تماماً`;
  if (m === 30) return `${hh} والنصف`;
  if (m === 15) return `${hh} والربع`;
  if (m === 45) return `${['', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة', 'الحادية عشرة', 'الثانية عشرة', 'الواحدة'][h]} إلا ربعاً`;
  return `${N(h)}:${N(String(m).padStart(2, '0'))}`;
};
const gClock = (lv) => {
  const h = rnd(1, 12);
  const m = lv === 1 ? pickOne([0, 30]) : lv === 2 ? pickOne([0, 15, 30, 45]) : pickOne([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  const ans = lv < 3 ? timeText(h, m) : `${N(h)}:${N(String(m).padStart(2, '0'))}`;
  const opts = new Set([ans]);
  while (opts.size < 4) {
    const h2 = rnd(1, 12), m2 = lv === 1 ? pickOne([0, 30]) : lv === 2 ? pickOne([0, 15, 30, 45]) : pickOne([0, 10, 20, 30, 40, 50]);
    opts.add(lv < 3 ? timeText(h2, m2) : `${N(h2)}:${N(String(m2).padStart(2, '0'))}`);
  }
  return { type: 'mcq', prompt: 'كم الساعة؟', visual: { kind: 'clock', h, m }, choices: shuffle([...opts]), answer: ans, choiceStyle: 'text', hint: 'العقرب القصير (الوردي) يدل على الساعة، والطويل (البنفسجي) يدل على الدقائق' };
};
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const gCalendar = () => {
  const v = rnd(0, 2);
  if (v === 0) { const i = rnd(0, 6); return { type: 'mcq', prompt: `ما اليوم الذي يأتي بعد يوم ${DAYS[i]}؟`, choices: bankChoices(DAYS[(i + 1) % 7], DAYS), answer: DAYS[(i + 1) % 7], choiceStyle: 'text' }; }
  if (v === 1) return { type: 'mcq', prompt: 'كم يوماً في الأسبوع؟', choices: [N(5), N(7), N(10), N(12)], answer: N(7) };
  return { type: 'mcq', prompt: 'كم شهراً في السنة؟', choices: [N(7), N(10), N(12), N(30)], answer: N(12) };
};
const SHAPES2D = [
  { s: 'circle', n: 'دائرة', info: 'ليس لها أضلاع ولا رؤوس' },
  { s: 'square', n: 'مربع', info: '٤ أضلاع متساوية و٤ رؤوس' },
  { s: 'rectangle', n: 'مستطيل', info: '٤ أضلاع و٤ رؤوس، كل ضلعين متقابلين متساويان' },
  { s: 'triangle', n: 'مثلث', info: '٣ أضلاع و٣ رؤوس' },
  { s: 'pentagon', n: 'شكل خماسي', info: '٥ أضلاع و٥ رؤوس' },
  { s: 'hexagon', n: 'شكل سداسي', info: '٦ أضلاع و٦ رؤوس' },
];
const SIDES = { circle: 0, square: 4, rectangle: 4, triangle: 3, pentagon: 5, hexagon: 6 };
const gShape2 = () => {
  const sh = pickOne(SHAPES2D);
  if (Math.random() < 0.5) return { type: 'mcq', prompt: 'ما اسم هذا الشكل؟', visual: { kind: 'shape', shape: sh.s }, choices: bankChoices(sh.n, SHAPES2D.map((x) => x.n)), answer: sh.n, choiceStyle: 'text', explain: sh.info };
  return { type: 'input', prompt: 'كم عدد أضلاع هذا الشكل؟', visual: { kind: 'shape', shape: sh.s }, answer: SIDES[sh.s], explain: sh.info };
};
const SHAPES3D = [
  { s: 'cube', n: 'مكعب', ex: 'مثل صندوق الهدايا 🎁', faces: 6 },
  { s: 'sphere', n: 'كرة', ex: 'مثل كرة القدم ⚽', faces: 0 },
  { s: 'cylinder', n: 'أسطوانة', ex: 'مثل علبة العصير 🥫', faces: 2 },
  { s: 'cone', n: 'مخروط', ex: 'مثل قمع الآيس كريم 🍦', faces: 1 },
  { s: 'pyramid', n: 'هرم', ex: 'مثل الأهرامات 🔺', faces: 5 },
];
const gShape3 = () => {
  const sh = pickOne(SHAPES3D);
  return { type: 'mcq', prompt: 'ما اسم هذا المجسّم؟', visual: { kind: 'shape', shape: sh.s }, choices: bankChoices(sh.n, SHAPES3D.map((x) => x.n)), answer: sh.n, choiceStyle: 'text', explain: sh.ex };
};
const FR = [
  { p: 2, s: 1, n: 'نصف' }, { p: 3, s: 1, n: 'ثلث' }, { p: 4, s: 1, n: 'ربع' },
  { p: 4, s: 2, n: 'نصف' }, { p: 4, s: 3, n: 'ثلاثة أرباع' }, { p: 3, s: 2, n: 'ثلثان' },
];
const gFraction = () => {
  const f = pickOne(FR);
  const kind = pickOne(['circle', 'rect']);
  return { type: 'mcq', prompt: 'ما الكسر الذي يمثّل الجزء الملوّن؟', visual: { kind: 'fraction', parts: f.p, shaded: f.s, kind }, choices: shuffle(['نصف', 'ثلث', 'ربع', 'ثلاثة أرباع'].includes(f.n) ? ['نصف', 'ثلث', 'ربع', 'ثلاثة أرباع'] : ['نصف', 'ثلث', 'ثلثان', 'ربع']), answer: f.n, choiceStyle: 'text', explain: `قُسِّم الشكل إلى ${N(f.p)} أجزاء متساوية، ولُوِّن ${N(f.s)} منها.` };
};
const gRuler = () => {
  const len = rnd(2, 10);
  const e = pickOne(['✏️', '🖍️', '🔑', '🐛', '🥕']);
  return { type: 'input', prompt: 'كم سنتيمتراً طول الشيء؟', visual: { kind: 'ruler', length: len, emoji: e }, answer: len, hint: 'ابدئي القياس من الصفر' };
};
const COMPARE_MEASURE = [
  { prompt: 'أيّهما أثقل؟', choices: ['🐘', '🐭'], answer: '🐘' },
  { prompt: 'أيّهما أخف؟', choices: ['🪶', '🧱'], answer: '🪶' },
  { prompt: 'أيّهما أطول؟', choices: ['🦒', '🐇'], answer: '🦒' },
  { prompt: 'أيّهما يتسع لماء أكثر؟', choices: ['🛁', '🥛'], answer: '🛁' },
  { prompt: 'أيّهما أقصر؟', choices: ['🐜', '🌴'], answer: '🐜' },
  { prompt: 'بماذا نقيس طول الطاولة؟', choices: ['بالمتر أو السنتيمتر', 'بالكيلوجرام', 'باللتر'], answer: 'بالمتر أو السنتيمتر', choiceStyle: 'text' },
  { prompt: 'بماذا نقيس كتلة البطيخة؟', choices: ['بالكيلوجرام', 'بالمتر', 'باللتر'], answer: 'بالكيلوجرام', choiceStyle: 'text' },
  { prompt: 'بماذا نقيس سعة قارورة الماء؟', choices: ['باللتر', 'بالسنتيمتر', 'بالكيلوجرام'], answer: 'باللتر', choiceStyle: 'text' },
  { prompt: 'المتر الواحد = كم سنتيمتراً؟', choices: [N(10), N(100), N(1000)], answer: N(100) },
];
const gMeasure = () => { const q = pickOne(COMPARE_MEASURE); return { type: 'mcq', ...q, choices: shuffle(q.choices), choiceStyle: q.choiceStyle || 'emoji' }; };
const gData = () => {
  const cats = shuffle([{ l: '🍎', c: '#ef4444' }, { l: '🍌', c: '#eab308' }, { l: '🍇', c: '#8b5cf6' }, { l: '🍊', c: '#f97316' }]).slice(0, 3);
  const data = cats.map((c) => ({ label: c.l, v: rnd(1, 9), color: c.c }));
  const v = rnd(0, 2);
  const max = data.reduce((a, b) => (b.v > a.v ? b : a));
  if (v === 0 && data.filter((d) => d.v === max.v).length === 1) return { type: 'mcq', prompt: 'أيّ فاكهة اختارها أكبر عدد من الطالبات؟', visual: { kind: 'bars', data }, choices: data.map((d) => d.label), answer: max.label, choiceStyle: 'emoji' };
  if (v === 1) return { type: 'input', prompt: `كم طالبة اختارت ${data[0].label}؟`, visual: { kind: 'bars', data }, answer: data[0].v };
  return { type: 'input', prompt: `كم طالبة اختارت ${data[0].label} و ${data[1].label} معاً؟`, visual: { kind: 'bars', data }, answer: data[0].v + data[1].v };
};
const gHundreds = (lv) => {
  const h = rnd(1, lv === 1 ? 3 : 9), t = rnd(0, 9), o = rnd(0, 9);
  if (Math.random() < 0.5 && h <= 4) return { type: 'input', prompt: 'ما العدد الذي تمثله المكعبات؟', visual: { kind: 'blocks', hundreds: h, tens: t, ones: o, scale: 0.6 }, answer: h * 100 + t * 10 + o };
  return { type: 'input', prompt: `${N(h)} مئات و ${N(t)} عشرات و ${N(o)} آحاد = ؟`, answer: h * 100 + t * 10 + o };
};
const gPlace3 = () => {
  const n = rnd(101, 999);
  const p = pickOne([['المئات', Math.floor(n / 100)], ['العشرات', Math.floor(n / 10) % 10], ['الآحاد', n % 10]]);
  const others = [...new Set([Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10, (p[1] + 1) % 10, (p[1] + 3) % 10])].filter((x) => x !== p[1]).slice(0, 3);
  return { type: 'mcq', prompt: `في العدد ${N(n)}، ما الرقم في منزلة ${p[0]}؟`, choices: shuffle([p[1], ...others]).map(N), answer: N(p[1]) };
};
const gSkip100 = () => {
  const step = pickOne([10, 100, 5]);
  const start = step * rnd(1, 5);
  const seq = Array.from({ length: 5 }, (_, i) => start + i * step);
  const hide = rnd(1, 4);
  return { type: 'input', prompt: `أكملي النمط (بالقفز ${N(step)}):`, big: seq.map((v, i) => (i === hide ? '؟' : N(v))).join('، '), answer: seq[hide] };
};
const EMO = ['🍎', '🌸', '⭐', '🐞', '🍪', '🎈'];
const gMult = (lv) => {
  const g = rnd(2, lv === 1 ? 4 : 5), e = rnd(2, lv === 1 ? 5 : 6), em = pickOne(EMO);
  if (Math.random() < 0.5) return { type: 'input', prompt: `${N(g)} مجموعات، في كل مجموعة ${N(e)}. كم المجموع؟`, visual: { kind: 'groups', groups: g, each: e, emoji: em }, answer: g * e, explain: `جمع متكرر: ${Array(g).fill(N(e)).join(' + ')} = ${N(g * e)}، أي ${N(g)} × ${N(e)} = ${N(g * e)}` };
  return { type: 'input', prompt: 'كم عدد العناصر في المصفوفة؟', visual: { kind: 'array', rows: g, cols: e, emoji: em }, answer: g * e, explain: `${N(g)} صفوف × ${N(e)} أعمدة = ${N(g * e)}` };
};
const gDiv = () => {
  const g = rnd(2, 4), e = rnd(2, 5), em = pickOne(EMO), name = pickOne(GIRLS);
  return { type: 'input', prompt: `وزّعت ${name} ${N(g * e)} ${em} بالتساوي على ${N(g)} صديقات. كم نصيب كل صديقة؟`, visual: { kind: 'groups', groups: g, each: e, emoji: '⬜' }, answer: e, hint: 'وزّعي واحدة واحدة على كل صديقة حتى تنتهي', explain: `${N(g * e)} ÷ ${N(g)} = ${N(e)}` };
};

// ===== الدروس =====
export const MATH = {
  id: 'math', name: 'الرياضيات', emoji: '🔢', color: 'var(--c-math)', hex: '#8b5cf6',
  units: [
    {
      title: 'الأعداد والقيمة المنزلية', emoji: '🧮', sem: 1,
      lessons: [
        { id: 'm-count', title: 'العدّ والأعداد حتى ١٠٠', emoji: '💯', explain: [
          { t: 'نعدّ معاً', text: 'الأعداد تسير بالترتيب: كل عدد يزيد واحداً عن العدد الذي قبله.', ex: '٢٣ ← ٢٤ ← ٢٥ ← ٢٦', visual: { kind: 'numberline', from: 20, to: 30 } },
          { t: 'قبل وبعد وبين', text: 'العدد الذي بعد ٤٥ هو ٤٦ (نضيف ١). والعدد الذي قبل ٤٥ هو ٤٤ (نطرح ١). والعدد بين ٤٤ و ٤٦ هو ٤٥.', ex: '٤٤ ، ٤٥ ، ٤٦' },
        ], practice: { gen: mix(gCountNext, gCountBetween), count: 8 } },
        { id: 'm-place', title: 'الآحاد والعشرات', emoji: '🧱', explain: [
          { t: 'العشرة = عمود', text: 'كل ١٠ مكعبات صغيرة نجمعها في عمود واحد اسمه عشرة. المكعب الصغير اسمه آحاد.', visual: { kind: 'blocks', tens: 3, ones: 4 }, ex: '٣ عشرات و ٤ آحاد = ٣٤' },
          { t: 'منزلة الرقم', text: 'في العدد ٥٨: الرقم ٨ في منزلة الآحاد (اليمين)، والرقم ٥ في منزلة العشرات وقيمته ٥٠.', ex: '٥٨ = ٥٠ + ٨ (الصيغة الممتدة)' },
        ], practice: { gen: mix(gBlocksToNum, gPlaceDigit, gExpanded), count: 8 } },
        { id: 'm-evenodd', title: 'الأعداد الزوجية والفردية', emoji: '🧦', explain: [
          { t: 'أزواج الجوارب', text: 'العدد الزوجي يمكن تقسيمه إلى أزواج بدون أن يبقى شيء. العدد الفردي يبقى منه واحد وحده.', visual: { kind: 'emoji', text: '🧦🧦 🧦🧦 🧦🧦  ←  ٦ زوجي', size: 30 } },
          { t: 'انظري إلى الآحاد', text: 'إذا كان رقم الآحاد ٠ أو ٢ أو ٤ أو ٦ أو ٨ فالعدد زوجي. وإذا كان ١ أو ٣ أو ٥ أو ٧ أو ٩ فالعدد فردي.', ex: '٣٤ زوجي — ٤٧ فردي' },
        ], practice: { gen: gEvenOdd, count: 8 } },
        { id: 'm-compare', title: 'مقارنة الأعداد وترتيبها', emoji: '🐊', explain: [
          { t: 'التمساح الجائع', text: 'فم التمساح يتجه دائماً إلى العدد الأكبر! الإشارة > تعني أكبر من، والإشارة < تعني أصغر من، و = تعني يساوي.', ex: '٥٢ > ٢٥' },
          { t: 'كيف نقارن؟', text: 'نقارن العشرات أولاً، فإذا تساوت نقارن الآحاد.', ex: '٦٣ و ٦٨: العشرات متساوية، و ٨ أكبر من ٣، إذن ٦٨ أكبر' },
        ], practice: { gen: mix(gCompare, gCompare, gOrder), count: 8 } },
        { id: 'm-pattern', title: 'الأنماط والعدّ القفزي', emoji: '🦘', explain: [
          { t: 'نقفز مثل الكنغر', text: 'العدّ القفزي يعني أن نضيف العدد نفسه كل مرة.', ex: 'بالقفز ٥: ٥، ١٠، ١٥، ٢٠، ٢٥', visual: { kind: 'numberline', from: 0, to: 20, step: 5, jumps: [[0, 5], [5, 10], [10, 15], [15, 20]] } },
          { t: 'اكتشفي القاعدة', text: 'لنعرف النمط نسأل: كم نضيف في كل مرة؟', ex: '١٠، ٢٠، ٣٠، ؟ ← نضيف ١٠ ← ٤٠' },
        ], practice: { gen: gSkip, count: 8 } },
      ],
    },
    {
      title: 'الجمع', emoji: '➕', sem: 1,
      lessons: [
        { id: 'm-add20', title: 'حقائق الجمع حتى ٢٠', emoji: '🔟', explain: [
          { t: 'العدّ التصاعدي', text: 'نبدأ بالعدد الأكبر ثم نعدّ للأمام.', ex: '٨ + ٣: نبدأ من ٨ ونعدّ ٩، ١٠، ١١ ← ١١' },
          { t: 'تكوين العشرة', text: 'نكمل العدد إلى ١٠ أولاً لأن الجمع مع ١٠ سهل!', ex: '٩ + ٥ = ٩ + ١ + ٤ = ١٠ + ٤ = ١٤', visual: { kind: 'tenframe', count: 10 } },
          { t: 'المضاعفات', text: 'الجمع المتشابه مثل ٦ + ٦ = ١٢ يساعدنا في حل ٦ + ٧ = ١٣.' },
        ], practice: { gen: mix(gAddFacts, gAddFacts, gDoubles), count: 10 } },
        { id: 'm-add3', title: 'جمع ثلاثة أعداد وخاصية الإبدال', emoji: '🔀', explain: [
          { t: 'خاصية الإبدال', text: 'ترتيب الأعداد في الجمع لا يغيّر الناتج.', ex: '٣ + ٥ = ٥ + ٣ = ٨' },
          { t: 'ثلاثة أعداد', text: 'نبحث عن عددين سهلين نجمعهما أولاً (مثل مجموع ١٠).', ex: '٤ + ٧ + ٦ = (٤ + ٦) + ٧ = ١٠ + ٧ = ١٧' },
        ], practice: { gen: mix(gAdd3, gCommut), count: 8 } },
        { id: 'm-addword', title: 'مسائل لفظية على الجمع', emoji: '📖', explain: [
          { t: 'خطوات الحل', text: '١) أقرأ المسألة جيداً. ٢) أحدد المعطيات والمطلوب. ٣) كلمات مثل: أعطتها، أصبح، المجموع، معاً تعني الجمع. ٤) أحل وأتحقق.' },
        ], practice: { gen: gWordAdd, count: 6 } },
      ],
    },
    {
      title: 'الطرح', emoji: '➖', sem: 1,
      lessons: [
        { id: 'm-sub20', title: 'حقائق الطرح حتى ٢٠', emoji: '⬅️', explain: [
          { t: 'العدّ التنازلي', text: 'في الطرح نعدّ للخلف على خط الأعداد.', ex: '١٢ − ٣: ١١، ١٠، ٩ ← ٩', visual: { kind: 'numberline', from: 5, to: 15, jumps: [[12, 11], [11, 10], [10, 9]] } },
          { t: 'الطرح بالجمع', text: 'لحل ١٥ − ٨ نسأل: ٨ + كم = ١٥؟ الجواب ٧.' },
        ], practice: { gen: mix(gSubFacts, gWordSub), count: 10 } },
        { id: 'm-factfam', title: 'الحقائق المترابطة', emoji: '👨‍👩‍👧', explain: [
          { t: 'عائلة الحقائق', text: 'الأعداد ٣ و ٥ و ٨ عائلة واحدة: ٣ + ٥ = ٨، ٥ + ٣ = ٨، ٨ − ٣ = ٥، ٨ − ٥ = ٣.' },
          { t: 'العدد المفقود', text: 'لإيجاد العدد المفقود في ٧ + ؟ = ١٢ نطرح: ١٢ − ٧ = ٥.' },
        ], practice: { gen: gFactFamily, count: 8 } },
      ],
    },
    {
      title: 'جمع الأعداد المكوّنة من رقمين', emoji: '🧮', sem: 1,
      lessons: [
        { id: 'm-add2', title: 'الجمع دون إعادة تجميع', emoji: '📝', explain: [
          { t: 'نرتّب عمودياً', text: 'نكتب الآحاد تحت الآحاد والعشرات تحت العشرات، ثم نجمع الآحاد أولاً ثم العشرات.', visual: { kind: 'column', a: 34, b: 25, op: '+', answer: 59 } },
        ], practice: { gen: gAdd2(false), count: 8 } },
        { id: 'm-add2r', title: 'الجمع مع إعادة التجميع', emoji: '🔁', explain: [
          { t: 'عندما تزيد الآحاد عن ٩', text: 'إذا كان مجموع الآحاد ١٠ أو أكثر، نكتب الآحاد ونحمل العشرة إلى منزلة العشرات.', visual: { kind: 'column', a: 38, b: 25, op: '+', answer: 63, carry: '1 ' }, ex: '٨ + ٥ = ١٣ ← نكتب ٣ ونحمل ١' },
          { t: 'بالمكعبات', text: '١٣ مكعباً صغيراً = عمود عشرة + ٣ مكعبات. نستبدل كل ١٠ آحاد بعشرة واحدة.', visual: { kind: 'blocks', tens: 1, ones: 3 } },
        ], practice: { gen: gAdd2(true), count: 8 } },
        { id: 'm-round', title: 'التقريب والتقدير', emoji: '🎯', explain: [
          { t: 'أقرب عشرة', text: 'ننظر إلى رقم الآحاد: إذا كان ٥ أو أكثر نقرّب للأعلى، وإذا كان أقل من ٥ نقرّب للأسفل.', ex: '٤٧ ← ٥٠ ، ٤٣ ← ٤٠', visual: { kind: 'numberline', from: 40, to: 50, mark: 47 } },
        ], practice: { gen: gRound, count: 8 } },
      ],
    },
    {
      title: 'طرح الأعداد المكوّنة من رقمين', emoji: '📉', sem: 1,
      lessons: [
        { id: 'm-sub2', title: 'الطرح دون إعادة تجميع', emoji: '📝', explain: [
          { t: 'نطرح بالترتيب', text: 'نطرح الآحاد من الآحاد، ثم العشرات من العشرات.', visual: { kind: 'column', a: 68, b: 23, op: '−', answer: 45 } },
        ], practice: { gen: gSub2(false), count: 8 } },
        { id: 'm-sub2r', title: 'الطرح مع إعادة التجميع', emoji: '🔁', explain: [
          { t: 'نستلف عشرة', text: 'إذا كان رقم الآحاد في الأعلى أصغر من الأسفل، نأخذ عشرة من منزلة العشرات ونحولها إلى ١٠ آحاد.', visual: { kind: 'column', a: 52, b: 17, op: '−', answer: 35 }, ex: '٢ لا يكفي لطرح ٧ ← نستلف: ١٢ − ٧ = ٥، ثم ٤ − ١ = ٣ ← ٣٥' },
        ], practice: { gen: gSub2(true), count: 8 } },
        { id: 'm-check', title: 'التحقق من الطرح بالجمع', emoji: '✅', explain: [
          { t: 'عمليتان متعاكستان', text: 'نتحقق من ناتج الطرح بجمع الناتج مع العدد المطروح، فيجب أن نحصل على العدد الأول.', ex: '٧٥ − ٢٨ = ٤٧ ← ٤٧ + ٢٨ = ٧٥ ✓' },
        ], practice: { gen: mix(gCheckSub, gWordSub), count: 8 } },
      ],
    },
    {
      title: 'النقود', emoji: '💰', sem: 2,
      lessons: [
        { id: 'm-money', title: 'الريال والعدّ بالنقود', emoji: '💵', explain: [
          { t: 'عملتنا: الريال السعودي', text: 'لدينا أوراق نقدية: ٥، ١٠، ٥٠، ١٠٠، ٥٠٠ ريال، وعملات معدنية: ١ و ٢ ريال.', visual: { kind: 'money', items: [10, 5, 2, 1] } },
          { t: 'نعدّ النقود', text: 'نبدأ بالأكبر ثم نضيف: ١٠ ← ١٥ ← ١٧ ← ١٨ ريالاً.' },
        ], practice: { gen: mix(gMoneyCount, gMoneyWord), count: 8 } },
        { id: 'm-halala', title: 'الهللة', emoji: '🪙', explain: [
          { t: 'الريال = ١٠٠ هللة', text: 'الهللة جزء صغير من الريال. عندنا عملات: ٥ و ١٠ و ٢٥ و ٥٠ هللة.', visual: { kind: 'money', items: [0.5, 0.25, 0.1, 0.05] }, ex: '٥٠ هللة + ٥٠ هللة = ريال واحد' },
        ], practice: { gen: gHalala, count: 6 } },
      ],
    },
    {
      title: 'الوقت', emoji: '⏰', sem: 2,
      lessons: [
        { id: 'm-time', title: 'قراءة الساعة', emoji: '🕒', explain: [
          { t: 'عقربان', text: 'العقرب القصير يدل على الساعة، والعقرب الطويل يدل على الدقائق. عندما يشير الطويل إلى ١٢ تكون الساعة تماماً.', visual: { kind: 'clock', h: 3, m: 0 }, ex: 'الثالثة تماماً' },
          { t: 'النصف والربع', text: 'عندما يشير الطويل إلى ٦ يكون الوقت والنصف، وإلى ٣ والربع، وإلى ٩ إلا ربعاً.', visual: { kind: 'clock', h: 7, m: 30 }, ex: 'السابعة والنصف' },
        ], practice: { gen: gClock, count: 8 } },
        { id: 'm-calendar', title: 'الأيام والتقويم', emoji: '📅', explain: [
          { t: 'أيام الأسبوع', text: 'الأسبوع ٧ أيام: الأحد، الاثنين، الثلاثاء، الأربعاء، الخميس، الجمعة، السبت. والسنة ١٢ شهراً.' },
        ], practice: { gen: gCalendar, count: 6 } },
      ],
    },
    {
      title: 'الهندسة والكسور', emoji: '🔷', sem: 2,
      lessons: [
        { id: 'm-shapes2d', title: 'الأشكال المستوية', emoji: '🔺', explain: [
          { t: 'أضلاع ورؤوس', text: 'الضلع خط مستقيم، والرأس نقطة التقاء ضلعين. المثلث له ٣ أضلاع و٣ رؤوس، والمربع ٤.', visual: { kind: 'shape', shape: 'triangle' } },
        ], practice: { gen: gShape2, count: 8 } },
        { id: 'm-shapes3d', title: 'المجسّمات', emoji: '🧊', explain: [
          { t: 'أشكال لها حجم', text: 'المكعب مثل صندوق، والكرة مثل الكرة، والأسطوانة مثل العلبة، والمخروط مثل قمع الآيس كريم.', visual: { kind: 'shape', shape: 'cube' } },
        ], practice: { gen: gShape3, count: 6 } },
        { id: 'm-fractions', title: 'الكسور: نصف وثلث وربع', emoji: '🍕', explain: [
          { t: 'أجزاء متساوية', text: 'عندما نقسم الشيء إلى جزأين متساويين، كل جزء نصف. إلى ٣ أجزاء: ثلث. إلى ٤: ربع.', visual: { kind: 'fraction', parts: 4, shaded: 1 }, ex: 'جزء واحد من ٤ = ربع' },
        ], practice: { gen: gFraction, count: 8 } },
      ],
    },
    {
      title: 'القياس والبيانات', emoji: '📏', sem: 2,
      lessons: [
        { id: 'm-length', title: 'الطول بالسنتيمتر', emoji: '📏', explain: [
          { t: 'نقيس بالمسطرة', text: 'نضع بداية الشيء عند الصفر، ثم نقرأ الرقم عند نهايته.', visual: { kind: 'ruler', length: 6, emoji: '✏️' }, ex: 'طول القلم ٦ سم' },
        ], practice: { gen: gRuler, count: 6 } },
        { id: 'm-measure', title: 'الكتلة والسعة', emoji: '⚖️', explain: [
          { t: 'ماذا نقيس؟', text: 'الطول بالمتر والسنتيمتر، والكتلة (الثقل) بالكيلوجرام، والسعة (كم يتسع من سائل) باللتر.' },
        ], practice: { gen: gMeasure, count: 6 } },
        { id: 'm-data', title: 'قراءة التمثيل بالأعمدة', emoji: '📊', explain: [
          { t: 'الأعمدة تحكي', text: 'كلما كان العمود أطول كان العدد أكبر. نقرأ الرقم أعلى كل عمود.', visual: { kind: 'bars', data: [{ label: '🍎', v: 5, color: '#ef4444' }, { label: '🍌', v: 3, color: '#eab308' }, { label: '🍇', v: 7, color: '#8b5cf6' }] } },
        ], practice: { gen: gData, count: 6 } },
      ],
    },
    {
      title: 'الأعداد حتى ١٠٠٠', emoji: '🔢', sem: 2,
      lessons: [
        { id: 'm-hundreds', title: 'المئات', emoji: '💯', explain: [
          { t: 'لوحة المئة', text: '١٠ عشرات = مئة واحدة. العدد ٢٤٣ = ٢ مئات و ٤ عشرات و ٣ آحاد.', visual: { kind: 'blocks', hundreds: 2, tens: 4, ones: 3, scale: 0.6 } },
        ], practice: { gen: mix(gHundreds, gPlace3, gSkip100), count: 8 } },
        { id: 'm-compare3', title: 'مقارنة الأعداد الكبيرة', emoji: '⚖️', explain: [
          { t: 'نبدأ بالمئات', text: 'نقارن المئات أولاً، ثم العشرات، ثم الآحاد.', ex: '٤٥٢ < ٥٢٤ لأن ٤ مئات أقل من ٥ مئات' },
        ], practice: { gen: () => gCompare(3), count: 8 } },
      ],
    },
    {
      title: 'الضرب والقسمة', emoji: '✖️', sem: 2,
      lessons: [
        { id: 'm-mult', title: 'الضرب جمع متكرر', emoji: '🍎', explain: [
          { t: 'مجموعات متساوية', text: '٣ مجموعات في كل منها ٤ = ٤ + ٤ + ٤ = ١٢، ونكتبها ٣ × ٤ = ١٢.', visual: { kind: 'groups', groups: 3, each: 4, emoji: '🍎' } },
          { t: 'المصفوفة', text: 'ترتيب الأشياء في صفوف وأعمدة يساعدنا على الضرب.', visual: { kind: 'array', rows: 2, cols: 5, emoji: '🌸' }, ex: '٢ × ٥ = ١٠' },
        ], practice: { gen: gMult, count: 8 } },
        { id: 'm-div', title: 'القسمة: التوزيع بالتساوي', emoji: '🍬', explain: [
          { t: 'نوزّع بعدل', text: 'القسمة توزيع الأشياء بالتساوي. ١٢ حلوى على ٣ صديقات = ٤ لكل واحدة.', ex: '١٢ ÷ ٣ = ٤' },
        ], practice: { gen: gDiv, count: 6 } },
      ],
    },
  ],
};

export { gCountNext, gCountBetween, gBlocksToNum, gPlaceDigit, gExpanded, gEvenOdd, gCompare, gOrder, gSkip, gAddFacts, gDoubles, gAdd3, gWordAdd, gSubFacts, gFactFamily, gWordSub, gAdd2, gSub2, gRound, gMoneyCount, gClock, gCalendar, gShape2, gShape3, gFraction, gRuler, gMeasure, gData, gHundreds, gMult, gDiv };
