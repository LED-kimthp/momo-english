// 앱에 나오는 모든 낱말과 말. 음성 파일 이름(clip id)도 여기서 정해집니다.
// 낱말을 더하거나 바꾼 뒤에는 tools/voice.py 로 음성을 다시 만드세요.
import { SAYS, TELLS } from './plays.js';

const a = (w) => (/^[aeiou]/.test(w) ? `an ${w}` : `a ${w}`);

// [id, 테마, 그림, 한국어, 옵션]
//  its  : 정답을 문장으로 다시 들려줄 때
//  want : 모모가 먹고 싶다고 말할 때
//  many : 복수형
//  hear : 음성 인식이 비슷하게 잘못 알아듣는 말 (맞은 것으로 인정)
const RAW = [
  ['cat', 'animals', 'cat-face', '고양이', { many: 'cats', hear: ['cut', 'cap', 'kat', 'cats', 'kitty', 'get'] }],
  ['dog', 'animals', 'dog-face', '강아지', { many: 'dogs', hear: ['dogs', 'doc', 'dock', 'doggy', 'puppy'] }],
  ['rabbit', 'animals', 'rabbit-face', '토끼', { hear: ['rabbits', 'bunny', 'robert', 'rapid', 'labit'] }],
  ['bear', 'animals', 'bear', '곰', { hear: ['bare', 'pear', 'beer', 'bears', 'bay', 'bell', 'bayer'] }],
  ['lion', 'animals', 'lion', '사자', { hear: ['lions', 'line', 'ryan', 'lying', 'iron'] }],
  ['elephant', 'animals', 'elephant', '코끼리', { hear: ['elephants', 'elegant', 'element'] }],
  ['pig', 'animals', 'pig-face', '돼지', { hear: ['pigs', 'big', 'pick', 'peg', 'piggy'] }],
  ['duck', 'animals', 'duck', '오리', { many: 'ducks', hear: ['ducks', 'duct', 'dug', 'tuck'] }],
  ['frog', 'animals', 'frog', '개구리', { many: 'frogs', hear: ['frogs', 'flog', 'prague', 'fog', 'rog'] }],
  ['monkey', 'animals', 'monkey-face', '원숭이', { hear: ['monkeys', 'mommy key', 'monk', 'donkey'] }],
  ['cow', 'animals', 'cow-face', '소', { hear: ['cows', 'cal', 'how', 'kau', 'car'] }],
  ['fish', 'animals', 'fish', '물고기', { hear: ['fishes', 'phish', 'finish', 'wish', 'peace', 'dish'] }],

  ['apple', 'food', 'red-apple', '사과', { many: 'apples', hear: ['apples', 'april', 'able', 'apo', 'a pool'] }],
  ['banana', 'food', 'banana', '바나나', { many: 'bananas', hear: ['bananas', 'nana'] }],
  ['strawberry', 'food', 'strawberry', '딸기', { many: 'strawberries', hear: ['strawberries', 'berry', 'straw'] }],
  ['egg', 'food', 'egg', '달걀', { many: 'eggs', hear: ['eggs', 'ag', 'eight', 'ache', 'edge'] }],
  ['bread', 'food', 'bread', '빵', { its: "It's bread!", want: 'Some bread, please!', like: 'bread', hear: ['red', 'bred', 'brad', 'breath', 'blood'] }],
  ['milk', 'food', 'glass-of-milk', '우유', { its: "It's milk!", want: 'Some milk, please!', like: 'milk', hear: ['mill', 'mick', 'mil', 'silk', 'mirk'] }],
  ['carrot', 'food', 'carrot', '당근', { many: 'carrots', hear: ['carrots', 'karat', 'caret', 'carat', 'parrot', 'cat'] }],
  ['cookie', 'food', 'cookie', '쿠키', { many: 'cookies', hear: ['cookies', 'cooking', 'kooky', 'cook'] }],
  ['cheese', 'food', 'cheese-wedge', '치즈', { its: "It's cheese!", want: 'Some cheese, please!', like: 'cheese', hear: ['cheesy', 'she is', 'jeez', 'chase', 'choose'] }],
  ['watermelon', 'food', 'watermelon', '수박', { its: "It's a watermelon!", like: 'watermelon', hear: ['water', 'melon', 'watermelons'] }],
  ['pizza', 'food', 'pizza', '피자', { its: "It's pizza!", want: 'Some pizza, please!', like: 'pizza', hear: ['pisa', 'pizzas', 'pete sa', 'visa'] }],
  ['grapes', 'food', 'grapes', '포도', { its: "They're grapes!", want: 'Some grapes, please!', like: 'grapes', hear: ['grape', 'great', 'craves', 'grapefruit'] }],

  ['bus', 'go', 'bus', '버스', { hear: ['buses', 'boss', 'buzz', 'pass', 'but'] }],
  ['car', 'go', 'automobile', '자동차', { hear: ['cars', 'car', 'call', 'ka', 'card', 'cow'] }],
  ['train', 'go', 'locomotive', '기차', { hear: ['trains', 'rain', 'drain', 'trained', 'chain'] }],
  ['airplane', 'go', 'airplane', '비행기', { hear: ['plane', 'airplanes', 'air plane', 'aeroplane', 'plain'] }],
  ['boat', 'go', 'sailboat', '배', { hear: ['boats', 'both', 'bolt', 'vote', 'boot', 'ship'] }],
  ['bike', 'go', 'bicycle', '자전거', { hear: ['bikes', 'bicycle', 'back', 'mike', 'bye'] }],
  ['rocket', 'go', 'rocket', '로켓', { hear: ['rockets', 'locket', 'rock it', 'rock'] }],
  ['fire-truck', 'go', 'fire-engine', '소방차', { en: 'fire truck', hear: ['firetruck', 'truck', 'fire', 'fire engine'] }],

  ['sun', 'sky', 'sun-with-face', '해', { its: "It's the sun!", hear: ['son', 'some', 'song', 'sung', 'sum', 'sunny'] }],
  ['moon', 'sky', 'crescent-moon', '달', { its: "It's the moon!", hear: ['move', 'moan', 'noon', 'mood', 'moo'] }],
  ['star', 'sky', 'star', '별', { many: 'stars', hear: ['stars', 'start', 'stir', 'store'] }],
  ['rainbow', 'sky', 'rainbow', '무지개', { hear: ['rainbows', 'rain', 'rambo', 'bow'] }],
  ['flower', 'sky', 'sunflower', '꽃', { hear: ['flour', 'flowers', 'power', 'floor', 'hour'] }],
  ['tree', 'sky', 'deciduous-tree', '나무', { hear: ['trees', 'three', 'free', 'tea', 'street', 'chili'] }],
  ['cloud', 'sky', 'cloud', '구름', { hear: ['clouds', 'crowd', 'loud', 'cloudy', 'clown'] }],
  ['snowman', 'sky', 'snowman-without-snow', '눈사람', { hear: ['snow man', 'snow', 'snowmen', 'no man'] }],
];

