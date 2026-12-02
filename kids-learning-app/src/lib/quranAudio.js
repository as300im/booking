// مشغّل آيات القرآن مع مصادر احتياطية
import { ayahAudioUrls } from '../data/quranMeta.js';

let audio = null;
let token = 0;

function getAudio() {
  if (!audio) {
    audio = new Audio();
    audio.preload = 'auto';
  }
  return audio;
}

function playUrl(url, myToken) {
  return new Promise((resolve, reject) => {
    const a = getAudio();
    const cleanup = () => { a.onended = null; a.onerror = null; };
    a.onended = () => { cleanup(); resolve('ended'); };
    a.onerror = () => { cleanup(); reject(new Error('audio error')); };
    a.src = url;
    a.play().catch((e) => { cleanup(); reject(e); });
    const check = setInterval(() => {
      if (myToken !== token) { clearInterval(check); cleanup(); resolve('stopped'); }
      if (a.ended || a.error) clearInterval(check);
    }, 200);
  });
}

/** تشغيل آية؛ يعيد 'ended' أو 'stopped' أو يرمي خطأ إذا فشلت كل المصادر */
export async function playAyah(quran, reciter, surah, ayah) {
  const my = ++token;
  const urls = ayahAudioUrls(quran, reciter, surah, ayah);
  let lastErr;
  for (const u of urls) {
    if (my !== token) return 'stopped';
    try {
      return await playUrl(u, my);
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('no audio');
}

/** البسملة (من الفاتحة) */
export function playBasmala(quran, reciter) {
  return playAyah(quran, reciter, 1, 1);
}

export function stopAudio() {
  token++;
  if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
}

/** تحميل مسبق للآية التالية */
export function preload(quran, reciter, surah, ayah) {
  try {
    const [u] = ayahAudioUrls(quran, reciter, surah, ayah);
    const l = new Audio(); l.preload = 'auto'; l.src = u;
  } catch { /* تجاهل */ }
}
