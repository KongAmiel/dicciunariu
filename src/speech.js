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
  karat: { text: 'kërat', lang: 'sq' },
  animal: { text: 'ënimal', lang: 'sq' },
};

function resolveSpeech(text) {
  const key = String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  const override = SPEAK_OVERRIDES[key];
  if (override) return { ...override, original: text };
  return { text, lang: null, original: text };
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
    const dur = 0.11 + (stressed ? 0.1 : 0) + (longVowel ? 0.09 : 0);
    tone(c, t, dur, form[0], form[1], stressed ? 0.15 : 0.11);
    t += dur;
    for (let i = vowelIdx + 1; i < chars.length; i += 1) t += speakConsonant(c, chars[i], t);
    if (glottal) t += 0.045;
    t += 0.02;
  }
  return true;
}

export function playOnlineTts(text, ipaText) {
  if (typeof Audio === 'undefined' || navigator.onLine === false) return playIpa(ipaText);
  let fellBack = false;
  const fallback = () => {
    if (fellBack) return;
    fellBack = true;
    playIpa(ipaText);
  };
  try {
    const speech = resolveSpeech(text);
    const url = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=' +
      encodeURIComponent(speech.lang || 'fil') + '&q=' + encodeURIComponent(speech.text);
    const audio = new Audio(url);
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

export function speakWord(spokenText, ipaText) {
  const speech = resolveSpeech(spokenText);
  // Prime Web Audio inside the click gesture so the fallback can play later.
  const primed = ctx();
  if (primed && primed.state === 'suspended') primed.resume().catch(() => {});
  const supported = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  if (!supported) return playOnlineTts(spokenText, ipaText);
  const voices = speechSynthesis.getVoices ? speechSynthesis.getVoices() : [];
  if (!voices.length) return playOnlineTts(spokenText, ipaText);
  // A respelling for a specific language must not be read by an unrelated
  // device voice; use the online voice for that language instead.
  if (speech.lang && !voices.some((v) => String(v.lang || '').toLowerCase().startsWith(speech.lang))) {
    return playOnlineTts(spokenText, ipaText);
  }
  speechSynthesis.cancel();
  let started = false;
  let fallbackTimer = null;
  const utter = new SpeechSynthesisUtterance(speech.text);
  const pref = ['fil', 'tl', 'pag', 'en-ph', 'en'];
  if (speech.lang) pref.unshift(speech.lang);
  let voice = null;
  for (const p of pref) {
    voice = voices.find((v) => String(v.lang || '').toLowerCase().startsWith(p));
    if (voice) break;
  }
  if (voice) {
    utter.voice = voice;
    utter.lang = voice.lang;
  } else {
    utter.voice = voices[0];
    utter.lang = voices[0].lang || '';
  }
  utter.rate = 1.0;
  const fallback = () => {
    if (started) return;
    started = true;
    clearTimeout(fallbackTimer);
    try { speechSynthesis.cancel(); } catch {}
    playOnlineTts(speech.original, ipaText);
  };
  utter.onstart = () => {
    started = true;
    clearTimeout(fallbackTimer);
  };
  utter.onerror = fallback;
  fallbackTimer = setTimeout(fallback, 350);
  try { speechSynthesis.speak(utter); } catch { fallback(); }
  return true;
}
