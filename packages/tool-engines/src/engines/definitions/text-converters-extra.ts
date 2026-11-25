/**
 * Phase 3 Wave 1/2: Additional Text & Code Converters
 * Real deterministic in-browser engines with zero external API calls.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';

// 1. Morse, Braille, Leet, Wingdings Translators
const MORSE_MAP: Record<string, string> = {
  'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.', 'F': '..-.',
  'G': '--.', 'H': '....', 'I': '..', 'J': '.---', 'K': '-.-', 'L': '.-..',
  'M': '--', 'N': '-.', 'O': '---', 'P': '.--.', 'Q': '--.-', 'R': '.-.',
  'S': '...', 'T': '-', 'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-',
  'Y': '-.--', 'Z': '--..', '1': '.----', '2': '..---', '3': '...--',
  '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..',
  '9': '----.', '0': '-----', ' ': '/'
};
const REVERSE_MORSE: Record<string, string> = {};
for (const [k, v] of Object.entries(MORSE_MAP)) {
  REVERSE_MORSE[v] = k;
}

const BRAILLE_MAP: Record<string, string> = {
  'a': '⠁', 'b': '⠃', 'c': '⠉', 'd': '⠙', 'e': '⠑', 'f': '⠋',
  'g': '⠛', 'h': '⠓', 'i': '⠊', 'j': '⠚', 'k': '⠅', 'l': '⠇',
  'm': '⠍', 'n': '⠝', 'o': '⠕', 'p': '⠏', 'q': '⠟', 'r': '⠗',
  's': '⠎', 't': '⠞', 'u': '⠥', 'v': '⠧', 'w': '⠺', 'x': '⠭',
  'y': '⠽', 'z': '⠵', ' ': ' ', '1': '⠼⠁', '2': '⠼⠃', '3': '⠼⠉'
};

const LEET_MAP: Record<string, string> = {
  'a': '4', 'b': '8', 'e': '3', 'g': '9', 'i': '1', 'o': '0', 's': '5', 't': '7'
};

export const exoticTranslatorsTool = defineTool({
  id: 'braille-morse-leetspeak-wingdings-translators',
  slug: 'braille-morse-leetspeak-wingdings-translators',
  title: 'Morse, Braille, Leet & Unicode Translators',
  summary: 'Translate plain text into International Morse Code, Unified English Braille, or Leetspeak.',
  category: 'Text & Lists',
  categoryId: 'text-lists',
  status: 'ready',
  inputs: [
    {
      id: 'text',
      label: 'Input Text',
      type: 'textarea',
      defaultValue: 'HELLO WORLD',
      required: true
    },
    {
      id: 'targetCipher',
      label: 'Translation Cipher',
      type: 'select',
      defaultValue: 'morse',
      options: [
        { label: 'International Morse Code (.-)', value: 'morse' },
        { label: 'Grade 1 Braille (⠓⠑⠇⠇⠕)', value: 'braille' },
        { label: 'Leetspeak (1337 5P34K)', value: 'leet' },
        { label: 'Morse to English Plaintext', value: 'morse-to-text' }
      ],
      required: true
    }
  ],
  examples: [
    { label: 'Morse Code', values: { text: 'HELLO WORLD', targetCipher: 'morse' } },
    { label: 'Braille Unicode', values: { text: 'HELLO WORLD', targetCipher: 'braille' } }
  ],
  async run(inputs) {
    const raw = String(inputs.text || '').trim();
    const cipher = inputs.targetCipher || 'morse';
    let result = '';

    if (cipher === 'morse') {
      result = raw.toUpperCase().split('').map(c => MORSE_MAP[c] || c).join(' ');
    } else if (cipher === 'morse-to-text') {
      result = raw.split(/\s+/).map(m => REVERSE_MORSE[m] || m).join('');
    } else if (cipher === 'braille') {
      result = raw.toLowerCase().split('').map(c => BRAILLE_MAP[c] || c).join('');
    } else if (cipher === 'leet') {
      result = raw.toLowerCase().split('').map(c => LEET_MAP[c] || c).join('');
    }

    return {
      type: 'text',
      title: 'Translation Complete',
      headline: `Translated into ${cipher.toUpperCase()}`,
      badge: { label: cipher.toUpperCase(), color: 'purple' },
      content: result,
      format: 'plain',
      actions: [
        { label: 'Copy Translation', primary: true, copyContent: result }
      ]
    };
  }
});

// 2. Binary <-> Text Translator
export const binaryTextTranslatorTool = defineTool({
  id: 'binary-text-translator',
  slug: 'binary-text-translator',
  title: 'Binary <-> Text Translator',
  summary: 'Convert plain text to 8-bit binary strings (UTF-8) and binary code back to readable text.',
  category: 'Converters & Units',
  categoryId: 'converters-units',
  status: 'ready',
  inputs: [
    {
      id: 'input',
      label: 'Input String (Text or Binary)',
      type: 'textarea',
      defaultValue: 'Hello World',
      required: true
    },
    {
      id: 'direction',
      label: 'Conversion Direction',
      type: 'select',
      defaultValue: 'text-to-bin',
      options: [
        { label: 'Text to Binary (ASCII / UTF-8)', value: 'text-to-bin' },
        { label: 'Binary to Text', value: 'bin-to-text' }
      ],
      required: true
    }
  ],
  examples: [
    { label: 'Text to Binary', values: { input: 'Hello World', direction: 'text-to-bin' } },
    { label: 'Binary to Text', values: { input: '01001000 01101001', direction: 'bin-to-text' } }
  ],
  async run(inputs) {
    const raw = String(inputs.input || '').trim();
    const dir = inputs.direction || 'text-to-bin';
    let output = '';

    if (dir === 'text-to-bin') {
      const encoder = new TextEncoder();
      const bytes = encoder.encode(raw);
      output = Array.from(bytes).map(b => b.toString(2).padStart(8, '0')).join(' ');
    } else {
      const cleanBin = raw.replace(/[^01]/g, ' ');
      const tokens = cleanBin.split(/\s+/).filter(Boolean);
      const byteArr = new Uint8Array(tokens.map(t => parseInt(t, 2)));
      const decoder = new TextDecoder();
      output = decoder.decode(byteArr);
    }

    return {
      type: 'text',
      title: dir === 'text-to-bin' ? 'Converted to Binary' : 'Decoded to Text',
      headline: `Result: ${output.substring(0, 40)}${output.length > 40 ? '...' : ''}`,
      badge: { label: dir === 'text-to-bin' ? 'Binary' : 'UTF-8', color: 'green' },
      content: output,
      format: 'plain',
      actions: [
        { label: 'Copy Output', primary: true, copyContent: output }
      ]
    };
  }
});

// 3. Quick Text Formatter
export const quickTextFormatterTool = defineTool({
  id: 'quick-text-formatter',
  slug: 'quick-text-formatter',
  title: 'Quick Text & Line Formatter',
  summary: 'Clean a list or block of text: trim spaces, remove duplicate and blank lines, sort A to Z, and change the letter case.',
  category: 'Text & Lists',
  categoryId: 'text-lists',
  status: 'ready',
  inputs: [
    {
      id: 'text',
      label: 'Input Text / Lines',
      type: 'textarea',
      defaultValue: '  apple\nbanana\n  apple\norange\n\nbanana\ngrape  ',
      required: true
    },
    {
      id: 'dedupe',
      label: 'Remove Duplicate Lines',
      type: 'boolean',
      defaultValue: true
    },
    {
      id: 'sort',
      label: 'Sort Alphabetically (A to Z)',
      type: 'boolean',
      defaultValue: true
    },
    {
      id: 'removeBlank',
      label: 'Remove Blank / Empty Lines',
      type: 'boolean',
      defaultValue: true
    },
    {
      id: 'caseMode',
      label: 'Letter Case',
      type: 'select',
      defaultValue: 'keep',
      options: [
        { label: 'Keep as typed', value: 'keep' },
        { label: 'UPPERCASE', value: 'upper' },
        { label: 'lowercase', value: 'lower' },
        { label: 'Title Case', value: 'title' },
        { label: 'Sentence case', value: 'sentence' }
      ]
    }
  ],
  examples: [
    { label: 'Clean List', values: { text: 'apple\nbanana\napple\norange', dedupe: true, sort: true, removeBlank: true } }
  ],
  async run(inputs) {
    let lines = String(inputs.text || '').split('\n').map(l => l.trim());

    // Case first, so "Apple" and "apple" are recognised as duplicates once both are made the same.
    const caseMode = String(inputs.caseMode || 'keep');
    if (caseMode === 'upper') lines = lines.map(l => l.toUpperCase());
    else if (caseMode === 'lower') lines = lines.map(l => l.toLowerCase());
    else if (caseMode === 'title') lines = lines.map(l => l.toLowerCase().replace(/(^|[\s\-(])([a-zà-ɏ])/g, (_m, pre, ch) => pre + ch.toUpperCase()));
    else if (caseMode === 'sentence') lines = lines.map(l => l.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-zà-ɏ])/g, (_m, pre, ch) => pre + ch.toUpperCase()));

    if (inputs.removeBlank) {
      lines = lines.filter(l => l.length > 0);
    }

    if (inputs.dedupe) {
      lines = Array.from(new Set(lines));
    }

    if (inputs.sort) {
      lines.sort((a, b) => a.localeCompare(b));
    }

    const result = lines.join('\n');

    return {
      type: 'text',
      title: 'Formatted Lines',
      headline: `Cleaned into ${lines.length} lines`,
      badge: { label: `${lines.length} lines`, color: 'blue' },
      content: result,
      format: 'plain',
      data: {
        totalLines: lines.length,
        deduped: inputs.dedupe ? 'Yes' : 'No',
        sorted: inputs.sort ? 'A-Z' : 'Original',
        letterCase: caseMode
      },
      actions: [
        { label: 'Copy Formatted Text', primary: true, copyContent: result }
      ]
    };
  }
});

// 4. Text Replacement Tool (Find & Replace)
export const textReplacementTool = defineTool({
  id: 'text-replacement-tool',
  slug: 'text-replacement-tool',
  title: 'Find & Replace Text Tool',
  summary: 'Find and replace words, phrases, or regex patterns with match previews and occurrence counts.',
  category: 'Text & Lists',
  categoryId: 'text-lists',
  status: 'ready',
  inputs: [
    {
      id: 'text',
      label: 'Input Text',
      type: 'textarea',
      defaultValue: 'The quick brown fox jumps over the lazy dog. Fox is fast.',
      required: true
    },
    {
      id: 'find',
      label: 'Search For (Text or Regex)',
      type: 'text',
      defaultValue: 'fox',
      required: true
    },
    {
      id: 'replace',
      label: 'Replace With',
      type: 'text',
      defaultValue: 'cat',
      required: false
    },
    {
      id: 'matchCase',
      label: 'Match Case',
      type: 'boolean',
      defaultValue: false
    }
  ],
  examples: [
    { label: 'Replace "fox" with "cat"', values: { text: 'The fox jumped. Great fox!', find: 'fox', replace: 'cat', matchCase: false } }
  ],
  async run(inputs) {
    const raw = String(inputs.text || '');
    const findStr = String(inputs.find || '');
    const replaceStr = String(inputs.replace ?? '');
    const matchCase = Boolean(inputs.matchCase);

    if (!findStr) {
      throw new ToolUserError('Missing Search Term', 'Please enter a search term.', 'Enter text in "Search For".', 'find');
    }

    const flags = matchCase ? 'g' : 'gi';
    const regex = new RegExp(findStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
    const matches = raw.match(regex) || [];
    const count = matches.length;
    const replaced = raw.replace(regex, replaceStr);

    return {
      type: 'text',
      title: 'Find & Replace Result',
      headline: `Replaced ${count} occurrence(s) of "${findStr}" with "${replaceStr}"`,
      badge: { label: `${count} replaced`, color: 'green' },
      content: replaced,
      format: 'plain',
      data: {
        matchesFound: count,
        findTerm: findStr,
        replaceTerm: replaceStr
      },
      actions: [
        { label: 'Copy Replaced Text', primary: true, copyContent: replaced }
      ]
    };
  }
});

// 5. Glitch / Vaporwave / Unicode Text Generator
export const glitchTextGeneratorTool = defineTool({
  id: 'ascii-art-glitch-vaporwave-text-generator',
  slug: 'ascii-art-glitch-vaporwave-text-generator',
  title: 'Glitch & Vaporwave Unicode Text Generator',
  summary: 'Transform standard text into aesthetic fullwidth Vaporwave, Zalgo glitch, or circled bubble font.',
  category: 'Text & Lists',
  categoryId: 'text-lists',
  status: 'ready',
  inputs: [
    {
      id: 'text',
      label: 'Input Text',
      type: 'text',
      defaultValue: 'BANAO BUZZ',
      required: true
    },
    {
      id: 'style',
      label: 'Aesthetic Style',
      type: 'select',
      defaultValue: 'vaporwave',
      options: [
        { label: 'Fullwidth Vaporwave (ＢＡＮＡＯ  ＢＵＺＺ)', value: 'vaporwave' },
        { label: 'Circled Bubble Letters (ⒷⒶⓃⒶⓄ ⒷⓊⓏⓏ)', value: 'bubble' },
        { label: 'Small Caps (ʙᴀɴᴀᴏ ʙᴜᴢᴢ)', value: 'small-caps' },
        { label: 'Zalgo Glitch Corruption (B̸A̵N̷A̸O̵)', value: 'zalgo' }
      ],
      required: true
    }
  ],
  examples: [
    { label: 'Vaporwave Style', values: { text: 'AESTHETIC 1995', style: 'vaporwave' } },
    { label: 'Circled Letters', values: { text: 'SUPER COOL', style: 'bubble' } }
  ],
  async run(inputs) {
    const raw = String(inputs.text || '');
    const style = inputs.style || 'vaporwave';
    let transformed = '';

    if (style === 'vaporwave') {
      transformed = raw.split('').map(c => {
        const code = c.charCodeAt(0);
        if (code >= 33 && code <= 126) {
          return String.fromCharCode(code + 65248);
        } else if (code === 32) {
          return '  ';
        }
        return c;
      }).join('');
    } else if (style === 'bubble') {
      const bubbleMap: Record<string, string> = {
        'A': 'Ⓐ', 'B': 'Ⓑ', 'C': 'Ⓒ', 'D': 'Ⓓ', 'E': 'Ⓔ', 'F': 'Ⓕ',
        'G': 'Ⓖ', 'H': 'Ⓗ', 'I': 'Ⓘ', 'J': 'Ⓙ', 'K': 'Ⓚ', 'L': 'Ⓛ',
        'M': 'Ⓜ', 'N': 'Ⓝ', 'O': 'Ⓞ', 'P': 'Ⓟ', 'Q': 'Ⓠ', 'R': 'Ⓡ',
        'S': 'Ⓢ', 'T': 'Ⓣ', 'U': 'Ⓤ', 'V': 'Ⓥ', 'W': 'Ⓦ', 'X': 'Ⓧ',
        'Y': 'Ⓨ', 'Z': 'Ⓩ', '1': '①', '2': '②', '3': '③', '4': '④', '5': '⑤'
      };
      transformed = raw.toUpperCase().split('').map(c => bubbleMap[c] || c).join('');
    } else if (style === 'zalgo') {
      const diacritics = ['\u0300', '\u0301', '\u0302', '\u0303', '\u0304', '\u0305', '\u0334', '\u0335', '\u0336', '\u0337'];
      transformed = raw.split('').map(c => {
        if (c === ' ') return ' ';
        const mark = diacritics[Math.floor(Math.random() * diacritics.length)];
        return c + mark;
      }).join('');
    } else {
      const smallCaps: Record<string, string> = {
        'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ꜰ',
        'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ', 'j': 'ᴊ', 'k': 'ᴋ', 'l': 'ʟ',
        'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ',
        's': 'ꜱ', 't': 'ᴛ', 'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'y': 'ʏ', 'z': 'ᴢ'
      };
      transformed = raw.toLowerCase().split('').map(c => smallCaps[c] || c).join('');
    }

    return {
      type: 'text',
      title: 'Aesthetic Text Generated',
      headline: `Result: ${transformed}`,
      badge: { label: style.toUpperCase(), color: 'purple' },
      content: transformed,
      format: 'plain',
      actions: [
        { label: 'Copy Aesthetic Text', primary: true, copyContent: transformed }
      ]
    };
  }
});

// 6. YouTube Thumbnail Downloader
export const youtubeThumbnailTool = defineTool({
  id: 'youtube-thumbnail-downloader',
  slug: 'youtube-thumbnail-downloader',
  title: 'YouTube Thumbnail Downloader',
  summary: 'Extract maximum resolution (1080p HD, High, Medium) cover thumbnails from any YouTube video URL.',
  category: 'Image & Media',
  categoryId: 'image-media',
  status: 'ready',
  inputs: [
    {
      id: 'url',
      label: 'YouTube Video URL or Video ID',
      type: 'text',
      defaultValue: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      placeholder: 'https://youtube.com/watch?v=... or youtu.be/...',
      required: true
    }
  ],
  examples: [
    { label: 'Standard YouTube URL', values: { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' } }
  ],
  async run(inputs) {
    const raw = String(inputs.url || '').trim();
    let videoId = '';

    // Extract 11-char video ID from various YouTube URL formats
    const match = raw.match(/(?:v=|\/embed\/|\/watch\?v=|\/shorts\/|youtu\.be\/|^)([a-zA-Z0-9_-]{11})(?:&|\?|$)/);
    if (match && match[1]) {
      videoId = match[1];
    } else if (raw.length === 11) {
      videoId = raw;
    } else {
      throw new ToolUserError('Invalid YouTube URL', 'Could not detect an 11-character YouTube video ID.', 'Provide a valid YouTube link like https://youtube.com/watch?v=...', 'url');
    }

    const maxResUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
    const hqUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
    const mqUrl = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;

    const thumbnails = {
      maxres: maxResUrl,
      hq: hqUrl,
      mq: mqUrl,
      default: mqUrl
    };

    return {
      videoId,
      thumbnails,
      maxResolutionHd: maxResUrl,
      highQuality: hqUrl,
      mediumQuality: mqUrl
    };
  },
  present(output: any) {
    return {
      type: 'custom',
      title: 'YouTube Thumbnails Extracted',
      headline: `Extracted HD, HQ, and SD covers for Video ID: ${output.videoId}`,
      badge: { label: 'Extracted', color: 'red' },
      data: {
        videoId: output.videoId,
        thumbnails: output.thumbnails,
        maxResolutionHd: output.maxResolutionHd,
        highQuality: output.highQuality,
        mediumQuality: output.mediumQuality
      },
      thumbnails: output.thumbnails,
      actions: [
        { label: 'Open Max Resolution (1080p)', primary: true, link: output.thumbnails.maxres }
      ]
    };
  }
});