export const WORDS = RAW.map(([id, theme, art, ko, o = {}]) => {
  const en = o.en || id;
  return {
    id, theme, art, ko, en,
    its: o.its || `It's ${a(en)}!`,
    want: o.want || `${a(en)[0].toUpperCase()}${a(en).slice(1)}, please!`,
    many: o.many || null,
    like: o.like || o.many || null,
    hear: o.hear || [],
  };
});
export const word = (id) => WORDS.find((w) => w.id === id);
export const THEMES = ['animals', 'food', 'go', 'sky'];
export const byTheme = (t) => WORDS.filter((w) => w.theme === t);

// 색 -----------------------------------------------------------------
export const COLORS = [
  { id: 'red', ko: '빨강', hex: '#F8312F', dark: '#C5162A', hear: ['read', 'rad', 'bread', 'led', 'wed'] },
  { id: 'orange', ko: '주황', hex: '#FF822D', dark: '#D65A10', hear: ['oranges', 'arrange', 'range'] },
  { id: 'yellow', ko: '노랑', hex: '#FCD53F', dark: '#E0A91B', hear: ['hello', 'jello', 'fellow', 'yell'] },
  { id: 'green', ko: '초록', hex: '#1DBF69', dark: '#0A8F4B', hear: ['greens', 'grin', 'clean', 'screen', 'grain'] },
  { id: 'blue', ko: '파랑', hex: '#1E9BF0', dark: '#0E6FBF', hear: ['blew', 'glue', 'flu', 'below', 'boo'] },
  { id: 'purple', ko: '보라', hex: '#8D65C5', dark: '#653F9B', hear: ['purples', 'people', 'purpose', 'papa'] },
  { id: 'pink', ko: '분홍', hex: '#FF87B7', dark: '#E0558F', hear: ['ping', 'think', 'pin', 'pinky', 'king'] },
  { id: 'brown', ko: '갈색', hex: '#9A5B41', dark: '#6D3B26', hear: ['browns', 'crown', 'brow', 'brawn', 'round'] },
];
export const color = (id) => COLORS.find((c) => c.id === id);

