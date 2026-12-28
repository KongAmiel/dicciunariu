// Dictionary data loading and search.
// Every entry is its own line of the printed dictionary. The app never merges
// entries by word: one Kapampangan word can have several different meanings,
// and each one is a separate entry with its own page.
const BASE = import.meta.env.BASE_URL || '/';

export function url(p) {
  return BASE + p.replace(/^\/+/, '');
}

export const norm = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const state = {
  index: null,
  headwords: [],
  groups: new Map(), // normalized word -> { nw, slug, w, hws }
  byLetter: new Map(), // letter -> entries array (full records, original order)
  loaded: new Set(),
  defIndex: [], // { hw, defs, nd }
  defsLoaded: 0,
  ready: false,
  allLoaded: false,
  listeners: new Set(),
};

const hwByKey = new Map(); // ord -> headword record
const hwByNorm = new Map(); // normalized word -> [headword records]
const hwByAlt = new Map(); // normalized corrected spelling -> [headword records]
const hwByK = new Map(); // normalized K spelling -> [headword records]
const hwByLoose = new Map(); // old-spelling variant key -> [headword records]
export const entryByOrd = new Map();
const groupBySlug = new Map(); // slug -> group, for /word/<slug>

const ORDER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// Collapse common old-spelling differences: c/q/k, u/o and i/e. These are
// only tried when no exact headword or K spelling exists.
function looseKey(value) {
  return norm(String(value || ''))
    .replace(/qu(?=[ei])/g, 'k')
    .replace(/[cqk]/g, 'k')
    .replace(/[uo]/g, 'o')
    .replace(/[ie]/g, 'e');
}

function addHeadword(hw) {
  hwByKey.set(String(hw.ord), hw);
  const n = hw.nw;
  if (!hwByNorm.has(n)) hwByNorm.set(n, []);
  hwByNorm.get(n).push(hw);
  if (hw.nk) {
    if (!hwByK.has(hw.nk)) hwByK.set(hw.nk, []);
    hwByK.get(hw.nk).push(hw);
  }
  for (const form of new Set([looseKey(hw.w), hw.k ? looseKey(hw.k) : ''])) {
    if (!form) continue;
    if (!hwByLoose.has(form)) hwByLoose.set(form, []);
    hwByLoose.get(form).push(hw);
  }
}

// The spelling shown on top: K for a native word, Samson for a Spanish loan.
// The reader can switch to the printed spelling; the choice is saved locally.
const SPELLING_KEY = 'dicciunariu.spelling.v1';
let spellingMode = 'k';
try {
  if (typeof localStorage !== 'undefined' && localStorage.getItem(SPELLING_KEY) === 'original') {
    spellingMode = 'original';
  }
} catch {}

export function spelling() {
  return spellingMode;
}

export function setSpelling(mode) {
  spellingMode = mode === 'original' ? 'original' : 'k';
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(SPELLING_KEY, spellingMode);
  } catch {}
}

export function topWord(hw) {
  if (!hw) return '';
  if (spellingMode === 'original') return hw.w;
  if (hw.loan) {
    const k = hw.k || '';
    // A loanword keeps its printed spelling, unless K only adds diacritics
    // to the same letters (e.g. animal -> animál).
    if (k && norm(k) === norm(hw.w)) return k;
    return hw.w;
  }
  return hw.k || hw.w;
}

// The other spelling, or '' when both spellings are the same word.
export function altHeadword(hw) {
  if (!hw) return '';
  const top = topWord(hw);
  const other = norm(top) === norm(hw.w) ? hw.k : hw.w;
  if (!other || norm(other) === norm(top)) return '';
  return other;
}

// Keys are the printed entry number (ord), so each entry saves on its own.
export function headwordByKey(key) {
  return hwByKey.get(String(key)) || null;
}

export function headwordByOrd(ord) {
  return hwByKey.get(String(ord)) || null;
}

