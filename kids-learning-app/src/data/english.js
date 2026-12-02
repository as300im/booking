// English for grades 1–6: listening, speaking (pronunciation), reading, spelling, grammar
import { pickOne, shuffle, bankChoices, L, U } from './helpers.js';

export const VOCAB = {
  animals: [['cat', '🐱'], ['dog', '🐶'], ['fish', '🐟'], ['bird', '🐦'], ['lion', '🦁'], ['camel', '🐪'], ['horse', '🐴'], ['duck', '🦆'], ['cow', '🐄'], ['rabbit', '🐰']],
  family: [['mother', '👩'], ['father', '👨'], ['sister', '👧'], ['brother', '👦'], ['grandmother', '👵'], ['grandfather', '👴'], ['baby', '👶']],
  body: [['eye', '👁️'], ['ear', '👂'], ['nose', '👃'], ['hand', '✋'], ['foot', '🦶'], ['mouth', '👄'], ['leg', '🦵']],
  food: [['apple', '🍎'], ['banana', '🍌'], ['milk', '🥛'], ['bread', '🍞'], ['egg', '🥚'], ['orange', '🍊'], ['water', '💧'], ['cake', '🍰'], ['rice', '🍚']],
  school: [['book', '📘'], ['pen', '🖊️'], ['bag', '🎒'], ['pencil', '✏️'], ['ruler', '📏'], ['scissors', '✂️'], ['desk', '🪑']],
  toys: [['ball', '⚽'], ['doll', '🪆'], ['kite', '🪁'], ['teddy bear', '🧸'], ['car', '🚗'], ['balloon', '🎈']],
  clothes: [['shirt', '👕'], ['dress', '👗'], ['cap', '🧢'], ['shoes', '👟'], ['socks', '🧦'], ['coat', '🧥'], ['trousers', '👖']],
  weather: [['sunny', '☀️'], ['cloudy', '☁️'], ['rainy', '🌧️'], ['snowy', '❄️'], ['windy', '💨'], ['hot', '🥵'], ['cold', '🥶']],
  feelings: [['happy', '😀'], ['sad', '😢'], ['angry', '😠'], ['tired', '😴'], ['scared', '😨'], ['hungry', '🤤']],
  places: [['school', '🏫'], ['hospital', '🏥'], ['mosque', '🕌'], ['house', '🏠'], ['shop', '🛒'], ['park', '🏞️']],
  jobs: [['doctor', '👩‍⚕️'], ['cook', '👨‍🍳'], ['police officer', '👮'], ['teacher', '👩‍🏫'], ['firefighter', '👨‍🚒'], ['pilot', '👨‍✈️'], ['farmer', '👨‍🌾']],
  transport: [['car', '🚗'], ['bus', '🚌'], ['plane', '✈️'], ['bike', '🚲'], ['ship', '🚢'], ['train', '🚆']],
  actions: [['run', '🏃‍♀️'], ['swim', '🏊‍♀️'], ['write', '✍️'], ['read', '📖'], ['eat', '🍽️'], ['sleep', '😴'], ['jump', '🤸‍♀️'], ['draw', '🎨']],
  rooms: [['bedroom', '🛏️'], ['kitchen', '🍳'], ['bathroom', '🛁'], ['living room', '🛋️'], ['garden', '🌳']],
  routine: [['wake up', '⏰'], ['brush my teeth', '🪥'], ['have breakfast', '🥣'], ['go to school', '🏫'], ['do my homework', '📝'], ['go to bed', '🛏️']],
  sports: [['football', '⚽'], ['basketball', '🏀'], ['tennis', '🎾'], ['swimming', '🏊‍♀️'], ['cycling', '🚴‍♀️'], ['running', '🏃‍♀️']],
  health: [['broccoli', '🥦'], ['burger', '🍔'], ['carrot', '🥕'], ['chips', '🍟'], ['salad', '🥗'], ['candy', '🍬']],
  town: [['bank', '🏦'], ['post office', '📮'], ['supermarket', '🏪'], ['hotel', '🏨'], ['museum', '🏛️'], ['library', '📚']],
  tech: [['computer', '💻'], ['phone', '📱'], ['camera', '📷'], ['headphones', '🎧'], ['printer', '🖨️'], ['robot', '🤖']],
  travel: [['airport', '🛫'], ['suitcase', '🧳'], ['map', '🗺️'], ['ticket', '🎫'], ['passport', '🛂'], ['beach', '🏖️']],
  nature: [['tree', '🌳'], ['flower', '🌸'], ['mountain', '⛰️'], ['river', '🏞️'], ['desert', '🏜️'], ['sea', '🌊']],
  colors: [['red', '🔴'], ['blue', '🔵'], ['green', '🟢'], ['yellow', '🟡'], ['purple', '🟣'], ['orange', '🟠'], ['black', '⚫'], ['white', '⚪'], ['brown', '🟤']],
};
const NUMS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const LETTERS = [['A', 'apple', '🍎'], ['B', 'ball', '⚽'], ['C', 'cat', '🐱'], ['D', 'dog', '🐶'], ['E', 'egg', '🥚'], ['F', 'fish', '🐟'], ['G', 'girl', '👧'], ['H', 'hat', '🎩'], ['I', 'ice cream', '🍦'], ['J', 'juice', '🧃'], ['K', 'kite', '🪁'], ['L', 'lion', '🦁'], ['M', 'moon', '🌙'], ['N', 'nose', '👃'], ['O', 'orange', '🍊'], ['P', 'pen', '🖊️'], ['Q', 'queen', '👸'], ['R', 'rabbit', '🐰'], ['S', 'sun', '☀️'], ['T', 'tree', '🌳'], ['U', 'umbrella', '☂️'], ['V', 'van', '🚐'], ['W', 'watch', '⌚'], ['Y', 'yo-yo', '🪀'], ['Z', 'zebra', '🦓']];

