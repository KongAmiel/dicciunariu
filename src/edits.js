// Word corrections and word images, read from Supabase and cached in memory.
// The dictionary data itself never depends on this: if Supabase is empty or
// unreachable, every exported getter returns "nothing" and the app shows the
// built-in 2018 entries.
import * as sb from './supabase.js';
import { applyEditSpellings, topWord } from './data.js';
import { isNative } from './native.js';

const CACHE_KEY = 'dic.edits.v1';
const TTL = 5 * 60 * 1000;

// The Android app keeps the last corrections on the device, so they survive a
// restart and show while there is no network. The web page keeps them for the
// tab only, as before.
const store = {
  get() {
    try {
      return (isNative ? localStorage : sessionStorage).getItem(CACHE_KEY);
    } catch {
      return null;
    }
  },
  set(value) {
    try {
      (isNative ? localStorage : sessionStorage).setItem(CACHE_KEY, value);
    } catch {}
  },
  remove() {
    try {
      (isNative ? localStorage : sessionStorage).removeItem(CACHE_KEY);
    } catch {}
  },
};

export const editsState = {
  edits: new Map(),
  images: new Map(),
  loaded: false,
  loading: null,
  error: null,
};

export function wordKey(letter, word) {
  return letter + '|' + String(word).toLowerCase();
}

// The edit row key for a headword. Owner-added words keep the key they were
// created with even if the headword is later corrected, so editing an addition
// updates the same row instead of creating a duplicate under a new key.
export function editKeyFor(hw, entry) {
  if (hw && hw.editKey) return hw.editKey;
  if (entry && entry.editKey) return entry.editKey;
  const letter = (hw && hw.l) || (entry && entry.letter) || '';
  const word = (hw && hw.w) || (entry && entry.w) || '';
  return letter && word ? wordKey(letter, word) : '';
}

export function editFor(key) {
  return editsState.edits.get(key) || null;
}

export function imagesFor(key) {
  return editsState.images.get(key) || [];
}

export function imageUrl(path) {
  return sb.publicUrl('word-images', path);
}

function normText(value) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}

// True only when a correction really differs from the printed 2018 entry.
// An empty field means "keep the 2018 text", so it is not a change.
export function differsFromEntry(ed, entry) {
  if (!ed || !entry) return false;
  const hw = normText(ed.headword);
  if (hw && hw !== normText(entry.w)) return true;
  const pron = normText(ed.pronunciation);
  if (pron && pron !== normText(entry.p)) return true;
  if (normText(ed.ipa)) return true;
  const pos = normText(ed.pos);
  if (pos && pos !== normText(entry.pos)) return true;
  const mine = (Array.isArray(ed.definitions) ? ed.definitions : []).map(normText).filter(Boolean);
  if (!mine.length) return false;
  const orig = (entry.d || []).map(normText).filter(Boolean);
  if (mine.length !== orig.length) return true;
  return mine.some((d, i) => d !== orig[i]);
}

export function displayWord(hw) {
  const ed = editFor(editKeyFor(hw));
  return (ed && ed.headword) || topWord(hw);
}

// Owner-entered IPA override from the admin (without surrounding slashes).
// Empty means the app uses the automatic IPA from src/g2p.js.
export function ipaOverrideFor(hw) {
  const ed = editFor(editKeyFor(hw));
  return ed && ed.ipa ? String(ed.ipa).trim() : '';
}

// A correction changed by this page after a successful write, if reloading the
// table from the network failed. Applies it locally so the current page still
// shows the saved value.
export function applyLocalEdit(key, row) {
  const edits = new Map(editsState.edits);
  if (row) edits.set(key, row);
  else edits.delete(key);
  editsState.edits = edits;
  applyEditSpellings(edits);
}

function applyData(edits, images) {
  const editMap = new Map();
  for (const row of edits || []) {
    if (row && row.headword_key) editMap.set(row.headword_key, row);
  }
  const imageMap = new Map();
  for (const row of images || []) {
    if (!row || !row.headword_key) continue;
    if (!imageMap.has(row.headword_key)) imageMap.set(row.headword_key, []);
    imageMap.get(row.headword_key).push(row);
  }
  for (const list of imageMap.values()) {
    list.sort(
      (a, b) =>
        (a.sort_order || 0) - (b.sort_order || 0) ||
        String(a.created_at || '').localeCompare(String(b.created_at || ''))
    );
  }
  editsState.edits = editMap;
  editsState.images = imageMap;
  editsState.loaded = true;
  applyEditSpellings(editMap);
}

// A saved copy is used at any age when the network is down. It is "fresh"
// (no new request needed) for five minutes.
function readCache() {
  try {
    const raw = store.get();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.edits)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(edits, images) {
  store.set(JSON.stringify({ t: Date.now(), edits, images }));
}

export function clearCache() {
  store.remove();
}

// Load once. Safe to call many times; concurrent calls share one request.
export function loadEdits(force = false) {
  if (!sb.configured()) {
    applyEditSpellings(new Map());
    return Promise.resolve(false);
  }
  if (editsState.loading && !force) return editsState.loading;
  editsState.loading = (async () => {
    const hadEdits = editsState.edits.size > 0;
    const cached = readCache();
    // Show the saved corrections at once, even when they are old.
    if (cached) applyData(cached.edits, cached.images);
    if (cached && !force && Date.now() - cached.t < TTL) return true;
    try {
      const [edits, images] = await Promise.all([
        sb.select('word_edits', 'select=*'),
        sb.select('word_images', 'select=*&order=sort_order.asc'),
      ]);
      applyData(edits, images);
      writeCache(edits, images);
      editsState.error = null;
      return true;
    } catch (err) {
      // Offline: keep the saved corrections. Do not wipe them.
      editsState.error = err;
      editsState.loaded = true;
      if (!cached && !hadEdits) applyEditSpellings(new Map());
      console.warn('Word corrections unavailable:', err.message);
      return false;
    }
  })();
  return editsState.loading;
}
