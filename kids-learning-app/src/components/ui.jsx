import { createContext, useContext, useEffect, useState } from 'react';
import { speak, stopSpeaking, onSpeakingChange, speakingKey } from '../lib/speech.js';
import { sfx } from '../lib/sfx.js';
import { num } from '../lib/arabic.js';

// ===== التنقل =====
export const NavCtx = createContext(null);
export const useNav = () => useContext(NavCtx);

// ===== النحلة "نحّولة" المساعدة =====
export function Mascot({ size = 84, mood = 'happy' }) {
  const mouth = mood === 'sad'
    ? <path d="M42 66 q8 -6 16 0" stroke="#5b3a1a" strokeWidth="3" fill="none" strokeLinecap="round" />
    : mood === 'wow'
      ? <ellipse cx="50" cy="66" rx="5" ry="6" fill="#5b3a1a" />
      : <path d="M40 62 q10 10 20 0" stroke="#5b3a1a" strokeWidth="3" fill="none" strokeLinecap="round" />;
  return (
    <svg className="mascot" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <ellipse cx="30" cy="30" rx="16" ry="22" fill="#e0f2fe" opacity=".9" transform="rotate(-25 30 30)" />
      <ellipse cx="70" cy="30" rx="16" ry="22" fill="#e0f2fe" opacity=".9" transform="rotate(25 70 30)" />
      <ellipse cx="50" cy="58" rx="32" ry="30" fill="#ffc93c" />
      <path d="M22 52 h56" stroke="#3b2a1a" strokeWidth="7" opacity=".85" />
      <path d="M20 68 h60" stroke="#3b2a1a" strokeWidth="7" opacity=".85" />
      <circle cx="50" cy="52" r="22" fill="#ffd966" />
      <circle cx="41" cy="50" r="5" fill="#3b2a1a" /><circle cx="59" cy="50" r="5" fill="#3b2a1a" />
      <circle cx="42.5" cy="48.5" r="1.6" fill="#fff" /><circle cx="60.5" cy="48.5" r="1.6" fill="#fff" />
      <circle cx="34" cy="59" r="4" fill="#ff8cc0" opacity=".7" /><circle cx="66" cy="59" r="4" fill="#ff8cc0" opacity=".7" />
      {mouth}
      <path d="M42 31 q-6 -12 -12 -14" stroke="#3b2a1a" strokeWidth="2.5" fill="none" />
      <path d="M58 31 q6 -12 12 -14" stroke="#3b2a1a" strokeWidth="2.5" fill="none" />
      <circle cx="30" cy="17" r="3.5" fill="#ff5fa2" /><circle cx="70" cy="17" r="3.5" fill="#ff5fa2" />
    </svg>
  );
}

export function MascotSays({ children, mood, size = 76, onSpeak }) {
  return (
    <div className="mascot-wrap">
      <Mascot size={size} mood={mood} />
      <div className="bubble">
        <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>{children}</div>
          {onSpeak && <SpeakButton text={onSpeak} small />}
        </div>
      </div>
    </div>
  );
}

// ===== شريط العنوان =====
export function TopBar({ title, sub, back = true, right, onBack }) {
  const nav = useNav();
  return (
    <div className="topbar">
      {back && (
        <button className="icon-btn" aria-label="رجوع" onClick={() => { sfx.tap(); stopSpeaking(); (onBack || nav.back)(); }}>➡️</button>
      )}
      <h1>{title}{sub && <span className="sub">{sub}</span>}</h1>
      {right}
    </div>
  );
}

// ===== زر النطق =====
export function SpeakButton({ text, lang = 'ar-SA', small, label }) {
  const key = `${lang}:${text}`;
  const [on, setOn] = useState(speakingKey() === key);
  useEffect(() => onSpeakingChange((k) => setOn(k === key)), [key]);
  return (
    <button
      className={`speak-btn ${on ? 'on' : ''}`}
      style={small ? { width: 42, height: 42, fontSize: 20 } : undefined}
      aria-label={label || 'استمعي'}
      onClick={(e) => { e.stopPropagation(); if (on) stopSpeaking(); else speak(text, { lang, key }); }}
    >{on ? '⏹️' : '🔊'}</button>
  );
}

export function Stars({ n = 0, of = 3 }) {
  return <span className="stars">{'⭐'.repeat(n)}<span style={{ opacity: .25 }}>{'⭐'.repeat(Math.max(0, of - n))}</span></span>;
}

export function ProgressRing({ value = 0, size = 64, stroke = 8, label, color = 'var(--primary)' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <span className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--line)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
          strokeDasharray={c} strokeDashoffset={c * (1 - v)} strokeLinecap="round" style={{ transition: 'stroke-dashoffset .6s' }} />
      </svg>
      <b>{label ?? num(Math.round(v * 100)) + '٪'}</b>
    </span>
  );
}

export function Modal({ children, onClose }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

// ===== قصاصات الاحتفال =====
let confettiFn = null;
export function fireConfetti() { confettiFn?.(); }
export function ConfettiHost() {
  const [bits, setBits] = useState([]);
  useEffect(() => {
    confettiFn = () => {
      const colors = ['#ff5fa2', '#ffc93c', '#8b5cf6', '#22c55e', '#0ea5e9', '#f97316'];
      const arr = Array.from({ length: 70 }, (_, i) => ({
        id: Date.now() + i,
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        dur: 1.6 + Math.random() * 1.4,
        color: colors[i % colors.length],
        rot: Math.random() * 360,
      }));
      setBits(arr);
      setTimeout(() => setBits([]), 3500);
    };
    return () => { confettiFn = null; };
  }, []);
  if (!bits.length) return null;
  return (
    <div className="confetti">
      {bits.map((b) => (
        <i key={b.id} style={{ left: `${b.left}%`, background: b.color, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, transform: `rotate(${b.rot}deg)` }} />
      ))}
    </div>
  );
}

// ===== رسائل منبثقة =====
let toastFn = null;
export function toast(msg) { toastFn?.(msg); }
export function ToastHost() {
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    let t;
    toastFn = (m) => { setMsg(m); clearTimeout(t); t = setTimeout(() => setMsg(null), 2800); };
    return () => { toastFn = null; };
  }, []);
  if (!msg) return null;
  return (
    <div style={{ position: 'fixed', top: 'calc(16px + var(--safe-t))', insetInline: 16, zIndex: 300, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
      <div className="bubble pop" style={{ flex: 'none', maxWidth: 560, textAlign: 'center' }}>{msg}</div>
    </div>
  );
}

export const PRAISE = ['أحسنتِ! 🌟', 'رائعة! 🎉', 'ممتاز يا بطلة! 💪', 'ما شاء الله! ✨', 'إجابة ذكية! 🧠', 'أنتِ نجمة! ⭐', 'برافو! 👏', 'جميل جداً! 🌸'];
export const ENCOURAGE = ['لا بأس، حاولي مرة أخرى 💪', 'قريبة جداً! فكّري قليلاً 🤔', 'الخطأ يعلّمنا، هيا نحاول 🌱', 'خذي نفساً وحاولي من جديد 🌈'];
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
