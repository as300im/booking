import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { useStore, todayKey, BADGES } from './lib/store.jsx';
import { NavCtx, ConfettiHost, ToastHost, Modal, toast, fireConfetti } from './components/ui.jsx';
import { stopSpeaking, onTtsError, openTtsInstall, checkArabicVoice } from './lib/speech.js';
import { stopAudio } from './lib/quranAudio.js';
import { isNative } from './lib/platform.js';
import { sfx } from './lib/sfx.js';
import { num } from './lib/arabic.js';
import { checkAndDownload, applyNow } from './lib/updater.js';
import { openExternal } from './lib/media.js';

import Onboarding from './screens/Onboarding.jsx';
import Home from './screens/Home.jsx';
import Subject from './screens/Subject.jsx';
import Lesson from './screens/Lesson.jsx';
import Practice from './screens/Practice.jsx';
import QuranList from './screens/QuranList.jsx';
import QuranSurah from './screens/QuranSurah.jsx';
import Homework from './screens/Homework.jsx';
import Teacher from './screens/Teacher.jsx';
import Garden from './screens/Garden.jsx';
import Mistakes from './screens/Mistakes.jsx';
import Parent from './screens/Parent.jsx';
import Videos from './screens/Videos.jsx';
import Writing from './screens/Writing.jsx';
import GamesHub from './screens/GamesHub.jsx';
import Books from './screens/Books.jsx';
import { Play, Compete } from './screens/Play.jsx';

const SCREENS = { home: Home, subject: Subject, lesson: Lesson, practice: Practice, quran: QuranList, surah: QuranSurah, homework: Homework, teacher: Teacher, garden: Garden, mistakes: Mistakes, parent: Parent, videos: Videos, writing: Writing, games: GamesHub, play: Play, compete: Compete, books: Books };
const TABS = [
  { id: 'home', icon: '🏠', label: 'الرئيسية' },
  { id: 'quran', icon: '📖', label: 'القرآن' },
  { id: 'homework', icon: '📸', label: 'واجبي', cam: true },
  { id: 'games', icon: '🎮', label: 'ألعاب' },
  { id: 'garden', icon: '🌷', label: 'حديقتي' },
];
const FULLSCREEN = new Set(['practice', 'surah', 'writing', 'play', 'compete']);

