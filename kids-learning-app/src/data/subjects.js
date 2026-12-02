import { MATH } from './math.js';
import { LUGHATI } from './lughati.js';
import { SCIENCE, ISLAMIC, ENGLISH } from './others.js';

export const QURAN_SUBJECT = { id: 'quran', name: 'القرآن الكريم', emoji: '📖', color: 'var(--c-quran)', hex: '#10b981' };
export const SUBJECTS = [LUGHATI, MATH, SCIENCE, ISLAMIC, ENGLISH];
export const ALL_SUBJECTS = [QURAN_SUBJECT, ...SUBJECTS];

export function findLesson(lessonId) {
  for (const s of SUBJECTS) {
    for (const u of s.units) {
      const l = u.lessons.find((x) => x.id === lessonId);
      if (l) return { subject: s, unit: u, lesson: l };
    }
  }
  return null;
}

export function allLessons() {
  const out = [];
  for (const s of SUBJECTS) for (const u of s.units) for (const l of u.lessons) out.push({ subject: s, unit: u, lesson: l });
  return out;
}

export function subjectById(id) {
  return ALL_SUBJECTS.find((s) => s.id === id);
}
