import { useEffect, useState } from 'react';
import { useStore, todayKey } from '../lib/store.jsx';
import { useNav, TopBar, ProgressRing, MascotSays, Modal } from '../components/ui.jsx';
import { loadQuran, GRADE2_PLAN, REVIEW_SURAHS, RECITERS } from '../data/quranMeta.js';
import { num } from '../lib/arabic.js';
import { sfx } from '../lib/sfx.js';

export default function QuranList() {
  const { state, setSetting } = useStore();
  const nav = useNav();
  const [quran, setQuran] = useState(null);
  const [tab, setTab] = useState('plan');
  const [pickRec, setPickRec] = useState(false);
  useEffect(() => { loadQuran().then(setQuran); }, []);

  const P = state.progress.quran || {};
  const sem = state.settings.semester || 1;
  const plan = state.settings.customPlan?.length ? state.settings.customPlan : (GRADE2_PLAN[sem] || GRADE2_PLAN[1]);
  const due = Object.entries(P).filter(([, v]) => v.mastered && v.reviewDue && v.reviewDue <= todayKey()).map(([k]) => +k);
  const reciter = RECITERS.find((r) => r.id === state.settings.reciter) || RECITERS[0];

  const list = !quran ? [] : tab === 'plan' ? plan.map((n) => quran[n - 1])
    : tab === 'review' ? REVIEW_SURAHS.map((n) => quran[n - 1])
      : tab === 'amma' ? [quran[0], ...quran.slice(77).reverse()]
        : quran;

  return (
    <div>
      <TopBar back={false} title="📖 القرآن الكريم" sub="اسمعي، ردّدي، واحفظي" right={<button className="icon-btn" onClick={() => setPickRec(true)} aria-label="اختيار القارئ">🎙️</button>} />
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
        {[['plan', `🎒 مقرّر الفصل ${sem === 2 ? 'الثاني' : 'الأول'}`], ['review', '🔁 مراجعة سور الصف الأول'], ['amma', '🌙 جزء عمّ'], ['all', '📚 كل السور']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => { sfx.tap(); setTab(k); }}>{l}</button>
        ))}
      </div>
      {tab === 'plan' && <p className="small muted" style={{ margin: '0 4px 10px' }}>يبدأ مقرّر الصف الثاني بسورة الليل. يمكن لولي الأمر تعديل قائمة السور من ركن ولي الأمر.</p>}

      {!quran ? <div className="center"><span className="loader" /></div> : (
        <div className="grid grid-md-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
          {list.map((s) => {
            const sp = P[s.id] || {};
            const done = Object.values(sp.ayahs || {}).filter((a) => a.ok >= 1 || a.mem >= 0.8).length;
            return (
              <button key={s.id} className="lesson-item" style={{ marginBottom: 0 }} onClick={() => { sfx.tap(); nav.go('surah', { id: s.id }); }}>
                <span className="le" style={{ background: 'color-mix(in srgb, var(--c-quran) 18%, transparent)', fontFamily: 'var(--font-ui)', fontSize: 20 }}>{num(s.id)}</span>
                <span className="lt">
                  <span style={{ fontFamily: 'var(--font-quran)', fontSize: 24 }}>سورة {s.name}</span>
                  <small>{num(s.total)} آيات {sp.mastered ? '— متقنة ✅' : ''}</small>
                </span>
                <ProgressRing size={50} stroke={6} value={s.total ? done / s.total : 0} color="var(--c-quran)" label={sp.mastered ? '🌟' : undefined} />
              </button>
            );
          })}
        </div>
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
