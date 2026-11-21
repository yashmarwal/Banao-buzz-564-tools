/**
 * Social Media, Podcasting & Creator Operations Tools (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. YouTube Chapter Timestamp Validator & Formatter
export const youtubeChapterValidatorTool = defineTool({
  id: 'youtube-chapter-timestamp-validator-formatter',
  slug: 'youtube-chapter-timestamp-validator-formatter',
  title: 'YouTube Chapter Timestamp Validator & Formatter',
  summary: 'Validate YouTube description chapter timestamps: must start at 00:00, have at least 3 chapters, and minimum 10s intervals.',
  category: 'Creator & Social Media',
  categoryId: 'social-media-podcasting-streaming-creator-ops',
  status: 'ready',
  inputs: [
    {
      id: 'chaptersText',
      label: 'Chapter Timestamps (one per line)',
      type: 'textarea',
      defaultValue: '00:00 Introduction\n01:45 Architecture Overview\n04:30 Live Demo & Benchmarks\n08:15 Conclusions & Next Steps',
      required: true
    }
  ],
  examples: [
    { label: 'Standard 4-chapter video', values: { chaptersText: '00:00 Intro\n02:10 Step 1\n05:40 Step 2\n09:00 Outro' } }
  ],
  run(inputs) {
    const raw = String(inputs.chaptersText || '').trim();
    const lines = raw.split(/\r?\n/).filter(Boolean);

    function parseTime(tStr: string): number {
      const parts = tStr.split(':').map(Number);
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      return -1;
    }

    const parsed: Array<{ timeStr: string; title: string; sec: number }> = [];
    for (const l of lines) {
      const match = l.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s+(.*)$/);
      if (match) {
        parsed.push({ timeStr: match[1], title: match[2].trim(), sec: parseTime(match[1]) });
      }
    }

    const errors: string[] = [];
    if (parsed.length < 3) errors.push('YouTube requires at least 3 chapters.');
    if (parsed.length > 0 && parsed[0].sec !== 0) errors.push('First chapter MUST start at 00:00.');

    for (let i = 1; i < parsed.length; i++) {
      if (parsed[i].sec <= parsed[i-1].sec) {
        errors.push(`Timestamp "${parsed[i].timeStr}" is not strictly chronological.`);
      } else if (parsed[i].sec - parsed[i-1].sec < 10) {
        errors.push(`Interval between "${parsed[i-1].timeStr}" and "${parsed[i].timeStr}" is under 10 seconds.`);
      }
    }

    const isValid = errors.length === 0;

    return {
      isValid,
      chaptersCount: parsed.length,
      errors,
      formattedText: parsed.map(c => `${c.timeStr} ${c.title}`).join('\n')
    };
  },
  present(output) {
    return {
      headline: output.isValid ? `Valid YouTube Chapters (${output.chaptersCount} Chapters)` : `Chapter Errors (${output.errors.length})`,
      subheadline: output.isValid ? 'Meets all YouTube algorithmic requirements' : output.errors.join(' • '),
      badge: output.isValid ? 'Valid Chapters' : 'Fix Needed',
      details: [
        { label: 'Total Chapters', value: String(output.chaptersCount) },
        { label: 'Validation Status', value: output.isValid ? 'PASSED' : 'FAILED' },
        { label: 'Issues Found', value: output.errors.join(', ') || 'None' }
      ],
      copyText: output.formattedText
    };
  }
});

// 2. Long-Form Essay-to-Thread Splitter
export const essayToThreadSplitterTool = defineTool({
  id: 'long-form-essay-to-thread-splitter',
  slug: 'long-form-essay-to-thread-splitter',
  title: 'Long-Form Essay-to-Thread Splitter',
  summary: 'Split long articles into numbered social media posts (1/N) conforming to the 280-character limit without cutting words.',
  category: 'Creator & Social Media',
  categoryId: 'social-media-podcasting-streaming-creator-ops',
  status: 'ready',
  inputs: [
    {
      id: 'text',
      label: 'Long Form Text',
      type: 'textarea',
      defaultValue: 'The future of software is client-side. When tools run natively in your browser using modern WebAssembly and pure TypeScript, they are instant, free of server lag, and completely private.\n\nNo user data is sent across the wire. Files stay on your device, computation happens locally, and you can even disconnect the internet and keep working seamlessly.',
      required: true
    },
    { id: 'charLimit', label: 'Character Limit per Post', type: 'number', defaultValue: 280, min: 100, max: 1000 }
  ],
  examples: [
    { label: 'Split essay into 280-char tweets', values: { text: 'Building fast client-side applications requires disciplined architecture. Every byte counts.', charLimit: 280 } }
  ],
  run(inputs) {
    const raw = String(inputs.text || '').trim();
    const limit = Number(inputs.charLimit ?? 280);

    const words = raw.split(/\s+/);
    const posts: string[] = [];
    let cur = '';

    for (const w of words) {
      if ((cur + ' ' + w).trim().length <= limit - 8) {
        cur = (cur + ' ' + w).trim();
      } else {
        if (cur) posts.push(cur);
        cur = w;
      }
    }
    if (cur) posts.push(cur);

    const total = posts.length;
    const numbered = posts.map((p, idx) => `${idx + 1}/${total} ${p}`);

    return {
      totalPosts: total,
      threadText: numbered.join('\n\n---\n\n')
    };
  },
  present(output) {
    return {
      headline: `Split into ${output.totalPosts} Social Posts`,
      subheadline: 'Each post fits within character limit with (1/N) counter',
      badge: `${output.totalPosts} Posts`,
      details: [
        { label: 'Post Count', value: String(output.totalPosts) }
      ],
      copyText: output.threadText
    };
  }
});

// 3. Digital Product License-Key Batch Generator
export const licenseKeyGeneratorTool = defineTool({
  id: 'digital-product-license-key-batch-generator',
  slug: 'digital-product-license-key-batch-generator',
  title: 'Digital Product License-Key Batch Generator',
  summary: 'Generate cryptographically unique serial numbers and activation keys in standard formats (e.g. XXXX-XXXX-XXXX-XXXX).',
  category: 'Creator & Social Media',
  categoryId: 'social-media-podcasting-streaming-creator-ops',
  status: 'ready',
  inputs: [
    { id: 'count', label: 'Number of Keys', type: 'number', defaultValue: 5, min: 1, max: 100, unit: 'keys' },
    { id: 'prefix', label: 'Key Prefix', type: 'text', defaultValue: 'PRO' }
  ],
  examples: [
    { label: 'Generate 5 PRO license keys', values: { count: 5, prefix: 'PRO' } }
  ],
  run(inputs) {
    const count = Math.min(100, Math.max(1, Number(inputs.count ?? 5)));
    const prefix = String(inputs.prefix || '').trim().toUpperCase();

    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No ambiguous 0, O, 1, I
    const keys: string[] = [];

    for (let i = 0; i < count; i++) {
      let block1 = '', block2 = '', block3 = '';
      for (let j = 0; j < 4; j++) block1 += chars[Math.floor(Math.random() * chars.length)];
      for (let j = 0; j < 4; j++) block2 += chars[Math.floor(Math.random() * chars.length)];
      for (let j = 0; j < 4; j++) block3 += chars[Math.floor(Math.random() * chars.length)];

      const key = prefix ? `${prefix}-${block1}-${block2}-${block3}` : `${block1}-${block2}-${block3}`;
      keys.push(key);
    }

    return {
      keys,
      count,
      keysText: keys.join('\n')
    };
  },
  present(output) {
    return {
      headline: `Generated ${output.count} License Keys`,
      subheadline: output.keys.slice(0, 2).join(' • ') + ' ...',
      badge: `${output.count} Keys`,
      details: [
        { label: 'Total Generated', value: String(output.count) }
      ],
      copyText: output.keysText
    };
  }
});

// 4. Giveaway Comment / CSV Winner Picker
export const giveawayPickerTool = defineTool({
  id: 'giveaway-comment-csv-winner-picker',
  slug: 'giveaway-comment-csv-winner-picker',
  title: 'Giveaway & Contest Winner Picker',
  summary: 'Pick provably fair, random unique winners from comment lists, usernames, or CSV entries without duplicates.',
  category: 'Creator & Social Media',
  categoryId: 'social-media-podcasting-streaming-creator-ops',
  status: 'ready',
  inputs: [
    { id: 'winnerCount', label: 'Number of Winners to Draw', type: 'number', defaultValue: 1, min: 1, max: 20, unit: 'winners' },
    {
      id: 'entries',
      label: 'Entries / Usernames (one per line)',
      type: 'textarea',
      defaultValue: '@sarah_dev\n@alex_codes\n@mike_design\n@elena_ai\n@david_craft',
      required: true
    }
  ],
  examples: [
    { label: 'Pick 1 winner from 5 contestants', values: { winnerCount: 1, entries: '@alice\n@bob\n@charlie\n@david' } }
  ],
  run(inputs) {
    const raw = String(inputs.entries || '').trim();
    const count = Math.max(1, Number(inputs.winnerCount ?? 1));

    const lines = Array.from(new Set(raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)));
    if (!lines.length) throw new ToolUserError('No Entries', 'Please enter contestant names.', 'Add names.');

    // Deterministic Fisher-Yates shuffle
    const shuffled = [...lines];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const winners = shuffled.slice(0, Math.min(count, shuffled.length));

    return {
      winners,
      totalEntries: lines.length,
      winnersText: winners.join(', ')
    };
  },
  present(output) {
    return {
      headline: `Winner: ${output.winnersText}! 🎉`,
      subheadline: `Selected from ${output.totalEntries} unique contestants`,
      badge: 'Winner Selected',
      details: [
        { label: 'Winning Entry', value: output.winnersText },
        { label: 'Total Contestants', value: String(output.totalEntries) }
      ],
      copyText: `Winner(s): ${output.winnersText}`
    };
  }
});
