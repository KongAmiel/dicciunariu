// Sentence translator (phase 2).
//
// Rules come from the owner's grammar book:
//   1.1 predicate first; 1.2 ing marks the subject
//   2.2 actor focus; 2.3 goal focus
//   3.1-3.4 aspect, not tense
//   4.1 markers; 4.3 ding/ring; 4.4 second position
//   5.1-5.3 pronouns; 5B.2 fused pronouns
//   7.2 atiu (be located)
//   8.1 linker -ng / a
//
// Words come from the bundled dictionary. Every lexical item below carries the
// printed entry number it came from. The engine builds only the sentence shapes
// that these forms support. When a form is missing it says so; it does not guess.
// This file has no imports, so the self-tests can run in Node.

export const GRAMMAR_URL = 'https://kapampangan.vercel.app/grammar/kapampangan-grammar.pdf';

export const RULES = {
  predicateFirst: {
    ch: '1.1',
    text: 'The predicate comes first. The subject follows it, not the other way round.',
  },
  pivot: {
    ch: '1.2, 4.1',
    text: 'ing marks the subject. i marks a personal name as subject.',
  },
  actorFocus: {
    ch: '2.2',
    text: 'Actor focus makes the doer the subject. An indefinite object takes no marker, only the linker.',
  },
  goalFocus: {
    ch: '2.3',
    text: 'Goal focus makes the thing affected the subject, marked by ing. The actor takes ning.',
  },
  aspect: {
    ch: '3.1-3.4',
    text: 'The verb marks aspect, not tense: contemplated (not begun), incompleted (going on or habitual), completed (finished).',
  },
  secondPosition: {
    ch: '4.4',
    text: 'Pronouns and particles sit in second position, right after the predicate, before the full subject phrase.',
  },
  markers: {
    ch: '4.1',
    text: 'ing marks the subject, ning the actor who is not the subject, king place, direction, recipient or instrument.',
  },
  pronouns: {
    ch: '5.1-5.3',
    text: 'The ang set is the subject, the ni set the non-subject actor, the king set the oblique (place, recipient).',
  },
  fused: {
    ch: '5B.2',
    text: 'An actor pronoun and a subject pronoun fuse into one word: ku + ya = ke, na + ya = ne, da + ya = de.',
  },
  linker: {
    ch: '8.1',
    text: 'The linker joins a modifier or an unmarked object to the word before it: -ng after a vowel, a after a consonant.',
  },
  existential: {
    ch: '7.2',
    text: 'atiu says that something is present or located. It takes a subject pronoun and a king phrase.',
  },
};

/* Closed sets from the grammar book ------------------------------------- */

// 5.1, 5.2, 5B.2. `fusedSg` is actor + ya; `fusedPl` is actor + la.
const PRONOUNS = {
  i: { en: 'I', ang: 'ku', ni: 'ku', king: 'kaku', fusedSg: 'ke', fusedPl: 'ko', plural: false },
  you: { en: 'you', ang: 'ka', ni: 'mu', king: 'keka', fusedSg: 'me', fusedPl: 'mo', plural: false },
  he: { en: 'he', ang: 'ya', ni: 'na', king: 'kaya', fusedSg: 'ne', fusedPl: 'no', plural: false },
  she: { en: 'she', ang: 'ya', ni: 'na', king: 'kaya', fusedSg: 'ne', fusedPl: 'no', plural: false },
  it: { en: 'it', ang: 'ya', ni: 'na', king: 'kaya', fusedSg: 'ne', fusedPl: 'no', plural: false },
  we: { en: 'we', ang: 'tamu', ni: 'tamu', king: 'kekatamu', fusedSg: 'taya', fusedPl: 'tala', plural: true },
  we_ex: { en: 'we', ang: 'kami', ni: 'mi', king: 'kekami', fusedSg: 'miya', fusedPl: 'mila', plural: true },
  you_pl: { en: 'you', ang: 'kayu', ni: 'yu', king: 'kekayu', fusedSg: 'ye', fusedPl: 'yo', plural: true },
  they: { en: 'they', ang: 'la', ni: 'da', king: 'karela', fusedSg: 'de', fusedPl: 'do', plural: true },
};

const ANG_TO_EN = {
  ku: 'I', ka: 'you', ya: 'he', la: 'they', kami: 'we', tamu: 'we', kayu: 'you', ta: 'we',
};
const KING_TO_EN = {
  kaku: 'me', keka: 'you', kaya: 'him', karela: 'them', kekami: 'us', kekatamu: 'us', kekayu: 'you',
};
const FUSED = {
  ke: { en: 'I', plural: false, note: 'ku + ya' },
  me: { en: 'you', plural: false, note: 'mu + ya' },
  ne: { en: 'he', plural: false, note: 'na + ya' },
  de: { en: 'they', plural: false, note: 'da + ya' },
  ye: { en: 'you', plural: false, note: 'yu + ya' },
  te: { en: 'you and I', plural: false, note: 'ta + ya' },
  taya: { en: 'we', plural: false, note: 'tamu + ya' },
  miya: { en: 'we', plural: false, note: 'mi + ya' },
  ko: { en: 'I', plural: true, note: 'ku + la' },
  mo: { en: 'you', plural: true, note: 'mu + la' },
  no: { en: 'he', plural: true, note: 'na + la' },
  do: { en: 'they', plural: true, note: 'da + la' },
  yo: { en: 'you', plural: true, note: 'yu + la' },
  to: { en: 'you and I', plural: true, note: 'ta + la' },
  mila: { en: 'we', plural: true, note: 'mi + la' },
};

