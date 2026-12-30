-- ============================================================
-- Supabase word_edits fix + new rows (2026-12-30)
-- Paste in Supabase Dashboard -> SQL Editor -> Run (once).
-- Script is idempotent: safe to run again.
-- ============================================================

BEGIN;

-- 1) DELETE the 40 OLD lowercase-key rows (letter prefix must be UPPERCASE)
DELETE FROM word_edits WHERE headword_key IN (
  'a|angel', 'a|angeles', 'a|arcángel', 'e|evangelista', 'a|alange',
  'a|angit', 'l|langis', 'n|ngeta', 's|singil', 'p|panalangin',
  'a|aire', 'a|autor', 'a|automobil', 'a|alai', 'k|caibat',
  'k|caili', 'k|caingin', 'a|aldea', 'b|banua', 'b|bague',
  'a|agua bendita', 'a|amanung sisuan', 'a|amor omnia vincit', 'c|campo santo', 'c|canto gregoriano',
  'c|cara y cruz', 'c|carro de gerra', 'd|dalagang bukid', 'e|espiritu santo', 'f|florante at laura',
  'a|abá!', 'a|aray!', 'a|aro!', 'b|ba!', 'a|ayba!',
  'c|caramba!', 'h|ha!', 'b|burâ!', 'a|aiyo!', 'd|diosmio!'
);

-- 2) INSERT the 40 rows again with the CORRECT UPPERCASE keys
INSERT INTO word_edits (headword_key, letter, headword_orig, pronunciation, updated_at) VALUES
  ('A|angel', 'A', 'Angel', 'áng-hel', now()),
  ('A|angeles', 'A', 'angeles', 'angeles', now()),
  ('A|arcángel', 'A', 'arcángel', 'ar-ka-ngel', now()),
  ('E|evangelista', 'E', 'Evangelista', 'e-banghelísta', now()),
  ('A|alange', 'A', 'alange', 'ah-lánghe', now()),
  ('A|angit', 'A', 'angit', 'ah-ngit', now()),
  ('L|langis', 'L', 'langis', 'la-ngis', now()),
  ('N|ngeta', 'N', 'ngeta', 'ngé-ta', now()),
  ('S|singil', 'S', 'singil', 'si-ngil', now()),
  ('P|panalangin', 'P', 'panalangin', 'pa-na-lá-ngin', now()),
  ('A|aire', 'A', 'aire', 'ay-re', now()),
  ('A|autor', 'A', 'autor', 'au-tór', now()),
  ('A|automobil', 'A', 'automobil', 'aw-to-mó-bil', now()),
  ('A|alai', 'A', 'alai', 'alal', now()),
  ('K|caibat', 'K', 'caibat', 'kai-bat', now()),
  ('K|caili', 'K', 'caili', 'kai-li', now()),
  ('K|caingin', 'K', 'caingin', 'ka-í-ngin?', now()),
  ('A|aldea', 'A', 'aldea', 'al-dé-ya', now()),
  ('B|banua', 'B', 'banua', 'bahnúa', now()),
  ('B|bague', 'B', 'bague', 'ba-guk', now()),
  ('A|agua bendita', 'A', 'agua bendita', 'agwa-bendita!', now()),
  ('A|amanung sisuan', 'A', 'amanung sisuan', 'amanung-siswan', now()),
  ('A|amor omnia vincit', 'A', 'amor omnia vincit', 'ah-mor-om-nya-vin-sit', now()),
  ('C|campo santo', 'C', 'campo santo', 'kampo-santu', now()),
  ('C|canto gregoriano', 'C', 'canto gregoriano', 'kanto-gre-gor-yah-nu', now()),
  ('C|cara y cruz', 'C', 'cara y cruz', 'kara-yi-krus', now()),
  ('C|carro de gerra', 'C', 'carro de gerra', 'karro-de-gera', now()),
  ('D|dalagang bukid', 'D', 'dalagang bukid', 'dalagang-bukid', now()),
  ('E|espiritu santo', 'E', 'espiritu santo', 'espiritu-santu', now()),
  ('F|florante at laura', 'F', 'florante at laura', 'florante-at-laura', now()),
  ('A|abá!', 'A', 'Abá!', 'ah-bá!', now()),
  ('A|aray!', 'A', 'aray!', 'ah-raih?', now()),
  ('A|aro!', 'A', 'aro!', 'Aró!', now()),
  ('B|ba!', 'B', 'ba!', 'ba?', now()),
  ('A|ayba!', 'A', 'ayba!', 'ay-ba?', now()),
  ('C|caramba!', 'C', 'caramba!', 'ka-rám-ba!', now()),
  ('H|ha!', 'H', 'ha!', 'ha?', now()),
  ('B|burâ!', 'B', 'burâ!', 'bu-ra!', now()),
  ('A|aiyo!', 'A', 'aiyo!', 'aiyo!', now()),
  ('D|diosmio!', 'D', 'diosmio!', 'dyos-miyó!', now())
