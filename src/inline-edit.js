// Inline admin editor for word pages. A signed-in admin can tap Edit on a word
// while scrolling the word feed. The entry itself switches to editing mode in
// the same block; saving repaints only that word unit in place, so the scroll
// position and the loaded feed are kept.
import * as sb from './supabase.js';
import { h, toast } from './ui.js';
import { editFor, wordKey, editKeyFor, differsFromEntry, loadEdits, applyLocalEdit } from './edits.js';
import { ipa } from './g2p.js';
import { isNative } from './native.js';
import { field, ipaPalette, cleanIpa, previewListen, previewIpaSound, editErrorMessage } from './edit-fields.js';
import { audioReviewFor, setAudioReview } from './audio-review.js';
import { openSourceSnapshot } from './snapshot.js';

let active = null;

// Inline editing uses the same Supabase admin session as the admin console,
// so edits still follow the database Row Level Security rules.
export function canInlineEdit() {
  return !isNative && sb.configured() && sb.signedIn();
}

export function inlineEditorOpen() {
  return Boolean(active);
}

function releaseActive(cur, restore) {
  if (!cur) return;
  if (cur.el && cur.el.isConnected) cur.el.remove();
  if (cur.host) cur.host.classList.remove('is-editing');
  if (restore && cur.display) cur.display.hidden = false;
}

export function closeInlineEditor({ restore = true } = {}) {
  if (!active) return;
  const cur = active;
  active = null;
  releaseActive(cur, restore);
}

// Three rows of Kapampangan vowel diacritics, for phones whose keyboard has
// no easy way to type them.
const DIACRITICS = [
  ['á', 'é', 'í', 'ó', 'ú'],
  ['â', 'ê', 'î', 'ô', 'û'],
  ['à', 'è', 'ì', 'ò', 'ù'],
];

