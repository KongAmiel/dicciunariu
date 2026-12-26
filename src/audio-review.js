// Owner audio review queue (signed-in admin only).
// Decisions are stored on this device in localStorage; export CSV copies the
// current queue for review or processing elsewhere.
const KEY = 'dic.audioReview.v1';

// Rejected words whose review is finished (new hosted audio approved/processed)
// are removed from the local queue automatically. Keys are queue keys (editKey).
// A later rejection has a newer decided_at, so it still appears again.
export const AUDIO_REVIEW_RESOLVED = {
  'B|buclat': '2026-12-25T21:30:00.000Z',
  'B|bal-lyan': '2026-12-25T21:30:00.000Z',
  'B|batibut': '2026-12-25T21:30:00.000Z',
  'B|baticobre': '2026-12-25T21:30:00.000Z',
  'B|baticola': '2026-12-25T21:30:00.000Z',
  'B|batic-cuas': '2026-12-25T21:30:00.000Z',
  'B|bingut': '2026-12-25T21:30:00.000Z',
  'B|bio': '2026-12-25T21:30:00.000Z',
  'B|binulû': '2026-12-25T21:30:00.000Z',
  'B|bira': '2026-12-25T21:30:00.000Z',
  'B|biray': '2026-12-25T21:30:00.000Z',
  'B|birador': '2026-12-25T21:30:00.000Z',
  'B|birang': '2026-12-25T21:30:00.000Z',
  'B|bitasâ': '2026-12-25T21:30:00.000Z',
  'B|bugnut': '2026-12-25T21:30:00.000Z',
  'A|alimum': '2026-12-25T21:30:00.000Z',
  'A|alimpuyut': '2026-12-25T21:30:00.000Z',
  'A|alinggatung': '2026-12-25T21:30:00.000Z',
  'A|alingging': '2026-12-25T21:30:00.000Z',
  'A|alinging': '2026-12-25T21:30:00.000Z',
  'A|alinlangan': '2026-12-25T21:30:00.000Z',
  'A|alingongo': '2026-12-25T21:30:00.000Z',
  'A|alipis': '2026-12-25T21:30:00.000Z',
  'A|alipatpat': '2026-12-25T21:30:00.000Z',
  'A|alipsusû': '2026-12-26T02:25:00.000Z',
  'A|alistu': '2026-12-26T02:25:00.000Z',
  'A|alisuag': '2026-12-26T02:25:00.000Z',
  'B|balis-suag': '2026-12-26T02:25:00.000Z',
  'B|balobalo': '2026-12-26T02:25:00.000Z',
  'B|baloc': '2026-12-26T02:25:00.000Z',
  'B|baltang': '2026-12-26T02:25:00.000Z',
  'A|alipit': '2026-12-26T02:25:00.000Z',
  'A|alipugpug': '2026-12-26T02:31:00.000Z',
  'A|alis': '2026-12-26T02:31:00.000Z',
  'B|balisung': '2026-12-26T02:36:00.000Z',
  'B|balisungsung': '2026-12-26T02:36:00.000Z',
  'A|alipup': '2026-12-26T02:38:00.000Z',
};

function read() {
  try {
    const rows = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(rows)) return [];
    const kept = rows.filter((r) => {
      if (!r || !r.key) return false;
      // Approved entries from the old Approve/Reject flow are already reviewed.
      if (r.status === 'approved') return false;
      const resolvedAt = AUDIO_REVIEW_RESOLVED[r.key];
      if (resolvedAt && String(resolvedAt) >= String(r.decided_at || '')) return false;
      return true;
    });
    if (kept.length !== rows.length) write(kept);
    return kept;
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
  const rec = {
    key: entry.key,
    word: entry.word || entry.key,
    ipa: entry.ipa || '',
    status: entry.status === 'rejected' ? 'rejected' : 'approved',
    decided_at: new Date().toISOString(),
  };
  const i = items.findIndex((r) => r.key === rec.key);
  if (i >= 0) items = items.map((r, j) => (j === i ? rec : r));
  else items = [rec, ...items];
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
  const lines = [['word', 'headword_key', 'ipa', 'status', 'decided_at']];
  for (const r of items) lines.push([r.word, r.key, r.ipa, r.status, r.decided_at]);
  return lines.map((row) => row.map(esc).join(',')).join('\r\n') + '\r\n';
}
