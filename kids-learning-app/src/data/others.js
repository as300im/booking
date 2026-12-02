// العلوم، الدراسات الإسلامية، اللغة الإنجليزية
import { pickOne, shuffle, bankChoices, fromBank } from './helpers.js';

const bank = (arr) => fromBank(arr.map((q) => ({ choiceStyle: q.choices.every((c) => [...c].length <= 3) ? 'emoji' : 'text', ...q })));

// ================= العلوم =================
export const SCIENCE = {
  id: 'science', name: 'العلوم', emoji: '🔬', color: 'var(--c-science)', hex: '#0ea5e9',
  units: [
    {
      title: 'النباتات', emoji: '🌱', sem: 1,
      lessons: [
        { id: 's-plantneeds', title: 'ماذا تحتاج النباتات؟', emoji: '🌻', explain: [
          { t: 'حاجات النبات', text: 'النبات كائن حي يحتاج إلى: الماء 💧، وضوء الشمس ☀️، والهواء 🌬️، والتربة 🟫 ليعيش وينمو.' },
          { t: 'النبات يصنع غذاءه', text: 'تصنع الأوراق الخضراء غذاء النبات باستعمال ضوء الشمس والماء والهواء.' },
        ], practice: { gen: bank([
          { prompt: 'أي مما يلي يحتاجه النبات لينمو؟', choices: ['💧 الماء', '🍬 الحلوى', '📺 التلفاز'], answer: '💧 الماء' },
          { prompt: 'ماذا يحدث للنبات إذا لم يحصل على ماء؟', choices: ['يذبل', 'يكبر بسرعة', 'يطير'], answer: 'يذبل' },
          { prompt: 'أي جزء من النبات يصنع الغذاء؟', choices: ['الأوراق', 'الجذور', 'البذور'], answer: 'الأوراق' },
          { prompt: 'النبات يحتاج إلى ضوء:', choices: ['الشمس ☀️', 'القمر 🌙', 'المصباح فقط'], answer: 'الشمس ☀️' },
          { prompt: 'هل النبات كائن حي؟', choices: ['نعم', 'لا'], answer: 'نعم' },
        ]), count: 5 } },
        { id: 's-plantparts', title: 'أجزاء النبات', emoji: '🌷', explain: [
          { t: 'لكل جزء عمل', text: 'الجذور تمتص الماء من التربة وتثبت النبات. الساق تحمل النبات وتنقل الماء. الأوراق تصنع الغذاء. الأزهار تكوّن الثمار والبذور.', visual: { kind: 'emoji', text: '🌸\n🍃🌿🍃\n🟫', size: 40 } },
        ], practice: { gen: bank([
          { prompt: 'أي جزء يمتص الماء من التربة؟', choices: ['الجذور', 'الأزهار', 'الأوراق'], answer: 'الجذور' },
          { prompt: 'أي جزء يحمل النبات وينقل الماء إلى الأوراق؟', choices: ['الساق', 'البذرة', 'الثمرة'], answer: 'الساق' },
          { prompt: 'من أي جزء تتكوّن الثمار؟', choices: ['الأزهار', 'الجذور', 'الساق'], answer: 'الأزهار' },
          { prompt: 'التمر ثمرة نبات:', choices: ['النخلة 🌴', 'الصبار 🌵', 'الوردة 🌹'], answer: 'النخلة 🌴' },
          { prompt: 'ماذا يوجد داخل الثمرة غالباً؟', choices: ['البذور', 'الجذور', 'التربة'], answer: 'البذور' },
        ]), count: 5 } },
        { id: 's-plantlife', title: 'دورة حياة النبات', emoji: '🔄', explain: [
          { t: 'من بذرة إلى نبتة', text: 'تبدأ حياة النبات ببذرة 🌰، تنبت فتصبح بادرة 🌱، ثم تكبر فتصبح نبتة 🪴، ثم تُزهر 🌼 وتكوّن ثماراً فيها بذور جديدة.', ex: '🌰 ← 🌱 ← 🪴 ← 🌼 ← 🍎' },
        ], practice: { gen: () => ({ type: 'order', prompt: 'رتّبي مراحل نمو النبات من البداية:', tiles: shuffle(['🌰', '🌱', '🪴', '🌼']), answer: '🌰 🌱 🪴 🌼', joiner: ' ' }), count: 3 } },
      ],
    },
    {
      title: 'الحيوانات', emoji: '🐾', sem: 1,
      lessons: [
        { id: 's-animals', title: 'أنواع الحيوانات', emoji: '🦁', explain: [
          { t: 'مجموعات الحيوانات', text: 'الثدييات لها شعر أو فرو وترضع صغارها 🐄. الطيور لها ريش وأجنحة 🐦. الأسماك تعيش في الماء وتتنفس بالخياشيم 🐟. الزواحف جلدها حراشف 🦎. الحشرات لها ٦ أرجل 🐝.' },
        ], practice: { gen: bank([
          { prompt: 'أي حيوان من الطيور؟', choices: ['🦅', '🐄', '🐟'], answer: '🦅' },
          { prompt: 'أي حيوان من الأسماك؟', choices: ['🐠', '🐪', '🦎'], answer: '🐠' },
          { prompt: 'أي حيوان من الحشرات؟', choices: ['🐝', '🐘', '🐢'], answer: '🐝' },
          { prompt: 'أي حيوان من الثدييات وترضع صغارها؟', choices: ['🐪', '🐍', '🦆'], answer: '🐪' },
          { prompt: 'كم رجلاً للحشرة؟', choices: ['٦', '٤', '٨'], answer: '٦' },
          { prompt: 'بماذا يُغطّى جسم الطائر؟', choices: ['الريش', 'الحراشف', 'الفرو'], answer: 'الريش' },
          { prompt: 'أي حيوان من الزواحف؟', choices: ['🦎', '🐑', '🦜'], answer: '🦎' },
        ]), count: 6 } },
        { id: 's-animallife', title: 'نمو الحيوانات وبيئاتها', emoji: '🐣', explain: [
          { t: 'الحيوانات تنمو وتتغير', text: 'بعض الحيوانات تخرج من بيضة مثل الدجاجة 🐣، وبعضها يولد صغيراً يشبه أبويه مثل الجمل 🐪. والفراشة تمر بمراحل: بيضة ← يرقة 🐛 ← شرنقة ← فراشة 🦋.' },
          { t: 'البيئات', text: 'لكل حيوان بيئة مناسبة: الجمل في الصحراء 🏜️، والسمك في البحر 🌊، والدب القطبي في الجليد ❄️.' },
        ], practice: { gen: bank([
          { prompt: 'أين يعيش الجمل؟', choices: ['🏜️ الصحراء', '🌊 البحر', '❄️ الجليد'], answer: '🏜️ الصحراء' },
          { prompt: 'أي حيوان يخرج من بيضة؟', choices: ['🐔', '🐄', '🐐'], answer: '🐔' },
          { prompt: 'ماذا تكون الفراشة قبل أن تصبح فراشة؟', choices: ['يرقة 🐛', 'سمكة 🐟', 'عصفوراً 🐦'], answer: 'يرقة 🐛' },
          { prompt: 'أين تعيش الأسماك؟', choices: ['🌊 الماء', '🌳 الشجرة', '🏜️ الصحراء'], answer: '🌊 الماء' },
          { prompt: 'ماذا يأكل الأرنب؟', choices: ['🥕 الجزر', '🍖 اللحم', '🐟 السمك'], answer: '🥕 الجزر' },
        ]), count: 5 } },
        { id: 's-living', title: 'الحي وغير الحي', emoji: '🌍', explain: [
          { t: 'صفات الكائن الحي', text: 'الكائن الحي يتغذى، وينمو، ويتنفس، ويتكاثر، ويتحرك. أما الأشياء غير الحية مثل الحجر والكرسي فلا تفعل ذلك.' },
        ], practice: { gen: () => { const items = [['🐈', 'حي'], ['🌳', 'حي'], ['👧', 'حي'], ['🐟', 'حي'], ['🪨', 'غير حي'], ['🪑', 'غير حي'], ['🚗', 'غير حي'], ['📚', 'غير حي'], ['🌻', 'حي'], ['⚽', 'غير حي']]; const [e, a] = pickOne(items); return { type: 'mcq', prompt: 'هل هذا كائن حي أم غير حي؟', visual: { kind: 'emoji', text: e, size: 80 }, choices: ['حي', 'غير حي'], answer: a, choiceStyle: 'text' }; }, count: 6 } },
      ],
    },
    {
      title: 'المادة', emoji: '🧊', sem: 2,
      lessons: [
        { id: 's-matter', title: 'حالات المادة', emoji: '💧', explain: [
          { t: 'صلب وسائل وغاز', text: 'المادة الصلبة لها شكل ثابت مثل الحجر 🪨 والثلج 🧊. السائل يأخذ شكل الإناء مثل الماء 💧 والحليب 🥛. الغاز ينتشر في المكان مثل الهواء داخل البالون 🎈.' },
          { t: 'تغيّر الحالة', text: 'عند التسخين يذوب الثلج فيصبح ماءً، وعند التسخين أكثر يتبخر الماء فيصبح بخاراً ♨️.' },
        ], practice: { gen: () => { const items = [['🪨', 'صلب'], ['🧊', 'صلب'], ['📏', 'صلب'], ['💧', 'سائل'], ['🥛', 'سائل'], ['🧃', 'سائل'], ['🎈', 'غاز'], ['♨️', 'غاز']]; const [e, a] = pickOne(items); return { type: 'mcq', prompt: 'ما حالة هذه المادة؟', visual: { kind: 'emoji', text: e, size: 80 }, choices: ['صلب', 'سائل', 'غاز'], answer: a, choiceStyle: 'text' }; }, count: 6 } },
      ],
    },
    {
      title: 'الأرض والطقس', emoji: '🌦️', sem: 2,
      lessons: [
        { id: 's-weather', title: 'الطقس والفصول', emoji: '⛅', explain: [
          { t: 'الطقس', text: 'الطقس هو حالة الجو: مشمس ☀️، غائم ☁️، ممطر 🌧️، عاصف 🌪️. نقيس الحرارة بميزان الحرارة 🌡️.' },
          { t: 'الفصول الأربعة', text: 'الصيف حار ☀️، والشتاء بارد ❄️، والربيع معتدل تتفتح فيه الأزهار 🌸، والخريف تتساقط فيه أوراق بعض الأشجار 🍂.' },
        ], practice: { gen: bank([
          { prompt: 'أي فصل هو الأكثر حرارة؟', choices: ['الصيف', 'الشتاء', 'الخريف'], answer: 'الصيف' },
          { prompt: 'بماذا نقيس درجة الحرارة؟', choices: ['🌡️ ميزان الحرارة', '📏 المسطرة', '⏰ الساعة'], answer: '🌡️ ميزان الحرارة' },
          { prompt: 'ماذا نلبس في الطقس البارد؟', choices: ['🧥 معطفاً', '🩳 ملابس خفيفة', '👙 ملابس سباحة'], answer: '🧥 معطفاً' },
          { prompt: 'في أي فصل تتفتح الأزهار كثيراً؟', choices: ['الربيع', 'الصيف', 'الشتاء'], answer: 'الربيع' },
          { prompt: 'من أين يأتي المطر؟', choices: ['من الغيوم ☁️', 'من الشمس ☀️', 'من الجبال ⛰️'], answer: 'من الغيوم ☁️' },
        ]), count: 5 } },
        { id: 's-earth', title: 'الصخور والتربة والماء', emoji: '🪨', explain: [
          { t: 'موارد الأرض', text: 'الأرض فيها صخور ورمال وتربة وماء. نزرع النباتات في التربة، ونحافظ على الماء ولا نسرف فيه 💧.' },
        ], practice: { gen: bank([
          { prompt: 'أين نزرع النباتات؟', choices: ['في التربة', 'على الزجاج', 'في الحديد'], answer: 'في التربة' },
          { prompt: 'كيف نحافظ على الماء؟', choices: ['نغلق الصنبور جيداً', 'نتركه مفتوحاً', 'نلعب به كثيراً'], answer: 'نغلق الصنبور جيداً' },
          { prompt: 'أي مما يلي من موارد الأرض؟', choices: ['الماء', 'الهاتف', 'الدمية'], answer: 'الماء' },
        ]), count: 3 } },
      ],
    },
    {
      title: 'القوى والحواس', emoji: '🧲', sem: 2,
      lessons: [
        { id: 's-force', title: 'الدفع والسحب والمغناطيس', emoji: '🧲', explain: [
          { t: 'القوة', text: 'القوة دفع أو سحب. ندفع العربة 🛒 ونسحب الدرج. المغناطيس 🧲 يجذب الأشياء المصنوعة من الحديد.' },
        ], practice: { gen: bank([
          { prompt: 'ماذا يجذب المغناطيس؟', choices: ['📎 مشبك حديدي', '🧸 دمية قماش', '🍎 تفاحة'], answer: '📎 مشبك حديدي' },
          { prompt: 'عندما نفتح الدرج نحن:', choices: ['نسحب', 'ندفع', 'لا نفعل شيئاً'], answer: 'نسحب' },
          { prompt: 'عندما نركل الكرة ⚽ نحن:', choices: ['ندفع', 'نسحب'], answer: 'ندفع' },
        ]), count: 3 } },
        { id: 's-senses', title: 'حواسي الخمس', emoji: '👀', explain: [
          { t: 'نِعَم من الله', text: 'نرى بالعين 👁️، ونسمع بالأذن 👂، ونشم بالأنف 👃، ونتذوق باللسان 👅، ونلمس بالجلد ✋. نحافظ عليها ونشكر الله عليها.' },
        ], practice: { gen: bank([
          { prompt: 'بأي عضو نسمع؟', choices: ['👂', '👃', '👅'], answer: '👂' },
          { prompt: 'بأي عضو نشم رائحة الورد؟', choices: ['👃', '👁️', '✋'], answer: '👃' },
          { prompt: 'بأي عضو نتذوق الطعام؟', choices: ['👅', '👂', '👁️'], answer: '👅' },
          { prompt: 'كم عدد الحواس؟', choices: ['٥', '٣', '٧'], answer: '٥' },
        ]), count: 4 } },
        { id: 's-health', title: 'الغذاء الصحي', emoji: '🥗', explain: [
          { t: 'أختار طعاماً مفيداً', text: 'الخضار 🥦 والفواكه 🍎 والحليب 🥛 والتمر 🌴 أطعمة مفيدة. نقلل من الحلوى 🍭 والمشروبات الغازية، ونشرب الماء كثيراً.' },
        ], practice: { gen: bank([
          { prompt: 'أي طعام أكثر فائدة؟', choices: ['🥦', '🍭', '🍟'], answer: '🥦' },
          { prompt: 'ماذا نشرب كثيراً كل يوم؟', choices: ['💧 الماء', '🥤 المشروبات الغازية'], answer: '💧 الماء' },
          { prompt: 'أي وجبة صحية للمدرسة؟', choices: ['🥪 شطيرة وفاكهة', '🍫 شوكولاتة فقط', '🍬 حلوى'], answer: '🥪 شطيرة وفاكهة' },
        ]), count: 3 } },
      ],
    },
  ],
};

