// بيانات مساعدة للقرآن الكريم: القرّاء، خطة الصف الثاني، تحميل النص
export const RECITERS = [
  { id: 'husary', name: 'محمود خليل الحصري', note: 'مرتّل وواضح — الأنسب للتعليم', folder: 'Husary_128kbps', alt: { ed: 'ar.husary', br: 128 } },
  { id: 'husary_muallim', name: 'الحصري المعلّم', note: 'مع ترديد الأطفال', folder: 'Husary_Muallim_128kbps' },
  { id: 'minshawy', name: 'محمد صديق المنشاوي', note: 'مرتّل', folder: 'Minshawy_Murattal_128kbps', alt: { ed: 'ar.minshawi', br: 128 } },
  { id: 'minshawy_teacher', name: 'المنشاوي المعلّم', note: 'مع ترديد الأطفال', folder: 'Minshawy_Teacher_128kbps' },
  { id: 'hudhaify', name: 'علي الحذيفي', note: 'إمام المسجد النبوي', folder: 'Hudhaify_128kbps', alt: { ed: 'ar.hudhaify', br: 128 } },
  { id: 'ayyoub', name: 'محمد أيوب', note: 'إمام المسجد النبوي سابقاً', folder: 'Muhammad_Ayyoub_128kbps', alt: { ed: 'ar.muhammadayyoub', br: 128 } },
  { id: 'alafasy', name: 'مشاري العفاسي', note: 'مرتّل', folder: 'Alafasy_128kbps', alt: { ed: 'ar.alafasy', br: 128 } },
  { id: 'muaiqly', name: 'ماهر المعيقلي', note: 'إمام المسجد الحرام', folder: 'MaherAlMuaiqly128kbps', alt: { ed: 'ar.mahermuaiqly', br: 128 } },
  { id: 'abdulbasit', name: 'عبد الباسط عبد الصمد', note: 'مرتّل', folder: 'Abdul_Basit_Murattal_192kbps', alt: { ed: 'ar.abdulbasitmurattal', br: 192 } },
];

// مقرر الصف الثاني الابتدائي (يبدأ الفصل الأول بسورة الليل) + مراجعة سور الصف الأول
export const GRADE2_PLAN = {
  1: [92, 91, 90, 89],
  2: [88, 87, 86, 85],
};
export const REVIEW_SURAHS = [1, 114, 113, 112, 111, 110, 109, 108, 107, 106, 105, 104, 103, 102, 101, 100, 99, 98, 97, 96, 95, 94, 93];

let cache = null;
export async function loadQuran() {
  if (cache) return cache;
  const mod = await import('./quran.json');
  cache = mod.default;
  return cache;
}

/** رقم الآية في المصحف كاملاً (يُستخدم لمصدر الصوت الاحتياطي) */
export function globalAyah(quran, surah, ayah) {
  let n = 0;
  for (let i = 0; i < surah - 1; i++) n += quran[i].total;
  return n + ayah;
}

export function ayahAudioUrls(quran, reciterId, surah, ayah) {
  const r = RECITERS.find((x) => x.id === reciterId) || RECITERS[0];
  const s = String(surah).padStart(3, '0');
  const a = String(ayah).padStart(3, '0');
  const urls = [`https://everyayah.com/data/${r.folder}/${s}${a}.mp3`];
  if (r.alt) urls.push(`https://cdn.islamic.network/quran/audio/${r.alt.br}/${r.alt.ed}/${globalAyah(quran, surah, ayah)}.mp3`);
  if (r.id !== 'husary') urls.push(`https://everyayah.com/data/Husary_128kbps/${s}${a}.mp3`);
  return urls;
}

export const BASMALA = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
