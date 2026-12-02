import { useMemo, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { useNav } from '../components/ui.jsx';
import QuizEngine, { buildQuestions } from '../components/QuizEngine.jsx';
import { findLesson, allLessons } from '../data/subjects.js';
import { shuffle, pickOne } from '../data/helpers.js';

export default function Practice({ lessonId, mode }) {
  const store = useStore();
  const nav = useNav();
  const [round, setRound] = useState(0);

  const setup = useMemo(() => {
    const p = store.state.progress;
    if (mode === 'mistakes') {
      const list = shuffle(p.mistakes.filter((m) => !m.fixed)).slice(0, 8);
      return { title: 'مراجعة أخطائي', subject: 'review', questions: list.map((m) => ({ ...m.q, mistakeKey: m.key, key: m.key })) };
    }
    if (mode === 'daily') {
      const sem = store.state.settings.semester;
      const pool = allLessons(store.state.profile.grade || 2).filter(({ unit, lesson }) => lesson.practice && (!unit.sem || !sem || unit.sem === sem));
      // نفضّل الدروس الأضعف
      const weighted = pool.flatMap((x) => {
        const L = p.lessons[x.lesson.id];
        const w = !L ? 2 : L.best < 0.7 ? 3 : 1;
        return Array(w).fill(x);
      });
      const qs = [];
      const usedSubjects = new Set();
      let guard = 0;
      while (qs.length < 6 && guard++ < 60) {
        const x = pickOne(weighted);
        if (usedSubjects.has(x.subject.id) && usedSubjects.size < 4) continue;
        usedSubjects.add(x.subject.id);
        const L = p.lessons[x.lesson.id];
        const [q] = buildQuestions(x.lesson.practice.gen, 1, L?.level || 1);
        if (q && q.type !== 'speak') qs.push({ ...q, subjectTag: x.subject.name });
      }
      return { title: 'تحدّي اليوم ⚡', subject: 'daily', questions: qs };
    }
    const f = findLesson(lessonId);
    if (!f || !f.lesson.practice) return null;
    const L = p.lessons[lessonId];
    const pr = f.lesson.practice;
    return { title: f.lesson.title, subject: f.subject.id, lessonId, questions: buildQuestions(pr.gen, pr.count || 8, L?.level || 1) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, mode, round]);

  if (!setup || !setup.questions.length) {
    return (
      <div className="card center stack">
        <div style={{ fontSize: 70 }}>🎉</div>
        <h2>{mode === 'mistakes' ? 'لا توجد أخطاء للمراجعة!' : 'لا توجد أسئلة'}</h2>
        <button className="btn" onClick={nav.back}>رجوع</button>
      </div>
    );
  }

  return (
    <QuizEngine
      key={round}
      title={setup.title}
      questions={setup.questions}
      subjectId={setup.subject}
      lessonId={setup.lessonId}
      mistakesMode={mode === 'mistakes'}
      onExit={nav.back}
      onRestart={() => setRound((r) => r + 1)}
    />
  );
}
