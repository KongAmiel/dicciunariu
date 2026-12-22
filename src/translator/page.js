// The /translate page and the /translate/test page.
//
// The page only shows what the engine and the dictionary give it. It never
// makes up a Kapampangan word. When a word is missing, it shows dictionary
// choices and says that the translator did not guess.

import { h } from '../ui.js';
import { searchDefinitions, searchHeadwords, findHeadwords, entryByOrd, topWord, state } from '../data.js';
import { signedIn } from '../supabase.js';
import { loadCorrections, saveCorrection, updateCorrection, deleteCorrection, correctionsCsv, syncCorrections } from '../corrections.js';
import { translateSentence, detectDirection } from './engine.js';
import { TEST_CASES, REVERSE_CASES } from './tests.js';
import { translateToKapampangan, translateToEnglish } from './engine.js';

const SHORT = (text, n = 110) => {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
};

function entryLink(hw, label) {
  return h('a', { class: 'tr-choice-link', href: '#/w/' + hw.l + '/' + hw.i, text: label });
}

function englishChoices(word) {
  const matches = searchDefinitions(word, 8);
  if (!matches.length) return null;
  const box = h('div', { class: 'tr-choices' });
  for (const m of matches) {
    const e = entryByOrd.get(String(m.hw.ord)) || {};
    const kp = topWord(m.hw) || e.w || '';
    box.append(
      h(
        'a',
        { class: 'tr-choice', href: '#/w/' + m.hw.l + '/' + m.hw.i },
        h('b', { text: kp }),
        h('span', { text: SHORT(e.d?.[m.defIndex] || e.d?.[0] || '', 90) }),
        h('small', { text: 'entry ' + m.hw.ord })
      )
    );
  }
  return box;
}

function kapampanganChoices(word) {
  const found = findHeadwords(word);
  if (!found.length) return null;
  const box = h('div', { class: 'tr-choices' });
  for (const hw of found.slice(0, 8)) {
    const e = entryByOrd.get(String(hw.ord)) || {};
    box.append(
      h(
        'a',
        { class: 'tr-choice', href: '#/w/' + hw.l + '/' + hw.i },
        h('b', { text: topWord(hw) || e.w || word }),
        h('span', { text: SHORT(e.d?.[0] || '', 90) }),
        h('small', { text: 'entry ' + hw.ord })
      )
    );
  }
  return box;
}

function unknownBlock(unknown) {
  const wrap = h('div', { class: 'tr-unknown' });
  wrap.append(
    h('p', { class: 'tr-warning' }, h('b', { text: 'Not in the sentence lexicon. ' }), 'The translator did not guess. These dictionary meanings are the choices:')
  );
  for (const u of unknown) {
    wrap.append(h('div', { class: 'section-title', text: '“' + u.word + '”' }));
    const box = u.lang === 'kp' ? kapampanganChoices(u.word) : englishChoices(u.word);
    wrap.append(box || h('p', { class: 'note', text: 'No dictionary entry contains this word. Check the spelling, or search the dictionary.' }));
  }
  return wrap;
}

function whyPanel(why) {
  if (!why) return null;
  const rows = [
    ['Sentence type', why.sentenceType],
    ['Aspect', why.aspect],
    ['Focus', why.focus],
    ['Affix', why.affix],
    ['Pronoun set', why.pronounSet],
    ['Markers', why.markers.length ? why.markers.join(' · ') : 'none'],
  ];
  return h(
    'section',
    { class: 'tr-build tr-why' },
    h('h2', { class: 'tr-build-title', text: 'Why this shape' }),
    h(
      'dl',
      { class: 'tr-why-list' },
      ...rows.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: v || '—' })])
    ),
    h('p', { class: 'note', text: 'These are the rules the engine used. The rule file can be edited one rule at a time.' })
  );
}

function rulesPanel(rules) {
  if (!rules || !rules.length) return null;
  return h(
    'details',
    { class: 'tr-rules' },
    h('summary', { text: 'Rules used (' + rules.length + ')' }),
    h(
      'ul',
      { class: 'tr-build-list' },
      ...rules.map((r) => h('li', {}, h('b', { text: r.group }), ' — ' + r.text))
    )
  );
}

