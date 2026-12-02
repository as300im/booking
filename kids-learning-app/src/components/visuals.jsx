// رسومات تعليمية للرياضيات (منهج: محسوس ← مصوّر ← مجرّد)
import { num } from '../lib/arabic.js';

/** مكعبات القيمة المنزلية: مئات، عشرات، آحاد */
export function Blocks({ hundreds = 0, tens = 0, ones = 0, scale = 1 }) {
  const u = 12 * scale;
  const items = [];
  let x = 4;
  for (let h = 0; h < hundreds; h++) {
    items.push(
      <g key={`h${h}`} transform={`translate(${x},4)`}>
        <rect width={u * 10} height={u * 10} rx="3" fill="#f59e0b" stroke="#b45309" strokeWidth="1.5" />
        {Array.from({ length: 9 }, (_, i) => <line key={`a${i}`} x1={(i + 1) * u} y1="0" x2={(i + 1) * u} y2={u * 10} stroke="#b45309" strokeWidth=".6" />)}
        {Array.from({ length: 9 }, (_, i) => <line key={`b${i}`} y1={(i + 1) * u} x1="0" y2={(i + 1) * u} x2={u * 10} stroke="#b45309" strokeWidth=".6" />)}
      </g>,
    );
    x += u * 10 + 10;
  }
  for (let t = 0; t < tens; t++) {
    items.push(
      <g key={`t${t}`} transform={`translate(${x},4)`}>
        <rect width={u} height={u * 10} rx="3" fill="#8b5cf6" stroke="#5b21b6" strokeWidth="1.5" />
        {Array.from({ length: 9 }, (_, i) => <line key={i} y1={(i + 1) * u} x1="0" y2={(i + 1) * u} x2={u} stroke="#5b21b6" strokeWidth=".8" />)}
      </g>,
    );
    x += u + 6;
  }
  x += 6;
  for (let o = 0; o < ones; o++) {
    const col = Math.floor(o / 5);
    const row = o % 5;
    items.push(<rect key={`o${o}`} x={x + col * (u + 4)} y={4 + u * 10 - (row + 1) * (u + 4) + 4} width={u} height={u} rx="2" fill="#ff5fa2" stroke="#be185d" strokeWidth="1.5" />);
  }
  if (ones) x += Math.ceil(ones / 5) * (u + 4);
  const w = Math.max(x + 4, 60);
  return (
    <svg viewBox={`0 0 ${w} ${u * 10 + 8}`} style={{ width: '100%', maxWidth: Math.min(w * 1.4, 560), height: 'auto' }} role="img" aria-label="مكعبات">
      {items}
    </svg>
  );
}

/** ساعة عقارب */
export function Clock({ h = 3, m = 0, size = 220 }) {
  const cx = 100, cy = 100;
  const minA = (m / 60) * 2 * Math.PI;
  const hourA = (((h % 12) + m / 60) / 12) * 2 * Math.PI;
  const hand = (a, len) => [cx + Math.sin(a) * len, cy - Math.cos(a) * len];
  const [hx, hy] = hand(hourA, 48);
  const [mx, my] = hand(minA, 72);
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="ساعة">
      <circle cx={cx} cy={cy} r="94" fill="var(--card)" stroke="var(--primary)" strokeWidth="8" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * 2 * Math.PI;
        const r1 = i % 5 === 0 ? 78 : 84;
        return <line key={i} x1={cx + Math.sin(a) * r1} y1={cy - Math.cos(a) * r1} x2={cx + Math.sin(a) * 88} y2={cy - Math.cos(a) * 88} stroke="var(--ink-2)" strokeWidth={i % 5 === 0 ? 3 : 1} />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const a = (n / 12) * 2 * Math.PI;
        return <text key={n} x={cx + Math.sin(a) * 64} y={cy - Math.cos(a) * 64 + 7} textAnchor="middle" fontSize="20" fontWeight="800" fill="var(--ink)" fontFamily="Baloo Bhaijaan 2">{num(n)}</text>;
      })}
      <line x1={cx} y1={cy} x2={hx} y2={hy} stroke="#ff5fa2" strokeWidth="8" strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={mx} y2={my} stroke="#8b5cf6" strokeWidth="5" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="7" fill="var(--ink)" />
    </svg>
  );
}

