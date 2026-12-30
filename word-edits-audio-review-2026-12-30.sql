-- ============================================================
-- Supabase word_edits — audio-review-queue source double-check
-- (2026-12-30). Paste in Supabase Dashboard -> SQL Editor -> Run.
-- Idempotent: safe to run again.
--
-- 1) A|alai: headword correction alái -> alal (owner comment "alal";
--    confirmed by printed derived forms inalal, iyalal, manalal,
--    mamalal, minalal, malal). Sound "alal" was already approved in
--    vowel-seq-1-fix2. This restores the headword lost when the
--    lowercase-key fix SQL re-inserted the row without `headword`.
-- 2) B|bague: headword correction bagúe -> baguc (approved in
--    vowel-seq-1-fix2; also lost in the lowercase-key fix SQL).
-- 3) M|mezzo: owner correction "mézzo loanword" — headword
--    mézzu -> mézzo (printed spelling keeps final -o). Sound
--    approved in audio-review-queue-1-fix2: "met zo"
--    (owner rejected "mez-zo", approved raw Google fil "met zo").
-- ============================================================

BEGIN;

INSERT INTO word_edits
  (headword_key, letter, headword_orig, headword, pronunciation, updated_at)
VALUES
  ('A|alai',  'A', 'alai',  'alal',  'alal',   now()),
  ('B|bague', 'B', 'bague', 'baguc', 'ba-guk', now()),
  ('M|mezzo', 'M', 'mezzo', 'mézzo', 'met zo', now())
ON CONFLICT (headword_key) DO UPDATE SET
  letter        = EXCLUDED.letter,
  headword_orig = EXCLUDED.headword_orig,
  headword      = EXCLUDED.headword,
  pronunciation = EXCLUDED.pronunciation,
  updated_at    = EXCLUDED.updated_at;

-- VERIFY
SELECT headword_key, letter, headword_orig, headword, pronunciation
FROM word_edits
WHERE headword_key IN ('A|alai', 'B|bague', 'M|mezzo')
ORDER BY headword_key;

COMMIT;