// One page per exact headword: entries with the same K spelling (accents
// included) stay together, while different accents are separate headwords
// even when the printed spelling is the same (e.g. tákal vs takál).
export function slugFor(word) {
  return norm(String(word || '').trim())
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function groupKey(hw) {
  return String((hw && (hw.k || hw.w)) || '').normalize('NFC').toLowerCase();
}

function groupFor(hw, word) {
  const key = groupKey(hw);
  let g = state.groups.get(key);
  if (!g) {
    let slug = slugFor(word) || 'word';
    if (groupBySlug.has(slug)) {
      let n = 2;
      while (groupBySlug.has(slug + '-' + n)) n++;
      slug = slug + '-' + n;
    }
    g = { key, nw: hw.nw, slug, w: word, hws: [] };
    state.groups.set(key, g);
    groupBySlug.set(slug, g);
  }
  hw.slug = g.slug;
  g.hws.push(hw);
  return g;
}

export function wordGroup(slug) {
  if (!slug) return null;
  return groupBySlug.get(String(slug).toLowerCase()) || null;
}

export function groupOf(hw) {
  return (hw && state.groups.get(groupKey(hw))) || null;
}

export function findHeadwords(word) {
  const n = norm(word.trim());
  const base = hwByNorm.get(n) || [];
  const corrected = hwByAlt.get(n) || [];
  const k = hwByK.get(n) || [];
  if (!corrected.length && !k.length) return base;
  return [...new Set([...base, ...corrected, ...k])];
}

// Lookup for old-spelling text: exact headword or K spelling first, then a
// conservative set of spelling variants. Returns no match instead of guessing.
export function findHeadwordsLoose(word) {
  const raw = String(word || '').trim();
  if (!raw) return { matches: [], byVariant: false };
  const exact = [...new Set(findHeadwords(raw))].sort((a, b) => a.ord - b.ord);
  if (exact.length) return { matches: exact, byVariant: false };
  const hits = hwByLoose.get(looseKey(raw)) || [];
  const seen = new Set();
  const matches = [];
  for (const hw of hits) {
    if (seen.has(hw)) continue;
    seen.add(hw);
    matches.push(hw);
  }
  matches.sort((a, b) => a.ord - b.ord);
  return { matches, byVariant: matches.length > 0 };
}

// New headwords added through the admin. A word_edits row with is_addition
// becomes a normal entry: searchable, browsable and with its own word page.
const addedEditKeys = new Set();
let addedCount = 0;

function addEntryFromEdit(key, ed) {
  if (!state.index) return false;
  const letter = String(ed.letter || "").toUpperCase();
  const word = String(ed.headword || ed.headword_orig || "").trim();
  const defs = (Array.isArray(ed.definitions) ? ed.definitions : []).map(String).filter((d) => d.trim());
  if (!/^[A-Z]$/.test(letter) || !word || !defs.length) return false;

  if (!state.byLetter.has(letter)) state.byLetter.set(letter, []);
  const arr = state.byLetter.get(letter);
  const ord = -(++addedCount);
  const entry = {
    ord,
    pg: 0,
    w: word,
    p: String(ed.pronunciation || ""),
    pos: String(ed.pos || ""),
    d: defs,
    definition_raw: [],
    s: "",
    added: true,
    editKey: key,
  };
  const hw = {
    w: word,
    k: word,
    loan: false,
    l: letter,
    i: arr.length,
    pos: entry.pos,
    ord,
    nw: norm(word),
    nk: norm(word),
    added: true,
    editKey: key,
  };

  arr.push(entry);
  groupFor(hw, word);
  state.headwords.push(hw);
  addHeadword(hw);
  entryByOrd.set(String(ord), entry);
  state.defIndex.push({ hw, defs: entry.d, nd: entry.d.map(norm) });

  let item = state.index.letters.find((x) => x.letter === letter);
  if (!item) {
    item = { letter, count: 0 };
    state.index.letters.push(item);
    state.index.letters.sort((a, b) => ORDER.indexOf(a.letter) - ORDER.indexOf(b.letter));
  }
  item.count += 1;
  state.index.total += 1;
  state.loaded.add(letter);
  addedEditKeys.add(key);
  return true;
}

// Apply the admin's corrections: a corrected headword is findable by both the
// 2018 spelling and the new one, and corrected definitions join English search.
export function applyEditSpellings(editMap) {
  hwByAlt.clear();
  for (const hw of state.headwords) {
    const key = hw.editKey || hw.l + '|' + hw.w.toLowerCase();
    const ed = editMap ? editMap.get(key) : null;
    const alt = ed && ed.headword ? norm(String(ed.headword).trim()) : '';
    hw.alt = alt;
    if (!alt) continue;
    if (!hwByAlt.has(alt)) hwByAlt.set(alt, []);
    hwByAlt.get(alt).push(hw);
  }
  for (const rec of state.defIndex) {
    const hw = rec.hw;
    const key = hw.editKey || hw.l + '|' + hw.w.toLowerCase();
    const ed = editMap ? editMap.get(key) : null;
    if (ed && Array.isArray(ed.definitions) && ed.definitions.length) {
      rec.nd = ed.definitions.map(norm);
    }
  }
  if (editMap) {
    for (const [key, ed] of editMap) {
      if (ed && ed.is_addition === true && !addedEditKeys.has(key)) addEntryFromEdit(key, ed);
    }
  }
  emit();
}

function build(rows) {
  const counts = new Map();
  for (const t of rows) {
    if (!Array.isArray(t)) continue;
    const [ord, letter, page, word, pron, pos, defs, see] = t;
    const kWord = t[10] ? String(t[10]) : '';
    // Loanwords keep their printed spelling. Besides the data's Spanish-loan
    // flag, entries whose definition opens with an origin tag — e.g.
    // "(Ital./Sp.)", "(Ital.)", "(Eng.)", "(Mex.)", "(Tagalog word.)" — are
    // loans too (Cappuccino must stay Cappuccino, not Kappuksínu).
    const defsText = (Array.isArray(defs) ? defs.join(' ') : String(defs || '')).trim();
    const taggedLoan = /^\(\s*(?:fr\.\s*)?(?:Sp|Span|Spanish|Ital|Italian|Eng|English|Fr|French|Mex|Mexican|Chin|Chinese|Jap|Japanese|Ger|German|Latin|Arabic|Sanskrit|Malay|Amer|American|Port|Portuguese|Dutch|Greek|Hebrew|Tag|Tagalog|Fil|Filipino)\b/i.test(defsText);
    const loan = t[11] === 'loan' || taggedLoan;
    const l = String(letter || '').toUpperCase();
    const e = {
      ord: Number(ord),
      pg: Number(page) || 0,
      w: String(word || ''),
      p: String(pron || ''),
      pos: String(pos || ''),
      d: Array.isArray(defs) ? defs : [],
      // The printed 2011 text before the K conversion of the definitions.
      definition_raw: Array.isArray(t[12]) ? t[12] : [],
      s: String(see || ''),
      // Additions by the owner carry a marker; the printed 2011 text has none.
      added: t[13] ? String(t[13]) : '',
    };
    if (!e.w || !l) continue;
    if (!state.byLetter.has(l)) state.byLetter.set(l, []);
    const arr = state.byLetter.get(l);
    const hw = {
      w: e.w,
      k: kWord,
      loan,
      l,
      i: arr.length,
      pos: e.pos,
      ord: e.ord,
      nw: norm(e.w),
      nk: kWord ? norm(kWord) : '',
      added: Boolean(e.added),
    };
    groupFor(hw, e.w);
    arr.push(e);
    entryByOrd.set(String(e.ord), e);
    state.headwords.push(hw);
    addHeadword(hw);
    state.defIndex.push({ hw, defs: e.d, nd: e.d.map(norm) });
    counts.set(l, (counts.get(l) || 0) + 1);
  }
  const letters = [];
  for (const letter of ORDER) {
    const n = counts.get(letter) || 0;
    if (n) letters.push({ letter, count: n });
  }
  let total = 0;
  for (const { count } of letters) total += count;
  state.index = { total, letters };
  state.loaded = new Set(letters.map((x) => x.letter));
  state.defsLoaded = letters.length;
  state.allLoaded = true;
}

export async function loadIndex() {
  if (state.ready) return state;
  // No force-cache: a new data file must replace the old one on the next visit.
  // Offline use comes from the service worker cache, not from this call.
  const rows = await fetch(url('data/kapampangan-runtime.json')).then((r) => {
    if (!r.ok) throw new Error('kapampangan ' + r.status);
    return r.json();
  });
  build(rows);
  state.ready = true;
  emit();
  return state;
}

function emit() {
  for (const fn of state.listeners) fn();
}

export function onChange(fn) {
  state.listeners.add(fn);
  return () => state.listeners.delete(fn);
}

export async function loadLetter(letter) {
  if (!state.ready) await loadIndex();
  return state.byLetter.get(letter) || [];
}

export async function preloadAll() {
  // The whole dictionary arrives in one file, so there is nothing left to load.
  return;
}

// --- search ---------------------------------------------------------------

export function searchHeadwords(query, limit = 40) {
  const nq = norm(query.trim());
  if (!nq) return [];
  const exact = [];
  const starts = [];
  const inside = [];
  for (const hw of state.headwords) {
    const forms = [hw.nw, hw.alt || '', hw.nk || ''].filter(Boolean);
    let rank;
    if (forms.some((f) => f === nq)) rank = 0;
    else if (forms.some((f) => f.startsWith(nq))) rank = 1;
    else if (forms.some((f) => wholeWordIndex(f, nq) !== -1)) rank = 2;
    else continue;
    const row = { hw, rank };
    if (rank === 0) exact.push(row);
    else if (rank === 1) starts.push(row);
    else inside.push(row);
  }
  // Same word, same order as the printed dictionary (by entry number).
  const cmp = (a, b) =>
    a.hw.w.length - b.hw.w.length || a.hw.w.localeCompare(b.hw.w) || a.hw.ord - b.hw.ord;
  exact.sort(cmp);
  starts.sort(cmp);
  inside.sort(cmp);
  return exact.concat(starts, inside).slice(0, limit);
}

export function countHeadwordMatches(query) {
  const nq = norm(query.trim());
  if (!nq) return 0;
  let n = 0;
  for (const hw of state.headwords)
    if (hw.nw.includes(nq) || (hw.alt && hw.alt.includes(nq)) || (hw.nk && hw.nk.includes(nq))) n++;
  return n;
}

// A hit must be a whole word. A hyphen is a boundary, so "eating" matches
// "eating-house". Letters and digits next to the hit mean it is inside a
// longer spelling, so that hit is skipped.
const isWordChar = (c) => /[a-z0-9]/.test(c);
export function wholeWordIndex(text, term, from = 0) {
  let pos = text.indexOf(term, from);
  while (pos !== -1) {
    const before = pos > 0 ? text[pos - 1] : '';
    const after = pos + term.length < text.length ? text[pos + term.length] : '';
    if (!isWordChar(before) && !isWordChar(after)) return pos;
    pos = text.indexOf(term, pos + 1);
  }
  return -1;
}

export function searchDefinitions(query, limit = 40) {
  const nq = norm(query.trim());
  if (nq.length < 2) return [];
  const out = [];
  for (const rec of state.defIndex) {
    let best = -1;
    let bestDef = -1;
    for (let i = 0; i < rec.nd.length; i++) {
      const p = wholeWordIndex(rec.nd[i], nq);
      if (p === -1) continue;
      if (best === -1 || p < best) {
        best = p;
        bestDef = i;
      }
      if (p === 0) break;
    }
    if (best === -1) continue;
    out.push({ hw: rec.hw, defIndex: bestDef, pos: best, normDef: rec.nd[bestDef] });
  }
  // Prefer matches at the start of a definition, then shorter headwords.
  out.sort((a, b) => a.pos - b.pos || a.hw.w.length - b.hw.w.length || a.hw.ord - b.hw.ord);
  return out.slice(0, limit);
}

export function countDefinitionMatches(query) {
  const nq = norm(query.trim());
  if (nq.length < 2) return 0;
  let n = 0;
  for (const rec of state.defIndex) {
    for (const nd of rec.nd) if (wholeWordIndex(nd, nq) !== -1) { n++; break; }
  }
  return n;
}

// One pass for both the visible definition matches and the total count.
export function searchDefinitionsWithCount(query, limit = 40) {
  const nq = norm(query.trim());
  if (nq.length < 2) return { matches: [], total: 0 };
  const out = [];
  let total = 0;
  for (const rec of state.defIndex) {
    let best = -1;
    let bestDef = -1;
    for (let i = 0; i < rec.nd.length; i++) {
      const p = wholeWordIndex(rec.nd[i], nq);
      if (p === -1) continue;
      if (best === -1 || p < best) {
        best = p;
        bestDef = i;
      }
      if (p === 0) break;
    }
    if (best === -1) continue;
    total += 1;
    out.push({ hw: rec.hw, defIndex: bestDef, pos: best, normDef: rec.nd[bestDef] });
  }
  out.sort((a, b) => a.pos - b.pos || a.hw.w.length - b.hw.w.length || a.hw.ord - b.hw.ord);
  return { matches: out.slice(0, limit), total };
}

// Map a normalized match position back to the original accented text.
export function snippet(original, normPos, normLen, width = 72) {
  const map = [];
  for (let i = 0; i < original.length; i++) {
    const n = norm(original[i]);
    for (let k = 0; k < n.length; k++) map.push(i);
  }
  let start = map[normPos] ?? 0;
  let end = (map[normPos + normLen - 1] ?? start) + 1;
  if (end <= start) end = Math.min(original.length, start + normLen);
  let a = Math.max(0, start - width);
  let b = Math.min(original.length, end + width);
  const space = (c) => c === ' ' || c === '\n';
  while (a > 0 && !space(original[a - 1])) a--;
  while (b < original.length && !space(original[b])) b++;
  const before = (a > 0 ? '…' : '') + original.slice(a, start);
  const hit = original.slice(start, end);
  const after = original.slice(end, b) + (b < original.length ? '…' : '');
  return { before, hit, after };
}