// ===== أنواع الأنشطة =====
const EN = { lang: 'en-US', sayLang: 'en-US' };
/** عزل النص الإنجليزي داخل جملة عربية حتى تظهر علامات الترقيم في مكانها */
const iso = (t) => `\u2068${t}\u2069`;
const actListen = (list) => { const [w, e] = pickOne(list); const others = shuffle(list.filter((x) => x[0] !== w && x[1] !== e)).slice(0, 3).map((x) => x[1]); return { ...EN, type: 'listen', prompt: `${iso('Listen and choose')} 👂 استمعي واختاري الصورة`, target: w, choices: shuffle([e, ...others]), answer: e, choiceStyle: 'emoji', explain: `${w} = ${e}` }; };
const actName = (list) => { const [w, e] = pickOne(list); const others = shuffle(list.filter((x) => x[0] !== w)).slice(0, 3).map((x) => x[0]); return { ...EN, type: 'mcq', prompt: `${iso('What is this?')} 🔎 ما اسمها بالإنجليزية؟`, say: 'What is this?', visual: { kind: 'emoji', text: e, size: 96 }, choices: shuffle([w, ...others]), answer: w, choiceStyle: 'en', sayAnswerLang: 'en-US' }; };
const actRead = (list) => { const [w, e] = pickOne(list); const others = shuffle(list.filter((x) => x[0] !== w)).slice(0, 3).map((x) => x[1]); return { ...EN, type: 'mcq', prompt: `${iso('Read and choose')} 📖 اقرئي الكلمة واختاري صورتها`, big: w, bigLtr: true, choices: shuffle([e, ...others]), answer: e, choiceStyle: 'emoji', say: 'Read and choose' }; };
const actSpell = (list) => {
  const cand = list.filter((x) => !x[0].includes(' ') && x[0].length <= 8);
  const [w, e] = pickOne(cand.length ? cand : list);
  let tiles = shuffle(w.split(''));
  if (tiles.join('') === w && w.length > 1) tiles = [...tiles].reverse();
  return { ...EN, type: 'order', prompt: `${iso('Spell the word')} ✍️ تهجّي الكلمة ${e}`, say: w, tiles, answer: w, joiner: '', ltr: true };
};
const actSpeak = (list) => { const [w, e] = pickOne(list); return { ...EN, type: 'speak', prompt: `${iso('Say it!')} 🎤 انطقي الكلمة ${e}`, say: w, target: w, answer: w }; };
/** مولد يمزج مهارات اللغة الأربع لمجموعة مفردات */
export const skills = (list, mix = { listen: 3, name: 3, read: 2, spell: 2, speak: 2 }) => () => {
  const bag = Object.entries(mix).flatMap(([k, n]) => Array(n).fill(k));
  const k = pickOne(bag);
  return { listen: actListen, name: actName, read: actRead, spell: actSpell, speak: actSpeak }[k](list);
};
const gLetter = () => { const [Lt, w, e] = pickOne(LETTERS); return { ...EN, type: 'mcq', prompt: `${e} ${iso(`${w} — starts with which letter?`)} يبدأ بأي حرف؟`, say: w, choices: bankChoices(Lt, LETTERS.map((x) => x[0])), answer: Lt, choiceStyle: 'en' }; };
const gLetterSound = () => { const [Lt] = pickOne(LETTERS); return { ...EN, type: 'listen', prompt: 'Listen and choose the letter 👂', target: Lt, choices: bankChoices(Lt, LETTERS.map((x) => x[0])), answer: Lt, choiceStyle: 'en' }; };
const gNum = (max = 10) => () => { const n = Math.floor(Math.random() * (max + 1)); return { ...EN, type: 'listen', prompt: 'Listen and choose the number 👂', target: NUMS[n], choices: shuffle([...new Set([n, (n + 1) % (max + 1), (n + 3) % (max + 1), (n + 5) % (max + 1)])]).map(String), answer: String(n), choiceStyle: 'en' }; };
const gNumWord = (max = 20) => () => { const n = Math.floor(Math.random() * (max + 1)); return { ...EN, type: 'mcq', prompt: `${iso(`How do we write ${n}?`)} كيف نكتب العدد؟`, say: `How do we write ${n}?`, choices: bankChoices(NUMS[n], NUMS.slice(0, max + 1)), answer: NUMS[n], choiceStyle: 'en', sayAnswerLang: 'en-US' }; };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const gDays = () => { const i = Math.floor(Math.random() * 7); return Math.random() < 0.5 ? { ...EN, type: 'listen', prompt: 'Listen and choose the day 👂', target: DAYS[i], choices: bankChoices(DAYS[i], DAYS), answer: DAYS[i], choiceStyle: 'en' } : { ...EN, type: 'mcq', prompt: `What day comes after ${DAYS[i]}?`, choices: bankChoices(DAYS[(i + 1) % 7], DAYS), answer: DAYS[(i + 1) % 7], choiceStyle: 'en', sayAnswerLang: 'en-US' }; };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const gMonths = () => { const i = Math.floor(Math.random() * 12); return { ...EN, type: 'mcq', prompt: `Which month comes after ${MONTHS[i]}?`, choices: bankChoices(MONTHS[(i + 1) % 12], MONTHS), answer: MONTHS[(i + 1) % 12], choiceStyle: 'en', sayAnswerLang: 'en-US' }; };
/** قواعد: [جملة بها ___، الإجابة، ...خيارات] */
const grammar = (rows) => () => { const [s, a, ...w] = pickOne(rows); return { ...EN, type: 'mcq', prompt: `${iso('Choose the correct word')} ✅ اختاري الكلمة الصحيحة`, big: s, bigLtr: true, choices: shuffle([a, ...w]), answer: a, choiceStyle: 'en', explain: s.replace('___', a), say: s.replace(/\(.*\)/, '').replace('___', 'blank') }; };
const readText = (text, qs) => () => { const [p, a, ...w] = pickOne(qs); return { ...EN, type: 'mcq', prompt: p, passage: text, passageLang: 'en-US', choices: shuffle([a, ...w]), answer: a, choiceStyle: 'en' }; };
const sayText = (rows) => () => { const t = pickOne(rows); return { ...EN, type: 'speak', prompt: `${iso('Read aloud')} 🎤 اقرئي الجملة بصوتكِ`, say: t, target: t, answer: t }; };

