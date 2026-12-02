// المعلمة الذكية: تصحيح الواجبات من الصور، والإجابة عن الأسئلة — عبر Claude API
// المفتاح يضيفه ولي الأمر ويُحفظ على هذا الجهاز فقط.
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import * as z from 'zod/v4';
import { gradeLabel } from '../data/subjects.js';

export const AI_MODELS = [
  { id: 'claude-opus-5-5', name: 'Claude Opus 5.5', note: 'الأدق (افتراضي)' },
  { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', note: 'متوازن وأسرع' },
  { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', note: 'الأقل تكلفة' },
];

export const hasAi = (state) => !!state?.settings?.aiKey?.trim();

function client(state) {
  return new Anthropic({
    apiKey: state.settings.aiKey.trim(),
    // التطبيق يعمل على جهاز العائلة، والمفتاح محفوظ محلياً فيه
    dangerouslyAllowBrowser: true,
    maxRetries: 2,
  });
}

function model(state) {
  return state.settings.aiModel || 'claude-opus-5-5';
}

/** معاملات مشتركة: التحويل الاحتياطي عند الرفض (غير متاح لـ Haiku) */
function fallbackParams(m) {
  if (m.startsWith('claude-haiku')) return {};
  return { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };
}

export function teacherSystem(state, extra = '') {
  const name = state.profile.name || 'الطالبة';
  return `أنتِ "المعلمة نور"، معلمة لطيفة وصبورة في تطبيق تعليمي اسمه "بستاني".
تتحدثين مع ${name}، طالبة في ${gradeLabel(state.profile.grade)} في ${state.profile.city || 'المدينة المنورة'} بالمملكة العربية السعودية، وتدرس منهج وزارة التعليم السعودية (لغتي، الرياضيات، العلوم، الدراسات الإسلامية، القرآن الكريم، اللغة الإنجليزية، والدراسات الاجتماعية من الصف الرابع).

أسلوبكِ:
- عربية فصحى سهلة تناسب عمرها (حوالي ${5 + (state.profile.grade || 2)} سنوات)، بجمل قصيرة، وخاطبيها بصيغة المؤنث.
- اشرحي بخطوات صغيرة وأمثلة من حياتها (التمر، المدرسة، الأسرة، المسجد النبوي).
- اكتبي الأرقام بالأرقام العربية المشرقية (١، ٢، ٣) كما في كتبها المدرسية.
- شجّعيها وامدحي محاولتها، واستعملي بعض الرموز التعبيرية اللطيفة باعتدال.
- إذا سألت عن الحل مباشرة، أعطيها تلميحاً أولاً واسأليها سؤالاً يقودها للحل، ثم وضّحي الحل إن طلبت.
- في المسائل الشرعية التزمي بما يُدرَّس في المنهج السعودي وبالأدلة الصحيحة، ولا تخترعي أحاديث.
- لا تطلبي أي معلومات شخصية، وإذا سألت عن شيء غير مناسب لعمرها فوجّهيها بلطف لسؤال والديها.
- اجعلي الإجابة قصيرة (أقل من ١٢٠ كلمة) إلا إذا طُلب شرح مفصل.
${extra}`;
}

export function friendlyError(e) {
  if (e instanceof Anthropic.AuthenticationError) return 'مفتاح الذكاء الاصطناعي غير صحيح. اطلبي من ولي الأمر مراجعته 🔑';
  if (e instanceof Anthropic.PermissionDeniedError) return 'المفتاح لا يملك صلاحية لهذا النموذج 🔑';
  if (e instanceof Anthropic.RateLimitError) return 'المعلمة مشغولة قليلاً، حاولي بعد دقيقة ⏳';
  if (e instanceof Anthropic.APIConnectionError) return 'لا يوجد اتصال بالإنترنت 📶';
  if (e instanceof Anthropic.BadRequestError) return 'تعذّر فهم الطلب. جرّبي صورة أوضح أو سؤالاً أقصر 🙏';
  if (e instanceof Anthropic.APIError) return 'حدث خطأ في الخدمة، حاولي لاحقاً 🙏';
  return e?.message || 'حدث خطأ غير متوقع';
}

function textOf(msg) {
  if (msg.stop_reason === 'refusal') return 'عذراً، لا أستطيع المساعدة في هذا السؤال. اسألي والديكِ 💕';
  return msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
}

/** سؤال واحد وإجابة واحدة */
export async function askTeacherOnce(state, prompt, extra = '') {
  const m = model(state);
  try {
    const msg = await client(state).beta.messages.create({
      model: m,
      max_tokens: 4000,
      system: teacherSystem(state, extra),
      output_config: { effort: 'low' },
      messages: [{ role: 'user', content: prompt }],
      ...fallbackParams(m),
    });
    return textOf(msg);
  } catch (e) {
    throw new Error(friendlyError(e));
  }
}

/** محادثة مع بث النص أثناء كتابته */
export async function streamTeacher(state, history, onText, extra = '') {
  const m = model(state);
  try {
    const stream = client(state).beta.messages.stream({
      model: m,
      max_tokens: 4000,
      system: teacherSystem(state, extra),
      output_config: { effort: 'low' },
      messages: history,
      ...fallbackParams(m),
    });
    stream.on('text', (_delta, snapshot) => onText(snapshot));
    const final = await stream.finalMessage();
    return textOf(final);
  } catch (e) {
    throw new Error(friendlyError(e));
  }
}

// ===== تصحيح الواجب من صورة =====
const HomeworkSchema = z.object({
  subject: z.string().describe('المادة: لغتي / الرياضيات / العلوم / الدراسات الإسلامية / الإنجليزية / أخرى'),
  page_summary: z.string().describe('وصف قصير جداً لمحتوى الصفحة'),
  items: z.array(z.object({
    number: z.string().describe('رقم السؤال كما في الصفحة أو ترتيبه'),
    question: z.string().describe('نص السؤال باختصار'),
    child_answer: z.string().describe('ما كتبته الطالبة، أو فارغ إن لم تجب'),
    status: z.enum(['correct', 'wrong', 'unanswered', 'unclear']),
    correct_answer: z.string().describe('الإجابة الصحيحة'),
    hint: z.string().describe('تلميح يساعدها دون إعطاء الإجابة'),
    steps: z.array(z.string()).describe('خطوات الحل بلغة بسيطة'),
    explanation: z.string().describe('شرح قصير ومشجع للطفلة'),
  })),
  encouragement: z.string().describe('رسالة تشجيع للطفلة باسمها'),
  parent_note: z.string().describe('ملاحظة قصيرة لولي الأمر عن نقاط القوة وما يحتاج تدريباً'),
  stars: z.number().int().describe('من ٠ إلى ٣ حسب نسبة الإجابات الصحيحة'),
});

const MODE_TEXT = {
  check: 'المهمة: صحّحي إجابات الطالبة الموجودة في الصورة. لكل سؤال حدّدي هل إجابتها صحيحة أم خاطئة أم لم تجب. إذا كانت خاطئة فاشرحي الخطأ بلطف واذكري الإجابة الصحيحة.',
  teach: 'المهمة: الطالبة تريد أن تتعلم كيف تحل هذه التمارين بنفسها. لكل سؤال أعطيها تلميحاً واضحاً وخطوات الحل خطوة بخطوة بأسلوب تعليمي، مع ذكر الإجابة النهائية في correct_answer.',
  solve: 'المهمة: حلّي كل التمارين الموجودة في الصورة حلاً كاملاً صحيحاً، مع خطوات مبسطة وشرح قصير لكل سؤال حتى تفهم الطالبة الحل.',
};

/**
 * @param {string} base64 الصورة بدون البادئة
 * @param {'check'|'teach'|'solve'} mode
 */
export async function analyzeHomework(state, base64, mediaType, mode = 'check', note = '') {
  const m = model(state);
  try {
    const msg = await client(state).beta.messages.parse({
      model: m,
      max_tokens: 16000,
      system: teacherSystem(state, 'أنتِ الآن تصحّحين صفحة من كتاب أو دفتر الطالبة. اقرئي خط الطفلة بعناية، وإذا لم تكوني متأكدة من قراءة إجابة فاجعلي الحالة unclear. لا تخترعي أسئلة غير موجودة في الصورة.'),
      output_config: { effort: 'medium', format: betaZodOutputFormat(HomeworkSchema) },
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
          { type: 'text', text: `${MODE_TEXT[mode]}${note ? `\nملاحظة من الطالبة: ${note}` : ''}\nاكتبي كل النصوص بالعربية (إلا تمارين اللغة الإنجليزية فاكتبي الإجابة بالإنجليزية والشرح بالعربية).` },
        ],
      }],
      ...fallbackParams(m),
    });
    if (msg.stop_reason === 'refusal') throw new Error('تعذّر تحليل هذه الصورة. جرّبي صورة أخرى 📷');
    if (!msg.parsed_output) throw new Error('لم أستطع قراءة الصفحة جيداً. صوّريها في مكان مضيء وبشكل مستقيم 📷');
    return msg.parsed_output;
  } catch (e) {
    if (e instanceof Anthropic.APIError || e instanceof Anthropic.AnthropicError) throw new Error(friendlyError(e));
    throw e;
  }
}

