// فهرس المواد حسب الصف الدراسي (١–٦)
import { MATH } from './math.js';
import { LUGHATI } from './lughati.js';
import { SCIENCE, ISLAMIC } from './others.js';
import { MATH_GRADES } from './math_grades.js';
import { ARABIC_GRADES } from './arabic_grades.js';
import { SCIENCE_GRADES } from './science_grades.js';
import { ISLAMIC_GRADES, SOCIAL_GRADES } from './islamic_grades.js';
import { ENGLISH_GRADES } from './english.js';

export const GRADE_NAMES = { 1: 'الأول', 2: 'الثاني', 3: 'الثالث', 4: 'الرابع', 5: 'الخامس', 6: 'السادس' };
export const gradeLabel = (g) => `الصف ${GRADE_NAMES[g] || GRADE_NAMES[2]} الابتدائي`;

export const QURAN_SUBJECT = { id: 'quran', name: 'القرآن الكريم', emoji: '📖', color: 'var(--c-quran)', hex: '#10b981' };

const BY_GRADE = {
  1: [ARABIC_GRADES[1], MATH_GRADES[1], SCIENCE_GRADES[1], ISLAMIC_GRADES[1], ENGLISH_GRADES[1]],
  2: [LUGHATI, MATH, SCIENCE, ISLAMIC, ENGLISH_GRADES[2]],
  3: [ARABIC_GRADES[3], MATH_GRADES[3], SCIENCE_GRADES[3], ISLAMIC_GRADES[3], ENGLISH_GRADES[3]],
  4: [ARABIC_GRADES[4], MATH_GRADES[4], SCIENCE_GRADES[4], ISLAMIC_GRADES[4], SOCIAL_GRADES[4], ENGLISH_GRADES[4]],
  5: [ARABIC_GRADES[5], MATH_GRADES[5], SCIENCE_GRADES[5], ISLAMIC_GRADES[5], SOCIAL_GRADES[5], ENGLISH_GRADES[5]],
  6: [ARABIC_GRADES[6], MATH_GRADES[6], SCIENCE_GRADES[6], ISLAMIC_GRADES[6], SOCIAL_GRADES[6], ENGLISH_GRADES[6]],
};

/** مواد صف معيّن */
export function subjectsFor(grade) { return BY_GRADE[grade] || BY_GRADE[2]; }
/** للتوافق مع الشاشات القديمة: مواد الصف الثاني */
export const SUBJECTS = BY_GRADE[2];

export const SUBJECT_INFO = [
  QURAN_SUBJECT,
  { id: 'arabic', name: 'لغتي', emoji: '📚', hex: '#ff5fa2' },
  { id: 'math', name: 'الرياضيات', emoji: '🔢', hex: '#8b5cf6' },
  { id: 'science', name: 'العلوم', emoji: '🔬', hex: '#0ea5e9' },
  { id: 'islamic', name: 'الدراسات الإسلامية', emoji: '🕌', hex: '#f59e0b' },
  { id: 'social', name: 'الدراسات الاجتماعية', emoji: '🌍', hex: '#14b8a6' },
  { id: 'english', name: 'English', emoji: '🔤', hex: '#f97316' },
];
export const ALL_SUBJECTS = SUBJECT_INFO;

const INDEX = new Map();
for (const [g, list] of Object.entries(BY_GRADE)) {
  for (const s of list) for (const u of s.units) for (const l of u.lessons) {
    if (!INDEX.has(l.id)) INDEX.set(l.id, { subject: s, unit: u, lesson: l, grade: +g });
  }
}

export function findLesson(lessonId) { return INDEX.get(lessonId) || null; }

export function allLessons(grade) {
  const out = [];
  for (const s of subjectsFor(grade)) for (const u of s.units) for (const l of u.lessons) out.push({ subject: s, unit: u, lesson: l, grade });
  return out;
}

export function subjectById(id, grade = 2) {
  return id === 'quran' ? QURAN_SUBJECT : subjectsFor(grade).find((s) => s.id === id) || SUBJECT_INFO.find((s) => s.id === id);
}
