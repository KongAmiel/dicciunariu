// Native-speaker corrections for translator output.
// Saved on this device first, then synced to Supabase when the owner signs in.
import { select, upsert, remove, signedIn } from './supabase.js';

const KEY = 'dicciunariu.corrections.v1';

function read() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function write(list) {
  localStorage.setItem(KEY, JSON.stringify(list));
}

export function loadCorrections() {
  return read();
}

export function saveCorrection({ input, direction, output, corrected, note }) {
  const list = read();
  const item = {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    createdAt: new Date().toISOString(),
    input,
    direction,
    output,
    corrected,
    note,
    remoteId: null,
  };
  list.unshift(item);
  write(list);
  return item;
}

export function updateCorrection(id, { corrected, note }) {
  const list = read();
  const item = list.find((entry) => entry.id === id);
  if (!item) return null;
  if (corrected != null) item.corrected = corrected;
  if (note != null) item.note = note;
  write(list);
  // The next sync pushes the edit; see syncCorrections.
  return item;
}

export function deleteCorrection(id) {
  const list = read();
  const item = list.find((entry) => entry.id === id);
  write(list.filter((entry) => entry.id !== id));
  if (item && signedIn()) {
    remove('translation_corrections', 'local_id=eq.' + encodeURIComponent(id)).catch(() => {});
  }
}

export function clearCorrections() {
  write([]);
}

const fingerprint = (item) =>
  JSON.stringify([item.input, item.direction, item.output, item.corrected, item.note]);

export async function syncCorrections() {
  if (!signedIn()) return { ok: false, message: 'Sign in first.' };

  try {
    const remote = await select('translation_corrections', 'select=*&order=created_at.desc');
    const list = read();
    const byLocal = new Map(list.map((item) => [item.id, item]));
    let pulled = 0;
    let pushed = 0;

    for (const row of remote) {
      if (!row.local_id) continue;
      const local = byLocal.get(row.local_id);
      if (local) {
        local.remoteId = row.id;
        // Pull remote changes only when this device has no unsynced edit.
        if (local.syncedHash && local.syncedHash === fingerprint(local)) {
          local.corrected = row.corrected;
          local.note = row.note;
          local.syncedHash = fingerprint(local);
        }
      } else {
        list.push({
          id: row.local_id,
          createdAt: row.created_at,
          input: row.input,
          direction: row.direction,
          output: row.output,
          corrected: row.corrected,
          note: row.note,
          remoteId: row.id,
          syncedHash: fingerprint({ input: row.input, direction: row.direction, output: row.output, corrected: row.corrected, note: row.note }),
        });
        pulled += 1;
      }
    }

    for (const item of list) {
      if (item.remoteId && item.syncedHash === fingerprint(item)) continue;
      const saved = await upsert(
        'translation_corrections',
        {
          local_id: item.id,
          input: item.input,
          direction: item.direction,
          output: item.output,
          corrected: item.corrected,
          note: item.note,
        },
        'local_id'
      );
      if (saved && saved[0]) {
        item.remoteId = saved[0].id;
        item.syncedHash = fingerprint(item);
        pushed += 1;
      }
    }

    write(list);
    return { ok: true, pushed, pulled, total: list.length };
  } catch (error) {
    return { ok: false, message: error.message || String(error) };
  }
}

export function correctionsCsv() {
  const rows = [['createdAt', 'direction', 'input', 'output', 'corrected', 'note']];
  for (const item of read()) {
    rows.push([item.createdAt, item.direction, item.input, item.output, item.corrected, item.note]);
  }
  const field = (value) => {
    const text = String(value ?? '');
    return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return rows.map((row) => row.map(field).join(',')).join('\r\n') + '\r\n';
}
