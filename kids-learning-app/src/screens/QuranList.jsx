import { useEffect, useMemo, useState } from 'react';
import { useStore, todayKey } from '../lib/store.jsx';
import { useNav, TopBar, ProgressRing, MascotSays, Modal, toast } from '../components/ui.jsx';
import { loadQuran, loadIndex, planFor, reviewFor, RECITERS } from '../data/quranMeta.js';
import { GRADE_NAMES } from '../data/subjects.js';
import { num, normalizeArabic, toWesternDigits } from '../lib/arabic.js';
import { sfx } from '../lib/sfx.js';

const JUZ_NAMES = { 1: 'الم', 2: 'سيقول', 3: 'تلك الرسل', 4: 'لن تنالوا', 5: 'والمحصنات', 6: 'لا يحب الله', 7: 'وإذا سمعوا', 8: 'ولو أننا', 9: 'قال الملأ', 10: 'واعلموا', 11: 'يعتذرون', 12: 'وما من دابة', 13: 'وما أبرئ', 14: 'ربما', 15: 'سبحان', 16: 'قال ألم', 17: 'اقترب', 18: 'قد أفلح', 19: 'وقال الذين', 20: 'أمن خلق', 21: 'اتل ما أوحي', 22: 'ومن يقنت', 23: 'وما لي', 24: 'فمن أظلم', 25: 'إليه يرد', 26: 'حم', 27: 'قال فما خطبكم', 28: 'قد سمع', 29: 'تبارك', 30: 'عمّ' };