// 무엇이 무슨 색인지 물어볼 때 쓰는 그림
export const COLORED = [
  ['banana', 'yellow'], ['red-apple', 'red'], ['strawberry', 'red'], ['carrot', 'orange'],
  ['frog', 'green'], ['deciduous-tree', 'green'], ['pig-face', 'pink'], ['bear', 'brown'],
  ['umbrella', 'purple'], ['fish', 'blue'], ['whale', 'blue'], ['star', 'yellow'],
];

// 숫자 ---------------------------------------------------------------
export const NUMBERS = [
  { n: 1, en: 'one', hear: ['1', 'won', 'wan', 'juan'] },
  { n: 2, en: 'two', hear: ['2', 'to', 'too', 'do', 'tu'] },
  { n: 3, en: 'three', hear: ['3', 'tree', 'free', 'sri', 'three'] },
  { n: 4, en: 'four', hear: ['4', 'for', 'fall', 'poor', 'pour', 'full'] },
  { n: 5, en: 'five', hear: ['5', 'hive', 'pipe', 'fine', 'hi'] },
];
export const number = (n) => NUMBERS.find((x) => x.n === n);
export const COUNTABLE = WORDS.filter((w) => w.many);
export const FEED_COUNTABLE = WORDS.filter((w) => w.theme === 'food' && w.many);

// 글자 ---------------------------------------------------------------
export const LETTERS = [
  ['A', 'apple', 'red-apple'], ['B', 'bear', 'bear'], ['C', 'cat', 'cat-face'], ['D', 'dog', 'dog-face'],
  ['E', 'elephant', 'elephant'], ['F', 'frog', 'frog'], ['G', 'grapes', 'grapes'], ['H', 'house', 'house'],
  ['I', 'ice cream', 'soft-ice-cream'], ['J', 'juice', 'beverage-box'], ['K', 'kite', 'kite'], ['L', 'lion', 'lion'],
  ['M', 'monkey', 'monkey-face'], ['N', 'nose', 'nose'], ['O', 'octopus', 'octopus'], ['P', 'pig', 'pig-face'],
  ['Q', 'queen', 'princess'], ['R', 'rabbit', 'rabbit-face'], ['S', 'sun', 'sun-with-face'], ['T', 'train', 'locomotive'],
  ['U', 'umbrella', 'umbrella'], ['V', 'violin', 'violin'], ['W', 'watermelon', 'watermelon'], ['X', 'fox', 'fox'],
  ['Y', 'yo-yo', 'yo-yo'], ['Z', 'zebra', 'zebra'],
].map(([L, w, art]) => ({ L, id: L.toLowerCase(), word: w, art }));

// 동물 소리 ------------------------------------------------------------
export const SOUNDS = [
  ['cow', 'moo', ['mu', 'mo', 'move', 'moon', 'new']], ['duck', 'quack quack', ['quack', 'quick', 'crack', 'cook cook']], ['dog', 'woof woof', ['woof', 'wolf', 'what what']], ['cat', 'meow', ['miao', 'me out', 'yeah ow']],
  ['pig', 'oink oink', ['oink', 'ink ink']], ['lion', 'roar', ['raw', 'war', 'rar', 'or', 'wow', 'grr']], ['frog', 'ribbit', ['rabbit', 'gribbit', 'rivet', 'croak']],
].map(([id, s, hear]) => ({ id, s, hear })); // hear: 아이 소리가 이렇게 받아 적힐 수 있어요

