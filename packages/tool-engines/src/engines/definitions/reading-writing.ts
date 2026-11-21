/**
 * Reading, Writing, Subtitles & Typographic Utilities (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. Readability & Prose Grader (Flesch-Kincaid)
export const readabilityGraderTool = defineTool({
  id: 'readability-prose-grader',
  slug: 'readability-prose-grader',
  title: 'Readability & Prose Grader (Flesch-Kincaid)',
  summary: 'Calculate Flesch Reading Ease score (0-100), Flesch-Kincaid Grade Level, and reading difficulty rating.',
  category: 'Reading & Writing',
  categoryId: 'reading-writing-ebooks-subtitles-fonts',
  status: 'ready',
  inputs: [
    {
      id: 'prose',
      label: 'Article / Essay Text',
      type: 'textarea',
      defaultValue: 'The quick brown fox jumps over the lazy dog. Simple prose is clear and accessible to every reader. Long sentences with unnecessary jargon reduce comprehension and slow down modern readers.',
      required: true
    }
  ],
  examples: [
    { label: 'Grade simple prose', values: { prose: 'This is an easy sentence. Anyone can read it without trouble.' } }
  ],
  run(inputs) {
    const raw = String(inputs.prose || '').trim();
    if (!raw) throw new ToolUserError('Missing Text', 'Provide text to evaluate.', 'Paste text.');

    const sentences = raw.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const words = raw.split(/\s+/).filter(Boolean);

    function countSyllables(w: string) {
      w = w.toLowerCase().replace(/[^a-z]/g, '');
      if (!w) return 0;
      if (w.length <= 3) return 1;
      w = w.replace(/(?:[^laeiouy]|ed|es|e)$/, '');
      const m = w.match(/[aeiouy]{1,2}/g);
      return m ? m.length : 1;
    }

    const totalSyllables = words.reduce((acc, w) => acc + countSyllables(w), 0);
    const numSentences = Math.max(1, sentences.length);
    const numWords = Math.max(1, words.length);

    // Flesch Reading Ease: 206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words)
    const score = 206.835 - 1.015 * (numWords / numSentences) - 84.6 * (totalSyllables / numWords);
    // Flesch-Kincaid Grade: 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59
    const grade = 0.39 * (numWords / numSentences) + 11.8 * (totalSyllables / numWords) - 15.59;

    let rating = 'Standard (8th - 9th Grade)';
    if (score >= 90) rating = 'Very Easy (5th Grade)';
    else if (score >= 80) rating = 'Easy (6th Grade)';
    else if (score >= 70) rating = 'Fairly Easy (7th Grade)';
    else if (score >= 60) rating = 'Plain English (8th - 9th Grade)';
    else if (score >= 50) rating = 'Fairly Difficult (High School)';
    else if (score >= 30) rating = 'Difficult (College)';
    else rating = 'Very Confusing / Academic';

    return {
      fleschScore: Number(score.toFixed(1)),
      gradeLevel: Math.max(1, Math.round(grade)),
      rating,
      wordCount: numWords,
      sentenceCount: numSentences
    };
  },
  present(output) {
    return {
      headline: `Reading Ease: ${output.fleschScore}/100 (${output.rating})`,
      subheadline: `Grade Level: ~${output.gradeLevel}th Grade • ${output.wordCount} words across ${output.sentenceCount} sentences`,
      badge: `${output.fleschScore}/100`,
      details: [
        { label: 'Flesch Reading Ease Score', value: `${output.fleschScore} / 100` },
        { label: 'Reading Level', value: output.rating },
        { label: 'Flesch-Kincaid Grade Level', value: `Grade ${output.gradeLevel}` },
        { label: 'Total Words', value: String(output.wordCount) }
      ],
      copyText: `Readability: ${output.fleschScore}/100 (${output.rating}), Grade ${output.gradeLevel}`
    };
  }
});

// 2. Subtitle (.srt / .vtt) Time-Shifter & Converter
export const subtitleTimeShifterTool = defineTool({
  id: 'subtitle-time-shifter-converter',
  slug: 'subtitle-time-shifter-converter',
  title: 'Subtitle (.srt / .vtt) Time-Shifter & Sync Tool',
  summary: 'Shift all subtitle timestamps forward or backward by milliseconds to fix audio sync offsets.',
  category: 'Reading & Writing',
  categoryId: 'reading-writing-ebooks-subtitles-fonts',
  status: 'ready',
  inputs: [
    { id: 'offsetMs', label: 'Time Offset (ms, negative shifts earlier)', type: 'number', defaultValue: 1500, unit: 'ms', required: true },
    {
      id: 'srtContent',
      label: 'SRT Content',
      type: 'textarea',
      defaultValue: '1\n00:00:01,500 --> 00:00:04,000\nHello and welcome to the show!\n\n2\n00:00:04,500 --> 00:00:08,200\nToday we talk about high-speed client-side tools.',
      required: true
    }
  ],
  examples: [
    { label: 'Shift subtitles forward 1.5s', values: { offsetMs: 1500, srtContent: '1\n00:00:01,000 --> 00:00:03,000\nSubtitle line' } }
  ],
  run(inputs) {
    const offset = Number(inputs.offsetMs ?? 1500);
    const raw = String(inputs.srtContent || '').trim();

    function shiftTime(tStr: string, delta: number) {
      const match = tStr.match(/(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/);
      if (!match) return tStr;
      const ms = parseInt(match[1], 10) * 3600000 + parseInt(match[2], 10) * 60000 + parseInt(match[3], 10) * 1000 + parseInt(match[4], 10);
      const newMs = Math.max(0, ms + delta);

      const h = Math.floor(newMs / 3600000).toString().padStart(2, '0');
      const m = Math.floor((newMs % 3600000) / 60000).toString().padStart(2, '0');
      const s = Math.floor((newMs % 60000) / 1000).toString().padStart(2, '0');
      const rem = (newMs % 1000).toString().padStart(3, '0');
      return `${h}:${m}:${s},${rem}`;
    }

    const shifted = raw.replace(/(\d{2}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}[,.]\d{3})/g, (_, start, end) => {
      return `${shiftTime(start, offset)} --> ${shiftTime(end, offset)}`;
    });

    return {
      shiftedText: shifted,
      offsetMs: offset
    };
  },
  present(output) {
    return {
      headline: `Shifted Subtitles by ${output.offsetMs > 0 ? '+' : ''}${output.offsetMs} ms`,
      subheadline: 'All cue start and end timestamps shifted with sync preserved',
      badge: `${output.offsetMs}ms`,
      details: [
        { label: 'Time Offset Applied', value: `${output.offsetMs} ms` }
      ],
      copyText: output.shiftedText
    };
  }
});

// 3. Subtitle Transcript Extractor
export const subtitleTranscriptExtractorTool = defineTool({
  id: 'subtitle-transcript-extractor',
  slug: 'subtitle-transcript-extractor',
  title: 'Subtitle Transcript Extractor',
  summary: 'Strip cue indices, timestamps, and formatting tags from .srt / .vtt files into clean, readable plain text prose.',
  category: 'Reading & Writing',
  categoryId: 'reading-writing-ebooks-subtitles-fonts',
  status: 'ready',
  inputs: [
    {
      id: 'subtitles',
      label: 'SRT / VTT Text',
      type: 'textarea',
      defaultValue: '1\n00:00:01,000 --> 00:00:03,500\nWelcome everyone to this presentation.\n\n2\n00:00:04,000 --> 00:00:07,200\nToday we explore modern architecture.',
      required: true
    }
  ],
  examples: [
    { label: 'Extract dialogue lines', values: { subtitles: '1\n00:00:01,000 --> 00:00:03,000\nLine one\n\n2\n00:00:04,000 --> 00:00:06,000\nLine two' } }
  ],
  run(inputs) {
    const raw = String(inputs.subtitles || '').trim();

    const cleanLines = raw
      .replace(/^WEBVTT.*/g, '')
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => {
        if (!l) return false;
        if (/^\d+$/.test(l)) return false; // cue index
        if (/\d{2}:\d{2}:\d{2}/.test(l)) return false; // timestamp
        return true;
      });

    const prose = cleanLines.join(' ');
    const wordCount = prose.split(/\s+/).filter(Boolean).length;

    return {
      prose,
      wordCount,
      linesCount: cleanLines.length
    };
  },
  present(output) {
    return {
      headline: `Clean Transcript (${output.wordCount} words)`,
      subheadline: `Extracted from ${output.linesCount} subtitle cues`,
      badge: `${output.wordCount} words`,
      details: [
        { label: 'Total Words Extracted', value: String(output.wordCount) },
        { label: 'Dialogue Lines', value: String(output.linesCount) }
      ],
      copyText: output.prose
    };
  }
});

