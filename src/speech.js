// Browser speech for the dictionary: prefer the device TTS voice; if no voice
// starts, synthesize an audible approximation from the IPA string with Web Audio.

const VOWEL_FORMANTS = {
  a: [750, 1200], ə: [500, 1500], ɛ: [550, 1800], e: [500, 1850], i: [300, 2300],
  o: [480, 900], ɔ: [550, 850], u: [340, 780],
};

// Owner-confirmed respellings for TTS voices that misread a Kapampangan word.
// karát (/kə.ˈraːt/) and animál (/ə.ni.ˈmaːl/) start with a short schwa.
// Albanian writes schwa as ë: "kërat" and "ënimal" give the right short
// schwa and final stress without the /u/ sound of "kuh" in Filipino voices.
const SPEAK_OVERRIDES = {
  // Accent-specific: long first syllable + final glottal, female Filipino voice.
  'bábâ': { text: 'bába', lang: 'fil' },
  // Karát sample: remove the short open a so the Filipino voice uses a short
  // schwa in the resulting cluster (/kə.ˈraːt/ -> "krat").
  karat: { text: 'krat', lang: 'fil' },
};

const TTS_VOWELS = 'aeiouáéíóúàèìòùâêîôû';
const ACCENTED_VOWELS = 'áéíóúàèìòùâêîôû';
const TTS_CONS = 'bcdfghjklmnpqrstvwxyzñ';

// Apply the karát respelling rule to every headword:
// - keep the K accents so the Filipino voice hears stress/length;
// - an unmarked open-syllable a (schwa) is dropped between consonants when
//   that leaves a short two-consonant cluster (karát -> krat, takál -> tkál);
// - otherwise letters stay as written.
export function ttsRespelling(text) {
  const clean = String(text || '')
    .replace(/\([^)]*\)|\([^)]*$|\[[^\]]*\]|\[[^\]]*$/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\s,;:.!?*_]+$/g, '')
    .toLowerCase();
  if (!clean) return '';
  const plain = { â: 'a', ê: 'e', î: 'i', ô: 'o', û: 'u', à: 'a', è: 'e', ì: 'i', ò: 'o', ù: 'u' };
  return clean
    .split(' ')
    .map((word) => {
      // Circumflex/grave vowels are misread by the TTS (babâ -> "bab");
      // keep only the acute accents, which carry the stress/length.
      const chars = [...word].map((c) => plain[c] || c);
      const out = [];
      for (let i = 0; i < chars.length; i += 1) {
        const ch = chars[i];
        if (ch !== 'a') {
          out.push(ch);
          continue;
        }
        // Find the next vowel to see whether this a is in an open syllable.
        let nextVowel = -1;
        for (let j = i + 1; j < chars.length; j += 1) {
          if (TTS_VOWELS.includes(chars[j])) { nextVowel = j; break; }
          if (!TTS_CONS.includes(chars[j])) break;
        }
        let consonantsAfter = 0;
        for (let j = i + 1; j < chars.length && TTS_CONS.includes(chars[j]); j += 1) consonantsAfter += 1;
        const open = nextVowel === -1 ? consonantsAfter === 0 : consonantsAfter <= 1;
        if (!open) { out.push(ch); continue; }
        // Need a consonant before and after to make a cluster.
        let prevCons = 0;
        for (let j = out.length - 1; j >= 0 && TTS_CONS.includes(out[j]); j -= 1) prevCons += 1;
        const next = chars[i + 1] || '';
        const nextIsCons = TTS_CONS.includes(next);
        const nextIsNasal = 'mn'.includes(next) || (next === 'n' && chars[i + 2] === 'g');
        // Two-consonant cluster only, not nasal clusters like bn, not double letters.
        if (prevCons === 1 && nextIsCons && !nextIsNasal && next !== out[out.length - 1]) {
          // Drop the a: the cluster is read with a short schwa.
          continue;
        }
        out.push(ch);
      }
      return out.join('');
    })
    .join(' ');
}

function resolveSpeech(text, originalText) {
  const exact = String(originalText || text || '').normalize('NFC').toLowerCase().trim();
  const key = String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  const override = SPEAK_OVERRIDES[exact] || SPEAK_OVERRIDES[key];
  if (override) return { ...override, original: text };
  const respelled = ttsRespelling(originalText || text) || text;
  return { text: respelled, lang: null, original: text };
}

let audioCtx = null;
function ctx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  return audioCtx;
}

function tone(c, when, dur, f1, f2, gain = 0.12, type = 'sawtooth') {
  const osc1 = c.createOscillator();
  const osc2 = c.createOscillator();
  const g = c.createGain();
  const g2 = c.createGain();
  osc1.type = type;
  osc2.type = 'sine';
  osc1.frequency.setValueAtTime(f1, when);
  osc2.frequency.setValueAtTime(f2, when);
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(gain, when + 0.02);
  g.gain.setValueAtTime(gain, when + Math.max(0.03, dur - 0.03));
  g.gain.linearRampToValueAtTime(0, when + dur);
  g2.gain.setValueAtTime(0, when);
  g2.gain.linearRampToValueAtTime(gain * 0.9, when + 0.02);
  g2.gain.setValueAtTime(gain * 0.9, when + Math.max(0.03, dur - 0.03));
  g2.gain.linearRampToValueAtTime(0, when + dur);
  osc1.connect(g).connect(c.destination);
  osc2.connect(g2).connect(c.destination);
  osc1.start(when);
  osc2.start(when);
  osc1.stop(when + dur + 0.02);
  osc2.stop(when + dur + 0.02);
}

function noise(c, when, dur, freq, q = 1.5, gain = 0.1) {
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, when);
  g.gain.linearRampToValueAtTime(0, when + dur);
  src.connect(filter).connect(g).connect(c.destination);
  src.start(when);
  src.stop(when + dur + 0.01);
}