/** نقود سعودية (تمثيل مبسّط) */
const MONEY_STYLE = {
  500: { kind: 'note', color: '#60a5fa' },
  100: { kind: 'note', color: '#c084fc' },
  50: { kind: 'note', color: '#34d399' },
  10: { kind: 'note', color: '#a78b5b' },
  5: { kind: 'note', color: '#a855f7' },
  2: { kind: 'coin', color: '#e5c07b' },
  1: { kind: 'coin', color: '#d4d4d8' },
  0.5: { kind: 'coin', color: '#e5c07b', label: 'هـ', h: 50 },
  0.25: { kind: 'coin', color: '#d4d4d8', label: 'هـ', h: 25 },
  0.1: { kind: 'coin', color: '#d97706', label: 'هـ', h: 10 },
  0.05: { kind: 'coin', color: '#b45309', label: 'هـ', h: 5 },
};
export function Money({ items = [] }) {
  return (
    <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
      {items.map((v, i) => {
        const st = MONEY_STYLE[v] || MONEY_STYLE[1];
        if (st.kind === 'note') {
          return (
            <svg key={i} width="96" height="52" viewBox="0 0 96 52" role="img" aria-label={`${v} ريال`}>
              <rect x="2" y="2" width="92" height="48" rx="8" fill={st.color} stroke="rgba(0,0,0,.25)" strokeWidth="2" />
              <rect x="8" y="8" width="80" height="36" rx="5" fill="none" stroke="rgba(255,255,255,.6)" strokeWidth="1.5" strokeDasharray="4 3" />
              <text x="48" y="31" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff" fontFamily="Baloo Bhaijaan 2">{num(v)} ريال</text>
            </svg>
          );
        }
        const label = st.h ? `${num(st.h)}` : `${num(v)}`;
        return (
          <svg key={i} width="58" height="58" viewBox="0 0 58 58" role="img" aria-label={st.h ? `${st.h} هللة` : `${v} ريال`}>
            <circle cx="29" cy="29" r="26" fill={st.color} stroke="rgba(0,0,0,.3)" strokeWidth="2.5" />
            <circle cx="29" cy="29" r="20" fill="none" stroke="rgba(255,255,255,.6)" strokeWidth="1.5" />
            <text x="29" y={st.h ? 30 : 33} textAnchor="middle" fontSize={st.h ? 15 : 17} fontWeight="800" fill="#3b2a1a" fontFamily="Baloo Bhaijaan 2">{label}</text>
            <text x="29" y={st.h ? 45 : 46} textAnchor="middle" fontSize="9" fontWeight="700" fill="#3b2a1a" fontFamily="Tajawal">{st.h ? 'هللة' : 'ريال'}</text>
          </svg>
        );
      })}
    </div>
  );
}

/** خط الأعداد */
export function NumberLine({ from = 0, to = 10, step = 1, mark = null, jumps = [] }) {
  const n = Math.round((to - from) / step);
  const W = 560, pad = 24, y = 60;
  const xOf = (v) => pad + ((v - from) / (to - from)) * (W - pad * 2);
  // خط الأعداد يُقرأ من اليسار إلى اليمين كما في الكتاب
  return (
    <svg viewBox={`0 0 ${W} 100`} style={{ width: '100%', maxWidth: 600, direction: 'ltr' }} role="img" aria-label="خط الأعداد">
      <line x1={pad - 10} y1={y} x2={W - pad + 10} y2={y} stroke="var(--ink)" strokeWidth="3" />
      {Array.from({ length: n + 1 }, (_, i) => {
        const v = from + i * step;
        const x = xOf(v);
        return (
          <g key={i}>
            <line x1={x} y1={y - 8} x2={x} y2={y + 8} stroke="var(--ink)" strokeWidth="2" />
            <text x={x} y={y + 30} textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--ink)" fontFamily="Baloo Bhaijaan 2">{v === mark ? '؟' : num(v)}</text>
          </g>
        );
      })}
      {jumps.map(([a, b], i) => {
        const x1 = xOf(a), x2 = xOf(b);
        const mid = (x1 + x2) / 2;
        return <path key={i} d={`M${x1},${y - 6} Q${mid},${y - 50} ${x2},${y - 6}`} fill="none" stroke="#ff5fa2" strokeWidth="3" markerEnd="url(#arr)" />;
      })}
      <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#ff5fa2" /></marker></defs>
      {mark !== null && <circle cx={xOf(mark)} cy={y} r="9" fill="#ffc93c" stroke="#b45309" strokeWidth="2" />}
    </svg>
  );
}

