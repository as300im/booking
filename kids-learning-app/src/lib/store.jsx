// حالة التطبيق: الملف الشخصي، الإعدادات، التقدّم — محفوظة على الجهاز
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Preferences } from '@capacitor/preferences';
import { setArabicDigits } from './arabic.js';
import { setSfxEnabled } from './sfx.js';
import { setTtsRate } from './speech.js';

const KEY = 'bustani_state_v1';

export const todayKey = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

export const defaultState = () => ({
  version: 1,
  onboarded: false,
  profile: { name: '', avatar: '👧', grade: 2, city: 'المدينة المنورة' },
  settings: {
    theme: 'auto', // auto | light | dark
    accent: 'pink',
    arabicDigits: true,
    sfx: true,
    ttsRate: 0.9,
    semester: 1,
    reciter: 'husary',
    repeatCount: 1,
    quranFont: 'big',
    breakEvery: 20, // دقائق بين استراحات العين (0 = إيقاف)
    dailyLimit: 0, // دقائق في اليوم (0 = بلا حد)
    allowSolve: true,
    autoUpdate: true,
    pin: '',
    aiKey: '',
    aiModel: 'claude-opus-5-5',
    ytKey: '',
  },
  progress: {
    points: 0, // قطرات الماء لحديقتي
    stars: 0,
    streak: 0,
    bestStreak: 0,
    lastActive: null,
    daily: {}, // date -> { minutes, activities, correct, wrong, subjects: {} }
    lessons: {}, // lessonId -> { stars, best, attempts, level, last }
    quran: {}, // surahId -> { ayahs: { n: { box, due, ok, tries } }, last }
    mistakes: [], // [{ id, subject, lessonId, q, at, fixed }]
    badges: [],
    homework: [], // ملخصات تصحيح الواجبات
    garden: [], // الزهور المزروعة
    games: {}, // أرقام الألعاب والمسابقات القياسية
  },
  chat: [],
});

function merge(base, saved) {
  if (!saved || typeof saved !== 'object') return base;
  const out = { ...base, ...saved };
  out.profile = { ...base.profile, ...(saved.profile || {}) };
  out.settings = { ...base.settings, ...(saved.settings || {}) };
  out.progress = { ...base.progress, ...(saved.progress || {}) };
  return out;
}

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [state, setState] = useState(null);
  const saveTimer = useRef(null);

  useEffect(() => {
    (async () => {
      let saved = null;
      try {
        const { value } = await Preferences.get({ key: KEY });
        if (value) saved = JSON.parse(value);
      } catch { /* تجاهل */ }
      if (!saved) {
        try { const v = localStorage.getItem(KEY); if (v) saved = JSON.parse(v); } catch { /* تجاهل */ }
      }
      setState(merge(defaultState(), saved));
    })();
  }, []);

  // حفظ مؤجل
  useEffect(() => {
    if (!state) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const json = JSON.stringify(state);
      Preferences.set({ key: KEY, value: json }).catch(() => {});
      try { localStorage.setItem(KEY, json); } catch { /* تجاهل */ }
    }, 400);
  }, [state]);

  // تطبيق الإعدادات العامة
  useEffect(() => {
    if (!state) return;
    const s = state.settings;
    setArabicDigits(s.arabicDigits);
    setSfxEnabled(s.sfx);
    setTtsRate(s.ttsRate);
    const root = document.documentElement;
    root.dataset.accent = s.accent;
    const apply = () => {
      const dark = s.theme === 'dark' || (s.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.dataset.theme = dark ? 'dark' : 'light';
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#17112a' : '#fff5fa');
      window.dispatchEvent(new CustomEvent('bustani-theme', { detail: dark }));
    };
    apply();
    if (s.theme === 'auto') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener?.('change', apply);
      return () => mq.removeEventListener?.('change', apply);
    }
  }, [state?.settings]);

  const update = useCallback((fn) => setState((prev) => {
    const next = structuredClone(prev);
    fn(next);
    return next;
  }), []);

  const api = useMemo(() => {
    if (!state) return null;
    return {
      state,
      update,
      setSetting: (k, v) => update((s) => { s.settings[k] = v; }),
      setProfile: (k, v) => update((s) => { s.profile[k] = v; }),
      /** تسجيل نشاط (يحدّث سلسلة الأيام والإحصاءات اليومية) */
      logActivity: ({ subject = 'general', correct = 0, wrong = 0, points = 0, stars = 0 } = {}) => update((s) => {
        const p = s.progress;
        const t = todayKey();
        if (p.lastActive !== t) {
          const gap = p.lastActive ? daysBetween(p.lastActive, t) : 99;
          p.streak = gap === 1 ? p.streak + 1 : 1;
          p.bestStreak = Math.max(p.bestStreak || 0, p.streak);
          p.lastActive = t;
        }
        const d = (p.daily[t] ||= { minutes: 0, activities: 0, correct: 0, wrong: 0, subjects: {} });
        d.activities += 1; d.correct += correct; d.wrong += wrong;
        d.subjects[subject] = (d.subjects[subject] || 0) + 1;
        p.points += points; p.stars += stars;
        checkBadges(s);
      }),
      addMinutes: (min = 1) => update((s) => {
        const t = todayKey();
        const d = (s.progress.daily[t] ||= { minutes: 0, activities: 0, correct: 0, wrong: 0, subjects: {} });
        d.minutes += min;
      }),
      addMistake: (m) => update((s) => {
        const key = m.key || m.q?.prompt;
        const list = s.progress.mistakes;
        const ex = list.find((x) => x.key === key && !x.fixed);
        if (ex) { ex.count = (ex.count || 1) + 1; ex.at = Date.now(); return; }
        list.unshift({ ...m, key, at: Date.now(), count: 1, fixed: false, streak: 0 });
        if (list.length > 200) list.length = 200;
      }),
      resolveMistake: (key, correct) => update((s) => {
        const m = s.progress.mistakes.find((x) => x.key === key && !x.fixed);
        if (!m) return;
        if (correct) { m.streak = (m.streak || 0) + 1; if (m.streak >= 2) m.fixed = true; }
        else m.streak = 0;
      }),
      saveLesson: (lessonId, { score, total }) => update((s) => {
        const pct = total ? score / total : 0;
        const stars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;
        const L = (s.progress.lessons[lessonId] ||= { stars: 0, best: 0, attempts: 0, level: 1 });
        L.attempts += 1; L.best = Math.max(L.best, pct); L.stars = Math.max(L.stars, stars); L.last = Date.now();
        // تكيّف مستوى الصعوبة
        if (pct >= 0.9) L.level = Math.min(3, (L.level || 1) + 1);
        else if (pct < 0.6) L.level = Math.max(1, (L.level || 1) - 1);
      }),
      reset: () => setState(defaultState()),
      replaceAll: (obj) => setState(merge(defaultState(), obj)),
    };
  }, [state, update]);

  if (!api) return <Splash />;
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

