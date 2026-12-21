// Native-speaker corrections for translator output.
// Stored on this device (localStorage) and exportable as CSV.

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
  };
  list.unshift(item);
  write(list);
  return item;
}

export function deleteCorrection(id) {
  write(read().filter((item) => item.id !== id));
}

export function clearCorrections() {
  write([]);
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
