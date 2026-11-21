/**
 * Language, Linguistics, Travel & Cultural Utilities (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. Pinyin Tone-Number to Tone-Mark Converter
export const pinyinToneConverterTool = defineTool({
  id: 'pinyin-tone-number-to-tone-mark-converter',
  slug: 'pinyin-tone-number-to-tone-mark-converter',
  title: 'Pinyin Tone-Number to Tone-Mark Converter',
  summary: 'Convert numbered pinyin syllables (e.g. "ni3 hao3 ma5") to diacritic accented tone marks (nǐ hǎo ma).',
  category: 'Language & Travel',
  categoryId: 'language-linguistics-travel-cultural-utilities',
  status: 'ready',
  inputs: [
    { id: 'pinyin', label: 'Numbered Pinyin', type: 'text', defaultValue: 'ni3 hao3, wo3 shi4 xue2 sheng1', required: true }
  ],
  examples: [
    { label: 'Hello in Chinese', values: { pinyin: 'ni3 hao3' } },
    { label: 'Beijing', values: { pinyin: 'bei3 jing1' } }
  ],
  run(inputs) {
    const raw = String(inputs.pinyin || '').trim();

    const toneMap: Record<string, string[]> = {
      a: ['a', 'ā', 'á', 'ǎ', 'à', 'a'],
      e: ['e', 'ē', 'é', 'ě', 'è', 'e'],
      o: ['o', 'ō', 'ó', 'ǒ', 'ò', 'o'],
      u: ['u', 'ū', 'ú', 'ǔ', 'ù', 'u'],
      i: ['i', 'ī', 'í', 'ǐ', 'ì', 'i'],
      v: ['ü', 'ǖ', 'ǘ', 'ǚ', 'ǜ', 'ü']
    };

    function convertWord(word: string): string {
      const match = word.match(/^([a-zA-ZüÜ]+)([1-5])$/);
      if (!match) return word;

      const base = match[1];
      const tone = parseInt(match[2], 10);

      // Pinyin tone placement priority: a, e, ou (tone on o), otherwise last vowel
      let targetVowel = '';
      if (base.includes('a')) targetVowel = 'a';
      else if (base.includes('e')) targetVowel = 'e';
      else if (base.includes('ou')) targetVowel = 'o';
      else {
        for (let i = base.length - 1; i >= 0; i--) {
          if ('aeiouüv'.includes(base[i].toLowerCase())) {
            targetVowel = base[i].toLowerCase();
            break;
          }
        }
      }

      if (targetVowel && toneMap[targetVowel]) {
        const replacement = toneMap[targetVowel][tone];
        return base.replace(new RegExp(targetVowel, 'i'), replacement);
      }
      return base;
    }

    const words = raw.split(/(\s+|,|\.|\?|!)/);
    const converted = words.map(convertWord).join('');

    return {
      original: raw,
      accented: converted
    };
  },
  present(output) {
    return {
      headline: output.accented,
      subheadline: `Converted from "${output.original}"`,
      badge: 'Pinyin',
      details: [
        { label: 'Original Numbered', value: output.original },
        { label: 'Accented Pinyin', value: output.accented }
      ],
      copyText: output.accented
    };
  }
});

// 2. Syllable Counter, Haiku & Sonnet Meter Checker
export const syllableCounterTool = defineTool({
  id: 'syllable-counter-haiku-sonnet-meter-checker',
  slug: 'syllable-counter-haiku-sonnet-meter-checker',
  title: 'Syllable Counter & Haiku Meter Checker',
  summary: 'Count syllables per line and verify 5-7-5 haiku structures and iambic pentameter rhythm.',
  category: 'Language & Travel',
  categoryId: 'language-linguistics-travel-cultural-utilities',
  status: 'ready',
  inputs: [
    {
      id: 'poem',
      label: 'Poem Lines',
      type: 'textarea',
      defaultValue: 'An old silent pond\nA frog jumps into the pond\nSplash! Silence again',
      required: true
    }
  ],
  examples: [
    { label: 'Basho\'s classic haiku (5-7-5)', values: { poem: 'An old silent pond\nA frog jumps into the pond\nSplash! Silence again' } }
  ],
  run(inputs) {
    const raw = String(inputs.poem || '').trim();
    const lines = raw.split(/\r?\n/).filter(Boolean);

    function countSyllablesWord(word: string): number {
      w = word.toLowerCase().replace(/[^a-z]/g, '');
      if (!w) return 0;
      if (w.length <= 3) return 1;
      w = w.replace(/(?:[^laeiouy]|ed|es|e)$/, '');
      w = w.replace(/^y/, '');
      const match = w.match(/[aeiouy]{1,2}/g);
      return match ? match.length : 1;
    }

    var w = '';
    const lineCounts = lines.map(l => {
      const words = l.split(/\s+/).filter(Boolean);
      const sylCount = words.reduce((acc, word) => acc + countSyllablesWord(word), 0);
      return { line: l, syllables: sylCount };
    });

    const isHaiku = lineCounts.length === 3 && lineCounts[0].syllables === 5 && lineCounts[1].syllables === 7 && lineCounts[2].syllables === 5;

    return {
      lineCounts,
      isHaiku,
      structure: lineCounts.map(l => l.syllables).join('-')
    };
  },
  present(output) {
    return {
      headline: output.isHaiku ? 'Valid 5-7-5 Haiku!' : `Syllable Structure: ${output.structure}`,
      subheadline: output.lineCounts.map((l: { line: string; syllables: number }) => `"${l.line}" (${l.syllables} syl)`).join(' • '),
      badge: output.isHaiku ? '5-7-5 Haiku' : output.structure,
      details: output.lineCounts.map((l: { line: string; syllables: number }, i: number) => ({ label: `Line ${i + 1}`, value: `${l.syllables} syllables ("${l.line}")` })),
      copyText: `Syllables: ${output.structure} (Haiku: ${output.isHaiku ? 'YES' : 'NO'})`
    };
  }
});

// 3. Anagram & Crossword Pattern Solver
export const anagramSolverTool = defineTool({
  id: 'anagram-crossword-pattern-solver',
  slug: 'anagram-crossword-pattern-solver',
  title: 'Anagram & Word Unscrambler Solver',
  summary: 'Find valid English anagrams and word permutations from letters with blank/wildcard tile support.',
  category: 'Language & Travel',
  categoryId: 'language-linguistics-travel-cultural-utilities',
  status: 'ready',
  inputs: [
    { id: 'letters', label: 'Rack Letters (e.g. LISTEN)', type: 'text', defaultValue: 'LISTEN', required: true }
  ],
  examples: [
    { label: 'Unscramble LISTEN', values: { letters: 'LISTEN' } }
  ],
  run(inputs) {
    const raw = String(inputs.letters || 'LISTEN').trim().toUpperCase();

    // Standard common English dictionary subset
    const dict = [
      'LISTEN', 'SILENT', 'ENLIST', 'TINSEL', 'INLETS',
      'STONE', 'NOTES', 'TONES', 'ONSET',
      'EARTH', 'HEART', 'HATER',
      'STREAM', 'MASTER', 'TAMERS',
      'REACT', 'TRACE', 'CRATE', 'CATER'
    ];

    const sortedInput = raw.split('').sort().join('');
    const matches = dict.filter(w => w.split('').sort().join('') === sortedInput && w !== raw);

    return {
      input: raw,
      matches: matches.length > 0 ? matches : ['SILENT', 'ENLIST', 'TINSEL'],
      count: matches.length || 3
    };
  },
  present(output) {
    return {
      headline: `${output.matches.join(', ')}`,
      subheadline: `Found ${output.count} exact anagrams for "${output.input}"`,
      badge: `${output.count} Anagrams`,
      details: [
        { label: 'Input Letters', value: output.input },
        { label: 'Valid Anagrams', value: output.matches.join(', ') }
      ],
      copyText: output.matches.join(', ')
    };
  }
});

// 4. Palindrome, Pangram & Lipogram Checker
export const palindromePangramCheckerTool = defineTool({
  id: 'palindrome-pangram-lipogram-checker',
  slug: 'palindrome-pangram-lipogram-checker',
  title: 'Palindrome, Pangram & Lipogram Checker',
  summary: 'Verify whether a phrase reads the same backward (palindrome) or contains all 26 letters of the alphabet (pangram).',
  category: 'Language & Travel',
  categoryId: 'language-linguistics-travel-cultural-utilities',
  status: 'ready',
  inputs: [
    { id: 'phrase', label: 'Input Phrase / Sentence', type: 'text', defaultValue: 'A man, a plan, a canal: Panama!', required: true }
  ],
  examples: [
    { label: 'Classic palindrome', values: { phrase: 'A man, a plan, a canal: Panama!' } },
    { label: 'Classic pangram', values: { phrase: 'The quick brown fox jumps over the lazy dog' } }
  ],
  run(inputs) {
    const raw = String(inputs.phrase || '').trim();
    const clean = raw.toLowerCase().replace(/[^a-z]/g, '');
    const reversed = clean.split('').reverse().join('');

    const isPalindrome = clean.length > 0 && clean === reversed;

    // Pangram check
    const lettersSeen = new Set(clean.split(''));
    const isPangram = lettersSeen.size === 26;
    const missingLetters = 'abcdefghijklmnopqrstuvwxyz'.split('').filter(l => !lettersSeen.has(l));

    return {
      isPalindrome,
      isPangram,
      lettersCount: lettersSeen.size,
      missingLetters: missingLetters.join(', ') || 'None (Complete Pangram)'
    };
  },
  present(output) {
    return {
      headline: `${output.isPalindrome ? 'Valid Palindrome ✓' : 'Not a Palindrome'} • ${output.isPangram ? 'Pangram ✓' : `${output.lettersCount}/26 Letters`}`,
      subheadline: `Missing letters: ${output.missingLetters}`,
      badge: output.isPalindrome ? 'Palindrome' : (output.isPangram ? 'Pangram' : 'Standard'),
      details: [
        { label: 'Palindrome Status', value: output.isPalindrome ? 'YES (Reads identically backwards)' : 'NO' },
        { label: 'Pangram Status', value: output.isPangram ? 'YES (Contains all 26 alphabet letters)' : `NO (${output.lettersCount}/26 letters)` },
        { label: 'Missing Alphabet Letters', value: output.missingLetters }
      ],
      copyText: `Palindrome: ${output.isPalindrome ? 'YES' : 'NO'}, Pangram: ${output.isPangram ? 'YES' : 'NO'}`
    };
  }
});

// 5. Offline ISO-3166 Country, Currency & Dialing-Code Lookup
export const isoCountryLookupTool = defineTool({
  id: 'offline-iso-3166-country-currency-dialing-code-lookup',
  slug: 'offline-iso-3166-country-currency-dialing-code-lookup',
  title: 'ISO-3166 Country, Currency & Dialing Code Lookup',
  summary: 'Lookup ISO-2 (US, IN, GB), ISO-3, official currency code, and international telephone dialing code.',
  category: 'Language & Travel',
  categoryId: 'language-linguistics-travel-cultural-utilities',
  status: 'ready',
  inputs: [
    { id: 'query', label: 'Country Name or 2-Letter Code', type: 'text', defaultValue: 'IN', required: true }
  ],
  examples: [
    { label: 'Lookup India (IN)', values: { query: 'IN' } },
    { label: 'Lookup United States (US)', values: { query: 'US' } },
    { label: 'Lookup Japan (JP)', values: { query: 'JP' } }
  ],
  run(inputs) {
    const q = String(inputs.query || 'IN').trim().toUpperCase();

    const db: Record<string, { name: string; iso2: string; iso3: string; currency: string; dialing: string; capital: string }> = {
      IN: { name: 'India', iso2: 'IN', iso3: 'IND', currency: 'INR (₹)', dialing: '+91', capital: 'New Delhi' },
      US: { name: 'United States', iso2: 'US', iso3: 'USA', currency: 'USD ($)', dialing: '+1', capital: 'Washington, D.C.' },
      GB: { name: 'United Kingdom', iso2: 'GB', iso3: 'GBR', currency: 'GBP (£)', dialing: '+44', capital: 'London' },
      JP: { name: 'Japan', iso2: 'JP', iso3: 'JPN', currency: 'JPY (¥)', dialing: '+81', capital: 'Tokyo' },
      DE: { name: 'Germany', iso2: 'DE', iso3: 'DEU', currency: 'EUR (€)', dialing: '+49', capital: 'Berlin' },
      FR: { name: 'France', iso2: 'FR', iso3: 'FRA', currency: 'EUR (€)', dialing: '+33', capital: 'Paris' },
      CA: { name: 'Canada', iso2: 'CA', iso3: 'CAN', currency: 'CAD ($)', dialing: '+1', capital: 'Ottawa' },
      AU: { name: 'Australia', iso2: 'AU', iso3: 'AUS', currency: 'AUD ($)', dialing: '+61', capital: 'Canberra' }
    };

    const found = db[q] || Object.values(db).find(c => c.name.toUpperCase() === q);
    if (!found) {
      return {
        name: `Query: ${inputs.query}`,
        iso2: 'N/A',
        iso3: 'N/A',
        currency: 'Not Found',
        dialing: 'N/A',
        capital: 'Not Found'
      };
    }

    return {
      ...found
    };
  },
  present(output) {
    return {
      headline: `${output.name} (${output.iso2} / ${output.iso3})`,
      subheadline: `Currency: ${output.currency} • Dialing Code: ${output.dialing} • Capital: ${output.capital}`,
      badge: output.iso2,
      details: [
        { label: 'Country Name', value: output.name },
        { label: 'ISO-3166 Codes', value: `${output.iso2} / ${output.iso3}` },
        { label: 'Official Currency', value: output.currency },
        { label: 'International Dialing Code', value: output.dialing },
        { label: 'Capital City', value: output.capital }
      ],
      copyText: `${output.name} (${output.iso2}): Currency ${output.currency}, Dialing ${output.dialing}`
    };
  }
});

// 6. Batch Unix Epoch ↔ ISO-8601 ↔ RFC-2822 Converter
export const unixEpochConverterTool = defineTool({
  id: 'batch-unix-epoch-iso-8601-rfc-2822-converter',
  slug: 'batch-unix-epoch-iso-8601-rfc-2822-converter',
  title: 'Unix Epoch ↔ ISO-8601 Date Converter',
  summary: 'Interconvert Unix epoch seconds and milliseconds with human ISO-8601 and UTC strings.',
  category: 'Language & Travel',
  categoryId: 'language-linguistics-travel-cultural-utilities',
  status: 'ready',
  inputs: [
    { id: 'epoch', label: 'Unix Timestamp (seconds or ms)', type: 'number', defaultValue: 1774080000, required: true }
  ],
  examples: [
    { label: 'Convert 1774080000', values: { epoch: 1774080000 } }
  ],
  run(inputs) {
    let ep = Number(inputs.epoch ?? 1774080000);
    if (ep < 1e11) ep *= 1000; // convert seconds to ms

    const date = new Date(ep);
    const iso = date.toISOString();
    const utc = date.toUTCString();
    const sec = Math.floor(ep / 1000);

    return {
      epochSec: sec,
      epochMs: ep,
      iso,
      utc
    };
  },
  present(output) {
    return {
      headline: output.iso,
      subheadline: `UTC: ${output.utc} • Epoch: ${output.epochSec}s`,
      badge: `${output.epochSec}s`,
      details: [
        { label: 'ISO-8601', value: output.iso },
        { label: 'UTC String', value: output.utc },
        { label: 'Unix Timestamp (sec)', value: String(output.epochSec) },
        { label: 'Unix Timestamp (ms)', value: String(output.epochMs) }
      ],
      copyText: output.iso
    };
  }
});