function dictionaryCheck(sentence) {
  const tokens = String(sentence || '').split(/\s+/).map((t) => t.replace(/[^A-Za-zÀ-ÿ-]/g, '')).filter(Boolean);
  const seen = new Set();
  const rows = [];
  for (const t of tokens) {
    const key = t.toLowerCase();
    if (seen.has(key) || key.length < 3) continue;
    seen.add(key);
    const found = findHeadwords(t);
    if (found.length > 1) {
      rows.push(
        h(
          'div',
          { class: 'tr-ambig' },
          h('b', { text: t }),
          h('span', { text: ' has ' + found.length + ' dictionary entries: ' }),
          ...found.slice(0, 4).map((hw, i) => [
            i ? h('span', { text: ', ' }) : null,
            entryLink(hw, topWord(hw) + ' (' + hw.ord + ')'),
          ])
        )
      );
    }
  }
  if (!rows.length) return null;
  return h(
    'section',
    { class: 'tr-build' },
    h('h2', { class: 'tr-build-title', text: 'Dictionary meanings for words in this sentence' }),
    h('p', { class: 'note', text: 'More than one entry matches. Open the entry to check the meaning the owner intends.' }),
    ...rows
  );
}

/* Corrections (admin only) ---------------------------------------------- */

function correctionBox(inputText, res, refresh) {
  if (!signedIn()) return null;
  const status = h('p', { class: 'note' });
  const area = h('textarea', { class: 'tr-input', rows: '3', placeholder: 'One translation per line…', 'aria-label': 'Corrected translation' });
  area.value = res.sentence || '';
  const note = h('input', { class: 'tr-input', type: 'text', placeholder: 'Ano ang mali? (optional)' });
  const form = h(
    'div',
    { class: 'tr-correction', hidden: true },
    h('p', { class: 'note', text: 'Correct translation (you are the native speaker). Put each valid translation on its own line.' }),
    area,
    note,
    h(
      'div',
      { class: 'actions' },
      h(
        'button',
        {
          class: 'btn primary',
          type: 'button',
          onclick: () => {
            if (!area.value.trim()) {
              status.textContent = 'Write the corrected translation first.';
              return;
            }
            saveCorrection({
              input: inputText,
              direction: res.direction,
              output: res.sentence || '',
              corrected: area.value.trim(),
              note: note.value.trim(),
            });
            form.hidden = true;
            status.textContent = 'Saved on this device.';
            refresh();
          },
        },
        'Save'
      ),
      h('button', { class: 'btn', type: 'button', onclick: () => { form.hidden = true; } }, 'Cancel')
    )
  );

  return h(
    'div',
    { class: 'tr-build tr-correct' },
    h(
      'div',
      { class: 'actions' },
      h(
        'button',
        { class: 'btn', type: 'button', onclick: () => { form.hidden = !form.hidden; if (!form.hidden) area.focus(); } },
        'Something wrong? Correct it'
      )
    ),
    form,
    status
  );
}

/* Daily five (admin only) ----------------------------------------------- */

