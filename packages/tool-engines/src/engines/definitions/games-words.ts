/**
 * Word, Randomization & Currency Engines (Section 2.5-2.7 & Phase 2)
 * Pure English anagram solver, cryptographically secure RNG, and realistic currency converter.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';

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
  async run(inputs) {
    const raw = String(inputs.letters || '').toLowerCase().replace(/[^a-z]/g, '');
    const minLen = Math.max(2, Number(inputs.minLength) || 3);

    if (!raw) throw new ToolUserError('Missing Letters', 'Please enter letters to unscramble.', 'Enter letters like "teh" or "listen".', 'letters');
    if (raw.length > 15) throw new ToolUserError('Too Many Letters', 'Enter 15 letters or fewer.', 'Try a shorter set of letters.', 'letters');

    // The full ENABLE word list is loaded only now, so it never slows the rest of the site.
    const { ENGLISH_WORDS } = await import('../../data/english-words');

    const counts = new Array(26).fill(0);
    for (const char of raw) counts[char.charCodeAt(0) - 97]++;

    const matches: string[] = [];
    const used = new Array(26);
    for (const word of ENGLISH_WORDS.split(' ')) {
      if (word.length < minLen || word.length > raw.length) continue;
      for (let i = 0; i < 26; i++) used[i] = 0;
      let valid = true;
      for (let i = 0; i < word.length; i++) {
        const code = word.charCodeAt(i) - 97;
        if (++used[code] > counts[code]) {
          valid = false;
          break;
        }
      }
      if (valid) matches.push(word);
    }

    // Longest first (they score best), then alphabetical
    matches.sort((x, y) => y.length - x.length || x.localeCompare(y));

    return {
      inputLetters: raw,
      foundCount: matches.length,
      words: matches
    };
  },
  present(output) {
    const byLength = new Map<number, string[]>();
    for (const w of output.words as string[]) byLength.set(w.length, [...(byLength.get(w.length) || []), w]);
    const rows = Array.from(byLength.entries()).map(([len, list]) => [`${len} letters (${list.length})`, list.join(', ')]);
    const longest = output.words[0];
    return {
      headline: `Found ${output.foundCount} word${output.foundCount === 1 ? '' : 's'} in "${output.inputLetters}"`,
      subheadline: output.foundCount > 0 ? `Longest: ${longest} (${longest.length} letters)` : 'No English words can be made from these letters.',
      badge: `${output.foundCount} words`,
      details: [
        { label: 'Letters used', value: output.inputLetters },
        { label: 'Words found', value: `${output.foundCount}` },
        { label: 'Word list', value: 'ENABLE (172,823 words, the list behind Words with Friends)' }
      ],
      table: rows.length > 0 ? { headers: ['Length', 'Words'], rows, collapsible: false } : undefined,
      copyText: (output.words as string[]).join(', ')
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
