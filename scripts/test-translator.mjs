// Run the translator self-tests. Exit status 1 if any test fails.
//   npm run test:translator
import { translateToKapampangan, translateToEnglish } from '../src/translator/engine.js';
import { TEST_CASES, REVERSE_CASES } from '../src/translator/tests.js';

let failed = 0;
for (const t of TEST_CASES) {
  const r = translateToKapampangan(t.en, t.options);
  const got = r.ok ? r.sentence : 'ERROR: ' + r.message;
  const shapeOk = r.ok && t.must.every((m) => r.sentence.includes(m));
  const whyOk = r.ok && t.why.every((w) => JSON.stringify(r.why).toLowerCase().includes(w.toLowerCase()));
  // No output question may use the Tagalog question words ba or bang.
  const banned = r.ok && /\b(ba|bang)\b/i.test(r.sentence);
  const pass = Boolean(shapeOk && whyOk && !banned);
  if (!pass) failed += 1;
  console.log((pass ? 'PASS' : 'FAIL') + '  ' + t.en);
  console.log('  expected: ' + t.kp);
  console.log('  got:      ' + got);
  if (!whyOk && r.ok) console.log('  why:      ' + JSON.stringify(r.why));
  if (banned) console.log('  banned:   output contains ba or bang');
}
for (const t of REVERSE_CASES) {
  const r = translateToEnglish(t.kp);
  const got = r.ok ? r.sentence : 'ERROR: ' + r.message;
  const pass = r.ok && got === t.en;
  if (!pass) failed += 1;
  console.log((pass ? 'PASS' : 'FAIL') + '  reverse: ' + t.kp);
  console.log('  expected: ' + t.en);
  console.log('  got:      ' + got);
}
const total = TEST_CASES.length + REVERSE_CASES.length;
console.log('\n' + (total - failed) + '/' + total + ' translator tests pass.');
if (failed) process.exitCode = 1;