function dailyFive(refresh) {
  if (!signedIn()) return null;

  const today = new Date().toISOString().slice(0, 10);
  const hash = (s) => [...s].reduce((acc, ch) => ((acc << 5) - acc + ch.charCodeAt(0)) | 0, 7);
  const pool = [...new Set(TEST_CASES.map((t) => t.en))];
  const shuffled = [...pool].sort((a, b) => hash(a + today) - hash(b + today));
  const CUSTOM_KEY = 'dicciunariu.daily.custom.v1';

  const readCustom = () => {
    try {
      const all = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '{}');
      const items = Array.isArray(all[today]) ? all[today] : [];
      return items
        .map((item) => (typeof item === 'string' ? { text: item, dir: 'en-kp' } : item))
        .filter((item) => item && item.text);
    } catch {
      return [];
    }
  };
  const writeCustom = (items) => {
    try {
      const all = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '{}');
      all[today] = items;
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(all));
    } catch {}
  };

  const doneSet = () =>
    new Set(
      loadCorrections()
        .filter((c) => c.note === 'daily five' && c.createdAt.startsWith(today))
        .map((c) => (c.direction || 'en-kp') + '|' + c.input)
    );

  const wrap = h(
    'section',
    { class: 'tr-build' },
    h('h2', { class: 'tr-build-title', text: 'Daily five · ' + today }),
    h('p', { class: 'note', text: 'Translate into Kapampangan or English. Only you can see this. Add a box for each valid translation; the back translation appears as you type.' })
  );

  const list = h('div');
  let offset = 0;

  function itemNode(item, finished) {
    const en = item.text;
    const dir = item.dir === 'kp-en' ? 'kp-en' : 'en-kp';
    const isDone = finished.has(dir + '|' + en);
    const boxes = h('div', { class: 'tr-inputs' });
    const status = h('small', { class: 'note' });
    const back = h('small', { class: 'note' });
    const save = h('button', { class: 'btn small', type: 'button' }, 'Save');
    const add = h('button', { class: 'btn small', type: 'button' }, '+ Add translation');

    const collect = () => [...boxes.querySelectorAll('input')].map((x) => x.value.trim()).filter(Boolean);
    const updateBack = () => {
      const first = collect()[0] || '';
      if (!first) {
        back.textContent = '';
        return;
      }
      const reverse = dir === 'en-kp' ? translateToEnglish(first) : translateToKapampangan(first);
      back.textContent = 'Back translation: ' + (reverse.ok ? reverse.sentence : '(the engine cannot read it yet)');
    };
    const addBox = () => {
      const input = h('input', {
        class: 'tr-input',
        type: 'text',
        placeholder: boxes.children.length
          ? 'Another translation…'
          : dir === 'en-kp'
            ? 'Kapampangan translation…'
            : 'English translation…',
      });
      input.addEventListener('input', updateBack);
      input.disabled = isDone;
      boxes.append(input);
      return input;
    };

    addBox();
    add.onclick = () => {
      if (!isDone) addBox().focus();
    };
    if (isDone) {
      save.disabled = true;
      add.disabled = true;
      status.textContent = 'Already saved today.';
    }

    save.onclick = () => {
      const values = collect();
      if (!values.length) {
        status.textContent = 'Write the translation first.';
        return;
      }
      const engine = dir === 'en-kp' ? translateToKapampangan(en) : translateToEnglish(en);
      const reverse = dir === 'en-kp' ? translateToEnglish(values[0]) : translateToKapampangan(values[0]);
      saveCorrection({
        input: en,
        direction: dir,
        output: engine.ok ? engine.sentence : '',
        corrected: values.join('\n'),
        note: 'daily five',
      });
      for (const box of boxes.querySelectorAll('input')) box.disabled = true;
      save.disabled = true;
      add.disabled = true;
      status.textContent = 'Saved. Engine: ' + (engine.ok ? engine.sentence : '(no output)');
      back.textContent = 'Back translation: ' + (reverse.ok ? reverse.sentence : '(the engine cannot read it yet)');
      refresh();
    };

    return h(
      'div',
      { class: 'tr-daily-item' },
      h('div', { class: 'tr-daily-en', text: en, lang: dir === 'en-kp' ? 'en' : 'pam' }),
      boxes,
      h('div', { class: 'actions' }, save, add),
      status,
      back
    );
  }

  function renderList() {
    const finished = doneSet();
    list.replaceChildren();
    const generated = Array.from({ length: 5 }, (_, i) => ({
      text: shuffled[(offset + i) % shuffled.length],
      dir: 'en-kp',
    }));
    const seen = new Set();
    for (const item of [...generated, ...readCustom()]) {
      const key = item.dir + '|' + item.text;
      if (seen.has(key)) continue;
      seen.add(key);
      list.append(itemNode(item, finished));
    }
  }

  const customInput = h('input', {
    class: 'tr-input',
    type: 'text',
    placeholder: 'Add your own English or Kapampangan sentence…',
  });
  const customDir = h(
    'select',
    { class: 'field-input tr-dir-select', 'aria-label': 'Direction of the custom sentence' },
    h('option', { value: 'en-kp' }, 'English → Kapampangan'),
    h('option', { value: 'kp-en' }, 'Kapampangan → English')
  );
  const customAdd = h('button', { class: 'btn', type: 'button' }, 'Add sentence');
  customAdd.addEventListener('click', () => {
    const value = customInput.value.trim();
    if (!value) return;
    const items = readCustom();
    if (!items.some((item) => item.text === value && item.dir === customDir.value)) {
      items.push({ text: value, dir: customDir.value });
      writeCustom(items);
    }
    customInput.value = '';
    renderList();
  });

  const more = h('button', { class: 'btn', type: 'button', onclick: () => { offset += 5; renderList(); } }, 'Generate 5 more');
  renderList();
  wrap.append(
    list,
    h('div', { class: 'actions tr-daily-tools' }, more, customInput, customDir, customAdd)
  );
  return wrap;
}