// ================= الدراسات الإسلامية =================
export const ISLAMIC = {
  id: 'islamic', name: 'الدراسات الإسلامية', emoji: '🕌', color: 'var(--c-islamic)', hex: '#f59e0b',
  units: [
    {
      title: 'التوحيد', emoji: '☝️', sem: 0,
      lessons: [
        { id: 'i-rabbi', title: 'ربي الله وديني الإسلام', emoji: '🤲', explain: [
          { t: 'الأصول الثلاثة', text: 'من ربكِ؟ ربي الله. ما دينكِ؟ ديني الإسلام. من نبيكِ؟ نبيي محمد ﷺ.' },
          { t: 'الله الخالق', text: 'الله هو الذي خلقني، وخلق كل شيء، ورزقني، وأنعم عليّ بنعم كثيرة. فأعبده وحده ولا أشرك به شيئاً.' },
        ], practice: { gen: bank([
          { prompt: 'من ربكِ؟', choices: ['ربي الله', 'لا أعرف'], answer: 'ربي الله' },
          { prompt: 'ما دينكِ؟', choices: ['ديني الإسلام', 'لا دين لي'], answer: 'ديني الإسلام' },
          { prompt: 'من نبيكِ؟', choices: ['نبيي محمد ﷺ', 'لا أعرف'], answer: 'نبيي محمد ﷺ' },
          { prompt: 'من الذي خلقنا؟', choices: ['الله', 'الشمس', 'الناس'], answer: 'الله' },
        ]), count: 4 } },
        { id: 'i-pillars', title: 'أركان الإسلام', emoji: '🕋', explain: [
          { t: 'خمسة أركان', text: '١) شهادة أن لا إله إلا الله وأن محمداً رسول الله. ٢) إقام الصلاة. ٣) إيتاء الزكاة. ٤) صوم رمضان. ٥) حج البيت لمن استطاع إليه سبيلاً.' },
        ], practice: { gen: bank([
          { prompt: 'كم عدد أركان الإسلام؟', choices: ['٥', '٦', '٣'], answer: '٥' },
          { prompt: 'ما الركن الأول من أركان الإسلام؟', choices: ['الشهادتان', 'الصوم', 'الحج'], answer: 'الشهادتان' },
          { prompt: 'في أي شهر نصوم؟', choices: ['رمضان', 'شوال', 'محرم'], answer: 'رمضان' },
          { prompt: 'إلى أين يذهب المسلمون للحج؟', choices: ['مكة المكرمة', 'الرياض', 'جدة'], answer: 'مكة المكرمة' },
        ]), count: 4 } },
        { id: 'i-iman', title: 'أركان الإيمان', emoji: '💚', explain: [
          { t: 'ستة أركان', text: 'أن تؤمن بالله، وملائكته، وكتبه، ورسله، واليوم الآخر، وتؤمن بالقدر خيره وشره.' },
        ], practice: { gen: bank([
          { prompt: 'كم عدد أركان الإيمان؟', choices: ['٦', '٥', '٤'], answer: '٦' },
          { prompt: 'أي مما يلي من أركان الإيمان؟', choices: ['الإيمان بالملائكة', 'لعب الكرة', 'النوم مبكراً'], answer: 'الإيمان بالملائكة' },
          { prompt: 'ما آخر ركن من أركان الإيمان؟', choices: ['الإيمان بالقدر', 'الإيمان بالكتب', 'الإيمان بالرسل'], answer: 'الإيمان بالقدر' },
        ]), count: 3 } },
        { id: 'i-nabi', title: 'نبيي محمد ﷺ', emoji: '🌙', explain: [
          { t: 'رسول الله ﷺ', text: 'نبينا محمد بن عبد الله ﷺ، وُلد في مكة المكرمة، وهاجر إلى المدينة المنورة، وفيها مسجده ﷺ. نحبه ونطيعه ونصلي عليه.' },
        ], practice: { gen: bank([
          { prompt: 'أين وُلد النبي ﷺ؟', choices: ['مكة المكرمة', 'المدينة المنورة', 'الطائف'], answer: 'مكة المكرمة' },
          { prompt: 'إلى أين هاجر النبي ﷺ؟', choices: ['المدينة المنورة', 'جدة', 'الرياض'], answer: 'المدينة المنورة' },
          { prompt: 'ماذا نقول عند ذكر النبي؟', choices: ['صلى الله عليه وسلم', 'صباح الخير', 'شكراً'], answer: 'صلى الله عليه وسلم' },
        ]), count: 3 } },
      ],
    },
    {
      title: 'الفقه', emoji: '💧', sem: 0,
      lessons: [
        { id: 'i-wudu', title: 'الوضوء', emoji: '🚰', explain: [
          { t: 'صفة الوضوء', text: 'أنوي وأقول: بسم الله، أغسل كفيّ ٣ مرات، أتمضمض وأستنشق ٣ مرات، أغسل وجهي ٣ مرات، أغسل يديّ إلى المرفقين ٣ مرات، أمسح رأسي وأذنيّ، أغسل رجليّ إلى الكعبين ٣ مرات.' },
          { t: 'بعد الوضوء', text: 'أقول: أشهد أن لا إله إلا الله وحده لا شريك له، وأشهد أن محمداً عبده ورسوله.' },
        ], practice: { gen: () => ({ type: 'order', prompt: 'رتّبي خطوات الوضوء:', tiles: shuffle(['الكفّان', 'المضمضة', 'الوجه', 'اليدان', 'الرأس', 'الرجلان']), answer: 'الكفّان المضمضة الوجه اليدان الرأس الرجلان', joiner: ' ' }), count: 3 } },
        { id: 'i-salah', title: 'الصلوات الخمس', emoji: '🧎‍♀️', explain: [
          { t: 'خمس صلوات في اليوم', text: 'الفجر ركعتان، الظهر ٤ ركعات، العصر ٤ ركعات، المغرب ٣ ركعات، العشاء ٤ ركعات.' },
        ], practice: { gen: bank([
          { prompt: 'كم ركعة صلاة الفجر؟', choices: ['٢', '٣', '٤'], answer: '٢' },
          { prompt: 'كم ركعة صلاة المغرب؟', choices: ['٣', '٢', '٤'], answer: '٣' },
          { prompt: 'كم ركعة صلاة الظهر؟', choices: ['٤', '٢', '٣'], answer: '٤' },
          { prompt: 'كم صلاة نصلي في اليوم والليلة؟', choices: ['٥', '٣', '٧'], answer: '٥' },
          { prompt: 'أي صلاة تأتي بعد صلاة العصر؟', choices: ['المغرب', 'الفجر', 'الظهر'], answer: 'المغرب' },
          { prompt: 'ماذا نفعل قبل الصلاة؟', choices: ['نتوضأ', 'ننام', 'نأكل'], answer: 'نتوضأ' },
        ]), count: 5 } },
        { id: 'i-tahara', title: 'الطهارة والنظافة', emoji: '🧼', explain: [
          { t: 'الإسلام دين النظافة', text: 'قال رسول الله ﷺ: «الطُّهُورُ شَطْرُ الإِيمَانِ» رواه مسلم. أحافظ على نظافة جسمي وملابسي ومكاني.' },
        ], practice: { gen: bank([
          { prompt: 'أكملي الحديث: «الطُّهُورُ شَطْرُ ...»', choices: ['الإيمان', 'الصلاة', 'الطعام'], answer: 'الإيمان' },
          { prompt: 'متى أغسل يديّ؟', choices: ['قبل الأكل وبعده', 'لا أغسلهما', 'مرة في الشهر'], answer: 'قبل الأكل وبعده' },
        ]), count: 2 } },
      ],
    },
    {
      title: 'الحديث والآداب', emoji: '🌿', sem: 0,
      lessons: [
        { id: 'i-hadith', title: 'أحاديث نبوية قصيرة', emoji: '📜', explain: [
          { t: 'من كلام النبي ﷺ', text: '«الكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ» متفق عليه.\n«تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ» رواه الترمذي.\n«لا تَغْضَبْ» رواه البخاري.\n«خَيْرُكُمْ مَنْ تَعَلَّمَ القُرْآنَ وَعَلَّمَهُ» رواه البخاري.\n«مَنْ لا يَرْحَمُ لا يُرْحَمُ» متفق عليه.' },
        ], practice: { gen: bank([
          { prompt: 'أكملي: «الكَلِمَةُ الطَّيِّبَةُ ...»', choices: ['صدقة', 'جميلة', 'سهلة'], answer: 'صدقة' },
          { prompt: 'أكملي: «تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ ...»', choices: ['صدقة', 'هدية', 'فرحة'], answer: 'صدقة' },
          { prompt: 'أكملي: «خَيْرُكُمْ مَنْ تَعَلَّمَ ... وَعَلَّمَهُ»', choices: ['القرآن', 'الكتابة', 'الرياضة'], answer: 'القرآن' },
          { prompt: 'بماذا أوصى النبي ﷺ الرجل الذي طلب النصيحة؟', choices: ['لا تغضب', 'نم كثيراً', 'العب كثيراً'], answer: 'لا تغضب' },
          { prompt: 'أكملي: «مَنْ لا يَرْحَمُ ...»', choices: ['لا يُرْحَم', 'يَفرح', 'يَنام'], answer: 'لا يُرْحَم' },
        ]), count: 5 } },
        { id: 'i-adab', title: 'آدابي اليومية والأذكار', emoji: '🌙', explain: [
          { t: 'أذكار يومي', text: 'قبل الأكل: بسم الله. بعد الأكل: الحمد لله. عند النوم: باسمك اللهم أموت وأحيا. عند الاستيقاظ: الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور. عند الخروج من البيت: بسم الله توكلت على الله ولا حول ولا قوة إلا بالله.' },
          { t: 'آداب السلام', text: 'أبدأ بالسلام فأقول: السلام عليكم ورحمة الله وبركاته، والرد: وعليكم السلام ورحمة الله وبركاته.' },
        ], practice: { gen: bank([
          { prompt: 'ماذا أقول قبل النوم؟', choices: ['باسمك اللهم أموت وأحيا', 'الحمد لله', 'السلام عليكم'], answer: 'باسمك اللهم أموت وأحيا' },
          { prompt: 'ماذا أقول عندما أستيقظ؟', choices: ['الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور', 'بسم الله', 'تصبحون على خير'], answer: 'الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور' },
          { prompt: 'ما رد السلام؟', choices: ['وعليكم السلام ورحمة الله وبركاته', 'صباح الخير', 'مرحباً'], answer: 'وعليكم السلام ورحمة الله وبركاته' },
          { prompt: 'ماذا أقول عند الخروج من البيت؟', choices: ['بسم الله توكلت على الله', 'الحمد لله', 'غفرانك'], answer: 'بسم الله توكلت على الله' },
          { prompt: 'كيف أعامل والديّ؟', choices: ['أطيعهما وأحسن إليهما', 'أرفع صوتي عليهما', 'لا أسمع كلامهما'], answer: 'أطيعهما وأحسن إليهما' },
        ]), count: 5 } },
        { id: 'i-madinah', title: 'مدينتي: المدينة المنورة', emoji: '🌴', explain: [
          { t: 'مدينة رسول الله ﷺ', text: 'المدينة المنورة مدينة مباركة، هاجر إليها النبي ﷺ. فيها المسجد النبوي، ومسجد قباء وهو أول مسجد بُني في الإسلام، وجبل أُحد. وتشتهر بالنخيل وتمر العجوة.' },
        ], practice: { gen: bank([
          { prompt: 'ما أول مسجد بُني في الإسلام؟', choices: ['مسجد قباء', 'مسجد الحي', 'لا أعرف'], answer: 'مسجد قباء' },
          { prompt: 'ما الجبل المشهور في المدينة المنورة؟', choices: ['جبل أُحد', 'جبل طويق', 'جبل الهدا'], answer: 'جبل أُحد' },
          { prompt: 'بماذا تشتهر المدينة المنورة؟', choices: ['النخيل والتمور', 'الثلوج', 'البحار'], answer: 'النخيل والتمور' },
        ]), count: 3 } },
      ],
    },
  ],
};

