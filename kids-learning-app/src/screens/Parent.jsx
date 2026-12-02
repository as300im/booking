import { useEffect, useMemo, useState } from 'react';
import { useStore, todayKey } from '../lib/store.jsx';
import { TopBar, toast, Modal } from '../components/ui.jsx';
import { ALL_SUBJECTS, GRADE_NAMES, gradeLabel } from '../data/subjects.js';
import { RECITERS, planFor } from '../data/quranMeta.js';
import { AI_MODELS, testKey, friendlyError } from '../lib/ai.js';
import { num } from '../lib/arabic.js';
import { checkArabicVoice, openTtsInstall } from '../lib/speech.js';
import { checkAndDownload, applyNow, nativeInfo, WEB_BUILD } from '../lib/updater.js';
import { openExternal } from '../lib/media.js';

const SURAH_NAMES = { 1: 'الفاتحة', 58: 'المجادلة', 59: 'الحشر', 60: 'الممتحنة', 61: 'الصف', 62: 'الجمعة', 63: 'المنافقون', 64: 'التغابن', 65: 'الطلاق', 66: 'التحريم', 67: 'الملك', 68: 'القلم', 69: 'الحاقة', 70: 'المعارج', 71: 'نوح', 72: 'الجن', 73: 'المزمل', 74: 'المدثر', 75: 'القيامة', 76: 'الإنسان', 77: 'المرسلات', 78: 'النبأ', 79: 'النازعات', 80: 'عبس', 81: 'التكوير', 82: 'الانفطار', 83: 'المطففين', 84: 'الانشقاق', 85: 'البروج', 86: 'الطارق', 87: 'الأعلى', 88: 'الغاشية', 89: 'الفجر', 90: 'البلد', 91: 'الشمس', 92: 'الليل', 93: 'الضحى', 94: 'الشرح', 95: 'التين', 96: 'العلق', 97: 'القدر', 98: 'البينة', 99: 'الزلزلة', 100: 'العاديات', 101: 'القارعة', 102: 'التكاثر', 103: 'العصر', 104: 'الهمزة', 105: 'الفيل', 106: 'قريش', 107: 'الماعون', 108: 'الكوثر', 109: 'الكافرون', 110: 'النصر', 111: 'المسد', 112: 'الإخلاص', 113: 'الفلق', 114: 'الناس' };

export default function Parent() {
  const { state } = useStore();
  const [ok, setOk] = useState(false);
  if (!ok) return <Gate pin={state.settings.pin} onPass={() => setOk(true)} />;
  return <ParentHome />;
}

function Gate({ pin, onPass }) {
  const [v, setV] = useState('');
  const q = useMemo(() => { const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4); return { a, b }; }, []);
  const check = () => {
    if (pin ? v === pin : Number(v) === q.a * q.b) onPass();
    else toast('غير صحيح');
  };
  return (
    <div className="stack">
      <TopBar title="🔒 ركن ولي الأمر" />
      <div className="card center stack">
        <div style={{ fontSize: 60 }}>👨‍👩‍👧</div>
        <h2>{pin ? 'أدخل الرمز السري' : `للتأكد أنك ولي الأمر: كم ناتج ${q.a} × ${q.b}؟`}</h2>
        <input className="input" style={{ fontSize: 28, textAlign: 'center', direction: 'ltr' }} inputMode="numeric" type={pin ? 'password' : 'text'} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && check()} />
        <button className="btn block" onClick={check}>دخول</button>
      </div>
    </div>
  );
}

