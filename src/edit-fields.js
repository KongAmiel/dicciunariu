// Shared form helpers for correcting a word. The admin console and the inline
// editor on word pages use the same fields, IPA cleaning and audio previews.
import { h, toast } from './ui.js';
import { playIpaTest, speakWord } from './speech.js';

export function field(label, input, hint) {
  return h(
    'label',
    { class: 'field' },
    h('span', { class: 'field-label', text: label }),
    input,
    hint ? h('span', { class: 'field-hint', text: hint }) : null
  );
}

// Every IPA symbol emitted by src/g2p.js across the dictionary data set
// (11,199 headwords): vowels, consonants, then stress/length/glottal/dot.
export const IPA_SYMBOL_GROUPS = [
  ['a', 'ə', 'ɛ', 'i', 'o', 'u'],
  ['p', 'b', 't', 'd', 'k', 'ɡ', 's', 'm', 'n', 'ŋ', 'l', 'r', 'w', 'j', 'h', 'ʔ'],
  ['ˈ', 'ː', '.'],
];

const IPA_TITLES = {
  'ˈ': 'Insert ˈ (stress)',
  'ː': 'Insert ː (long vowel)',
  'ʔ': 'Insert ʔ (glottal stop)',
  '.': 'Insert . (syllable break)',
};

function insertIpa(input, text) {
  const value = String(input.value || '');
  const focused = typeof document !== 'undefined' && document.activeElement === input;
  const start = focused && typeof input.selectionStart === 'number' ? input.selectionStart : value.length;
  const end = focused && typeof input.selectionEnd === 'number' ? input.selectionEnd : value.length;
  input.value = value.slice(0, start) + text + value.slice(end);
  const caret = start + text.length;
  try {
    input.focus({ preventScroll: true });
  } catch {
    input.focus();
  }
  try {
    input.setSelectionRange(caret, caret);
  } catch {}
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

export function ipaPalette(input) {
  return h(
    'div',
    { class: 'ipa-palette', role: 'group', 'aria-label': 'IPA symbols from the dictionary' },
    ...IPA_SYMBOL_GROUPS.map((group) =>
      h(
        'div',
        { class: 'ipa-row' },
        ...group.map((sym) => {
          const btn = h('button', {
            class: 'ipa-btn',
            type: 'button',
            title: IPA_TITLES[sym] || 'Insert ' + sym,
            'aria-label': IPA_TITLES[sym] || 'Insert ' + sym,
            text: sym,
          });
          btn.addEventListener('pointerdown', (ev) => ev.preventDefault());
          btn.addEventListener('mousedown', (ev) => ev.preventDefault());
          btn.addEventListener('click', () => insertIpa(input, sym));
          return btn;
        })
      )
    )
  );
}

export function ipaField(input, testButton, hint) {
  return h(
    'div',
    { class: 'field' },
    h('span', { class: 'field-label', text: 'IPA override' }),
    h('div', { class: 'field-inline' }, input, testButton),
    ipaPalette(input),
    hint ? h('span', { class: 'field-hint', text: hint }) : null
  );
}

export function cleanIpa(value) {
  return String(value || '')
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .trim();
}

export function stripForSpeech(text) {
  return String(text || '')
    .replace(/\([^)]*\)|\([^)]*$|\[[^\]]*\]|\[[^\]]*$/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ñ/g, 'ny')
    .replace(/Ñ/g, 'Ny');
}

export function previewListen(word, ipaText, useIpaOverride = false, originalKey = '', forceEdited = false) {
  const spoken = stripForSpeech(word);
  if (!spoken) return;
  speakWord(spoken, ipaText, word, useIpaOverride, originalKey, forceEdited);
}

export function previewIpaSound(ipaText) {
  if (!ipaText) {
    toast('Write an IPA first');
    return;
  }
  if (!playIpaTest(ipaText)) toast('Audio is not available');
}

export function editErrorMessage(err) {
  const msg = err && err.message ? err.message : String(err || 'Unknown error');
  const ipaHint =
    /ipa/i.test(msg) && /column/i.test(msg) ? ' Run the ipa column migration in supabase/schema.sql first.' : '';
  return 'Not saved: ' + msg + ipaHint;
}
