// The owner's grammar, written one rule at a time.
//
// Every entry below can be edited on its own. The engine reads these values
// when it builds a sentence, and the "why" panel shows the rules it used.
// The wording follows the owner's grammar book. This file has no code that
// changes the dictionary.

export const RULES = {
  /* Sentence shape ---------------------------------------------------- */
  'predicate-first': {
    group: 'sentence shape',
    text: 'The predicate comes first. Put the subject or topic phrase after it.',
    source: 'Owner grammar: 74.2% of Bible verse lines start with the predicate.',
  },
  'sentence-order': {
    group: 'sentence shape',
    text: 'Use predicate, then the absolute or topic phrase with its marker, then the rest.',
    source: 'Owner grammar: sentence shape.',
  },

  /* Case markers and articles ----------------------------------------- */
  'topic-ing': {
    group: 'markers',
    text: 'ing marks the topic, one thing. ding and ring mark the topic, more than one. ring follows a vowel.',
    source: 'Owner grammar: case markers.',
  },
  'actor-ning': {
    group: 'markers',
    text: 'ning marks a non-topic actor or possessor, one thing. ding and ring are the non-topic plural.',
    source: 'Owner grammar: case markers.',
  },
  'place-king': {
    group: 'markers',
    text: 'king marks a place, a time, or a non-topic goal, one thing. karing is the plural.',
    source: 'Owner grammar: case markers.',
  },
  'person-kang': {
    group: 'markers',
    text: 'kang marks a person who is not the topic. karela marks those people.',
    source: 'Owner grammar: case markers.',
  },
  linker: {
    group: 'markers',
    text: 'The linker joins a modifier to what it modifies. It is -ng after a vowel and a after a consonant.',
    source: 'Owner grammar: case markers.',
  },

  /* Pronouns ---------------------------------------------------------- */
  'pronoun-absolutive': {
    group: 'pronouns',
    text: 'Absolutive pronouns mark the topic, or the one who is not the actor: ku, ka, ya, ita, ta, tamu, kayu, la.',
    source: 'Owner grammar: pronouns, three sets.',
  },
  'pronoun-ergative': {
    group: 'pronouns',
    text: 'Ergative pronouns mark the actor of a non-um verb: ku, mu, na, ta, mi, yu, da.',
    source: 'Owner grammar: pronouns, three sets.',
  },
  'pronoun-oblique': {
    group: 'pronouns',
    text: 'Oblique pronouns: kanaku, keka, kea (also keya), kekatamu, kekayu, karela, kaku.',
    source: 'Owner grammar: pronouns, three sets.',
  },
  'pronoun-fused': {
    group: 'pronouns',
    text: 'A fused form joins an actor and a goal in one word: ke, ne, de, ye, me, te.',
    source: 'Owner grammar: fused pronouns. Common: ne, de, ke, ye, me.',
  },
  'pronoun-second': {
    group: 'pronouns',
    text: 'A pronoun sits right after the predicate, before the full topic phrase.',
    source: 'Owner grammar: sentence shape and pronouns.',
  },
  'pronoun-inclusive': {
    group: 'pronouns',
    text: 'In a hortative, use kata for exactly two people (me and you) and tamu for the whole group, including the one spoken to. Do not use ta alone here; ta is used elsewhere for we including you.',
    source: 'Owner, native speaker: munta kata impyernu (two of us) and munta tamu impyernu (whole group).',
  },

  /* Commands and hortative -------------------------------------------- */
  'hortative-let-us': {
    group: 'commands',
    text: '"Let\'s" / "let us" is a hortative: put the plain predicate first with no affix change (unrealized aspect), then the inclusive pronoun kata (the two of us: me and you) or tamu (the whole group, including the one spoken to), then the place or the rest. Default to tamu unless two people are meant.',
    source: 'Owner, native speaker: munta kata impyernu; munta tamu impyernu.',
  },

  /* Aspect ------------------------------------------------------------ */
  'aspect-completed': {
    group: 'aspect',
    text: 'Completed: the action is finished. -um- verbs take the infix -in-, mang- verbs take nang-, mag- verbs take nag-.',
    source: 'Owner grammar: aspect.',
  },
  'aspect-ongoing': {
    group: 'aspect',
    text: 'Ongoing: the action is happening. The first syllable is repeated.',
    source: 'Owner grammar: aspect.',
  },
  'aspect-notyet': {
    group: 'aspect',
    text: 'Not yet started, or a command: the plain stem with its affix.',
    source: 'Owner grammar: aspect.',
  },
  'particle-na': {
    group: 'aspect',
    text: 'na after the predicate marks a completed or started action. pa marks not-yet.',
    source: 'Owner grammar: aspect particles.',
  },

  /* Focus affixes ----------------------------------------------------- */
  'focus-um': {
    group: 'focus',
    text: '-um-: the actor is the topic. The verb has no object focus.',
    source: 'Owner grammar: focus affixes.',
  },
  'focus-mang': {
    group: 'focus',
    text: 'mang-: the actor is the topic. The verb is about doing or getting a mass or a set.',
    source: 'Owner grammar: focus affixes.',
  },
  'focus-mag': {
    group: 'focus',
    text: 'mag-: the actor is the topic. The verb names a state, a reciprocal, a doing with a companion, or a loan.',
    source: 'Owner grammar: focus affixes.',
  },
  'focus-an': {
    group: 'focus',
    text: '-an: the goal or the place is the topic.',
    source: 'Owner grammar: focus affixes.',
  },
  'focus-i': {
    group: 'focus',
    text: 'i-: the thing moved or given is the topic.',
    source: 'Owner grammar: focus affixes.',
  },
  'focus-ka-an': {
    group: 'focus',
    text: 'ka- plus -an marks a state or a mutual relation.',
    source: 'Owner grammar: focus affixes.',
  },

  /* Negation ---------------------------------------------------------- */
  'negative-ali': {
    group: 'negation',
    text: 'ali negates a statement and a finished action. Put the negative first, with the pronoun straight after it: ali ku.',
    source: 'Owner grammar: negation.',
  },
  'negative-ekan': {
    group: 'negation',
    text: 'ekan negates a finished action: e ku.',
    source: 'Owner grammar: negation.',
  },

  /* Questions --------------------------------------------------------- */
  'question-same-order': {
    group: 'questions',
    text: 'A question keeps the same word order as a statement. Add the question marker uari, or uaring before a following word, and a rise in the voice.',
    source: 'Owner grammar: questions.',
  },
  'question-marker-uari': {
    group: 'questions',
    text: 'Use uari as the question marker. Use uaring before a following word: Atin ka uaring danum? The marker goes after the pronoun. uari stands alone at the end when no word follows: Matudtud ya uari? Never use ba or bang; those are Tagalog, not Kapampangan.',
    source: 'Owner, native speaker: we do not use bang in Kapampangan; use Atin ka uaring danum? He also said Mamangan ka uaring nasi? and Matudtud ya uari? are correct and natural (dictionary entry 10871 prints wari).',
  },
  'question-vowel-change': {
    group: 'questions',
    text: 'In a question without uari or uaring, change only the last vowel of the last word of the question, usually the noun at the end: u becomes o and i becomes e. Earlier words do not change. The vowel may be inside the last word or the last sound. Example: danum becomes danom in Atin kang danom? The word Atin does not change.',
    source: 'Owner, native speaker: change the last word, the last vowel of the last word, or the noun in the last part of the interrogative sentence: u becomes o, i becomes e.',
  },
  'question-vowel-exception': {
    group: 'questions',
    text: 'With uari or uaring, the vowel does not change. The last word keeps u or i: Atin ka uaring danum? and Atin ka uaring mapaling danum? (not danom, not mapale). mapaling stays as it is.',
    source: 'Owner, native speaker: using uari or uaring declines the vowel change, so Atin ka uaring mapaling danum? stays as it is.',
  },
  'question-words': {
    group: 'questions',
    text: 'Question words: nanu (what), ninu (who), nukarin (where), kapilan (when), makananu (how), makananung.',
    source: 'Owner grammar: questions.',
  },

  /* Possession, existence, numbers ------------------------------------ */
  'possession-predicate': {
    group: 'possession',
    text: 'Possession is a predicate: kanaku la, kang Pedru la.',
    source: 'Owner grammar: possession.',
  },
  'existential-ati': {
    group: 'existence',
    text: 'ati means "there is" and also "do you have". atin is used in questions: Atin ka uaring danum? ala means "there is none".',
    source: 'Owner, native speaker: Atin ka uaring danum? (atin is dictionary entry 876).',
  },
  numbers: {
    group: 'numbers',
    text: 'Numbers: metung, adua, atlu, apat, lima, anam, pitu, walu, siyam, apulu.',
    source: 'Owner grammar: numbers.',
  },
};

