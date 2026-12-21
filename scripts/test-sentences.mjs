// Run the sentence-engine self-tests. Exit status 1 if any test fails.
//   npm run test:sentences
import { runSelfTests } from '../src/sentence.js';

const results = runSelfTests();
for (const r of results) {
  console.log((r.pass ? 'PASS' : 'FAIL') + '  ' + r.en);
  console.log('  forward: ' + r.got + '   [' + r.focus + ', ' + r.aspect + ']');
  console.log('  reverse: ' + r.reverseGot);
}
const failed = results.filter((r) => !r.pass).length;
console.log('\n' + (results.length - failed) + '/' + results.length + ' self-tests pass.');
if (failed) process.exitCode = 1;
