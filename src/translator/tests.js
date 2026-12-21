// 20 English sentences and the Kapampangan shape the rules should build.
// The test page and the Node script use this list. `must` is the structural
// shape, not a claim that no other correct sentence exists.

export const TEST_CASES = [
  { en: 'I ate the fish.', kp: 'Pengan ke ing asan.', must: ['Pengan', 'ke', 'ing asan'], why: ['goal focus', 'completed'] },
  { en: 'He is reading a book.', kp: 'Mamasâ yang libro.', must: ['Mamasâ', 'yang libro'], why: ['actor focus', 'ongoing'] },
  { en: 'Do you have water?', kp: 'Atin ka uaring danum?', must: ['Atin', 'ka uaring danum'], why: ['question', 'existential', 'uari', 'vowel exception'] },
  { en: 'Do you have hot water?', kp: 'Atin ka uaring mapaling danum?', must: ['Atin', 'ka uaring mapaling danum'], why: ['question', 'uari', 'vowel exception'] },
  { en: 'Do you have water?', kp: 'Atin kang danom?', must: ['Atin kang danom'], why: ['question', 'vowel change', 'u becomes o'], options: { questionStyle: 'vowel' } },
  { en: 'Do you have rice?', kp: 'Atin kang nase?', must: ['Atin kang nase'], why: ['question', 'vowel change', 'i becomes e'], options: { questionStyle: 'vowel' } },
  { en: 'There is no rice.', kp: 'Alang nasi.', must: ['Alang nasi'], why: ['negative', 'existential'] },
  { en: 'I will go to the market.', kp: 'Munta ku king palengke.', must: ['Munta', 'ku', 'king palengke'], why: ['not yet started', 'place'] },
  { en: 'They are in the house.', kp: 'Atiu la king bale.', must: ['Atiu', 'la', 'king bale'], why: ['existential', 'absolutive'] },
  { en: 'The child is sleeping.', kp: 'Matudtud ya ing anak.', must: ['Matudtud', 'ya', 'ing anak'], why: ['actor focus', 'topic'] },
  { en: 'The dog ate the rice.', kp: 'Pengan na ing nasi ning asu.', must: ['Pengan', 'na', 'ing nasi', 'ning asu'], why: ['goal focus', 'ergative'] },
  { en: 'I am eating rice.', kp: 'Mamangan kung nasi.', must: ['Mamangan', 'kung nasi'], why: ['actor focus', 'ongoing'] },
  { en: 'You will write a book.', kp: 'Sumulat kang libro.', must: ['Sumulat', 'kang libro'], why: ['not yet started', 'linker'] },
  { en: 'He gave me the book.', kp: 'Binie ne ing libro kaku.', must: ['Binie', 'ne', 'ing libro', 'kaku'], why: ['goal focus', 'fused'] },
  { en: 'We are buying two fish.', kp: 'Sasali tamung aduang asan.', must: ['Sasali', 'tamung', 'aduang asan'], why: ['ongoing', 'numbers'] },
  { en: 'She is cooking rice.', kp: 'Lulutu yang nasi.', must: ['Lulutu', 'yang nasi'], why: ['ongoing', 'actor focus'] },
  { en: 'I drank water.', kp: 'Minum kung danum.', must: ['Minum', 'kung danum'], why: ['completed', 'actor focus'] },
  { en: 'Do not eat the fish.', kp: 'E ka mangan asan.', must: ['E ka', 'mangan', 'asan'], why: ['negative', 'command'] },
  { en: 'Eat the fish.', kp: 'Pangan mu ing asan.', must: ['Pangan', 'mu', 'ing asan'], why: ['command', 'goal focus'] },
  { en: 'Are you eating rice?', kp: 'Mamangan ka uaring nasi?', must: ['Mamangan ka uaring nasi'], why: ['question', 'ongoing', 'uari', 'vowel exception'] },
  { en: 'Is he sleeping?', kp: 'Matudtud ya uari?', must: ['Matudtud ya uari'], why: ['question', 'actor focus', 'uari', 'vowel exception'] },
  { en: 'I have no money.', kp: 'Ala kung kualta.', must: ['Ala', 'kung kualta'], why: ['negative', 'possession'] },
  { en: 'There is water in the house.', kp: 'Ati danum king bale.', must: ['Ati', 'danum', 'king bale'], why: ['existential', 'place'] },
  { en: 'Let us go to hell.', kp: 'Munta tamu impyernu.', must: ['Munta', 'tamu', 'impyernu'], why: ['hortative', 'tamu', 'inclusive'] },
  { en: 'Let the two of us go to hell.', kp: 'Munta kata impyernu.', must: ['Munta', 'kata', 'impyernu'], why: ['hortative', 'kata', 'inclusive'], options: { twoPeople: true } },
  { en: "Let's eat.", kp: 'Mangan tamu.', must: ['Mangan', 'tamu'], why: ['hortative', 'not yet started', 'tamu'] },
  { en: "Let's eat rice.", kp: 'Mangan tamu nasi.', must: ['Mangan', 'tamu', 'nasi'], why: ['hortative', 'tamu'] },
  { en: 'The child is not sleeping.', kp: 'Ali ya matudtud ing anak.', must: ['Ali ya', 'matudtud', 'ing anak'], why: ['negative'] },
  { en: 'He is not eating.', kp: 'Ali ya mamangan.', must: ['Ali ya', 'mamangan'], why: ['negative'] },
  { en: 'The children are sleeping.', kp: 'Matudtud la ring anak.', must: ['Matudtud', 'la', 'ring anak'], why: ['actor focus', 'absolutive'] },
  { en: 'The frying pan is durable.', kp: 'Matibe ya ing kauali.', must: ['Matibe', 'ya', 'ing kauali'], why: ['state'] },
  { en: 'He has two names.', kp: 'Atin yang aduang lagyu.', must: ['Atin yang', 'aduang lagyu'], why: ['possession'] },
];

// Three sentences that must also come back from Kapampangan to English.
export const REVERSE_CASES = [
  { kp: 'Pengan ke ing asan.', en: 'I ate the fish.' },
  { kp: 'Mamangan kung nasi.', en: 'I am eating rice.' },
  { kp: 'Atiu la king bale.', en: 'They are in the house.' },
  { kp: 'Mangan kata.', en: 'We will eat.' },
  { kp: 'Binie ku ing libro keya.', en: 'The book was given to him.' },
  { kp: 'Mátudtud ya?', en: 'Is he sleeping?' },
  { kp: 'Matudtud ya ing anak?', en: 'Is the child sleeping?' },
  { kp: 'Atiu la king bale?', en: 'Are they in the house?' },
  { kp: 'Pengan ke ing asan?', en: 'Did I eat the fish?' },
  { kp: 'Matibe ya.', en: 'It is durable.' },
  { kp: 'Matibe ya ing bale.', en: 'The house is durable.' },
  { kp: 'Matibe ya ing kauali.', en: 'The frying pan is durable.' },
];