const PARTICLES = {
  pa: { en: 'still', note: 'still, yet' },
  mu: { en: 'only', note: 'only, just' },
  man: { en: 'also', note: 'too, also, even' },
  naman: { en: 'in turn', note: 'in turn, also, again' },
  na: { en: 'already', note: 'now, already' },
};

/* Lexicon: every form is printed in the dictionary ---------------------- */

const NOUNS = {
  rice: { kp: 'nasi', printed: 'nasi', entry: 6790, en: 'rice', full: 'cooked rice', cls: 'common' },
  abias: { kp: 'abias', printed: 'abias', entry: 34, en: 'rice', full: 'milled rice', cls: 'common' },
  book: { kp: 'libro', printed: 'libro', entry: 5685, en: 'book', full: 'book', cls: 'common' },
  house: { kp: 'bale', printed: 'bale', entry: 1136, en: 'house', full: 'house', cls: 'common' },
  fish: { kp: 'asan', printed: 'asan', entry: 766, en: 'fish', full: 'fish, in general', cls: 'common' },
  catfish: { kp: 'itu', printed: 'itu', entry: 5029, en: 'catfish', full: 'a fish without scales, the catfish', cls: 'common' },
  milkfish: { kp: 'bangus', printed: 'bangus', entry: 1338, en: 'milkfish', full: 'a milkfish (Chanos díanos), a shad', cls: 'common' },
  mudfish: { kp: 'bulig', printed: 'bulig', entry: 1737, en: 'mudfish', full: 'a fresh water fish, or mudfish (Ophicephalus striatus)', cls: 'common', note: 'Entry 3134 gives dalag for the same species; it is a synonym, not a second English key.' },
  tilapia: { kp: 'tilapia', printed: 'tilapia', entry: 10069, en: 'tilapia', full: 'a species of fish that thrives in freshwater or seawater', cls: 'common' },
  sapsap: { kp: 'sapsap', printed: 'sapsap', entry: 8810, en: 'sapsap', full: 'a species of slipmouth fish (genus Leiognathus)', cls: 'common' },
  water: { kp: 'danum', printed: 'danum', entry: 3256, en: 'water', full: 'water', cls: 'common' },
  dog: { kp: 'asu', printed: 'asu', entry: 829, en: 'dog', full: 'a dog', cls: 'common' },
  money: { kp: 'cualta', printed: 'cualta', entry: 2844, en: 'money', full: 'money, coins', cls: 'common' },
  place: { kp: 'lugal', printed: 'lugal', entry: 5961, en: 'place', full: 'place, site, location', cls: 'common' },
  woman: { kp: 'babai', printed: 'babai', entry: 976, en: 'woman', full: 'in general, a woman, and from this, all females', cls: 'common' },
  name: { kp: 'lag-giu', printed: 'lag-giu', entry: 5336, en: 'name', full: 'name, appellation', cls: 'common' },
  child: { kp: 'anak', printed: 'anac', entry: 492, en: 'child', full: 'child', cls: 'common' },
  market: {
    kp: 'palengke',
    printed: 'palengke',
    entry: 6506,
    en: 'market',
    full: 'market',
    cls: 'common',
    note: 'Entry 6506 gives mercado, with palengke in brackets; entry 5199 has the example minta ya king palengke.',
  },
};

const VERBS = {
  eat: {
    en: 'eat',
    root: 'mangan',
    entry: 6309,
    transitivity: 'transitive',
    af: { contemplated: 'mangan', incompleted: 'mamangan', completed: 'mengan' },
    enForms: { base: 'eat', third: 'eats', ing: 'eating', past: 'ate', participle: 'eaten' },
  },
  sleep: {
    en: 'sleep',
    root: 'matudtud',
    entry: 10367,
    transitivity: 'intransitive',
    af: { neutral: 'matudtud', completed: 'metudtud' },
    enForms: { base: 'sleep', third: 'sleeps', ing: 'sleeping', past: 'slept', participle: 'slept' },
  },
  go: {
    en: 'go',
    root: 'munta',
    entry: 1136,
    transitivity: 'intransitive',
    af: { contemplated: 'munta', completed: 'minta' },
    enForms: { base: 'go', third: 'goes', ing: 'going', past: 'went', participle: 'gone' },
    placePrep: 'to',
  },
  give: {
    en: 'give',
    root: 'mamie',
    entry: 24,
    transitivity: 'ditransitive',
    af: { contemplated: 'mamie', completed: 'minie' },
    gf: { contemplated: 'ibie', completed: 'binie' },
    enForms: { base: 'give', third: 'gives', ing: 'giving', past: 'gave', participle: 'given' },
  },
};

const ATIU = { kp: 'atiu', entry: 879, en: 'be located' };

/* Small helpers --------------------------------------------------------- */

const words = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z' ]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