export default function QuranList() {
  const { state, setSetting } = useStore();
  const nav = useNav();
  const [quran, setQuran] = useState(null);
  const [index, setIndex] = useState(null);
  const [tab, setTab] = useState('plan');
  const [pickRec, setPickRec] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState('');
  const [openJuz, setOpenJuz] = useState(null);
  useEffect(() => { loadQuran().then(setQuran); loadIndex().then(setIndex); }, []);

  const P = state.progress.quran || {};
  const grade = state.profile.grade || 2;
  const sem = state.settings.semester || 1;
  const plan = state.settings.customPlan?.length ? state.settings.customPlan : planFor(grade, sem);
  const due = Object.entries(P).filter(([, v]) => v.mastered && v.reviewDue && v.reviewDue <= todayKey()).map(([k]) => +k);
  const reciter = RECITERS.find((r) => r.id === state.settings.reciter) || RECITERS[0];

  const list = useMemo(() => {
    if (!quran) return [];
    if (tab === 'plan') return plan.map((n) => quran[n - 1]);
    if (tab === 'review') return reviewFor(grade).map((n) => quran[n - 1]);
    if (tab === 'amma') return [quran[0], ...quran.slice(77).reverse()];
    if (tab === 'all') {
      const q = normalizeArabic(search.trim());
      const n = parseInt(toWesternDigits(search.trim()), 10);
      return quran.filter((s) => !q || normalizeArabic(s.name).includes(q) || s.id === n);
    }
    return [];
  }, [quran, tab, search, plan, grade]);

  const goPage = () => {
    const p = parseInt(toWesternDigits(page), 10);
    if (!index || !p || p < 1 || p > 604) { toast('اكتبي رقم صفحة من ١ إلى ٦٠٤'); return; }
    const [s, a] = index.pages[p - 1];
    nav.go('surah', { id: s, ayah: a });
  };

  return (
    <div>
      <TopBar back={false} title="📖 القرآن الكريم" sub="المصحف كاملاً — اسمعي، ردّدي، واحفظي" right={<button className="icon-btn" onClick={() => setPickRec(true)} aria-label="اختيار القارئ">🎙️</button>} />
      <MascotSays>
        طريقة «التلقين»: يقرأ الشيخ الآية، ثم تردّدينها خلفه، وأنا أستمع وأصحّح لكِ الكلمات 🎤✨
        <div className="small muted">القارئ: {reciter.name}</div>
      </MascotSays>

      {due.length > 0 && quran && (
        <div className="card" style={{ marginTop: 14, borderColor: 'var(--c-sun)' }}>
          <h3>🔔 مراجعة اليوم</h3>
          <div className="row">
            {due.map((n) => <button key={n} className="chip" onClick={() => nav.go('surah', { id: n, mode: 'test' })}>سورة {quran[n - 1].name}</button>)}
          </div>
        </div>
      )}

      <div className="pill-tabs" style={{ marginTop: 14 }}>
        {[['plan', `🎒 مقرّر الصف ${GRADE_NAMES[grade]}`], ['review', '🔁 مراجعة السابق'], ['amma', '🌙 جزء عمّ'], ['juz', '📗 الأجزاء الثلاثون'], ['all', '📚 كل السور']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => { sfx.tap(); setTab(k); }}>{l}</button>
        ))}
      </div>
      {tab === 'plan' && <p className="small muted" style={{ margin: '0 4px 10px' }}>خطة حفظ مقترحة للفصل {sem === 2 ? 'الثاني' : 'الأول'} (مقرّر الصف الثاني يبدأ بسورة الليل). يمكن لولي الأمر تعديلها حسب خطة المدرسة.</p>}

      {tab === 'all' && (
        <div className="row nowrap" style={{ marginBottom: 12 }}>
          <input className="input" placeholder="🔍 ابحثي باسم السورة أو رقمها" value={search} onChange={(e) => setSearch(e.target.value)} />
          <input className="input" style={{ maxWidth: 150 }} inputMode="numeric" placeholder="صفحة ١–٦٠٤" value={page} onChange={(e) => setPage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && goPage()} />
          <button className="btn sm" onClick={goPage}>اذهبي</button>
        </div>
      )}

      {!quran ? <div className="center"><span className="loader" /></div> : tab === 'juz' ? (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' }}>
          {(index?.juz || []).map((j, i) => (
            <button key={i} className="lesson-item" style={{ marginBottom: 0, flexDirection: 'column', alignItems: 'stretch', textAlign: 'center' }} onClick={() => { sfx.tap(); setOpenJuz(i); }}>
              <span style={{ fontFamily: 'var(--font-ui)', fontSize: 26 }}>{num(i + 1)}</span>
              <span style={{ fontFamily: 'var(--font-quran)', fontSize: 20 }}>{JUZ_NAMES[i + 1]}</span>
              <small className="muted">من {quran[j.first[0] - 1].name} {num(j.first[1])}</small>
            </button>
          ))}
        </div>
      ) : (
        <div className="grid grid-md-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
          {list.map((s) => <SurahCard key={s.id} s={s} sp={P[s.id] || {}} onClick={() => { sfx.tap(); nav.go('surah', { id: s.id }); }} />)}
        </div>
      )}

      {openJuz !== null && index && quran && (
        <Modal onClose={() => setOpenJuz(null)}>
          <h2>الجزء {num(openJuz + 1)} — {JUZ_NAMES[openJuz + 1]}</h2>
          <div className="stack">
            {(() => {
              const j = index.juz[openJuz];
              const out = [];
              for (let s = j.first[0]; s <= j.last[0]; s++) {
                const from = s === j.first[0] ? j.first[1] : 1;
                const to = s === j.last[0] ? j.last[1] : quran[s - 1].total;
                out.push(
                  <button key={s} className="quick" onClick={() => { setOpenJuz(null); nav.go('surah', { id: s, ayah: from }); }}>
                    <span className="qi" style={{ fontFamily: 'var(--font-ui)', fontSize: 20 }}>{num(s)}</span>
                    <span className="qt"><span style={{ fontFamily: 'var(--font-quran)', fontSize: 22 }}>سورة {quran[s - 1].name}</span><small>الآيات {num(from)} – {num(to)}</small></span>
                  </button>,
                );
              }
              return out;
            })()}
          </div>
        </Modal>
      )}

      {pickRec && (
        <Modal onClose={() => setPickRec(false)}>
          <h2>🎙️ اختاري القارئ</h2>
          <div className="stack">
            {RECITERS.map((r) => (
              <button key={r.id} className="quick" style={{ borderColor: r.id === reciter.id ? 'var(--primary)' : undefined }} onClick={() => { setSetting('reciter', r.id); setPickRec(false); }}>
                <span className="qi">{r.id === reciter.id ? '✅' : '🎧'}</span>
                <span className="qt">{r.name}<small>{r.note}</small></span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

function SurahCard({ s, sp, onClick }) {
  const done = Object.values(sp.ayahs || {}).filter((a) => a.ok >= 1 || a.mem >= 0.8).length;
  return (
    <button className="lesson-item" style={{ marginBottom: 0 }} onClick={onClick}>
      <span className="le" style={{ background: 'color-mix(in srgb, var(--c-quran) 18%, transparent)', fontFamily: 'var(--font-ui)', fontSize: 20 }}>{num(s.id)}</span>
      <span className="lt">
        <span style={{ fontFamily: 'var(--font-quran)', fontSize: 24 }}>سورة {s.name}</span>
        <small>{num(s.total)} آية — {s.type === 'meccan' ? 'مكية' : 'مدنية'} {sp.mastered ? '— متقنة ✅' : ''}</small>
      </span>
      <ProgressRing size={50} stroke={6} value={s.total ? done / s.total : 0} color="var(--c-quran)" label={sp.mastered ? '🌟' : undefined} />
    </button>
  );
}
