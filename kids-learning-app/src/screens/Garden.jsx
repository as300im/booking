import { useStore, BADGES, countMasteredSurahs } from '../lib/store.jsx';
import { TopBar, MascotSays } from '../components/ui.jsx';
import { num } from '../lib/arabic.js';

const FLOWERS = ['🌷', '🌸', '🌼', '🌻', '🌹', '🌺', '🪻', '💐'];
// مواضع ثابتة شبه عشوائية للأزهار
const spot = (i) => {
  const x = (i * 37 + 11) % 92;
  const row = Math.floor(i / 8);
  return { left: `${2 + x}%`, bottom: `${4 + (row % 4) * 9 + ((i * 7) % 5)}%` };
};

export default function Garden() {
  const { state } = useStore();
  const p = state.progress;
  const flowers = Math.min(60, Math.floor(p.points / 10));
  const toNext = 10 - (p.points % 10);
  const palms = Math.min(6, countMasteredSurahs(p));
  const butterflies = Math.min(5, Math.floor(p.stars / 20));

  return (
    <div className="stack">
      <TopBar back={false} title="🌷 حديقتي" sub="كل ١٠ قطرات ماء 💧 تزرع زهرة جديدة" />
      <div className="garden">
        <div style={{ position: 'absolute', top: 14, insetInlineEnd: 18, fontSize: 54 }}>☀️</div>
        <div style={{ position: 'absolute', top: 30, insetInlineStart: '20%', fontSize: 40, opacity: .9 }}>☁️</div>
        {Array.from({ length: butterflies }, (_, i) => (
          <div key={`b${i}`} className="flower" style={{ top: `${15 + i * 9}%`, left: `${15 + i * 16}%`, fontSize: 30, animationDuration: `${2 + i * 0.4}s` }}>🦋</div>
        ))}
        {Array.from({ length: palms }, (_, i) => (
          <div key={`p${i}`} className="flower" style={{ bottom: '40%', left: `${8 + i * 15}%`, fontSize: 64, animationDuration: '5s' }}>🌴</div>
        ))}
        {Array.from({ length: flowers }, (_, i) => (
          <div key={i} className="flower" style={{ ...spot(i), animationDelay: `${(i % 7) * 0.3}s` }}>{FLOWERS[i % FLOWERS.length]}</div>
        ))}
        {flowers === 0 && <div style={{ position: 'absolute', bottom: '18%', width: '100%', textAlign: 'center', fontSize: 50 }}>🌱</div>}
      </div>
      <MascotSays>
        عندكِ {num(p.points)} قطرة 💧 و {num(flowers)} زهرة. {toNext < 10 ? `باقي ${num(toNext)} قطرات للزهرة القادمة!` : ''} كل سورة تتقنينها تزرع نخلة 🌴، وكل ٢٠ نجمة تجلب فراشة 🦋
      </MascotSays>
      <div className="card">
        <h2>🎖️ أوسمتي</h2>
        <div className="grid grid-2 grid-md-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
          {BADGES.map((b) => {
            const has = p.badges.includes(b.id);
            return (
              <div key={b.id} className={`badge ${has ? '' : 'locked'}`}>
                <div className="bi">{b.icon}</div>
                <b>{b.name}</b>
                <div className="small muted">{b.desc}</div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="grid grid-3">
        <div className="card center"><div style={{ fontSize: 34 }}>🔥</div><b>{num(p.streak)}</b><div className="small muted">أيام متتالية</div></div>
        <div className="card center"><div style={{ fontSize: 34 }}>⭐</div><b>{num(p.stars)}</b><div className="small muted">نجمة</div></div>
        <div className="card center"><div style={{ fontSize: 34 }}>🏆</div><b>{num(p.bestStreak || 0)}</b><div className="small muted">أطول سلسلة</div></div>
      </div>
    </div>
  );
}
