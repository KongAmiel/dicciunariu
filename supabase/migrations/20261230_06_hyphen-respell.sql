-- ============================================================
-- Supabase word_edits: hyphen respell review (2026-12-30)
-- 62 hyphenated headwords respelled without hyphen/double letter
-- (ab-byáng -> abyáng, ak-klis -> aklis, ...). Owner approved 62/62.
-- Notes: ad-dwá alternate adduâ; kalád-dwa alternate kaláddua;
-- sad-dya alternate sarya (alternate spellings recorded in notes).
-- Existing audio remapped in src/speech.js (baliswág, kanyán, balyán).
-- ============================================================

BEGIN;

INSERT INTO word_edits
  (headword_key, letter, headword_orig, headword, updated_at)
VALUES
  ('A|ab-biang', 'A', 'ab-byáng', 'abyáng', now()),
  ('A|ab-blas', 'A', 'ab-blás', 'ablás', now()),
  ('A|ab-bua', 'A', 'ab-bwá', 'abwá', now()),
  ('A|ab-bual', 'A', 'ab-bwál', 'abwál', now()),
  ('A|ab-buang', 'A', 'ab-bwáng', 'abwáng', now()),
  ('A|ac-cla', 'A', 'ak-klá', 'aklá', now()),
  ('A|ac-clis', 'A', 'ak-klis', 'aklis', now()),
  ('A|ad-dia', 'A', 'ad-dyá', 'adyá', now()),
  ('A|ad-dua', 'A', 'ad-dwá', 'adwá', now()),
  ('A|ad-duang', 'A', 'ad-dwáng', 'adwáng', now()),
  ('A|al-luâ', 'A', 'al-lwâ', 'alwâ', now()),
  ('A|anib-biung', 'A', 'anib-byúng', 'anibyúng', now()),
  ('A|ap-piâ', 'A', 'ap-pyâ', 'apyâ', now()),
  ('A|as-sue', 'A', 'as-swé', 'aswé', now()),
  ('A|at-tia', 'A', 'at-tyá', 'atyá', now()),
  ('A|at-tua', 'A', 'at-twá', 'atwá', now()),
  ('A|at-tuas', 'A', 'at-twás', 'atwás', now()),
  ('B|balic-cuas', 'B', 'balík-kwas', 'balíkwas', now()),
  ('B|balic-cuit', 'B', 'balík-kwit', 'balíkwit', now()),
  ('B|balid-dia', 'B', 'balid-dyá', 'balidyá', now()),
  ('B|balis-suag', 'B', 'balis-swág', 'baliswág', now()),
  ('B|bic-cual', 'B', 'bik-kwál', 'bikwál', now()),
  ('B|bis-suang', 'B', 'bis-swáng', 'biswáng', now()),
  ('K|cab-bius', 'K', 'kab-byús', 'kabyús', now()),
  ('K|calad-dua', 'K', 'kalád-dwa', 'kaládwa', now()),
  ('K|cal-luas', 'K', 'kal-lwás', 'kalwás', now()),
  ('K|can-nyan', 'K', 'kan-nyán', 'kanyán', now()),
  ('K|can-nyo', 'K', 'kan-nyó', 'kanyó', now()),
  ('K|cun-nyat', 'K', 'kun-nyat', 'kunyat', now()),
  ('K|cun-nyi', 'K', 'kun-nyi', 'kunyi', now()),
  ('D|dac-clong', 'D', 'dak-klóng', 'daklóng', now()),
  ('D|dap-pius', 'D', 'dap-pyús', 'dapyús', now()),
  ('G|gil-luac', 'G', 'gil-lwak', 'gilwak', now()),
  ('L|lac-cue', 'L', 'lak-kwé', 'lakwé', now()),
  ('L|lap-puac', 'L', 'lap-pwak', 'lapwak', now()),
  ('L|lid-diu', 'L', 'lid-dyu', 'lidyu', now()),
  ('M|man-nyas', 'M', 'man-nyás', 'manyás', now()),
  ('P|pac-cli', 'P', 'pák-kli', 'pákli', now()),
  ('P|pac-cuid', 'P', 'pak-kwíd', 'pakwíd', now()),
  ('P|pas-suit', 'P', 'pas-swít', 'paswít', now()),
  ('P|pul-luac', 'P', 'pul-lwák', 'pulwák', now()),
  ('S|sac-cuil', 'S', 'sak-kwíl', 'sakwíl', now()),
  ('S|sac-clu', 'S', 'sak-klú', 'saklú', now()),
  ('S|sad-dia', 'S', 'sad-dya', 'sadya', now()),
  ('S|sic-cuan', 'S', 'sik-kwán', 'sikwán', now()),
  ('S|sid-duan', 'S', 'sid-dwán', 'sidwán', now()),
  ('S|subab-biang', 'S', 'subab-byáng', 'subabyáng', now()),
  ('S|sud-dia', 'S', 'sud-dyá', 'sudyá', now()),
  ('S|sul-liao', 'S', 'sul-lyau', 'sulyau', now()),
  ('S|sup-pling', 'S', 'sup-plíng', 'suplíng', now()),
  ('T|tab-blan', 'T', 'tab-blán', 'tablán', now()),
  ('T|tic-cuad', 'T', 'tik-kwád', 'tikwád', now()),
  ('T|tic-cuas', 'T', 'tik-kwás', 'tikwás', now()),
  ('T|tim-mias', 'T', 'tim-myás', 'timyás', now()),
  ('W|was-suas', 'W', 'was-swás', 'waswás', now()),
  ('B|balit-tio', 'B', 'balít-tyu', 'balítyu', now()),
  ('B|bal-lyan', 'B', 'bal-lyán', 'balyán', now()),
  ('C|cab-bla', 'C', 'cab-blá', 'cablá', now()),
  ('C|cab-bling', 'C', 'cab-blíng', 'cablíng', now()),
  ('A|as-sual', 'A', 'as-swál', 'aswál', now()),
  ('A|as-suas', 'A', 'as-swás', 'aswás', now()),
  ('A|as-suit', 'A', 'as-swít', 'aswít', now())