/** شرح صفحة من الكتاب المدرسي */
export async function explainPage(state, base64, mediaType, note = '') {
  const m = model(state);
  try {
    const msg = await client(state).beta.messages.create({
      model: m,
      max_tokens: 8000,
      system: teacherSystem(state, 'أنتِ الآن تشرحين صفحة من الكتاب المدرسي. لا تذكري معلومات غير موجودة في الصفحة إلا للتوضيح البسيط.'),
      output_config: { effort: 'medium' },
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
          { type: 'text', text: `اشرحي لي هذه الصفحة من كتابي المدرسي بهذا الترتيب:\n١) 🎯 الفكرة الرئيسة في جملة.\n٢) 📘 الشرح المبسّط في نقاط قصيرة مع مثال من حياتي.\n٣) ✨ كلمات مهمة ومعناها.\n٤) ❓ ثلاثة أسئلة سريعة للمراجعة مع إجاباتها في النهاية.${note ? `\nملاحظة: ${note}` : ''}` },
        ],
      }],
      ...fallbackParams(m),
    });
    return textOf(msg);
  } catch (e) {
    throw new Error(friendlyError(e));
  }
}

/** اختبار المفتاح */
export async function testKey(state) {
  const msg = await client(state).messages.create({
    model: model(state),
    max_tokens: 50,
    output_config: { effort: 'low' },
    messages: [{ role: 'user', content: 'قولي: مرحباً' }],
  });
  return textOf(msg);
}