/* Closed sets the engine needs. They are part of the rules, not the lexicon. */

export const PRONOUNS = {
  i: { en: 'I', absolutive: 'ku', ergative: 'ku', oblique: 'kaku', fusedSingular: 'ke', fusedPlural: 'ko', plural: false },
  you: { en: 'you', absolutive: 'ka', ergative: 'mu', oblique: 'keka', fusedSingular: 'me', fusedPlural: 'mo', plural: false },
  he: { en: 'he', absolutive: 'ya', ergative: 'na', oblique: 'kea', fusedSingular: 'ne', fusedPlural: 'no', plural: false },
  she: { en: 'she', absolutive: 'ya', ergative: 'na', oblique: 'kea', fusedSingular: 'ne', fusedPlural: 'no', plural: false },
  it: { en: 'it', absolutive: 'ya', ergative: 'na', oblique: 'kea', fusedSingular: 'ne', fusedPlural: 'no', plural: false },
  we: { en: 'we', absolutive: 'tamu', ergative: 'ta', oblique: 'kekatamu', fusedSingular: 'te', fusedPlural: 'to', plural: true },
  they: { en: 'they', absolutive: 'la', ergative: 'da', oblique: 'karela', fusedSingular: 'de', fusedPlural: 'do', plural: true },
  you_pl: { en: 'you', absolutive: 'kayu', ergative: 'yu', oblique: 'kekayu', fusedSingular: 'ye', fusedPlural: 'yo', plural: true },
};

