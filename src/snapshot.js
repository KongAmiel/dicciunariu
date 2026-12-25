// Admin source-snapshot viewer. Renders the exact Samson 2011 page region for
// a headword on demand from the hosted PDF (no cropped image files are stored).
// Coordinates come from public/data/source-snapshots.json, built by
// scripts/build-source-snapshots.py.
import { h } from './ui.js';
import { url } from './data.js';

let indexPromise = null;
let pdfPromise = null;
let modalEl = null;
let openSeq = 0;

function loadIndex() {
  if (!indexPromise) {
    indexPromise = fetch(url('data/source-snapshots.json'))
      .then((r) => {
        if (!r.ok) throw new Error('snapshot index ' + r.status);
        return r.json();
      })
      .catch((err) => {
        indexPromise = null;
        throw err;
      });
  }
  return indexPromise;
}

async function loadPdf() {
  if (!pdfPromise) {
    pdfPromise = (async () => {
      const pdfjs = await import('pdfjs-dist');
      const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
      pdfjs.GlobalWorkerOptions.workerSrc = worker;
      return pdfjs.getDocument({ url: url('bergano/Kapampangan_Dictionary.pdf') }).promise;
    })().catch((err) => {
      pdfPromise = null;
      throw err;
    });
  }
  return pdfPromise;
}

function ensureModal() {
  if (modalEl && modalEl.overlay && modalEl.overlay.isConnected) return modalEl;
  if (modalEl) {
    if (modalEl.onKey) document.removeEventListener('keydown', modalEl.onKey);
    if (modalEl.overlay) modalEl.overlay.remove();
    modalEl = null;
  }
  const title = h('div', { class: 'snap-title' });
  const closeBtn = h('button', { class: 'snap-close', type: 'button', 'aria-label': 'Close snapshot' }, '✕');
  const body = h('div', { class: 'snap-body' });
  const box = h(
    'div',
    { class: 'snap-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Source snapshot' },
    h('div', { class: 'snap-head' }, title, closeBtn),
    body
  );
  const overlay = h('div', { class: 'snap-modal' }, box);
  closeBtn.addEventListener('click', closeSnapshot);
  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) closeSnapshot();
  });
  modalEl = {
    overlay,
    title,
    body,
    onKey: (ev) => {
      if (ev.key === 'Escape') closeSnapshot();
    },
  };
  document.addEventListener('keydown', modalEl.onKey);
  document.body.append(overlay);
  return modalEl;
}

function showLoading(title, text, seq, fallbackPage) {
  if (seq !== openSeq) return;
  const m = ensureModal();
  m.title.textContent = title;
  const msg = h('div', { class: 'snap-loading' });
  msg.append(h('div', { text }));
  if (fallbackPage) {
    msg.append(
      h(
        'div',
        { class: 'snap-fallback' },
        h(
          'a',
          {
            href: '/bergano/Kapampangan_Dictionary.pdf#page=' + fallbackPage,
            target: '_blank',
            rel: 'noopener',
            text: 'Open page ' + fallbackPage + ' in the PDF instead',
          }
        )
      )
    );
  }
  m.body.replaceChildren(msg);
}

function withTimeout(promise, ms, message) {
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      reject(new Error(message));
    }, ms);
    promise.then(
      (value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function closeSnapshot() {
  openSeq += 1;
  if (modalEl && modalEl.onKey) document.removeEventListener('keydown', modalEl.onKey);
  if (modalEl && modalEl.overlay) modalEl.overlay.remove();
  modalEl = null;
  // Safety: never leave a stacked snapshot overlay behind.
  document.querySelectorAll('.snap-modal').forEach((el) => el.remove());
}

export async function openSourceSnapshot({ ord, word, page }) {
  const seq = ++openSeq;
  const alive = () => seq === openSeq;
  const label = (word || 'Entry') + (page ? ' — page ' + page : '');
  showLoading(label, 'Loading source snapshot…', seq);
  let idx;
  try {
    idx = await loadIndex();
  } catch {
    showLoading(label, 'Could not load the snapshot index.', seq);
    return;
  }
  if (!alive()) return;
  const box = (idx && idx.boxes && idx.boxes[String(ord)]) || null;
  if (!box || !Array.isArray(box) || box.length !== 5) {
    showLoading(label, 'No source snapshot is available for this entry.', seq);
    return;
  }
  const [srcPage, u0, v0, u1, v1] = box;
  const effectiveLabel = (word || 'Entry') + ' — page ' + srcPage;
  showLoading(effectiveLabel, 'Loading Samson PDF page ' + srcPage + '…', seq, srcPage);
  let pdf;
  try {
    pdf = await withTimeout(loadPdf(), 30000, 'PDF load timed out');
  } catch {
    showLoading(effectiveLabel, 'Could not load the source PDF.', seq, srcPage);
    return;
  }
  if (!alive()) return;
  try {
    const pageObj = await withTimeout(pdf.getPage(srcPage), 15000, 'Page load timed out');
    if (!alive()) return;
    const base = pageObj.getViewport({ scale: 1 });
    const cropW = Math.max(1, (u1 - u0) * base.width);
    const full = u0 <= 0.001 && v0 <= 0.001 && u1 >= 0.999 && v1 >= 0.999;
    const scale = full ? 1.35 : Math.min(3.2, Math.max(1.8, 900 / cropW));
    const vp = pageObj.getViewport({ scale });
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.ceil(vp.width));
    off.height = Math.max(1, Math.ceil(vp.height));
    await pageObj.render({ canvasContext: off.getContext('2d'), viewport: vp }).promise;
    if (!alive()) return;
    const sx = Math.max(0, Math.floor(u0 * vp.width));
    const sy = Math.max(0, Math.floor(v0 * vp.height));
    const sw = Math.max(1, Math.min(off.width - sx, Math.ceil((u1 - u0) * vp.width)));
    const sh = Math.max(1, Math.min(off.height - sy, Math.ceil((v1 - v0) * vp.height)));
    const out = document.createElement('canvas');
    out.width = sw;
    out.height = sh;
    out.className = 'snap-canvas';
    out.getContext('2d').drawImage(off, sx, sy, sw, sh, 0, 0, sw, sh);
    const m = ensureModal();
    m.title.textContent = effectiveLabel;
    const note = full
      ? 'Full source page (headword position could not be matched automatically).'
      : 'Snapshot of the printed 2011 dictionary entry.';
    m.body.replaceChildren(
      out,
      h('div', { class: 'snap-note', text: note })
    );
  } catch {
    showLoading(effectiveLabel, 'Could not render this page snapshot.', seq, srcPage);
  }
}