function ParentHome() {
  const store = useStore();
  const { state, setSetting, setProfile, update } = store;
  const s = state.settings;
  const p = state.progress;
  const [tab, setTab] = useState('report');
  const [testing, setTesting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importText, setImportText] = useState('');

  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return todayKey(d); });
  const maxMin = Math.max(10, ...days.map((d) => p.daily[d]?.minutes || 0));
  const week = days.map((d) => p.daily[d] || { minutes: 0, correct: 0, wrong: 0, subjects: {} });
  const totalCorrect = week.reduce((a, d) => a + d.correct, 0);
  const totalWrong = week.reduce((a, d) => a + d.wrong, 0);
  const acc = totalCorrect + totalWrong ? totalCorrect / (totalCorrect + totalWrong) : 0;
  const subjCount = {};
  week.forEach((d) => Object.entries(d.subjects || {}).forEach(([k, v]) => { subjCount[k] = (subjCount[k] || 0) + v; }));
  const quranAyahs = Object.values(p.quran || {}).reduce((a, x) => a + Object.values(x.ayahs || {}).filter((y) => y.ok >= 1 || y.mem >= 0.8).length, 0);
  const mastered = Object.entries(p.quran || {}).filter(([, v]) => v.mastered).map(([k]) => SURAH_NAMES[k] || k);
  const weakLessons = Object.entries(p.lessons).filter(([, l]) => l.best < 0.6).length;
  const plan = s.customPlan?.length ? s.customPlan : planFor(state.profile.grade || 2, s.semester || 1);

  const doTest = async () => {
    setTesting(true);
    try { const r = await testKey(state); toast(`✅ المفتاح يعمل: ${r}`); } catch (e) { toast(`❌ ${friendlyError(e)}`); }
    setTesting(false);
  };

  const exportData = async () => {
    const json = JSON.stringify({ ...state, settings: { ...state.settings, aiKey: '', ytKey: '', pin: '' } });
    try { await navigator.clipboard.writeText(json); toast('تم نسخ النسخة الاحتياطية 📋 احفظها في الملاحظات'); } catch { setImportText(json); toast('انسخ النص من المربع أدناه'); }
  };
  const importData = () => {
    try {
      const obj = JSON.parse(importText);
      store.replaceAll({ ...obj, settings: { ...obj.settings, aiKey: s.aiKey, ytKey: s.ytKey, pin: s.pin } });
      toast('تمت الاستعادة ✅');
    } catch { toast('النص غير صالح'); }
  };

  return (
    <div className="stack">
      <TopBar title="👨‍👩‍👧 ركن ولي الأمر" sub={`${state.profile.name} — ${gradeLabel(state.profile.grade)}`} />
      <div className="pill-tabs">
        {[['report', '📊 التقرير'], ['child', '👧 الطفلة والمظهر'], ['quran', '📖 القرآن'], ['ai', '🤖 الذكاء الاصطناعي'], ['safety', '⏱️ الوقت والأمان'], ['update', '🔄 التحديثات'], ['data', '💾 البيانات']].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'report' && (
        <>
          <div className="grid grid-2 grid-md-4">
            <Stat icon="⏱️" v={`${num(p.daily[todayKey()]?.minutes || 0)} د`} l="وقت التعلّم اليوم" />
            <Stat icon="🎯" v={`${num(Math.round(acc * 100))}٪`} l="دقة الإجابات (أسبوع)" />
            <Stat icon="📖" v={num(quranAyahs)} l="آيات تمّ ترديدها/حفظها" />
            <Stat icon="📒" v={num(p.mistakes.filter((m) => !m.fixed).length)} l="أخطاء تحتاج مراجعة" />
          </div>
          <div className="card">
            <h3>دقائق التعلّم خلال الأسبوع</h3>
            <div className="bar-chart">
              {days.map((d, i) => (
                <div key={d} className="bc">
                  <b>{num(week[i].minutes)}</b>
                  <i style={{ height: `${(week[i].minutes / maxMin) * 100}px` }} />
                  <span>{new Date(d).toLocaleDateString('ar-SA', { weekday: 'short' })}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h3>النشاط حسب المادة (أسبوع)</h3>
            {Object.keys(subjCount).length === 0 && <p className="muted">لا يوجد نشاط بعد.</p>}
            {Object.entries(subjCount).sort((a, b) => b[1] - a[1]).map(([k, v]) => {
              const sub = ALL_SUBJECTS.find((x) => x.id === k);
              const name = sub ? `${sub.emoji} ${sub.name}` : k === 'homework' ? '📸 الواجبات' : k === 'daily' ? '⚡ تحدي اليوم' : k === 'review' ? '📒 مراجعة الأخطاء' : k;
              return <div key={k} className="toggle"><span>{name}</span><b>{num(v)} نشاط</b></div>;
            })}
          </div>
          <div className="card">
            <h3>📖 القرآن الكريم</h3>
            <p>السور المتقنة: {mastered.length ? mastered.join('، ') : 'لا يوجد بعد'}</p>
            <p className="muted small">دروس تحتاج تعزيزاً (أقل من ٦٠٪): {num(weakLessons)}</p>
          </div>
          {p.homework.length > 0 && (
            <div className="card">
              <h3>📸 ملاحظات المعلمة الذكية على الواجبات</h3>
              {p.homework.slice(0, 6).map((h, i) => (
                <div key={i} className="toggle" style={{ display: 'block' }}>
                  <b>{new Date(h.at).toLocaleDateString('ar-SA')} — {h.subject}</b> {h.mode === 'check' && `(${num(h.correct)}/${num(h.total)} صحيحة)`}
                  <div className="small">{h.parent_note}</div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'child' && (
        <div className="card">
          <label className="field"><span>اسم الطفلة</span><input className="input" value={state.profile.name} onChange={(e) => setProfile('name', e.target.value)} /></label>
          <label className="field"><span>المدينة</span><input className="input" value={state.profile.city} onChange={(e) => setProfile('city', e.target.value)} /></label>
          <Seg label="الصف الدراسي" value={state.profile.grade} onChange={(v) => setProfile('grade', v)} options={[1, 2, 3, 4, 5, 6].map((g) => [g, GRADE_NAMES[g]])} />
          <Seg label="الفصل الدراسي الحالي" value={s.semester} onChange={(v) => setSetting('semester', v)} options={[[1, 'الأول'], [2, 'الثاني']]} />
          <Seg label="الوضع" value={s.theme} onChange={(v) => setSetting('theme', v)} options={[['auto', '🌓 تلقائي'], ['light', '☀️ نهاري'], ['dark', '🌙 ليلي']]} />
          <Seg label="اللون" value={s.accent} onChange={(v) => setSetting('accent', v)} options={[['pink', '🩷 وردي'], ['purple', '💜 بنفسجي'], ['peach', '🧡 خوخي'], ['mint', '💚 نعناعي'], ['sky', '💙 سماوي']]} />
          <Seg label="شكل الأرقام" value={s.arabicDigits} onChange={(v) => setSetting('arabicDigits', v)} options={[[true, '١٢٣ (كالكتاب المدرسي)'], [false, '123']]} />
          <Seg label="سرعة الصوت" value={s.ttsRate} onChange={(v) => setSetting('ttsRate', v)} options={[[0.75, '🐢 بطيء'], [0.9, 'عادي'], [1.05, '🐇 سريع']]} />
          <Toggle label="قراءة الأسئلة تلقائياً بصوت" value={s.autoRead !== false} onChange={(v) => setSetting('autoRead', v)} />
          <Toggle label="المؤثرات الصوتية" value={s.sfx} onChange={(v) => setSetting('sfx', v)} />
          <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={async () => { const okv = await checkArabicVoice(); if (okv) toast('الصوت العربي مثبت ✅'); else openTtsInstall(); }}>🔈 فحص الصوت العربي</button>
        </div>
      )}

      {tab === 'quran' && (
        <div className="card">
          <label className="field"><span>القارئ</span>
            <select className="input" value={s.reciter} onChange={(e) => setSetting('reciter', e.target.value)}>
              {RECITERS.map((r) => <option key={r.id} value={r.id}>{r.name} — {r.note}</option>)}
            </select>
          </label>
          <Seg label="حجم خط المصحف" value={s.quranFont} onChange={(v) => setSetting('quranFont', v)} options={[['normal', 'عادي'], ['big', 'كبير'], ['xbig', 'كبير جداً']]} />
          <Seg label="تكرار الآية في وضع الاستماع" value={s.repeatCount} onChange={(v) => setSetting('repeatCount', v)} options={[[1, '١'], [3, '٣'], [5, '٥']]} />
          <h3 style={{ marginTop: 16 }}>سور المقرّر (حسب خطة المدرسة)</h3>
          <p className="small muted">اختر السور المطلوبة هذا الفصل (الخطة الافتراضية مقترحة حسب الصف، ويمكن تعديلها حسب خطة المدرسة). وكل سور المصحف متاحة في قسم «كل السور».</p>
          <div className="row">
            {Object.entries(SURAH_NAMES).map(([n, name]) => {
              const on = plan.includes(+n);
              return <button key={n} className={`chip ${on ? 'on' : ''}`} onClick={() => setSetting('customPlan', on ? plan.filter((x) => x !== +n) : [...plan, +n].sort((a, b) => b - a))}>{name}</button>;
            })}
          </div>
          <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => setSetting('customPlan', [])}>↩️ الرجوع للخطة الافتراضية</button>
        </div>
      )}

      {tab === 'ai' && (
        <div className="card">
          <h3>🤖 المعلمة الذكية (Claude)</h3>
          <p className="small">تُستخدم لتصحيح صور الواجبات، وشرح الحلول، والإجابة عن الأسئلة، وشرح معاني الآيات. أنشئ مفتاح API من حسابك في Claude Console على موقع Anthropic، والصقه هنا. المفتاح يُحفظ على هذا الجهاز فقط، والتكلفة تُحتسب على حسابك حسب الاستخدام.</p>
          <label className="field"><span>مفتاح Claude API</span>
            <input className="input" style={{ direction: 'ltr' }} type="password" placeholder="sk-ant-..." value={s.aiKey} onChange={(e) => setSetting('aiKey', e.target.value)} />
          </label>
          <label className="field"><span>النموذج</span>
            <select className="input" value={s.aiModel} onChange={(e) => setSetting('aiModel', e.target.value)}>
              {AI_MODELS.map((m) => <option key={m.id} value={m.id}>{m.name} — {m.note}</option>)}
            </select>
          </label>
          <button className="btn sm" disabled={!s.aiKey || testing} onClick={doTest}>{testing ? '...جاري الاختبار' : '🧪 اختبار المفتاح'}</button>
          <Toggle label="السماح بزر «حلّي التمرين» (الحل الكامل)" value={s.allowSolve} onChange={(v) => setSetting('allowSolve', v)} />
          <h3 style={{ marginTop: 18 }}>🎬 يوتيوب (اختياري)</h3>
          <p className="small">لعرض فيديوهات الدروس داخل التطبيق مع البحث الآمن، أضف مفتاح YouTube Data API v3 من Google Cloud. بدونه تُفتح الفيديوهات في تطبيق يوتيوب.</p>
          <input className="input" style={{ direction: 'ltr' }} type="password" placeholder="AIza..." value={s.ytKey} onChange={(e) => setSetting('ytKey', e.target.value)} />
        </div>
      )}

      {tab === 'safety' && (
        <div className="card">
          <Seg label="تذكير استراحة العين كل" value={s.breakEvery} onChange={(v) => setSetting('breakEvery', v)} options={[[0, 'إيقاف'], [15, '١٥ د'], [20, '٢٠ د'], [30, '٣٠ د']]} />
          <Seg label="الحد اليومي للاستخدام" value={s.dailyLimit} onChange={(v) => setSetting('dailyLimit', v)} options={[[0, 'بلا حد'], [30, '٣٠ د'], [45, '٤٥ د'], [60, 'ساعة'], [90, 'ساعة ونصف']]} />
          <label className="field" style={{ marginTop: 14 }}><span>الرمز السري لولي الأمر (٤ أرقام)</span>
            <input className="input" style={{ direction: 'ltr' }} inputMode="numeric" maxLength={6} value={s.pin} onChange={(e) => setSetting('pin', e.target.value.replace(/\D/g, ''))} placeholder="بدون رمز: سؤال حسابي" />
          </label>
        </div>
      )}

      {tab === 'update' && <Updates autoUpdate={s.autoUpdate !== false} setAuto={(v) => setSetting('autoUpdate', v)} />}

      {tab === 'data' && (
        <div className="card stack">
          <p className="small">كل البيانات محفوظة على هذا الجهاز. يمكنك أخذ نسخة احتياطية (بدون المفاتيح) واستعادتها لاحقاً.</p>
          <button className="btn soft" onClick={exportData}>📤 نسخ نسخة احتياطية</button>
          <textarea className="input" rows={3} style={{ direction: 'ltr' }} placeholder="الصق النسخة الاحتياطية هنا للاستعادة" value={importText} onChange={(e) => setImportText(e.target.value)} />
          <button className="btn ghost" disabled={!importText} onClick={importData}>📥 استعادة</button>
          <button className="btn danger" onClick={() => setConfirmReset(true)}>🗑️ مسح كل التقدّم</button>
        </div>
      )}

      {confirmReset && (
        <Modal onClose={() => setConfirmReset(false)}>
          <h2>متأكد؟</h2>
          <p>سيتم حذف كل النجوم والحديقة والتقدّم. لا يمكن التراجع.</p>
          <div className="row">
            <button className="btn danger" onClick={() => { update((x) => { x.progress = { ...x.progress, points: 0, stars: 0, streak: 0, bestStreak: 0, lastActive: null, daily: {}, lessons: {}, quran: {}, mistakes: [], badges: [], homework: [], garden: [] }; x.chat = []; }); setConfirmReset(false); toast('تم المسح'); }}>نعم، امسح</button>
            <button className="btn ghost" onClick={() => setConfirmReset(false)}>إلغاء</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Updates({ autoUpdate, setAuto }) {
  const [info, setInfo] = useState(null);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { nativeInfo().then(setInfo).catch(() => {}); }, []);
  const check = async () => { setBusy(true); setRes(await checkAndDownload()); setBusy(false); };
  const msg = !res ? '' : {
    web: 'التحديث التلقائي يعمل داخل التطبيق المثبّت على الجهاز فقط.',
    uptodate: '✅ لديكِ أحدث نسخة.',
    downloaded: `✨ تم تنزيل التحديث (${res.latest?.name || ''}) وسيُطبَّق عند إغلاق التطبيق.`,
    native: '🎁 يوجد تحديث يحتاج تثبيت التطبيق مرة واحدة.',
    error: `تعذّر التحقق الآن (تأكدي من الإنترنت). ${res.error || ''}`,
  }[res.status];
  return (
    <div className="card stack">
      <h3>🔄 التحديث التلقائي</h3>
      <p className="small">التطبيق يتحقق من التحديثات عند فتحه، وينزّل الدروس والميزات الجديدة في الخلفية، ثم يطبّقها تلقائياً عند إغلاقه — بدون إعادة تثبيت. أما التحديثات النادرة التي تغيّر أجزاء أندرويد الأساسية فتحتاج تثبيتاً بضغطة واحدة.</p>
      <div className="toggle"><span>التحديث التلقائي</span><button className={`switch ${autoUpdate ? 'on' : ''}`} onClick={() => setAuto(!autoUpdate)} aria-label="التحديث التلقائي" /></div>
      <div className="small muted">إصدار التطبيق: {info?.version || '—'} — إصدار المحتوى: {WEB_BUILD || 'تجريبي'}</div>
      <button className="btn" disabled={busy} onClick={check}>{busy ? '...جاري التحقق' : '🔍 التحقق من التحديثات الآن'}</button>
      {msg && <div className="notice">{msg}</div>}
      {res?.status === 'downloaded' && <button className="btn ok" onClick={() => applyNow(res.bundle)}>🔄 طبّقي التحديث الآن</button>}
      {res?.status === 'native' && <button className="btn warn" onClick={() => openExternal(res.latest.apkUrl)}>📥 تحميل التحديث وتثبيته</button>}
    </div>
  );
}

function Stat({ icon, v, l }) {
  return <div className="card center"><div style={{ fontSize: 30 }}>{icon}</div><div style={{ fontSize: 26, fontWeight: 800, fontFamily: 'var(--font-ui)' }}>{v}</div><div className="small muted">{l}</div></div>;
}
function Seg({ label, value, onChange, options }) {
  return (
    <div className="field">
      <span>{label}</span>
      <div className="seg">{options.map(([v, l]) => <button key={String(v)} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}</div>
    </div>
  );
}
function Toggle({ label, value, onChange }) {
  return (
    <div className="toggle">
      <span>{label}</span>
      <button className={`switch ${value ? 'on' : ''}`} onClick={() => onChange(!value)} aria-label={label} />
    </div>
  );
}
