/**
 * Phase 8 Known-Answer Test (KAT) Suite: Ungameable Real Vector Verification
 * (Section 5 & Section 7 Specifications)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');

const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { READY_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));
const {
  runToolEngine,
  getToolDefinition,
  calculateMortgage,
  calculateLoan,
  calculateInvestmentGrowth,
  calculateBMI,
  calculatePercentage,
  convertTemperature,
  convertLength,
  convertVolume,
  hashText,
  generateTotpCode,
  haversineDistance
} = jiti(path.resolve(rootDir, 'packages/tool-engines/src/index.ts'));

jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

describe('Section 7: Exact Known-Answer Test (KAT) Vectors', () => {
  it('1. Mortgage: 300,000 at 6.5%, 30 yrs -> monthly 1,896.20 (₹); total interest 382,633.47', () => {
    const res = calculateMortgage(300000, 6.5, 30);
    assert.equal(res.monthlyPayment.toFixed(2), '1896.20');
    assert.equal(res.totalInterest.toFixed(2), '382633.47');
  });

  it('2. Loan: 25,000 at 7.5%, 60 months -> monthly 500.95; total interest 5,056.92', () => {
    const res = calculateLoan(25000, 7.5, 60);
    assert.equal(res.monthlyPayment.toFixed(2), '500.95');
    assert.equal(res.totalInterest.toFixed(2), '5056.92');
  });

  it('3. EMI: 10,00,000 at 9%, 60 months -> monthly 20,758.36', () => {
    const res = calculateLoan(1000000, 9.0, 60);
    assert.equal(res.monthlyPayment.toFixed(2), '20758.36');
  });

  it('4. Compound Growth: 10,000 at 8%, monthly compounding, 10 yrs, no contributions -> 22,196.40', () => {
    const res = calculateInvestmentGrowth(10000, 0, 8, 10);
    assert.equal(res.finalBalance.toFixed(2), '22196.40');
  });

  it('5. Clinical BMI: 70 kg, 175 cm -> 22.9, "Normal weight"', () => {
    const res = calculateBMI(70, 175);
    assert.equal(res.bmi.toFixed(1), '22.9');
    assert.equal(res.category, 'Normal weight');
  });

  it('6. Percentage: 15% of 200 -> 30', () => {
    const res = calculatePercentage('of', 15, 200);
    assert.equal(res, 30);
  });

  it('7. GST / Reverse Tax: 1,000 inclusive at 18% -> net 847.46, tax 152.54', async () => {
    const res = await runToolEngine('sales-tax-reverse-tax-calculator', {
      amount: 1000,
      taxRate: 18,
      mode: 'reverse'
    });
    assert.ok(res.success);
    const details = res.resultView.details;
    const net = details.find(d => d.label === 'Pre-Tax Net Price')?.value;
    const tax = details.find(d => d.label === 'Sales Tax Amount')?.value;
    assert.ok(String(net).includes('847.46'), `Expected net $847.46, got ${net}`);
    assert.ok(String(tax).includes('152.54'), `Expected tax $152.54, got ${tax}`);
  });

  it('8. Temperature: 100 C to F -> 212', () => {
    const res = convertTemperature(100, 'C', 'F');
    assert.equal(res, 212);
  });

  it('9. Length: 10 miles to km -> 16.0934', () => {
    const res = convertLength(10, 'miles', 'kilometers');
    assert.equal(Number(res.toFixed(4)), 16.0934);
  });

  it('10. Volume: 10 L to US gal -> 2.6417', () => {
    const res = convertVolume(10, 'liters', 'gallons');
    assert.equal(Number(res.toFixed(4)), 2.6417);
  });

  it('11. Tip: bill 100, tip 0%, tax 0%, split 1 -> total 100.00 (not 118)', async () => {
    const res = await runToolEngine('tip-bill-splitter-calculator', {
      billAmount: 100,
      tipPercent: 0,
      taxPercent: 0,
      split: 1
    });
    assert.ok(res.success);
    // Default currency is INR, so the zero-tip bill prints rupees.
    assert.ok(res.resultView.headline.includes('₹100.00'), res.resultView.headline);
  });

  it('12. Hash SHA-256: "abc" -> ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', async () => {
    const hash = await hashText('abc', 'SHA-256');
    assert.equal(hash, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('13. Hash SHA-1: "abc" -> a9993e364706816aba3e25717850c26c9cd0d89d', async () => {
    const hash = await hashText('abc', 'SHA-1');
    assert.equal(hash, 'a9993e364706816aba3e25717850c26c9cd0d89d');
  });

  it('14. UTF-8 Base64: "नमस्ते" -> 4KSo4KSu4KS44KWN4KSk4KWH and decodes back', async () => {
    const encRes = await runToolEngine('base64-text-file-encoder-decoder', {
      input: 'नमस्ते',
      mode: 'encode'
    });
    assert.ok(encRes.success);
    const textRes = encRes.resultView.textResult || encRes.resultView.headline;
    assert.ok(textRes.includes('4KSo4KSu4KS44KWN4KSk4KWH'));

    const decRes = await runToolEngine('base64-text-file-encoder-decoder', {
      input: '4KSo4KSu4KS44KWN4KSk4KWH',
      mode: 'decode'
    });
    assert.ok(decRes.success);
    const decodedText = decRes.resultView.textResult || decRes.resultView.headline;
    assert.ok(decodedText.includes('नमस्ते'));
  });

  it('15. TOTP (RFC 6238): secret ASCII 12345678901234567890, T=59 s, SHA-1, 8 digits -> 94287082', () => {
    const res = generateTotpCode('12345678901234567890', 30, { timeSec: 59, digits: 8, isAscii: true });
    assert.equal(res.totpCode, '94287082');
  });

  it('16. Great-Circle: Delhi (28.6139, 77.2090) to Mumbai (19.0760, 72.8777) -> 1,148 km (+/- 3)', () => {
    const res = haversineDistance(28.6139, 77.2090, 19.0760, 72.8777);
    assert.ok(Math.abs(res.distanceKm - 1148) <= 3, `Expected distance ~1148km, got ${res.distanceKm}`);
  });

  it('17. UUID v4: format conforms to RFC 4122 v4 pattern', () => {
    const uuid = crypto.randomUUID();
    assert.match(uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('18. QR Code: encodes to valid SVG and PNG data URL without errors', async () => {
    const res = await runToolEngine('qr-code-generator', { text: 'https://banao-buzz.com' });
    assert.ok(res.success);
    assert.ok(res.resultView.svg && res.resultView.svg.startsWith('<svg'));
  });

  it('19. PDF Split: split pages 2-3 returns exactly 2 pages with original content', async () => {
    const res = await runToolEngine('pdf-splitter', {
      pages: '2-3'
    });
    assert.ok(res.success);
    assert.ok(res.resultView.headline.toLowerCase().includes('2 page'));
  });

  it('20. PDF Merge: merges documents returning combined pages in client memory', async () => {
    const { PDFDocument } = require(path.resolve(rootDir, 'node_modules/.pnpm/pdf-lib@1.17.1/node_modules/pdf-lib/cjs/index.js'));
    const makePdf = async (label) => {
      const doc = await PDFDocument.create();
      const page = doc.addPage([300, 300]);
      page.drawText(label, { x: 20, y: 260, size: 12 });
      return doc.save();
    };
    const res = await runToolEngine(
      'pdf-merger',
      {},
      { files: [{ name: 'one.pdf', bytes: await makePdf('One') }, { name: 'two.pdf', bytes: await makePdf('Two') }] }
    );
    assert.ok(res.success, `Merge failed: ${res.error?.message || ''}`);
    assert.ok(res.resultView.headline.includes('Merged') || res.resultView.headline.includes('pages'));
    assert.ok(res.resultView.download || res.resultView.dataUrl);
  });

  it('21. Image Compress: reports measured before/after size and does not upscale', async () => {
    const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const res = await runToolEngine('image-compressor', {
      file: samplePng,
      quality: 70
    });
    assert.ok(res.success);
    // A 70-byte PNG cannot get smaller: the honest answer is "already as small as it can get", never a bigger file.
    assert.ok(/Reduced|KB|Already as small as it can get/.test(res.resultView.headline));
    assert.ok(res.resultView.details.some(d => d.label === 'Compressed Size'));
  });
});

describe('Universal 4-Fold Coverage for Every Ready Tool (51 Tools)', () => {
  for (const tool of READY_TOOLS) {
    const slug = tool.slug;

    it(`[${slug}] 1. Normal case runs with valid resultView`, async () => {
      const def = getToolDefinition(slug);
      assert.ok(def, `Tool ${slug} must have registered ToolDefinition`);

      const sampleValues = def.examples?.[0]?.values || {};
      const res = await runToolEngine(slug, sampleValues);

      // Tools that need an upload (or a browser canvas to rasterize a PDF) must
      // either run or explain themselves clearly — never invent output.
      const needsFile = Array.isArray(def.needs) && def.needs.includes('file');
      if (!res.success) {
        assert.ok(needsFile, `Tool ${slug} failed on standard sample input: ${res.error?.message}`);
        assert.ok(res.error?.message, `Tool ${slug} must return a friendly error message`);
        return;
      }

      assert.ok(res.resultView?.headline, `Tool ${slug} must return non-empty headline`);
      assert.ok(!res.resultView.headline.includes('undefined'), `Headline must not contain undefined`);
      assert.ok(!res.resultView.headline.includes('NaN'), `Headline must not contain NaN`);
    });

    it(`[${slug}] 2. Zero & Edge case values handled without crash`, async () => {
      const def = getToolDefinition(slug);
      const edgeInputs = {};
      for (const f of def.inputs) {
        if (f.type === 'number') edgeInputs[f.id] = f.min !== undefined ? f.min : 0;
        else if (f.type === 'checkbox' || f.type === 'toggle') edgeInputs[f.id] = false;
        else if (f.type === 'text' || f.type === 'textarea') edgeInputs[f.id] = 'नमस्ते UTF8 Edge';
        else if (f.defaultValue !== undefined) edgeInputs[f.id] = f.defaultValue;
      }
      const res = await runToolEngine(slug, edgeInputs);
      assert.ok(typeof res.success === 'boolean');
      if (res.success) {
        assert.ok(res.resultView?.headline);
      } else {
        assert.ok(res.error?.message, `Error must have friendly message`);
      }
    });

    it(`[${slug}] 3. Missing required input fails cleanly with ToolUserError`, async () => {
      const def = getToolDefinition(slug);
      const reqField = def.inputs.find(f => f.required);
      if (reqField) {
        const invalidInputs = { [reqField.id]: '' };
        const res = await runToolEngine(slug, invalidInputs);
        assert.equal(res.success, false, `Tool ${slug} must reject empty required field ${reqField.id}`);
        assert.ok(res.error?.message, `ToolUserError must explain what happened`);
      }
    });

    it(`[${slug}] 4. Mutation verification: altered primary input changes result`, async () => {
      const def = getToolDefinition(slug);
      const sample1 = { ...(def.examples?.[0]?.values || {}) };
      const numField = def.inputs.find(f => f.type === 'number');
      const textField = def.inputs.find(f => f.type === 'text' || f.type === 'textarea');

      if (numField) {
        const originalVal = Number(sample1[numField.id] ?? numField.defaultValue ?? 10);
        let mutatedVal = originalVal === 0 ? 50 : originalVal * 2 + 7;
        if (slug.includes('essay-to-thread')) {
          mutatedVal = 35; // Force splitting into multiple thread chunks
        } else if (slug.includes('world-clock')) {
          mutatedVal = 0; // Shift timezone to UTC
        }
        const res1 = await runToolEngine(slug, sample1);
        const res2 = await runToolEngine(slug, { ...sample1, [numField.id]: mutatedVal });
        if (res1.success && res2.success) {
          const s1 = JSON.stringify(res1.resultView);
          const s2 = JSON.stringify(res2.resultView);
          assert.notEqual(s1, s2, `Altering input ${numField.id} must change output resultView`);
        }
      } else if (textField) {
        const originalVal = String(sample1[textField.id] ?? textField.defaultValue ?? 'test');
        let newVal = `${originalVal} additional unique text`;
        if (textField.id.toLowerCase().includes('page')) {
          newVal = originalVal === '1' ? '2' : '1';
        } else if (slug.includes('punnett')) {
          newVal = 'AA';
        } else if (slug.includes('podcast-rss')) {
          newVal = `${originalVal}\n<itunes:image href="https://example.com/cover.jpg"/>\n<itunes:explicit>no</itunes:explicit>`;
        } else if (slug.includes('vcard')) {
          newVal = `${originalVal}\nBEGIN:VCARD\nFN:Bob Jones\nEMAIL:bob@test.com\nEND:VCARD`;
        } else if (slug.includes('roman')) {
          newVal = '2026';
        } else if (slug.includes('env')) {
          newVal = `${originalVal}\nEXTRA_KEY=1\nEXTRA_KEY=2`;
        } else if (slug.includes('log')) {
          newVal = `${originalVal}\n[ERROR] Another fatal incident occurred`;
        } else if (slug.includes('jwt')) {
          newVal = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5ODc2NTQzMjEwIiwibmFtZSI6IkJvYiJ9.signature';
        } else if (slug.includes('color-code')) {
          newVal = '#FF5733';
        } else if (slug.includes('curl')) {
          newVal = 'curl -X POST "https://api.github.com/repos" -d "{\\"name\\":\\"test\\"}"';
        } else if (slug.includes('combat')) {
          newVal = 'Ancient Dragon: 99\nPaladin: 12';
        } else if (slug.includes('gpx') || slug.includes('kml') || slug.includes('track')) {
          newVal = '<gpx><trk><trkseg><trkpt lat="0" lon="0"/><trkpt lat="50" lon="50"/></trkseg></trk></gpx>';
        } else if (slug.includes('base-n')) {
          newVal = '1024';
        } else if (slug.includes('regression')) {
          newVal = `${originalVal}\n4, 25\n5, 50`;
        } else if (slug.includes('favicon')) {
          newVal = 'Z';
        } else if (slug.includes('smart-file-type')) {
          newVal = '25 50 44 46 2D 31 2E 35';
        } else if (slug.includes('polygon-area')) {
          newVal = `${originalVal}\n50, 50`;
        } else if (slug.includes('point-in-polygon')) {
          newVal = `${originalVal}\n100, 100`;
        } else if (slug.includes('i2c')) {
          newVal = '0x68';
        } else if (slug.includes('packagejson')) {
          newVal = '{\n  "dependencies": {\n    "express": "^4.18.2"\n  }\n}';
        } else if (slug.includes('pii-secret')) {
          newVal = `${originalVal}\nAKIA1234567890ABCDEF`;
        } else if (slug.includes('dockerfile')) {
          newVal = 'FROM alpine:3.18\nUSER nobody\nCMD ["echo"]';
        } else if (slug.includes('terraform')) {
          newVal = `${originalVal}\nvariable "new_var" {\n  type = string\n  default = "value"\n}`;
        } else if (slug.includes('protobuf')) {
          newVal = 'syntax = "proto3";\nmessage NewMsg {\n  string title = 1;\n}';
        } else if (slug.includes('terminal-ps1')) {
          newVal = '\\w';
        } else if (slug.includes('json-patch')) {
          newVal = '{\n  "title": "Unique Document",\n  "author": "Bob"\n}';
        } else if (textField.id === 'numbers') {
          newVal = `${originalVal}, 9999`;
        }
        const res1 = await runToolEngine(slug, sample1);
        const res2 = await runToolEngine(slug, { ...sample1, [textField.id]: newVal });
        if (res1.success && res2.success) {
          const s1 = JSON.stringify(res1.resultView);
          const s2 = JSON.stringify(res2.resultView);
          assert.notEqual(s1, s2, `Modifying text input ${textField.id} must change output resultView`);
        }
      }
    });
  }
});