ON CONFLICT (headword_key) DO UPDATE SET letter=EXCLUDED.letter, headword_orig=EXCLUDED.headword_orig, pronunciation=EXCLUDED.pronunciation, updated_at=EXCLUDED.updated_at;

-- 3) INSERT the 14 NEW rows (letter-1 x10 + apostrophe-1 x4)
INSERT INTO word_edits (headword_key, letter, headword_orig, pronunciation, updated_at) VALUES
  ('A|a, a', 'A', 'A, a', 'ey', now()),
  ('B|b, b', 'B', 'B, b', 'b', now()),
  ('D|d, d', 'D', 'D, d', 'dii', now()),
  ('E|e, e', 'E', 'E, e', 'e', now()),
  ('F|f, f', 'F', 'F, f', 'ef', now()),
  ('L|l, 1', 'L', 'L, 1', 'el', now()),
  ('M|m,m', 'M', 'M,m', 'em', now()),
  ('N|n', 'N', 'n', 'en', now()),
  ('W|w, w', 'W', 'W, w', 'w', now()),
  ('Y|y,y', 'Y', 'Y,y', 'y', now()),
  ('A|ari''tali', 'A', 'ari''tali', 'ah-ri-tá-li', now()),
  ('S|celador, celadora.'' var', 'S', 'celador, celadora.'' Var', 'se-la-dór', now()),
  ('M|maitre d''hotel, pi', 'M', 'maitre d''hotel, pi', 'maitre-dotél!', now()),
  ('N|nanu''t nanu', 'N', 'nanu''t nanu', 'nanu''t nanu', now())
ON CONFLICT (headword_key) DO UPDATE SET letter=EXCLUDED.letter, headword_orig=EXCLUDED.headword_orig, pronunciation=EXCLUDED.pronunciation, updated_at=EXCLUDED.updated_at;

-- 4) VERIFY (should show 54 rows, all keys starting with an UPPERCASE letter)
SELECT count(*) AS rows_fixed_or_added FROM word_edits WHERE headword_key IN ('A|angel', 'A|angeles', 'A|arcángel', 'E|evangelista', 'A|alange', 'A|angit', 'L|langis', 'N|ngeta', 'S|singil', 'P|panalangin', 'A|aire', 'A|autor', 'A|automobil', 'A|alai', 'K|caibat', 'K|caili', 'K|caingin', 'A|aldea', 'B|banua', 'B|bague', 'A|agua bendita', 'A|amanung sisuan', 'A|amor omnia vincit', 'C|campo santo', 'C|canto gregoriano', 'C|cara y cruz', 'C|carro de gerra', 'D|dalagang bukid', 'E|espiritu santo', 'F|florante at laura', 'A|abá!', 'A|aray!', 'A|aro!', 'B|ba!', 'A|ayba!', 'C|caramba!', 'H|ha!', 'B|burâ!', 'A|aiyo!', 'D|diosmio!', 'A|a, a', 'B|b, b', 'D|d, d', 'E|e, e', 'F|f, f', 'L|l, 1', 'M|m,m', 'N|n', 'W|w, w', 'Y|y,y', 'A|ari''tali', 'S|celador, celadora.'' var', 'M|maitre d''hotel, pi', 'N|nanu''t nanu');

COMMIT;
