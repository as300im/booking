// التحديث التلقائي: ينزّل نسخة الواجهة الجديدة (الدروس والشاشات والألعاب) من إصدارات GitHub
// ويطبّقها دون إعادة تثبيت. التحديثات التي تغيّر الجزء الأصلي من أندرويد تحتاج تثبيت APK مرة واحدة.
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { App } from '@capacitor/app';
import { isNative } from './platform.js';

const REPO = 'as300im/booking';
export const WEB_BUILD = Number(import.meta.env.VITE_BUILD || 0);
export const NATIVE_LEVEL = Number(import.meta.env.VITE_NATIVE_LEVEL || 1);

/** يجب استدعاؤها عند كل تشغيل؛ وإلا يرجع التطبيق تلقائياً للنسخة السابقة السليمة */
export async function notifyReady() {
  if (!isNative) return;
  try { await CapacitorUpdater.notifyAppReady(); } catch { /* تجاهل */ }
}

export async function nativeInfo() {
  if (!isNative) return { version: 'web', build: '0', level: NATIVE_LEVEL };
  const i = await App.getInfo();
  const level = Number(String(i.version || '').split('.')[1] || 0);
  return { ...i, level };
}

function parseMeta(body = '') {
  const m = body.match(/bustani-meta\s*(\{[^}]*\})/);
  try { return m ? JSON.parse(m[1]) : {}; } catch { return {}; }
}

/** آخر إصدار منشور */
export async function latestRelease() {
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
  if (!r.ok) throw new Error(`GitHub ${r.status}`);
  const rel = await r.json();
  const meta = parseMeta(rel.body);
  const zip = (rel.assets || []).find((a) => a.name === 'web-bundle.zip');
  const apk = (rel.assets || []).find((a) => a.name === 'bustani.apk') || (rel.assets || []).find((a) => a.name.endsWith('.apk'));
  return { build: Number(meta.build || 0), nativeLevel: Number(meta.nativeLevel || 0), zipUrl: zip?.browser_download_url, apkUrl: apk?.browser_download_url, name: rel.name };
}

/**
 * يتحقق من وجود تحديث وينزّله ليُطبَّق عند إغلاق التطبيق أو الضغط على «طبّقي الآن».
 * @returns {{status: 'web'|'uptodate'|'downloaded'|'native'|'error', bundle?, latest?, error?}}
 */
export async function checkAndDownload() {
  if (!isNative) return { status: 'web' };
  try {
    const [info, latest] = await Promise.all([nativeInfo(), latestRelease()]);
    if (!latest.build || latest.build <= WEB_BUILD) return { status: 'uptodate', latest, info };
    if (latest.nativeLevel > info.level) return { status: 'native', latest, info };
    if (!latest.zipUrl) return { status: 'uptodate', latest, info };
    const version = `1.${latest.nativeLevel}.${latest.build}`;
    const { bundles } = await CapacitorUpdater.list();
    let bundle = bundles.find((b) => b.version === version && b.status !== 'error');
    if (!bundle) bundle = await CapacitorUpdater.download({ url: latest.zipUrl, version });
    await CapacitorUpdater.next({ id: bundle.id });
    return { status: 'downloaded', bundle, latest, info };
  } catch (e) {
    return { status: 'error', error: e?.message || String(e) };
  }
}

/** تطبيق التحديث الآن (يعيد تحميل التطبيق) */
export async function applyNow(bundle) {
  try { await CapacitorUpdater.set({ id: bundle.id }); } catch { /* تجاهل */ }
}

export const versionLabel = (info) => `${info?.version || '—'} (${WEB_BUILD || 'dev'})`;
