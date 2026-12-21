# Legacy engine

`sentence.js` is an older English↔Kapampangan sentence engine. It is **not used
by the app**; the live translator uses `src/translator/engine.js` with
`rules.js` and `lexicon.js`.

It is kept here as a reference only. Its self-tests can still be run manually:

```sh
node legacy/test-sentences.mjs
```

Do not add new features here: fixes belong in the active engine.
