// Admin console: sign in with the single Supabase admin account, then correct
// words, manage word images, and write blog posts. Every write is allowed
// only for that account by Row Level Security in Postgres.
import * as sb from './supabase.js';
import { h, frag, toast, slugify } from './ui.js';
import { state, loadLetter, searchHeadwords, findHeadwordsLoose, slugFor, url } from './data.js';
import { editFor, editKeyFor, imagesFor, imageUrl, loadEdits, clearCache, differsFromEntry } from './edits.js';
import { ipa } from './g2p.js';
import { field, ipaField, cleanIpa, previewListen, previewIpaSound } from './edit-fields.js';
import { openSourceSnapshot } from './snapshot.js';
import {
  audioReviewItems,
  audioReviewFor,
  setAudioReview,
  removeAudioReview,
  clearAudioReview,
  audioReviewCsv,
  setAudioReviewNote,
} from './audio-review.js';

let tab = 'words';
let editorDirty = false;
let editorDraft = null;

function confirmDiscard() {
  if (!editorDirty) return true;
  const ok = confirm('You have unsaved changes. Discard them?');
  if (ok) editorDirty = false;
  return ok;
}

function safePath(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function errBox(text) {
  return h('p', { class: 'field-error', text });
}

const EYE_OPEN =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/></svg>';

// Password field with a show/hide eye.
function passwordField(label, input, hint) {
  const toggle = h('button', {
    class: 'field-eye',
    type: 'button',
    'aria-label': 'Show password',
    'aria-pressed': 'false',
    html: EYE_OFF,
  });
  toggle.addEventListener('click', () => {
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    toggle.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
    toggle.setAttribute('aria-pressed', String(reveal));
    toggle.innerHTML = reveal ? EYE_OPEN : EYE_OFF;
  });
  return h(
    'label',
    { class: 'field' },
    h('span', { class: 'field-label', text: label }),
    h('div', { class: 'field-password' }, input, toggle),
    hint ? h('span', { class: 'field-hint', text: hint }) : null
  );
}

export async function renderAdmin(view, opts = {}) {
  const alive = opts.alive || (() => true);
  const refresh = opts.refresh || (() => {});

  const wrap = frag();
  wrap.append(
    h(
      'div',
      { class: 'admin-head' },
      h('h1', { class: 'admin-title', text: 'Admin' }),
      sb.signedIn()
        ? h(
            'div',
            { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' },
            h(
              'button',
              {
                class: 'btn',
                type: 'button',
                onclick: async () => {
                  await sb.signOut();
                  clearCache();
                  refresh();
                },
              },
              'Sign out'
            )
          )
        : null
    )
  );

  if (!sb.configured()) {
    view.append(
      wrap,
      h('p', { class: 'empty', text: 'The admin console needs Supabase. Add your project URL and anon key in src/supabase-config.js, then rebuild the site.' }),
      h('p', { class: 'note', text: 'Until then the dictionary works normally with the built-in 2018 data. There is no sign-in and no editing.' })
    );
    return;
  }

  if (!sb.signedIn()) {
    view.append(wrap, signInForm(refresh));
    return;
  }

  const tabs = h('div', { class: 'tabs' });
  for (const [id, label] of [
    ['words', 'Words'],
    ['audio', 'Audio review'],
    ['blog', 'Blog'],
    ['account', 'Account'],
  ]) {
    tabs.append(
      h(
        'button',
        {
          class: 'tab' + (tab === id ? ' active' : ''),
          type: 'button',
          onclick: () => {
            if (!confirmDiscard()) return;
            tab = id;
            refresh();
          },
        },
        label
      )
    );
  }

  const body = h('div', { class: 'admin-body' });
  view.append(wrap, tabs, body);

  if (tab === 'words') renderWords(body, alive);
  else if (tab === 'audio') renderAudioReviewTab(body);
  else if (tab === 'blog') renderBlogTab(body, alive);
  else renderAccount(body);
}

/* sign in --------------------------------------------------------------- */

function signInForm(refresh) {
  const email = h('input', { class: 'field-input', type: 'email', autocomplete: 'username', required: 'required' });
  const password = h('input', { class: 'field-input', type: 'password', autocomplete: 'current-password', required: 'required' });
  const status = h('p', { class: 'field-status' });
  const button = h('button', { class: 'btn primary', type: 'submit' }, 'Sign in');

  const form = h(
    'form',
    {
      class: 'admin-form narrow',
      onsubmit: async (e) => {
        e.preventDefault();
        status.textContent = 'Signing in…';
        button.disabled = true;
        try {
          await sb.signIn(email.value.trim(), password.value);
          status.textContent = '';
          toast('Signed in');
          refresh();
        } catch (err) {
          status.textContent = 'Could not sign in: ' + err.message;
          button.disabled = false;
        }
      },
    },
    h('p', { class: 'note', text: 'Only the dictionary admin can sign in.' }),
    field('Email', email),
    passwordField('Password', password),
    h('div', { class: 'admin-actions' }, button),
    status
  );
  return form;
}

/* words ----------------------------------------------------------------- */

function renderWords(body, alive) {
  const results = h('div', { class: 'list admin-results' });
  const editor = h('div', { class: 'admin-editor' });
  const search = h('input', {
    class: 'field-input',
    type: 'search',
    placeholder: 'Search a headword…',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
  });

  function paintMatches() {
    const q = search.value.trim();
    results.replaceChildren();
    if (!q) return;
    const matches = searchHeadwords(q, 24);
    if (!matches.length) {
      results.append(h('p', { class: 'note', text: 'No headword matches “' + q + '”.' }));
      return;
    }
    for (const m of matches) {
      const hw = m.hw;
      const key = editKeyFor(hw);
      const ed = editFor(key);
      const rev = audioReviewFor(key);
      results.append(
        h(
          'button',
          { class: 'row admin-row', type: 'button', onclick: () => openWordEditor(editor, hw, alive, paintMatches) },
          h(
            'div',
            { class: 'row-head' },
            h('span', { class: 'row-word', text: (ed && ed.headword) || hw.w }),
            hw.pos ? h('span', { class: 'pos', text: hw.pos }) : null,
            ed ? h('span', { class: 'badge', text: 'edited' }) : null,
            rev
              ? h('span', {
                  class: 'badge audio-' + rev.status,
                  text: rev.status === 'approved' ? 'audio approved' : 'audio rejected',
                })
              : null
          )
        )
      );
    }
  }

  search.addEventListener('input', paintMatches);

  body.append(
    h('p', { class: 'note', text: 'Find a word by its original or corrected spelling, then correct it. Readers always see the corrected version, with the printed 2011 entry below it. You can also add a word that the 2011 dictionary does not print.' }),
    h(
      'div',
      { class: 'admin-toolbar' },
      search,
      h('button', { class: 'btn primary', type: 'button', onclick: () => openNewWordEditor(editor, alive) }, '+ New word')
    ),
    h(
      'div',
      { class: 'admin-split' },
      h('div', { class: 'admin-pane' }, results),
      h('div', { class: 'admin-pane admin-edit-pane' }, editor)
    )
  );
}

function renderAudioReviewTab(body) {
  const summary = h('p', { class: 'note' });
  const queue = h('div', { class: 'audio-queue' });
  const exportBtn = h('button', { class: 'btn', type: 'button' }, 'Export CSV');
  const clearBtn = h('button', { class: 'btn', type: 'button' }, 'Clear queue');
  let editingKey = null;

  function paint() {
    const all = audioReviewItems();
    const approved = all.filter((r) => r.status === 'approved').length;
    const rejected = all.filter((r) => r.status === 'rejected').length;
    summary.textContent = all.length
      ? all.length + ' decided · ' + approved + ' approved · ' + rejected + ' rejected (queued for review)'
      : 'No audio review decisions yet. Search a word in Words, press Listen, then Approve or Reject.';
    exportBtn.disabled = !all.length;
    clearBtn.disabled = !all.length;
    queue.replaceChildren();
    if (!all.length) return;
    for (const r of all) {
      const when = new Date(r.decided_at).toLocaleString();
      const main = h(
        'div',
        { class: 'audio-queue-main' },
        h(
          'div',
          { class: 'row-head' },
          h('strong', { text: r.word || r.key }),
          h('span', {
            class: 'badge audio-' + r.status,
            text: r.status === 'approved' ? 'Approved' : 'Rejected',
          })
        ),
        h('div', {
          class: 'audio-queue-meta',
          text: (r.key ? r.key + ' · ' : '') + when + (r.status === 'rejected' ? ' · queued for review' : ''),
        })
      );
      if (r.note) main.append(h('div', { class: 'audio-queue-note', text: 'Note: ' + r.note }));
      const wordText = r.word || (String(r.key || '').split('|')[1] || r.key || '');
      let wordHref = '#/?q=' + encodeURIComponent(wordText);
      try {
        const matches = findHeadwordsLoose(wordText).matches || [];
        const found = matches.find((h) => editKeyFor(h) === r.key) || matches[0];
        if (found) {
          wordHref = url('word/' + encodeURIComponent(found.slug || slugFor(found.k || found.w || wordText)));
        }
      } catch {}
      const row = h(
        'div',
        { class: 'audio-queue-row' },
        main,
        h(
          'div',
          { class: 'audio-queue-actions' },
          h(
            'a',
            {
              class: 'btn small',
              href: wordHref,
              title: 'Open the headword page',
            },
            'Go to headword'
          ),
          h(
            'button',
            { class: 'btn small', type: 'button', onclick: () => previewListen(r.word || r.key, r.ipa || '') },
            'Listen'
          ),
          h(
            'button',
            {
              class: 'btn small',
              type: 'button',
              title: 'Add or edit a note for this word',
              onclick: () => {
                editingKey = editingKey === r.key ? null : r.key;
                paint();
              },
            },
            'Edit note'
          ),
          h(
            'button',
            {
              class: 'btn small',
              type: 'button',
              onclick: () => {
                if (editingKey === r.key) editingKey = null;
                removeAudioReview(r.key);
                paint();
              },
            },
            'Remove'
          )
        )
      );
      if (editingKey === r.key) {
        const noteInput = h('textarea', {
          class: 'field-area audio-note-input',
          rows: '2',
          placeholder: 'Note for this word — e.g. pronunciation, IPA, spelling…',
          'aria-label': 'Note for ' + (r.word || r.key),
        });
        noteInput.value = r.note || '';
        const saveNote = () => {
          setAudioReviewNote(r.key, noteInput.value);
          editingKey = null;
          paint();
        };
        const cancelNote = () => {
          editingKey = null;
          paint();
        };
        const saveBtn = h('button', { class: 'btn small primary', type: 'button' }, 'Save note');
        const cancelBtn = h('button', { class: 'btn small', type: 'button' }, 'Cancel');
        saveBtn.addEventListener('click', saveNote);
        cancelBtn.addEventListener('click', cancelNote);
        noteInput.addEventListener('keydown', (ev) => {
          if (ev.key === 'Escape') {
            ev.preventDefault();
            cancelNote();
          } else if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) {
            ev.preventDefault();
            saveNote();
          }
        });
        row.append(
          h(
            'div',
            { class: 'audio-note-editor' },
            noteInput,
            h('div', { class: 'audio-note-actions' }, saveBtn, cancelBtn)
          )
        );
        setTimeout(() => {
          if (noteInput.isConnected) {
            noteInput.focus();
            noteInput.setSelectionRange(noteInput.value.length, noteInput.value.length);
          }
        }, 0);
      }
      queue.append(row);
    }
  }

  exportBtn.addEventListener('click', () => {
    const csv = audioReviewCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'audio-review-queue.csv';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  clearBtn.addEventListener('click', () => {
    if (!confirm('Clear the audio review queue?')) return;
    clearAudioReview();
    paint();
  });

  body.append(
    h('p', {
      class: 'note',
      text: 'Listen to the production audio in Words, then press Approve or Reject right after Listen. Rejected words are queued for review. Use Edit note to add a note for a word. Decisions and notes stay in this browser; Export CSV copies the queue.',
    }),
    h('div', { class: 'audio-queue-toolbar' }, exportBtn, clearBtn),
    summary,
    queue
  );
  paint();
}

async function openWordEditor(box, hw, alive, onReviewChange) {
  // Keep the text before the editor is replaced, so nothing typed is lost.
  if (editorDirty && box.dataset.key && box._fields) {
    const f = box._fields;
    editorDraft = {
      key: box.dataset.key,
      headword: f.headword.value,
      pron: f.pron.value,
      ipa: f.ipa.value,
      pos: f.pos.value,
      defs: f.defs.value,
    };
  }
  if (!confirmDiscard()) return;
  box.replaceChildren(h('p', { class: 'note', text: 'Loading entry…' }));
  try {
    await loadLetter(hw.l);
  } catch (err) {
    box.replaceChildren(errBox('Could not load this entry. ' + err.message));
    return;
  }
  if (!alive()) return;
  const arr = state.byLetter.get(hw.l) || [];
  const entry = arr[hw.i];
  if (!entry) {
    box.replaceChildren(errBox('Entry not found.'));
    return;
  }
  const key = editKeyFor(hw, entry);
  paintEditor();

  function paintEditor() {
    editorDirty = false;
    const ed = editFor(key);
    const draft = editorDraft && editorDraft.key === key ? editorDraft : null;
    const autoIpa = ipa(hw.k || entry.w);
    const headword = h('input', { class: 'field-input', type: 'text', value: draft ? draft.headword : (ed && ed.headword) || '' , placeholder: entry.w, autocapitalize: 'off', spellcheck: 'false' });
    const pron = h('input', { class: 'field-input', type: 'text', value: draft ? draft.pron : (ed && ed.pronunciation) || '', placeholder: entry.p || '' });
    const ipaInput = h('input', { class: 'field-input', type: 'text', value: draft ? draft.ipa : (ed && ed.ipa) || '', placeholder: 'auto: /' + autoIpa + '/', autocapitalize: 'off', spellcheck: 'false' });
    const pos = h('input', { class: 'field-input', type: 'text', value: draft ? draft.pos : (ed && ed.pos) || '', placeholder: entry.pos || '' });
    const defs = h('textarea', { class: 'field-area', rows: '6' });
    defs.value = draft
      ? draft.defs
      : ed && Array.isArray(ed.definitions) && ed.definitions.length
        ? ed.definitions.join('\n')
        : (entry.d || []).join('\n');
    box._fields = { headword, pron, ipa: ipaInput, pos, defs };
    box.dataset.key = key;
    for (const el of [headword, pron, ipaInput, pos, defs]) {
      el.addEventListener('input', () => { editorDirty = true; });
    }
    const refreshAutoIpa = () => {
      const word = headword.value.trim() || hw.k || entry.w;
      ipaInput.placeholder = 'auto: /' + ipa(word) + '/';
    };
    headword.addEventListener('input', refreshAutoIpa);
    const previewState = () => {
      const originalWord = hw.k || entry.w || '';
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
    const listenBtn = h(
      'button',
      {
        class: 'btn',
        type: 'button',
        title: 'Play the current word audio',
        onclick: () => {
          const p = previewState();
          previewListen(p.word, p.ipaText, p.ipaOverride, p.originalKey, p.forceEdited);
        },
      },
      'Listen'
    );
    const testIpaBtn = h(
      'button',
      {
        class: 'btn',
        type: 'button',
        title: 'Hear the IPA in this form with online Google audio (built-in tones if offline)',
        onclick: (ev) => {
          ev.preventDefault();
          previewIpaSound(previewState().ipaText);
        },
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
              onclick: () =>
                openSourceSnapshot({
                  ord: (hw && hw.ord) || entry.ord,
                  word: hw.k || entry.w,
                  page: entry.pg,
                }),
            },
            '📖',
            'Source'
          )
        : null;
    const approveBtn = h(
      'button',
      {
        class: 'btn review-approve',
        type: 'button',
        title: 'Mark the production audio as approved',
      },
      '✓ Approve'
    );
    const rejectBtn = h(
      'button',
      {
        class: 'btn review-reject',
        type: 'button',
        title: 'Reject the production audio and queue it for review',
      },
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
      if (typeof onReviewChange === 'function') onReviewChange();
      toast(statusValue === 'approved' ? 'Audio approved' : 'Audio rejected — queued for review');
    };
    approveBtn.addEventListener('click', () => decideAudio('approved'));
    rejectBtn.addEventListener('click', () => decideAudio('rejected'));
    paintReview();

    const status = h('p', { class: 'field-status', text: draft ? 'Restored your unsaved draft.' : ed ? 'Edited. The word page shows this version.' : '' });
    const saveBtn = h('button', { class: 'btn primary', type: 'button' }, ed ? 'Save changes' : 'Save correction');
    const removeBtn = ed
      ? h(
          'button',
          {
            class: 'btn',
            type: 'button',
            onclick: async () => {
              if (!confirm('Remove the correction and show the printed 2011 entry again?')) return;
              status.textContent = 'Removing…';
              try {
                await sb.remove('word_edits', 'headword_key=eq.' + encodeURIComponent(key));
                editorDraft = null;
                await loadEdits(true);
                toast('Correction removed');
                paintEditor();
              } catch (err) {
                status.textContent = 'Could not remove: ' + err.message;
              }
            },
          },
          'Remove correction'
        )
      : null;

    saveBtn.addEventListener('click', async () => {
      const list = defs.value
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        headword_key: key,
        letter: hw.l,
        headword_orig: entry.w,
        headword: headword.value.trim() || null,
        definitions: list.length ? list : null,
        pronunciation: pron.value.trim() || null,
        ipa: cleanIpa(ipaInput.value) || null,
        pos: pos.value.trim() || null,
      };
      // Write nothing when the form matches the printed entry.
      if (!differsFromEntry(payload, entry)) {
        status.textContent = 'No changes to save';
        toast('No changes to save');
        return;
      }
      payload.updated_at = new Date().toISOString();
      saveBtn.disabled = true;
      status.textContent = 'Saving…';
      try {
        await sb.upsert('word_edits', payload, 'headword_key');
        editorDraft = null;
        await loadEdits(true);
        toast('Saved');
        paintEditor();
        const s = box.querySelector('.field-status');
        if (s) s.textContent = 'Saved ✓  Readers will see this.';
      } catch (err) {
        const ipaHint = /ipa/i.test(err.message) && /column/i.test(err.message)
          ? ' Run the ipa column migration in supabase/schema.sql first.'
          : '';
        status.textContent = 'Not saved: ' + err.message + ipaHint;
        saveBtn.disabled = false;
      }
    });

    const imgs = h('div', { class: 'img-block' });

    box.replaceChildren(
      h(
        'div',
        { class: 'editor-head' },
        h('h2', { class: 'editor-title', text: entry.w }),
        ed && ed.headword ? h('span', { class: 'badge', text: 'edited' }) : null,
        h('span', { class: 'editor-key', text: hw.l + ' · entry ' + (hw.i + 1) })
      ),
      h('p', { class: 'note', text: 'Original 2011 definition: ' + (entry.d || []).join(' ') }),
      h(
        'div',
        { class: 'form-grid' },
        field('Corrected headword', headword, 'Leave empty to keep the 2011 spelling.'),
        field('Pronunciation', pron),
        ipaField(ipaInput, testIpaBtn, 'Optional. Leave empty for automatic IPA: /' + autoIpa + '/. Press Test IPA to hear the IPA currently in the field (online Google preview; tones if offline). Used for display and the IPA fallback audio; saved Google audio still uses the headword.'),
        field('Part of speech', pos),
        field('Definitions', defs, 'One definition per line. Leave as it is to keep the 2011 text.')
      ),
      h('div', { class: 'admin-actions' }, saveBtn, listenBtn, approveBtn, rejectBtn, sourceBtn, removeBtn),
      h('div', { class: 'audio-review-line' }, reviewStatus),
      status,
      imgs
    );
    paintImages(imgs, key);
  }
}

function paintImages(box, key) {
  const list = h('div', { class: 'img-list' });
  const status = h('p', { class: 'field-status' });
  const file = h('input', { class: 'field-input', type: 'file', accept: 'image/*', multiple: 'multiple' });
  const caption = h('input', { class: 'field-input', type: 'text', placeholder: 'Caption (optional)' });
  const uploadBtn = h('button', { class: 'btn primary', type: 'button' }, 'Upload image');

  function paint() {
    const imgs = imagesFor(key);
    list.replaceChildren();
    if (!imgs.length) list.append(h('p', { class: 'note', text: 'No images for this word yet.' }));
    for (const img of imgs) {
      list.append(
        h(
          'div',
          { class: 'img-row' },
          h('img', { class: 'thumb', src: imageUrl(img.storage_path), alt: img.caption || '' }),
          h('span', { class: 'img-caption', text: img.caption || 'No caption' }),
          h(
            'button',
            {
              class: 'btn small',
              type: 'button',
              onclick: async () => {
                if (!confirm('Delete this image?')) return;
                status.textContent = 'Deleting…';
                try {
                  await sb.remove('word_images', 'id=eq.' + img.id);
                  await sb.removeObjects('word-images', [img.storage_path]).catch(() => {});
                  await loadEdits(true);
                  status.textContent = 'Image deleted.';
                  paint();
                } catch (err) {
                  status.textContent = 'Could not delete: ' + err.message;
                }
              },
            },
            'Delete'
          )
        )
      );
    }
  }

  uploadBtn.addEventListener('click', async () => {
    const files = [...(file.files || [])];
    if (!files.length) {
      status.textContent = 'Choose an image first.';
      return;
    }
    uploadBtn.disabled = true;
    let failed = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (f.size > 8 * 1024 * 1024) {
        failed++;
        status.textContent = '“' + f.name + '” is larger than 8 MB.';
        continue;
      }
      status.textContent = 'Uploading ' + (i + 1) + ' of ' + files.length + '…';
      try {
        const path = safePath(key) + '/' + Date.now() + '-' + (safePath(f.name) || 'image.jpg');
        await sb.upload('word-images', path, f);
        await sb.insert('word_images', {
          headword_key: key,
          storage_path: path,
          caption: caption.value.trim() || null,
          sort_order: imagesFor(key).length + i,
        });
      } catch (err) {
        failed++;
        status.textContent = 'Upload failed: ' + err.message;
      }
    }
    await loadEdits(true);
    paint();
    file.value = '';
    caption.value = '';
    if (!failed) status.textContent = 'Image saved ✓';
    uploadBtn.disabled = false;
  });

  paint();
  box.append(
    h('div', { class: 'section-title' }, 'Images'),
    list,
    h('div', { class: 'upload-row' }, file, caption),
    h('div', { class: 'admin-actions' }, uploadBtn),
    status
  );
}

/* blog ------------------------------------------------------------------ */

function coverUrl(path) {
  return path ? sb.publicUrl('blog-images', path) : '';
}

async function renderBlogTab(box, alive) {
  box.replaceChildren(h('p', { class: 'note', text: 'Loading posts…' }));
  let posts = [];
  try {
    posts = await sb.select('posts', 'select=*&order=created_at.desc');
  } catch (err) {
    box.replaceChildren(errBox('Could not load posts. ' + err.message));
    return;
  }
  if (!alive()) return;
  box.replaceChildren();

  const reload = () => renderBlogTab(box, alive);
  box.append(
    h(
      'div',
      { class: 'admin-toolbar' },
      h('p', { class: 'note', text: 'Drafts stay hidden. Publishing shows the post at #/blog.' }),
      h('button', { class: 'btn primary', type: 'button', onclick: () => openPostEditor(box, null, reload) }, '+ New post')
    )
  );

  const list = h('div', { class: 'admin-posts' });
  if (!posts.length) list.append(h('p', { class: 'note', text: 'No posts yet.' }));
  for (const post of posts) {
    const statusText = post.published ? 'Published' : 'Draft';
    list.append(
      h(
        'div',
        { class: 'admin-post' },
        coverUrl(post.cover_image)
          ? h('img', { class: 'thumb', src: coverUrl(post.cover_image), alt: '' })
          : h('div', { class: 'thumb thumb-empty' }),
        h(
          'div',
          { class: 'admin-post-main' },
          h('div', { class: 'admin-post-title', text: post.title }),
          h('div', { class: 'admin-post-meta', text: '/' + post.slug + ' · ' + statusText })
        ),
        h(
          'div',
          { class: 'admin-post-actions' },
          h('button', { class: 'btn small', type: 'button', onclick: () => openPostEditor(box, post, reload) }, 'Edit'),
          h(
            'button',
            {
              class: 'btn small',
              type: 'button',
              onclick: async () => {
                try {
                  await sb.update('posts', 'id=eq.' + post.id, {
                    published: !post.published,
                    published_at: post.published ? post.published_at : new Date().toISOString(),
                  });
                  toast(post.published ? 'Unpublished' : 'Published');
                  reload();
                } catch (err) {
                  alert('Could not change this post: ' + err.message);
                }
              },
            },
            post.published ? 'Unpublish' : 'Publish'
          ),
          h(
            'button',
            {
              class: 'btn small',
              type: 'button',
              onclick: async () => {
                if (!confirm('Delete this post for good?')) return;
                try {
                  await sb.remove('posts', 'id=eq.' + post.id);
                  toast('Post deleted');
                  reload();
                } catch (err) {
                  alert('Could not delete this post: ' + err.message);
                }
              },
            },
            'Delete'
          )
        )
      )
    );
  }
  box.append(list);
}

function openPostEditor(box, post, reload) {
  const title = h('input', { class: 'field-input', type: 'text', value: post ? post.title : '', placeholder: 'Post title' });
  const slug = h('input', { class: 'field-input', type: 'text', value: post ? post.slug : '', placeholder: 'post-address' , autocapitalize: 'off', spellcheck: 'false' });
  const body = h('textarea', { class: 'field-area tall', rows: '14' });
  body.value = post ? post.body || '' : '';
  const published = h('input', { type: 'checkbox' });
  published.checked = post ? Boolean(post.published) : false;
  const cover = h('input', { class: 'field-input', type: 'file', accept: 'image/*' });
  const status = h('p', { class: 'field-status' });
  let coverPath = post ? post.cover_image || '' : '';
  const coverPreview = h('div', { class: 'cover-preview' });

  function paintCover() {
    coverPreview.replaceChildren(
      coverPath
        ? h(
            'div',
            { class: 'img-row' },
            h('img', { class: 'thumb', src: coverUrl(coverPath), alt: '' }),
            h(
              'button',
              {
                class: 'btn small',
                type: 'button',
                onclick: () => {
                  coverPath = '';
                  paintCover();
                },
              },
              'Remove cover'
            )
          )
        : h('p', { class: 'note', text: 'No cover image.' })
    );
  }
  paintCover();

  const uploadCover = h('button', { class: 'btn', type: 'button' }, 'Upload cover');
  uploadCover.addEventListener('click', async () => {
    const f = (cover.files || [])[0];
    if (!f) {
      status.textContent = 'Choose an image first.';
      return;
    }
    uploadCover.disabled = true;
    status.textContent = 'Uploading cover…';
    try {
      const path = 'covers/' + Date.now() + '-' + (safePath(f.name) || 'cover.jpg');
      await sb.upload('blog-images', path, f);
      if (coverPath) await sb.removeObjects('blog-images', [coverPath]).catch(() => {});
      coverPath = path;
      paintCover();
      status.textContent = 'Cover uploaded.';
    } catch (err) {
      status.textContent = 'Upload failed: ' + err.message;
    }
    cover.value = '';
    uploadCover.disabled = false;
  });

  const saveBtn = h('button', { class: 'btn primary', type: 'button' }, post ? 'Save post' : 'Create post');
  saveBtn.addEventListener('click', async () => {
    const t = title.value.trim();
    if (!t) {
      status.textContent = 'A title is needed.';
      return;
    }
    const s = slugify(slug.value.trim() || t);
    const isPublished = published.checked;
    const payload = {
      slug: s,
      title: t,
      body: body.value,
      cover_image: coverPath || null,
      published: isPublished,
      published_at: isPublished ? (post && post.published_at) || new Date().toISOString() : null,
    };
    saveBtn.disabled = true;
    status.textContent = 'Saving…';
    try {
      if (post && post.id) await sb.update('posts', 'id=eq.' + post.id, payload);
      else await sb.insert('posts', payload);
      toast('Saved');
      status.textContent = 'Saved ✓';
      reload();
    } catch (err) {
      status.textContent = 'Not saved: ' + err.message;
      saveBtn.disabled = false;
    }
  });

  const cancel = h(
    'button',
    { class: 'btn', type: 'button', onclick: () => renderBlogTab(box, () => true) },
    'Back to posts'
  );

  box.replaceChildren(
    h('div', { class: 'editor-head' }, h('h2', { class: 'editor-title', text: post ? 'Edit post' : 'New post' })),
    h(
      'div',
      { class: 'form-grid' },
      field('Title', title),
      field('Address (slug)', slug, 'Leave empty to make it from the title. Example: new-post.'),
      field('Body (markdown)', body, 'Bold **text**, italic *text*, [link](https://…), # heading, - list, > quote, ![image](https://…)'),
      field('Cover image', cover),
      h('div', { class: 'admin-actions' }, uploadCover),
      coverPreview,
      h('label', { class: 'check' }, published, h('span', { text: 'Published' }))
    ),
    h('div', { class: 'admin-actions' }, saveBtn, cancel),
    status
  );
  box.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

/* account ---------------------------------------------------------------- */

function renderAccount(body) {
  const current = h('input', { class: 'field-input', type: 'password', autocomplete: 'current-password' });
  const next = h('input', { class: 'field-input', type: 'password', autocomplete: 'new-password' });
  const confirm = h('input', { class: 'field-input', type: 'password', autocomplete: 'new-password' });
  const status = h('p', { class: 'field-status' });
  const button = h('button', { class: 'btn primary', type: 'submit' }, 'Change password');

  const form = h(
    'form',
    {
      class: 'admin-form narrow',
      onsubmit: async (e) => {
        e.preventDefault();
        status.textContent = '';
        if (next.value.length < 6) {
          status.textContent = 'The new password must be at least 6 characters.';
          return;
        }
        if (next.value !== confirm.value) {
          status.textContent = 'The new passwords do not match.';
          return;
        }
        button.disabled = true;
        status.textContent = 'Changing…';
        try {
          await sb.signIn(sb.adminEmail(), current.value);
          await sb.changePassword(next.value);
          status.textContent = 'Password changed.';
          toast('Password changed');
          form.reset();
        } catch (err) {
          status.textContent = 'Could not change the password: ' + err.message;
        } finally {
          button.disabled = false;
        }
      },
    },
    h('p', { class: 'note', text: 'Signed in as ' + (sb.adminEmail() || 'the admin') + '.' }),
    passwordField('Current password', current),
    passwordField('New password', next, 'At least 6 characters.'),
    passwordField('Confirm new password', confirm),
    h('div', { class: 'admin-actions' }, button),
    status
  );

  body.append(h('h2', { class: 'admin-title', text: 'Account' }), form);
}

/* new word --------------------------------------------------------------- */

function openNewWordEditor(box, alive) {
  if (!confirmDiscard()) return;
  editorDirty = false;
  const letter = h(
    'select',
    { class: 'field-input' },
    ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l) => h('option', { value: l }, l))
  );
  const word = h('input', { class: 'field-input', type: 'text', placeholder: 'Headword' });
  const pron = h('input', { class: 'field-input', type: 'text', placeholder: 'Pronunciation (optional)' });
  const ipaInput = h('input', { class: 'field-input', type: 'text', placeholder: 'IPA override (optional)', autocapitalize: 'off', spellcheck: 'false' });
  const pos = h('input', { class: 'field-input', type: 'text', placeholder: 'n., adj., v. … (optional)' });
  const defs = h('textarea', { class: 'field-area', rows: '5', placeholder: 'One definition per line' });
  for (const el of [letter, word, pron, ipaInput, pos, defs]) {
    el.addEventListener('input', () => { editorDirty = true; });
  }
  const status = h('p', { class: 'field-status' });
  const save = h('button', { class: 'btn primary', type: 'submit' }, 'Save word');
  const previewState = () => {
    const w = word.value.trim();
    const typedIpa = cleanIpa(ipaInput.value);
    return { word: w, ipaText: typedIpa || ipa(w), ipaOverride: Boolean(typedIpa) };
  };
  const listenBtn = h(
    'button',
    {
      class: 'btn',
      type: 'button',
      title: 'Play the current word audio',
      onclick: () => {
        const p = previewState();
        if (!p.word) {
          status.textContent = 'Write the headword first.';
          return;
        }
        previewListen(p.word, p.ipaText, p.ipaOverride);
      },
    },
    'Listen'
  );
  const testIpaBtn = h(
    'button',
    {
      class: 'btn',
      type: 'button',
      title: 'Hear the IPA in this form with online Google audio (built-in tones if offline)',
      onclick: (ev) => {
        ev.preventDefault();
        const p = previewState();
        if (!p.ipaText) {
          status.textContent = 'Write a headword or IPA first.';
          return;
        }
        previewIpaSound(p.ipaText);
      },
    },
    '🔊 Test IPA'
  );

  const form = h(
    'form',
    {
      class: 'admin-form narrow',
      onsubmit: async (e) => {
        e.preventDefault();
        if (!alive()) return;
        const headword = word.value.trim();
        const lines = defs.value.split('\n').map((line) => line.trim()).filter(Boolean);
        if (!headword) {
          status.textContent = 'Write the headword.';
          return;
        }
        if (!lines.length) {
          status.textContent = 'Write at least one definition.';
          return;
        }
        save.disabled = true;
        status.textContent = 'Saving…';
        try {
          await sb.upsert(
            'word_edits',
            {
              headword_key: letter.value + '|' + headword.toLowerCase(),
              letter: letter.value,
              headword_orig: headword,
              headword,
              definitions: lines,
              pronunciation: pron.value.trim(),
              ipa: cleanIpa(ipaInput.value) || null,
              pos: pos.value.trim(),
              is_addition: true,
              source: 'admin',
            },
            'headword_key'
          );
          clearCache();
          await loadEdits(true);
          status.textContent = 'Saved. Search it above to open its page.';
          toast('Word added');
          form.reset();
        } catch (err) {
          const ipaHint = /ipa/i.test(err.message) && /column/i.test(err.message)
            ? ' Run the ipa column migration in supabase/schema.sql first.'
            : '';
          status.textContent = 'Could not save: ' + err.message + ipaHint;
        } finally {
          save.disabled = false;
        }
      },
    },
    h('h2', { class: 'admin-title', text: 'New word' }),
    h('p', { class: 'note', text: 'This adds a word that is not in the printed 2011 dictionary. It is kept separately from the printed entries.' }),
    field('Letter', letter),
    field('Headword', word),
    field('Pronunciation', pron),
    ipaField(ipaInput, testIpaBtn, 'Optional. Press Test IPA to hear the IPA currently in the field (online Google preview; tones if offline). Used for display and the IPA fallback audio; saved Google audio still uses the headword.'),
    field('Part of speech', pos),
    field('Definitions', defs, 'One definition per line.'),
    h('div', { class: 'admin-actions' }, save, listenBtn),
    status
  );

  box.replaceChildren(form);
  word.focus();
}