export function openInlineEditor({ entry, hw, letter, host, display, rebuild, setSaving }) {
  if (active) {
    if (active.busy) return false;
    if (active.dirty && !confirm('You have unsaved changes. Discard them?')) return false;
    closeInlineEditor();
  }

  const key = editKeyFor(hw, entry) || wordKey(letter, entry.w);
  const ed = editFor(key);
  const isAddition = Boolean((ed && ed.is_addition) || entry.added || (hw && hw.added));
  const origDefs = entry.d || [];
  const currentHeadword = (ed && ed.headword) || entry.w;

  const headword = h('input', {
    class: 'field-input',
    type: 'text',
    value: (ed && ed.headword) || '',
    placeholder: entry.w,
    autocapitalize: 'off',
    autocorrect: 'off',
    autocomplete: 'off',
    spellcheck: 'false',
    enterkeyhint: 'done',
  });
  const pron = h('input', {
    class: 'field-input',
    type: 'text',
    value: (ed && ed.pronunciation) || '',
    placeholder: entry.p || '',
    autocapitalize: 'off',
    autocorrect: 'off',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  const ipaInput = h('input', {
    class: 'field-input',
    type: 'text',
    value: (ed && ed.ipa) || '',
    autocapitalize: 'off',
    autocorrect: 'off',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  const pos = h('input', {
    class: 'field-input',
    type: 'text',
    value: (ed && ed.pos) || '',
    placeholder: entry.pos || '',
    autocapitalize: 'off',
    autocorrect: 'off',
    autocomplete: 'off',
    spellcheck: 'false',
  });
  const defs = h('textarea', { class: 'field-area', rows: '5' });
  defs.value =
    ed && Array.isArray(ed.definitions) && ed.definitions.length
      ? ed.definitions.join('\n')
      : (entry.d || []).join('\n');

  const autoWord = () => headword.value.trim() || (hw && hw.k) || entry.w;
  const ipaHint = h('span', { class: 'field-hint' });
  const refreshAutoIpa = () => {
    const auto = ipa(autoWord());
    ipaInput.placeholder = 'auto: /' + auto + '/';
    ipaHint.textContent = 'Optional. Leave empty for automatic IPA: /' + auto + '/.';
  };
  refreshAutoIpa();
  headword.addEventListener('input', refreshAutoIpa);

  const previewState = () => {
    const originalWord = (hw && hw.k) || entry.w || '';
    const typedWord = headword.value.trim();
    const word = typedWord || originalWord;
    const typedIpa = cleanIpa(ipaInput.value);
    const sameWord =
      !typedWord ||
      typedWord.normalize('NFC').toLowerCase() === String(originalWord).normalize('NFC').toLowerCase();
    return {
      word,
      ipaText: typedIpa || ipa(word),
      ipaOverride: Boolean(typedIpa),
      originalKey: sameWord ? originalWord : '',
      forceEdited: !sameWord,
    };
  };

  // Diacritic buttons insert at the cursor in the last field the owner touched.
  // Preventing the pointer/mouse default keeps the phone keyboard open.
  let lastField = headword;
  for (const el of [headword, pron, pos, defs]) {
    el.addEventListener('focus', () => {
      lastField = el;
    });
  }
  function insertAtCursor(el, text) {
    const value = String(el.value || '');
    const start = typeof el.selectionStart === 'number' ? el.selectionStart : value.length;
    const end = typeof el.selectionEnd === 'number' ? el.selectionEnd : start;
    el.value = value.slice(0, start) + text + value.slice(end);
    const caret = start + text.length;
    try {
      el.focus({ preventScroll: true });
    } catch {
      el.focus();
    }
    try {
      el.setSelectionRange(caret, caret);
    } catch {}
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const diacriticGrid = h(
    'div',
    { class: 'diacritic-grid' },
    ...DIACRITICS.map((row) =>
      h(
        'div',
        { class: 'diacritic-row' },
        ...row.map((ch) => {
          const btn = h('button', {
            class: 'diacritic-btn',
            type: 'button',
            'aria-label': 'Insert ' + ch,
            text: ch,
          });
          btn.addEventListener('pointerdown', (ev) => ev.preventDefault());
          btn.addEventListener('mousedown', (ev) => ev.preventDefault());
          btn.addEventListener('click', () => insertAtCursor(lastField, ch));
          return btn;
        })
      )
    )
  );

  const listenBtn = h(
    'button',
    { class: 'btn', type: 'button', title: 'Play the current word audio' },
    '🔊',
    'Listen'
  );
  const testIpaBtn = h(
    'button',
    {
      class: 'btn',
      type: 'button',
      title: 'Hear the IPA in this form with online Google audio (built-in tones if offline)',
    },
    '🔊 Test IPA'
  );
  const sourceBtn =
    entry && entry.pg
      ? h(
          'button',
          {
            class: 'btn',
            type: 'button',
            title: 'View the original 2011 page snippet',
          },
          '📖',
          'Source'
        )
      : null;
  if (sourceBtn) {
    sourceBtn.addEventListener('click', () => {
      const p = previewState();
      openSourceSnapshot({ ord: (hw && hw.ord) || entry.ord, word: p.word, page: entry.pg });
    });
  }
  const approveBtn = h(
    'button',
    { class: 'btn review-approve', type: 'button', title: 'Mark the production audio as approved' },
    '✓ Approve'
  );
  const rejectBtn = h(
    'button',
    { class: 'btn review-reject', type: 'button', title: 'Reject the production audio and queue it for review' },
    '✗ Reject'
  );
  const reviewStatus = h('span', { class: 'audio-review-status' });
  const paintReview = () => {
    const rev = audioReviewFor(key);
    approveBtn.classList.toggle('active', Boolean(rev && rev.status === 'approved'));
    rejectBtn.classList.toggle('active', Boolean(rev && rev.status === 'rejected'));
    reviewStatus.className = 'audio-review-status' + (rev ? ' ' + rev.status : '');
    reviewStatus.textContent = rev
      ? rev.status === 'approved'
        ? 'Audio approved'
        : 'Audio rejected — queued for review'
      : '';
    approveBtn.setAttribute('aria-pressed', String(Boolean(rev && rev.status === 'approved')));
    rejectBtn.setAttribute('aria-pressed', String(Boolean(rev && rev.status === 'rejected')));
  };
  const decideAudio = (statusValue) => {
    const p = previewState();
    setAudioReview({ key, word: p.word, ipa: p.ipaText, status: statusValue });
    paintReview();
    toast(statusValue === 'approved' ? 'Audio approved' : 'Audio rejected — queued for review');
  };
  approveBtn.addEventListener('click', () => decideAudio('approved'));
  rejectBtn.addEventListener('click', () => decideAudio('rejected'));
  paintReview();

  const initialEdited = differsFromEntry(ed, entry);
  const status = h('p', {
    class: 'field-status',
    text: !isAddition && initialEdited ? 'This entry has a correction.' : '',
  });
  const saveBtn = h('button', { class: 'btn primary', type: 'submit' }, ed ? 'Save changes' : 'Save correction');
  const cancelBtn = h('button', { class: 'btn', type: 'button' }, 'Cancel');
  const closeBtn = h(
    'button',
    { class: 'inline-editor-close', type: 'button', 'aria-label': 'Close editor' },
    '✕'
  );
  const canRemove = Boolean(ed) && !ed.is_addition && !entry.added && !(hw && hw.added);
  const removeBtn = canRemove
    ? h('button', { class: 'btn', type: 'button' }, 'Remove correction')
    : null;

  let dirty = false;
  let busy = false;
  function markDirty() {
    if (dirty) return;
    dirty = true;
    if (active && active.el === form) active.dirty = true;
  }
  for (const el of [headword, pron, ipaInput, pos, defs]) {
    el.addEventListener('input', markDirty);
  }

  function requestClose() {
    if (busy) return;
    if (dirty && !confirm('Discard your unsaved changes?')) return;
    if (active && active.el === form) {
      closeInlineEditor();
    } else {
      form.remove();
      if (host) host.classList.remove('is-editing');
      if (display) display.hidden = false;
    }
  }
  cancelBtn.addEventListener('click', requestClose);
  closeBtn.addEventListener('click', requestClose);

  function setBusy(on) {
    busy = on;
    if (active && active.el === form) active.busy = on;
    for (const b of [saveBtn, listenBtn, approveBtn, rejectBtn, testIpaBtn, sourceBtn, cancelBtn, closeBtn, removeBtn]) {
      if (b) b.disabled = on;
    }
  }

  async function commit(mode, row) {
    if (busy) return;
    const owner = active && active.el === form ? active : null;
    setBusy(true);
    status.textContent = mode === 'remove' ? 'Removing…' : 'Saving…';
    let saved = false;
    setSaving(true);
    try {
      if (mode === 'remove') {
        await sb.remove('word_edits', 'headword_key=eq.' + encodeURIComponent(key));
      } else {
        await sb.upsert('word_edits', row, 'headword_key');
      }
      const reloaded = await loadEdits(true);
      if (!reloaded) applyLocalEdit(key, mode === 'remove' ? null : row);
      saved = true;
    } catch (err) {
      status.textContent = editErrorMessage(err);
    } finally {
      setSaving(false);
      if (!saved) setBusy(false);
    }
    if (!saved) return;

    busy = false;
    const stillOnPage = Boolean(host && host.isConnected);
    if (owner && active === owner) {
      active = null;
      releaseActive(owner, true);
    } else if (form.isConnected) {
      form.remove();
    }
    let target = null;
    if (stillOnPage) {
      try {
        target = rebuild && rebuild();
      } catch (err) {
        console.error(err);
      }
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ block: 'start' });
      }
    } else {
      // The reader moved to another page while the save was in flight, so
      // redraw the current route to show the saved value there.
      window.dispatchEvent(new Event('popstate'));
    }
    toast(mode === 'remove' ? 'Correction removed' : 'Saved ✓');
  }

  async function save() {
    if (busy) return;
    const lines = defs.value
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (isAddition) {
      if (!headword.value.trim()) {
        status.textContent = 'Write the headword.';
        return;
      }
      if (!lines.length) {
        status.textContent = 'Write at least one definition.';
        return;
      }
    }
    const prev = editFor(key);
    const payload = {
      headword_key: key,
      letter,
      headword_orig: (prev && prev.is_addition && prev.headword_orig) || entry.w,
      headword: headword.value.trim() || null,
      definitions: lines.length ? lines : null,
      pronunciation: pron.value.trim() || null,
      ipa: cleanIpa(ipaInput.value) || null,
      pos: pos.value.trim() || null,
    };
    // Keep owner-added rows marked as additions when they are updated.
    if (prev && prev.is_addition === true) {
      payload.is_addition = true;
      if (prev.source) payload.source = prev.source;
    }
    const hadEdit = differsFromEntry(prev, entry);
    const matchesEntry = !differsFromEntry(payload, entry);
    if (matchesEntry) {
      if (isAddition || !hadEdit) {
        status.textContent = 'No changes to save';
        toast('No changes to save');
        return;
      }
      // Everything is back to the printed 2011 text: clear the correction
      // instead of leaving the old row in place.
      if (!confirm('These fields match the printed 2011 entry again. Remove the correction and show the 2011 entry?')) {
        return;
      }
      await commit('remove', null);
      return;
    }
    payload.updated_at = new Date().toISOString();
    await commit('save', payload);
  }

  const origMeta = [];
  if (entry.pos) origMeta.push(entry.pos);
  if (entry.p && entry.p !== entry.w) origMeta.push(entry.p);
  if (entry.pg) origMeta.push('page ' + entry.pg);
  const original = h(
    'div',
    { class: 'inline-editor-orig' },
    isAddition ? 'Word: ' : '2011: ',
    h('strong', { text: isAddition ? currentHeadword : entry.w }),
    origMeta.length ? h('span', { class: 'orig-meta', text: ' · ' + origMeta.join(' · ') }) : null
  );

  const form = h(
    'form',
    {
      class: 'inline-editor',
      'aria-label': 'Edit ' + entry.w,
      onsubmit: (ev) => {
        ev.preventDefault();
        save();
      },
    },
    h(
      'div',
      { class: 'inline-editor-head' },
      h(
        'div',
        {},
        h('div', { class: 'inline-editor-kicker', text: isAddition ? 'Editing added word' : 'Editing entry' }),
        original
      ),
      closeBtn
    ),
    !isAddition && origDefs.length
      ? h('p', { class: 'inline-editor-note', text: 'Original 2011 definition: ' + origDefs.join(' ') })
      : null,
    h(
      'div',
      { class: 'form-grid' },
      field(
        'Corrected headword',
        headword,
        isAddition ? 'The spelling shown for this added word.' : 'Leave empty to keep the 2011 spelling.'
      ),
      h(
        'div',
        { class: 'field' },
        h('span', { class: 'field-label', text: 'Diacritics' }),
        diacriticGrid,
        h('span', {
          class: 'field-hint',
          text: 'Tap a vowel to insert it at the cursor in the field you are editing.',
        })
      ),
      field('Pronunciation', pron),
      h(
        'div',
        { class: 'field' },
        h('span', { class: 'field-label', text: 'IPA override' }),
        h('div', { class: 'field-inline' }, ipaInput, testIpaBtn),
        ipaPalette(ipaInput),
        ipaHint
      ),
      field('Part of speech', pos),
      field(
        'Definitions',
        defs,
        isAddition ? 'One definition per line.' : 'One definition per line. Leave as it is to keep the 2011 text.'
      )
    ),
    h('div', { class: 'admin-actions' }, saveBtn, listenBtn, approveBtn, rejectBtn, sourceBtn, removeBtn, cancelBtn),
    h('div', { class: 'audio-review-line' }, reviewStatus),
    status
  );

  listenBtn.addEventListener('click', () => {
    const p = previewState();
    previewListen(p.word, p.ipaText, p.ipaOverride, p.originalKey, p.forceEdited);
  });
  testIpaBtn.addEventListener('click', () => {
    previewIpaSound(previewState().ipaText);
  });
  if (removeBtn) {
    removeBtn.addEventListener('click', async () => {
      if (busy) return;
      if (!confirm('Remove the correction and show the printed 2011 entry again?')) return;
      await commit('remove', null);
    });
  }

  active = { el: form, host, display, dirty: false, busy: false };
  if (display) display.hidden = true;
  if (host) {
    host.classList.add('is-editing');
    host.append(form);
    // If the Edit button was at the bottom of a tall entry, bring the entry's
    // editing header back under the sticky search bar.
    const rect = host.getBoundingClientRect();
    if (rect.top < 84) {
      try {
        host.scrollIntoView({ block: 'start' });
      } catch {
        host.scrollIntoView();
      }
    }
  }
  try {
    headword.focus({ preventScroll: true });
  } catch {
    headword.focus();
  }
  return true;
}