// ================= اللغة الإنجليزية =================
const ANIMALS = [['cat', '🐱'], ['dog', '🐶'], ['fish', '🐟'], ['bird', '🐦'], ['lion', '🦁'], ['camel', '🐪'], ['horse', '🐴'], ['duck', '🦆'], ['cow', '🐄'], ['rabbit', '🐰']];
const FOOD = [['apple', '🍎'], ['banana', '🍌'], ['milk', '🥛'], ['bread', '🍞'], ['egg', '🥚'], ['dates', '🌴'], ['orange', '🍊'], ['water', '💧']];
const SCHOOL = [['book', '📘'], ['pen', '🖊️'], ['bag', '🎒'], ['pencil', '✏️'], ['ruler', '📏'], ['scissors', '✂️']];
const FAMILY = [['mother', '👩'], ['father', '👨'], ['sister', '👧'], ['brother', '👦'], ['grandmother', '👵'], ['grandfather', '👴'], ['baby', '👶']];
const BODY = [['eye', '👁️'], ['ear', '👂'], ['nose', '👃'], ['hand', '✋'], ['foot', '🦶'], ['mouth', '👄']];
const COLORS = [['red', '#ef4444'], ['blue', '#3b82f6'], ['green', '#22c55e'], ['yellow', '#facc15'], ['pink', '#f472b6'], ['purple', '#a855f7'], ['orange', '#f97316'], ['black', '#111827'], ['white', '#ffffff'], ['brown', '#92400e']];
const NUMS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