/** مجموعات من الرموز (للعدّ والضرب والقسمة) */
export function Groups({ groups = 1, each = 1, emoji = '🍎' }) {
  return (
    <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
      {Array.from({ length: groups }, (_, g) => (
        <div key={g} style={{ border: '3px dashed var(--primary-2)', borderRadius: 18, padding: 6, display: 'flex', flexWrap: 'wrap', gap: 2, maxWidth: 140, justifyContent: 'center', fontSize: 26 }}>
          {Array.from({ length: each }, (_, i) => <span key={i}>{emoji}</span>)}
        </div>
      ))}
    </div>
  );
}

/** مصفوفة صفوف وأعمدة */
export function ArrayGrid({ rows = 2, cols = 3, emoji = '🌸' }) {
  return (
    <div style={{ display: 'inline-grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 6, fontSize: 30, background: 'var(--card-2)', padding: 10, borderRadius: 18 }}>
      {Array.from({ length: rows * cols }, (_, i) => <span key={i}>{emoji}</span>)}
    </div>
  );
}

/** إطار العشرة */
export function TenFrame({ count = 0, color = '#ff5fa2' }) {
  return (
    <svg width="250" height="104" viewBox="0 0 250 104" role="img" aria-label="إطار العشرة" style={{ direction: 'ltr' }}>
      {Array.from({ length: 10 }, (_, i) => {
        const x = 5 + (i % 5) * 48, y = 5 + Math.floor(i / 5) * 48;
        return (
          <g key={i}>
            <rect x={x} y={y} width="46" height="46" fill="var(--card)" stroke="var(--ink-2)" strokeWidth="2" />
            {i < count && <circle cx={x + 23} cy={y + 23} r="16" fill={color} />}
          </g>
        );
      })}
    </svg>
  );
}

/** كسر: دائرة أو مستطيل مقسّم */
export function FractionShape({ parts = 4, shaded = 1, kind = 'circle', size = 150 }) {
  if (kind === 'rect') {
    return (
      <svg width={size * 1.4} height={size * 0.7} viewBox={`0 0 ${parts * 40} 60`} role="img" aria-label="كسر">
        {Array.from({ length: parts }, (_, i) => (
          <rect key={i} x={i * 40 + 1} y="1" width="38" height="58" fill={i < shaded ? '#ff5fa2' : 'var(--card)'} stroke="var(--ink)" strokeWidth="2" />
        ))}
      </svg>
    );
  }
  const r = 70, c = 75;
  const slices = Array.from({ length: parts }, (_, i) => {
    const a1 = (i / parts) * 2 * Math.PI - Math.PI / 2;
    const a2 = ((i + 1) / parts) * 2 * Math.PI - Math.PI / 2;
    const large = a2 - a1 > Math.PI ? 1 : 0;
    const d = parts === 1
      ? `M${c - r},${c} a${r},${r} 0 1,0 ${r * 2},0 a${r},${r} 0 1,0 ${-r * 2},0`
      : `M${c},${c} L${c + r * Math.cos(a1)},${c + r * Math.sin(a1)} A${r},${r} 0 ${large} 1 ${c + r * Math.cos(a2)},${c + r * Math.sin(a2)} Z`;
    return <path key={i} d={d} fill={i < shaded ? '#ff5fa2' : 'var(--card)'} stroke="var(--ink)" strokeWidth="2.5" />;
  });
  return <svg width={size} height={size} viewBox="0 0 150 150" role="img" aria-label="كسر">{slices}</svg>;
}

/** عملية عمودية (جمع أو طرح) كما تُكتب في الدفتر */
export function ColumnOp({ a, b, op = '+', answer = null, carry = null }) {
  const W = Math.max(String(a).length, String(b).length) + 1;
  const pad = (v) => String(v).padStart(W, ' ').split('');
  const rowA = pad(a), rowB = pad(b);
  const cell = { width: 46, textAlign: 'center', display: 'inline-block' };
  return (
    <div style={{ direction: 'ltr', display: 'inline-block', fontFamily: 'var(--font-ui)', fontSize: 40, fontWeight: 800, lineHeight: 1.25, background: 'var(--card-2)', padding: '8px 18px', borderRadius: 18 }}>
      {carry && <div style={{ fontSize: 20, color: '#ff5fa2' }}>{pad(carry).map((d, i) => <span key={i} style={cell}>{d.trim() ? num(d) : ''}</span>)}</div>}
      <div>{rowA.map((d, i) => <span key={i} style={cell}>{d.trim() ? num(d) : ''}</span>)}</div>
      <div>{rowB.map((d, i) => <span key={i} style={cell}>{i === 0 ? op : (d.trim() ? num(d) : '')}</span>)}</div>
      <div style={{ borderTop: '4px solid var(--ink)' }}>
        {answer === null
          ? <span style={{ ...cell, width: W * 46, color: 'var(--primary)' }}>؟</span>
          : pad(answer).map((d, i) => <span key={i} style={cell}>{d.trim() ? num(d) : ''}</span>)}
      </div>
    </div>
  );
}

/** الأشكال الهندسية */
export function ShapeIcon({ shape, size = 90, color = '#8b5cf6' }) {
  const common = { fill: color, stroke: 'rgba(0,0,0,.25)', strokeWidth: 3 };
  const s = {
    circle: <circle cx="50" cy="50" r="40" {...common} />,
    square: <rect x="12" y="12" width="76" height="76" rx="3" {...common} />,
    rectangle: <rect x="5" y="25" width="90" height="50" rx="3" {...common} />,
    triangle: <polygon points="50,8 92,88 8,88" {...common} />,
    pentagon: <polygon points="50,6 94,38 77,90 23,90 6,38" {...common} />,
    hexagon: <polygon points="27,8 73,8 96,50 73,92 27,92 4,50" {...common} />,
    oval: <ellipse cx="50" cy="50" rx="44" ry="30" {...common} />,
    rhombus: <polygon points="50,5 92,50 50,95 8,50" {...common} />,
    cube: (
      <g>
        <polygon points="20,35 60,35 60,85 20,85" {...common} />
        <polygon points="20,35 40,15 80,15 60,35" fill="#c4b5fd" stroke="rgba(0,0,0,.25)" strokeWidth="3" />
        <polygon points="60,35 80,15 80,65 60,85" fill="#7c3aed" stroke="rgba(0,0,0,.25)" strokeWidth="3" />
      </g>
    ),
    sphere: (
      <g>
        <circle cx="50" cy="50" r="40" {...common} />
        <ellipse cx="50" cy="50" rx="40" ry="12" fill="none" stroke="rgba(255,255,255,.6)" strokeWidth="2" />
        <circle cx="36" cy="34" r="8" fill="rgba(255,255,255,.5)" />
      </g>
    ),
    cylinder: (
      <g>
        <rect x="22" y="20" width="56" height="62" {...common} />
        <ellipse cx="50" cy="82" rx="28" ry="10" {...common} />
        <ellipse cx="50" cy="20" rx="28" ry="10" fill="#c4b5fd" stroke="rgba(0,0,0,.25)" strokeWidth="3" />
      </g>
    ),
    cone: (
      <g>
        <polygon points="50,8 80,80 20,80" {...common} />
        <ellipse cx="50" cy="80" rx="30" ry="10" fill="#c4b5fd" stroke="rgba(0,0,0,.25)" strokeWidth="3" />
      </g>
    ),
    pyramid: (
      <g>
        <polygon points="50,8 85,80 50,92" fill="#7c3aed" stroke="rgba(0,0,0,.25)" strokeWidth="3" />
        <polygon points="50,8 15,80 50,92" {...common} />
      </g>
    ),
  }[shape];
  return <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={shape}>{s}</svg>;
}

/** تمثيل بالأعمدة */
export function BarGraph({ data = [] }) {
  const max = Math.max(...data.map((d) => d.v), 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height: 200, padding: '10px 6px', background: 'var(--card-2)', borderRadius: 18, justifyContent: 'center' }}>
      {data.map((d, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 60 }}>
          <b style={{ fontFamily: 'var(--font-ui)' }}>{num(d.v)}</b>
          <div style={{ width: 44, height: (d.v / max) * 130, background: d.color || 'var(--primary)', borderRadius: '10px 10px 4px 4px' }} />
          <span style={{ fontSize: 26 }}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** مسطرة لقياس الطول */
export function Ruler({ length = 5, emoji = '✏️' }) {
  const unit = 44;
  return (
    <svg viewBox={`0 0 ${11 * unit + 20} 110`} style={{ width: '100%', maxWidth: 560, direction: 'ltr' }} role="img" aria-label="مسطرة">
      <rect x="10" y="10" width={length * unit} height="34" rx="8" fill="#ffc93c" stroke="#b45309" strokeWidth="2" />
      <text x={10 + (length * unit) / 2} y="35" textAnchor="middle" fontSize="20">{emoji}</text>
      <rect x="10" y="54" width={10 * unit} height="46" fill="#fde68a" stroke="#b45309" strokeWidth="2" rx="4" />
      {Array.from({ length: 11 }, (_, i) => (
        <g key={i}>
          <line x1={10 + i * unit} y1="54" x2={10 + i * unit} y2="72" stroke="#78350f" strokeWidth="2" />
          <text x={10 + i * unit} y="92" textAnchor="middle" fontSize="15" fontWeight="700" fill="#78350f">{num(i)}</text>
        </g>
      ))}
    </svg>
  );
}

/** نص يعرض الكسور بشكل مكدّس (البسط فوق المقام) */
export function RichText({ text }) {
  const s = String(text ?? '');
  const parts = s.split(/([0-9٠-٩]+\/[0-9٠-٩]+|[0-9٠-٩]+\^[0-9٠-٩]+)/g);
  return parts.map((p, i) => {
    const m = p.match(/^([0-9٠-٩]+)\/([0-9٠-٩]+)$/);
    if (m) return <span key={i} className="frac"><span>{m[1]}</span><span>{m[2]}</span></span>;
    const e = p.match(/^([0-9٠-٩]+)\^([0-9٠-٩]+)$/);
    if (e) return <span key={i} style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>{e[1]}<sup>{e[2]}</sup></span>;
    return <span key={i}>{p}</span>;
  });
}

/** زاوية بقياس معيّن */
export function Angle({ deg = 90, size = 200 }) {
  const r = 80, cx = 30, cy = 150;
  const a = (deg * Math.PI) / 180;
  const x2 = cx + r * 1.6 * Math.cos(-a), y2 = cy + r * 1.6 * Math.sin(-a);
  const arcR = 36;
  const ax = cx + arcR * Math.cos(-a), ay = cy + arcR * Math.sin(-a);
  return (
    <svg width={size} height={size * 0.9} viewBox="0 0 200 180" style={{ direction: 'ltr' }} role="img" aria-label="زاوية">
      <line x1={cx} y1={cy} x2={cx + 150} y2={cy} stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="var(--primary)" strokeWidth="5" strokeLinecap="round" />
      {deg === 90
        ? <path d={`M${cx + 22},${cy} L${cx + 22},${cy - 22} L${cx},${cy - 22}`} fill="none" stroke="#f59e0b" strokeWidth="3" />
        : <path d={`M${cx + arcR},${cy} A${arcR},${arcR} 0 ${deg > 180 ? 1 : 0} 0 ${ax},${ay}`} fill="none" stroke="#f59e0b" strokeWidth="3" />}
      <circle cx={cx} cy={cy} r="5" fill="var(--ink)" />
    </svg>
  );
}

/** يرسم الشكل البصري المناسب حسب نوعه */
export function Visual({ v }) {
  if (!v) return null;
  const k = v.kind;
  let el = null;
  if (k === 'blocks') el = <Blocks {...v} />;
  else if (k === 'clock') el = <Clock {...v} />;
  else if (k === 'money') el = <Money {...v} />;
  else if (k === 'numberline') el = <NumberLine {...v} />;
  else if (k === 'groups') el = <Groups {...v} />;
  else if (k === 'array') el = <ArrayGrid {...v} />;
  else if (k === 'tenframe') el = <TenFrame {...v} />;
  else if (k === 'fraction') el = <FractionShape {...v} />;
  else if (k === 'column') el = <ColumnOp {...v} />;
  else if (k === 'shape') el = <ShapeIcon {...v} />;
  else if (k === 'bars') el = <BarGraph {...v} />;
  else if (k === 'ruler') el = <Ruler {...v} />;
  else if (k === 'angle') el = <Angle {...v} />;
  else if (k === 'emoji') el = <div style={{ fontSize: v.size || 56, lineHeight: 1.3, letterSpacing: 4 }}>{v.text}</div>;
  else if (k === 'color') el = <div style={{ width: 120, height: 120, borderRadius: 30, background: v.color, border: '4px solid var(--line)' }} />;
  return <div className="visual">{el}</div>;
}
