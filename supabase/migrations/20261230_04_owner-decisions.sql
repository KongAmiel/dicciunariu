-- ============================================================
-- Supabase word_edits: owner decisions from the 2 remaining
-- unresolved entries (2026-12-30). Paste in Supabase Dashboard ->
-- SQL Editor -> Run. Idempotent.
--
-- Owner picked (owner-decisions review, 2026-12-30T01:38:51.920Z):
-- 1) Row 10866: headword wángis -> wangkî (printed wangkî; IPA
--    /waŋ.ˈkiːʔ/). Definition "See wangis, (with a nuance of
--    comparison)" stays.
-- 2) Row 9551: printed "tala—" -> headword talâ (the entry is the
--    prefix tala- (talaingat, talapakiramdam...) + the talâ entry
--    "a thing placed as a target"). IPA /ta.ˈlaːʔ/.
-- ============================================================

BEGIN;

INSERT INTO word_edits
  (headword_key, letter, headword_orig, headword, pronunciation, ipa, updated_at)
VALUES
  ('W|wangkî', 'W', 'wangkî', 'wangkî', '', 'waŋ.ˈkiːʔ', now()),
  ('T|tala—',  'T', 'tala—',  'talâ',   '', 'ta.ˈlaːʔ', now())
ON CONFLICT (headword_key) DO UPDATE SET
  headword_orig = EXCLUDED.headword_orig,
  headword      = EXCLUDED.headword,
  pronunciation = EXCLUDED.pronunciation,
  ipa           = EXCLUDED.ipa,
  updated_at    = EXCLUDED.updated_at;

-- VERIFY
SELECT headword_key, letter, headword_orig, headword, pronunciation, ipa
FROM word_edits
WHERE headword_key IN ('W|wangkî', 'T|tala—')
ORDER BY headword_key;

COMMIT;
