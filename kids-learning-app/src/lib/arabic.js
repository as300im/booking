// أدوات اللغة العربية: تطبيع النص، المقارنة بين الكلمات، ومحاذاة التلاوة

const DIACRITICS = /[ؐ-ًؚ-ٟۖ-ۭ࣓-ࣿ]/g;
const TATWEEL = /ـ/g;

/** إزالة التشكيل فقط (للعرض أو للمقارنة) */
export function stripTashkeel(s = '') {
  return s.replace(/ٰ/g, '').replace(DIACRITICS, '').replace(TATWEEL, '');
}

/**
 * تطبيع قوي للمقارنة: يحذف التشكيل وعلامات الضبط القرآنية،
 * ويوحّد الألفات والياء والتاء المربوطة والهمزات.
 * @param {string} s
 * @param {boolean} daggerAsAlef الألف الخنجرية (ٰ) تتحول إلى ألف بدل الحذف
 */
export function normalizeArabic(s = '', daggerAsAlef = false) {
  let t = s;
  t = t.replace(/ٰ/g, daggerAsAlef ? 'ا' : '');
  t = t.replace(DIACRITICS, '').replace(TATWEEL, '');
  t = t.replace(/[ٱآأإٲٳ]/g, 'ا'); // ٱ آ أ إ
  t = t.replace(/[ىئی]/g, 'ي'); // ى ئ ی
  t = t.replace(/ؤ/g, 'و'); // ؤ
  t = t.replace(/ة/g, 'ه'); // ة
  t = t.replace(/ء/g, ''); // ء
  t = t.replace(/[^؀-ۿ\s]/g, ' ');
  t = t.replace(/[،؛؟۔]/g, ' ');
  return t.replace(/\s+/g, ' ').trim();
}

export function splitWords(s = '') {
  return s.split(/\s+/).filter(Boolean);
}

/** مسافة ليفنشتاين */
export function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = new Array(n + 1);
  let cur = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[n];
}

export function similarity(a, b) {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  // تجاهل "ال" في البداية عند المقارنة الضعيفة: الطفل قد يصل الكلمة بما قبلها
  const d = levenshtein(a, b);
  return 1 - d / Math.max(a.length, b.length);
}

/** أشكال متوقعة للكلمة الواحدة (لتحمّل اختلاف الرسم العثماني عن الإملائي) */
function variantsOf(word) {
  const v1 = normalizeArabic(word, false).replace(/\s/g, '');
  const v2 = normalizeArabic(word, true).replace(/\s/g, '');
  const set = new Set([v1, v2]);
  // "يا أيها" في الرسم العثماني كلمة واحدة
  for (const v of [...set]) {
    if (v.startsWith('يا') && v.length > 4) set.add(v.replace(/^يا+/, 'يا'));
  }
  return [...set].filter(Boolean);
}

function wordSim(expectedVariants, heard) {
  let best = 0;
  for (const v of expectedVariants) {
    best = Math.max(best, similarity(v, heard));
    // تحمّل إسقاط أو زيادة "و" أو "ف" في أول الكلمة
    if (/^[وف]/.test(v) && !/^[وف]/.test(heard)) best = Math.max(best, similarity(v.slice(1), heard) - 0.12);
  }
  return best;
}

function threshold(len) {
  if (len <= 2) return 0.5;
  if (len <= 3) return 0.7;
  return 0.7;
}

/**
 * محاذاة كلمات النص المتوقع مع ما سمعه المُعرِّف الصوتي.
 * تُرجع حالة كل كلمة: ok | bad | miss
 * @param {string[]} expectedWords الكلمات المعروضة (بالتشكيل)
 * @param {string} heardText النص المسموع
 * @param {{partial?: boolean}} opts في الوضع الجزئي لا نعتبر الكلمات الأخيرة ناقصة
 */
export function alignRecitation(expectedWords, heardText, opts = {}) {
  const E = expectedWords.map(variantsOf);
  const R = splitWords(normalizeArabic(heardText, false));
  const n = E.length, m = R.length;
  const INF = 1e9;
  // dp[i][j] أقل تكلفة لمحاذاة أول i كلمة متوقعة مع أول j كلمة مسموعة
  const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(INF));
  const bt = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  dp[0][0] = 0;
  const DEL = 1; // كلمة متوقعة لم تُقرأ
  const INS = 0.45; // كلمة زائدة مسموعة
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const base = dp[i][j];
      if (base >= INF) continue;
      if (i < n) {
        const c = base + DEL;
        if (c < dp[i + 1][j]) { dp[i + 1][j] = c; bt[i + 1][j] = { op: 'del', pi: i, pj: j }; }
      }
      if (j < m) {
        const c = base + INS;
        if (c < dp[i][j + 1]) { dp[i][j + 1] = c; bt[i][j + 1] = { op: 'ins', pi: i, pj: j }; }
      }
      if (i < n && j < m) {
        const s = wordSim(E[i], R[j]);
        const c = base + (1 - s);
        if (c < dp[i + 1][j + 1]) { dp[i + 1][j + 1] = c; bt[i + 1][j + 1] = { op: 'sub', pi: i, pj: j, s }; }
        // دمج كلمتين مسموعتين في كلمة متوقعة واحدة
        if (j + 1 < m) {
          const s2 = wordSim(E[i], R[j] + R[j + 1]);
          const c2 = s2 >= 0.75 ? base + (1 - s2) + 0.05 : INF;
          if (c2 < dp[i + 1][j + 2]) { dp[i + 1][j + 2] = c2; bt[i + 1][j + 2] = { op: 'sub', pi: i, pj: j, s: s2 }; }
        }
        // كلمة مسموعة واحدة تغطي كلمتين متوقعتين
        if (i + 1 < n) {
          const joined = E[i].map((a) => a + (E[i + 1][0] || ''));
          const s3 = wordSim(joined, R[j]);
          const c3 = s3 >= 0.8 ? base + (1 - s3) * 2 + 0.05 : INF;
          if (c3 < dp[i + 2][j + 1]) { dp[i + 2][j + 1] = c3; bt[i + 2][j + 1] = { op: 'sub2', pi: i, pj: j, s: s3 }; }
        }
      }
    }
  }
  // أفضل نقطة نهاية
  let endJ = m;
  if (opts.partial) {
    // في الوضع الجزئي نسمح بانتهاء النص المسموع قبل نهاية الآية
    let best = INF, bi = 0;
    for (let i = 0; i <= n; i++) {
      const c = dp[i][m];
      if (c < best - 1e-9) { best = c; bi = i; }
    }
    return backtrack(bt, bi, m, n, true, E);
  }
  return backtrack(bt, n, endJ, n, false, E);
}

