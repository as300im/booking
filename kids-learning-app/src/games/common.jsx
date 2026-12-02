// أدوات مشتركة للألعاب: الشريط العلوي، شاشة النهاية، حفظ الأرقام القياسية
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { num } from '../lib/arabic.js';
import { sfx } from '../lib/sfx.js';
import { fireConfetti, Stars } from '../components/ui.jsx';
import { stopSpeaking } from '../lib/speech.js';

export function useCountdown(seconds, running, onEnd) {
  const [left, setLeft] = useState(seconds);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  useEffect(() => { setLeft(seconds); }, [seconds]);
  useEffect(() => {
    if (!running) return;
    if (left <= 0) { endRef.current?.(); return; }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left, running]);
  return [left, setLeft];
}

export function Hud({ title, score, left, total, onExit, extra }) {
  return (
    <div className="game-hud">
      <button className="icon-btn" onClick={() => { stopSpeaking(); onExit(); }} aria-label="خروج">✖️</button>
      <span className="pill">{title}</span>
      {total ? <div className="timer-bar"><i style={{ width: `${(left / total) * 100}%` }} /></div> : <span className="spacer" />}
      {total ? <span className="pill">⏱️ {num(left)}</span> : null}
      {extra}
      <span className="pill">⭐ {num(score)}</span>
    </div>
  );
}

/** حفظ النتيجة وإرجاع الرقم القياسي السابق */
export function useRecord(gameId) {
  const store = useStore();
  const prev = store.state.progress.games?.[gameId]?.best || 0;
  const save = (score, { subject = 'games', correct = 0, wrong = 0 } = {}) => {
    store.update((s) => {
      const g = ((s.progress.games ||= {})[gameId] ||= { best: 0, plays: 0 });
      g.plays += 1; g.best = Math.max(g.best, score);
    });
    store.logActivity({ subject, correct, wrong, points: Math.min(15, Math.round(score / 20) + 2), stars: score > prev ? 1 : 0 });
  };
  return [prev, save];
}

export function EndScreen({ score, best, stars, msg, onReplay, onExit, children }) {
  useEffect(() => { if (stars >= 2) { sfx.win(); fireConfetti(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="card center stack" style={{ padding: 26 }}>
      <div className="medal">{stars >= 3 ? '🏆' : stars === 2 ? '🥈' : stars === 1 ? '🥉' : '💪'}</div>
      <h2>{msg || (score > best ? 'رقم قياسي جديد! 🎉' : 'أحسنتِ!')}</h2>
      <div style={{ fontSize: 36 }}><Stars n={stars} /></div>
      <p style={{ fontSize: 22, fontWeight: 800 }}>النتيجة: {num(score)} {best ? <span className="muted small">— أفضل نتيجة سابقة: {num(best)}</span> : null}</p>
      {children}
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn" onClick={onReplay}>🔁 العبي مرة أخرى</button>
        <button className="btn ghost" onClick={onExit}>✅ تم</button>
      </div>
    </div>
  );
}