export function renderTranslate(view) {  const stateUi = { dir: 'en-kp', auto: true };

  const dirWrap = h('div', { class: 'dir-switch tr-dir', role: 'group', 'aria-label': 'Translation direction' });
  const btnEn = h('button', { class: 'dir-opt', type: 'button' }, 'English → Kapampangan');
  const btnKp = h('button', { class: 'dir-opt', type: 'button' }, 'Kapampangan → English');
  dirWrap.append(btnEn, btnKp);

  const input = h('textarea', {
    id: 'tr-sentence',
    class: 'tr-input',
    rows: '2',
    placeholder: 'Type an English sentence, for example: I ate the fish',
    'aria-label': 'Type a sentence to translate',
    autocomplete: 'off',
    autocapitalize: 'sentences',
    autocorrect: 'off',
    spellcheck: 'false',
    enterkeyhint: 'go',
  });
  const go = h('button', { class: 'tr-go', type: 'submit' }, 'Translate');
  const form = h('form', { class: 'tr-sentence-form tr-form' }, input, go);
  const suggestList = h('div', { class: 'tr-suggest-list' });
  const suggest = h('div', { class: 'tr-suggest', hidden: true }, suggestList);

  function updateSuggestions() {
    const text = input.value;
    const match = text.match(/([A-Za-zÀ-ÿñÑ'-]+)$/);
    const token = match ? match[1] : '';
    suggestList.replaceChildren();
    if (token.length < 2) {
      suggest.hidden = true;
      return;
    }
    const found = searchHeadwords(token, 6);
    if (!found.length) {
      suggest.hidden = true;
      return;
    }
    for (const { hw } of found) {
      const shown = topWord(hw) || hw.w;
      const entry = entryByOrd.get(String(hw.ord)) || {};
      suggestList.append(
        h(
          'button',
          {
            class: 'tr-sugg',
            type: 'button',
            onclick: () => {
              input.value = text.slice(0, text.length - token.length) + shown;
              input.focus();
              updateSuggestions();
            },
          },
          h('span', { class: 'tr-sugg-word', text: shown }),
          h('span', { class: 'tr-sugg-def', text: (entry.d && entry.d[0]) || '' })
        )
      );
    }
    suggest.hidden = false;
  }

  input.addEventListener('input', updateSuggestions);
  const out = h('div', { class: 'tr-out tr-sentence-out', 'aria-live': 'polite' });

  // Corrections are visible only to the signed-in owner and stay on this device.
  const canCorrect = signedIn();
  const correctionsList = h('div', { class: 'tr-correction-list' });
  const correctionsSummary = h('summary', { text: 'Saved corrections' });

  function refreshCorrections() {
    const list = loadCorrections();
    correctionsSummary.textContent = 'Saved corrections (' + list.length + ')';
    correctionsList.replaceChildren();
    if (!list.length) {
      correctionsList.append(h('p', { class: 'note', text: 'No corrections yet.' }));
      return;
    }
    for (const c of list.slice(0, 50)) {
      const area = h('textarea', { class: 'tr-input', rows: '2', 'aria-label': 'Corrected translation' });
      area.value = c.corrected;
      const noteInput = h('input', { class: 'tr-input', type: 'text', placeholder: 'Note' });
      noteInput.value = c.note || '';
      const editor = h(
        'div',
        { class: 'tr-correction', hidden: true },
        area,
        noteInput,
        h(
          'div',
          { class: 'actions' },
          h(
            'button',
            {
              class: 'btn small',
              type: 'button',
              onclick: () => {
                updateCorrection(c.id, { corrected: area.value.trim(), note: noteInput.value.trim() });
                refreshCorrections();
              },
            },
            'Save'
          ),
          h('button', { class: 'btn small', type: 'button', onclick: () => { editor.hidden = true; } }, 'Cancel')
        )
      );
      correctionsList.append(
        h(
          'div',
          { class: 'tr-correction-item' },
          h('div', { class: 'tr-correction-head' }, h('b', { text: c.input }), h('span', { text: ' → ' + String(c.corrected).split('\n').map((line) => line.trim()).filter(Boolean).join(' · ') })),
          h('small', { text: `${c.direction} · ${new Date(c.createdAt).toLocaleString()}${c.note ? ' · ' + c.note : ''}` }),
          h(
            'div',
            { class: 'actions' },
            h('button', { class: 'btn small', type: 'button', onclick: () => { editor.hidden = !editor.hidden; if (!editor.hidden) area.focus(); } }, 'Edit'),
            h('button', { class: 'btn small', type: 'button', onclick: () => { deleteCorrection(c.id); refreshCorrections(); } }, 'Delete')
          ),
          editor
        )
      );
    }
  }

  const syncStatus = h('p', { class: 'note' });
  const syncBtn = h('button', { class: 'btn', type: 'button' }, 'Sync now');
  syncBtn.addEventListener('click', async () => {
    syncStatus.textContent = 'Syncing…';
    const res = await syncCorrections();
    syncStatus.textContent = res.ok
      ? `Synced: ${res.pushed} pushed, ${res.pulled} pulled, ${res.total} total.`
      : 'Sync failed: ' + res.message;
    refreshCorrections();
  });

  const correctionsPanel = canCorrect
    ? h(
        'details',
        { class: 'tr-build' },
        correctionsSummary,
        correctionsList,
        h(
          'div',
          { class: 'actions' },
          syncBtn,
          h(
            'button',
            {
              class: 'btn',
              type: 'button',
              onclick: () => {
                const blob = new Blob([correctionsCsv()], { type: 'text/csv;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'dicciunariu-corrections.csv';
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
              },
            },
            'Export CSV'
          )
        ),
        syncStatus
      )
    : null;
  if (canCorrect) refreshCorrections();
  const dailyPanel = canCorrect ? dailyFive(refreshCorrections) : null;

  const examples = ['I ate the fish', 'He is reading a book', 'Do you have water?', 'There is no rice', 'The child is sleeping', 'He gave me the book'];
  const chips = h('div', { class: 'chips tr-examples' });
  for (const ex of examples) {
    chips.append(h('button', { class: 'chip', type: 'button', onclick: () => { input.value = ex; run(); } }, ex));
  }

  const wrap = h(
    'div',
    { class: 'tr tr-sentence-panel' },
    h('a', { class: 'back tr-back', href: '/', text: '← Back to dictionary' }),
    h('p', { class: 'lede tr-lede', text: 'Translate a simple sentence between English and Kapampangan. The engine decides the sentence type, the aspect, the focus, the affix, the pronouns and the markers, then puts the predicate first.' }),
    dirWrap,
    form,
    h('p', { class: 'note', text: 'Try one:' }),
    chips,
    suggest,
    out,
    dailyPanel,
    correctionsPanel,
    h(
      'p',
      { class: 'note tr-foot' },
      'This is a rule-based first draft. The owner, a native speaker, has the final say. ',
      h('a', { href: '/translate/test', text: 'See the ' + TEST_CASES.length + ' test sentences' }),
      '.'
    )
  );

  view.append(wrap);

  function setDir(dir, auto) {
    stateUi.dir = dir;
    stateUi.auto = auto;
    btnEn.setAttribute('aria-current', dir === 'en-kp' ? 'true' : 'false');
    btnKp.setAttribute('aria-current', dir === 'kp-en' ? 'true' : 'false');
    input.placeholder = dir === 'en-kp'
      ? 'Type an English sentence, for example: I ate the fish'
      : 'Type a Kapampangan sentence, for example: Pengan ke ing asan';
    input.setAttribute('aria-label', input.placeholder);
  }

  // Fall back to the full dictionary when a word is not in the sentence lexicon.
  const dictionaryLookup = (word) => {
    const found = findHeadwords(word);
    if (!found.length) return null;
    const hw = found[0];
    const entry = entryByOrd.get(String(hw.ord)) || {};
    const first = entry.d && entry.d[0] ? String(entry.d[0]).replace(/\s+/g, ' ') : '';
    // Use the first gloss only: stop at a period or pipe, before OCR noise.
    const gloss = first.split(/\s*[.|,]\s*/)[0].trim().replace(/^(a|an|the)\s+/i, '');
    return {
      kp: topWord(hw) || entry.w || hw.w,
      printed: entry.w || hw.w,
      entry: hw.ord,
      label: gloss ? gloss.slice(0, 60) : hw.w,
      pos: entry.pos || hw.pos || '',
    };
  };

  function run() {
    const q = input.value.trim();
    if (!q) {
      out.replaceChildren();
      return;
    }
    if (stateUi.auto) {
      const dir = detectDirection(q);
      if (dir !== stateUi.dir) setDir(dir, true);
    }
    const res = translateSentence(q, stateUi.dir, { lookup: dictionaryLookup });
    const frag = h('div');
    const label = res.direction === 'kp-en' ? 'English' : 'Kapampangan';

    if (!res.ok) {
      frag.append(h('div', { class: 'tr-warning' }, h('b', { text: 'This sentence cannot be built yet. ' }), res.message));
      if (res.partial) {
        frag.append(h('p', { class: 'tr-sentence', text: res.partial }), h('p', { class: 'note', text: 'This is a partial line, not a finished translation.' }));
      }
      if (res.unknown && res.unknown.length) frag.append(unknownBlock(res.unknown));
      const rp = rulesPanel(res.rules);
      if (rp) frag.append(rp);
      frag.append(correctionBox(q, { direction: stateUi.dir, sentence: '' }, refreshCorrections));
      out.replaceChildren(frag);
      return;
    }

    frag.append(
      h('p', { class: 'tr-sentence-label', text: label }),
      h('p', { class: 'tr-sentence', lang: res.direction === 'kp-en' ? 'en' : 'pam', text: res.sentence }),
      h('p', { class: 'note', text: 'Built by rule from the dictionary and the owner’s grammar. It is not copied from an example sentence.' }),
      whyPanel(res.why),
      rulesPanel(res.rules)
    );
    if (res.notes && res.notes.length) {
      frag.append(h('div', { class: 'section-title', text: 'Notes' }), h('ul', { class: 'tr-missing-list' }, ...res.notes.map((n) => h('li', { text: n }))));
    }
    const amb = dictionaryCheck(res.sentence);
    if (amb) frag.append(amb);
    frag.append(
      h('p', { class: 'note tr-foot' },
        'Small print: this is a rule-based first draft, not a native speaker’s final text. The owner, a native speaker, has the final say. ',
        h('a', { href: '/grammar/kapampangan-grammar.pdf', target: '_blank', rel: 'noopener', text: 'Open the grammar book' }),
        '.'
      )
    );
    frag.append(correctionBox(q, res, refreshCorrections));
    out.replaceChildren(frag);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    suggest.hidden = true;
    run();
  });
  // Enter (and the on-screen Go/Enter key on phones) translates at once.
  // preventDefault stops a newline in the textarea and stops a second submit.
  input.addEventListener('keydown', (e) => {
    if ((e.key !== 'Enter' && e.keyCode !== 13) || e.shiftKey || e.isComposing || e.repeat) return;
    e.preventDefault();
    run();
  });
  input.addEventListener('input', () => {
    if (stateUi.auto && input.value.trim()) {
      const dir = detectDirection(input.value);
      if (dir !== stateUi.dir) setDir(dir, true);
    }
  });
  btnEn.addEventListener('click', () => { setDir('en-kp', false); if (input.value.trim()) run(); });
  btnKp.addEventListener('click', () => { setDir('kp-en', false); if (input.value.trim()) run(); });

  setDir('en-kp', true);
  input.focus({ preventScroll: true });
}

/* Test page ------------------------------------------------------------- */

export function renderTranslateTest(view) {
  const rows = TEST_CASES.map((t) => {
    const r = translateToKapampangan(t.en, t.options);
    const got = r.ok ? r.sentence : 'ERROR: ' + r.message;
    const pass = r.ok && got === t.kp;
    return { t, r, got, pass };
  });
  const reverse = REVERSE_CASES.map((t) => {
    const r = translateToEnglish(t.kp);
    const got = r.ok ? r.sentence : 'ERROR: ' + r.message;
    return { t, r, got, pass: r.ok && got === t.en };
  });
  const passed = rows.filter((r) => r.pass).length + reverse.filter((r) => r.pass).length;
  const total = rows.length + reverse.length;

  const mark = (pass) =>
    h('span', { class: 'tr-test-mark ' + (pass ? 'pass' : 'fail'), text: pass ? 'PASS' : 'FAIL' });

  const forwardTable = h(
    'div',
    { class: 'tr-table-wrap' },
    h(
      'table',
      { class: 'tr-table' },
      h(
        'thead',
        null,
        h(
          'tr',
          null,
          h('th', { text: '#' }),
          h('th', { text: 'English' }),
          h('th', { text: 'Expected shape' }),
          h('th', { text: 'Engine' }),
          h('th', { text: 'Check' })
        )
      ),
      h(
        'tbody',
        null,
        ...rows.map(({ t, r, got, pass }, i) =>
          h(
            'tr',
            null,
            h('td', { text: String(i + 1) }),
            h('td', { text: t.en }),
            h('td', null, h('code', { text: t.kp })),
            h(
              'td',
              null,
              h('code', { text: got }),
              r.ok ? h('span', { class: 'tr-cell-note', text: r.why.aspect + ' · ' + r.why.focus }) : null
            ),
            h('td', null, mark(pass))
          )
        )
      )
    )
  );

  const reverseTable = h(
    'div',
    { class: 'tr-table-wrap' },
    h(
      'table',
      { class: 'tr-table' },
      h(
        'thead',
        null,
        h(
          'tr',
          null,
          h('th', { text: '#' }),
          h('th', { text: 'Kapampangan' }),
          h('th', { text: 'Expected English' }),
          h('th', { text: 'Engine' }),
          h('th', { text: 'Check' })
        )
      ),
      h(
        'tbody',
        null,
        ...reverse.map(({ t, got, pass }, i) =>
          h(
            'tr',
            null,
            h('td', { text: String(i + 1) }),
            h('td', { text: t.kp }),
            h('td', null, h('code', { text: t.en })),
            h('td', null, h('code', { text: got })),
            h('td', null, mark(pass))
          )
        )
      )
    )
  );

  view.append(
    h(
      'div',
      { class: 'tr' },
      h('a', { class: 'back', href: '/translate', text: '← Translator' }),
      h('h1', { class: 'tr-test-title', text: 'Translator test page' }),
      h('p', {
        class: 'lede',
        text: passed + ' of ' + total + ' checks pass: ' + TEST_CASES.length + ' English sentences and ' + REVERSE_CASES.length + ' reverse checks.',
      }),
      h('p', {
        class: 'note',
        text: 'The expected shape is a structural check, not a claim that no other correct sentence exists. The owner has the final say.',
      }),
      h('h2', { class: 'section-title' }, 'English → Kapampangan', h('span', null, rows.length + ' rows')),
      forwardTable,
      h('h2', { class: 'section-title' }, 'Kapampangan → English', h('span', null, reverse.length + ' rows')),
      reverseTable,
      dailyFive(() => {})
    )
  );
}