// 기분 ---------------------------------------------------------------
export const FEELINGS = [
  { id: 'happy', art: 'grinning-face-with-smiling-eyes', ko: '기뻐요', hear: ['happy', 'good', 'great', 'fine', 'okay', 'ok', 'happen', 'nice'], reply: "You're happy! Me too! Yay!", act: 'jump' },
  { id: 'sleepy', art: 'sleepy-face', ko: '졸려요', hear: ['sleepy', 'sleep', 'tired', 'sleeping', 'slippy', 'slip'], reply: "You're sleepy! Let's stretch! Up, up, up!", act: 'stretch' },
  { id: 'hungry', art: 'face-savoring-food', ko: '배고파요', hear: ['hungry', 'hungary', 'angry', 'hunger'], reply: "You're hungry! Me too! Yum, yum, yum!", act: 'munch' },
  { id: 'sad', art: 'crying-face', ko: '슬퍼요', hear: ['sad', 'said', 'bad', 'set', 'sat'], reply: "You're sad. Come here! A big, big hug!", act: 'hug' },
];

// 아이가 모모에게 물어보는 질문 -------------------------------------------
// keys: 하나라도 들리면 그 질문으로 알아듣습니다.
const DISLIKE = ['carrot', 'milk'];
export const ASKS = [
  { id: 'dance', art: 'musical-notes', ko: '춤출 수 있어?', q: 'Can you dance?', a: 'Yes, I can! La la la la la!', act: 'dance', keys: ['dance', 'dancing', 'dense', 'dancer'] },
  { id: 'jump', art: 'kangaroo', ko: '뛸 수 있어?', q: 'Can you jump?', a: 'Yes, I can! Boing, boing, boing!', act: 'jump', keys: ['jump', 'jumping', 'junk', 'jam', 'champ'] },
  { id: 'fly', art: 'wing', ko: '날 수 있어?', q: 'Can you fly?', a: 'Yes, I can! Whee! Uh-oh! Ouch!', act: 'fly', keys: ['fly', 'flying', 'fry', 'flight', 'fine'] },
  { id: 'name', art: 'waving-hand', ko: '이름이 뭐야?', q: "What's your name?", a: 'My name is Momo! Nice to meet you!', act: 'wave', keys: ['name', 'names', 'neighm', 'your name'] },
  { id: 'how', art: 'grinning-face-with-smiling-eyes', ko: '기분이 어때?', q: 'How are you?', a: "I'm great! Thank you!", act: 'jump', keys: ['how', 'how are you', 'are you', 'hawaii', 'harry'] },
  { id: 'old', art: 'birthday-cake', ko: '몇 살이야?', q: 'How old are you?', a: "I'm five! One, two, three, four, five!", act: 'wave', keys: ['old', 'how old', 'hold', 'all are you'] },
  { id: 'color', art: 'artist-palette', ko: '무슨 색 좋아해?', q: 'What color do you like?', a: 'I like orange! Orange like me!', act: 'dance', keys: ['color', 'colour', 'caller', 'colors', 'collar'] },
  { id: 'hide', art: 'see-no-evil-monkey', ko: '어디 있어?', q: 'Where are you?', a: 'Here I am! Peekaboo!', act: 'hide', keys: ['where', 'where are you', 'wear', 'were', 'whale'] },
  ...WORDS.filter((w) => w.theme === 'food').map((w) => {
    const no = DISLIKE.includes(w.id);
    return {
      id: `like-${w.id}`, art: w.art, ko: `${w.ko} 좋아해?`, q: `Do you like ${w.like}?`,
      a: no ? `No, no, no! I don't like ${w.like}!` : `Yes! I love ${w.like}! Yum!`,
      act: no ? 'no' : 'munch', food: w.id, keys: [w.en, w.like, ...w.hear],
    };
  }),
];

