// فيديوهات الدرس: يوتيوب (بحث آمن)، قناة عين، منصة مدرستي
import { useEffect, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { Modal, MascotSays } from './ui.jsx';
import { openExternal } from '../lib/media.js';
import { GRADE_NAMES } from '../data/subjects.js';

export const MADRASATI_URL = 'https://schools.madrasati.sa/';
export const IEN_URL = 'https://ien.edu.sa/';

export function lessonQuery(subject, lesson, grade = 2) {
  const gname = `الصف ${GRADE_NAMES[grade] || 'الثاني'} الابتدائي`;
  if (!lesson) return `${subject?.name || ''} ${gname}`;
  if (subject?.id === 'english') return `${lesson.title.split('—')[0].trim()} grade ${grade} English lesson for kids`;
  return `شرح درس ${lesson.title} ${subject.name} ${gname}`;
}

const ytSearchUrl = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

export default function VideoPanel({ subject, lesson, query: q0, grade: g0 }) {
  const { state } = useStore();
  const grade = g0 || state.profile.grade || 2;
  const key = state.settings.ytKey?.trim();
  const query = q0 || lessonQuery(subject, lesson, grade);
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  const [play, setPlay] = useState(null);

  useEffect(() => {
    if (!key || !query) return;
    let dead = false;
    setItems(null); setErr('');
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=12&safeSearch=strict&relevanceLanguage=${subject?.id === 'english' ? 'en' : 'ar'}&regionCode=SA&q=${encodeURIComponent(query)}&key=${encodeURIComponent(key)}`;
    fetch(url).then((r) => r.json()).then((d) => {
      if (dead) return;
      if (d.error) { setErr('تعذّر جلب الفيديوهات (تحقّق من مفتاح يوتيوب)'); setItems([]); return; }
      setItems((d.items || []).filter((x) => x.id?.videoId).map((x) => ({ id: x.id.videoId, title: x.snippet.title, ch: x.snippet.channelTitle, thumb: x.snippet.thumbnails?.medium?.url })));
    }).catch(() => { if (!dead) { setErr('لا يوجد اتصال بالإنترنت 📶'); setItems([]); } });
    return () => { dead = true; };
  }, [key, query, subject?.id]);

  const decode = (s) => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };

  return (
    <div className="stack">
      <MascotSays>اختاري مصدر الفيديو لدرس «{lesson?.title || subject?.name || query}» 🎬</MascotSays>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <button className="quick" onClick={() => openExternal(ytSearchUrl(query))}>
          <span className="qi">▶️</span><span className="qt">يوتيوب<small>فيديوهات شرح هذا الدرس</small></span>
        </button>
        <button className="quick" onClick={() => openExternal(ytSearchUrl(`قناة عين ${query}`))}>
          <span className="qi">👁️</span><span className="qt">قنوات عين التعليمية<small>دروس وزارة التعليم على يوتيوب</small></span>
        </button>
        <button className="quick" onClick={() => openExternal(MADRASATI_URL)}>
          <span className="qi">🏫</span><span className="qt">منصة مدرستي<small>الدروس والواجبات (تسجيل دخول الطالبة)</small></span>
        </button>
        <button className="quick" onClick={() => openExternal(IEN_URL)}>
          <span className="qi">📺</span><span className="qt">بوابة عين الإثرائية<small>محتوى وزارة التعليم</small></span>
        </button>
      </div>

      {key && (
        <div className="card">
          <h3>🎬 فيديوهات مقترحة</h3>
          {!items && !err && <div className="center"><span className="loader" /></div>}
          {err && <div className="notice">{err}</div>}
          {items?.map((v) => (
            <button key={v.id} className="video-item" onClick={() => setPlay(v)}>
              {v.thumb && <img src={v.thumb} alt="" loading="lazy" />}
              <span style={{ flex: 1 }}><b>{decode(v.title)}</b><br /><small className="muted">{decode(v.ch)}</small></span>
            </button>
          ))}
        </div>
      )}
      {!key && <p className="small muted">💡 لعرض الفيديوهات داخل التطبيق مباشرةً، يمكن لولي الأمر إضافة مفتاح YouTube Data API من الإعدادات.</p>}

      {play && (
        <Modal onClose={() => setPlay(null)}>
          <iframe className="video-frame" title={play.title} referrerPolicy="strict-origin-when-cross-origin"
            src={`https://www.youtube-nocookie.com/embed/${play.id}?rel=0&modestbranding=1&playsinline=1&autoplay=1`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          <h3 style={{ marginTop: 10 }}>{decode(play.title)}</h3>
          <div className="row">
            <button className="btn soft" onClick={() => openExternal(`https://www.youtube.com/watch?v=${play.id}`)}>فتح في يوتيوب</button>
            <button className="btn ghost" onClick={() => setPlay(null)}>إغلاق</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
