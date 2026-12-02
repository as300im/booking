// يبني ملفات بيانات القرآن:
// src/data/quran.json      نص المصحف (الرسم العثماني، رواية حفص)
// src/data/quranIndex.json الأجزاء والصفحات (مصحف المدينة ٦٠٤ صفحات)
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { getJuzMeta, getPageMeta } from 'quran-meta/hafs';

const require = createRequire(import.meta.url);
const src = JSON.parse(readFileSync(require.resolve('quran-json/dist/quran.json'), 'utf8'));
// توافق مع خط Amiri Quran: علامة تنوين الضم المفتوح (U+065E) تُعرض تنوين ضم، وحذف المسافة الرفيعة داخل الكلمة
const fix = (t) => t.replace(/\u065E/g, '\u064C').replace(/\u2009/g, '');
const out = src.map((s) => ({ id: s.id, name: s.name, total: s.total_verses, type: s.type, verses: s.verses.map((v) => fix(v.text)) }));
writeFileSync(new URL('../src/data/quran.json', import.meta.url), JSON.stringify(out));

const juz = Array.from({ length: 30 }, (_, i) => { const m = getJuzMeta(i + 1); return { first: m.first, last: m.last }; });
const pages = Array.from({ length: 604 }, (_, i) => getPageMeta(i + 1).first);
writeFileSync(new URL('../src/data/quranIndex.json', import.meta.url), JSON.stringify({ juz, pages }));
console.log('surahs:', out.length, 'juz:', juz.length, 'pages:', pages.length);
