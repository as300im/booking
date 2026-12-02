import { useState } from 'react';
import { TopBar } from '../components/ui.jsx';
import VideoPanel from '../components/VideoPanel.jsx';
import { SUBJECTS, QURAN_SUBJECT } from '../data/subjects.js';
import { sfx } from '../lib/sfx.js';

export default function Videos({ subjectId }) {
  const [sid, setSid] = useState(subjectId || 'arabic');
  const [lessonId, setLessonId] = useState('');
  const [free, setFree] = useState('');
  const [q, setQ] = useState('');
  const subjects = [QURAN_SUBJECT, ...SUBJECTS];
  const subject = subjects.find((s) => s.id === sid);
  const lessons = subject.units ? subject.units.flatMap((u) => u.lessons) : [];
  const lesson = lessons.find((l) => l.id === lessonId);
  const query = q || (sid === 'quran' ? 'تحفيظ القرآن للأطفال جزء عم الصف الثاني الابتدائي' : undefined);

  return (
    <div className="stack">
      <TopBar title="🎬 فيديوهات الدروس" sub="اختاري المادة والدرس" />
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
        <button className="btn" onClick={() => setQ(free.trim() ? `شرح ${free.trim()} ${subject.name} الصف الثاني الابتدائي` : '')}>🔍</button>
      </div>
      <VideoPanel key={`${sid}-${lessonId}-${q}`} subject={subject} lesson={lesson} query={query} />
    </div>
  );
}