// 이어지는 대화 ----------------------------------------------------------
// 크기와 소리를 둘 다 물어볼 수 있는 동물
export const PETS = [['lion', 'big'], ['cow', 'big'], ['frog', 'small'], ['duck', 'small'], ['cat', 'small']].map(([id, size]) => ({ id, size }));
// 아이가 고르는 동물 친구
export const PALS = ['cat', 'dog', 'rabbit', 'bear', 'lion', 'elephant', 'pig', 'frog', 'monkey'];
export const SIZES = [{ id: 'big', hear: ['pig', 'beg', 'bic', 'bigger', 'large'] }, { id: 'small', hear: ['smol', 'smaller', 'little', 'mall', 'smile'] }];
export const YESNO = [
  { id: 'yes', en: 'yes', art: 'thumbs-up', ko: '네', hear: ['yeah', 'yep', 'ya', 'i do', 'i can', 'i like', 'i love', 'okay', 'ok', 'sure', 'chess', 'guess', 'less'] },
  { id: 'no', en: 'no', art: 'thumbs-down', ko: '아니요', hear: ['nope', 'know', 'now', 'i dont', 'dont', 'not', 'nah', 'i cant'] },
];
// 모모에게 시킬 수 있는 일
export const TRICKS = [
  { id: 'jump', art: 'kangaroo', ko: '뛰기', hear: ['jumping', 'junk', 'jam', 'champ', 'john'] },
  { id: 'dance', art: 'musical-notes', ko: '춤추기', hear: ['dancing', 'dense', 'dancer', 'den'] },
  { id: 'fly', art: 'wing', ko: '날기', hear: ['flying', 'fry', 'flight', 'fine', 'hi'] },
];
export const AGES = [4, 5, 6];
const AGE_WORD = { 4: 'four', 5: 'five', 6: 'six' };
export const ageWord = (n) => AGE_WORD[n];

// 모모가 상황마다 하는 말 -------------------------------------------------
export const LINES = {
  hello: "Hello! I'm Momo! Let's play!",
  'go-say': 'Say it with me!',
  'go-talk': "Let's talk!",
  'go-feed': "I'm hungry! Feed me!",
  'go-pop': 'Pop, pop, balloons!',
  'go-stickers': 'My sticker land!',
  'your-turn': 'Your turn!',
  'again-1': 'Good try! Listen again.',
  'again-2': 'One more time!',
  louder: "I can't hear you. Say it louder!",
  'that-is-you': "That's you! Listen!",
  'yes-1': 'Yes!',
  'yes-2': 'Great job!',
  'yes-3': 'Wonderful!',
  'yes-4': 'You did it!',
  'yes-5': 'Awesome!',
  'nice-1': 'Nice try!',
  'nice-2': 'Good talking!',
  'yum-1': 'Yummy!',
  'yum-2': 'Mmm! Thank you!',
  'yum-3': 'Yum, yum! So good!',
  'here-you-are': 'Here you are!',
  'show-me': 'Show me!',
  'ask-me': 'Now you ask me!',
  'q-name': "What's your name?",
  'nice-name': 'What a nice name! Nice to meet you!',
  'nice-meet': 'Nice to meet you!',
  'are-you': 'Are you...',
  'oops-name': 'Oops! Sorry! Tell me again!',
  'i-am': "I'm...",
  'say-this': 'Say...',
  'q-how': 'How are you today?',
  'q-eat': 'What do you want to eat?',
  'q-color': 'What color is it?',
  'q-who': 'Guess! Who is it?',
  'q-what': 'Guess! What is it?',
  'me-too': 'Me too! Yummy!',
  'okay-no': "Oh! Okay! That's okay!",
  present: "Hooray! A present for you!",
  'all-done': 'Hooray! You did it!',
  // 이어지는 대화
  'about-you': 'How about you?',
  'q-yummy': 'Is it yummy?',
  'yummy-yes': 'Yay! Yum, yum, yum!',
  'yummy-no': 'Uh-oh! Here, have some water!',
  'q-share': 'Can I have some, please?',
  'share-yes': 'Thank you! You are so kind!',
  'share-no': "Okay! It's all yours!",
  'q-happy': 'Do you want to dance?',
  'q-sleepy': 'Do you want a song?',
  'q-sad': 'Do you want a hug?',
  'happy-yes': "Yay! Let's dance! La la la la!",
  'happy-no': "Okay! Let's just smile!",
  'sleepy-yes': 'Twinkle, twinkle, little star! Good night!',
  'sleepy-no': "Okay! Shh! Let's rest.",
  'sad-yes': 'Here is a big, big hug!',
  'sad-no': "Okay! I'm here with you.",
  'q-me': 'Now look at me! Am I happy, or sad?',
  'me-happy': "Yes! I'm happy! I like talking with you!",
  'q-animal': 'What animal do you like?',
  'q-trick': 'What do you want me to do?',
  'q-times': 'Okay! How many times?',
  'q-again': 'Phew! Again?',
  'again-yes': 'Okay! One more time! Whee!',
  'again-no': "Phew! Thank you! I'm tired!",
  'together': "Let's do it together! One, two, three!",
  'try-together': "It's okay! Let's try together! One, two, three!",
  'you-like-it': 'Wow! You like it? Cool!',
  'me-neither': 'Me too! High five!',
  'q-old': 'How old are you?',
  'q-likecolor': 'What color do you like?',
  'q-where': 'Now you hide! Where are you?',
  'found-you': 'There you are! Peekaboo!',
  ...TELLS,
};

