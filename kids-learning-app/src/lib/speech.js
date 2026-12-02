// النطق (قراءة النص بصوت) والتعرّف على الكلام (الاستماع للطفلة)
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { isNative } from './platform.js';

// ================= النطق =================
let speakingId = 0;
const subs = new Set();
let currentKey = null;
let ttsRate = 0.9;
export function setTtsRate(r) { ttsRate = r || 0.9; }

function emit() { subs.forEach((f) => f(currentKey)); }
export function onSpeakingChange(fn) { subs.add(fn); return () => subs.delete(fn); }
export function speakingKey() { return currentKey; }

/** تنظيف النص قبل نطقه (حذف الرموز التعبيرية) */
function clean(text) {
  return String(text || '')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ')
    .replace(/[_]{2,}/g, ' فراغ ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function speak(text, opts = {}) {
  const { lang = 'ar-SA', rate = ttsRate, pitch = 1.08, key = text } = opts;
  const t = clean(text);
  if (!t) return;
  await stopSpeaking();
  const id = ++speakingId;
  currentKey = key; emit();
  try {
    if (isNative) {
      await TextToSpeech.speak({ text: t, lang, rate, pitch, volume: 1, category: 'playback', queueStrategy: 0 });
    } else if ('speechSynthesis' in window) {
      await new Promise((resolve) => {
        const u = new SpeechSynthesisUtterance(t);
        u.lang = lang; u.rate = rate; u.pitch = pitch;
        const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.startsWith(lang.slice(0, 2)));
        if (v) u.voice = v;
        u.onend = resolve; u.onerror = resolve;
        speechSynthesis.speak(u);
      });
    }
  } catch (e) {
    console.warn('TTS error', e);
    ttsErrorHandler?.(e);
  } finally {
    if (id === speakingId) { currentKey = null; emit(); }
  }
}

let ttsErrorHandler = null;
export function onTtsError(fn) { ttsErrorHandler = fn; }

export async function stopSpeaking() {
  speakingId++;
  try {
    if (isNative) await TextToSpeech.stop();
    else if ('speechSynthesis' in window) speechSynthesis.cancel();
  } catch { /* تجاهل */ }
  if (currentKey) { currentKey = null; emit(); }
}

export async function checkArabicVoice() {
  if (!isNative) return true;
  try {
    const r = await TextToSpeech.isLanguageSupported({ lang: 'ar-SA' });
    return r.supported;
  } catch { return true; }
}
export async function openTtsInstall() {
  try { await TextToSpeech.openInstall(); } catch { /* تجاهل */ }
}

// ================= الاستماع =================
export async function speechAvailable() {
  if (isNative) {
    try { return (await SpeechRecognition.available()).available; } catch { return false; }
  }
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export async function ensureMicPermission() {
  if (!isNative) return true;
  try {
    let p = await SpeechRecognition.checkPermissions();
    if (p.speechRecognition !== 'granted') p = await SpeechRecognition.requestPermissions();
    return p.speechRecognition === 'granted';
  } catch { return false; }
}

/**
 * يبدأ الاستماع ويعيد كائناً فيه stop().
 * onPartial(matches[]) أثناء الكلام، onFinal(matches[]) عند الانتهاء.
 */
export function listen({ lang = 'ar-SA', onPartial, onFinal, onState, maxMs = 15000 } = {}) {
  let finished = false;
  let latest = [];
  let timers = [];
  let handles = [];
  let webRec = null;

  const finalize = () => {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    handles.forEach((h) => h?.remove?.());
    onState?.('idle');
    onFinal?.(latest);
  };
  const finalizeSoon = (ms = 800) => { timers.push(setTimeout(finalize, ms)); };

  const stop = async () => {
    if (finished) return;
    try {
      if (isNative) await SpeechRecognition.stop();
      else webRec?.stop();
    } catch { /* تجاهل */ }
    finalizeSoon(900);
  };

  (async () => {
    await stopSpeaking();
    onState?.('starting');
    if (isNative) {
      const ok = await ensureMicPermission();
      if (!ok) { onState?.('denied'); finished = true; onFinal?.(null); return; }
      try {
        handles.push(await SpeechRecognition.addListener('partialResults', (d) => {
          if (d?.matches?.length) { latest = d.matches; onPartial?.(latest); }
        }));
        handles.push(await SpeechRecognition.addListener('listeningState', (d) => {
          if (d.status === 'started') onState?.('listening');
          if (d.status === 'stopped') finalizeSoon(900);
        }));
        await SpeechRecognition.start({ language: lang, maxResults: 5, partialResults: true, popup: false });
        onState?.('listening');
      } catch (e) {
        console.warn('STT error', e);
        finalize();
      }
    } else {
      const C = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!C) { finished = true; onState?.('unsupported'); onFinal?.(null); return; }
      webRec = new C();
      webRec.lang = lang; webRec.interimResults = true; webRec.continuous = true; webRec.maxAlternatives = 5;
      webRec.onresult = (ev) => {
        let txt = '';
        for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript + ' ';
        latest = [txt.trim()];
        onPartial?.(latest);
      };
      webRec.onerror = () => finalizeSoon(200);
      webRec.onend = () => finalizeSoon(200);
      try { webRec.start(); onState?.('listening'); } catch { finalize(); }
    }
    timers.push(setTimeout(stop, maxMs));
  })();

  return { stop, cancel: () => { latest = []; stop(); } };
}
