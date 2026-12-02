// كتبي المدرسية: الوصول لكتب وزارة التعليم الرسمية لكل صف ومادة
import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { useNav, TopBar, MascotSays, Modal } from '../components/ui.jsx';
import { GRADE_NAMES, subjectsFor } from '../data/subjects.js';
import { openExternal } from '../lib/media.js';
import { IEN_URL } from '../components/VideoPanel.jsx';
import { sfx } from '../lib/sfx.js';

const BOOKS = (g) => [
  { id: 'quran', name: 'القرآن الكريم', emoji: '📖', hex: '#10b981' },
  { id: 'islamic', name: 'الدراسات الإسلامية', emoji: '🕌', hex: '#f59e0b' },
  { id: 'arabic', name: g >= 4 ? 'لغتي الجميلة' : 'لغتي', emoji: '📚', hex: '#ff5fa2' },
  { id: 'math', name: 'الرياضيات', emoji: '🔢', hex: '#8b5cf6' },
  { id: 'science', name: 'العلوم', emoji: '🔬', hex: '#0ea5e9' },
  { id: 'english', name: 'اللغة الإنجليزية', emoji: '🔤', hex: '#f97316' },
  ...(g >= 4 ? [{ id: 'social', name: 'الدراسات الاجتماعية', emoji: '🌍', hex: '#14b8a6' }, { id: 'digital', name: 'المهارات الرقمية', emoji: '💻', hex: '#6366f1' }] : []),
  { id: 'art', name: 'التربية الفنية', emoji: '🎨', hex: '#ec4899' },
  { id: 'life', name: 'المهارات الحياتية والأسرية', emoji: '🏡', hex: '#84cc16' },
];

export default function Books() {
  const { state } = useStore();
  const nav = useNav();
  const [grade, setGrade] = useState(state.profile.grade || 2);
  const [sem, setSem] = useState(state.settings.semester || 1);
  const [steps, setSteps] = useState(null);
  const ours = new Set(subjectsFor(grade).map((s) => s.id));
  const semName = sem === 1 ? 'الأول' : 'الثاني';

  return (
    <div className="stack">
      <TopBar title="📚 كتبي المدرسية" sub="كتب وزارة التعليم الرسمية لجميع صفوف الابتدائية" />
      <MascotSays>الكتب الرسمية مجانية في «بوابة عين» التابعة لوزارة التعليم. اختاري الصف والفصل والمادة 📥</MascotSays>
      <div className="pill-tabs">
        {[1, 2, 3, 4, 5, 6].map((g) => <button key={g} className={grade === g ? 'on' : ''} onClick={() => { sfx.tap(); setGrade(g); }}>الصف {GRADE_NAMES[g]}</button>)}
      </div>
      <div className="seg">
        {[1, 2].map((s) => <button key={s} className={sem === s ? 'on' : ''} onClick={() => setSem(s)}>الفصل الدراسي {s === 1 ? 'الأول' : 'الثاني'}</button>)}
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
        {BOOKS(grade).map((b) => (
          <div key={b.id} className="card stack" style={{ borderInlineStart: `8px solid ${b.hex}` }}>
            <div className="row nowrap">
              <span style={{ fontSize: 40 }}>{b.emoji}</span>
              <div style={{ flex: 1 }}><h3 style={{ margin: 0 }}>{b.name}</h3><small className="muted">الصف {GRADE_NAMES[grade]} — الفصل {semName}</small></div>
            </div>
            <div className="grid grid-2">
              <button className="btn sm" onClick={() => setSteps(b)}>📥 الكتاب الرسمي</button>
              <button className="btn soft sm" onClick={() => openExternal(`https://www.youtube.com/results?search_query=${encodeURIComponent(`شرح كتاب ${b.name} الصف ${GRADE_NAMES[grade]} الابتدائي الفصل الدراسي ${semName}`)}`)}>🎬 شرح الكتاب</button>
              {b.id === 'quran'
                ? <button className="btn ghost sm" onClick={() => nav.tab('quran')}>📖 المصحف والحفظ</button>
                : ours.has(b.id) && <button className="btn ghost sm" onClick={() => nav.go('subject', { id: b.id, grade })}>✏️ دروس وتمارين</button>}
              <button className="btn ghost sm" onClick={() => nav.go('homework')}>📸 اشرحي لي صفحة</button>
            </div>
          </div>
        ))}
      </div>
      {steps && (
        <Modal onClose={() => setSteps(null)}>
          <h2>📥 تحميل كتاب {steps.name}</h2>
          <p>من بوابة عين الرسمية التابعة لوزارة التعليم:</p>
          <ol style={{ fontSize: 19, lineHeight: 2 }}>
            <li>افتحي بوابة عين (الزر بالأسفل).</li>
            <li>اختاري أيقونة <b>«الكتب الدراسية / تحميل الكتب»</b>.</li>
            <li>اختاري <b>التعليم العام</b> ← <b>المرحلة الابتدائية</b>.</li>
            <li>اختاري <b>الصف {GRADE_NAMES[grade]}</b> ← <b>الفصل الدراسي {semName}</b>.</li>
            <li>اختاري مادة <b>{steps.name}</b> ثم اضغطي تحميل، واحفظي الكتاب على التابلت.</li>
          </ol>
          <div className="row">
            <button className="btn" onClick={() => openExternal(IEN_URL)}>🌐 فتح بوابة عين</button>
            <button className="btn ghost" onClick={() => setSteps(null)}>إغلاق</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