// 따라 말할 문장 ----------------------------------------------------------
// id: 들려줄 음성, key: 꼭 들려야 하는 낱말, step: 1 짧은 문장 | 2 조금 긴 문장
// reply·act: 그 말을 들은 모모가 하는 대답과 몸짓. 말하면 무슨 일이 일어나는지 알 수 있게 합니다.
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const be = (ko) => `${ko}${(ko.charCodeAt(ko.length - 1) - 0xac00) % 28 ? '이에요' : '예요'}!`;
const COUNT_KO = ['', '한', '두', '세', '네', '다섯'];
const CRY_KO = { cow: '음매', duck: '꽥꽥', dog: '멍멍', cat: '야옹', pig: '꿀꿀', lion: '어흥', frog: '개굴개굴' };
const itsLine = (w) => ({ id: `its-${w.id}`, art: w.art, en: w.its, ko: be(w.ko), key: w, step: 1, word: w.id, reply: SOUNDS.some((s) => s.id === w.id) ? [`said-${w.id}`] : null, act: 'jump' });
const wantLine = (w) => ({ id: `want-${w.id}`, art: w.art, en: w.want, ko: `${w.ko} 주세요!`, key: w, step: 1, word: w.id, reply: ['here-you-are', `its-${w.id}`], act: 'wave' });
const countLine = (w, n) => ({ id: `n-${n}-${w.id}`, art: w.art, n, en: n === 1 ? `One ${w.en}!` : `${cap(number(n).en)} ${w.many}!`, ko: `${w.ko} ${COUNT_KO[n]} ${w.theme === 'animals' ? '마리' : '개'}!`, key: w, step: 1, word: w.id, reply: null, act: 'jump' });
const colorLine = ([pic, id]) => ({ id: `itc-${id}`, art: pic, en: `It's ${id}!`, ko: be(color(id).ko), key: { ...color(id), en: id }, step: 1, reply: [`likec-${id}`], act: 'dance' });
const cryLine = (s) => ({ id: `said-${s.id}`, art: word(s.id).art, en: `The ${s.id} says, ${s.s}!`, ko: `${word(s.id).ko}${be(word(s.id).ko).includes('이에요') ? '은' : '는'} ${CRY_KO[s.id]}!`, key: word(s.id), step: 2, word: s.id, reply: PETS.some((p) => p.id === s.id) ? [`wow-${s.id}`] : null, act: 'jump' });
const askLine = (q) => ({ id: `ask-${q.id}`, art: q.art, en: q.q, ko: q.ko, key: { en: q.keys[0], hear: q.keys }, step: ['dance', 'jump', 'fly', 'how', 'hide'].includes(q.id) ? 1 : 2, word: q.food, reply: [`ans-${q.id}`], act: q.act });

// 놀이 안에서 말하면 일이 일어나는 문장: 풍선 터뜨리기, 음식 건네기
const doLine = (id, art, en, ko, key) => ({ id, art, en, ko, key, step: 2, reply: null, act: 'jump' });

