import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { useNav, TopBar, Stars } from '../components/ui.jsx';
import { subjectsFor, GRADE_NAMES } from '../data/subjects.js';
import { sfx } from '../lib/sfx.js';
import { num } from '../lib/arabic.js';

export default function Subject({ id, grade: g0 }) {
  const { state } = useStore();
  const nav = useNav();
  const [grade, setGrade] = useState(g0 || state.profile.grade || 2);
  const s = subjectsFor(grade).find((x) => x.id === id);
  const [sem, setSem] = useState(state.settings.semester || 0);
  const gradeBar = (
    <div className="pill-tabs">
      {[1, 2, 3, 4, 5, 6].map((g) => (
        <button key={g} className={grade === g ? 'on' : ''} onClick={() => { sfx.tap(); setGrade(g); }}>الصف {GRADE_NAMES[g]}{g === state.profile.grade ? ' ⭐' : ''}</button>
      ))}
    </div>
  );
  if (!s) {
    return (
      <div>
        <TopBar title="المادة" />
        {gradeBar}
        <div className="card center"><div style={{ fontSize: 60 }}>📭</div><p>هذه المادة تبدأ من الصف الرابع.</p></div>
      </div>
    );
  }
  const hasSem = s.units.some((u) => u.sem);
  const units = s.units.filter((u) => !hasSem || sem === 0 || !u.sem || u.sem === sem);

  return (
    <div>
      <TopBar title={`${s.emoji} ${s.name}`} sub={`الصف ${GRADE_NAMES[grade]} — اختاري الدرس`} right={<button className="icon-btn" onClick={() => nav.go('videos', { subjectId: s.id, grade })} aria-label="فيديوهات">🎬</button>} />
      {gradeBar}
      {hasSem && (
        <div className="pill-tabs">
          {[[1, 'الفصل الأول'], [2, 'الفصل الثاني'], [0, 'كل الدروس']].map(([v, l]) => (
            <button key={v} className={sem === v ? 'on' : ''} onClick={() => { sfx.tap(); setSem(v); }}>{l}</button>
          ))}
        </div>
      )}
      {units.map((u) => (
        <div key={u.title}>
          <div className="unit-title"><span>{u.emoji}</span>{u.title}</div>
          {u.lessons.map((l) => {
            const pr = state.progress.lessons[l.id];
            return (
              <button key={l.id} className="lesson-item" onClick={() => { sfx.tap(); nav.go(l.trace ? 'writing' : 'lesson', { id: l.id }); }}>
                <span className="le" style={{ background: `color-mix(in srgb, ${s.hex} 18%, transparent)` }}>{l.emoji}</span>
                <span className="lt">{l.title}<small>{pr ? `أفضل نتيجة: ${num(Math.round(pr.best * 100))}٪` : 'لم تبدئي بعد'}</small></span>
                {!l.trace && <Stars n={pr?.stars || 0} />}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