// 4. Citation & BibTeX Formatter (APA / MLA / Chicago)
export const citationFormatterTool = defineTool({
  id: 'citation-bibtex-formatter',
  slug: 'citation-bibtex-formatter',
  title: 'Citation & BibTeX Formatter (APA / MLA / Chicago)',
  summary: 'Format academic book and paper references into standardized APA 7, MLA 9, Chicago, and BibTeX bibliographic entries.',
  category: 'Reading & Writing',
  categoryId: 'reading-writing-ebooks-subtitles-fonts',
  status: 'ready',
  inputs: [
    { id: 'author', label: 'Author(s) (Last, First)', type: 'text', defaultValue: 'Knuth, Donald E.', required: true },
    { id: 'title', label: 'Work Title', type: 'text', defaultValue: 'The Art of Computer Programming', required: true },
    { id: 'year', label: 'Publication Year', type: 'number', defaultValue: 1968, required: true },
    { id: 'publisher', label: 'Publisher', type: 'text', defaultValue: 'Addison-Wesley' }
  ],
  examples: [
    { label: 'Knuth 1968 classic', values: { author: 'Knuth, Donald E.', title: 'The Art of Computer Programming', year: 1968, publisher: 'Addison-Wesley' } }
  ],
  run(inputs) {
    const author = String(inputs.author || 'Author, A.').trim();
    const title = String(inputs.title || 'Title').trim();
    const year = Number(inputs.year ?? 2026);
    const pub = String(inputs.publisher || 'Publisher').trim();

    const apa = `${author} (${year}). ${title}. ${pub}.`;
    const mla = `${author}. ${title}. ${pub}, ${year}.`;
    const bibtex = `@book{ref${year},\n  author = {${author}},\n  title = {${title}},\n  year = {${year}},\n  publisher = {${pub}}\n}`;

    return {
      apa,
      mla,
      bibtex
    };
  },
  present(output) {
    return {
      headline: output.apa,
      subheadline: `MLA: ${output.mla}`,
      badge: 'Citations',
      details: [
        { label: 'APA 7th Edition', value: output.apa },
        { label: 'MLA 9th Edition', value: output.mla }
      ],
      copyText: output.apa
    };
  }
});
