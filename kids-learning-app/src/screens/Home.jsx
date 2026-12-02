import { useMemo } from 'react';
import { useStore, todayKey } from '../lib/store.jsx';
import { useNav, MascotSays, ProgressRing } from '../components/ui.jsx';
import { subjectsFor, QURAN_SUBJECT, gradeLabel } from '../data/subjects.js';
import { num } from '../lib/arabic.js';
import { sfx } from '../lib/sfx.js';

const TIPS = [
  'قال رسول الله ﷺ: «خيركم من تعلّم القرآن وعلّمه» 📖',
  'الخطأ ليس مشكلة، الخطأ يعلّمنا! جرّبي مرة أخرى 🌱',
  'اشربي كوب ماء قبل أن تبدئي الدراسة 💧',
  'قولي: ربِّ زدني علماً 🤲',
  'قال رسول الله ﷺ: «الكلمة الطيبة صدقة» 🌸',
  'رتّبي حقيبتكِ للمدرسة من الليلة 🎒',
  'كل يوم صفحة صغيرة = كتاب كبير في آخر السنة 📚',
  'ابتسامتكِ في وجه صديقتكِ صدقة 😊',
  'النوم مبكراً يجعل عقلكِ نشيطاً في الصباح 🌙',
];

export default function Home() {
  const { state } = useStore();
  const nav = useNav();
  const p = state.progress;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'صباح الخير' : 'مساء الخير';
  const today = p.daily[todayKey()] || { activities: 0, minutes: 0 };
  const goal = 3;
  const tip = useMemo(() => TIPS[new Date().getDate() % TIPS.length], []);
  const openMistakes = p.mistakes.filter((m) => !m.fixed).length;

  const subjectProgress = (s) => {
    const ids = s.units.flatMap((u) => u.lessons.map((l) => l.id));
    const done = ids.filter((id) => p.lessons[id]?.stars > 0).length;
    return { done, total: ids.length };
  };
  const quranCount = Object.values(p.quran || {}).filter((x) => x.mastered).length;

  return (
    <div className="stack">
      <div className="hero">
        <span className="deco">🌸</span>
        <div className="row nowrap">
          <div style={{ fontSize: 58, background: 'rgba(255,255,255,.25)', borderRadius: 22, width: 76, height: 76, display: 'grid', placeItems: 'center' }}>{state.profile.avatar}</div>
          <div style={{ flex: 1 }}>
            <h1>{greet} يا {state.profile.name} 🌷</h1>
            <p>{gradeLabel(state.profile.grade)} — هيا نتعلّم شيئاً جديداً اليوم!</p>
          </div>
          <button className="icon-btn" style={{ background: 'rgba(255,255,255,.3)', boxShadow: 'none' }} onClick={() => nav.go('parent')} aria-label="ركن ولي الأمر">🔒</button>
        </div>
        <div className="stat-row">
          <span className="stat">🔥 {num(p.streak)} {p.streak === 1 ? 'يوم' : 'أيام'}</span>
          <span className="stat">⭐ {num(p.stars)}</span>
          <span className="stat">💧 {num(p.points)}</span>
        </div>
      </div>

      <MascotSays onSpeak={tip}>{tip}</MascotSays>

      <div className="card row nowrap">
        <ProgressRing value={Math.min(1, today.activities / goal)} label={`${num(Math.min(today.activities, goal))}/${num(goal)}`} />
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: 0 }}>هدف اليوم 🎯</h3>
          <div className="muted">{today.activities >= goal ? 'أنجزتِ هدفكِ اليوم! أنتِ رائعة 🎉' : `أكملي ${num(goal - today.activities)} أنشطة لتسقي حديقتكِ`}</div>
        </div>
        <button className="btn" onClick={() => { sfx.tap(); nav.go('practice', { mode: 'daily' }); }}>⚡ تحدّي اليوم</button>
      </div>

      <div className="grid grid-2 grid-md-3">
        <SubjectCard s={QURAN_SUBJECT} sub={`${num(quranCount)} سورة متقنة`} onClick={() => nav.tab('quran')} />
        {subjectsFor(state.profile.grade).map((s) => {
          const pr = subjectProgress(s);
          return <SubjectCard key={s.id} s={s} sub={`${num(pr.done)} من ${num(pr.total)} درساً`} onClick={() => nav.go('subject', { id: s.id, grade: state.profile.grade })} />;
        })}
      </div>

      <div className="grid grid-md-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        <button className="quick" onClick={() => nav.tab('games')}>
          <span className="qi">🎮</span>
          <span className="qt">ألعاب تعليمية<small>حساب، حروف، ذاكرة، تهجئة، قراءة</small></span>
        </button>
        <button className="quick" onClick={() => nav.go('compete')}>
          <span className="qi">🏆</span>
          <span className="qt">المسابقات<small>القرآن، لغتي، العلوم، English وتحدّي العائلة</small></span>
        </button>
        <button className="quick" onClick={() => nav.go('teacher')}>
          <span className="qi">👩‍🏫</span>
          <span className="qt">اسألي المعلمة نور<small>شرح أي درس بالصوت أو الكتابة</small></span>
        </button>
        <button className="quick" onClick={() => nav.go('books')}>
          <span className="qi">📚</span>
          <span className="qt">كتبي المدرسية<small>كتب وزارة التعليم لجميع الصفوف</small></span>
        </button>
        <button className="quick" onClick={() => nav.go('mistakes')}>
          <span className="qi">📒</span>
          <span className="qt">دفتر أخطائي<small>{openMistakes ? `${num(openMistakes)} سؤالاً تحتاج مراجعة` : 'لا توجد أخطاء، رائع!'}</small></span>
        </button>
        <button className="quick" onClick={() => nav.go('writing')}>
          <span className="qi">✍️</span>
          <span className="qt">لوح الكتابة<small>أتتبّع الحروف والأرقام وأرسم</small></span>
        </button>
        <button className="quick" onClick={() => nav.go('videos', {})}>
          <span className="qi">🎬</span>
          <span className="qt">فيديوهات الدروس<small>من يوتيوب ومنصة مدرستي وعين</small></span>
        </button>
        <button className="quick" onClick={() => nav.tab('homework')}>
          <span className="qi">📸</span>
          <span className="qt">صوّري واجبكِ<small>أصحّحه لكِ وأشرح الحل</small></span>
        </button>
      </div>
    </div>
  );
}

function SubjectCard({ s, sub, onClick }) {
  return (
    <button className="subject-card" style={{ background: `linear-gradient(145deg, ${s.hex}, color-mix(in srgb, ${s.hex} 70%, #000 0%))`, backgroundColor: s.hex }} onClick={() => { sfx.tap(); onClick(); }}>
      <span className="emo">{s.emoji}</span>
      <span>
        <div className="nm">{s.name}</div>
        <div className="pg">{sub}</div>
      </span>
    </button>
  );
}
