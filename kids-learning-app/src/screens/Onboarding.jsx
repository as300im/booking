import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { Mascot } from '../components/ui.jsx';
import { speak } from '../lib/speech.js';
import { sfx } from '../lib/sfx.js';
import { GRADE_NAMES } from '../data/subjects.js';

const AVATARS = ['👧', '🧕', '👸', '🦄', '🐱', '🐰', '🦋', '🌸', '🐼', '🦊'];
const ACCENTS = [
  { id: 'pink', name: 'وردي', c: '#ff5fa2' },
  { id: 'purple', name: 'بنفسجي', c: '#8b5cf6' },
  { id: 'peach', name: 'خوخي', c: '#fb7185' },
  { id: 'mint', name: 'نعناعي', c: '#14b8a6' },
  { id: 'sky', name: 'سماوي', c: '#3b82f6' },
];

export default function Onboarding() {
  const { update, state } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('👧');
  const [accent, setAccent] = useState(state.settings.accent);
  const [grade, setGrade] = useState(state.profile.grade || 2);

  const pickAccent = (id) => {
    setAccent(id);
    document.documentElement.dataset.accent = id;
    sfx.pop();
  };

  const finish = () => {
    update((s) => {
      s.profile.name = name.trim() || 'بطلتنا';
      s.profile.avatar = avatar;
      s.profile.grade = grade;
      s.settings.accent = accent;
      s.onboarded = true;
    });
    sfx.win();
    speak(`أهلاً بكِ يا ${name.trim() || 'بطلتنا'} في بستاني! هيا نتعلم ونلعب معاً`);
  };

  return (
    <div className="screen no-tabs" style={{ display: 'grid', placeItems: 'center' }}>
      <div className="card stack center" style={{ width: 'min(620px, 100%)', padding: 26 }}>
        {step === 0 && (
          <>
            <Mascot size={130} />
            <h1 style={{ fontFamily: 'var(--font-ui)', margin: 0, fontSize: 34 }}>أهلاً بكِ في بُستاني 🌸</h1>
            <p style={{ fontSize: 20 }}>أنا <b>نحّولة</b> 🐝 صديقتكِ! سأساعدكِ في دروسكِ، وفي حفظ القرآن الكريم، وفي حل واجباتكِ. وكلما تعلمتِ أكثر كبُرت حديقتكِ 🌷</p>
            <button className="btn xl block" onClick={() => { sfx.tap(); speak('أهلاً بكِ في بستاني! أنا نحّولة صديقتكِ'); setStep(1); }}>هيا نبدأ ⬅️</button>
          </>
        )}
        {step === 1 && (
          <>
            <div style={{ fontSize: 70 }}>{avatar}</div>
            <h2>ما اسمكِ الجميل؟</h2>
            <input className="input" style={{ fontSize: 26, textAlign: 'center' }} placeholder="اكتبي اسمكِ هنا" value={name} onChange={(e) => setName(e.target.value)} />
            <h3>اختاري صورتكِ</h3>
            <div className="row" style={{ justifyContent: 'center' }}>
              {AVATARS.map((a) => (
                <button key={a} className="icon-btn" style={{ width: 62, height: 62, fontSize: 36, outline: a === avatar ? '4px solid var(--primary)' : 'none' }} onClick={() => { sfx.pop(); setAvatar(a); }}>{a}</button>
              ))}
            </div>
            <button className="btn xl block" onClick={() => { sfx.tap(); setStep(2); }}>التالي ⬅️</button>
          </>
        )}
        {step === 2 && (
          <>
            <div style={{ fontSize: 64 }}>🎒</div>
            <h2>في أيّ صف أنتِ؟</h2>
            <div className="grid grid-3">
              {[1, 2, 3, 4, 5, 6].map((g) => (
                <button key={g} className={`btn ${grade === g ? '' : 'ghost'}`} style={{ minHeight: 72 }} onClick={() => { sfx.pop(); setGrade(g); }}>الصف {GRADE_NAMES[g]}</button>
              ))}
            </div>
            <p className="muted small">ستظهر لكِ دروس صفكِ وتمارينه، ويمكنكِ مراجعة دروس الصفوف الأخرى أيضاً.</p>
            <button className="btn xl block" onClick={() => { sfx.tap(); setStep(3); }}>التالي ⬅️</button>
          </>
        )}
        {step === 3 && (
          <>
            <h2>اختاري لونكِ المفضّل 🎨</h2>
            <div className="row" style={{ justifyContent: 'center', gap: 14 }}>
              {ACCENTS.map((a) => (
                <button key={a.id} onClick={() => pickAccent(a.id)} style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 66, height: 66, borderRadius: 22, background: a.c, boxShadow: accent === a.id ? `0 0 0 5px var(--card), 0 0 0 9px ${a.c}` : 'var(--shadow-sm)' }} />
                  <b>{a.name}</b>
                </button>
              ))}
            </div>
            <p className="muted">يمكنكِ تغيير اللون والوضع الليلي 🌙 لاحقاً من ركن ولي الأمر.</p>
            <button className="btn xl block" onClick={finish}>ابدئي التعلّم 🚀</button>
          </>
        )}
      </div>
    </div>
  );
}