function Splash() {
  return (
    <div style={{ height: '100%', display: 'grid', placeItems: 'center', fontSize: 80 }}>🌸</div>
  );
}

export const useStore = () => useContext(Ctx);

// ===== الأوسمة =====
export const BADGES = [
  { id: 'first', icon: '🌱', name: 'البذرة الأولى', desc: 'أكملتِ أول نشاط', test: (p) => Object.keys(p.daily).length >= 1 },
  { id: 'streak3', icon: '🔥', name: 'ثلاثة أيام متتالية', desc: 'تعلمتِ ٣ أيام متتالية', test: (p) => p.bestStreak >= 3 },
  { id: 'streak7', icon: '🏅', name: 'أسبوع كامل', desc: 'تعلمتِ ٧ أيام متتالية', test: (p) => p.bestStreak >= 7 },
  { id: 'stars50', icon: '⭐', name: 'جامعة النجوم', desc: 'جمعتِ ٥٠ نجمة', test: (p) => p.stars >= 50 },
  { id: 'stars200', icon: '🌟', name: 'نجمة لامعة', desc: 'جمعتِ ٢٠٠ نجمة', test: (p) => p.stars >= 200 },
  { id: 'drops100', icon: '💧', name: 'ساقية الحديقة', desc: 'جمعتِ ١٠٠ قطرة', test: (p) => p.points >= 100 },
  { id: 'surah1', icon: '📖', name: 'حافظة صغيرة', desc: 'أتقنتِ أول سورة', test: (p) => countMasteredSurahs(p) >= 1 },
  { id: 'surah5', icon: '🕌', name: 'صديقة القرآن', desc: 'أتقنتِ ٥ سور', test: (p) => countMasteredSurahs(p) >= 5 },
  { id: 'lessons10', icon: '🎓', name: 'مجتهدة', desc: 'أكملتِ ١٠ دروس', test: (p) => Object.keys(p.lessons).length >= 10 },
  { id: 'perfect', icon: '💯', name: 'العلامة الكاملة', desc: '٣ نجوم في ٥ دروس', test: (p) => Object.values(p.lessons).filter((l) => l.stars >= 3).length >= 5 },
  { id: 'fixer', icon: '🛠️', name: 'أتعلم من أخطائي', desc: 'صححتِ ١٠ أخطاء', test: (p) => p.mistakes.filter((m) => m.fixed).length >= 10 },
  { id: 'homework', icon: '📸', name: 'واجبي ممتاز', desc: 'صححتِ ٣ واجبات', test: (p) => p.homework.length >= 3 },
  { id: 'gamer', icon: '🎮', name: 'لاعبة ذكية', desc: 'لعبتِ ١٠ ألعاب تعليمية', test: (p) => Object.entries(p.games || {}).filter(([k]) => !k.startsWith('compete-')).reduce((a, [, g]) => a + (g.plays || 0), 0) >= 10 },
  { id: 'champion', icon: '🏆', name: 'بطلة المسابقات', desc: 'شاركتِ في ٥ مسابقات', test: (p) => Object.entries(p.games || {}).filter(([k]) => k.startsWith('compete-')).reduce((a, [, g]) => a + (g.plays || 0), 0) >= 5 },
  { id: 'english', icon: '🔤', name: 'English Star', desc: '٣ نجوم في ٣ دروس إنجليزية', test: (p) => Object.entries(p.lessons).filter(([k, l]) => (k.startsWith('e-') || /^g\de-/.test(k)) && l.stars >= 3).length >= 3 },
];

export function countMasteredSurahs(p) {
  return Object.values(p.quran || {}).filter((s) => s.mastered).length;
}

function checkBadges(s) {
  const p = s.progress;
  for (const b of BADGES) {
    if (!p.badges.includes(b.id) && b.test(p)) {
      p.badges.push(b.id);
      p.newBadge = b.id;
    }
  }
}