function speakConsonant(c, ch, when) {
  const d = 0.055;
  if (ch === 'p') { noise(c, when + 0.03, 0.02, 900, 1.2, 0.12); return 0.06; }
  if (ch === 't') { noise(c, when + 0.03, 0.02, 3200, 1.2, 0.12); return 0.06; }
  if (ch === 'k') { noise(c, when + 0.03, 0.025, 1800, 1.2, 0.12); return 0.06; }
  if (ch === 'b') { tone(c, when, 0.045, 180, 700, 0.05); noise(c, when + 0.03, 0.02, 700, 1.2, 0.08); return 0.06; }
  if (ch === 'd') { tone(c, when, 0.045, 180, 700, 0.05); noise(c, when + 0.03, 0.02, 2800, 1.2, 0.08); return 0.06; }
  if (ch === 'ɡ' || ch === 'g') { tone(c, when, 0.045, 180, 700, 0.05); noise(c, when + 0.03, 0.02, 1500, 1.2, 0.08); return 0.06; }
  if (ch === 's') { noise(c, when, 0.09, 5500, 2, 0.1); return 0.1; }
  if (ch === 'h') { noise(c, when, 0.07, 1200, 0.8, 0.08); return 0.08; }
  if (ch === 'm' || ch === 'n' || ch === 'ŋ') { tone(c, when, 0.065, 230, 900, 0.06, 'sine'); return 0.07; }
  if (ch === 'l') { tone(c, when, 0.065, 320, 1100, 0.07); return 0.07; }
  if (ch === 'r') { tone(c, when, 0.065, 320, 1350, 0.07); return 0.07; }
  if (ch === 'w') { tone(c, when, 0.07, 340, 750, 0.08); return 0.075; }
  if (ch === 'j' || ch === 'y') { tone(c, when, 0.07, 280, 2200, 0.08); return 0.075; }
  if (ch === 'ʔ') { return 0.04; }
  return 0;
}

export function playIpa(ipaText) {
  const c = ctx();
  if (!c) return false;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const syllables = String(ipaText || '').split('.');
  let t = c.currentTime + 0.05;
  for (const raw of syllables) {
    let syl = raw;
    const stressed = syl.includes('ˈ');
    syl = syl.replace('ˈ', '');
    const longVowel = syl.includes('ː');
    syl = syl.replace(/ː/g, '');
    const glottal = syl.includes('ʔ');
    syl = syl.replace(/ʔ/g, '');
    const chars = [...syl];
    const vowelIdx = chars.findIndex((x) => VOWEL_FORMANTS[x]);
    if (vowelIdx === -1) {
      for (const ch of chars) t += speakConsonant(c, ch, t);
      continue;
    }
    for (let i = 0; i < vowelIdx; i += 1) t += speakConsonant(c, chars[i], t);
    const form = VOWEL_FORMANTS[chars[vowelIdx]];
    const dur = 0.07 + (stressed ? 0.09 : 0) + (longVowel ? 0.08 : 0);
    tone(c, t, dur, form[0], form[1], stressed ? 0.15 : 0.11);
    t += dur;
    for (let i = vowelIdx + 1; i < chars.length; i += 1) t += speakConsonant(c, chars[i], t);
    if (glottal) t += 0.045;
    t += 0.02;
  }
  return true;
}

// Owner-provided pronunciation recordings take priority over generated TTS.
// Disabled for now so animal and patakal use the app's IPA/TTS respelling.
const RECORDED_AUDIO = {};

function recordedAudio(text) {
  const key = String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  return RECORDED_AUDIO[key] || null;
}

function playRecorded(url, spokenText, ipaText, originalText) {
  if (typeof Audio === 'undefined') return playOnlineTts(spokenText, ipaText, originalText);
  let fellBack = false;
  const fallback = () => {
    if (fellBack) return;
    fellBack = true;
    playOnlineTts(spokenText, ipaText, originalText);
  };
  try {
    const audio = new Audio(url);
    audio.onerror = fallback;
    audio.onstalled = fallback;
    const p = audio.play();
    if (p && typeof p.catch === 'function') p.catch(fallback);
    return true;
  } catch {
    return fallback();
  }
}

export function playOnlineTts(text, ipaText, originalText) {
  if (typeof Audio === 'undefined' || navigator.onLine === false) return playIpa(ipaText);
  let fellBack = false;
  const fallback = () => {
    if (fellBack) return;
    fellBack = true;
    playIpa(ipaText);
  };
  try {
    const speech = resolveSpeech(text, originalText);
    const url = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=' +
      encodeURIComponent(speech.lang || 'fil') + '&q=' + encodeURIComponent(speech.text);
    const audio = new Audio(url);
    // Kapampangan speech is fast: shorter vowels sound closer to natural pace.
    try { audio.playbackRate = 1.2; } catch {}
    try { audio.referrerPolicy = 'no-referrer'; } catch {}
    audio.onerror = fallback;
    audio.onstalled = fallback;
    const p = audio.play();
    if (p && typeof p.catch === 'function') p.catch(fallback);
    return true;
  } catch {
    return fallback();
  }
}

export function speakWord(spokenText, ipaText, originalText) {
  const recorded = recordedAudio(spokenText);
  if (recorded) return playRecorded(recorded, spokenText, ipaText, originalText);
  // Always use the online voice: local device voices on some systems read
  // Kapampangan spellings with English vowels. Fall back to the IPA synth
  // only when the online voice cannot play.
  const primed = ctx();
  if (primed && primed.state === 'suspended') primed.resume().catch(() => {});
  return playOnlineTts(spokenText, ipaText, originalText);
}
