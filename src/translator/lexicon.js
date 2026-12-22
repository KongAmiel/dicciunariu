// The sentence lexicon.
//
// Every Kapampangan form here is a dictionary headword or a form printed in a
// dictionary entry, or a form built by the grammar rules in rules.js. The entry
// number is the printed dictionary entry, so the page can link to the source.
// K spelling is used everywhere: k for /k/, ny for ñ, no diacritics.
//
// Edit one word at a time. A verb may give its own forms; when a form is not
// given, the engine builds it from the class and marks it as built by rule.

export const NOUNS = {
  fish: { kp: 'asan', printed: 'asan', entry: 766, label: 'fish', mass: false, plural: 'fish' },
  rice: { kp: 'nási', printed: 'nasi', entry: 6790, label: 'rice', mass: true, plural: 'rice' },
  rawRice: { kp: 'abias', printed: 'abias', entry: 34, label: 'milled rice', mass: true, plural: 'raw rice' },
  water: { kp: 'danum', printed: 'danum', entry: 3256, label: 'water', mass: true, plural: 'water' },
  book: { kp: 'libro', printed: 'libro', entry: 5685, label: 'book', mass: false, plural: 'books' },
  house: { kp: 'bale', printed: 'bale', entry: 1136, label: 'house', mass: false, plural: 'houses' },
  dog: { kp: 'asu', printed: 'asu', entry: 829, label: 'dog', mass: false, plural: 'dogs' },
  child: { kp: 'ának', printed: 'anac', entry: 492, label: 'child', mass: false, plural: 'children' },
  money: { kp: 'kualta', printed: 'cualta', entry: 2844, label: 'money', mass: true, plural: 'money' },
  market: { kp: 'palengki', printed: 'palengke', entry: 6506, label: 'market', mass: false, plural: 'markets', aliases: ['palengke', 'parian'] },
  name: { kp: 'lagyu', printed: 'lag-giu', entry: 5336, label: 'name', mass: false, plural: 'names' },
  school: { kp: 'eskuela', printed: 'escuela', entry: 3822, label: 'school', mass: false, plural: 'schools' },
  rain: { kp: 'uran', printed: 'uran', entry: 10672, label: 'rain', mass: true, plural: 'rain' },
  sun: { kp: 'aldo', printed: 'aldo', entry: 304, label: 'sun', mass: false, plural: 'suns' },
  moon: { kp: 'bulan', printed: 'bulan', entry: 1713, label: 'moon', mass: false, plural: 'moons' },
  night: { kp: 'bengi', printed: 'bengi', entry: 1492, label: 'night', mass: false, plural: 'nights' },
  hell: { kp: 'impyernu', printed: 'infiernos', entry: 4865, label: 'hell', mass: false, plural: 'hell', note: 'Owner, native speaker: hell is impyernu. Dictionary entry 4865 prints infiernos (hell).' },
  fryingPan: { kp: 'kauali', printed: 'cauali', entry: 2465, label: 'frying pan', mass: false, plural: 'frying pans', note: 'Entry 2465: cauali, a small carajay; frying pan, skillet.' },
  manila: { kp: 'Menila', printed: 'Menila', entry: 6495, label: 'Manila', mass: false, plural: 'Manila', proper: true },
};

// English phrases that map to one noun entry.
export const MULTIWORD_NOUNS = { 'frying pan': 'fryingPan' };

