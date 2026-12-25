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

export function ipaField(input, testButton, hint) {
  return h(
    'div',
    { class: 'field' },
    h('span', { class: 'field-label', text: 'IPA override' }),
    h('div', { class: 'field-inline' }, input, testButton),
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

export function previewListen(word, ipaText) {
  const spoken = stripForSpeech(word);
  if (!spoken) return;
  speakWord(spoken, ipaText, word);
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
