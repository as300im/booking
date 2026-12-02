import { useStore } from '../lib/store.jsx';
import { useNav, TopBar, MascotSays } from '../components/ui.jsx';
import { GAMES } from '../games/Games.jsx';
import { num } from '../lib/arabic.js';
import { sfx } from '../lib/sfx.js';

export default function GamesHub() {
  const { state } = useStore();
  const nav = useNav();
  const games = state.progress.games || {};
  const plays = (id) => Object.entries(games).filter(([k]) => k.startsWith(id)).reduce((a, [, v]) => a + (v.plays || 0), 0);
  return (
    <div className="stack">
      <TopBar back={false} title="🎮 العبي وتعلّمي" sub="ألعاب تدرّبكِ على القراءة والكتابة والحساب" />
      <MascotSays>كل لعبة تمنحكِ قطرات ماء لحديقتكِ 💧 وتجعلكِ أذكى وأسرع 🌟</MascotSays>
      <button className="game-card" style={{ background: 'linear-gradient(135deg,#f59e0b,#ef4444)', minHeight: 130, width: '100%' }} onClick={() => { sfx.tap(); nav.go('compete'); }}>
        <span className="gi">🏆</span><b>المسابقات</b><small>القرآن، لغتي، العلوم، ديني، English، الرياضيات — وتحدّي العائلة 👨‍👩‍👧</small>
      </button>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))' }}>
        {GAMES.map((g) => (
          <button key={g.id} className="game-card" style={{ background: g.color }} onClick={() => { sfx.tap(); nav.go('play', { id: g.id }); }}>
            <span className="gi">{g.icon}</span><b>{g.name}</b><small>{g.desc}</small>
            {plays(g.id) > 0 && <small>🎯 لعبتِ {num(plays(g.id))} مرة</small>}
          </button>
        ))}
        <button className="game-card" style={{ background: '#64748b' }} onClick={() => { sfx.tap(); nav.go('writing'); }}>
          <span className="gi">✍️</span><b>لوح الكتابة</b><small>تتبّعي الحروف والأرقام وارسمي</small>
        </button>
      </div>
    </div>
  );
}
