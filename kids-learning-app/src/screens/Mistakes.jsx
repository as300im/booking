import { useStore } from '../lib/store.jsx';
import { useNav, TopBar, MascotSays } from '../components/ui.jsx';
import { ALL_SUBJECTS } from '../data/subjects.js';
import { fmtDigits, num } from '../lib/arabic.js';

export default function Mistakes() {
  const { state, update } = useStore();
  const nav = useNav();
  const open = state.progress.mistakes.filter((m) => !m.fixed);
  const fixed = state.progress.mistakes.filter((m) => m.fixed).length;
  const groups = {};
  open.forEach((m) => { (groups[m.subject] ||= []).push(m); });

  return (
    <div className="stack">
      <TopBar title="📒 دفتر أخطائي" sub="الخطأ فرصة لنتعلّم 🌱" />
      <MascotSays>
        {open.length ? `عندكِ ${num(open.length)} سؤالاً نتدرّب عليها. عندما تجيبين عن السؤال صحيحاً مرتين يختفي من الدفتر ✨` : 'دفتركِ نظيف! أنتِ رائعة 🎉'}
        {fixed > 0 && <div className="small muted">صحّحتِ {num(fixed)} خطأً حتى الآن 💪</div>}
      </MascotSays>
      {open.length > 0 && <button className="btn xl block" onClick={() => nav.go('practice', { mode: 'mistakes' })}>🔁 راجعي أخطائي الآن</button>}
      {Object.entries(groups).map(([sid, list]) => {
        const s = ALL_SUBJECTS.find((x) => x.id === sid);
        return (
          <div key={sid} className="card">
            <h3>{s ? `${s.emoji} ${s.name}` : '📝 أخرى'} ({num(list.length)})</h3>
            {list.slice(0, 12).map((m) => (
              <div key={m.key} className="toggle">
                <span style={{ flex: 1 }}>{fmtDigits(m.q?.prompt)} {m.q?.big ? fmtDigits(m.q.big) : ''} {m.q?.target ? `«${m.q.target}»` : ''}</span>
                <span className="small muted">×{num(m.count || 1)}</span>
              </div>
            ))}
          </div>
        );
      })}
      {state.progress.mistakes.length > 0 && (
        <button className="btn ghost sm" onClick={() => update((s) => { s.progress.mistakes = s.progress.mistakes.filter((m) => !m.fixed); })}>🧹 حذف الأخطاء المصحّحة</button>
      )}
    </div>
  );
}
