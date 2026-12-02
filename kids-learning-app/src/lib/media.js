// الكاميرا والمعرض وفتح الروابط الخارجية
import { Camera } from '@capacitor/camera';
import { AppLauncher } from '@capacitor/app-launcher';
import { Capacitor } from '@capacitor/core';
import { isNative } from './platform.js';

/** تصغير الصورة وضغطها قبل إرسالها (توفير وقت وتكلفة) */
export async function compressImage(src, maxSide = 1600, quality = 0.82) {
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = src;
  });
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const dataUrl = c.toDataURL('image/jpeg', quality);
  return { dataUrl, base64: dataUrl.split(',')[1], mediaType: 'image/jpeg' };
}

function pickFileWeb(capture) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (capture) input.capture = 'environment';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      resolve(URL.createObjectURL(f));
    };
    input.click();
  });
}

/** التقاط صورة بالكاميرا */
export async function takePhoto() {
  if (!isNative) {
    const url = await pickFileWeb(true);
    return url ? compressImage(url) : null;
  }
  const r = await Camera.takePhoto({ quality: 85, targetWidth: 1800, targetHeight: 1800, correctOrientation: true, editable: 'in-app' });
  const src = r.webPath || (r.uri ? Capacitor.convertFileSrc(r.uri) : null);
  return src ? compressImage(src) : null;
}

/** اختيار صورة من المعرض */
export async function pickPhoto() {
  if (!isNative) {
    const url = await pickFileWeb(false);
    return url ? compressImage(url) : null;
  }
  const r = await Camera.chooseFromGallery({ allowMultipleSelection: false, editable: 'in-app' });
  const item = r.results?.[0];
  const src = item?.webPath || (item?.uri ? Capacitor.convertFileSrc(item.uri) : null);
  return src ? compressImage(src) : null;
}

/** فتح رابط في التطبيق المناسب (يوتيوب، المتصفح...) */
export async function openExternal(url) {
  if (isNative) {
    try { await AppLauncher.openUrl({ url }); return; } catch { /* نجرّب المتصفح */ }
  }
  window.open(url, '_blank', 'noopener');
}