export const SENTENCES = [
  ...COLORS.map((c) => doLine(`pop-${c.id}`, 'balloon', `Pop the ${c.id} balloons!`, `${c.ko} 풍선을 터뜨려요!`, { ...c, en: c.id })),
  ...LETTERS.map((l) => doLine(`pop-l-${l.id}`, l.art, `Pop the letter ${l.L}!`, `${l.L} 글자를 터뜨려요!`, { en: 'letter', hear: ['later', 'ladder', 'better', 'lettuce', 'let her', l.L] })),
  doLine('go-pop', 'balloon', LINES['go-pop'], '팡, 팡, 풍선!', { en: 'pop', hear: ['balloon', 'balloons', 'pup', 'pub', 'hop', 'up', 'papa', 'pap', 'top'] }),
  ...SAYS.map(([id, art, en, ko, key, hear]) => doLine(id, art, en, ko, { en: key, hear })),
  doLine('here-you-are', 'wrapped-gift', LINES['here-you-are'], '여기 있어요!', { en: 'here', hear: ['hear', 'you are', 'hair', 'he', 'ear', 'hi', 'here you go'] }),
  ...WORDS.map(itsLine), ...byTheme('food').map(wantLine), ...COUNTABLE.flatMap((w) => [1, 2, 3, 4, 5].map((n) => countLine(w, n))),
  ...COLORS.map((c) => colorLine(COLORED.find((x) => x[1] === c.id))), ...SOUNDS.map(cryLine), ...ASKS.map(askLine),
];
export const sentence = (id) => SENTENCES.find((s) => s.id === id);
// 따라 말해요는 할 때마다 다른 장면에서 문장을 고릅니다
const from = (test) => SENTENCES.filter((s) => test(s.id, s));
export const SCENES = [
  from((id, s) => /^(want|ask-like)-/.test(id) || (s.n > 1 && word(s.word).theme === 'food')),
  from((id, s) => !id.startsWith('ask') && s.word && word(s.word).theme === 'animals' && s.n !== 1),
  from((id) => id.startsWith('ask-') && !id.startsWith('ask-like')),
  from((id, s) => id.startsWith('itc-') || (id.startsWith('its-') && ['go', 'sky'].includes(word(s.word).theme)) || (s.word === 'star' && s.n > 1)),
];

// 아이가 딴 이야기를 할 때 모모가 받아 주는 말 --------------------------------
// Claude는 이 안에서 고르기만 하고 새 말을 짓지 않습니다. 그래서 늘 모모 목소리이고, 준비하지 않은 말은 나오지 않습니다.
export const THINGS = WORDS.map(({ id, en }) => ({ id, en })); // 아이가 무엇 이야기를 했는지 알려 줄 때
export const REPLIES = [
  ...ASKS.map((q) => ({ id: `ans-${q.id}`, act: q.act, text: q.a, when: `asks Momo "${q.q}"` })),
  ...FEELINGS.map((f) => ({ id: `feel-${f.id}`, act: f.act, text: f.reply, when: `says they are ${f.id}` })),
  ...[
    ['sad-no', 'hug', 'is scared, hurt, upset or lonely, or wants their mum or dad'],
    ['you-like-it', 'jump', 'says they like something that no other line names'],
    ['sad-yes', 'hug', 'asks Momo for a hug'],
    ['yum-2', 'munch', 'gives or offers Momo food'],
    ['hello', 'wave', 'says hello'],
    ['share-yes', 'hug', 'thanks or praises Momo, or says they love Momo'],
    ['okay-no', 'wave', "says no, does not want to, or does not know"],
    ['me-too', 'munch', 'says they are eating, or want to eat or drink, something tasty'],
    ['yummy-no', 'hug', 'is thirsty, or says something tastes bad or is too hot'],
    ['yes-4', 'jump', 'is proud, won, or did something well'],
    ['nice-2', 'wave', 'clearly says something to Momo that no other line fits'],
  ].map(([id, act, when]) => ({ id, act, text: LINES[id], when })),
  ...PETS.map((p) => ({ id: `too-${p.id}`, act: 'jump', text: `Wow! I like ${p.id}s, too!`, when: `says they like ${p.id}s` })),
  ...COLORS.map((c) => ({ id: `likec-${c.id}`, act: 'dance', text: `${cap(c.id)}! I like ${c.id}, too!`, when: `says they like the colour ${c.id}` })),
  ...COLORS.map((c) => ({ id: `itc-${c.id}`, act: 'dance', text: `It's ${c.id}!`, when: `points out that something is ${c.id}` })),
  ...AGES.map((n) => ({ id: `old-${n}`, act: 'jump', text: `Wow! You're ${AGE_WORD[n]}! Cool!`, when: `says they are ${AGE_WORD[n]} years old` })),
  ...WORDS.map((w) => ({ id: `its-${w.id}`, act: 'jump', text: w.its, when: `just names or notices ${w.like || a(w.en)}` })),
];