// en: forms that the English parser understands.
// af: actor focus. gf: goal focus (the thing affected is the topic).
// class: the affix family named in the owner's rules.
export const VERBS = {
  eat: {
    root: 'kan', entry: 6309, class: 'mang',
    af: { notyet: 'mangan', ongoing: 'mámangan', completed: 'mengan' },
    gf: { notyet: 'pangan', ongoing: 'papangan', completed: 'pengan' },
    command: 'kanan',
    en: { base: 'eat', third: 'eats', ing: 'eating', past: 'ate', pp: 'eaten' },
    transitivity: 'transitive',
    note: 'mangan, mamangan, mengan are printed in entry 6309. The goal-focus forms pangan, papangan, pengan are the -an set for the same root; check them with the owner.',
  },
  drink: {
    root: 'inum', entry: 4951, class: 'um',
    af: { notyet: 'inum', ongoing: 'miminum', completed: 'minum' },
    en: { base: 'drink', third: 'drinks', ing: 'drinking', past: 'drank', pp: 'drunk' },
    transitivity: 'transitive',
    note: 'Entry 4951 prints miminum, mininum, minum and the infinitive minum or maninum.',
  },
  read: {
    root: 'basa', entry: 1372, class: 'mang',
    af: { notyet: 'mamasá', ongoing: 'mámása', completed: 'minasá' },
    en: { base: 'read', third: 'reads', ing: 'reading', past: 'read', pp: 'read' },
    transitivity: 'transitive',
    note: 'Entry 1372 prints basâ, mamasâ and minasâ. The owner reads the headword as bása, so the acute is used. The dictionary does not print a separate ongoing shape, so the same form is used.',
  },
  write: {
    root: 'sulat', entry: 9284, class: 'um',
    af: { notyet: 'sumulat', ongoing: 'susulat', completed: 'sinulat' },
    gf: { notyet: 'isulat', ongoing: 'sisulat', completed: 'sinulat' },
    en: { base: 'write', third: 'writes', ing: 'writing', past: 'wrote', pp: 'written' },
    transitivity: 'transitive',
    note: 'Entry 9284 prints susulat, sinulat, isulat and manyulat.',
  },
  buy: {
    root: 'sali', entry: 8557, class: 'um',
    af: { notyet: 'sali', ongoing: 'sáli', completed: 'sinali' },
    en: { base: 'buy', third: 'buys', ing: 'buying', past: 'bought', pp: 'bought' },
    transitivity: 'transitive',
    note: 'Entry 8557 prints sasali, sinali and the future sali. The owner reads the ongoing as sáli.',
  },
  breed: {
    root: 'kasta', entry: 2392, class: 'mag',
    af: { notyet: 'kasta' },
    en: { base: 'breed', third: 'breeds', ing: 'breeding', past: 'bred', pp: 'bred' },
    transitivity: 'intransitive', prep: 'with the',
    note: 'Farmers use kasta for animals breeding. Entry 2392 prints kasta, similar, acts like.',
  },
  go: {
    root: 'munta', entry: 8010, class: 'um',
    af: { notyet: 'munta', ongoing: 'mumunta', completed: 'minta' },
    en: { base: 'go', third: 'goes', ing: 'going', past: 'went', pp: 'gone' },
    transitivity: 'intransitive', placePrep: 'to',
    note: 'munta, mumunta, minta are the forms used now. ume, mame, mine are the older forms printed in entry 10619; they are still recognized on input.',
  },
  come: {
    root: 'datang', entry: 3297, class: 'um',
    af: { notyet: 'datang', ongoing: 'daratang', completed: 'dinatang' },
    en: { base: 'come', third: 'comes', ing: 'coming', past: 'came', pp: 'come' },
    transitivity: 'intransitive', placePrep: 'to',
    note: 'Entry 3297 prints datang, daratang and dinátang.',
  },
  sleep: {
    root: 'matudtud', entry: 10367, class: 'ma',
    af: { notyet: 'mátudtud', ongoing: 'mátudtud', completed: 'metudtud' },
    en: { base: 'sleep', third: 'sleeps', ing: 'sleeping', past: 'slept', pp: 'slept' },
    transitivity: 'intransitive',
    note: 'The dictionary prints matudtud and metudtud, with no separate ongoing shape.',
  },
  cook: {
    root: 'lutu', entry: 6074, class: 'mag',
    af: { notyet: 'maglutu', ongoing: 'lulutu', completed: 'linutu' },
    en: { base: 'cook', third: 'cooks', ing: 'cooking', past: 'cooked', pp: 'cooked' },
    transitivity: 'transitive',
    note: 'Entry 6074 prints lulutu, linutu, manlutu and maglutu.',
  },
  love: {
    root: 'lugud', entry: 5973, class: 'um',
    af: { notyet: 'lugud', ongoing: 'lulugud', completed: 'linugud' },
    en: { base: 'love', third: 'loves', ing: 'loving', past: 'loved', pp: 'loved' },
    transitivity: 'transitive',
    note: 'Entry 5973 prints lùgud, lulugud and linugud.',
  },
  give: {
    root: 'bie', entry: 1523, class: 'mang',
    af: { notyet: 'mamie', ongoing: 'mamimie', completed: 'minie' },
    gf: { notyet: 'ibie', ongoing: 'ibibie', completed: 'binie' },
    en: { base: 'give', third: 'gives', ing: 'giving', past: 'gave', pp: 'given' },
    transitivity: 'ditransitive',
    note: 'Entry 1523 prints mamie, minie, ibie and binie.',
  },
};

// State predicates take an ergative pronoun and no aspect.
// Adjectives that can sit before a noun. The linker joins them: mapaling danum.
export const ADJECTIVES = {
  hot: { kp: 'mapali', printed: 'mapali', label: 'hot', note: 'Owner, native speaker: hot water is mapaling danum.' },
};

export const STATES = {
  know: { kp: 'balu', entry: 1203, en: 'know', note: 'Entry 1203: balu ku, I know.' },
  want: { kp: 'buri', entry: 1816, en: 'want', note: 'Entry 1816: buri ku, I like or want.' },
  durable: { kp: 'matibe', entry: 10002, en: 'durable', be: true, note: 'Owner, native speaker: matibe, durable; root tibe, entry 10002.' },
  tired: { kp: 'mapagal', entry: 7098, en: 'tired', be: true, note: 'Owner, native speaker: mapagal, tired; root pagal, entry 7098.' },
};