export default function App() {
  const store = useStore();
  const { state } = store;
  const [stack, setStack] = useState([{ name: 'home', params: {} }]);
  const [breakOn, setBreakOn] = useState(false);
  const [limitHit, setLimitHit] = useState(false);
  const [ttsWarn, setTtsWarn] = useState(false);
  const [upd, setUpd] = useState(null);
  const lastCheck = useRef(0);
  const activeMinutes = useRef(0);
  const top = stack[stack.length - 1];

  const nav = useMemo(() => ({
    go: (name, params = {}) => { stopSpeaking(); setStack((s) => [...s, { name, params }]); window.scrollTo(0, 0); },
    replace: (name, params = {}) => { stopSpeaking(); setStack((s) => [...s.slice(0, -1), { name, params }]); window.scrollTo(0, 0); },
    tab: (name) => { stopSpeaking(); stopAudio(); setStack([{ name, params: {} }]); window.scrollTo(0, 0); },
    back: () => { stopSpeaking(); stopAudio(); setStack((s) => (s.length > 1 ? s.slice(0, -1) : s[0].name !== 'home' ? [{ name: 'home', params: {} }] : s)); },
    current: top,
  }), [top]);

  // زر الرجوع في أندرويد
  const stackRef = useRef(stack);
  stackRef.current = stack;
  useEffect(() => {
    if (!isNative) return;
    const h = CapApp.addListener('backButton', () => {
      const s = stackRef.current;
      if (s.length > 1 || s[0].name !== 'home') nav.back();
      else CapApp.minimizeApp();
    });
    return () => { h.then((x) => x.remove()); };
  }, [nav]);

  useEffect(() => {
    if (isNative) SplashScreen.hide().catch(() => {});
    onTtsError(() => setTtsWarn(true));
    // التأكد من وجود صوت عربي على الجهاز
    if (isNative) setTimeout(() => { checkArabicVoice().then((ok) => { if (!ok) setTtsWarn(true); }); }, 2500);
  }, []);

  // التحديث التلقائي: عند التشغيل وعند العودة للتطبيق (كل ٣ ساعات على الأكثر)
  useEffect(() => {
    if (!isNative || state.settings.autoUpdate === false) return;
    const run = async () => {
      if (Date.now() - lastCheck.current < 3 * 3600 * 1000) return;
      lastCheck.current = Date.now();
      const r = await checkAndDownload();
      if (r.status === 'downloaded') setUpd(r);
      if (r.status === 'native') {
        let seen = '';
        try { seen = localStorage.getItem('bustani_native_prompt') || ''; } catch { /* تجاهل */ }
        if (seen !== String(r.latest.build)) setUpd(r);
      }
    };
    const t = setTimeout(run, 4000);
    const h = CapApp.addListener('appStateChange', (s) => { if (s.isActive) run(); });
    return () => { clearTimeout(t); h.then((x) => x.remove()); };
  }, [state.settings.autoUpdate]);

  // شريط الحالة حسب الوضع الداكن
  useEffect(() => {
    if (!isNative) return;
    const apply = (dark) => {
      StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: dark ? '#17112a' : '#fff5fa' }).catch(() => {});
    };
    apply(document.documentElement.dataset.theme === 'dark');
    const fn = (e) => apply(e.detail);
    window.addEventListener('bustani-theme', fn);
    return () => window.removeEventListener('bustani-theme', fn);
  }, []);

  // عدّاد وقت الاستخدام + استراحة العين + الحد اليومي
  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden) return;
      store.addMinutes(1);
      activeMinutes.current += 1;
      const every = state.settings.breakEvery;
      if (every && activeMinutes.current >= every) { activeMinutes.current = 0; setBreakOn(true); stopSpeaking(); stopAudio(); }
    }, 60000);
    return () => clearInterval(t);
  }, [state.settings.breakEvery]); // eslint-disable-line react-hooks/exhaustive-deps

  const todayMin = state.progress.daily[todayKey()]?.minutes || 0;
  useEffect(() => {
    const lim = state.settings.dailyLimit;
    if (lim && todayMin >= lim && !state.progress.unlockedToday?.includes?.(todayKey())) setLimitHit(true);
  }, [todayMin, state.settings.dailyLimit]); // eslint-disable-line react-hooks/exhaustive-deps

  // وسام جديد
  useEffect(() => {
    const b = state.progress.newBadge;
    if (b) {
      const badge = BADGES.find((x) => x.id === b);
      setTimeout(() => { fireConfetti(); sfx.win(); toast(`🎖️ وسام جديد: ${badge?.icon} ${badge?.name}`); }, 600);
      store.update((s) => { delete s.progress.newBadge; });
    }
  }, [state.progress.newBadge]); // eslint-disable-line react-hooks/exhaustive-deps

  const unlock = useCallback(() => {
    store.update((s) => { s.progress.unlockedToday = [todayKey()]; });
    setLimitHit(false);
  }, [store]);

  if (!state.onboarded) return <><Onboarding /><ToastHost /></>;

  const Screen = SCREENS[top.name] || Home;
  const tabName = stack[0].name;
  const full = FULLSCREEN.has(top.name);

  return (
    <NavCtx.Provider value={nav}>
      <div className="app">
        <main className={`screen ${full ? 'no-tabs' : ''}`} key={stack.length + top.name + JSON.stringify(top.params)}>
          <Screen {...top.params} />
        </main>
        {!full && (
          <nav className="tabbar">
            {TABS.map((t) => (
              <button key={t.id} className={`${tabName === t.id && stack.length === 1 ? 'on' : ''} ${t.cam ? 'cam' : ''}`}
                onClick={() => { sfx.tap(); nav.tab(t.id); }}>
                <span className="ti">{t.icon}</span>
                {!t.cam && <span>{t.label}</span>}
              </button>
            ))}
          </nav>
        )}
      </div>
      <ConfettiHost />
      <ToastHost />
      {breakOn && <EyeBreak onDone={() => setBreakOn(false)} />}
      {limitHit && <LimitReached onUnlock={unlock} pin={state.settings.pin} />}
      {upd?.status === 'downloaded' && (
        <div style={{ position: 'fixed', top: 'calc(10px + var(--safe-t))', insetInline: 12, zIndex: 150, display: 'flex', justifyContent: 'center' }}>
          <div className="bubble pop" style={{ flex: 'none', maxWidth: 620, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <span>✨ تحديث جديد جاهز! سيُطبَّق تلقائياً عند إغلاق التطبيق</span>
            <button className="btn sm" onClick={() => applyNow(upd.bundle)}>🔄 طبّقيه الآن</button>
            <button className="btn ghost sm" onClick={() => setUpd(null)}>لاحقاً</button>
          </div>
        </div>
      )}
      {upd?.status === 'native' && (
        <Modal onClose={() => { try { localStorage.setItem('bustani_native_prompt', String(upd.latest.build)); } catch { /* تجاهل */ } setUpd(null); }}>
          <h2>🎁 تحديث كبير متاح</h2>
          <p>هذا التحديث يضيف ميزات تحتاج تثبيت التطبيق مرة واحدة. حمّليه ثم افتحيه واضغطي «تحديث» — يبقى كل تقدّمكِ كما هو.</p>
          <div className="row">
            <button className="btn" onClick={() => { openExternal(upd.latest.apkUrl); setUpd(null); }}>📥 تحميل التحديث</button>
            <button className="btn ghost" onClick={() => { try { localStorage.setItem('bustani_native_prompt', String(upd.latest.build)); } catch { /* تجاهل */ } setUpd(null); }}>لاحقاً</button>
          </div>
        </Modal>
      )}
      {ttsWarn && (
        <Modal onClose={() => setTtsWarn(false)}>
          <h2>🔈 الصوت العربي غير مثبت</h2>
          <p>لكي يقرأ التطبيق الدروس بصوت عربي واضح: من إعدادات الجهاز ← الإدارة العامة ← تحويل النص إلى كلام، اختر محرك «Google» (خدمات الكلام من Google) ثم نزّل اللغة العربية.</p>
          <button className="btn block" onClick={() => { openTtsInstall(); setTtsWarn(false); }}>فتح إعدادات الصوت</button>
        </Modal>
      )}
    </NavCtx.Provider>
  );
}

function EyeBreak({ onDone }) {
  const [sec, setSec] = useState(20);
  useEffect(() => {
    const t = setInterval(() => setSec((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="overlay" style={{ background: 'var(--grad)' }}>
      <div className="modal center stack">
        <div style={{ fontSize: 90 }} className="mascot">👀</div>
        <h2>وقت استراحة العيون!</h2>
        <p style={{ fontSize: 20 }}>انظري إلى شيء بعيد من النافذة، ورمّشي بعينيكِ، وتمدّدي قليلاً 🙆‍♀️</p>
        <div className="q-big">{sec > 0 ? num(sec) : '✅'}</div>
        <button className="btn block" disabled={sec > 0} onClick={onDone}>{sec > 0 ? 'استريحي قليلاً...' : 'عدتُ نشيطة! 💪'}</button>
      </div>
    </div>
  );
}

function LimitReached({ onUnlock, pin }) {
  const [p, setP] = useState('');
  return (
    <div className="overlay">
      <div className="modal center stack">
        <div style={{ fontSize: 80 }}>🌙</div>
        <h2>انتهى وقت التعلّم لليوم</h2>
        <p>أحسنتِ اليوم! حان وقت اللعب والراحة مع العائلة 💕 نلتقي غداً.</p>
        <input className="input" inputMode="numeric" placeholder="رمز ولي الأمر للتمديد" value={p} onChange={(e) => setP(e.target.value)} />
        <button className="btn block" onClick={() => { if (!pin || p === pin) onUnlock(); else toast('الرمز غير صحيح'); }}>فتح (لولي الأمر)</button>
      </div>
    </div>
  );
}
