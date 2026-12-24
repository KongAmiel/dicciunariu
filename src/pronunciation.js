import { h } from './ui.js';

const MARKS = [
  ['a e i o u (no mark)', 'Short vowel (no length mark in IPA). An unmarked open-syllable a is the short schwa /ə/, except an open penult a before a final acute vowel, which is long /aː/ (papák, kabúd)'],
  ['á é í ó ú', 'Long or stressed vowel'],
  ['â ê î ô û', 'Guttural vowel with a glottal stop'],
  ['ğ', 'The nasal in nğ + vowel'],
  ['underline (printed sources)', 'The accent or stress on the syllable or vowel'],
];

const LINGUISTS = [
  ['Fray Diego Bergaño', 'Vocabulario de la lengua pampanga (1732; reprinted 1860), translated by Fr. Venancio Q. Samson.'],
  ['Luther Parker', 'An English-Spanish-Pampango Dictionary (Manila, 1905).'],
  ['Virginia Gamboa-Mendoza', 'Phonological Peculiarities of Pampangan (1940).'],
  ['Michael L. Forman', 'Kapampangan Dictionary (Hawaii, 1971).'],
  ['Leatrice T. Mirikitani', 'Kapampangan Syntax (1972); Speaking Kapampangan.'],
  ['Anicia del Corro', 'Kapampangan Morphophonemics (1980); Kapampangan Lexicography (1984).'],
  ['Ernesto C. Turla', 'Classic Kapampangan Dictionary (2000).'],
  ['Venancio Q. Samson', 'Kapampangan Dictionary (Center for Kapampangan Studies, Holy Angel University, 2011).'],
];

export function renderPronunciation(view) {
  const marks = h(
    'div',
    { class: 'tr-table-wrap' },
    h(
      'table',
      { class: 'tr-table' },
      h('thead', null, h('tr', null, h('th', { text: 'Mark' }), h('th', { text: 'Meaning' }))),
      h(
        'tbody',
        null,
        ...MARKS.map(([mark, meaning]) =>
          h('tr', null, h('td', null, h('code', { text: mark })), h('td', { text: meaning }))
        )
      )
    )
  );

  view.append(
    h(
      'div',
      { class: 'prose' },
      h('a', { class: 'back', href: '#/about', text: '← About' }),
      h('h1', { text: 'Pronunciation and diacritics' }),
      h('p', {
        text: 'Kapampángan spelling is kept exactly as printed. The marks above the vowels show stress, length and the glottal stop, and one spelling can be several different words.',
      }),

      h('h2', { text: 'Why the marks matter' }),
      h(
        'ul',
        null,
        h('li', null, h('b', { text: 'Másakit ku' }), ' — I am sick'),
        h('li', null, h('b', { text: 'Masákit ya' }), ' — it is difficult'),
        h('li', null, h('b', { text: 'Masakít ya' }), ' — it is painful')
      ),

      h('h2', { text: 'Marks used here' }),
      marks,

      h('h2', { text: 'Notes from the sources' }),
      h(
        'p',
        null,
        h('em', {
          text: '“The accent mark is used only to show upon which syllable the force of the voice falls and does not show the finer distinctions of accent.”',
        }),
        ' — Luther Parker, 1905. He adds that the spelling and pronunciation used are those of Bacolor.'
      ),
      h('p', {
        text: 'Samson’s Kapampangan Dictionary (2011) prints an underline for stress in many entries. The underline rescan in this project proposes acute accents from those underlines, and a native speaker checks them.',
      }),

      h('h2', { text: 'In respect for the linguists who documented Kapampángan' }),
      h('p', {
        text: 'This project follows their work and keeps their spellings as printed. The credit is theirs; the mistakes in this app are ours.',
      }),
      h('ul', null, ...LINGUISTS.map(([name, work]) => h('li', null, h('b', { text: name }), ' — ' + work))),

      h('h2', { text: 'Open the sources' }),
      h(
        'ul',
        null,
        h(
          'li',
          null,
          h(
            'a',
            { href: '/bergano/Parker-1905-English-Spanish-Pampango.pdf', target: '_blank', rel: 'noopener' },
            'Parker, An English-Spanish-Pampango Dictionary (1905), PDF'
          )
        ),
        h(
          'li',
          null,
          h(
            'a',
            { href: '/bergano/Kapampangan_Dictionary.pdf', target: '_blank', rel: 'noopener' },
            'Samson, Kapampangan Dictionary (2011), PDF'
          )
        )
      ),
      h('p', {
        class: 'note',
        text: 'For study and research only. The original works belong to their authors and publishers.',
      })
    )
  );
}
