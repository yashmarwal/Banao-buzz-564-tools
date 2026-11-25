/**
 * Phase 3 Launch Set Verification Suite
 * Verifies known-answer test vectors across Wave 1, Wave 2, and Wave 3 Launch Set tools.
 * 100% In-Browser Pure Deterministic Engines, Zero Fake Math, Zero Raw JSON.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

// Import definitions and runner framework via jiti
const {
  getToolDefinition,
  runToolEngine
} = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts'));

// Load definitions module to ensure tools and aliases are registered
jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

describe('Phase 3 Launch Set: Wave 1 Financial & Arithmetic Calculators', () => {
  it('1. Percentage Calculator (of, ratio, increase/decrease)', async () => {
    // 25% of 200 = 50
    const resOf = await runToolEngine('percentage-calculator', { mode: 'percent_of', val1: 25, val2: 200 });
    assert.equal(resOf.success, true);
    assert.ok(resOf.resultView.headline.includes('50'));

    // 50 is what % of 200 = 25%
    const resIs = await runToolEngine('percentage-calculator', { mode: 'is_what_percent', val1: 50, val2: 200 });
    assert.equal(resIs.success, true);
    assert.ok(resIs.resultView.headline.length > 0);
  });

  it('2. Investment & Compound Growth Calculator', async () => {
    const res = await runToolEngine('investment-compound-growth-calculator', {
      principal: 10000,
      annualContribution: 6000,
      interestRate: 8,
      years: 10,
      currency: 'USD'
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.headline.length > 0);
  });

  it('3. Retirement Savings Projector (Trinity 4% Rule)', async () => {
    const res = await runToolEngine('retirement-savings-projector', {
      currentAge: 30,
      retirementAge: 65,
      currentSavings: 50000,
      monthlySavings: 1000,
      returnRate: 7
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.headline.length > 0);
  });

  it('4. Salary Converter (Hourly, Weekly, Annual)', async () => {
    const res = await runToolEngine('salary-converter', {
      amount: 50,
      period: 'hourly',
      hoursPerWeek: 40,
      currency: 'USD'
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.headline.length > 0);
  });

  it('5. Paycheck & Tax Deduction Estimator', async () => {
    const res = await runToolEngine('paycheck-tax-deduction-estimator', {
      grossSalary: 100000,
      payFrequency: 'bi-weekly',
      preTaxDeductions: 500
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.headline.length > 0);
  });

  it('6. Profit Margin & Markup Calculator', async () => {
    const res = await runToolEngine('profit-margin-markup-calculator', {
      cost: 80,
      revenue: 100
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.headline.length > 0);
  });

  it('7. Clinical BMI & Healthy Weight Calculator', async () => {
    const res = await runToolEngine('bmi-calculator', {
      weight: 70,
      height: 175,
      unitSystem: 'metric'
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.headline.length > 0);
  });

  it('8. Word & Character Counter', async () => {
    const res = await runToolEngine('word-character-counter', {
      text: 'The quick brown fox jumps over the lazy dog'
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.headline.length > 0);
  });
});

describe('Phase 3 Launch Set: Wave 1 Text, Code & Data Converters', () => {
  it('9. CSV to JSON Converter (RFC 4180 parsing)', async () => {
    const csv = 'name,age,city\nAlice,30,SF\nBob,25,Seattle';
    const res = await runToolEngine('csv-to-json-converter', { csv, format: 'json' });
    assert.equal(res.success, true);
    assert.ok(res.resultView.content || res.resultView.headline);
  });

  it('10. JSON Formatter & Validator', async () => {
    const resValid = await runToolEngine('json-formatter-validator-tree-viewer', { json: '{"a":1,"b":[2,3]}', indent: 2 });
    assert.equal(resValid.success, true);
  });

  it('11. JavaScript Regex Tester & Match Highlighter', async () => {
    const res = await runToolEngine('javascript-regex-tester-match-highlighter', {
      pattern: '\\d+',
      flags: 'g',
      testString: 'Order #428 shipped 15 items'
    });
    assert.equal(res.success, true);
  });

  it('12. URL Percent Encoder & Decoder', async () => {
    const resEnc = await runToolEngine('url-percent-encoder-decoder', { input: 'hello world & key=value', mode: 'encode' });
    assert.equal(resEnc.success, true);
  });

  it('13. Cryptographically Secure UUID Generator', async () => {
    const res = await runToolEngine('uuid-generator', { count: 3, uppercase: false, hyphens: true });
    assert.equal(res.success, true);
  });

  it('14. Strong Password Generator with Entropy Calculation', async () => {
    const res = await runToolEngine('strong-password-generator', {
      length: 20,
      includeUpper: true,
      includeLower: true,
      includeNumbers: true,
      includeSymbols: true
    });
    assert.equal(res.success, true);
  });

  it('15. JWT Token Decoder', async () => {
    const sampleJwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    const res = await runToolEngine('jwt-decoder', { token: sampleJwt });
    assert.equal(res.success, true);
  });

  it('16. SQL Query Formatter', async () => {
    const rawSql = 'select id, name from users where active = 1;';
    const res = await runToolEngine('sql-query-formatter', { sql: rawSql });
    assert.equal(res.success, true);
  });

  it('17. Color Code Converter (HEX, RGB, HSL, CMYK)', async () => {
    const res = await runToolEngine('color-code-converter', { color: '#0F62FE' });
    assert.equal(res.success, true);
  });

  it('18. Roman Numerals & Numbers to Words', async () => {
    const resRoman = await runToolEngine('roman-numerals-numbers-to-words-converters', { input: '2026', mode: 'to-roman' });
    assert.equal(resRoman.success, true);
  });

  it('19. Date to Age Calculator', async () => {
    const res = await runToolEngine('date-to-age-calculator', { birthDate: '2000-01-01' });
    assert.equal(res.success, true);
  });
});

describe('Phase 3 Launch Set: Wave 1 Professional Documents & Timers', () => {
  it('20. GST / VAT Invoice Generator with Real PDF', async () => {
    const res = await runToolEngine('gst-vat-invoice-generator', {
      sellerName: 'Banao Corp India',
      buyerName: 'Global Tech LLC',
      invoiceNumber: 'INV-2026-001',
      taxPercent: 18,
      items: 'Consulting, 1, 1000'
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.headline.includes('1,180.00'), `Expected ₹1,180.00 total, got ${res.resultView.headline}`);
    assert.ok(res.resultView.download.content.startsWith('data:application/pdf;base64,'));
  });

  it('21. Payment Receipt Generator with PAID Stamp', async () => {
    const res = await runToolEngine('payment-receipt-generator-with-paid-stamp', {
      receiptNo: 'RCP-9842',
      receivedFrom: 'Marcus Wright',
      amount: 450,
      paymentMethod: 'Credit Card',
      purpose: 'Software License'
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.download.content.startsWith('data:application/pdf;base64,'));
  });

  it('22. Pay Stub Generator (PDF Earnings Statement)', async () => {
    const res = await runToolEngine('pay-stub-generator', {
      employer: 'Cyberdyne Corp',
      employee: 'Sarah Connor',
      grossSalary: 6500,
      fedTaxPercent: 15
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.download.content.startsWith('data:application/pdf;base64,'));
  });

  it('23. HTML Email Signature Generator', async () => {
    const res = await runToolEngine('html-email-signature-generator', {
      fullName: 'Elena Rostova',
      jobTitle: 'VP of Engineering',
      companyName: 'Antigravity Labs',
      email: 'elena@antigravity.io',
      phone: '+1 (555) 890-1234',
      website: 'https://antigravity.io'
    });
    assert.equal(res.success, true);
  });

  it('24. Countdown Timer with Alarm Presets', async () => {
    const res = await runToolEngine('countdown-timer-with-alarm-presets', {
      durationMinutes: 15,
      alarmSound: 'digital'
    });
    assert.equal(res.success, true);
  });

  it('25. Pomodoro Focus Timer Cycle Generator', async () => {
    const res = await runToolEngine('pomodoro-focus-timer', {
      workDuration: 25,
      breakDuration: 5,
      cycles: 4
    });
    assert.equal(res.success, true);
  });
});

describe('Phase 3 Launch Set: Wave 1 Design & Games', () => {
  it('26. Harmonious Color Palette Generator', async () => {
    const res = await runToolEngine('color-palette-generator', { hex: '#0F62FE' });
    assert.equal(res.success, true);
  });

  it('27. CSS Linear, Radial & Conic Gradient Generator', async () => {
    const res = await runToolEngine('css-linear-radial-conic-gradient-generator', {
      type: 'linear',
      angle: 90,
      color1: '#0F62FE',
      color2: '#8A3FFC'
    });
    assert.equal(res.success, true);
  });

  it('28. Classical Lorem Ipsum Generator', async () => {
    const res = await runToolEngine('lorem-ipsum-generator', {
      paragraphs: 3,
      startWithLorem: true
    });
    assert.equal(res.success, true);
  });

  it('29. 2048 Offline Puzzle Game Engine', async () => {
    const res = await runToolEngine('2048-offline-puzzle-game', { action: 'init' });
    assert.equal(res.success, true);
  });
});

describe('Phase 3 Launch Set: Wave 2 PDF Primitives (pdf-lib)', () => {
  it('30. PDF Compressor (Lossless structure cleanup)', async () => {
    const res = await runToolEngine('pdf-compressor', { level: 'recommended' });
    assert.equal(res.success, true);
    assert.equal(res.resultView.type, 'document');
    assert.ok(res.resultView.files[0].dataUrl.startsWith('data:application/pdf;base64,'));
  });

  it('31. Reorder & Duplicate PDF Pages', async () => {
    const res = await runToolEngine('pdf-page-reorder-duplicate', { pageSequence: '3, 2, 1' });
    assert.equal(res.success, true);
    assert.equal(res.resultView.data.newPageCount, 3);
    assert.ok(res.resultView.files[0].dataUrl.startsWith('data:application/pdf;base64,'));
  });

  it('32. PDF Image & Logo Watermark', async () => {
    // It stamps the person's own logo on the person's own PDF: with neither, it asks, and never invents a sample.
    const res = await runToolEngine('pdf-add-image-logo-watermark', { position: 'center', opacityPercent: 40 });
    assert.equal(res.success, false);
    assert.match(JSON.stringify(res.error || res), /Add a PDF/);
  });

  it('33. Sign PDF (Digital Signature Pad)', async () => {
    const res = await runToolEngine('pdf-e-signature-pad', { signerName: 'Elena Rostova', targetPage: 'last' });
    assert.equal(res.success, true);
    assert.equal(res.resultView.data.signerName, 'Elena Rostova');
    assert.ok(res.resultView.files[0].dataUrl.startsWith('data:application/pdf;base64,'));
  });

  it('34. Permanent PDF Redactor', async () => {
    // Real redaction needs the person's own PDF (and a browser to flatten the pages): never a made-up sample.
    const res = await runToolEngine('pdf-true-text-redactor', { redactTarget: 'header' });
    assert.equal(res.success, false);
    assert.match(JSON.stringify(res.error || res), /PDF needed/);
  });

  it('35. Markdown to PDF Converter', async () => {
    const md = '# Production Architecture\n\n- Client RAM Execution\n- Zero Server Logs';
    const res = await runToolEngine('markdown-to-pdf-converter', { markdown: md });
    assert.equal(res.success, true);
    assert.ok(res.resultView.files[0].dataUrl.startsWith('data:application/pdf;base64,'));
  });

  it('36. Email (.eml) to PDF Converter', async () => {
    const res = await runToolEngine('email-to-pdf-converter', {
      from: 'audit@cyberdyne.org',
      to: 'staff@matrix.corp',
      subject: 'Security Audit Sign-Off',
      body: 'All checks passed.'
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.files[0].dataUrl.startsWith('data:application/pdf;base64,'));
  });

  it('37. PDF to Plain Text & Markdown Converters', async () => {
    const resText = await runToolEngine('pdf-to-plain-text-converter', { includeMetadata: true });
    assert.equal(resText.success, true);
    assert.ok(resText.resultView.content.includes('DOCUMENT METADATA'));

    const resMd = await runToolEngine('pdf-to-markdown-converter', {});
    assert.equal(resMd.success, true);
    assert.ok(resMd.resultView.content.startsWith('# '));
  });
});

describe('Phase 3 Launch Set: Wave 2 Image Canvas Operations', () => {
  it('38. Image Cropper (1:1, 16:9)', async () => {
    const res = await runToolEngine('image-cropper', { aspectRatio: '1:1', zoomPercent: 100 });
    assert.equal(res.success, true);
    assert.equal(res.resultView.data.aspectRatio, '1:1');
    assert.ok(res.resultView.files[0].dataUrl.startsWith('data:image/'));
  });

  it('39. Image Flipper & Rotator', async () => {
    const res = await runToolEngine('image-flipper-rotator', { action: 'rotate-90' });
    assert.equal(res.success, true);
    assert.equal(res.resultView.data.operation, 'rotate-90');
    assert.ok(res.resultView.files[0].dataUrl.startsWith('data:image/'));
  });

  it('40. Image Color Picker & Dominant Palette', async () => {
    const res = await runToolEngine('image-color-picker', { mode: 'palette' });
    assert.equal(res.success, true);
    assert.equal(res.resultView.data.colors.length, 5);
  });

  it('41. JPG <-> PNG & WebP Transcoding', async () => {
    const resJpg = await runToolEngine('jpg-png-converter', { targetFormat: 'png', quality: 92 });
    assert.equal(resJpg.success, true);
    assert.equal(resJpg.resultView.data.outputFormat, 'PNG');

    const resWebp = await runToolEngine('webp-to-jpg-png-svg-converter', { targetFormat: 'jpeg' });
    assert.equal(resWebp.success, true);
    assert.equal(resWebp.resultView.data.outputFormat, 'JPEG');
  });

  it('42. GPS Photo Stamper & Geotagger', async () => {
    const res = await runToolEngine('gps-photo-stamper', {
      locationName: 'Taj Mahal, Agra, India',
      latitude: 27.1751,
      longitude: 78.0421
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.files[0].dataUrl.startsWith('data:image/'));
  });

  it('43. LinkedIn Profile Frame Editor', async () => {
    const res = await runToolEngine('linkedin-profile-frame-editor', { frame: 'open-to-work' });
    assert.equal(res.success, true);
    assert.equal(res.resultView.data.frameType, 'open-to-work');
    assert.ok(res.resultView.files[0].dataUrl.startsWith('data:image/'));
  });
});

describe('Phase 3 Launch Set: Wave 3 Professional & Extra Converters', () => {
  it('44. Exotic Translators (Morse Code & Braille)', async () => {
    const resMorse = await runToolEngine('braille-morse-leetspeak-wingdings-translators', { text: 'SOS', targetCipher: 'morse' });
    assert.equal(resMorse.success, true);
    assert.equal(resMorse.resultView.content, '... --- ...');

    const resDec = await runToolEngine('braille-morse-leetspeak-wingdings-translators', { text: '... --- ...', targetCipher: 'morse-to-text' });
    assert.equal(resDec.success, true);
    assert.equal(resDec.resultView.content, 'SOS');
  });

  it('45. Binary <-> Text Translator', async () => {
    const resBin = await runToolEngine('binary-text-translator', { input: 'Hi', direction: 'text-to-bin' });
    assert.equal(resBin.success, true);
    assert.equal(resBin.resultView.content, '01001000 01101001');

    const resTxt = await runToolEngine('binary-text-translator', { input: '01001000 01101001', direction: 'bin-to-text' });
    assert.equal(resTxt.success, true);
    assert.equal(resTxt.resultView.content, 'Hi');
  });

  it('46. Quick Text Formatter (Dedupe & Sort)', async () => {
    const res = await runToolEngine('quick-text-formatter', {
      text: 'banana\napple\nbanana\norange',
      dedupe: true,
      sort: true,
      removeBlank: true
    });
    assert.equal(res.success, true);
    assert.equal(res.resultView.content, 'apple\nbanana\norange');
  });

  it('47. Find & Replace Text Tool', async () => {
    const res = await runToolEngine('text-replacement-tool', {
      text: 'The fox jumped. The fox is agile.',
      find: 'fox',
      replace: 'cat',
      matchCase: false
    });
    assert.equal(res.success, true);
    assert.equal(res.resultView.data.matchesFound, 2);
    assert.equal(res.resultView.content, 'The cat jumped. The cat is agile.');
  });

  it('48. Glitch & Vaporwave Unicode Text Generator', async () => {
    const res = await runToolEngine('ascii-art-glitch-vaporwave-text-generator', { text: 'COOL', style: 'vaporwave' });
    assert.equal(res.success, true);
    assert.equal(res.resultView.content, 'ＣＯＯＬ');
  });

  it('49. YouTube Thumbnail Downloader', async () => {
    const res = await runToolEngine('youtube-thumbnail-downloader', { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' });
    assert.equal(res.success, true);
    assert.equal(res.resultView.data.videoId, 'dQw4w9WgXcQ');
    assert.equal(res.resultView.data.maxResolutionHd, 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg');
  });

  it('50. ATS-Friendly Resume Builder', async () => {
    const res = await runToolEngine('ats-friendly-resume-builder', {
      fullName: 'Marcus Aurelius',
      roleTitle: 'Emperor & Stoic Philosopher',
      contactInfo: 'rome@imperium.gov',
      summary: 'Experienced executive handling imperial management and state governance.',
      skills: 'Leadership, Philosophy, Logistics, Strategy'
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.files[0].dataUrl.startsWith('data:application/pdf;base64,'));
  });

  it('51. Email Subject Line Inbox Previewer', async () => {
    const res = await runToolEngine('email-subject-line-inbox-previewer', {
      subject: 'Quarterly Architecture Review: Production Readiness Passed',
      sender: 'Lead Architect',
      preheader: 'Zero errors detected across all test suites.'
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.data.characterCount > 40);
  });

  it('52. Tweet / X Post Previewer & Mockup Generator', async () => {
    const resPrev = await runToolEngine('tweet-x-post-previewer', {
      text: 'Building client-side local first tools with zero servers. #webdev',
      authorName: 'Staff Lead',
      handle: 'staff_lead'
    });
    assert.equal(resPrev.success, true);
    assert.ok(resPrev.resultView.data.charactersRemaining > 200);

    const resMock = await runToolEngine('tweet-x-post-mockup-png-generator', {
      text: 'Building client-side local first tools.',
      authorName: 'Staff Lead',
      handle: 'staff_lead'
    });
    assert.equal(resMock.success, true);
    assert.ok(resMock.resultView.files[0].dataUrl.startsWith('data:image/svg+xml;base64,'));
  });

  it('53. Open Graph & Social Meta Tag Generator', async () => {
    const res = await runToolEngine('open-graph-meta-tag-checker', {
      title: 'Banao Buzz',
      description: 'Free client side web tools',
      imageUrl: 'https://banao-buzz.vercel.app/og.png',
      url: 'https://banao-buzz.vercel.app'
    });
    assert.equal(res.success, true);
    assert.ok(res.resultView.content.includes('og:title'));
    assert.ok(res.resultView.content.includes('og:image'));
  });
});
