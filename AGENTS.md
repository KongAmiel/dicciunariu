# Project rules (persistent)

- The owner is a native Kapampangan speaker and the final authority on spelling,
  accents and translations. Preserve owner corrections exactly.
- Primary source: Samson, *Kapampangan Dictionary* (2011), PDF in
  `data/source/samson/samson-2011.pdf`. Bergaño is secondary.
- Never use Tagalog in UI text; use English or approved Kapampangan.
- Translator tests must be exact-match, not substring.
- Do not overwrite live dictionary data during recovery work; develop on a
  branch, validate first, and keep `public/data/kapampangan.json` history.
- Do not apply review-sheet decisions blindly. Audit Keep rows against existing
  app entries (duplicates = reject); fragments are not headwords.
- Do not adopt third-party wordlists (the 198-word scraped IPA list was removed as
  non-scholarly). IPA/G2P rules need owner-confirmed vowel, stress and length
  conventions.
- Live deploy: bump `public/sw.js` version, `npm run build:vercel`, copy
  `../dicciunariu/.vercel/project.json` to `dist-vercel/.vercel/project.json`,
  then `npx vercel@latest deploy --prod --yes` from `dist-vercel`.
- Google Sheet review tabs live in the sheet linked from HANDOFF/notes; service
  account key is `~/.config/dicciunariu/google-service-account.json` (never
  print it).
