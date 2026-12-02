// Builds a compact Quran data file (Uthmani text, Hafs) from the quran-json package.
// Output: src/data/quran.json  -> [{ id, name, total, type, verses: [text, ...] }]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const src = JSON.parse(readFileSync(require.resolve('quran-json/dist/quran.json'), 'utf8'));
const out = src.map((s) => ({
  id: s.id,
  name: s.name,
  total: s.total_verses,
  type: s.type,
  verses: s.verses.map((v) => v.text),
}));
writeFileSync(new URL('../src/data/quran.json', import.meta.url), JSON.stringify(out));
console.log('surahs:', out.length, 'verses:', out.reduce((a, s) => a + s.total, 0));