const listenPick = (list) => () => {
  const [w, e] = pickOne(list);
  const others = shuffle(list.filter((x) => x[0] !== w)).slice(0, 3).map((x) => x[1]);
  return { type: 'listen', lang: 'en-US', prompt: 'Listen and choose 👂 استمعي واختاري الصورة', target: w, choices: shuffle([e, ...others]), answer: e, choiceStyle: 'emoji', explain: `${w} = ${e}` };
};
const wordPick = (list) => () => {
  const [w, e] = pickOne(list);
  const others = shuffle(list.filter((x) => x[0] !== w)).slice(0, 3).map((x) => x[0]);
  return { type: 'mcq', prompt: 'What is this? ما اسمه بالإنجليزية؟', visual: { kind: 'emoji', text: e, size: 90 }, choices: shuffle([w, ...others]), answer: w, choiceStyle: 'en', sayAnswerLang: 'en-US' };
};
const gColor = () => {
  const [w, c] = pickOne(COLORS);
  return { type: 'mcq', prompt: 'What color is this? ما هذا اللون؟', visual: { kind: 'color', color: c }, choices: bankChoices(w, COLORS.map((x) => x[0])), answer: w, choiceStyle: 'en', sayAnswerLang: 'en-US' };
};
const gNum = () => {
  const n = Math.floor(Math.random() * 21);
  return { type: 'listen', lang: 'en-US', prompt: 'Listen and choose the number 👂', target: NUMS[n], choices: shuffle([...new Set([n, (n + 1) % 21, (n + 3) % 21, (n + 10) % 21])]).map(String), answer: String(n), choiceStyle: 'en' };
};
const LETTERS = [['A', 'apple', '🍎'], ['B', 'ball', '⚽'], ['C', 'cat', '🐱'], ['D', 'dog', '🐶'], ['E', 'egg', '🥚'], ['F', 'fish', '🐟'], ['G', 'girl', '👧'], ['H', 'hat', '🎩'], ['I', 'ice cream', '🍦'], ['J', 'juice', '🧃'], ['K', 'kite', '🪁'], ['L', 'lion', '🦁'], ['M', 'moon', '🌙'], ['N', 'nose', '👃'], ['O', 'orange', '🍊'], ['P', 'pen', '🖊️'], ['Q', 'queen', '👸'], ['R', 'rabbit', '🐰'], ['S', 'sun', '☀️'], ['T', 'tree', '🌳'], ['U', 'umbrella', '☂️'], ['V', 'van', '🚐'], ['W', 'watch', '⌚'], ['X', 'box', '📦'], ['Y', 'yo-yo', '🪀'], ['Z', 'zebra', '🦓']];
const gLetter = () => {
  const [L, w, e] = pickOne(LETTERS.filter((x) => x[0] !== 'X'));
  return { type: 'mcq', prompt: `${e} ${w} — starts with which letter? يبدأ بأي حرف؟`, say: w, sayLang: 'en-US', choices: bankChoices(L, LETTERS.map((x) => x[0])), answer: L, choiceStyle: 'en' };
};