const kpKey = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/qu/g, 'k')
    .replace(/c/g, 'k')
    .replace(/[^a-z']/g, '');

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const endsInVowel = (s) => /[aeiou]$/i.test(s);

// 8.1: -ng after a vowel, a after a consonant.
function link(left, right) {
  if (!left) return right;
  return left + (endsInVowel(left) ? 'ng ' : ' a ') + right;
}

function verbEnglish(v, aspect, subject) {
  const f = v.enForms;
  const plural = subject && subject.plural;
  if (aspect === 'incompleted' || aspect === 'neutral') {
    const be = plural ? 'are' : subject && subject.en === 'I' ? 'am' : 'is';
    return be + ' ' + f.ing;
  }
  if (aspect === 'completed') return f.past;
  if (aspect === 'contemplated') return 'will ' + f.base;
  return plural ? f.base : f.third;
}

/* Break contents -------------------------------------------------------- */

function item(part, value, detail, source) {
  return { part, value, detail, source };
}

function sourceEntry(entry, printed) {
  return 'Dictionary entry ' + entry + (printed ? ' (printed “' + printed + '”)' : '');
}

function ruleList(keys) {
  const seen = new Set();
  const out = [];
  for (const key of keys) {
    if (!key || seen.has(key) || !RULES[key]) continue;
    seen.add(key);
    out.push({ key, ch: RULES[key].ch, text: RULES[key].text });
  }
  return out;
}

function fail(message, partial, missing, rules) {
  return {
    ok: false,
    message,
    partial: partial || '',
    missing: missing || [],
    rules: ruleList(rules || ['predicateFirst']),
  };
}

/* English -> Kapampangan ------------------------------------------------ */

const EN_PRONOUN = {
  i: 'i', you: 'you', he: 'he', she: 'she', it: 'it', we: 'we', they: 'they',
};

const EN_TO_VERB = {
  eat: 'eat', eats: 'eat', eating: 'eat', ate: 'eat', eaten: 'eat',
  sleep: 'sleep', sleeps: 'sleep', sleeping: 'sleep', slept: 'sleep',
  go: 'go', goes: 'go', going: 'go', went: 'go', gone: 'go',
  give: 'give', gives: 'give', giving: 'give', gave: 'give', given: 'give',
};

const DETS = new Set(['the', 'a', 'an', 'this', 'that', 'my', 'your', 'his', 'her', 'our', 'their']);
const PREPS = new Set(['in', 'at', 'to', 'inside', 'into', 'on']);

function parseNp(ws, i) {
  let definite = false;
  if (DETS.has(ws[i])) {
    definite = ws[i] === 'the' || ws[i] === 'this' || ws[i] === 'that' || /^(my|your|his|her|our|their)$/.test(ws[i]);
    i += 1;
  }
  const noun = NOUNS[ws[i]];
  if (!noun) return null;
  return { noun, definite, i: i + 1 };
}

function parseEnglish(ws) {
  const first = ws[0];
  let subject = null;
  let i = 0;
  if (EN_PRONOUN[first]) {
    const key = first === 'we' ? 'we' : first;
    subject = { type: 'pronoun', key, ...PRONOUNS[key] };
    i = 1;
  } else if (DETS.has(first)) {
    const np = parseNp(ws, 0);
    if (!np) return null;
    subject = { type: 'np', noun: np.noun, definite: np.definite, plural: false };
    i = np.i;
  } else {
    return null;
  }

  // Negation is not supported yet; report it instead of dropping it.
  if (ws[i] === 'not' || ws[i] === "don't" || ws[i] === "doesn't" || ws[i] === "didn't") {
    return { unsupported: 'negation', subject };
  }

  let aspect = 'incompleted';
  let verbKey = null;
  let existential = false;

  if (['am', 'is', 'are', 'was', 'were'].includes(ws[i])) {
    const next = ws[i + 1];
    if (next && EN_TO_VERB[next] && /ing$/.test(next)) {
      verbKey = EN_TO_VERB[next];
      aspect = 'incompleted';
      i += 2;
    } else if (PREPS.has(next)) {
      existential = true;
      i += 1;
    } else if (next === 'going' && ws[i + 2] === 'to') {
      verbKey = 'go';
      aspect = 'contemplated';
      i += 3;
    } else {
      return { unsupported: 'be without an action', subject };
    }
  } else if (ws[i] === 'will' || ws[i] === "'ll") {
    verbKey = EN_TO_VERB[ws[i + 1]];
    aspect = 'contemplated';
    i += 2;
  } else if (EN_TO_VERB[ws[i]]) {
    verbKey = EN_TO_VERB[ws[i]];
    aspect = /ed$/.test(ws[i]) && ws[i] !== 'need' ? 'completed' : 'incompleted';
    // Irregular past forms.
    if (['ate', 'slept', 'went', 'gave'].includes(ws[i])) aspect = 'completed';
    i += 1;
  } else {
    return { unsupported: 'verb “' + (ws[i] || '') + '”', subject };
  }

  if (verbKey && !VERBS[verbKey]) return { unsupported: 'verb “' + ws[i - 1] + '”', subject };
  if (!verbKey && !existential) return { unsupported: 'verb', subject };

  let object = null;
  let recipient = null;
  let place = null;

  if (existential) {
    if (!PREPS.has(ws[i])) return { unsupported: 'place phrase', subject };
    const np = parseNp(ws, i + 1);
    if (!np) return { unsupported: 'place noun', subject };
    place = np.noun;
    i = np.i;
  } else {
    const v = VERBS[verbKey];
    if (v.transitivity === 'ditransitive') {
      if (['me', 'us', 'him', 'her', 'them', 'you'].includes(ws[i])) {
        recipient = ws[i];
        i += 1;
      }
      const np = parseNp(ws, i);
      if (!np) return { unsupported: 'the thing given', subject };
      object = np;
      i = np.i;
      if (!recipient && ws[i] === 'to' && ['me', 'us', 'him', 'her', 'them', 'you'].includes(ws[i + 1])) {
        recipient = ws[i + 1];
        i += 2;
      }
    } else {
      if (PREPS.has(ws[i])) {
        const np = parseNp(ws, i + 1);
        if (!np) return { unsupported: 'place noun', subject };
        place = np.noun;
        i = np.i;
      } else if (ws[i] && !PREPS.has(ws[i])) {
        const np = parseNp(ws, i);
        if (!np) return { unsupported: 'noun “' + ws[i] + '”', subject };
        object = np;
        i = np.i;
      }
    }
    void v;
  }

  if (i < ws.length) {
    return { unsupported: 'the rest of the sentence (“' + ws.slice(i).join(' ') + '”)', subject };
  }

  return { subject, verbKey, aspect, existential, object, recipient, place };
}

function subjectPhrase(subject) {
  if (!subject) return null;
  if (subject.type === 'pronoun') return null;
  return { marker: 'ing', noun: subject.noun };
}

function buildEnglish(parsed) {
  const { subject, verbKey, existential, object, recipient, place } = parsed;
  let { aspect } = parsed;
  const rules = ['predicateFirst'];
  const breakdown = [];
  const notes = [];

  if (existential) {
    if (subject.type !== 'pronoun') {
      return fail(
        'The engine has no checked example of a full noun subject with atiu. Say the person with a pronoun, for example “They are in the house”.',
        'Atiu ' + (subject.noun ? subject.noun.kp : '') + (place ? ' king ' + place.kp : ''),
        ['a grammar-book example of atiu with a full noun subject']
      );
    }
    const p = subject;
    const sentence = cap('Atiu ' + p.ang + (place ? ' king ' + place.kp : '') + '.');
    rules.push('existential', 'secondPosition', 'markers', 'pronouns');
    breakdown.push(
      item('Predicate', ATIU.kp, 'be located; no aspect', sourceEntry(ATIU.entry) + '; grammar book 7.2'),
      item('Particle', p.ang, p.en + ', ang set; second position after atiu', 'grammar book 4.4, 5.1'),
      place ? item('Place', 'king ' + place.kp, 'oblique place phrase', 'grammar book 4.2; ' + sourceEntry(place.entry, place.printed)) : null
    );
    return {
      ok: true,
      sentence,
      focus: 'locative (atiu)',
      aspect: 'none',
      breakdown: breakdown.filter(Boolean),
      rules: ruleList(rules),
      notes,
      tokens: sentence.replace(/\.$/, '').split(' '),
    };
  }

  const v = VERBS[verbKey];
  const subjectIsPronoun = subject.type === 'pronoun';

  // Goal focus is chosen when the object is definite (grammar book 2.3).
  if (v.transitivity === 'ditransitive') {
    if (!object || !object.definite) {
      return fail(
        'Goal focus needs a definite object, such as “the book”. This sentence has no definite object, so the engine will not build it.',
        v.gf.completed + ' … ing ' + (object ? object.noun.kp : '…'),
        ['a definite object (the + noun)']
      );
    }
    if (!subjectIsPronoun) {
      return fail(
        'The engine builds goal-focus sentences only with a pronoun actor. Use “He/She/I/They gave …”.',
        'Binie … kaku ing ' + object.noun.kp,
        ['a checked goal-focus pattern with a full noun actor']
      );
    }
    if (!recipient) {
      return fail(
        'Say who receives the thing, for example “He gave me the book”.',
        'Binie ' + subject.fusedSg + ' ing ' + object.noun.kp,
        ['a recipient (me, you, him, her, us, them)']
      );
    }
    const recipKey =
      recipient === 'me' ? 'kaku' :
      recipient === 'us' ? 'kekami' :
      recipient === 'him' || recipient === 'her' ? 'kaya' :
      recipient === 'them' ? 'karela' :
      'keka';
    const fused = object.noun === NOUNS.rice || object.noun === NOUNS.book || !object.noun ? subject.fusedSg : subject.fusedSg;
    const verb = aspect === 'completed' ? v.gf.completed : v.gf.contemplated;
    const sentence = cap(verb + ' ' + fused + ' ing ' + object.noun.kp + ' ' + recipKey + '.');
    rules.push('goalFocus', 'aspect', 'secondPosition', 'markers', 'pronouns', 'fused');
    breakdown.push(
      item('Predicate', verb, 'give, goal focus, ' + aspect, sourceEntry(v.entry) + '; grammar book 2.3, 3.4'),
      item('Fused particle', fused, 'actor ' + subject.ni + ' + subject pronoun ya; second position', 'grammar book 5B.2, 4.4'),
      item('Recipient', recipKey, 'king-set pronoun: to ' + recipient, 'grammar book 5.1'),
      item('Subject', 'ing ' + object.noun.kp, 'the thing given is the subject', 'grammar book 2.3, 4.1; ' + sourceEntry(object.noun.entry, object.noun.printed))
    );
    if (object.noun.printed !== object.noun.kp) notes.push('The dictionary prints “' + object.noun.printed + '”; the sentence uses the book spelling “' + object.noun.kp + '”.');
    if (subject.key === 'he' || subject.key === 'she' || subject.key === 'it') notes.push('The Kapampangan form does not mark gender. “' + fused + '” can mean he, she or it.');
    return {
      ok: true, sentence, focus: 'goal', aspect, breakdown, rules: ruleList(rules), notes,
      tokens: sentence.replace(/\.$/, '').split(' '),
    };
  }

  // Actor focus: the doer is the subject (grammar book 2.2).
  if (aspect === 'completed' && !v.af.completed) {
    return fail('The dictionary gives no completed actor-focus form for “' + v.en + '”.', '', ['completed form of ' + v.en]);
  }
  if (aspect === 'contemplated' && !v.af.contemplated) {
    return fail('The dictionary gives no contemplated actor-focus form for “' + v.en + '”.', '', ['contemplated form of ' + v.en]);
  }
  if (aspect === 'incompleted' && !v.af.incompleted && v.af.neutral) {
    aspect = 'neutral';
    notes.push('English “is …ing” is ongoing, but the dictionary prints matudtud without a separate incompleted form. The engine uses that neutral form and does not invent the reduplicated shape.');
  }
  const verb =
    aspect === 'completed' ? v.af.completed :
    aspect === 'contemplated' ? v.af.contemplated :
    v.af.incompleted || v.af.neutral || v.af.contemplated;

  let sentence = '';
  rules.push('actorFocus', 'aspect', 'secondPosition');

  if (subjectIsPronoun) {
    let tail = '';
    if (object) {
      if (object.definite) {
        const partial = cap(verb + ' ' + link(subject.ang, object.noun.kp) + '.');
        return fail(
          'A definite object needs goal focus, and the dictionary has no goal-focus form for “' + v.en + '” in this engine. The closest actor-focus sentence is shown.',
          partial,
          ['a goal-focus form of “' + v.en + '” for a definite object']
        );
      }
      tail = link(subject.ang, object.noun.kp);
      rules.push('linker');
      breakdown.push(
        item('Object', object.noun.kp, 'indefinite object, no case marker; linker -ng joins it to the pronoun', 'grammar book 2.2, 8.1; ' + sourceEntry(object.noun.entry, object.noun.printed))
      );
    } else {
      tail = subject.ang;
    }
    if (place) {
      tail += ' king ' + place.kp;
      rules.push('markers');
      breakdown.push(item('Place', 'king ' + place.kp, 'oblique place phrase', 'grammar book 4.2; ' + sourceEntry(place.entry, place.printed)));
    }
    sentence = cap(verb + ' ' + tail + '.');
    breakdown.unshift(
      item('Predicate', verb, v.en + ', actor focus, ' + aspect, sourceEntry(v.entry) + '; grammar book 2.2, 3.4'),
      item('Particle', subject.ang, subject.en + ', ang set; second position right after the predicate', 'grammar book 4.4, 5.1')
    );
  } else {
    // Full noun subject: the cross-reference pronoun is still required (11.3).
    const subj = subject.noun;
    const agree = subj === NOUNS.child ? 'ya' : 'ya';
    let mid = agree;
    if (object) {
      if (object.definite) {
        return fail(
          'A definite object needs goal focus, and the dictionary has no goal-focus form for “' + v.en + '” in this engine.',
          cap(verb + ' ' + link(agree, object.noun.kp) + ' ing ' + subj.kp + '.'),
          ['a goal-focus form of “' + v.en + '” for a definite object']
        );
      }
      mid = link(agree, object.noun.kp);
      rules.push('linker');
      breakdown.push(item('Object', object.noun.kp, 'indefinite object, no case marker', 'grammar book 2.2, 8.1; ' + sourceEntry(object.noun.entry)));
    }
    if (place) {
      mid += ' king ' + place.kp;
      rules.push('markers');
      breakdown.push(item('Place', 'king ' + place.kp, 'oblique place phrase', 'grammar book 4.2; ' + sourceEntry(place.entry)));
    }
    sentence = cap(verb + ' ' + mid + ' ing ' + subj.kp + '.');
    breakdown.unshift(
      item('Predicate', verb, v.en + ', actor focus, ' + aspect, sourceEntry(v.entry) + '; grammar book 2.2, 3.4'),
      item('Agreement pronoun', agree, 'the clause still needs the subject pronoun even when the full subject is present', 'grammar book 11.3'),
      item('Subject', 'ing ' + subj.kp, 'the doer is the subject', 'grammar book 1.2, 2.2; ' + sourceEntry(subj.entry, subj.printed))
    );
  }

  for (const b of breakdown) if (/king |ing /.test(b.value)) rules.push('markers');
  if (object || (subject.type === 'np')) rules.push('pronouns');
  if (object && object.noun.printed !== object.noun.kp) notes.push('The dictionary prints “' + object.noun.printed + '”; the sentence uses the book spelling “' + object.noun.kp + '”.');
  if (subject.type === 'pronoun' && subject.key === 'we') notes.push('“We” is taken as inclusive: tamu, “you and I”. The book distinguishes tamu from kami, which leaves the listener out (grammar book 5.3).');
  if (subject.type === 'np' && subject.noun.printed !== subject.noun.kp) notes.push('The dictionary prints “' + subject.noun.printed + '”; the sentence uses the book spelling “' + subject.noun.kp + '”.');
  if (aspect === 'incompleted' && v.en === 'eat') notes.push('English “am/is/are …ing” maps to the incompleted aspect, not to a tense.');
  if (verb === 'munta') notes.push('The contemplated and neutral forms can look alike (grammar book 3.2). “Munta” is read here as contemplated because English says “will go”.');
  if (verb === 'mangan') notes.push('“Mangan” is the neutral/contemplated shape; the dictionary also prints it for “to eat”.');

  return {
    ok: true, sentence, focus: 'actor', aspect, breakdown, rules: ruleList(rules), notes,
    tokens: sentence.replace(/\.$/, '').split(' '),
  };
}

export function translateToKapampangan(text) {
  const ws = words(text);
  if (ws.length < 2) return fail('Type a full sentence, for example “I am eating rice”.', '', ['a subject and a predicate']);
  const parsed = parseEnglish(ws);
  if (!parsed) {
    return fail(
      'The engine supports sentences that start with I, you, he, she, it, we or they, or with “the” + a known noun.',
      '', ['a supported subject']
    );
  }
  if (parsed.unsupported) {
    return fail(
      'The engine cannot build this sentence yet. It did not understand ' + parsed.unsupported + '.',
      '', [parsed.unsupported]
    );
  }
  return buildEnglish(parsed);
}

/* Kapampangan -> English ------------------------------------------------ */

const FORMS = (() => {
  const out = {};
  for (const [key, v] of Object.entries(VERBS)) {
    for (const aspect of ['neutral', 'contemplated', 'incompleted', 'completed']) {
      if (v.af && v.af[aspect]) out[kpKey(v.af[aspect])] = { verb: key, focus: 'actor', aspect };
      if (v.gf && v.gf[aspect]) out[kpKey(v.gf[aspect])] = { verb: key, focus: 'goal', aspect };
    }
  }
  return out;
})();

const exactLower = (s) => String(s || '').normalize('NFC').toLowerCase().trim();

// Exact spelling wins before the c/qu and accent folding. Two words that differ
// only by stress or a glottal mark must not be merged (project spelling rule).
const FORM_EXACT = (() => {
  const out = {};
  for (const v of Object.values(VERBS)) {
    for (const aspect of ['neutral', 'contemplated', 'incompleted', 'completed']) {
      if (v.af && v.af[aspect]) out[exactLower(v.af[aspect])] = { verb: Object.keys(VERBS).find((k) => VERBS[k] === v), focus: 'actor', aspect };
      if (v.gf && v.gf[aspect]) out[exactLower(v.gf[aspect])] = { verb: Object.keys(VERBS).find((k) => VERBS[k] === v), focus: 'goal', aspect };
    }
  }
  return out;
})();

const NOUN_BY_KP = (() => {
  const out = {};
  for (const n of Object.values(NOUNS)) out[kpKey(n.kp)] = n;
  out[kpKey('anac')] = NOUNS.child;
  out[kpKey('mercado')] = NOUNS.market;
  return out;
})();

const NOUN_EXACT = (() => {
  const out = {};
  for (const n of Object.values(NOUNS)) {
    out[exactLower(n.kp)] = n;
    out[exactLower(n.printed)] = n;
  }
  out[exactLower('anac')] = NOUNS.child;
  out[exactLower('mercado')] = NOUNS.market;
  return out;
})();

function pronounToken(raw) {
  const key = kpKey(raw);
  if (ANG_TO_EN[key]) return { kind: 'ang', kp: key, en: ANG_TO_EN[key] };
  if (KING_TO_EN[key]) return { kind: 'king', kp: key, en: KING_TO_EN[key] };
  if (FUSED[key]) return { kind: 'fused', kp: key, ...FUSED[key] };
  // A pronoun may carry the linker -ng: kung = ku + -ng, yang = ya + -ng.
  if (key.endsWith('ng')) {
    const base = key.slice(0, -2);
    if (ANG_TO_EN[base]) return { kind: 'ang', kp: base, en: ANG_TO_EN[base], linker: true };
    if (FUSED[base]) return { kind: 'fused', kp: base, ...FUSED[base], linker: true };
  }
  return null;
}

function nounToken(raw) {
  return NOUN_EXACT[exactLower(raw)] || NOUN_BY_KP[kpKey(raw)] || null;
}

function englishSubjectFromPronoun(p) {
  return p.en;
}

export function translateToEnglish(text) {
  const raw = String(text || '').trim().replace(/[.!?]+$/, '');
  const toks = raw.split(/\s+/).filter(Boolean);
  if (toks.length < 2) return fail('Type a Kapampangan sentence.', '', ['a predicate and a subject']);
  const firstKey = kpKey(toks[0]);
  const form = FORM_EXACT[exactLower(toks[0])] || FORMS[firstKey];
  const isAtiu = firstKey === kpKey(ATIU.kp);
  if (!form && !isAtiu) {
    return fail(
      'The first word is not one of the checked verb forms. The engine builds only the sentence shapes that the dictionary and the grammar book support.',
      '', ['a supported predicate at the start'], ['predicateFirst']
    );
  }

  const rules = ['predicateFirst'];
  const breakdown = [];
  const notes = [];
  let subjectPron = null;
  let subjectNp = null;
  let actorFused = null;
  let actorNp = null;
  let objectBare = null;
  let objectNp = null;
  let oblique = null;
  let particles = [];

  for (let i = 1; i < toks.length; i++) {
    const t = toks[i];
    const key = kpKey(t);
    if (PARTICLES[key]) {
      particles.push({ kp: key, ...PARTICLES[key] });
      continue;
    }
    if (['ing', 'ding', 'ring', 'i', 'ning', 'nang', 'king', 'keng'].includes(key)) {
      const next = toks[i + 1];
      const noun = next ? nounToken(next) : null;
      if (!noun) {
        return fail('The engine cannot read the phrase after “' + t + '”. It needs a noun it knows from the dictionary.', '', ['a known noun after ' + t]);
      }
      if (key === 'ing' || key === 'ding' || key === 'ring' || key === 'i') {
        subjectNp = { marker: key, noun, plural: key === 'ding' || key === 'ring' };
      } else if (key === 'ning' || key === 'nang') {
        actorNp = { marker: key, noun };
      } else {
        oblique = { marker: key, noun };
      }
      i += 1;
      continue;
    }
    const pron = pronounToken(t);
    if (pron) {
      if (pron.kind === 'fused') actorFused = pron;
      else if (pron.kind === 'king') oblique = { pronoun: pron };
      else subjectPron = pron;
      continue;
    }
    const noun = nounToken(t);
    if (noun) {
      objectBare = noun;
      continue;
    }
    return fail('The engine cannot read the word “' + t + '”. It is not in the checked lexicon for sentences.', '', ['a dictionary entry for “' + t + '”'], rules);
  }

  let subject = subjectNp
    ? (subjectNp.marker === 'i' ? 'the person ' : subjectNp.plural ? 'the ' : 'the ') + subjectNp.noun.en
    : subjectPron
      ? englishSubjectFromPronoun(subjectPron)
      : null;

  if (isAtiu) {
    if (!subject) return fail('atiu needs a subject pronoun or an ing phrase.', cap(ATIU.kp), ['a subject']);
    const place = oblique && oblique.noun ? 'in the ' + oblique.noun.en : oblique && oblique.pronoun ? 'there' : '';
    const be = subjectPron && subjectPron.en === 'I' ? 'am' : /they|you|we/.test(subject) ? 'are' : 'is';
    const sentence = cap(subject + ' ' + be + (place ? ' ' + place : '') + '.');
    rules.push('existential', 'secondPosition', 'markers', 'pronouns');
    breakdown.push(
      item('Predicate', ATIU.kp, 'be located; no aspect', sourceEntry(ATIU.entry) + '; grammar book 7.2'),
      item('Subject', subject, 'ang-set pronoun or ing phrase', 'grammar book 1.2, 5.1'),
      oblique ? item('Place', (oblique.marker || 'king') + ' ' + (oblique.noun ? oblique.noun.printed : ''), 'king marks place, direction or recipient', 'grammar book 4.2') : null
    );
    return {
      ok: true, sentence, focus: 'locative (atiu)', aspect: 'none', breakdown: breakdown.filter(Boolean),
      rules: ruleList(rules), notes, tokens: toks,
    };
  }

  const v = VERBS[form.verb];
  const aspect = form.aspect;
  rules.push('aspect');

  if (form.focus === 'actor') {
    // In an actor-focus clause with a full noun subject, the pronoun is only
    // the required cross-reference; the noun phrase is the real subject.
    if (subjectNp) subject = (subjectNp.marker === 'i' ? 'the person ' : 'the ') + subjectNp.noun.en;
    if (!subject) return fail('The actor-focus clause needs a subject pronoun or an ing phrase.', cap(toks[0]), ['a subject']);
    const obj = objectBare ? objectBare.en : '';
    const place = oblique && oblique.noun ? (v.placePrep || 'in') + ' the ' + oblique.noun.en : '';
    const subjForVerb = { en: subject === 'I' ? 'I' : 'they', plural: /^(they|we|you)$/.test(subject) };
    const sentence = cap(subject + ' ' + verbEnglish(v, aspect, subjForVerb) + (obj ? ' ' + obj : '') + (place ? ' ' + place : '') + '.');
    rules.push('actorFocus', 'secondPosition', 'pronouns');
    if (objectBare) rules.push('linker');
    if (oblique) rules.push('markers');
    breakdown.push(
      item('Predicate', toks[0], v.en + ', actor focus, ' + aspect, sourceEntry(v.entry) + '; grammar book 2.2, 3.4'),
      item('Subject', subject, 'the doer is the subject', 'grammar book 1.2, 2.2, 5.1'),
      subjectPron ? item('Particle', subjectPron.kp, (subjectPron.linker ? 'carries the linker -ng; ' : '') + 'second position after the predicate', 'grammar book 4.4' + (subjectPron.linker ? ', 8.1' : '')) : null,
      objectBare ? item('Object', objectBare.printed, 'indefinite object, no case marker', 'grammar book 2.2; ' + sourceEntry(objectBare.entry)) : null,
      oblique && oblique.noun ? item('Place', (oblique.marker || 'king') + ' ' + oblique.noun.printed, 'oblique place phrase', 'grammar book 4.2; ' + sourceEntry(oblique.noun.entry)) : null
    );
    for (const p of particles) {
      breakdown.push(item('Particle', p.kp, p.note + '; second position', 'grammar book 4.4-4.5'));
      notes.push('The particle “' + p.kp + '” (“' + p.en + '”) is not shown in the English sentence because its force is carried by word order here.');
    }
    return { ok: true, sentence, focus: 'actor', aspect, breakdown: breakdown.filter(Boolean), rules: ruleList(rules), notes, tokens: toks };
  }

  // Goal focus
  const object = subjectNp ? (subjectNp.marker === 'i' ? 'the person ' : 'the ') + subjectNp.noun.en : actorFused && actorFused.plural ? 'them' : 'it';
  const actor = actorFused ? actorFused.en : actorNp ? 'the ' + actorNp.noun.en : null;
  const recipient = oblique && oblique.pronoun ? oblique.pronoun.en : oblique && oblique.noun ? 'the ' + oblique.noun.en : '';
  rules.push('goalFocus', 'secondPosition', 'markers', 'pronouns');
  if (actorFused) rules.push('fused');

  let sentence;
  if (actor) {
    sentence = cap(actor + ' ' + verbEnglish(v, aspect, null) + (recipient ? ' ' + recipient : '') + ' ' + object + '.');
  } else {
    sentence = cap(object.charAt(0).toUpperCase() + object.slice(1) + ' ' + (aspect === 'completed' ? 'was' : 'will be') + ' ' + v.enForms.participle + (recipient ? ' to ' + recipient : '') + '.');
    notes.push('No actor is printed, so the English uses a passive sentence.');
  }

  breakdown.push(
    item('Predicate', toks[0], v.en + ', goal focus, ' + aspect, sourceEntry(v.entry) + '; grammar book 2.3, 3.4'),
    item('Subject', object, 'the thing affected is the subject, marked by ing', 'grammar book 2.3, 4.1'),
    actorFused ? item('Fused particle', actorFused.kp, actorFused.note + '; actor + subject in one word, second position', 'grammar book 5B.2, 4.4') : null,
    actorNp ? item('Actor', 'ning ' + actorNp.noun.printed, 'the actor is not the subject, so it takes ning', 'grammar book 2.3, 4.1') : null,
    recipient ? item('Recipient', recipient, 'king-set phrase or pronoun', 'grammar book 5.1') : null
  );
  if (actorFused && actorFused.en === 'he') notes.push('“' + actorFused.kp + '” does not mark gender. It can mean he or she.');
  for (const p of particles) breakdown.push(item('Particle', p.kp, p.note + '; second position', 'grammar book 4.4-4.5'));

  return { ok: true, sentence, focus: 'goal', aspect, breakdown: breakdown.filter(Boolean), rules: ruleList(rules), notes, tokens: toks };
}

/* Direction and self-tests --------------------------------------------- */

export function detectSentenceDirection(text) {
  const ws = words(text);
  if (!ws.length) return 'en-kp';
  if (ws[0] === 'i' && ['am', 'will'].includes(ws[1])) return 'en-kp';
  if (EN_PRONOUN[ws[0]] && (ws[1] === 'am' || ws[1] === 'is' || ws[1] === 'are' || ws[1] === 'will' || EN_TO_VERB[ws[1]])) return 'en-kp';
  const first = kpKey(ws[0]);
  if (FORMS[first] || first === kpKey(ATIU.kp)) return 'kp-en';
  if (['ing', 'i', 'ning', 'king', 'ding', 'ring', 'kaku', 'keka', 'kaya'].includes(first)) return 'kp-en';
  if (pronounToken(ws[0])) return 'kp-en';
  return 'en-kp';
}

export function translateSentence(text, dir) {
  const direction = dir || detectSentenceDirection(text);
  const result = direction === 'kp-en' ? translateToEnglish(text) : translateToKapampangan(text);
  return { ...result, direction };
}

// The five self-test pairs required for phase 2. `must` are the structural
// pieces the output has to contain, not a claim that the sentence is the only
// correct rendering.
export const SELF_TESTS = [
  {
    en: 'I am eating rice',
    kp: 'Mamangan kung nasi.',
    focus: 'actor',
    aspect: 'incompleted',
    expectEn: 'I am eating rice.',
    must: ['Mamangan', 'ku', 'nasi'],
  },
  {
    en: 'The child is sleeping',
    kp: 'Matudtud ya ing anak.',
    focus: 'actor',
    aspect: 'neutral',
    expectEn: 'The child is sleeping.',
    must: ['Matudtud', 'ya', 'ing anak'],
  },
  {
    en: 'He gave me the book',
    kp: 'Binie ne ing libro kaku.',
    focus: 'goal',
    aspect: 'completed',
    expectEn: 'He gave me the book.',
    must: ['Binie', 'ne', 'kaku', 'ing libro'],
  },
  {
    en: 'They are in the house',
    kp: 'Atiu la king bale.',
    focus: 'locative (atiu)',
    aspect: 'none',
    expectEn: 'They are in the house.',
    must: ['Atiu', 'la', 'king bale'],
  },
  {
    en: 'I will go to the market',
    kp: 'Munta ku king palengke.',
    focus: 'actor',
    aspect: 'contemplated',
    expectEn: 'I will go to the market.',
    must: ['Munta', 'ku', 'king palengke'],
  },
];

export function runSelfTests() {
  return SELF_TESTS.map((t) => {
    const fwd = translateToKapampangan(t.en);
    const back = translateToEnglish(t.kp);
    const forwardOk =
      fwd.ok &&
      fwd.sentence === t.kp &&
      fwd.focus === t.focus &&
      fwd.aspect === t.aspect &&
      t.must.every((m) => fwd.sentence.includes(m)) &&
      fwd.breakdown.length > 0 &&
      fwd.rules.length > 0;
    const reverseOk = back.ok && back.sentence === t.expectEn;
    return {
      en: t.en,
      expected: t.kp,
      got: fwd.ok ? fwd.sentence : 'ERROR: ' + fwd.message,
      focus: fwd.ok ? fwd.focus : null,
      aspect: fwd.ok ? fwd.aspect : null,
      reverseExpected: t.expectEn,
      reverseGot: back.ok ? back.sentence : 'ERROR: ' + back.message,
      pass: Boolean(forwardOk && reverseOk),
    };
  });
}
