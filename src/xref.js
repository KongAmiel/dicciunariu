// Finds the cross-reference words inside a printed definition: the words
// after "See", "Cf.", "Syn.", "variant of", "var." and "corrupted form of".
// The text is never changed. This module only reports character positions.
//
// No imports: the browser views and the offline report script share it.

const WORD = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’\-][A-Za-zÀ-ÖØ-öø-ÿ]+)*/g;

const TRIGGERS = [
  { re: /\bSee also\b/g, mode: 'comma' },
  { re: /\bSee\b(?! also)/g, mode: 'comma' },
  { re: /\bSyns?\./g, mode: 'list' },
  { re: /\bCf\./g, mode: 'one' },
  { re: /\bvariant of\b/gi, mode: 'one' },
  { re: /\bvar\./gi, mode: 'one' },
  { re: /\bcorrupted form of\b/gi, mode: 'one' },
];

// One word that starts at or just after `from`, and no later than one space.
function wordAt(text, from) {
  WORD.lastIndex = from;
  const m = WORD.exec(text);
  if (!m) return null;
  if (m.index > from + 3) return null;
  return { start: m.index, end: m.index + m[0].length, word: m[0] };
}

// The first word and every following word separated by a comma:
// "See poeta, poema, Dulubasa" links all three.
function wordsInCommaList(text, from) {
  const out = [];
  const first = wordAt(text, from);
  if (!first) return out;
  out.push(first);
  let at = first.end;
  for (;;) {
    const m = /^\s*,\s*/.exec(text.slice(at));
    if (!m) break;
    const next = wordAt(text, at + m[0].length);
    if (!next) break;
    out.push(next);
    at = next.end;
  }
  return out;
}

// The words of a "Syn." list, up to the end of the sentence.
function wordsInList(text, from) {
  const rest = text.slice(from, from + 200);
  const stop = rest.search(/[.|]|\n/);
  const region = stop === -1 ? rest : rest.slice(0, stop);
  const out = [];
  WORD.lastIndex = 0;
  let m;
  while ((m = WORD.exec(region))) {
    if (m[0].length < 1) continue;
    out.push({ start: from + m.index, end: from + m.index + m[0].length, word: m[0] });
  }
  return out;
}

// Every candidate target, in text order. Overlapping hits are dropped.
export function candidates(text) {
  const src = String(text || '');
  const found = [];
  for (const { re, mode } of TRIGGERS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(src))) {
      const from = m.index + m[0].length;
      if (mode === 'one') {
        const w = wordAt(src, from);
        if (w) found.push({ ...w, kind: 'pointer' });
      } else if (mode === 'comma') {
        for (const w of wordsInCommaList(src, from)) found.push({ ...w, kind: 'list' });
      } else {
        for (const w of wordsInList(src, from)) found.push({ ...w, kind: 'list' });
      }
      if (m[0].length === 0) re.lastIndex += 1;
    }
  }
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const out = [];
  let last = -1;
  for (const f of found) {
    if (f.start < last) continue;
    out.push(f);
    last = f.end;
  }
  return out;
}

// Split one definition into runs that keep every character, in order.
// resolve(word) returns a headword record or null. A run with a headword is a
// link; every other run is plain text.
export function segments(text, resolve) {
  const src = String(text || '');
  const out = [];
  let at = 0;
  for (const c of candidates(src)) {
    const hw = resolve ? resolve(c.word) : null;
    if (!hw) continue;
    if (c.start > at) out.push({ text: src.slice(at, c.start), hw: null });
    out.push({ text: src.slice(c.start, c.end), hw });
    at = c.end;
  }
  if (at < src.length) out.push({ text: src.slice(at), hw: null });
  if (!out.length) out.push({ text: src, hw: null });
  return out;
}