export const ENGLISH = {
  id: 'english', name: 'English', emoji: '🔤', color: 'var(--c-english)', hex: '#f97316',
  units: [
    {
      title: 'Letters & Phonics — الحروف', emoji: '🔠', sem: 0,
      lessons: [
        { id: 'e-letters', title: 'ABC — الحروف وأصواتها', emoji: '🅰️', lang: 'en-US', explain: [
          { t: 'A B C', text: 'A is for apple 🍎. B is for ball ⚽. C is for cat 🐱. D is for dog 🐶. E is for egg 🥚.', lang: 'en-US' },
          { t: 'F to J', text: 'F is for fish 🐟. G is for girl 👧. H is for hat 🎩. I is for ice cream 🍦. J is for juice 🧃.', lang: 'en-US' },
        ], practice: { gen: gLetter, count: 8 } },
        { id: 'e-numbers', title: 'Numbers 1–20 — الأعداد', emoji: '🔢', explain: [
          { t: 'Count with me', text: 'one, two, three, four, five, six, seven, eight, nine, ten', lang: 'en-US' },
          { t: 'Eleven to twenty', text: 'eleven, twelve, thirteen, fourteen, fifteen, sixteen, seventeen, eighteen, nineteen, twenty', lang: 'en-US' },
        ], practice: { gen: gNum, count: 8 } },
        { id: 'e-colors', title: 'Colors — الألوان', emoji: '🎨', explain: [
          { t: 'Colors', text: 'red, blue, green, yellow, pink, purple, orange, black, white, brown', lang: 'en-US' },
        ], practice: { gen: gColor, count: 8 } },
      ],
    },
    {
      title: 'My World — عالمي', emoji: '🌍', sem: 0,
      lessons: [
        { id: 'e-animals', title: 'Animals — الحيوانات', emoji: '🐱', explain: [{ t: 'Animals', text: 'cat, dog, fish, bird, lion, camel, horse, duck, cow, rabbit', lang: 'en-US' }], practice: { gen: (l) => (Math.random() < 0.5 ? listenPick(ANIMALS)(l) : wordPick(ANIMALS)(l)), count: 8 } },
        { id: 'e-family', title: 'My Family — عائلتي', emoji: '👨‍👩‍👧', explain: [{ t: 'Family', text: 'mother, father, sister, brother, grandmother, grandfather, baby', lang: 'en-US' }], practice: { gen: listenPick(FAMILY), count: 6 } },
        { id: 'e-food', title: 'Food — الطعام', emoji: '🍎', explain: [{ t: 'Food', text: 'apple, banana, milk, bread, egg, dates, orange, water', lang: 'en-US' }], practice: { gen: (l) => (Math.random() < 0.5 ? listenPick(FOOD)(l) : wordPick(FOOD)(l)), count: 8 } },
        { id: 'e-school', title: 'At School — في المدرسة', emoji: '🎒', explain: [{ t: 'School things', text: 'book, pen, bag, pencil, ruler, scissors', lang: 'en-US' }], practice: { gen: listenPick(SCHOOL), count: 6 } },
        { id: 'e-body', title: 'My Body — جسمي', emoji: '✋', explain: [{ t: 'Body', text: 'eye, ear, nose, hand, foot, mouth', lang: 'en-US' }], practice: { gen: listenPick(BODY), count: 6 } },
      ],
    },
  ],
};
