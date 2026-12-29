-- ============================================================
-- Supabase word_edits: odd-caps HEADWORD CORRECTIONS (2026-12-30)
-- Paste in Supabase Dashboard -> SQL Editor -> Run (once).
-- Idempotent: safe to run again.
-- Owner "respell" comments (odd-caps-1-fix rounds):
--   alauH   -> alaulí   (sound ah-la-ú-li)
--   kaHs    -> Calís    (sound ka-lis!)
--   kuHs    -> culís    (sound ku-lis)
--   MayDay  -> May Day  (sound may-day)
--   SanLwís -> San Luis (sound san-luis)
-- The TTS overrides for these sounds are already live in src/speech.js (v310);
-- this script records the corrections in the database so the app shows and
-- speaks the corrected headwords.
-- ============================================================

BEGIN;

INSERT INTO word_edits (headword_key, letter, headword_orig, headword, pronunciation, updated_at) VALUES
  ('A|alauh',   'A', 'alauH',   'alaulí',   'ah-la-ú-li', now()),
  ('K|cahs',    'K', 'caHs',    'Calís',    'ka-lis!',    now()),
  ('K|cuhs',    'K', 'cuHs',    'culís',    'ku-lis',     now()),
  ('M|mayday',  'M', 'MayDay',  'May Day',  'may-day',    now()),
  ('S|sanluis', 'S', 'SanLuis', 'San Luis', 'san-luis',   now())
ON CONFLICT (headword_key) DO UPDATE SET
  headword     = EXCLUDED.headword,
  pronunciation = EXCLUDED.pronunciation,
  updated_at   = EXCLUDED.updated_at;

-- VERIFY: should return 5 rows, all with a headword set
SELECT headword_key, headword_orig, headword, pronunciation
FROM word_edits
WHERE headword_key IN ('A|alauh', 'K|cahs', 'K|cuhs', 'M|mayday', 'S|sanluis')
ORDER BY headword_key;

COMMIT;