const V = (id, emoji, title, list, words, extra) => L(id, emoji, title, [{ t: title, text: words || list.map((x) => `${x[1]} ${x[0]}`).join('   '), lang: 'en-US' }], skills(list), { count: 8, ...extra });

const meta = { id: 'english', name: 'English', emoji: '🔤', color: 'var(--c-english)', hex: '#f97316' };

export const ENGLISH_GRADES = {
  1: { ...meta, units: [
    U('Hello English!', '👋', 0, [
      L('g1e-abc', '🅰️', 'ABC — الحروف', [{ t: 'The alphabet', text: 'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z', lang: 'en-US' }], () => (Math.random() < 0.5 ? gLetterSound() : gLetter())),
      L('g1e-num', '🔢', 'Numbers 1–10', [{ t: 'Count', text: 'one, two, three, four, five, six, seven, eight, nine, ten', lang: 'en-US' }], gNum(10)),
      V('g1e-colors', '🎨', 'Colors — الألوان', VOCAB.colors),
      V('g1e-animals', '🐱', 'Animals — الحيوانات', VOCAB.animals),
      V('g1e-family', '👨‍👩‍👧', 'My family — عائلتي', VOCAB.family),
      V('g1e-toys', '🧸', 'Toys — الألعاب', VOCAB.toys),
    ]),
  ] },
  2: { ...meta, units: [
    U('Letters & Numbers', '🔠', 0, [
      L('e-letters', '🅰️', 'ABC — الحروف وأصواتها', [{ t: 'A to Z', text: 'A is for apple 🍎. B is for ball ⚽. C is for cat 🐱. D is for dog 🐶. E is for egg 🥚.', lang: 'en-US' }], () => (Math.random() < 0.5 ? gLetterSound() : gLetter())),
      L('e-numbers', '🔢', 'Numbers 1–20 — الأعداد', [{ t: 'Count with me', text: 'one, two, three ... eighteen, nineteen, twenty', lang: 'en-US' }], () => (Math.random() < 0.6 ? gNum(20)() : gNumWord(20)())),
      V('e-colors', '🎨', 'Colors — الألوان', VOCAB.colors),
    ]),
    U('My World — عالمي', '🌍', 0, [
      V('e-animals', '🐱', 'Animals — الحيوانات', VOCAB.animals),
      V('e-family', '👨‍👩‍👧', 'My Family — عائلتي', VOCAB.family),
      V('e-food', '🍎', 'Food — الطعام', VOCAB.food),
      V('e-school', '🎒', 'At School — في المدرسة', VOCAB.school),
      V('e-body', '✋', 'My Body — جسمي', VOCAB.body),
    ]),
  ] },
  3: { ...meta, units: [
    U('Words around me', '🌈', 1, [
      V('g3e-clothes', '👕', 'Clothes — الملابس', VOCAB.clothes),
      V('g3e-weather', '⛅', 'Weather — الطقس', VOCAB.weather),
      V('g3e-feelings', '😀', 'Feelings — المشاعر', VOCAB.feelings),
      V('g3e-places', '🏫', 'Places — الأماكن', VOCAB.places),
    ]),
    U('People & Actions', '🏃‍♀️', 2, [
      V('g3e-jobs', '👩‍⚕️', 'Jobs — المهن', VOCAB.jobs),
      V('g3e-transport', '🚌', 'Transport — المواصلات', VOCAB.transport),
      V('g3e-actions', '🏃‍♀️', 'Actions — الأفعال', VOCAB.actions),
      L('g3e-days', '📅', 'Days of the week', [{ t: 'Days', text: DAYS.join(', '), lang: 'en-US' }], gDays),
      L('g3e-grammar', '✅', 'I am / He is / They are', [{ t: 'Be', text: 'I am a girl. She is happy. They are students.', lang: 'en-US' }], grammar([
        ['I ___ a student.', 'am', 'is', 'are'], ['She ___ my sister.', 'is', 'am', 'are'], ['They ___ happy.', 'are', 'is', 'am'], ['It ___ a cat.', 'is', 'are', 'am'], ['We ___ friends.', 'are', 'is', 'am'],
      ])),
    ]),
  ] },
  4: { ...meta, units: [
    U('My home & day', '🏠', 1, [
      V('g4e-rooms', '🛋️', 'Rooms — غرف البيت', VOCAB.rooms),
      V('g4e-routine', '⏰', 'Daily routine — يومي', VOCAB.routine),
      L('g4e-have', '✅', 'have / has', [{ t: 'have / has', text: 'I have a book. She has a cat. They have bikes.', lang: 'en-US' }], grammar([
        ['I ___ a red bag.', 'have', 'has'], ['She ___ a new doll.', 'has', 'have'], ['They ___ two cats.', 'have', 'has'], ['My brother ___ a ball.', 'has', 'have'], ['We ___ a big garden.', 'have', 'has'],
      ])),
      L('g4e-there', '✅', 'There is / There are', [{ t: 'There is / are', text: 'There is a bed in my room. There are two windows.', lang: 'en-US' }], grammar([
        ['There ___ a book on the desk.', 'is', 'are'], ['There ___ three apples.', 'are', 'is'], ['There ___ a cat under the table.', 'is', 'are'], ['There ___ many stars in the sky.', 'are', 'is'],
      ])),
    ]),
    U('Fun & sports', '⚽', 2, [
      V('g4e-sports', '⚽', 'Sports — الرياضة', VOCAB.sports),
      L('g4e-can', '✅', 'can / can\'t', [{ t: 'Ability', text: 'A fish can swim. A fish can\'t fly. I can read.', lang: 'en-US' }], grammar([
        ['A bird ___ fly.', 'can', "can't"], ['A fish ___ walk.', "can't", 'can'], ['A cat ___ climb trees.', 'can', "can't"], ['A cow ___ fly.', "can't", 'can'],
      ])),
      L('g4e-months', '📅', 'Months — الشهور', [{ t: 'Months', text: MONTHS.join(', '), lang: 'en-US' }], gMonths),
      L('g4e-read', '📖', 'Reading: My day', [{ t: 'My day', text: 'My name is Sara. I wake up at six o\'clock. I have breakfast with my family. I go to school by bus. I like English and Math.', lang: 'en-US' }], readText('My name is Sara. I wake up at six o\'clock. I have breakfast with my family. I go to school by bus. I like English and Math.', [
        ['What time does Sara wake up?', 'six o\'clock', 'nine o\'clock', 'ten o\'clock'], ['How does Sara go to school?', 'by bus', 'by plane', 'by bike'], ['What subjects does Sara like?', 'English and Math', 'Art and Music', 'Science only'],
      ]), { count: 3 }),
    ]),
  ] },
  5: { ...meta, units: [
    U('Healthy life & town', '🥦', 1, [
      V('g5e-health', '🥗', 'Healthy food — طعام صحي', VOCAB.health),
      V('g5e-town', '🏦', 'Places in town — المدينة', VOCAB.town),
      L('g5e-cont', '✅', 'Present continuous', [{ t: 'Now', text: 'I am reading. She is writing. They are playing football.', lang: 'en-US' }], grammar([
        ['She is ___ a book now.', 'reading', 'reads', 'read'], ['They ___ playing football.', 'are', 'is', 'am'], ['I am ___ my homework.', 'doing', 'do', 'does'], ['He is ___ water.', 'drinking', 'drink', 'drinks'],
      ])),
    ]),
    U('Describing things', '🐘', 2, [
      L('g5e-comp', '📏', 'Comparatives', [{ t: 'Bigger, taller', text: 'An elephant is bigger than a cat. A giraffe is taller than a horse.', lang: 'en-US' }], grammar([
        ['An elephant is ___ than a mouse.', 'bigger', 'big', 'biggest'], ['A giraffe is ___ than a dog.', 'taller', 'tall', 'tallest'], ['A plane is ___ than a car.', 'faster', 'fast', 'fastest'], ['Summer is ___ than winter.', 'hotter', 'hot', 'hottest'],
      ])),
      L('g5e-past', '⏪', 'Past simple (regular)', [{ t: 'Yesterday', text: 'Yesterday I played with my sister. We watched a film. I visited my grandmother.', lang: 'en-US' }], grammar([
        ['Yesterday I ___ football.', 'played', 'play', 'playing'], ['Last week we ___ the museum.', 'visited', 'visit', 'visits'], ['She ___ her room yesterday.', 'cleaned', 'clean', 'cleans'], ['They ___ TV last night.', 'watched', 'watch', 'watches'],
      ])),
      L('g5e-prep', '📦', 'Prepositions in / on / under', [{ t: 'Where?', text: 'The cat is on the bed. The ball is under the chair. The book is in the bag.', lang: 'en-US' }], grammar([
        ['The book is ___ the bag. (داخل)', 'in', 'on', 'under'], ['The cat is ___ the table. (فوق)', 'on', 'in', 'under'], ['The ball is ___ the chair. (تحت)', 'under', 'on', 'in'],
      ])),
      L('g5e-say', '🎤', 'Read aloud', [{ t: 'Speak', text: 'Practice reading English sentences with a clear voice.', lang: 'en-US' }], sayText(['I like apples', 'My school is big', 'I can swim', 'She is my sister', 'I love my family']), { count: 5 }),
    ]),
  ] },
  6: { ...meta, units: [
    U('Travel & technology', '✈️', 1, [
      V('g6e-travel', '🧳', 'Travel — السفر', VOCAB.travel),
      V('g6e-tech', '💻', 'Technology — التقنية', VOCAB.tech),
      L('g6e-irreg', '⏪', 'Past simple (irregular)', [{ t: 'Irregular verbs', text: 'go → went, eat → ate, see → saw, have → had, write → wrote, buy → bought', lang: 'en-US' }], grammar([
        ['Yesterday I ___ to the park. (go)', 'went', 'goed', 'go'], ['She ___ a cake last night. (eat)', 'ate', 'eated', 'eats'], ['We ___ a lion at the zoo. (see)', 'saw', 'seed', 'sees'], ['He ___ a new phone. (buy)', 'bought', 'buyed', 'buys'], ['I ___ a letter to my friend. (write)', 'wrote', 'writed', 'writes'],
      ])),
    ]),
    U('Our world', '🌍', 2, [
      V('g6e-nature', '🌳', 'Nature — الطبيعة', VOCAB.nature),
      L('g6e-future', '🔮', 'Future: will / going to', [{ t: 'Tomorrow', text: 'Tomorrow I will visit my grandmother. Next week we are going to travel to Jeddah.', lang: 'en-US' }], grammar([
        ['Tomorrow I ___ visit my friend.', 'will', 'was', 'did'], ['We are going ___ travel next week.', 'to', 'at', 'in'], ['It ___ rain tomorrow.', 'will', 'is', 'was'],
      ])),
      L('g6e-super', '🏆', 'Superlatives', [{ t: 'The biggest', text: 'The whale is the biggest animal. Mount Everest is the highest mountain.', lang: 'en-US' }], grammar([
        ['The blue whale is the ___ animal.', 'biggest', 'bigger', 'big'], ['This is the ___ day of the year.', 'hottest', 'hotter', 'hot'], ['Sara is the ___ girl in the class.', 'tallest', 'taller', 'tall'],
      ])),
      L('g6e-read', '📖', 'Reading: Saving the planet', [{ t: 'Our planet', text: 'We must protect our planet. We can save water and recycle paper and plastic. Planting trees gives us clean air. Small actions make a big difference!', lang: 'en-US' }], readText('We must protect our planet. We can save water and recycle paper and plastic. Planting trees gives us clean air. Small actions make a big difference!', [
        ['What can we recycle?', 'paper and plastic', 'water and air', 'trees'], ['What gives us clean air?', 'planting trees', 'cars', 'plastic'], ['What is the main idea?', 'protecting our planet', 'playing games', 'eating food'],
      ]), { count: 3 }),
    ]),
  ] },
};
