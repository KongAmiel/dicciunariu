// Owner audio review queue (signed-in admin only).
// Decisions are stored on this device in localStorage; export CSV copies the
// current queue for review or processing elsewhere.
const KEY = 'dic.audioReview.v1';

function read() {
  try {
    const rows = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(rows) ? rows.filter((r) => r && r.key) : [];
  } catch {
    return [];
  }
}

function write(rows) {
  try {
    localStorage.setItem(KEY, JSON.stringify(rows));
  } catch {}
}

let items = read();

export function audioReviewItems() {
  return items.slice();
}

export function audioReviewFor(key) {
  return items.find((r) => r.key === key) || null;
}

export function setAudioReview(entry) {
  const i = items.findIndex((r) => r.key === entry.key);
  const prev = i >= 0 ? items[i] : null;
  const rec = {
    key: entry.key,
    word: entry.word || entry.key,
    ipa: entry.ipa || '',
    status: entry.status === 'rejected' ? 'rejected' : 'approved',
    decided_at: new Date().toISOString(),
    note: entry.note !== undefined ? String(entry.note || '') : (prev && prev.note) || '',
  };
  if (i >= 0) items = items.map((r, j) => (j === i ? rec : r));
  else items = [rec, ...items];
  write(items);
  return rec;
}

export function setAudioReviewNote(key, note) {
  const i = items.findIndex((r) => r.key === key);
  if (i < 0) return null;
  const rec = { ...items[i], note: String(note || '') };
  items = items.map((r, j) => (j === i ? rec : r));
  write(items);
  return rec;
}

export function removeAudioReview(key) {
  items = items.filter((r) => r.key !== key);
  write(items);
}

export function clearAudioReview() {
  items = [];
  write(items);
}

export function audioReviewCsv() {
  const esc = (v) => (/[",\n\r]/.test(String(v)) ? '"' + String(v).replaceAll('"', '""') + '"' : String(v));
  const lines = [['word', 'headword_key', 'ipa', 'status', 'decided_at', 'note']];
  for (const r of items) lines.push([r.word, r.key, r.ipa, r.status, r.decided_at, r.note || '']);
  return lines.map((row) => row.map(esc).join(',')).join('\r\n') + '\r\n';
}