export const EXISTENTIAL = {
  there: { kp: 'ati', entry: 879, question: 'atin', questionEntry: 876, en: 'there is', negative: 'ala' },
  none: { kp: 'ala', entry: 324, en: 'there is none' },
};

export const QUESTION_WORDS = {
  what: 'nanu',
  who: 'ninu',
  where: 'nukarin',
  when: 'kapilan',
  how: 'makananu',
};

export const TIME_WORDS = {
  yesterday: 'nápun',
  today: 'ngeni',
  tomorrow: 'bukas',
  now: 'ngeni',
};

export const ENGLISH_PRONOUNS = {
  i: 'i', you: 'you', he: 'he', she: 'she', it: 'it', we: 'we', they: 'they',
};

export const PLURAL_FORMS = {
  books: 'book', houses: 'house', dogs: 'dog', children: 'child',
  markets: 'market', names: 'name', schools: 'school', nights: 'night',
  moons: 'moon', suns: 'sun', fish: 'fish', rice: 'rice', water: 'water', money: 'money',
};

// Extra forms confirmed by the owner in the forms review. They are
// recognised in KP -> EN but never replace the canonical forms.
export const VERB_VARIANTS = {
  "kapangan": { verb: "eat", focus: "goal", aspect: "notyet" },
  "pamanganan": { verb: "eat", focus: "goal", aspect: "notyet" },
  "makikipangan": { verb: "eat", focus: "goal", aspect: "ongoing" },
  "maninum": { verb: "drink", focus: "actor", aspect: "notyet" },
  "pipaninuman": { verb: "drink", focus: "goal", aspect: "notyet" },
  "manyulat": { verb: "write", focus: "actor", aspect: "notyet" },
  "sulatan": { verb: "write", focus: "goal", aspect: "notyet" },
  "pisulatan": { verb: "write", focus: "goal", aspect: "notyet" },
  "manyatang": { verb: "come", focus: "actor", aspect: "notyet" },
  "detanganan": { verb: "come", focus: "goal", aspect: "notyet" },
  "pamanyatang": { verb: "come", focus: "goal", aspect: "notyet" },
  "panyatang": { verb: "come", focus: "goal", aspect: "notyet" },
  "pangaratang": { verb: "come", focus: "goal", aspect: "notyet" },
  "piratangan": { verb: "come", focus: "goal", aspect: "completed" },
  "piratang": { verb: "come", focus: "goal", aspect: "completed" },
  "paratangdatang": { verb: "come", focus: "goal", aspect: "notyet" },
  "detangan": { verb: "come", focus: "goal", aspect: "notyet" },
  "daratangan": { verb: "come", focus: "goal", aspect: "notyet" },
  "caratangan": { verb: "come", focus: "goal", aspect: "notyet" },
  "keratangan": { verb: "come", focus: "goal", aspect: "notyet" },
  "tutudtud": { verb: "sleep", focus: "goal", aspect: "ongoing" },
  "tinudtud": { verb: "sleep", focus: "goal", aspect: "completed" },
  "tudturan": { verb: "sleep", focus: "goal", aspect: "notyet" },
  "itudtud": { verb: "sleep", focus: "goal", aspect: "notyet" },
  "catudturan": { verb: "sleep", focus: "goal", aspect: "notyet" },
  "patudturan": { verb: "sleep", focus: "goal", aspect: "notyet" },
  "paltudturan": { verb: "sleep", focus: "goal", aspect: "notyet" },
  "pangatudtud": { verb: "sleep", focus: "goal", aspect: "notyet" },
  "magtudtud": { verb: "sleep", focus: "actor", aspect: "notyet" },
  "magmamatudturan": { verb: "sleep", focus: "goal", aspect: "notyet" },
  "manlugud": { verb: "love", focus: "actor", aspect: "notyet" },
  "luguran": { verb: "love", focus: "goal", aspect: "notyet" },
  "malulugud": { verb: "love", focus: "actor", aspect: "notyet" },
  "malugud": { verb: "love", focus: "actor", aspect: "notyet" },
  "caluguran": { verb: "love", focus: "goal", aspect: "notyet" },
  "keluguran": { verb: "love", focus: "goal", aspect: "notyet" },
  "kakalugud": { verb: "love", focus: "goal", aspect: "ongoing" },
};

// Older forms of "go", still recognized on input.
Object.assign(VERB_VARIANTS, {
  ume: { verb: 'go', focus: 'actor', aspect: 'notyet' },
  mame: { verb: 'go', focus: 'actor', aspect: 'ongoing' },
  mine: { verb: 'go', focus: 'actor', aspect: 'completed' },
});
