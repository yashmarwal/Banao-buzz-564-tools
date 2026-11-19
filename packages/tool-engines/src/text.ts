export function analyzeText(text: string): {
  words: number;
  charactersWithSpaces: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  readingTimeMinutes: number;
  fleschReadingEase: number;
} {
  const charactersWithSpaces = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  
  const wordsArray = text.trim().split(/\s+/).filter(Boolean);
  const words = wordsArray.length;

  const sentencesArray = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const sentences = Math.max(1, sentencesArray.length);

  const paragraphsArray = text.split(/\n+/).filter(p => p.trim().length > 0);
  const paragraphs = Math.max(1, paragraphsArray.length);

  const readingTimeMinutes = Math.max(1, Math.round((words / 200) * 10) / 10);

  // Approximate syllable count for Flesch Reading Ease
  let syllables = 0;
  wordsArray.forEach(w => {
    const word = w.toLowerCase().replace(/[^a-z]/g, '');
    if (word.length <= 3) {
      syllables += 1;
    } else {
      const match = word.match(/[aeiouy]{1,2}/g);
      syllables += match ? match.length : 1;
    }
  });
  if (words === 0) syllables = 0;

  // Flesch Reading Ease formula = 206.835 - 1.015 * (words/sentences) - 84.6 * (syllables/words)
  let flesch = 100;
  if (words > 0 && sentences > 0) {
    flesch = Math.round((206.835 - (1.015 * (words / sentences)) - (84.6 * (syllables / words))) * 10) / 10;
  }

  return {
    words,
    charactersWithSpaces,
    charactersNoSpaces,
    sentences,
    paragraphs,
    readingTimeMinutes,
    fleschReadingEase: Math.max(0, Math.min(100, flesch))
  };
}

export function deduplicateAndSortList(text: string, sort: 'asc' | 'desc' | 'none' = 'asc', trimWhitespace = true): {
  result: string;
  originalLines: number;
  uniqueLines: number;
  duplicatesRemoved: number;
} {
  let lines = text.split('\n');
  if (trimWhitespace) lines = lines.map(l => l.trim()).filter(Boolean);

  const originalLines = lines.length;
  const uniqueSet = new Set(lines);
  let uniqueList = Array.from(uniqueSet);

  if (sort === 'asc') uniqueList.sort((a, b) => a.localeCompare(b));
  else if (sort === 'desc') uniqueList.sort((a, b) => b.localeCompare(a));

  return {
    result: uniqueList.join('\n'),
    originalLines,
    uniqueLines: uniqueList.length,
    duplicatesRemoved: originalLines - uniqueList.length
  };
}

export function generateLoremIpsum(count = 3, type: 'paragraphs' | 'sentences' | 'words' = 'paragraphs'): string {
  const wordsList = [
    'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'curabitur', 
    'vel', 'hendrerit', 'libero', 'eleifend', 'blandit', 'nunc', 'ornare', 'odio', 'ut', 
    'orci', 'gravida', 'imperdiet', 'nullam', 'purus', 'lacinia', 'a', 'pretium', 'quis', 
    'congue', 'praesent', 'sagittis', 'urna', 'aliquet', 'nibh', 'tincidunt', 'venenatis'
  ];

  function getSentence(): string {
    const len = Math.floor(Math.random() * 8) + 6;
    const words = [];
    for (let i = 0; i < len; i++) {
      words.push(wordsList[Math.floor(Math.random() * wordsList.length)]);
    }
    const s = words.join(' ');
    return s.charAt(0).toUpperCase() + s.slice(1) + '.';
  }

  if (type === 'words') {
    const res = [];
    for (let i = 0; i < count; i++) res.push(wordsList[i % wordsList.length]);
    return res.join(' ');
  }

  if (type === 'sentences') {
    const sentences = [];
    for (let i = 0; i < count; i++) sentences.push(getSentence());
    return sentences.join(' ');
  }

  const paras = [];
  for (let p = 0; p < count; p++) {
    const numSentences = Math.floor(Math.random() * 3) + 3;
    const sentences = [];
    for (let s = 0; s < numSentences; s++) sentences.push(getSentence());
    paras.push(sentences.join(' '));
  }
  return paras.join('\n\n');
}

export function textToBinary(text: string): string {
  return text.split('').map(char => {
    return char.charCodeAt(0).toString(2).padStart(8, '0');
  }).join(' ');
}

export function binaryToText(binary: string): string {
  try {
    return binary.trim().split(/\s+/).map(bin => {
      return String.fromCharCode(parseInt(bin, 2));
    }).join('');
  } catch (err: any) {
    return 'Invalid binary string';
  }
}
