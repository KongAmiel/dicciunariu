// English <-> Kapampangan sentence engine.
//
// The engine reads the English sentence, decides what it does (statement,
// question, command, negative), decides the aspect, decides the focus, picks
// the verb affix, then places the markers and the pronoun set. It does not use
// a phrase table. Every word comes from lexicon.js, and every decision is
// named in the "why" panel.
//
// This file has no browser imports, so the test page and the Node test script
// can run it directly.

import { RULES, PRONOUNS, CASE_MARKERS, NUMBERS, ASPECT_LABELS, QUESTION_MARKER, link, endsInVowel, changeLastVowel } from './rules.js';
import {
  NOUNS, VERBS, STATES, ADJECTIVES, EXISTENTIAL, QUESTION_WORDS, TIME_WORDS,
  ENGLISH_PRONOUNS, PLURAL_FORMS, MULTIWORD_NOUNS, VERB_VARIANTS,
} from './lexicon.js';

/* Small helpers --------------------------------------------------------- */

const words = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[^a-z' ]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const stripEnd = (s) => String(s || '').replace(/[.!?]+$/, '').trim();

function rule(id) {
  const r = RULES[id];
  return r ? { id, ...r } : null;
}

function ruleList(ids) {
  const seen = new Set();
  const out = [];
  for (const id of ids) {
    if (!id || seen.has(id) || !RULES[id]) continue;
    seen.add(id);
    out.push(rule(id));
  }
  return out;
}

function result(ok, direction, data) {
  return {
    ok,
    direction,
    sentence: data.sentence || '',
    partial: data.partial || '',
    why: data.why || null,
    breakdown: data.breakdown || [],
    rules: ruleList(data.rules || []),
    unknown: data.unknown || [],
    notes: data.notes || [],
    message: data.message || '',
  };
}

function whyBox(type, aspect, focus, affix, pronounSet, markers) {
  return {
    sentenceType: type,
    aspect: ASPECT_LABELS[aspect] || aspect,
    focus,
    affix,
    pronounSet,
    markers: markers.filter(Boolean),
  };
}

// A noun phrase with its number, if it has one.
function nounPhrase(np) {
  if (!np) return '';
  const base = np.adj ? link(np.adj.kp, np.noun.kp) : np.noun.kp;
  return np.number ? link(NUMBERS[np.number], base) : base;
}

/* English word maps ----------------------------------------------------- */

const EN_VERB = {};
for (const [key, v] of Object.entries(VERBS)) {
  for (const [form, word] of Object.entries(v.en)) {
    EN_VERB[word] = { key, form };
  }
}
// Common forms that the lexicon does not spell out.
Object.assign(EN_VERB, {
  reading: { key: 'read', form: 'ing' },
  writing: { key: 'write', form: 'ing' },
  buying: { key: 'buy', form: 'ing' },
  going: { key: 'go', form: 'ing' },
  coming: { key: 'come', form: 'ing' },
  sleeping: { key: 'sleep', form: 'ing' },
  cooking: { key: 'cook', form: 'ing' },
  loving: { key: 'love', form: 'ing' },
  giving: { key: 'give', form: 'ing' },
  drinking: { key: 'drink', form: 'ing' },
  eating: { key: 'eat', form: 'ing' },
});

const DETS = new Set(['the', 'a', 'an', 'this', 'that', 'these', 'those', 'my', 'your', 'his', 'her', 'our', 'their']);
const POSSESSIVE = { my: 'i', your: 'you', his: 'he', her: 'she', our: 'we', their: 'they' };
const PREPS = new Set(['in', 'at', 'on', 'to', 'inside', 'into']);
const RECIPIENTS = { me: 'kaku', you: 'keka', him: 'kea', her: 'kea', us: 'kekatamu', them: 'karela' };
const RECIPIENT_EN = { kaku: 'me', keka: 'you', kea: 'him', keya: 'him', karela: 'them', kekatamu: 'us' };

// Optional lookup into the full dictionary. It is installed only while a
// translation call runs, so the engine stays usable without the browser data.
let dictLookup = null;

// A noun slot can also hold an adjective or a verb-derived noun; ulam is
// printed as adj. Only clear function words are refused.
const NON_NOUN_POS = /^(pron|prep|conj|interj|adv|part|pref|suff|article|aril|demon)\b/i;

function dictNoun(word) {
  if (!dictLookup) return null;
  const hit = dictLookup(word);
  if (!hit || NON_NOUN_POS.test(String(hit.pos || '').trim())) return null;
  return {
    kp: hit.kp,
    printed: hit.printed || hit.kp,
    entry: hit.entry,
    label: hit.label || hit.kp,
    mass: true,
    plural: hit.kp,
    fromDictionary: true,
  };
}

const bareKey = (value) =>
  String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Accented lexicon forms must still match unaccented input.
function addBareAliases(map) {
  for (const [key, value] of Object.entries(map)) {
    const bare = bareKey(key);
    if (bare && !(bare in map)) map[bare] = value;
  }
  return map;
}

function nounFor(word) {
  const w = PLURAL_FORMS[word] || word;
  return NOUNS[w] || dictNoun(w);
}

function parseNP(ws, i) {
  let definite = false;
  let possessor = null;
  let number = null;
  if (DETS.has(ws[i])) {
    const d = ws[i];
    definite = d !== 'a' && d !== 'an';
    if (POSSESSIVE[d]) possessor = POSSESSIVE[d];
    i += 1;
  }
  if (NUMBERS[ws[i]]) {
    number = ws[i];
    i += 1;
  }
  let adj = null;
  if (ADJECTIVES[ws[i]] && nounFor(ws[i + 1])) {
    adj = ADJECTIVES[ws[i]];
    i += 1;
  }
  const raw = ws[i];
  let nounKey = raw;
  let nounLen = 1;
  if (!nounFor(nounKey) && MULTIWORD_NOUNS[raw + ' ' + (ws[i + 1] || '')]) {
    nounKey = MULTIWORD_NOUNS[raw + ' ' + (ws[i + 1] || '')];
    nounLen = 2;
  }
  const noun = nounFor(nounKey);
  if (!noun) return null;
  const rawNoun = ws.slice(i, i + nounLen).join(' ');
  // Mark plural input: regular -s plurals that the lexicon lists, plus children.
  const plural =
    Boolean(noun.plural) &&
    ((/s$/i.test(rawNoun) && noun.plural.toLowerCase() === rawNoun.toLowerCase()) ||
      rawNoun.toLowerCase() === 'children');
  return { noun, adj, definite, possessor, number, plural, i: i + nounLen };
}

/* English parse --------------------------------------------------------- */

function parseEnglish(text, options) {
  const ws = words(text);
  if (!ws.length) return { error: 'Type an English sentence.' };
  const opts = options || {};
  const question = /\?\s*$/.test(text);
  let wh = null;
  if (QUESTION_WORDS[ws[0]]) {
    wh = ws.shift();
  }

  // A question that starts with an auxiliary keeps statement order after the
  // subject: "Do you have water?" is read as "you do have water".
  if (['do', 'does', 'did', 'is', 'are', 'am', 'was', 'were', 'will'].includes(ws[0])) {
    if (ENGLISH_PRONOUNS[ws[1]]) {
      const aux = ws.shift();
      ws.splice(1, 0, aux);
    } else if (['is', 'are', 'was', 'were'].includes(ws[0]) && ws[1] === 'there') {
      const aux = ws.shift();
      ws.splice(1, 0, aux);
    } else {
      const np = parseNP(ws, 1);
      if (np) {
        const aux = ws.shift();
        ws.splice(np.i - 1, 0, aux);
      }
    }
  }

  // Hortative: "Let's go to hell", "Let us eat", "Let the two of us go".
  if (ws[0] === "let's" || ws[0] === 'lets' || (ws[0] === 'let' && (ws[1] === 'us' || ws[1] === 'the' || ws[1] === 'two' || ws[1] === 'both'))) {
    let j = ws[0] === 'let' && ws[1] === 'us' ? 2 : 1;
    let twoPeople = Boolean(opts.twoPeople);
    if (ws[j] === 'the' && ws[j + 1] === 'two' && ws[j + 2] === 'of' && ws[j + 3] === 'us') {
      twoPeople = true;
      j += 4;
    } else if (ws[j] === 'us' && ws[j + 1] === 'two') {
      twoPeople = true;
      j += 2;
    } else if (ws[j] === 'both' || ws[j] === 'two' || ws[j] === 'us') {
      if (ws[j] === 'both' || ws[j] === 'two') twoPeople = true;
      j += 1;
    }
    if (!EN_VERB[ws[j]]) return { unknown: [ws[j] || ''] };
    const hv = EN_VERB[ws[j]];
    const verbKey = hv.key;
    j += 1;
    let place = null;
    let object = null;
    if (PREPS.has(ws[j])) {
      const p = parseNP(ws, j + 1);
      if (!p) return { unknown: [ws[j + 1] || ''] };
      place = p;
      j = p.i;
    } else if (ws[j]) {
      const o = parseNP(ws, j);
      if (!o) return { unknown: [ws[j] || ''] };
      object = o;
      j = o.i;
    }
    let time = null;
    if (TIME_WORDS[ws[j]]) {
      time = ws[j];
      j += 1;
    }
    if (j < ws.length) {
      const rest = ws.slice(j);
      const word = rest.find((w) => !DETS.has(w) && !NUMBERS[w]) || rest[0];
      return { unknown: [word] };
    }
    return { type: 'hortative', twoPeople, verbKey, object, place, time, question, wh };
  }

  // Negative command: "Do not eat the fish."
  if (ws[0] === 'do' && ws[1] === 'not') {
    const v = EN_VERB[ws[2]];
    if (!v) return { unknown: [ws[2] || ''] };
    const obj = parseNP(ws, 3);
    return { type: 'command', negative: true, verbKey: v.key, object: obj, question, wh, rest: ws.slice(obj ? obj.i : 3) };
  }

  // Positive command: "Eat the fish."
  if (EN_VERB[ws[0]] && !ENGLISH_PRONOUNS[ws[0]] && !['is', 'are', 'am', 'was', 'were'].includes(ws[0])) {
    const obj = parseNP(ws, 1);
    return { type: 'command', negative: false, verbKey: EN_VERB[ws[0]].key, object: obj, question, wh, rest: ws.slice(obj ? obj.i : 1) };
  }

  // Existential: "There is water", "There is no rice".
  if (ws[0] === 'there' && ['is', 'are', 'was', 'were'].includes(ws[1])) {
    let i = 2;
    let negative = false;
    if (ws[i] === 'no' || ws[i] === 'not') { negative = true; i += 1; }
    if (ws[i] === 'any') i += 1;
    const np = parseNP(ws, i);
    if (!np) return { unknown: [ws[i] || ''] };
    i = np.i;
    let place = null;
    if (PREPS.has(ws[i])) {
      place = parseNP(ws, i + 1);
      if (place) i = place.i;
    }
    return { type: 'existential', negative, noun: np.noun, adj: np.adj, number: np.number, place, question, wh, rest: ws.slice(i) };
  }

  // Subject.
  let subject = null;
  let i = 0;
  if (ENGLISH_PRONOUNS[ws[0]]) {
    const key = ENGLISH_PRONOUNS[ws[0]];
    subject = { type: 'pronoun', key, ...PRONOUNS[key] };
    i = 1;
  } else {
    const np = parseNP(ws, 0);
    if (np) {
      subject = { type: 'np', ...np };
      i = np.i;
    }
  }
  if (!subject) return { unknown: [ws[0] || ''] };

  // Possession: "I have water", "Do you have water?"
  const haveAt = ['have', 'has', 'had'].includes(ws[i])
    ? i
    : ['do', 'does', 'did'].includes(ws[i]) && ws[i + 1] === 'have'
      ? i + 1
      : -1;
  if (haveAt !== -1) {
    let j = haveAt + 1;
    let negative = false;
    if (ws[j] === 'no' || ws[j] === 'not') { negative = true; j += 1; }
    if (ws[j] === 'any') j += 1;
    const np = parseNP(ws, j);
    if (!np) return { unknown: [ws[j] || ''] };
    return { type: 'have', subject, negative, noun: np.noun, adj: np.adj, number: np.number, question, wh, rest: ws.slice(np.i) };
  }

  // Verb phrase.
  let negative = false;
  let aspect = null;
  let verbKey = null;
  let j = i;

  if (['is', 'are', 'am', 'was', 'were'].includes(ws[j])) {
    j += 1;
    if (ws[j] === 'not') { negative = true; j += 1; }
    const stateKey = Object.keys(STATES).find((key) => STATES[key].be && STATES[key].en === ws[j]);
    if (stateKey) return { type: 'state', subject, stateKey, negative, question, wh, rest: ws.slice(j + 1) };
    if (ws[j] === 'here' || ws[j] === 'there') {
      return {
        type: 'locative', subject, placeAdv: ws[j],
        time: TIME_WORDS[ws[j + 1]] ? ws[j + 1] : null,
        question, wh, rest: [],
      };
    }
    if (ws[j] === 'going' && ws[j + 1] === 'to') {
      const v = EN_VERB[ws[j + 2]];
      if (!v) return { unknown: [ws[j + 2] || ''] };
      verbKey = v.key;
      aspect = 'notyet';
      j += 3;
    } else if (PREPS.has(ws[j])) {
      const place = parseNP(ws, j + 1);
      if (!place) return { unknown: [ws[j + 1] || ''] };
      return { type: 'locative', subject, place, question, wh, rest: ws.slice(place.i) };
    } else if (!ws[j]) {
      // Copula question: "Where is the house?" is read as "the house is".
      return { type: 'copula', subject, wh, question: true, rest: [] };
    } else {
      const v = EN_VERB[ws[j]];
      if (!v || v.form !== 'ing') return { unsupported: 'be without an action' };
      verbKey = v.key;
      aspect = 'ongoing';
      j += 1;
    }
  } else if (ws[j] === 'will') {
    j += 1;
    if (ws[j] === 'not') { negative = true; j += 1; }
    if (ws[j] === 'be' && (ws[j + 1] === 'here' || ws[j + 1] === 'there')) {
      return {
        type: 'locative', subject, placeAdv: ws[j + 1],
        time: TIME_WORDS[ws[j + 2]] ? ws[j + 2] : null,
        question, wh, rest: [],
      };
    }
    const v = EN_VERB[ws[j]];
    if (!v) return { unknown: [ws[j] || ''] };
    verbKey = v.key;
    aspect = 'notyet';
    j += 1;
  } else if (['do', 'does', 'did'].includes(ws[j])) {
    const aux = ws[j];
    j += 1;
    if (ws[j] === 'not') { negative = true; j += 1; }
    const v = EN_VERB[ws[j]];
    if (!v) return { unknown: [ws[j] || ''] };
    verbKey = v.key;
    aspect = aux === 'did' ? 'completed' : 'ongoing';
    j += 1;
  } else if (['have', 'has', 'had'].includes(ws[j])) {
    j += 1;
    if (ws[j] === 'not') { negative = true; j += 1; }
    const v = EN_VERB[ws[j]];
    if (!v) return { unknown: [ws[j] || ''] };
    verbKey = v.key;
    aspect = 'completed';
    j += 1;
  } else if (EN_VERB[ws[j]]) {
    const v = EN_VERB[ws[j]];
    verbKey = v.key;
    aspect = v.form === 'past' || v.form === 'pp' ? 'completed' : 'ongoing';
    j += 1;
  } else {
    return { unknown: [ws[j] || ''] };
  }

  // Object, recipient, place.
  let object = null;
  let recipient = null;
  let place = null;
  const v = VERBS[verbKey];
  if (v.transitivity === 'ditransitive' && RECIPIENTS[ws[j]]) {
    recipient = ws[j];
    j += 1;
  }
  if (PREPS.has(ws[j])) {
    place = parseNP(ws, j + 1);
    if (place) j = place.i;
  } else if (ws[j]) {
    object = parseNP(ws, j);
    if (object) j = object.i;
  }
  if (!recipient && ws[j] === 'to' && RECIPIENTS[ws[j + 1]]) {
    recipient = ws[j + 1];
    j += 2;
  }

  let time = null;
  if (TIME_WORDS[ws[j]]) {
    time = ws[j];
    j += 1;
  }

  if (j < ws.length) {
    // The rest is not a shape the engine knows. Report the first content word
    // so the page can show its dictionary choices instead of guessing.
    const rest = ws.slice(j);
    const word = rest.find((w) => !DETS.has(w) && !NUMBERS[w]) || rest[0];
    return { unknown: [word] };
  }

  return { type: 'statement', subject, verbKey, aspect, negative, object, recipient, place, time, question, wh };
}

/* English -> Kapampangan ------------------------------------------------ */

function pronounFor(subject) {
  return subject && subject.type === 'pronoun' ? subject : null;
}

function subjectMarker(subject, before = '') {
  if (!subject || !subject.plural) return CASE_MARKERS.topicOne;
  return endsInVowel(before) ? CASE_MARKERS.topicManyAfterVowel : CASE_MARKERS.topicMany;
}

function buildKP(parsed, options) {
  const opts = options || {};
  // questionStyle: 'uari' = use the uari/uaring marker; default is the vowel change.
  // Default questions use the question marker uari / uaring.
  const vowelQuestion = opts.questionStyle !== 'uari';
  const rules = ['predicate-first', 'sentence-order'];
  const notes = [];
  const breakdown = [];

  if (parsed.unknown) {
    return result(false, 'en-kp', {
      unknown: parsed.unknown.filter(Boolean).map((w) => ({ word: w, lang: 'en' })),
      message: 'This word is not in the sentence lexicon. The dictionary choices are shown below.',
      rules,
    });
  }
  if (parsed.unsupported) {
    return result(false, 'en-kp', {
      message: 'The engine cannot build this sentence yet. It did not understand ' + parsed.unsupported + '.',
      rules,
    });
  }

  /* Locative: "They are in the house" -------------------------------- */
  if (parsed.type === 'locative') {
    const pron = pronounFor(parsed.subject);
    const markers = [];
    const placeKp = parsed.place
      ? 'king ' + parsed.place.noun.kp
      : parsed.placeAdv === 'here'
        ? 'keni'
        : 'keta';
    const pred = parsed.placeAdv ? 'Ati' : 'Atiu';
    let sentence;
    if (pron) {
      sentence = pred + ' ' + pron.absolutive + ' ' + placeKp;
      markers.push(pron.absolutive + ' (absolutive)');
      rules.push('pronoun-absolutive');
    } else {
      const actor = parsed.subject.noun;
      sentence = pred + ' ya ' + placeKp + ' ing ' + actor.kp;
      markers.push('ya (absolutive agreement)', 'ing ' + actor.kp + ' (topic)');
      rules.push('pronoun-absolutive', 'topic-ing');
    }
    if (parsed.time && TIME_WORDS[parsed.time]) {
      sentence += ' ' + TIME_WORDS[parsed.time];
      markers.push(TIME_WORDS[parsed.time] + ' (time marker, not tense)');
    }
    markers.push(placeKp + ' (place)');
    rules.push('existential-ati', 'place-king');
    if (parsed.question && !parsed.wh) {
      if (vowelQuestion) {
        const toks = sentence.split(' ');
        const last = toks.length - 1;
        const before = toks[last];
        toks[last] = changeLastVowel(before);
        sentence = toks.join(' ');
        rules.push('question-same-order', 'question-vowel-change');
        markers.push('no uari/uaring: question marked by vowel change in the last word only (last vowel of the last word u becomes o, i becomes e): ' + before + ' becomes ' + toks[last]);
      } else {
        const toks = sentence.split(' ');
        const marker = QUESTION_MARKER.alone;
        toks.splice(2, 0, marker);
        sentence = toks.join(' ');
        rules.push('question-same-order', 'question-marker-uari', 'question-vowel-exception');
        markers.push('question marker ' + marker + '; vowel does not change');
      }
    }
    return result(true, 'en-kp', {
      sentence: cap(sentence) + (parsed.question ? '?' : '.'),
      why: whyBox(parsed.question ? 'question' : 'statement', 'none', 'existential locative: the subject is located', 'none', 'absolutive', markers),
      breakdown: [
        { part: 'Predicate', value: 'Atiu', detail: 'be located; no aspect' },
        { part: 'Pronoun', value: pron ? pron.absolutive : 'ya', detail: 'absolutive set' },
        { part: 'Place', value: placeKp, detail: parsed.place ? 'king marks the place' : 'place adverb' },
      ],
      rules,
      notes,
    });
  }

  /* Existential and possession ---------------------------------------- */
  if (parsed.type === 'existential' || parsed.type === 'have') {
    const negative = parsed.negative;
    const question = parsed.question;
    // atin is used for having and for a thing that exists; ati is presence.
    const base = negative
      ? EXISTENTIAL.none.kp
      : question || parsed.type === 'have' || parsed.noun
        ? EXISTENTIAL.there.question
        : EXISTENTIAL.there.kp;
    const noun = { noun: parsed.noun, adj: parsed.adj, number: parsed.number };
    const pron = parsed.type === 'have' ? pronounFor(parsed.subject) : null;
    const markers = [];
    let sentence = base;

    if (pron) {
      sentence += ' ' + pron.absolutive;
      markers.push('absolutive pronoun ' + pron.absolutive + ' (the one who has)');
    }
    const phrase = nounPhrase(noun);
    if (question && !parsed.wh) {
      if (vowelQuestion) {
        const parts = phrase.split(' ');
        const last = parts.length - 1;
        const before = parts[last];
        parts[last] = changeLastVowel(before);
        const changed = parts.join(' ');
        sentence = pron ? link(sentence, changed) : sentence + ' ' + changed;
        if (pron) rules.push('linker');
        rules.push('question-same-order', 'question-vowel-change');
        markers.push('no uari/uaring: question marked by vowel change in the last word only (last vowel of the last word u becomes o, i becomes e): ' + before + ' becomes ' + parts[last]);
      } else {
        sentence += ' ' + QUESTION_MARKER.linked + ' ' + phrase;
        rules.push('question-same-order', 'question-marker-uari', 'question-vowel-exception');
        markers.push('question marker ' + QUESTION_MARKER.linked + ' before ' + phrase);
        markers.push('vowel exception: with uari/uaring the vowel does not change; ' + phrase + ' keeps u or i (not danom, not mapale)');
      }
    } else if (negative) {
      sentence = link(sentence, phrase);
      rules.push('linker');
    } else if ((parsed.type === 'have' && pron) || (!pron && parsed.noun)) {
      // atin + linker: Atin yang aduang lagyu / Ating danum.
      sentence = link(sentence, phrase);
      rules.push('linker');
    } else {
      sentence += ' ' + phrase;
    }
    if (parsed.place) {
      sentence += ' king ' + parsed.place.noun.kp;
      markers.push('king ' + parsed.place.noun.kp + ' (place)');
      rules.push('place-king');
    }
    if (parsed.type === 'have') rules.push('existential-ati', 'pronoun-absolutive', 'possession-predicate');
    else rules.push('existential-ati');
    if (negative) rules.push('existential-ati');
    if (parsed.number) rules.push('numbers');
    if (parsed.question) rules.push('question-same-order');
    if (parsed.adj) markers.push('adjective linked to the noun: ' + phrase);

    const aspect = 'none';
    const focus = parsed.type === 'have' ? 'existential possession: the possessor is the topic' : 'existential: the thing present is the topic';
    const affix = 'none';
    const pronounSet = pron ? 'absolutive' : 'none';
    breakdown.push(
      { part: 'Predicate', value: base, detail: negative ? 'there is none' : 'there is / to have' },
      pron ? { part: 'Pronoun', value: pron.absolutive, detail: 'absolutive set, right after the predicate' } : null,
      { part: 'Thing', value: nounPhrase(noun), detail: 'dictionary entry ' + noun.entry + (noun.printed !== noun.kp ? ', printed "' + noun.printed + '"' : '') },
      parsed.place ? { part: 'Place', value: 'king ' + parsed.place.noun.kp, detail: 'king marks the place' } : null
    );
    return result(true, 'en-kp', {
      sentence: cap(sentence) + (parsed.question ? '?' : '.'),
      why: whyBox(parsed.question ? 'question' : negative ? 'negative statement' : 'statement', aspect, focus, affix, pronounSet, markers),
      breakdown: breakdown.filter(Boolean),
      rules,
      notes,
    });
  }

  /* Hortative: "Let's go to hell" ------------------------------------ */
  if (parsed.type === 'hortative') {
    const v = VERBS[parsed.verbKey];
    const two = Boolean(parsed.twoPeople);
    const pronoun = two ? 'kata' : parsed.object ? 'támu' : 'tamu';
    const hortRules = ['hortative-let-us', 'pronoun-inclusive', 'predicate-first', 'focus-um', 'pronoun-absolutive'];
    const markers = [];
    let sentence = v.af.notyet + ' ' + pronoun;
    markers.push(pronoun + (two ? ' (dual inclusive: me and you, two people)' : ' (plural inclusive: the whole group, with the one spoken to)'));
    markers.push('no affix change: plain predicate, ' + ASPECT_LABELS.notyet);
    let rest = '';
    if (parsed.place) {
      rest = nounPhrase(parsed.place);
      sentence += ' ' + rest;
      markers.push(rest + ' (place, bare after the pronoun, as in munta tamu impyernu)');
      if (parsed.place.number) hortRules.push('numbers');
    } else if (parsed.object) {
      rest = nounPhrase(parsed.object);
      sentence = link(sentence, rest);
      markers.push(rest + ' (the rest after the pronoun)');
      if (parsed.object.number) hortRules.push('numbers');
      if (parsed.object.definite) markers.push('no topic marker after the hortative pronoun');
    }
    if (parsed.time) {
      sentence += ' ' + TIME_WORDS[parsed.time];
      markers.push(TIME_WORDS[parsed.time] + ' (time)');
    }
    notes.push('"Let\'s" / "let us" is a hortative. The plain predicate comes first with no affix change. Then comes the inclusive pronoun: tamu (the whole group, including the one spoken to) by default, or kata (me and you, two people) when the sentence is marked as two people.');
    notes.push('"ta" is not used alone in a hortative. It is kept for its existing rule elsewhere.');
    if (v.note) notes.push(v.note);
    return result(true, 'en-kp', {
      sentence: cap(sentence) + (parsed.question ? '?' : '.'),
      why: whyBox('hortative', 'notyet', 'actor focus (the doer is the topic)', v.class + '- (not yet started, plain predicate, no affix change)', 'absolutive inclusive (' + pronoun + ')', markers),
      breakdown: [
        { part: 'Predicate', value: v.af.notyet, detail: v.en.base + ', hortative, plain predicate, ' + ASPECT_LABELS.notyet },
        { part: 'Hortative marker', value: 'let\'s / let us', detail: 'rule hortative-let-us' },
        { part: 'Pronoun', value: pronoun, detail: two ? 'dual inclusive: me and you' : 'plural inclusive: the whole group, including the one spoken to' },
        { part: 'Affix', value: v.class + '- (no change)', detail: 'the plain stem carries the hortative' },
        { part: 'Rest', value: rest || 'none', detail: 'place or rest comes after the pronoun' },
      ],
      rules: hortRules,
      notes,
    });
  }

  /* Command ------------------------------------------------------------ */
  if (parsed.type === 'command') {
    const v = VERBS[parsed.verbKey];
    const obj = parsed.object;
    const markers = [];
    let sentence;
    let affix;
    let focus;

    if (parsed.negative) {
      sentence = 'E ka ' + v.af.notyet;
      rules.push('negative-ekan', 'pronoun-absolutive');
      markers.push('e (negative) first, then ka');
      affix = v.class + '- (not yet started)';
      focus = 'actor focus';
      if (obj) sentence += ' ' + nounPhrase(obj);
    } else if (obj && obj.definite && v.gf) {
      sentence = (v.command || v.gf.notyet) + ' me ing ' + nounPhrase(obj);
      rules.push('focus-i', 'pronoun-fused', 'topic-ing');
      markers.push('ing ' + obj.noun.kp + ' (topic)', 'me (fused you + it)');
      affix = v.class + '- goal focus, not yet started';
      focus = 'goal focus (the thing affected is the topic)';
    } else {
      sentence = v.af.notyet + ' ka';
      rules.push('focus-um', 'pronoun-absolutive');
      markers.push('ka (absolutive you)');
      affix = v.class + '- (not yet started)';
      focus = 'actor focus';
      if (obj) {
        sentence = link(sentence, nounPhrase(obj));
        rules.push('linker');
        if (obj.number) rules.push('numbers');
      }
    }
    breakdown.push(
      { part: 'Predicate', value: sentence.split(' ')[0], detail: v.en.base + ', command, not yet started' },
      { part: 'Affix', value: affix, detail: 'the plain stem carries the command' },
      { part: 'Pronoun', value: parsed.negative ? 'ka' : obj && obj.definite && v.gf ? 'me' : 'ka', detail: parsed.negative ? 'absolutive, after the negative' : 'the person told to do it' }
    );
    return result(true, 'en-kp', {
      sentence: cap(sentence) + '.',
      why: whyBox(parsed.negative ? 'negative command' : 'command', 'not yet started (command)', focus, affix, parsed.negative || !(obj && obj.definite && v.gf) ? 'absolutive' : 'ergative', markers),
      breakdown,
      rules,
      notes,
    });
  }

  /* Copula question: Where is the house? -> Nu ya karin ing bale? ------ */
  if (parsed.type === 'copula') {
    const subject = parsed.subject;
    const pron = pronounFor(subject);
    const agree = pron ? pron.absolutive : subject.plural ? 'la' : 'ya';
    const marker = subject.plural
      ? endsInVowel(agree) ? CASE_MARKERS.topicManyAfterVowel : CASE_MARKERS.topicMany
      : CASE_MARKERS.topicOne;
    const noun = subject.type === 'np' ? subject.noun.kp : '';
    const topic = noun ? ' ' + marker + ' ' + noun : '';
    const sentence =
      parsed.wh === 'where' || !parsed.wh
        ? 'Nu ' + agree + (noun ? ' karin' : '') + topic
        : QUESTION_WORDS[parsed.wh] + ' ' + agree + topic;

    return result(true, 'en-kp', {
      sentence: cap(sentence) + '?',
      why: whyBox('question', 'none', 'copula: the question word is the predicate', 'none', pron ? 'absolutive' : 'none', noun ? [marker + ' ' + noun] : []),
      breakdown: [
        { part: 'Question word', value: parsed.wh || 'where', detail: 'where' },
        { part: 'Pronoun', value: agree, detail: 'absolutive agreement' },
        noun ? { part: 'Topic', value: marker + ' ' + noun, detail: 'dictionary entry ' + subject.noun.entry } : null,
      ].filter(Boolean),
      rules: ['question-words', 'predicate-first'],
      notes: [],
    });
  }

  /* State predicate (is + adjective) ------------------------------------ */
  if (parsed.type === 'state') {
    const state = STATES[parsed.stateKey];
    const subject = parsed.subject;
    const pron = pronounFor(subject);
    const plural = Boolean(subject.plural);
    const agree = pron ? pron.absolutive : plural ? 'la' : 'ya';
    const marker = plural
      ? endsInVowel(agree) ? CASE_MARKERS.topicManyAfterVowel : CASE_MARKERS.topicMany
      : CASE_MARKERS.topicOne;
    const noun = subject.type === 'np' ? subject.noun.kp : '';
    const topic = noun ? ' ' + marker + ' ' + noun : '';
    let sentence;
    if (parsed.negative) sentence = 'Ali ' + agree + ' ' + state.kp + topic;
    else if (parsed.question) sentence = state.kp + ' ' + agree + ' uari' + (noun ? 'ng ' + noun : '');
    else sentence = state.kp + ' ' + agree + topic;

    return result(true, 'en-kp', {
      sentence: cap(sentence) + (parsed.question ? '?' : '.'),
      why: whyBox(
        parsed.question ? 'question' : parsed.negative ? 'negative statement' : 'statement',
        'state (no aspect)',
        'the experiencer is the actor',
        'none (state)',
        'absolutive',
        noun ? [marker + ' ' + noun] : []
      ),
      breakdown: [
        { part: 'Predicate', value: state.kp, detail: state.en + ', state, no aspect' },
        { part: 'Pronoun', value: agree, detail: 'absolutive agreement' },
        noun ? { part: 'Topic', value: marker + ' ' + noun, detail: 'dictionary entry ' + subject.noun.entry } : null,
      ].filter(Boolean),
      rules: ['predicate-first', 'topic-ing'],
      notes: [state.note].filter(Boolean),
    });
  }

  /* Statement or question --------------------------------------------- */
  const v = VERBS[parsed.verbKey];
  const subject = parsed.subject;
  const pron = pronounFor(subject);
  const obj = parsed.object;
  const markers = [];
  let aspect = parsed.aspect;
  let focus;
  let affix;
  let pronounSet;
  let sentence = '';
  let fused = null;

  // Focus: a definite object needs goal focus when the verb has that set.
  const goal = Boolean(obj && obj.definite && v.gf);
  if (goal) {
    focus = 'goal focus (the thing affected is the topic)';
    affix = v.class + '- goal focus, ' + (ASPECT_LABELS[aspect] || aspect);
    pronounSet = pron ? 'fused (actor + topic)' : 'ergative';
    const form = v.gf[aspect] || v.gf.notyet;
    if (pron) {
      fused = aspect === 'completed' ? pron.fusedSingular : pron.fusedSingular;
      sentence = form + ' ' + fused + ' ing ' + nounPhrase(obj);
      rules.push('focus-i', 'pronoun-fused', 'topic-ing');
      markers.push('ing ' + nounPhrase(obj) + ' (topic)', fused + ' = ' + pron.ergative + ' + ya (fused)');
    } else {
      const actor = subject.noun;
      const erg = subject.plural ? 'da' : 'na';
      sentence = form + ' ' + erg + ' ing ' + nounPhrase(obj) + ' ning ' + actor.kp;
      rules.push('focus-i', 'pronoun-ergative', 'topic-ing', 'actor-ning');
      markers.push('ing ' + nounPhrase(obj) + ' (topic)', 'ning ' + actor.kp + ' (non-topic actor)');
    }
    if (obj.number) rules.push('numbers');
    if (parsed.recipient) {
      sentence += ' ' + RECIPIENTS[parsed.recipient];
      rules.push('pronoun-oblique');
      markers.push(RECIPIENTS[parsed.recipient] + ' (oblique recipient)');
    }
  } else {
    focus = 'actor focus (the doer is the topic)';
    affix = v.class + '- actor focus, ' + (ASPECT_LABELS[aspect] || aspect);
    pronounSet = 'absolutive';
    const form = v.af[aspect] || v.af.notyet;
    if (pron) {
      sentence = form + ' ' + pron.absolutive;
      rules.push('focus-um', 'pronoun-absolutive', 'pronoun-second');
      markers.push(pron.absolutive + ' (absolutive, right after the predicate)');
      if (obj) {
        if (parsed.negative && aspect === 'notyet') {
          sentence += ' ' + nounPhrase(obj);
        } else {
          sentence = link(sentence, nounPhrase(obj));
          rules.push('linker');
          if (obj.number) {
            rules.push('numbers');
            markers.push('numbers: ' + nounPhrase(obj) + ' (number + linker)');
          }
          markers.push('linker -ng before ' + nounPhrase(obj));
        }
      }
    } else {
      const actor = subject.noun;
      const agree = subject.plural ? 'la' : 'ya';
      sentence = form + ' ' + agree;
      rules.push('focus-um', 'pronoun-absolutive', 'pronoun-second');
      markers.push(agree + ' (absolutive agreement)');
      if (obj) {
        sentence = link(sentence, nounPhrase(obj));
        rules.push('linker');
        if (obj.number) rules.push('numbers');
      }
      sentence += ' ' + subjectMarker(subject, sentence) + ' ' + actor.kp;
      rules.push('topic-ing');
      markers.push(subjectMarker(subject, sentence) + ' ' + actor.kp + ' (topic)');
    }
    if (parsed.recipient) {
      sentence += ' ' + RECIPIENTS[parsed.recipient];
      rules.push('pronoun-oblique');
    }
  }

  if (parsed.place) {
    sentence += ' king ' + nounPhrase(parsed.place);
    rules.push('place-king');
    markers.push('king ' + nounPhrase(parsed.place) + ' (place)');
  }
  if (parsed.time) {
    sentence += ' ' + TIME_WORDS[parsed.time];
    markers.push(TIME_WORDS[parsed.time] + ' (time)');
  }

  // Negation: the negative comes first, with the pronoun straight after it.
  if (parsed.negative) {
    const neg = aspect === 'notyet' ? 'E' : 'Ali';
    const toks = sentence.split(' ');
    const predicate = toks.shift();
    let rest = toks;
    let after = pron ? (goal ? fused : pron.absolutive) : null;
    // Even with a full noun subject, the pivot is cross-referenced by a clitic.
    if (!after) {
      const at = rest.findIndex(isPronounToken);
      if (at !== -1) after = rest[at];
    }
    // The pronoun already sits after the predicate; move it, do not copy it.
    if (after) {
      const at = rest.lastIndexOf(after);
      if (at !== -1) rest = [...rest.slice(0, at), ...rest.slice(at + 1)];
    }
    sentence = neg + (after ? ' ' + after : '') + ' ' + predicate + (rest.length ? ' ' + rest.join(' ') : '');
    rules.push(aspect === 'completed' ? 'negative-ekan' : 'negative-ali');
    markers.unshift(neg + (after ? ' ' + after : '') + ' (negative first, pronoun after it)');
  }

  // Question: same order, with uari / uaring after the pronoun.
  if (parsed.question && !parsed.wh) {
    const toks = sentence.split(' ');
    if (vowelQuestion) {
      const last = toks.length - 1;
      const before = toks[last];
      toks[last] = changeLastVowel(before);
      sentence = toks.join(' ');
      rules.push('question-same-order', 'question-vowel-change');
      markers.push('no uari/uaring: question marked by vowel change in the last word only (last vowel of the last word u becomes o, i becomes e): ' + before + ' becomes ' + toks[last]);
    } else {
      let at = 1;
      for (let k = 1; k < toks.length; k++) {
        const tok = toks[k];
        if (isPronounToken(tok)) { at = k + 1; break; }
        // A pronoun with the linker: kang = ka + -ng. Unlink it before uaring.
        if (tok.endsWith('ng') && isPronounToken(tok.slice(0, -2))) {
          toks[k] = tok.slice(0, -2);
          at = k + 1;
          break;
        }
      }
      const next = toks[at] || '';
      const marker = next && !isMarkerToken(next) ? QUESTION_MARKER.linked : QUESTION_MARKER.alone;
      toks.splice(at, 0, marker);
      sentence = toks.join(' ');
      rules.push('question-same-order', 'question-marker-uari', 'question-vowel-exception');
      markers.push('question marker ' + marker + (marker === QUESTION_MARKER.linked ? ' before ' + next : '') + '; vowel exception: with uari/uaring the vowel does not change (u or i kept)');
    }
  }

  // Wh question: question word first, then ing + the clause.
  if (parsed.wh) {
    const qw = QUESTION_WORDS[parsed.wh];
    sentence = qw + ' ing ' + sentence;
    rules.push('question-words', 'question-same-order');
    markers.unshift(qw + ' (question word)');
  }

  breakdown.push(
    { part: 'Predicate', value: sentence.split(' ')[0], detail: v.en.base + ', ' + focus + ', ' + aspect },
    { part: 'Affix', value: affix, detail: v.note || 'from the dictionary entry' },
    {
      part: 'Morphology',
      value: (v.root || v.en.base) + ' + ' + v.class,
      detail:
        (ASPECT_LABELS[aspect] || aspect) +
        ' · ' +
        focus +
        (fused && pron ? ' · fused ' + fused + ' = ' + pron.ergative + ' + ya' : ''),
    },
    { part: 'Pronoun set', value: pronounSet, detail: pron ? pron.absolutive + ' / ' + pron.ergative : 'full noun phrase' },
    { part: 'Markers', value: markers.join('; ') || 'none', detail: 'case markers and particles chosen for this sentence' }
  );

  if (v.note) notes.push(v.note);
  if (aspect === 'ongoing' && v.af.ongoing === v.af.notyet) notes.push('The dictionary prints one form for both the ongoing and the not-yet shape of this verb.');
  if (subject.type === 'pronoun' && subject.key === 'we') notes.push('"We" is taken as inclusive: tamu, you and I. The exclusive form kami is not used here.');

  return result(true, 'en-kp', {
    sentence: cap(sentence) + (parsed.question || parsed.wh ? '?' : '.'),
    why: whyBox(parsed.wh ? 'question' : parsed.question ? 'question' : parsed.negative ? 'negative statement' : 'statement', aspect, focus, affix, pronounSet, markers),
    breakdown,
    rules,
    notes,
  });
}

function isPronounToken(t) {
  const s = String(t || '').toLowerCase();
  for (const p of Object.values(PRONOUNS)) {
    if ([p.absolutive, p.ergative, p.fusedSingular, p.fusedPlural].includes(s) || s === 'keya') return true;
  }
  return false;
}

function isMarkerToken(t) {
  return ['ing', 'ding', 'ring', 'ning', 'king', 'kang', 'i', 'karing', 'karela'].includes(String(t || '').toLowerCase());
}

export function translateToKapampangan(text, options) {
  dictLookup = (options && options.lookup) || null;
  try {
    const parsed = parseEnglish(text, options);
    if (parsed.error) return result(false, 'en-kp', { message: parsed.error, rules: ['predicate-first'] });
    return buildKP(parsed, options);
  } finally {
    dictLookup = null;
  }
}

/* Kapampangan -> English ------------------------------------------------ */

const KP_FORMS = (() => {
  const out = {};
  for (const [key, v] of Object.entries(VERBS)) {
    for (const aspect of ['notyet', 'ongoing', 'completed']) {
      if (v.af[aspect]) out[v.af[aspect].toLowerCase()] = { verb: key, focus: 'actor', aspect };
      if (v.gf && v.gf[aspect]) out[v.gf[aspect].toLowerCase()] = { verb: key, focus: 'goal', aspect };
    }
  }
  for (const [form, v] of Object.entries(VERB_VARIANTS)) {
    const key = form.toLowerCase();
    if (!out[key]) out[key] = { verb: v.verb, focus: v.focus, aspect: v.aspect, derived: true };
  }
  return addBareAliases(out);
})();

const KP_NOUN = (() => {
  const out = {};
  for (const n of Object.values(NOUNS)) {
    out[n.kp.toLowerCase()] = n;
    out[n.printed.toLowerCase()] = n;
    for (const alias of n.aliases || []) out[alias.toLowerCase()] = n;
  }
  return addBareAliases(out);
})();

const KP_STATE = (() => {
  const out = {};
  for (const [key, s] of Object.entries(STATES)) out[s.kp.toLowerCase()] = { key, ...s };
  return addBareAliases(out);
})();

const KP_ABS = {};
const KP_ERG = {};
const KP_OBL = {};
const KP_FUSED = {};
for (const [key, p] of Object.entries(PRONOUNS)) {
  KP_ABS[p.absolutive] = { kind: 'absolutive', key, kp: p.absolutive, ...p };
  KP_ERG[p.ergative] = { kind: 'ergative', key, kp: p.ergative, ...p };
  KP_OBL[p.oblique] = { kind: 'oblique', key, kp: p.oblique, ...p };
  KP_FUSED[p.fusedSingular] = { kind: 'fused', key, kp: p.fusedSingular, ...p, pluralTopic: false };
  KP_FUSED[p.fusedPlural] = { kind: 'fused', key, kp: p.fusedPlural, ...p, pluralTopic: true };
}
// kata is the two-person inclusive ("you and I"), used in hortatives.
// It is not a separate row in PRONOUNS, so add it to the reverse map here.
KP_ABS.kata = {
  kind: 'absolutive', key: 'we', kp: 'kata', en: 'we',
  absolutive: 'kata', ergative: 'ta', oblique: 'kekatamu',
  fusedSingular: 'te', fusedPlural: 'to', plural: true,
};
const KP_PRONOUN = addBareAliases({ ...KP_ERG, ...KP_OBL, ...KP_FUSED, ...KP_ABS });
// keya is a common variant spelling of kea.
if (KP_OBL.kea) KP_OBL.keya = { ...KP_OBL.kea, kp: 'keya' };

// ya is third person singular; English uses "he" as the default subject.
if (KP_ABS.ya) KP_ABS.ya.en = 'he';
if (KP_FUSED.ne) KP_FUSED.ne.en = 'he';

const KP_TIME = addBareAliases(Object.fromEntries(Object.entries(TIME_WORDS).map(([en, kp]) => [kp, en])));

function englishVerb(v, aspect, subjectEn) {
  const f = v.en;
  if (aspect === 'completed') return f.past;
  if (aspect === 'notyet') return 'will ' + f.base;
  const plural = /^(they|we|you)$/.test(subjectEn || '');
  const be = subjectEn === 'I' ? 'am' : plural ? 'are' : 'is';
  return be + ' ' + f.ing;
}

const OBJECT_EN = { he: 'him', she: 'her', they: 'them', we: 'us', I: 'me', you: 'you', it: 'it' };

function beFor(subjectEn) {
  const s = String(subjectEn || 'it').toLowerCase();
  if (s === 'i') return 'Am';
  return /^(they|we|you)$/.test(s) ? 'Are' : 'Is';
}

function buildEN(text) {
  const raw = stripEnd(text);
  const toks = raw.split(/\s+/).filter(Boolean);
  if (!toks.length) return result(false, 'kp-en', { message: 'Type a Kapampangan sentence.' });
  // Printed headwords carry accents; lookup ignores them.
  const bare = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  // Negative sentence: the negator is first and the clitic follows it.
  // "Ali ya matibe ing kauali" is read as "matibe ya ing kauali".
  let negative = false;
  if (['ali', 'e'].includes(bare(toks[0]))) {
    negative = true;
    toks.shift();
    if (toks[0] && isPronounToken(bare(toks[0]))) {
      const clitic = toks.shift();
      toks.splice(1, 0, clitic);
    }
  }
  const rules = ['predicate-first'];
  const notes = [];
  const markers = [];
  const question = /\?\s*$/.test(text);
  let i = 0;
  let wh = null;
  const first = bare(toks[0]);
  const WH_ALIAS = { nu: 'nukarin' };
  if (Object.values(QUESTION_WORDS).includes(first) || WH_ALIAS[first]) {
    wh = WH_ALIAS[first] || first;
    i = 1;
    if (toks[i] && bare(toks[i]) === 'ing') i += 1;
  }

  const pred = toks[i] ? bare(toks[i]) : '';
  const form = KP_FORMS[pred];
  const state = KP_STATE[pred];
  const isAti = pred === EXISTENTIAL.there.kp || pred === EXISTENTIAL.there.question || pred === 'atiu';
  const isAla = pred === EXISTENTIAL.none.kp;

  if (!form && !state && !isAti && !isAla && !wh) {
    return result(false, 'kp-en', {
      unknown: [{ word: toks[i] || toks[0], lang: 'kp' }],
      message: 'The first word is not a checked verb form. The dictionary choices are shown below.',
      rules,
    });
  }

  const parts = toks.slice(i + 1);
  let subjectPron = null;
  let ergative = null;
  let fused = null;
  let oblique = null;
  let topicNoun = null;
  let bareNoun = null;
  let actorNoun = null;
  let time = null;
  let placeAdv = null;
  let number = null;
  let hasBa = false;

  const MARKER_WORDS = new Set(['ing', 'ding', 'ring', 'reng', 'i', 'ning', 'nang', 'king', 'keng', 'karing']);
  for (let k = 0; k < parts.length; k++) {
    let t = bare(parts[k]);
    if (t === 'ba' || t === 'bang' || t === QUESTION_MARKER.alone || t === QUESTION_MARKER.linked) { hasBa = true; continue; }
    if (KP_TIME[t]) { time = KP_TIME[t]; continue; }
    // A pronoun can carry the linker: kung = ku + -ng, yang = ya + -ng.
    if (!MARKER_WORDS.has(t) && !KP_PRONOUN[t] && t.endsWith('ng') && KP_PRONOUN[t.slice(0, -2)]) t = t.slice(0, -2);
    // A number can carry the linker: aduang = adua + -ng.
    const numberBase = t.endsWith('ng') ? t.slice(0, -2) : '';
    const numberShape = (value) => String(value).replace(/-/g, '').replace(/(.)\1/g, '$1');
    const numberEn = numberBase ? Object.keys(NUMBERS).find((n) => numberShape(NUMBERS[n]) === numberShape(numberBase)) : '';
    if (numberEn) { number = numberEn; continue; }
    if (['ing', 'ding', 'ring', 'reng', 'i'].includes(t)) {
      const n = KP_NOUN[bare(parts[k + 1])] || dictNoun(parts[k + 1]);
      if (n) { topicNoun = { marker: t, noun: n }; k += 1; }
      continue;
    }
    if (['ning', 'nang'].includes(t)) {
      const n = KP_NOUN[bare(parts[k + 1])] || dictNoun(parts[k + 1]);
      if (n) { actorNoun = { marker: t, noun: n }; k += 1; }
      continue;
    }
    if (['king', 'keng', 'karing'].includes(t)) {
      const n = KP_NOUN[bare(parts[k + 1])] || dictNoun(parts[k + 1]);
      if (n) { oblique = { marker: t, noun: n }; k += 1; }
      continue;
    }
    // Locative adverbs: keni here, keta/karin there, kanita then.
    if (['karin', 'keni', 'keta', 'kanita'].includes(t)) {
      placeAdv = t;
      continue;
    }
    const p = KP_ABS[t] || KP_ERG[t] || KP_FUSED[t] || KP_OBL[t];
    if (p) {
      if (p.kind === 'absolutive') subjectPron = p;
      else if (p.kind === 'ergative') ergative = p;
      else if (p.kind === 'fused') fused = p;
      else oblique = { pronoun: p };
      continue;
    }
    const n = KP_NOUN[t] || dictNoun(t);
    if (n) { bareNoun = n; continue; }
    return result(false, 'kp-en', {
      unknown: [{ word: parts[k], lang: 'kp' }],
      message: 'The word "' + parts[k] + '" is not in the sentence lexicon. The dictionary choices are shown below.',
      rules,
    });
  }

  // Wh + copula/existential: Nukarin ya ing bale? -> Where is the house?
  if (wh && !form && !state && !isAti && !isAla) {
    const whEn = Object.keys(QUESTION_WORDS).find((key) => QUESTION_WORDS[key] === wh) || wh;
    // The token after the question word is the clitic or the topic, not a verb,
    // so the normal loop has not read it. Scan the rest here.
    const rest = toks.slice(i);
    let copPron = null;
    let copNoun = null;
    let copNounBare = false;
    for (let j = 0; j < rest.length; j += 1) {
      const t = bare(rest[j]);
      const p = KP_ABS[t] || KP_ERG[t] || KP_OBL[t];
      if (p) {
        copPron = p;
        continue;
      }
      if (['ing', 'ding', 'ring', 'reng', 'i'].includes(t)) {
        const n = KP_NOUN[bare(rest[j + 1])];
        if (n) {
          copNoun = n;
          copNounBare = false;
          j += 1;
        }
        continue;
      }
      const n = KP_NOUN[t] || dictNoun(t);
      if (n) {
        copNoun = n;
        copNounBare = true;
      }
    }
    const subjEn = copNoun ? 'the ' + copNoun.label : copPron ? copPron.en : 'it';
    if (!copPron) {
      return result(false, 'kp-en', {
        message: 'The referent clitic is required after the question word, e.g. ' + wh + ' ya … (R26).',
        rules,
      });
    }
    const possessive =
      whEn === 'what' && copNoun && copPron && copNounBare
        ? { he: 'his', she: 'her', you: 'your', I: 'my', they: 'their', we: 'our', it: 'its' }[copPron.en] || copPron.en
        : null;
    const sentence = possessive
      ? 'What is ' + possessive + ' ' + copNoun.label + '?'
      : cap(whEn + ' ' + beFor(subjEn).toLowerCase() + ' ' + subjEn + '?');
    return result(true, 'kp-en', {
      sentence,
      why: whyBox('question', 'none', 'copula: the question word is the predicate', 'none', copPron ? 'absolutive' : 'none', markers),
      breakdown: [
        { part: 'Question word', value: wh, detail: whEn },
        copPron ? { part: 'Pronoun', value: copPron.absolutive, detail: 'absolutive set' } : null,
        copNoun ? { part: 'Topic', value: copNoun.kp, detail: 'dictionary entry ' + copNoun.entry } : null,
      ].filter(Boolean),
      rules: ['question-words', 'predicate-first'],
      notes,
    });
  }

  /* Existential -------------------------------------------------------- */
  if (isAti || isAla) {
    const thing = bareNoun || topicNoun && topicNoun.noun;
    const who = subjectPron;
    const neg = isAla;
    const numberWord = number ? ' ' + number : '';
    let sentence;
    const PLACE_EN = { keni: 'here', keta: 'there', karin: 'there', kanita: 'then' };
    const be = time && /yesterday|last/.test(time)
      ? 'was'
      : time && /tomorrow|next/.test(time)
        ? 'will be'
        : beFor(who ? who.en : 'it').toLowerCase();
    if (who && placeAdv && !thing && !oblique) {
      sentence = cap(who.en + ' ' + be + (neg ? ' not' : '') + ' ' + PLACE_EN[placeAdv] + (time ? ' ' + time : '') + '.');
      rules.push('existential-ati', 'place-king');
    } else if (who && !thing && !oblique && pred !== EXISTENTIAL.there.question) {
      sentence = cap(who.en + ' ' + be + (neg ? ' not' : '') + ' present' + (time ? ' ' + time : '') + '.');
      rules.push('existential-ati');
    } else if (who && oblique && oblique.noun && !thing) {
      sentence = cap(who.en + ' ' + (who.en === 'I' ? 'am' : /^(they|we|you)$/.test(who.en) ? 'are' : 'is') + ' in the ' + oblique.noun.label + '.');
      rules.push('existential-ati', 'pronoun-absolutive', 'place-king');
    } else if (who) {
      sentence = cap(who.en + ' ' + (neg ? 'have no' : 'have') + numberWord + (thing ? ' ' + thing.label : '') + '.');
      rules.push('existential-ati', 'pronoun-absolutive', 'possession-predicate');
    } else {
      sentence = cap((neg ? 'There is no ' : 'There is ') + numberWord + (thing ? thing.label : 'something') + (oblique && oblique.noun ? ' in the ' + oblique.noun.label : '') + '.');
      rules.push('existential-ati');
    }
    if (hasBa || question) {
      if (who && oblique && oblique.noun && !thing) {
        sentence = cap(beFor(who.en) + ' ' + who.en + ' in the ' + oblique.noun.label + '?');
      } else if (who) {
        sentence = cap('Do ' + who.en + ' have' + numberWord + (thing ? ' ' + thing.label : '') + '?');
      } else {
        sentence = cap('Is there' + numberWord + (thing ? ' ' + thing.label : 'something') + (oblique && oblique.noun ? ' in the ' + oblique.noun.label : '') + '?');
      }
      rules.push('question-same-order');
    }
    return result(true, 'kp-en', {
      sentence,
      why: whyBox(hasBa || question ? 'question' : neg ? 'negative statement' : 'statement', 'none', neg ? 'existential: there is none' : 'existential: there is', 'none', who ? 'absolutive' : 'none', markers),
      breakdown: [
        { part: 'Predicate', value: pred, detail: neg ? 'there is none' : 'there is / to have' },
        who ? { part: 'Pronoun', value: who.absolutive, detail: 'absolutive set' } : null,
        thing ? { part: 'Thing', value: thing.kp, detail: 'dictionary entry ' + thing.entry } : null,
      ].filter(Boolean),
      rules,
      notes,
    });
  }

  /* State predicate ---------------------------------------------------- */
  if (state) {
    const who = ergative || subjectPron;
    const thing = (topicNoun && topicNoun.noun) || bareNoun;
    // R26: the pivot phrase is doubled by a clitic; it is never dropped.
    if (thing && !who) {
      return result(false, 'kp-en', {
        message: 'The referent clitic is required: for example, matibe ya ing kauali, not matibe ing kauali (R26).',
        rules,
      });
    }
    // With only "ya" and no noun, a state predicate reads as "it" (things are
    // the usual referent); a full topic noun wins over the agreeing clitic.
    const subjEn = thing ? 'the ' + thing.label : who && who.kp !== 'ya' ? who.en : 'it';
    const ask = hasBa || question;
    const copula = state.be
      ? ask
        ? beFor(subjEn) + ' ' + subjEn + (negative ? ' not' : '')
        : negative
          ? subjEn + ' ' + beFor(subjEn).toLowerCase() + ' not'
          : subjEn + ' ' + beFor(subjEn).toLowerCase()
      : negative
        ? subjEn + ' does not'
        : subjEn;
    const placeEn = oblique && oblique.noun ? ' in the ' + oblique.noun.label : '';
    const sentence = cap(copula + ' ' + state.en + placeEn + (ask ? '?' : '.'));
    void number;
    rules.push('predicate-first', 'pronoun-ergative');
    if (ask) rules.push('question-same-order');
    return result(true, 'kp-en', {
      sentence,
      why: whyBox(ask ? 'question' : 'statement', 'state (no aspect)', 'the experiencer is the actor', 'none (state)', 'ergative', thing ? ['ing ' + thing.kp] : []),
      breakdown: [
        { part: 'Predicate', value: pred, detail: state.en + ', state, no aspect' },
        { part: 'Pronoun', value: who ? who.ergative : '', detail: 'ergative set' },
        thing ? { part: 'Thing', value: 'ing ' + thing.kp, detail: 'dictionary entry ' + thing.entry } : null,
      ].filter(Boolean),
      rules,
      notes,
    });
  }

  /* Verb --------------------------------------------------------------- */
  const v = VERBS[form.verb];
  const aspect = form.aspect;
  const focus = form.focus;
  let sentence = '';
  let subjectEn = '';
  let objectEn = '';

  if (focus === 'goal') {
    const topic = topicNoun && topicNoun.noun;
    const actor = fused || ergative;
    const actorEn = actor ? actor.en : actorNoun ? 'the ' + actorNoun.noun.label : '';
    const topicEn = topic ? 'the ' + topic.label : subjectPron ? (OBJECT_EN[subjectPron.en] || subjectPron.en) : fused && fused.pluralTopic ? 'them' : 'it';
    const recipient = oblique && oblique.pronoun ? RECIPIENT_EN[oblique.pronoun.oblique] || '' : oblique && oblique.noun ? 'the ' + oblique.noun.label : '';
    if (actorEn) {
      sentence = cap(actorEn + ' ' + englishVerb(v, aspect, actorEn) + (recipient ? ' ' + recipient : '') + ' ' + topicEn + '.');
    } else {
      sentence = cap(topicEn + ' ' + (aspect === 'completed' ? 'was' : 'will be') + ' ' + v.en.pp + (recipient ? ' to ' + recipient : '') + '.');
      notes.push('No actor is printed, so the English uses a passive sentence.');
    }
    objectEn = topicEn;
    rules.push('focus-i', 'topic-ing', 'pronoun-fused');
    if (actorNoun) rules.push('actor-ning');
    if (recipient) rules.push('pronoun-oblique');
    markers.push('ing ' + (topic ? topic.kp : '') + ' (topic)');
    if (fused) markers.push(fused.kp + ' (fused actor + topic)');
    if (actorNoun) markers.push('ning ' + actorNoun.noun.kp + ' (actor)');
    subjectEn = actorEn;
  } else {
    const subj = subjectPron || (topicNoun && topicNoun.noun);
    // Prefer the full topic phrase when it is printed; the clitic only agrees with it.
    subjectEn = topicNoun ? 'the ' + topicNoun.noun.label : subjectPron ? subjectPron.en : fused ? fused.en : '';
    objectEn = bareNoun ? (v.en.base === 'go' ? 'to ' + bareNoun.label : bareNoun.label) : '';
    const placePrep = v.prep || (v.en.base === 'go' ? 'to the' : v.en.base === 'arrive' ? 'at the' : 'in the');
    let verbEn = englishVerb(v, aspect, subjectEn);
    let placeEn = '';
    if (placeAdv) {
      placeEn = placeAdv === 'keni' ? 'here' : 'there';
      if (v.en.base === 'go') {
        verbEn =
          placeAdv === 'keni'
            ? aspect === 'completed' ? 'came' : aspect === 'ongoing' ? 'is coming' : 'will come'
            : aspect === 'completed' ? 'went' : aspect === 'ongoing' ? 'is going' : 'will go';
      }
    }
    if (subjectPron && subjectPron.en === 'you' && aspect === 'notyet' && placeAdv) {
      // Ume ka keni: a command, not a future statement.
      sentence = cap((placeAdv === 'keni' ? 'Come here' : 'Go there') + '.');
      rules.push('imperative');
    } else {
      sentence = cap(subjectEn + ' ' + verbEn + (objectEn ? ' ' + objectEn : '') + (oblique && oblique.noun ? ' ' + placePrep + ' ' + oblique.noun.label : '') + (placeEn ? ' ' + placeEn : '') + '.');
    }
    rules.push('focus-um', 'pronoun-absolutive');
    if (fused && !topicNoun) notes.push('The fused clitic ' + fused.kp + ' carries actor and topic; the actor can be he, she or it. English shows he.');
    if (bareNoun) rules.push('linker');
    if (oblique && oblique.noun) rules.push('place-king');
    if (subjectPron) markers.push(subjectPron.absolutive + ' (absolutive)');
    if (topicNoun) markers.push(topicNoun.marker + ' ' + topicNoun.noun.kp + ' (topic)');
  }

  if ((hasBa || question) && !wh) {
    let aux;
    let base;
    if (aspect === 'ongoing') {
      aux = beFor(subjectEn);
      base = v.en.ing;
    } else if (aspect === 'completed') {
      aux = 'Did';
      base = v.en.base;
    } else {
      aux = 'Will';
      base = v.en.base;
    }
    sentence = cap(aux + ' ' + subjectEn + (negative ? ' not' : '') + ' ' + base + (objectEn ? ' ' + objectEn : '') + '?');
    rules.push('question-same-order');
  }
  if (negative && !hasBa && !question && !wh) {
    const obj = objectEn ? ' ' + objectEn : '';
    if (aspect === 'ongoing') {
      sentence = cap(subjectEn + ' ' + beFor(subjectEn).toLowerCase() + ' not ' + v.en.ing + obj + '.');
      rules.push('negative-ali');
    } else if (aspect === 'completed') {
      sentence = cap(subjectEn + ' did not ' + v.en.base + obj + '.');
      rules.push('negative-ekan');
    } else {
      sentence = cap(subjectEn + ' will not ' + v.en.base + obj + '.');
      rules.push('negative-ali');
    }
  }

  if (subjectPron && subjectPron.kp === 'kata') {
    notes.push('"kata" is inclusive and means exactly two people: you and I.');
  }
  if (subjectPron && subjectPron.kp === 'ya' && !topicNoun) {
    notes.push('"ya" is third person singular. Kapampangan pronouns mark no gender: he or she as subject, him or her as object (also "it" for things).');
  }
  if (wh) {
    sentence = cap(wh + ' ' + (subjectEn || 'it') + ' ' + englishVerb(v, aspect, subjectEn) + (objectEn ? ' ' + objectEn : '') + '?');
    rules.push('question-words');
  }
  if (time) sentence = sentence.replace(/\.$/, '') + ' ' + time + '.';

  return result(true, 'kp-en', {
    sentence,
    why: whyBox(hasBa || question || wh ? 'question' : 'statement', aspect, focus === 'goal' ? 'goal focus (the thing affected is the topic)' : 'actor focus (the doer is the topic)', v.class + '- ' + focus + ' focus, ' + (ASPECT_LABELS[aspect] || aspect), focus === 'goal' ? (fused ? 'fused (actor + topic)' : 'ergative') : 'absolutive', markers),
    breakdown: [
      { part: 'Predicate', value: pred, detail: v.en.base + ', ' + focus + ' focus, ' + aspect },
      { part: 'Affix', value: v.class + '-', detail: v.note || 'from the dictionary entry' },
      { part: 'Pronoun set', value: focus === 'goal' ? (fused ? 'fused' : 'ergative') : 'absolutive', detail: subjectEn ? 'subject: ' + subjectEn : '' },
      { part: 'Markers', value: markers.join('; ') || 'none', detail: 'case markers found in the sentence' },
    ],
    rules,
    notes,
  });
}

export function translateToEnglish(text, options) {
  dictLookup = (options && options.lookup) || null;
  try {
    return buildEN(text);
  } finally {
    dictLookup = null;
  }
}

export function detectDirection(text) {
  const ws = words(text);
  if (!ws.length) return 'en-kp';

  const kpMarkers = new Set([
    'ing', 'ding', 'ring', 'ning', 'king', 'kang', 'karing', 'la', 'ya', 'ku', 'mu',
    'na', 'ne', 'ke', 'ta', 'tamu', 'kata', 'kami', 'kayu', 'ila', 'atiu', 'ati',
    'atin', 'ala', 'e', 'ali', 'lang', 'yang', 'kung', 'kea', 'keya', 'me',
  ]);
  const enMarkers = new Set([
    'the', 'a', 'an', 'there', 'do', 'does', 'did', 'will', 'is', 'are', 'was',
    'were', 'i', 'you', 'he', 'she', 'they', 'we', 'my', 'your', 'his', 'her',
    'their', 'this', 'that', 'to', 'of', 'and', 'not',
  ]);

  let kp = 0;
  let en = 0;
  for (const w of ws) {
    if (kpMarkers.has(w)) kp += 1;
    if (enMarkers.has(w)) en += 1;
  }
  if (KP_FORMS[ws[0]] || KP_STATE[ws[0]]) kp += 2;
  if (ENGLISH_PRONOUNS[ws[0]]) en += 2;

  return kp > en ? 'kp-en' : 'en-kp';
}

export function translateSentence(text, dir, options) {
  const direction = dir || detectDirection(text);
  const res =
    direction === 'kp-en'
      ? translateToEnglish(text, options)
      : translateToKapampangan(text, options);
  return { ...res, direction };
}