ON CONFLICT (headword_key) DO UPDATE SET
  letter        = EXCLUDED.letter,
  headword_orig = EXCLUDED.headword_orig,
  headword      = EXCLUDED.headword,
  updated_at    = EXCLUDED.updated_at;

-- Owner comments (2026-12-30): alternate spellings to show in the headword note.
-- ad-dwá: add adduâ as alternate spelling; kalád-dwa: insert kaláddua;
-- sad-dya: sarya. Stored in definitions? No: the app has no note column, so
-- record alternate spellings in the source column (free text).
UPDATE word_edits SET source = 'alternate spelling: adduâ'
WHERE headword_key = 'A|ad-dua';
UPDATE word_edits SET source = 'alternate spelling: kaláddua'
WHERE headword_key = 'K|calad-dua';
UPDATE word_edits SET source = 'alternate spelling: sarya'
WHERE headword_key = 'S|sad-dia';

-- VERIFY
SELECT count(*) AS respell_rows FROM word_edits
WHERE headword_key IN ('A|ab-biang', 'A|ab-blas', 'A|ab-bua', 'A|ab-bual', 'A|ab-buang', 'A|ac-cla', 'A|ac-clis', 'A|ad-dia', 'A|ad-dua', 'A|ad-duang', 'A|al-luâ', 'A|anib-biung', 'A|ap-piâ', 'A|as-sue', 'A|at-tia', 'A|at-tua', 'A|at-tuas', 'B|balic-cuas', 'B|balic-cuit', 'B|balid-dia', 'B|balis-suag', 'B|bic-cual', 'B|bis-suang', 'K|cab-bius', 'K|calad-dua', 'K|cal-luas', 'K|can-nyan', 'K|can-nyo', 'K|cun-nyat', 'K|cun-nyi', 'D|dac-clong', 'D|dap-pius', 'G|gil-luac', 'L|lac-cue', 'L|lap-puac', 'L|lid-diu', 'M|man-nyas', 'P|pac-cli', 'P|pac-cuid', 'P|pas-suit', 'P|pul-luac', 'S|sac-cuil', 'S|sac-clu', 'S|sad-dia', 'S|sic-cuan', 'S|sid-duan', 'S|subab-biang', 'S|sud-dia', 'S|sul-liao', 'S|sup-pling', 'T|tab-blan', 'T|tic-cuad', 'T|tic-cuas', 'T|tim-mias', 'W|was-suas', 'B|balit-tio', 'B|bal-lyan', 'C|cab-bla', 'C|cab-bling', 'A|as-sual', 'A|as-suas', 'A|as-suit');

COMMIT;
