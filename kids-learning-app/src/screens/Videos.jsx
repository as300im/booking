import { useState } from 'react';
import { TopBar } from '../components/ui.jsx';
import VideoPanel from '../components/VideoPanel.jsx';
import { subjectsFor, QURAN_SUBJECT, GRADE_NAMES } from '../data/subjects.js';
import { useStore } from '../lib/store.jsx';
import { sfx } from '../lib/sfx.js';

export default function Videos({ subjectId, grade: g0 }) {
  const { state } = useStore();
  const [grade, setGrade] = useState(g0 || state.profile.grade || 2);
  const [sid, setSid] = useState(subjectId || 'arabic');
  const [lessonId, setLessonId] = useState('');
  const [free, setFree] = useState('');
  const [q, setQ] = useState('');
  const subjects = [QURAN_SUBJECT, ...subjectsFor(grade)];
  const subject = subjects.find((s) => s.id === sid) || subjects[1];
  const lessons = subject.units ? subject.units.flatMap((u) => u.lessons) : [];
  const lesson = lessons.find((l) => l.id === lessonId);
  const query = q || (sid === 'quran' ? `تحفيظ القرآن الكريم الصف ${GRADE_NAMES[grade]} الابتدائي` : undefined);

  return (
    <div className="stack">
      <TopBar title="🎬 فيديوهات الدروس" sub="اختاري الصف والمادة والدرس" />
      <div className="seg">{[1, 2, 3, 4, 5, 6].map((g) => <button key={g} className={grade === g ? 'on' : ''} onClick={() => { setGrade(g); setLessonId(''); setQ(''); }}>الصف {GRADE_NAMES[g]}</button>)}</div>
      <div className="pill-tabs">
        {subjects.map((s) => (
          <button key={s.id} className={sid === s.id ? 'on' : ''} onClick={() => { sfx.tap(); setSid(s.id); setLessonId(''); setQ(''); }}>{s.emoji} {s.name}</button>
        ))}
      </div>
      {lessons.length > 0 && (
        <select className="input" value={lessonId} onChange={(e) => { setLessonId(e.target.value); setQ(''); }}>
          <option value="">كل دروس المادة</option>
          {lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
        </select>
      )}
      <div className="row nowrap">
        <input className="input" placeholder="أو اكتبي اسم الدرس من كتابكِ..." value={free} onChange={(e) => setFree(e.target.value)} />
        <button className="btn" onClick={() => setQ(free.trim() ? `شرح ${free.trim()} ${subject.name} الصف ${GRADE_NAMES[grade]} الابتدائي` : '')}>🔍</button>
      </div>
      <VideoPanel key={`${grade}-${sid}-${lessonId}-${q}`} subject={subject} lesson={lesson} query={query} grade={grade} />
    </div>
  );
}
