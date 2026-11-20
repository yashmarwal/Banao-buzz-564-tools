/**
 * Domain 10: Text, Writing, Legal & Linguistic Engine
 * Myers/LCS Text Diff, Flesch-Kincaid readability, Open Source licenses, Morse/NATO transliterator
 */

export function computeMyersDiff(originalText: string, modifiedText: string) {
  const origLines = (originalText || '').split('\n');
  const modLines = (modifiedText || '').split('\n');

  // Simple LCS-based line diff
  const diff: { type: 'added' | 'removed' | 'unchanged'; line: string }[] = [];
  let i = 0;
  let j = 0;

  while (i < origLines.length || j < modLines.length) {
    if (i < origLines.length && j < modLines.length && origLines[i] === modLines[j]) {
      diff.push({ type: 'unchanged', line: origLines[i] });
      i++;
      j++;
    } else if (j < modLines.length && (i >= origLines.length || !origLines.slice(i).includes(modLines[j]))) {
      diff.push({ type: 'added', line: modLines[j] });
      j++;
    } else if (i < origLines.length) {
      diff.push({ type: 'removed', line: origLines[i] });
      i++;
    }
  }

  const additions = diff.filter(d => d.type === 'added').length;
  const deletions = diff.filter(d => d.type === 'removed').length;

  return {
    diff,
    additions,
    deletions,
    totalLines: diff.length,
    hasChanges: additions > 0 || deletions > 0,
  };
}

export function computeReadabilityScores(text: string) {
  const t = (text || '').trim();
  if (!t) {
    return { fleschReadingEase: 100, fleschKincaidGradeLevel: 0, gunningFogIndex: 0, wordCount: 0, readingTimeMinutes: 0 };
  }

  const words = t.match(/\b\w+\b/g) || [];
  const sentences = t.split(/[.!?]+/).filter(s => s.trim().length > 0) || [];
  const wordCount = Math.max(1, words.length);
  const sentenceCount = Math.max(1, sentences.length);

  // Syllable counting heuristic
  let totalSyllables = 0;
  let complexWords = 0;

  for (const w of words) {
    const cleanWord = w.toLowerCase().replace(/[^a-z]/g, '');
    let syl = (cleanWord.match(/[aeiouy]{1,2}/g) || []).length;
    if (cleanWord.endsWith('e') && !cleanWord.endsWith('le')) syl = Math.max(1, syl - 1);
    syl = Math.max(1, syl);
    totalSyllables += syl;
    if (syl >= 3) complexWords++;
  }

  // Flesch Reading Ease: 206.835 - 1.015 * (words/sentences) - 84.6 * (syllables/words)
  const fre = 206.835 - 1.015 * (wordCount / sentenceCount) - 84.6 * (totalSyllables / wordCount);
  // Flesch-Kincaid Grade Level: 0.39 * (words/sentences) + 11.8 * (syllables/words) - 15.59
  const fkgl = 0.39 * (wordCount / sentenceCount) + 11.8 * (totalSyllables / wordCount) - 15.59;
  // Gunning Fog Index: 0.4 * ((words/sentences) + 100 * (complexWords / words))
  const fog = 0.4 * ((wordCount / sentenceCount) + 100 * (complexWords / wordCount));

  return {
    fleschReadingEase: Math.max(0, Math.min(100, Math.round(fre * 10) / 10)),
    fleschKincaidGradeLevel: Math.max(0, Math.round(fkgl * 10) / 10),
    gunningFogIndex: Math.max(0, Math.round(fog * 10) / 10),
    wordCount,
    sentenceCount,
    syllableCount: totalSyllables,
    readingTimeMinutes: Math.ceil(wordCount / 225),
    gradeAssessment: fkgl <= 8 ? 'General Audience (Plain English)' : 'Advanced / Technical Audience',
  };
}

export function generateLegalDocument(docType: 'mit' | 'privacy' | 'terms' | 'nda', entityName: string = 'Banao Buzz Suite', year: number = 2026) {
  const name = entityName || 'Banao Buzz Suite';
  const y = year || 2026;

  if (docType === 'mit') {
    return {
      title: 'MIT License',
      text: `MIT License\n\nCopyright (c) ${y} ${name}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`,
    };
  }

  if (docType === 'privacy') {
    return {
      title: 'Privacy Policy Template',
      text: `PRIVACY POLICY TEMPLATE\n[NOTICE: This document is an informational template and does not constitute formal legal counsel.]\nEntity: ${name}\nLast Updated: ${y}-01-01\n\n1. DATA PROCESSING\nAll file uploads, text inputs, documents, and calculation datasets are processed locally in your web browser. No user input payload is transmitted or stored on external servers.\n\n2. MINIMAL TELEMETRY\nWe maintain strict data minimization: our database records only aggregated aggregate tool execution counters. No personal user documents or file contents are stored.`,
    };
  }

  return {
    title: 'Terms of Service Template',
    text: `TERMS OF SERVICE TEMPLATE\n[NOTICE: This document is an informational template and does not constitute formal legal counsel.]\nEntity: ${name}\nYear: ${y}\n\n1. SUITE PROVISION\n${name} provides in-browser utilities for engineering, document processing, and data transformation free of charge.\n\n2. NO WARRANTY\nTools are provided 'as is' without warranty of any kind. You are solely responsible for verifying the accuracy of calculations and results for legal and commercial deployments.`,
  };
}

export function transliterateNatoMorse(text: string) {
  const natoMap: Record<string, string> = {
    A: 'Alpha', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot',
    G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima',
    M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo',
    S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray',
    Y: 'Yankee', Z: 'Zulu', '0': 'Zero', '1': 'One', '2': 'Two', '3': 'Three',
    '4': 'Four', '5': 'Five', '6': 'Six', '7': 'Seven', '8': 'Eight', '9': 'Nine',
  };

  const morseMap: Record<string, string> = {
    A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.',
    H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.',
    O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-',
    V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', '0': '-----',
    '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
    '6': '-....', '7': '--...', '8': '---..', '9': '----.', ' ': '/',
  };

  const clean = (text || 'SOS').toUpperCase();
  const nato = clean.split('').map(c => natoMap[c] || c).join(' ');
  const morse = clean.split('').map(c => morseMap[c] || '').filter(Boolean).join(' ');

  return {
    original: text,
    natoPhonetic: nato,
    morseCode: morse,
  };
}