// 음성 목록 --------------------------------------------------------------
// who: momo(모모) / kid(따라 할 질문을 들려주는 다른 목소리)
export function clips() {
  const out = [];
  const add = (id, text, who = 'momo', speed) => out.push({ id, text, who, ...(speed ? { speed } : {}) });
  for (const w of WORDS) {
    add(`w-${w.id}`, `${w.en[0].toUpperCase()}${w.en.slice(1)}!`, 'momo', 0.8);
    add(`its-${w.id}`, w.its);
    if (w.theme === 'food') {
      add(`want-${w.id}`, w.want);
      add(`like-${w.id}`, `Do you like ${w.like}?`);
    }
  }
  for (const w of FEED_COUNTABLE) for (const n of [2, 3, 4]) add(`want-${n}-${w.id}`, `${cap(number(n).en)} ${w.many}, please!`);
  for (const w of COUNTABLE) {
    add(`many-${w.id}`, `How many ${w.many}?`);
    for (const n of [1, 2, 3, 4, 5]) add(`n-${n}-${w.id}`, n === 1 ? `One ${w.en}!` : `${cap(number(n).en)} ${w.many}!`);
  }
  for (const c of COLORS) {
    add(`c-${c.id}`, `${cap(c.id)}!`, 'momo', 0.85);
    add(`itc-${c.id}`, `It's ${c.id}!`);
    add(`pop-${c.id}`, `Pop the ${c.id} balloons!`);
  }
  for (const l of LETTERS) {
    add(`l-${l.id}`, `${l.L}!`, 'momo', 0.85);
    add(`pop-l-${l.id}`, `Pop the letter ${l.L}!`);
    add(`for-${l.id}`, l.L === 'X' ? 'X is in fox!' : `${l.L} is for ${l.word}!`);
  }
  for (const s of SOUNDS) {
    add(`says-${s.id}`, `Who says, ${s.s}?`);
    add(`said-${s.id}`, `The ${s.id} says, ${s.s}!`);
  }
  for (const p of PETS) {
    const w = word(p.id), s = SOUNDS.find((x) => x.id === p.id).s;
    add(`too-${p.id}`, `Wow! I like ${p.id}s, too!`);
    add(`size-${p.id}`, `Is a ${w.en} big, or small?`);
    add(`sized-${p.id}`, `Yes! A ${w.en} is ${p.size}!`);
    add(`what-${p.id}`, `What does a ${w.en} say?`);
    add(`wow-${p.id}`, `Wow! ${cap(s)}! Good job!`);
  }
  for (const z of SIZES) add(`z-${z.id}`, `${cap(z.id)}!`);
  for (const t of TRICKS) add(`can-${t.id}`, `Can you ${t.id}?`);
  for (const n of NUMBERS) add(`cnt-${n.n}`, `${cap(n.en)}!`);
  for (const n of AGES) add(`old-${n}`, `Wow! You're ${AGE_WORD[n]}! Cool!`);
  for (const c of COLORS) add(`likec-${c.id}`, `${cap(c.id)}! I like ${c.id}, too!`);
  for (const f of FEELINGS) add(`feel-${f.id}`, f.reply);
  for (const q of ASKS) {
    add(`ask-${q.id}`, q.q, 'kid', 0.85);
    add(`ans-${q.id}`, q.a);
  }
  for (const [id, text] of Object.entries(LINES)) add(id, text);
  for (const [id, , en] of SAYS) add(id, en);
  return out;
}