export const CASE_MARKERS = {
  topicOne: 'ing',
  topicMany: 'ding',
  topicManyAfterVowel: 'ring',
  actorOne: 'ning',
  placeOne: 'king',
  placeMany: 'karing',
  personOne: 'kang',
  peopleThose: 'karela',
};

export const ASPECT_LABELS = {
  completed: 'completed (realis)',
  ongoing: 'ongoing / currently happening (realis)',
  notyet: 'not yet started / about to happen (irrealis)',
  state: 'state (no aspect)',
  none: 'none (existential)',
};

export const QUESTION_MARKER = {
  alone: 'uari',
  linked: 'uaring',
};

export const NUMBERS = {
  one: 'metung', two: 'addua', three: 'atlu', four: 'apat', five: 'lima',
  six: 'anam', seven: 'pitu', eight: 'walu', nine: 'siyam', ten: 'apulu',
};

// Interrogative vowel change: the last vowel u becomes o, i becomes e.
// It may be inside the word or the last sound: danum -> danom, nasi -> nase.
export function changeLastVowel(word) {
  const s = String(word || '');
  const lower = s.toLowerCase();
  let idx = -1;
  for (let i = lower.length - 1; i >= 0; i--) {
    if (lower[i] === 'u' || lower[i] === 'i') { idx = i; break; }
  }
  if (idx < 0) return s;
  const next = lower[idx] === 'u' ? 'o' : 'e';
  return s.slice(0, idx) + next + s.slice(idx + 1);
}

export function endsInVowel(word) {
  return /[aeiou]$/i.test(String(word || ''));
}

// The linker: -ng after a vowel, a after a consonant.
export function link(left, right) {
  const l = String(left || "");
  if (endsInVowel(l)) return l + 'ng ' + right;
  // A final n plus the linker is written ng: Atin + danum -> Ating danum.
  if (/n$/i.test(l)) return l + 'g ' + right;
  return l + ' a ' + right;
}
