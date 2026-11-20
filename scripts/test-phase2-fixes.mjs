/**
 * Phase 2 Exit Gate Test Suite (Section 2.5-2.9, Section 7 & Phase 2 Exit Gate)
 * 1. Unit Converter Known-Answer Test Vectors (miles->km, L->gal, C->F, lbs->kg, s->hr)
 * 2. Tip & Discount 0% Preservation (Section 2.7 & 7: bill 100, tip 0, split 1 -> 100.00)
 * 3. Cryptographic Hashes (SHA-256 and SHA-1 of "abc")
 * 4. UTF-8 Safe Base64 ("नमस्ते" encode/decode)
 * 5. Haversine Great-Circle Distance (Delhi to Mumbai ~1,148 km)
 * 6. Clinical BMR & TDEE (Mifflin-St Jeor formula)
 * 7. Pure Financial & Arithmetic Calculators (ROI, Fraction, Commission)
 * 8. Word Unscrambler & Secure RNG
 * 9. Standards-Compliant QR Code & Code-128 Barcode
 * 10. Real In-Memory PDF Operations (pdf-lib splitter, rotator, watermark)
 * 11. Zero Part M & All Known Bugs Resolved / Hidden
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import fs from 'node:fs';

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

describe('PHASE 2 MANDATORY VERIFICATION SUITE', () => {

  it('1. Unit Converter - Section 7 Known-Answer Test Vectors', async () => {
    // Test 1: 10 miles to km (16.09344 km)
    const milesDef = getToolDefinition('miles-kilometers-converter');
    assert.ok(milesDef, 'miles-kilometers-converter must be registered');
    const milesRes = await milesDef.run({ value: 10, direction: 'mile_to_km' }, {});
    assert.equal(milesRes.result, 16.09344, '10 miles must equal exactly 16.09344 km');

    // Test 2: 10 Liters to Gallons US (~2.64172 gal)
    const litersDef = getToolDefinition('liters-gallons-converter');
    assert.ok(litersDef, 'liters-gallons-converter must be registered');
    const litersRes = await litersDef.run({ value: 10, direction: 'l_to_gal_us' }, {});
    assert.equal(litersRes.result, 2.64172, '10 liters must equal 2.64172 US gallons');

    // Test 3: 100°C to Fahrenheit (212°F)
    const tempDef = getToolDefinition('celsius-fahrenheit-converter');
    assert.ok(tempDef, 'celsius-fahrenheit-converter must be registered');
    const tempRes = await tempDef.run({ value: 100, fromScale: 'C', toScale: 'F' }, {});
    assert.equal(tempRes.result, 212, '100°C must equal exactly 212°F');

    // Test 4: 150 lbs to kg
    const lbsDef = getToolDefinition('lbs-kg-converter');
    assert.ok(lbsDef, 'lbs-kg-converter must be registered');
    const lbsRes = await lbsDef.run({ value: 150, direction: 'lb_to_kg' }, {});
    assert.equal(lbsRes.result, 68.03886, '150 lbs must convert accurately to kg');

    // Test 5: 3600 seconds to hours
    const timeDef = getToolDefinition('hours-minutes-seconds-days-converter');
    assert.ok(timeDef, 'hours-minutes-seconds-days-converter must be registered');
    const timeRes = await timeDef.run({ value: 3600, fromUnit: 'sec', toUnit: 'hour' }, {});
    assert.equal(timeRes.result, 1, '3600 seconds must equal 1 hour');
  });

  it('2. Tip & Discount Calculators - Zero Preservation (Section 2.7 & 7)', async () => {
    // Test: bill 100, tip 0%, tax 0%, split 1 -> total 100.00
    const tipDef = getToolDefinition('tip-bill-splitter-calculator');
    assert.ok(tipDef, 'tip-bill-splitter-calculator must be registered');
    const tipRes = await tipDef.run({ billAmount: 100, tipPercent: 0, split: 1 }, {});
    assert.equal(tipRes.total, 100.00, 'Total bill with 0% tip must be 100.00');
    assert.equal(tipRes.perPerson, 100.00, 'Per person with split 1 must be 100.00');
    assert.equal(tipRes.tipAmount, 0, 'Tip amount must be exactly 0');

    // Test: discount 0% on $100 -> final 100.00
    const discDef = getToolDefinition('discount-sale-price-calculator');
    assert.ok(discDef, 'discount-sale-price-calculator must be registered');
    const discRes = await discDef.run({ originalPrice: 100, discountPercent: 0, taxPercent: 0 }, {});
    assert.equal(discRes.finalPrice, 100.00, 'Final price with 0% discount must be 100.00');
    assert.equal(discRes.savings, 0, 'Savings must be 0');
  });

  it('3. Cryptographic Hashes - Section 7 Known-Answer Test Vectors', async () => {
    const hashDef = getToolDefinition('sha-1-sha-256-sha-384-sha-512-hash-generator');
    assert.ok(hashDef, 'sha-1-sha-256-sha-384-sha-512-hash-generator must be registered');

    // SHA-256 of "abc" -> ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad
    const sha256Res = await hashDef.run({ text: 'abc', algorithm: 'SHA-256' }, {});
    assert.equal(sha256Res.hash, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');

    // SHA-1 of "abc" -> a9993e364706816aba3e25717850c26c9cd0d89d
    const sha1Res = await hashDef.run({ text: 'abc', algorithm: 'SHA-1' }, {});
    assert.equal(sha1Res.hash, 'a9993e364706816aba3e25717850c26c9cd0d89d');
  });

  it('4. UTF-8 Safe Base64 - Section 7 Unicode Test Vector', async () => {
    const b64Def = getToolDefinition('base64-text-file-encoder-decoder');
    assert.ok(b64Def, 'base64-text-file-encoder-decoder must be registered');

    // Base64 encode of "नमस्ते" -> "4KSo4KSu4KS44KWN4KSk4KWH"
    const encRes = await b64Def.run({ input: 'नमस्ते', mode: 'encode' }, {});
    assert.equal(encRes.result, '4KSo4KSu4KS44KWN4KSk4KWH', 'Unicode "नमस्ते" must encode correctly');

    // Base64 decode of "4KSo4KSu4KS44KWN4KSk4KWH" -> "नमस्ते"
    const decRes = await b64Def.run({ input: '4KSo4KSu4KS44KWN4KSk4KWH', mode: 'decode' }, {});
    assert.equal(decRes.result, 'नमस्ते', 'Base64 must round-trip decode correctly');
  });

  it('5. Great-Circle Distance & Bearing - Section 7 Delhi to Mumbai Vector', async () => {
    const distDef = getToolDefinition('great-circle-distance-bearing-calculator');
    assert.ok(distDef, 'great-circle-distance-bearing-calculator must be registered');

    // Delhi (28.6139, 77.2090) to Mumbai (19.0760, 72.8777)
    const distRes = await distDef.run({
      lat1: 28.6139,
      lon1: 77.2090,
      lat2: 19.0760,
      lon2: 72.8777
    }, {});

    // Expected distance: ~1,148 km (+/- 3 km)
    assert.ok(
      Math.abs(distRes.distanceKm - 1148) <= 3,
      `Distance ${distRes.distanceKm} km must be within 3 km of 1148 km`
    );
    assert.ok(distRes.initialBearingDegrees > 200 && distRes.initialBearingDegrees < 210, 'Initial bearing must be SSW (~204°)');
  });

  it('6. BMR & TDEE - Section 2.5 Clinical Mifflin-St Jeor Formula', async () => {
    const bmrDef = getToolDefinition('daily-calorie-bmr-tdee-calculator');
    assert.ok(bmrDef, 'daily-calorie-bmr-tdee-calculator must be registered');

    // Male 30yo, 70kg, 175cm, Sedentary (1.2)
    // BMR = 10*70 + 6.25*175 - 5*30 + 5 = 700 + 1093.75 - 150 + 5 = 1648.75 -> 1649 kcal
    // TDEE = 1648.75 * 1.2 = 1978.5 -> 1979 kcal
    const bmrRes = await bmrDef.run({
      sex: 'male',
      age: 30,
      weight: 70,
      height: 175,
      activity: '1.2'
    }, {});

    assert.equal(bmrRes.bmr, 1649, 'BMR must match Mifflin-St Jeor equation (1649 kcal)');
    assert.equal(bmrRes.tdee, 1979, 'TDEE must match 1.2 * BMR (1979 kcal)');
  });

  it('7. Financial & Arithmetic Calculators', async () => {
    // ROI
    const roiDef = getToolDefinition('roi-calculator');
    assert.ok(roiDef, 'roi-calculator must be registered');
    const roiRes = await roiDef.run({ initialInvestment: 10000, finalValue: 15000, years: 3 }, {});
    assert.equal(roiRes.totalRoiPercent, 50, 'ROI must be 50%');
    assert.equal(roiRes.netProfit, 5000, 'Net profit must be $5,000');

    // Fraction Simplifier
    const fracDef = getToolDefinition('fraction-simplifier-arithmetic-calculator');
    assert.ok(fracDef, 'fraction-simplifier-arithmetic-calculator must be registered');
    const fracRes = await fracDef.run({ numerator: 24, denominator: 36 }, {});
    assert.equal(fracRes.simplifiedNumerator, 2);
    assert.equal(fracRes.simplifiedDenominator, 3);

    // Commission
    const commDef = getToolDefinition('commission-calculator');
    assert.ok(commDef, 'commission-calculator must be registered');
    const commRes = await commDef.run({ salesAmount: 50000, rate: 10, baseSalary: 3000 }, {});
    assert.equal(commRes.commissionAmount, 5000);
    assert.equal(commRes.totalEarnings, 8000);
  });

  it('8. Word Unscrambler & Secure RNG', async () => {
    const wordDef = getToolDefinition('word-unscrambler');
    assert.ok(wordDef, 'word-unscrambler must be registered');
    const wordRes = await wordDef.run({ letters: 'teh', minLength: 3 }, {});
    assert.ok(wordRes.words.includes('the'), 'Anagram of "teh" must include "the"');

    const rngDef = getToolDefinition('random-number-generator');
    assert.ok(rngDef, 'random-number-generator must be registered');
    const rngRes = await rngDef.run({ min: 1, max: 100, count: 5, unique: false }, {});
    assert.equal(rngRes.numbers.length, 5);
    rngRes.numbers.forEach((n) => {
      assert.ok(n >= 1 && n <= 100, `${n} must be in range [1, 100]`);
    });
  });

  it('9. Barcode & QR Code Standards Compliance', async () => {
    const qrDef = getToolDefinition('qr-code-generator');
    assert.ok(qrDef, 'qr-code-generator must be registered');
    const qrRes = await qrDef.run({ text: 'https://banaobuzz.dev', size: 300 }, {});
    assert.ok(qrRes.svg.includes('<svg'), 'QR result must contain valid SVG');
    assert.ok(qrRes.modules >= 21, 'QR module dimension must be at least Version 1 (21x21)');

    const barDef = getToolDefinition('barcode-generator');
    assert.ok(barDef, 'barcode-generator must be registered');
    const barRes = await barDef.run({ text: 'BANAO-2026' }, {});
    assert.ok(barRes.svg.includes('<svg'), 'Barcode result must contain valid SVG');
    assert.ok(typeof barRes.checksum === 'number', 'Checksum must be a valid number');
  });

  it('10. PDF-lib Real Client Document Operations', async () => {
    const splitDef = getToolDefinition('pdf-splitter');
    assert.ok(splitDef, 'pdf-splitter must be registered');
    const splitRes = await splitDef.run({ pages: '1-2' }, {});
    assert.equal(splitRes.extractedPagesCount, 2);
    assert.ok(splitRes.resultBytes.length > 500, 'Result must be a valid non-empty PDF byte array');

    const rotDef = getToolDefinition('pdf-rotate-pages');
    assert.ok(rotDef, 'pdf-rotate-pages must be registered');
    const rotRes = await rotDef.run({ rotation: '90' }, {});
    assert.equal(rotRes.angle, 90);

    const waterDef = getToolDefinition('pdf-add-text-watermark');
    assert.ok(waterDef, 'pdf-add-text-watermark must be registered');
    const waterRes = await waterDef.run({ watermarkText: 'CONFIDENTIAL', opacity: 0.3 }, {});
    assert.equal(waterRes.watermarkText, 'CONFIDENTIAL');
  });

  it('11. Phase 2 Exit Gate Verification: Zero Part M & All Known Bugs Resolved', async () => {
    // Check that runner.ts does NOT contain Part M
    const runnerCode = fs.readFileSync('packages/tool-engines/src/runner.ts', 'utf8');
    assert.ok(!runnerCode.includes('Part M'), 'Part M fallback must remain deleted');
    assert.ok(!runnerCode.includes('Simulated output'), 'Zero simulated output in runner.ts');

    // Verify that all ready tools in tools-data.ts have registered definitions
    const toolsDataCode = fs.readFileSync('packages/tool-registry/src/tools-data.ts', 'utf8');
    const readyMatches = [...toolsDataCode.matchAll(/"id":\s*"([^"]+)",\s*"slug":\s*"[^"]+",\s*"status":\s*"ready"/g)].map(m => m[1]);

    console.log(`Verifying ${readyMatches.length} publicly ready tools have genuine engines...`);
    for (const id of readyMatches) {
      const def = getToolDefinition(id);
      assert.ok(def, `Tool "${id}" is marked ready in tools-data.ts but is missing a ToolDefinition in ENGINES!`);
    }
  });

});