function backtrack(bt, i, j, n, partial, E) {
  const thr = (k) => threshold(Math.max(...E[k].map((v) => v.length)));
  const status = new Array(n).fill(partial ? 'pending' : 'miss');
  const sims = new Array(n).fill(0);
  while (i > 0 || j > 0) {
    const b = bt[i][j];
    if (!b) break;
    if (b.op === 'sub') {
      status[b.pi] = b.s >= thr(b.pi) ? 'ok' : 'bad';
      sims[b.pi] = b.s;
    } else if (b.op === 'sub2') {
      const st = b.s >= 0.68 ? 'ok' : 'bad';
      status[b.pi] = st; status[b.pi + 1] = st;
      sims[b.pi] = sims[b.pi + 1] = b.s;
    } else if (b.op === 'del') {
      status[b.pi] = 'miss';
    }
    i = b.pi; j = b.pj;
  }
  const okCount = status.filter((s) => s === 'ok').length;
  return { status, sims, score: n ? okCount / n : 0 };
}

/** أفضل نتيجة من بين عدة احتمالات أرجعها المُعرِّف الصوتي */
export function bestAlignment(expectedWords, alternatives = [], opts = {}) {
  let best = { status: expectedWords.map(() => (opts.partial ? 'pending' : 'miss')), score: 0, heard: '' };
  for (const alt of alternatives) {
    if (!alt) continue;
    const r = alignRecitation(expectedWords, alt, opts);
    if (r.score > best.score) best = { ...r, heard: alt };
  }
  return best;
}

/** مقارنة بسيطة لجملة قرأتها الطفلة (للغتي) */
export function compareReading(target, alternatives) {
  const words = splitWords(target);
  return bestAlignment(words, alternatives);
}

// ===== الأرقام =====
const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
let useArabicDigits = true;
export function setArabicDigits(v) { useArabicDigits = !!v; }
export function getArabicDigits() { return useArabicDigits; }
/** تحويل الأرقام حسب إعداد التطبيق (١٢٣ أو 123) */
export function num(x) {
  const s = String(x);
  if (!useArabicDigits) return s;
  return s.replace(/(\d)\.(\d)/g, '$1٫$2').replace(/[0-9]/g, (d) => AR_DIGITS[+d]);
}
/** توحيد الأرقام في نص كامل حسب الإعداد */
export function fmtDigits(s) {
  if (s === null || s === undefined) return s;
  const str = String(s);
  if (useArabicDigits) return str.replace(/(\d)\.(\d)/g, '$1٫$2').replace(/[0-9]/g, (d) => AR_DIGITS[+d]);
  return toWesternDigits(str).replace(/(\d)٫(\d)/g, '$1.$2');
}
export function toWesternDigits(s = '') {
  return String(s).replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

/** رقم داخل زخرفة نهاية الآية */
export function ayahMark(n) {
  return AR_DIGITS.length ? String(n).replace(/[0-9]/g, (d) => AR_DIGITS[+d]) : String(n);
}

const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة'];
export function numberWord(n) {
  return ONES[n] || String(n);
}

// ===== مقارنة النطق بالإنجليزية =====
const normEn = (t = '') => t.toLowerCase().replace(/[^a-z0-9\s']/g, ' ').replace(/\s+/g, ' ').trim();
export function compareEnglish(target, alternatives = []) {
  const words = normEn(target).split(' ').filter(Boolean);
  let best = { status: words.map(() => 'miss'), score: 0, heard: '' };
  for (const alt of alternatives) {
    if (!alt) continue;
    const heard = normEn(alt).split(' ').filter(Boolean);
    const used = new Set();
    const status = words.map((w) => {
      let bi = -1, bs = 0;
      heard.forEach((h, i) => { if (used.has(i)) return; const s = similarity(w, h); if (s > bs) { bs = s; bi = i; } });
      if (bs >= (w.length <= 3 ? 0.67 : 0.75)) { used.add(bi); return 'ok'; }
      return bi >= 0 && bs >= 0.4 ? 'bad' : 'miss';
    });
    const score = words.length ? status.filter((x) => x === 'ok').length / words.length : 0;
    if (score > best.score) best = { status, score, heard: alt };
  }
  return best;
}

/** مقارنة القراءة حسب اللغة */
export function compareSpeech(target, alternatives, lang = 'ar-SA') {
  return lang.startsWith('en') ? compareEnglish(target, alternatives) : compareReading(target, alternatives);
}
