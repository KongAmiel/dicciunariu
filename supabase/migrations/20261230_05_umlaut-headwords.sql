-- ============================================================
-- Supabase word_edits: umlaut review headword corrections (2026-12-30)
-- Owner approved 14/14 proposed headwords. 12 are OCR misreads of 'il'/'î'
-- in the printed data (ü/ö silent-dropped by g2p); 2 are real Spanish ü
-- (güe = gwe) and stay.
--
-- OCR fixes:
--   büan       -> bilan
--   fusü       -> fusil
--   gansüiu    -> gansiliu
--   güe        -> gile
--   küib       -> kilib
--   manteküia  -> mantekilia
--   pinsü      -> pinsil
--   rodüiu     -> rodilio
--   silin-süinan -> silin-silinan
--   supüiu     -> supiliu
--   tabüi      -> tabili
--   tipö       -> tipô
-- Kept (real Spanish ü): ungüentu, vergüenza (no headword edit needed).
-- ============================================================

BEGIN;

INSERT INTO word_edits
  (headword_key, letter, headword_orig, headword, updated_at)
VALUES
  ('B|büan',           'B', 'büan',           'bilan',           now()),
  ('F|fusü',           'F', 'fusü',           'fusil',           now()),
  ('G|gansüiu',        'G', 'gansüiu',        'gansiliu',        now()),
  ('G|güe',            'G', 'güe',            'gile',            now()),
  ('K|küib',           'K', 'küib',           'kilib',           now()),
  ('M|manteküia',      'M', 'manteküia',      'mantekilia',      now()),
  ('P|pinsü',          'P', 'pinsü',          'pinsil',          now()),
  ('R|rodüiu',         'R', 'rodüiu',         'rodilio',         now()),
  ('S|silin-süinan',   'S', 'silin-süinan',   'silin-silinan',   now()),
  ('S|supüiu',         'S', 'supüiu',         'supiliu',         now()),
  ('T|tabüi',          'T', 'tabüi',          'tabili',          now()),
  ('T|tipö',           'T', 'tipö',           'tipô',            now())
ON CONFLICT (headword_key) DO UPDATE SET
  headword_orig = EXCLUDED.headword_orig,
  headword      = EXCLUDED.headword,
  updated_at    = EXCLUDED.updated_at;

-- VERIFY
SELECT headword_key, letter, headword_orig, headword
FROM word_edits
WHERE headword_key IN ('B|büan','F|fusü','G|gansüiu','G|güe','K|küib','M|manteküia','P|pinsü','R|rodüiu','S|silin-süinan','S|supüiu','T|tabüi','T|tipö')
ORDER BY headword_key;

COMMIT;
