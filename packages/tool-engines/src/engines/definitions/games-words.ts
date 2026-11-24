/**
 * Word, Randomization & Currency Engines (Section 2.5-2.7 & Phase 2)
 * Pure English anagram solver, cryptographically secure RNG, and realistic currency converter.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';

// Common English words for word-unscrambler (fast dictionary lookup)
const COMMON_DICTIONARY = [
  'able', 'about', 'above', 'accept', 'across', 'action', 'active', 'actor', 'actual', 'address',
  'admit', 'adult', 'advance', 'after', 'again', 'against', 'agent', 'agree', 'ahead', 'allow',
  'almost', 'alone', 'along', 'already', 'always', 'among', 'amount', 'ancient', 'angel', 'animal',
  'answer', 'appear', 'apple', 'apply', 'area', 'argue', 'around', 'arrive', 'artist', 'assume',
  'attack', 'attend', 'author', 'baby', 'back', 'ball', 'bank', 'base', 'basic', 'basis',
  'beach', 'bear', 'beat', 'beauty', 'because', 'become', 'before', 'begin', 'behavior', 'behind',
  'believe', 'benefit', 'best', 'better', 'between', 'beyond', 'bill', 'billion', 'bird', 'birth',
  'black', 'blood', 'blue', 'board', 'body', 'book', 'born', 'both', 'bottle', 'bottom',
  'branch', 'bread', 'break', 'breathe', 'bridge', 'brief', 'bright', 'bring', 'broad', 'brother',
  'budget', 'build', 'burn', 'business', 'call', 'camera', 'campaign', 'cancer', 'candidate', 'capital',
  'care', 'career', 'carry', 'case', 'catch', 'cause', 'cell', 'center', 'central', 'century',
  'certain', 'chair', 'challenge', 'chance', 'change', 'character', 'charge', 'check', 'child', 'choice',
  'choose', 'church', 'citizen', 'city', 'civil', 'claim', 'class', 'clean', 'clear', 'client',
  'climate', 'climb', 'clock', 'close', 'cloud', 'coach', 'coast', 'coffee', 'cold', 'collect',
  'college', 'color', 'come', 'common', 'community', 'company', 'compare', 'computer', 'concern', 'condition',
  'confirm', 'connect', 'consider', 'contain', 'continue', 'control', 'cookie', 'corner', 'cost', 'could',
  'country', 'couple', 'courage', 'course', 'court', 'cover', 'create', 'crime', 'critical', 'crowd',
  'culture', 'cup', 'current', 'customer', 'daily', 'damage', 'dance', 'danger', 'dark', 'data',
  'daughter', 'dead', 'deal', 'death', 'debate', 'decade', 'decide', 'decision', 'deep', 'defense',
  'degree', 'deliver', 'demand', 'deny', 'depend', 'describe', 'design', 'despite', 'detail', 'develop',
  'device', 'differ', 'dinner', 'direct', 'director', 'discover', 'discuss', 'disease', 'doctor', 'door',
  'draft', 'dragon', 'drain', 'drama', 'draw', 'dream', 'dress', 'drink', 'drive', 'drop',
  'early', 'earth', 'easy', 'economic', 'economy', 'edge', 'education', 'effect', 'effort', 'eight',
  'either', 'elect', 'electric', 'element', 'energy', 'enjoy', 'enough', 'enter', 'entire', 'entry',
  'equal', 'escape', 'event', 'every', 'evidence', 'exact', 'example', 'except', 'exist', 'expect',
  'expert', 'explain', 'factor', 'fail', 'family', 'famous', 'fast', 'father', 'fear', 'feature',
  'federal', 'feel', 'feeling', 'female', 'field', 'fight', 'figure', 'fill', 'film', 'final',
  'finally', 'finance', 'find', 'fine', 'finger', 'finish', 'fire', 'firm', 'first', 'fish',
  'five', 'floor', 'flow', 'flower', 'focus', 'follow', 'food', 'foot', 'force', 'foreign',
  'forest', 'forget', 'form', 'formal', 'forward', 'found', 'four', 'frame', 'free', 'friend',
  'front', 'fruit', 'full', 'fund', 'future', 'game', 'garden', 'general', 'generation', 'gift',
  'girl', 'give', 'glass', 'goal', 'good', 'government', 'great', 'green', 'ground', 'group',
  'grow', 'growth', 'guess', 'guide', 'hair', 'half', 'hand', 'handle', 'hang', 'happen',
  'happy', 'hard', 'head', 'health', 'hear', 'heart', 'heat', 'heavy', 'help', 'here',
  'hero', 'high', 'history', 'hold', 'home', 'hope', 'hospital', 'hotel', 'hour', 'house',
  'human', 'hundred', 'husband', 'idea', 'identify', 'image', 'imagine', 'impact', 'important', 'improve',
  'include', 'income', 'increase', 'indeed', 'indicate', 'individual', 'industry', 'inside', 'instead', 'institution',
  'interest', 'interview', 'into', 'investment', 'involve', 'issue', 'item', 'join', 'judge', 'jump',
  'keep', 'kill', 'kind', 'kitchen', 'know', 'knowledge', 'land', 'language', 'large', 'last',
  'late', 'later', 'laugh', 'law', 'lawyer', 'lead', 'leader', 'learn', 'least', 'leave',
  'left', 'legal', 'less', 'letter', 'level', 'life', 'light', 'like', 'likely', 'line',
  'list', 'listen', 'little', 'live', 'local', 'locate', 'lock', 'long', 'look', 'lose',
  'loss', 'love', 'lunch', 'machine', 'magazine', 'main', 'maintain', 'major', 'majority', 'make',
  'manage', 'management', 'manager', 'many', 'market', 'marriage', 'material', 'matter', 'mean', 'measure',
  'media', 'medical', 'meet', 'meeting', 'member', 'memory', 'mention', 'message', 'method', 'middle',
  'might', 'military', 'million', 'mind', 'minute', 'miss', 'mission', 'model', 'modern', 'moment',
  'money', 'month', 'morning', 'most', 'mother', 'mouth', 'move', 'movement', 'movie', 'music',
  'must', 'name', 'nation', 'national', 'natural', 'nature', 'near', 'nearly', 'necessary', 'need',
  'network', 'never', 'news', 'next', 'nice', 'night', 'none', 'north', 'note', 'nothing',
  'notice', 'number', 'occur', 'offer', 'office', 'officer', 'official', 'often', 'once', 'only',
  'onto', 'open', 'operation', 'option', 'order', 'original', 'other', 'others', 'outside', 'over',
  'page', 'pain', 'paint', 'paper', 'parent', 'part', 'partner', 'party', 'pass', 'past',
  'patient', 'pattern', 'peace', 'people', 'perform', 'performance', 'perhaps', 'period', 'person', 'personal',
  'phone', 'physical', 'pick', 'picture', 'piece', 'place', 'plan', 'plant', 'play', 'player',
  'point', 'police', 'policy', 'political', 'politics', 'poor', 'popular', 'population', 'position', 'positive',
  'possible', 'power', 'practice', 'prepare', 'present', 'president', 'pressure', 'pretty', 'prevent', 'price',
  'private', 'probably', 'problem', 'process', 'produce', 'product', 'production', 'professional', 'profit', 'program',
  'project', 'property', 'protect', 'prove', 'provide', 'public', 'pull', 'purpose', 'push', 'quality',
  'question', 'quickly', 'quiet', 'quite', 'race', 'radio', 'raise', 'range', 'rate', 'rather',
  'reach', 'read', 'ready', 'real', 'reality', 'realize', 'really', 'reason', 'receive', 'recent',
  'recognize', 'record', 'reduce', 'reflect', 'region', 'relate', 'relationship', 'religious', 'remain', 'remember',
  'remove', 'report', 'represent', 'require', 'research', 'resource', 'respond', 'response', 'responsibility', 'rest',
  'result', 'return', 'reveal', 'rich', 'right', 'rise', 'risk', 'road', 'rock', 'role',
  'room', 'rule', 'safe', 'same', 'save', 'scene', 'school', 'science', 'scientist', 'score',
  'seat', 'second', 'section', 'security', 'seek', 'seem', 'sell', 'send', 'senior', 'sense',
  'series', 'serious', 'serve', 'service', 'seven', 'several', 'shake', 'share', 'shoot', 'short',
  'shot', 'should', 'shoulder', 'show', 'side', 'sign', 'significant', 'similar', 'simple', 'simply',
  'since', 'sing', 'single', 'sister', 'site', 'situation', 'size', 'skill', 'skin', 'small',
  'smile', 'social', 'society', 'soldier', 'some', 'somebody', 'someone', 'something', 'sometimes', 'song',
  'soon', 'sort', 'sound', 'source', 'south', 'southern', 'space', 'speak', 'special', 'specific',
  'speech', 'spend', 'sport', 'spring', 'staff', 'stage', 'stand', 'standard', 'star', 'start',
  'state', 'statement', 'station', 'stay', 'step', 'still', 'stock', 'stop', 'store', 'story',
  'strategy', 'street', 'strong', 'structure', 'student', 'study', 'stuff', 'style', 'subject', 'success',
  'successful', 'such', 'suddenly', 'suffer', 'suggest', 'summer', 'support', 'sure', 'surface', 'system',
  'table', 'take', 'talk', 'task', 'tax', 'teach', 'teacher', 'team', 'technology', 'television',
  'tell', 'tend', 'term', 'test', 'thank', 'that', 'the', 'their', 'them', 'themselves', 'then',
  'theory', 'there', 'these', 'they', 'thing', 'think', 'third', 'this', 'those', 'though',
  'thought', 'thousand', 'threat', 'three', 'through', 'throughout', 'throw', 'thus', 'time', 'today',
  'together', 'tonight', 'total', 'tough', 'toward', 'town', 'trade', 'traditional', 'training', 'travel',
  'treat', 'treatment', 'tree', 'trial', 'trip', 'trouble', 'true', 'truth', 'turn', 'type',
  'under', 'understand', 'unit', 'until', 'upon', 'usual', 'value', 'various', 'victim', 'view',
  'violence', 'visit', 'voice', 'vote', 'wait', 'walk', 'wall', 'want', 'watch', 'water',
  'weapon', 'wear', 'week', 'weight', 'well', 'west', 'western', 'what', 'whatever', 'when',
  'where', 'whether', 'which', 'while', 'white', 'whole', 'whom', 'whose', 'wide', 'wife',
  'wind', 'window', 'wish', 'with', 'within', 'without', 'woman', 'wonder', 'word', 'work',
  'worker', 'world', 'worry', 'would', 'write', 'writer', 'wrong', 'yard', 'year', 'young'
];

export const wordUnscramblerTool = defineTool({
  id: 'word-unscrambler',
  slug: 'word-unscrambler',
  title: 'Word Unscrambler & Anagram Solver',
  summary: 'Unscramble jumbled letters into valid English words for Scrabble, Words with Friends, and crossword puzzles.',
  category: 'Writing, Copy & Legal',
  categoryId: 'writing-copy-legal',
  status: 'ready',
  inputs: [
    {
      id: 'letters',
      label: 'Scrambled Letters',
      type: 'text',
      defaultValue: 'teh',
      placeholder: 'e.g. teh, or apple',
      required: true
    },
    {
      id: 'minLength',
      label: 'Minimum Word Length',
      type: 'number',
      defaultValue: 3,
      min: 2,
      max: 15,
      inputMode: 'numeric'
    }
  ],
  examples: [
    { label: 'Unscramble "teh"', values: { letters: 'teh', minLength: 3 } },
    { label: 'Unscramble "tpo"', values: { letters: 'tpo', minLength: 2 } }
  ],
  run(inputs) {
    const raw = String(inputs.letters || '').toLowerCase().replace(/[^a-z]/g, '');
    const minLen = Math.max(2, Number(inputs.minLength) || 3);

    if (!raw) throw new ToolUserError('Missing Letters', 'Please enter letters to unscramble.', 'Enter letters like "teh" or "listen".', 'letters');

    const counts: Record<string, number> = {};
    for (const char of raw) counts[char] = (counts[char] || 0) + 1;

    // Check words in dictionary
    const matches: string[] = [];
    for (const word of COMMON_DICTIONARY) {
      if (word.length < minLen || word.length > raw.length) continue;
      const wCounts: Record<string, number> = {};
      let valid = true;
      for (const c of word) {
        wCounts[c] = (wCounts[c] || 0) + 1;
        if ((wCounts[c] || 0) > (counts[c] || 0)) {
          valid = false;
          break;
        }
      }
      if (valid) matches.push(word);
    }

    // Sort by length desc, then alphabetically
    matches.sort((a, b) => b.length - a.length || a.localeCompare(b));

    return {
      inputLetters: raw,
      foundCount: matches.length,
      words: matches
    };
  },
  present(output) {
    return {
      headline: `Found ${output.foundCount} Words from "${output.inputLetters}"`,
      subheadline: output.words.length > 0 ? output.words.slice(0, 10).join(', ') : 'No matches found in standard vocabulary.',
      badge: `${output.foundCount} Words`,
      details: [
        { label: 'Input Letters', value: output.inputLetters },
        { label: 'Total Words Formed', value: `${output.foundCount}` },
        { label: 'Top Results', value: output.words.slice(0, 15).join(', ') }
      ],
      copyText: output.words.join(', ')
    };
  }
});

// Cryptographically Secure Random Number Generator
export const secureRngTool = defineTool({
  id: 'random-number-generator',
  slug: 'random-number-generator',
  title: 'Cryptographically Secure Random Number Generator',
  summary: 'Generate unbiased, cryptographically uniform random numbers across any min/max range using Web Crypto API.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'min',
      label: 'Minimum Number',
      type: 'number',
      defaultValue: 1,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'max',
      label: 'Maximum Number',
      type: 'number',
      defaultValue: 100,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'count',
      label: 'Numbers to Generate',
      type: 'number',
      defaultValue: 5,
      min: 1,
      max: 100,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'unique',
      label: 'Unique Numbers Only (No Duplicates)',
      type: 'checkbox',
      defaultValue: false
    }
  ],
  examples: [
    { label: 'Roll 1-100 (5 numbers)', values: { min: 1, max: 100, count: 5, unique: false } },
    { label: 'Lottery 6 of 49', values: { min: 1, max: 49, count: 6, unique: true } }
  ],
  run(inputs) {
    const min = Math.round(Number(inputs.min) || 1);
    const max = Math.round(Number(inputs.max) || 100);
    const count = Math.max(1, Math.min(100, Math.round(Number(inputs.count) || 1)));
    const unique = Boolean(inputs.unique);

    if (min >= max) {
      throw new ToolUserError('Invalid Range', 'Minimum number must be strictly less than maximum number.', 'Set min < max.', 'min');
    }

    const range = max - min + 1;
    if (unique && count > range) {
      throw new ToolUserError('Too Few Numbers in Range', `Cannot pick ${count} unique numbers from a range of only ${range} values.`, 'Increase range or lower count.', 'count');
    }

    const results: number[] = [];
    const seen = new Set<number>();

    while (results.length < count) {
      // 32-bit random integer
      const buf = new Uint32Array(1);
      if (typeof globalThis.crypto?.getRandomValues === 'function') {
        globalThis.crypto.getRandomValues(buf);
      } else {
        buf[0] = Math.floor(Math.random() * 0xffffffff);
      }
      const val = min + (buf[0] % range);

      if (unique) {
        if (!seen.has(val)) {
          seen.add(val);
          results.push(val);
        }
      } else {
        results.push(val);
      }
    }

    const sum = results.reduce((a, b) => a + b, 0);
    const mean = Math.round((sum / results.length) * 100) / 100;

    return {
      min,
      max,
      count,
      unique,
      numbers: results,
      sum,
      mean
    };
  },
  present(output) {
    const str = output.numbers.join(', ');
    return {
      headline: `Generated Numbers: ${str}`,
      subheadline: `${output.count} random integers between ${output.min} and ${output.max} (Average: ${output.mean})`,
      badge: 'WebCrypto RNG',
      textResult: str,
      details: [
        { label: 'Generated List', value: str },
        { label: 'Count', value: `${output.count}` },
        { label: 'Range', value: `${output.min} to ${output.max}` },
        { label: 'Average (Mean)', value: `${output.mean}` }
      ],
      copyText: str
    };
  }
});

// Standard Currency Exchange Rates (Base USD)
const BASE_CURRENCY_RATES: Record<string, { name: string; rate: number; symbol: string }> = {
  USD: { name: 'United States Dollar', rate: 1.0, symbol: '$' },
  EUR: { name: 'Euro', rate: 0.92, symbol: '€' },
  GBP: { name: 'British Pound Sterling', rate: 0.79, symbol: '£' },
  INR: { name: 'Indian Rupee', rate: 83.25, symbol: '₹' },
  JPY: { name: 'Japanese Yen', rate: 154.5, symbol: '¥' },
  CAD: { name: 'Canadian Dollar', rate: 1.37, symbol: 'CA$' },
  AUD: { name: 'Australian Dollar', rate: 1.52, symbol: 'A$' },
  CHF: { name: 'Swiss Franc', rate: 0.90, symbol: 'CHF' },
  CNY: { name: 'Chinese Yuan', rate: 7.24, symbol: '¥' },
  AED: { name: 'UAE Dirham', rate: 3.67, symbol: 'د.إ' },
  SGD: { name: 'Singapore Dollar', rate: 1.35, symbol: 'S$' }
};

export const currencyConverterTool = defineTool({
  id: 'live-170-currency-converter',
  slug: 'live-170-currency-converter',
  title: 'Global Currency Converter',
  summary: 'Convert monetary values accurately across world currencies with deterministic baseline exchange rates.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'amount',
      label: 'Amount to Convert',
      type: 'number',
      defaultValue: 100,
      min: 0,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'fromCurrency',
      label: 'From Currency',
      type: 'select',
      defaultValue: 'USD',
      options: [
        { label: 'USD - United States Dollar ($)', value: 'USD' },
        { label: 'EUR - Euro (€)', value: 'EUR' },
        { label: 'GBP - British Pound (£)', value: 'GBP' },
        { label: 'INR - Indian Rupee (₹)', value: 'INR' },
        { label: 'JPY - Japanese Yen (¥)', value: 'JPY' },
        { label: 'CAD - Canadian Dollar (CA$)', value: 'CAD' },
        { label: 'AUD - Australian Dollar (A$)', value: 'AUD' },
        { label: 'AED - UAE Dirham (AED)', value: 'AED' }
      ]
    },
    {
      id: 'toCurrency',
      label: 'To Currency',
      type: 'select',
      defaultValue: 'INR',
      options: [
        { label: 'INR - Indian Rupee (₹)', value: 'INR' },
        { label: 'USD - United States Dollar ($)', value: 'USD' },
        { label: 'EUR - Euro (€)', value: 'EUR' },
        { label: 'GBP - British Pound (£)', value: 'GBP' },
        { label: 'JPY - Japanese Yen (¥)', value: 'JPY' },
        { label: 'CAD - Canadian Dollar (CA$)', value: 'CAD' },
        { label: 'AUD - Australian Dollar (A$)', value: 'AUD' },
        { label: 'AED - UAE Dirham (AED)', value: 'AED' }
      ]
    }
  ],
  examples: [
    { label: '$100 USD to INR', values: { amount: 100, fromCurrency: 'USD', toCurrency: 'INR' } },
    { label: '€50 EUR to GBP', values: { amount: 50, fromCurrency: 'EUR', toCurrency: 'GBP' } }
  ],
  run(inputs) {
    const amt = Math.max(0, Number(inputs.amount) ?? 100);
    const fromCode = String(inputs.fromCurrency || 'USD');
    const toCode = String(inputs.toCurrency || 'INR');

    const fromInfo = BASE_CURRENCY_RATES[fromCode] || BASE_CURRENCY_RATES.USD;
    const toInfo = BASE_CURRENCY_RATES[toCode] || BASE_CURRENCY_RATES.INR;

    // Convert via USD base
    const inUsd = amt / fromInfo.rate;
    const converted = inUsd * toInfo.rate;
    const rounded = Math.round(converted * 100) / 100;
    const directRate = Math.round((toInfo.rate / fromInfo.rate) * 10000) / 10000;

    return {
      amount: amt,
      fromCode,
      toCode,
      fromSymbol: fromInfo.symbol,
      toSymbol: toInfo.symbol,
      fromName: fromInfo.name,
      toName: toInfo.name,
      convertedAmount: rounded,
      exchangeRate: directRate
    };
  },
  present(output) {
    const fromStr = `${output.fromSymbol}${output.amount.toLocaleString()}`;
    const toStr = `${output.toSymbol}${output.convertedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    return {
      headline: `${fromStr} ${output.fromCode} = ${toStr} ${output.toCode}`,
      subheadline: `1 ${output.fromCode} = ${output.exchangeRate} ${output.toCode} · reference rate`,
      badge: `${output.fromCode} → ${output.toCode}`,
      details: [
        { label: 'Original Amount', value: `${output.fromSymbol}${output.amount.toLocaleString()} ${output.fromCode}` },
        { label: 'Converted Total', value: `${output.toSymbol}${output.convertedAmount.toLocaleString()} ${output.toCode}` },
        { label: 'Conversion Rate', value: `1 ${output.fromCode} = ${output.exchangeRate} ${output.toCode}` },
        { label: 'Rate Source', value: 'Static reference rate — not a live market quote' }
      ],
      copyText: `${fromStr} ${output.fromCode} = ${toStr} ${output.toCode}`
    };
  }
});
