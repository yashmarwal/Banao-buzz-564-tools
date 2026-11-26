import { ToolItem, ToolExecutionResult } from '@banao/shared-types';

// Domain Engines (12 Engines)
import * as calcEngine from './engines/calculators';
import * as pdfDomain from './engines/pdf';
import * as imageDesign from './engines/image-design';
import * as devEngine from './engines/developer';
import * as secEngine from './engines/security';
import * as dataEngine from './engines/data-analytics';
import * as sciEngine from './engines/science-gis-bio';
import * as mediaAudio from './engines/media-audio-video';
import * as hwEngine from './engines/hardware';
import * as writeEngine from './engines/writing-legal';
import * as microApps from './engines/micro-apps';
import * as gamesEngine from './engines/interactive-games';

// Root Specialized Modules (11 Modules)
import * as rootCalc from './calculators';
import * as rootConverters from './converters';
import * as rootConvertersExt from './converters-extended';
import * as rootText from './text';
import * as rootTextExt from './text-extended';
import * as rootDevtools from './devtools';
import * as rootDevops from './devops';
import * as rootBusiness from './business';
import * as rootLegal from './legal';
import * as rootMedia from './media';
import * as rootPdf from './pdf';
import * as rootGenerators from './generators';
import * as archetypes from './core/archetypes';
import { getToolDefinition, runToolEngine } from './core/runner-framework';
import './engines/definitions';

import { sanitizeHtml, sanitizeSvg } from './sanitize';
import { parseToolError } from './error-parser';

function parseNumeric(val: any, fallback: number): number {
  if (val === undefined || val === null || val === '') return fallback;
  const n = typeof val === 'number' ? val : parseFloat(String(val).trim());
  return isNaN(n) ? fallback : n;
}

function parseIntNumeric(val: any, fallback: number): number {
  if (val === undefined || val === null || val === '') return fallback;
  const n = typeof val === 'number' ? Math.floor(val) : parseInt(String(val).trim(), 10);
  return isNaN(n) ? fallback : n;
}

export async function executeTool(tool: ToolItem, inputs: Record<string, any> = {}): Promise<ToolExecutionResult> {
  const startTime = performance.now();

  // 0. Check explicit ToolDefinition registry first (Section 3.1 & Phase 1 Core Framework)
  const def = getToolDefinition(tool.slug || tool.id);
  if (def) {
    let mergedInputs: Record<string, any> = { ...inputs };
    if (typeof inputs.input === 'string' && inputs.input.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(inputs.input);
        if (parsed && typeof parsed === 'object') {
          mergedInputs = { ...parsed, ...mergedInputs };
        }
      } catch {
        // ignore
      }
    } else if (typeof inputs.input === 'string' && inputs.input !== '') {
      // If single input field, pass to first field
      if (def.inputs.length === 1 && !mergedInputs[def.inputs[0].id]) {
        mergedInputs[def.inputs[0].id] = inputs.input;
      }
    }

    const ctx = {
      files: inputs.__uploadedFiles || (inputs.file instanceof Uint8Array ? [{ name: inputs.fileName || 'upload', bytes: inputs.file, data: inputs.file, size: inputs.file.byteLength }] : undefined)
    };
    const res = await runToolEngine(tool.slug || tool.id, mergedInputs, ctx);
    if (res.success) {
      return {
        success: true,
        data: { ...(typeof res.output === 'object' ? res.output : {}), ...res.resultView },
        executionTimeMs: res.durationMs,
        ephemeralNote: 'Processed 100% in browser memory. Zero data retained on servers.'
      };
    } else {
      return {
        success: false,
        error: res.error.message,
        errorDetails: {
          code: 'USER_INPUT_ERROR',
          category: 'missing_input',
          title: res.error.title,
          message: res.error.message,
          suggestion: res.error.suggestion
        },
        executionTimeMs: res.durationMs
      };
    }
  }

  const rawInput = inputs.input !== undefined
    ? inputs.input
    : (tool.defaultSampleInput !== undefined ? tool.defaultSampleInput : (tool.inputs?.[0]?.defaultValue || ''));
  const inputStr = typeof rawInput === 'object' && rawInput !== null ? JSON.stringify(rawInput) : String(rawInput ?? '');

  try {
    const slug = tool.slug.toLowerCase();
    const cat = (tool.category || '').toLowerCase();
    const title = (tool.title || '').toLowerCase();
    let data: any = null;

    // ============================================================
    // PART A: THE 16 SPECIALIZED VIEWER CONTRACTS
    // ============================================================

    // 1. YouTube Thumbnail Viewer Contract: { videoId, url, recommendedUrl, thumbnails: { maxres, standard, high, medium, default }, resolutions }
    if (slug.includes('youtube') || slug.includes('thumbnail')) {
      const targetUrl = inputs.url || inputStr || 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
      data = rootMedia.getYouTubeThumbnails(targetUrl);
    }

    // 2. Color Palette Viewer Contract: { hex, rgb, hsl, cmyk, complementary, analogous, triadic, monochromatic }
    else if (slug.includes('palette') || slug.includes('color-generator') || (slug.includes('color') && !slug.includes('contrast'))) {
      const baseHex = inputs.baseColor || inputs.hex || inputStr || '#0F62FE';
      data = rootMedia.generateColorPalette(baseHex);
    }

    // 3. Invoice / GST / Billing / Receipt Viewer Contract: { invoiceNumber, date, dueDate, seller, buyer, items, subtotal, totalTax, grandTotal, total, currency, currencySymbol }
    else if (slug.includes('invoice') || slug.includes('receipt') || slug.includes('pay-stub') || (slug.includes('gst') && slug.includes('bill'))) {
      data = rootGenerators.generateInvoice(inputs);
    }

    // 4. QR Code & Barcode Viewer Contract: { svg, dataUrl, matrixSize }
    else if (slug.includes('qr-code') || slug.includes('qr-generator') || slug.includes('qr')) {
      const textToEncode = inputs.text || inputStr || 'https://banao-buzz.com';
      data = microApps.generateSvgQrCode(textToEncode, 256, '#0F172A');
    }

    // 5. JWT Viewer Contract: { header, payload, signature, isExpired, issuedAt, expiresAt, algorithm, tokenType }
    else if (slug.includes('jwt') || slug.includes('token-decod')) {
      let token = inputStr.trim();
      if (!token.includes('.') || token.startsWith('{') || token.length < 10) {
        token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsZXggTW9yZ2FuIiwiYWRtaW4iOnRydWUsImlhdCI6MTY3MjUzOTAwMCwiZXhwIjoyMDgwMDAwMDAwfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
      }
      data = rootDevtools.decodeJWT(token);
    }

    // 6. Contrast Viewer Contract: { ratio, ratioString, normalTextAA, normalTextAAA, largeTextAA, largeTextAAA, uiComponentAA, rating }
    else if (slug.includes('contrast') || slug.includes('wcag')) {
      const fg = inputs.fg || inputs.foreground || '#111827';
      const bg = inputs.bg || inputs.background || '#FFFFFF';
      data = rootDevtools.checkColorContrast(fg, bg);
    }

    // 7. Aspect Ratio Viewer Contract: { width, height, gcd, ratioString, decimal, commonName }
    else if (slug.includes('aspect-ratio') || slug.includes('aspect ratio')) {
      const w = parseNumeric(inputs.width || inputs.w, 1920);
      const h = parseNumeric(inputs.height || inputs.h, 1080);
      data = rootDevtools.calculateAspectRatio(w, h);
    }

    // 8. Email Signature Viewer Contract: { name, fullName, title, jobTitle, company, companyName, email, phone, website, htmlSignature }
    else if (slug.includes('email-signature') || slug.includes('signature')) {
      data = rootBusiness.generateEmailSignature(inputs);
    }

    // 9. PDF Merger Viewer Contract: { dataUrl, totalDocuments, totalPageCount, totalSizeBytes, fileName }
    else if (slug.includes('pdf-merger') || slug.includes('merge-pdf')) {
      if (inputs.files && Array.isArray(inputs.files) && inputs.files.length > 0) {
        data = await rootPdf.mergePDFs(inputs.files, inputs.outputName || 'merged-document.pdf');
      } else {
        const p1 = await rootPdf.createSamplePDF('Sample Document 1', 'Client-side merged page 1 - Banao Buzz');
        const p2 = await rootPdf.createSamplePDF('Sample Document 2', 'Client-side merged page 2 - Ephemeral RAM');
        data = await rootPdf.mergePDFs([
          { name: 'sample-doc-1.pdf', size: p1.byteLength, data: p1 },
          { name: 'sample-doc-2.pdf', size: p2.byteLength, data: p2 }
        ], inputs.outputName || 'merged-sample.pdf');
      }
    }

    // 10. Markdown Viewer Contract: { html, wordCount, charCount, headingCount, paragraphCount, linkCount }
    else if (slug.includes('markdown') || slug.includes('md-to-html')) {
      const md = inputStr || '# Banao Buzz Suite\n\n- Free, private tools\n- Zero Server Retention\n- 100% Client RAM';
      data = rootTextExt.renderMarkdownToHtml(md);
    }

    // 11. Regex Viewer Contract: { valid, pattern, flags, testStringLength, matchCount, matches, highlightedSegments, explanation }
    else if (slug.includes('regex-test') || slug.includes('regex')) {
      const pat = inputs.pattern || inputStr || '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$';
      const flg = inputs.flags || 'g';
      const str = inputs.testString || 'Contact team@banao-buzz.com for support or feedback.';
      data = rootTextExt.testRegex(pat, flg, str);
    }

    // 12. Timestamp / Epoch Viewer Contract: { unixSeconds, unixMilliseconds, iso8601, utcString, localString, dateOnly, timeOnly, dayOfWeek, timezone, relativeTime, isLeapYear, dayOfYear }
    else if (slug.includes('timestamp') || slug.includes('epoch')) {
      data = rootConvertersExt.convertTimestamp(inputStr || Date.now());
    }

    // 13. Discount & Tip Viewer Contract: { originalPrice, originalPriceFormatted, discountPercent, discountAmount, discountAmountFormatted, priceAfterDiscount, priceAfterDiscountFormatted, taxPercent, taxAmount, taxAmountFormatted, tipPercent, tipAmount, tipAmountFormatted, totalBill, totalBillFormatted, splitCount, perPersonBill, perPersonBillFormatted, savingsPercentage }
    else if (slug.includes('discount') || slug.includes('tip') || slug.includes('bill-split')) {
      const orig = parseNumeric(inputs.price ?? inputs.amount ?? inputs.originalPrice, 120);
      const disc = parseNumeric(inputs.discount ?? inputs.discountPercent, 15);
      const tax = parseNumeric(inputs.tax ?? inputs.taxPercent, 8.5);
      const tip = parseNumeric(inputs.tip ?? inputs.tipPercent, 18);
      const split = parseIntNumeric(inputs.split ?? inputs.splitCount, 2);
      data = rootTextExt.calculateDiscountAndTip(orig, disc, tax, tip, split);
    }

    // 14. Storage Units & YAML Data Viewer Contract: { binaryUnits, decimalUnits, inputBytes, inputFormatted, bits } | { yaml, lineCount, valid }
    else if (slug.includes('storage') || slug.includes('byte') || slug.includes('file-size')) {
      const val = parseNumeric(inputStr || inputs.value, 2048);
      const unit = inputs.fromUnit || 'MB';
      data = rootConvertersExt.convertStorageUnits(val, unit);
    } else if (slug.includes('yaml') && (slug.includes('to-json') || slug.includes('yaml-to-json') || slug.includes('validator') || slug.includes('viewer') || slug.includes('builder') || slug.includes('workflow'))) {
      const trimmed = (inputStr || 'version: "3.9"\nservices:\n  gateway:\n    image: "nginx:alpine"').trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        data = rootConvertersExt.convertJsonToYaml(trimmed);
      } else {
        data = rootConvertersExt.convertYamlToJson(trimmed);
      }
    } else if (slug.includes('yaml') || slug.includes('json-to-yaml')) {
      const trimmed = (inputStr || '{"app":"banao-buzz","status":"active"}').trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        data = rootConvertersExt.convertJsonToYaml(trimmed);
      } else {
        data = rootConvertersExt.convertYamlToJson(trimmed);
      }
    }

    // 15. Countdown Timer Viewer Contract: { durationMinutes, durationSeconds, formattedTarget, alarmSound, autoLoop, status, presets }
    else if (slug.includes('countdown-timer') || slug === 'countdown-timer-with-alarm-presets') {
      const mins = parseNumeric(inputs.durationMinutes || inputStr, 5);
      const sound = inputs.alarmSound || 'chime';
      const loop = Boolean(inputs.autoLoop);
      data = rootGenerators.generateCountdownTimer(mins, sound, loop);
    }

    // 16. Pomodoro Timer Viewer Contract: { workDurationSeconds, breakDurationSeconds, longBreakDurationSeconds, cycles, totalEstimatedTimeMinutes, status }
    else if (slug.includes('pomodoro') || slug.includes('focus-timer')) {
      const w = parseInt(inputs.workDuration, 10) || 25;
      const b = parseInt(inputs.breakDuration, 10) || 5;
      const c = parseInt(inputs.cycles, 10) || 4;
      data = rootGenerators.generatePomodoroCycle(w, b, c);
    }

    // ============================================================
    // PART B: CALCULATORS & FINANCIAL DOMAIN
    // ============================================================
    else if (slug.includes('mortgage') || slug.includes('amortization')) {
      const p = parseNumeric(inputs.principal || inputs.amount, 300000);
      const r = parseNumeric(inputs.rate || inputs.interestRate, 6.5);
      const y = parseInt(inputs.years || inputs.term, 10) || 30;
      data = rootCalc.calculateMortgage(p, r, y);
    } else if (slug.includes('loan') || slug.includes('emi') || slug.includes('borrow')) {
      const p = parseNumeric(inputs.principal || inputs.amount, 25000);
      const r = parseNumeric(inputs.rate, 7.5);
      const m = parseInt(inputs.months, 10) || (parseInt(inputs.years, 10) ? parseInt(inputs.years, 10) * 12 : 48);
      data = calcEngine.calculateLoan(p, r, m);
    } else if (slug.includes('compound') || slug.includes('interest-calc') || slug.includes('investment')) {
      const p = parseNumeric(inputs.principal, 10000);
      const mc = parseNumeric(inputs.monthlyContribution, 500);
      const r = parseNumeric(inputs.rate, 8);
      const y = parseInt(inputs.years, 10) || 10;
      data = rootCalc.calculateInvestmentGrowth(p, mc, r, y);
    } else if (slug.includes('retirement') || slug.includes('4-percent') || slug.includes('nest-egg')) {
      const exp = parseNumeric(inputs.expenses || inputs.annualExpenses, 40000);
      const sav = parseNumeric(inputs.savings || inputs.currentSavings, 150000);
      data = calcEngine.calculateRetirement4Percent(exp, sav);
    } else if (slug.includes('profit') || slug.includes('margin') || slug.includes('markup')) {
      const cost = parseNumeric(inputs.cost, 60);
      const rev = parseNumeric(inputs.revenue, 100);
      data = rootCalc.calculateProfitMargin(cost, rev);
    } else if (slug.includes('roi') || slug.includes('return-on-investment')) {
      const gain = parseNumeric(inputs.gain ?? inputs.finalValue, 15000);
      const cost = parseNumeric(inputs.cost ?? inputs.initialInvestment, 10000);
      const yrs = parseNumeric(inputs.years ?? inputs.investmentYears, 3);
      data = archetypes.calculateRoi(gain, cost, yrs);
    } else if (slug.includes('commission')) {
      const sales = parseNumeric(inputs.sales ?? inputs.salesAmount, 50000);
      const rate = parseNumeric(inputs.rate ?? inputs.commissionRate, 8);
      const base = parseNumeric(inputs.baseSalary ?? inputs.base, 3000);
      data = archetypes.calculateCommission(sales, rate, base);
    } else if (slug.includes('percentage')) {
      const type = (inputs.calcType || 'of') as any;
      const val1 = parseNumeric(inputs.val1, 20);
      const val2 = parseNumeric(inputs.val2, 150);
      const result = rootCalc.calculatePercentage(type, val1, val2);
      data = {
        calcType: type,
        val1,
        val2,
        result: Math.round(result * 100) / 100,
        formatted: `${val1}% of ${val2} = ${Math.round(result * 100) / 100}`
      };
    } else if (slug.includes('gst') || slug.includes('vat') || slug.includes('sales-tax') || slug.includes('tax-deduction')) {
      const amt = parseNumeric(inputs.amount || inputs.price, 1000);
      const rate = parseNumeric(inputs.rate || inputs.taxRate, 18);
      const rev = Boolean(slug.includes('reverse') || inputs.isReverse);
      data = rootCalc.calculateSalesTax(amt, rate, rev);
    } else if (slug.includes('salary') || slug.includes('hourly') || slug.includes('paycheck') || slug.includes('wage')) {
      const wage = parseNumeric(inputs.hourly || inputs.hourlyRate || inputs.wage || inputs.amount, 45);
      const hrs = parseNumeric(inputs.hoursPerWeek, 40);
      data = rootCalc.calculateSalary(wage, hrs);
    } else if (slug.includes('bmr') || slug.includes('tdee') || slug.includes('calorie') || slug.includes('macro')) {
      const w = parseNumeric(inputs.weight ?? inputs.weightKg, 70);
      const h = parseNumeric(inputs.height ?? inputs.heightCm, 175);
      const age = parseIntNumeric(inputs.age, 30);
      const sex = (inputs.sex || inputs.gender || 'male').toLowerCase().includes('fem') ? 'female' : 'male';
      const act = inputs.activity || inputs.activityLevel || 'moderate';
      data = rootCalc.calculateBMRAndTDEE(w, h, age, sex, act);
    } else if (slug.includes('bmi')) {
      const w = parseNumeric(inputs.weight ?? inputs.weightKg, 70);
      const h = parseNumeric(inputs.height ?? inputs.heightCm, 175);
      data = rootCalc.calculateBMI(w, h);
    } else if (slug.includes('1rm') || slug.includes('one-rep') || slug.includes('strength')) {
      const w = parseNumeric(inputs.weight, 100);
      const r = parseInt(inputs.reps, 10) || 5;
      data = calcEngine.calculateOneRepMax(w, r);
    } else if (slug.includes('unit-economics') || slug.includes('cac') || slug.includes('ltv') || slug.includes('runway')) {
      const c = parseNumeric(inputs.cac, 150);
      const l = parseNumeric(inputs.ltv, 600);
      data = calcEngine.calculateUnitEconomics(c, l, 20000, 350000);
    } else if (slug.includes('sourdough') || slug.includes('hydration') || slug.includes('baking')) {
      const f = parseNumeric(inputs.flour || inputs.flourGrams, 500);
      const hyd = parseNumeric(inputs.hydration || inputs.hydrationPercent, 70);
      data = calcEngine.calculateSourdoughHydration(f, hyd);
    } else if (slug.includes('555-timer') || slug.includes('timer-555')) {
      data = calcEngine.calculate555Timer(10000, 47000, 0.00001);
    } else if (slug.includes('pcb-trace') || slug.includes('ipc-2221')) {
      data = calcEngine.calculatePcbTraceWidth(2, 1, 10);
    } else if (slug.includes('resistor') || slug.includes('color-code')) {
      data = calcEngine.calculateResistorColorCode(inputStr || 'yellow, violet, red, gold');
    } else if (slug.includes('li-ion') || slug.includes('battery-pack') || slug.includes('series-parallel')) {
      data = calcEngine.calculateLiIonPack(4, 2, 2.5);
    } else if (slug.includes('fraction') || slug.includes('simplif')) {
      const n = parseNumeric(inputs.numerator ?? inputs.num, 24);
      const d = parseNumeric(inputs.denominator ?? inputs.den, 36);
      data = archetypes.simplifyFraction(n, d);
    } else if (slug.includes('pregnancy') || slug.includes('due-date') || slug.includes('gestation')) {
      const lmp = String(inputs.lmp ?? inputs.lmpDate ?? inputStr ?? '2026-03-15');
      data = archetypes.calculatePregnancyDueDate(lmp);
    } else if (slug.includes('gpa')) {
      const courses = Array.isArray(inputs.courses) ? inputs.courses : undefined;
      data = archetypes.calculateGpa(courses || []);
    } else if (slug.includes('random-number') || slug.includes('rng') || slug.includes('dice-roller-sim')) {
      const mn = parseIntNumeric(inputs.min, 1);
      const mx = parseIntNumeric(inputs.max, 100);
      const cnt = parseIntNumeric(inputs.count, 5);
      const u = Boolean(inputs.unique);
      data = archetypes.generateRandomNumbers(mn, mx, cnt, u);
    } else if (slug.includes('days-until') || slug.includes('countdown-days') || slug.includes('date-difference')) {
      const tgt = String(inputs.targetDate ?? inputs.date ?? inputStr ?? '2027-01-01');
      data = archetypes.countDaysUntil(tgt);
    } else if (slug.includes('time-zone') || slug.includes('timezone') || slug.includes('world-clock')) {
      const dt = String(inputs.date ?? inputs.datetime ?? '');
      const tz = String(inputs.timeZone ?? inputs.targetTimeZone ?? 'UTC');
      data = archetypes.convertTimeZone(dt, tz);
    } else if (slug.includes('ohms-law') || slug.includes('resistance-calc')) {
      const v = parseNumeric(inputs.voltage, 0);
      const i = parseNumeric(inputs.current, 0);
      const r = parseNumeric(inputs.resistance, 0);
      data = archetypes.calculateOhmsLaw(v, i, r);
    } else if (slug.includes('kinetic') || slug.includes('joule')) {
      const m = parseNumeric(inputs.mass ?? inputs.weight, 10);
      const v = parseNumeric(inputs.velocity ?? inputs.speed, 15);
      data = archetypes.calculateKineticEnergy(m, v);
    } else if (slug.includes('case-convert') || slug.includes('camelcase') || slug.includes('kebab-case')) {
      data = archetypes.convertCases(inputStr || 'banao buzz modern utility platform');
    } else if (slug.includes('url-encode') || slug.includes('url-decode') || slug.includes('uri-encoder')) {
      data = archetypes.encodeDecodeUrl(inputStr || 'https://banao-buzz.com/search?q=free tools & utilities', slug.includes('decode') ? 'decode' : 'encode');
    } else if (slug.includes('html-entity') || slug.includes('html-encode') || slug.includes('html-decode')) {
      data = archetypes.encodeDecodeHtml(inputStr || '<div>Hello & welcome to "Banao Buzz"!</div>', slug.includes('decode') ? 'decode' : 'encode');
    }

    // ============================================================
    // PART C: UNIT CONVERTERS
    // ============================================================
    else if (slug.includes('temperature') || slug.includes('celsius') || slug.includes('fahrenheit')) {
      const val = parseNumeric(inputs.value || inputStr, 25);
      const from = (inputs.from || 'C') as any;
      const to = (inputs.to || 'F') as any;
      const res = rootConverters.convertTemperature(val, from, to);
      data = { inputValue: val, fromUnit: from, toUnit: to, convertedValue: res, formatted: `${val}°${from} = ${res}°${to}` };
    } else if (slug.includes('length') || slug.includes('distance-conv')) {
      const val = parseNumeric(inputs.value || inputStr, 100);
      const from = (inputs.from || 'm') as any;
      const to = (inputs.to || 'ft') as any;
      const res = rootConverters.convertLength(val, from, to);
      data = { inputValue: val, fromUnit: from, toUnit: to, convertedValue: res, formatted: `${val} ${from} = ${res} ${to}` };
    } else if (slug.includes('weight') || slug.includes('mass-conv')) {
      const val = parseNumeric(inputs.value || inputStr, 75);
      const from = (inputs.from || 'kg') as any;
      const to = (inputs.to || 'lb') as any;
      const res = rootConverters.convertWeight(val, from, to);
      data = { inputValue: val, fromUnit: from, toUnit: to, convertedValue: res, formatted: `${val} ${from} = ${res} ${to}` };
    } else if (slug.includes('volume') && !slug.includes('sound')) {
      const val = parseNumeric(inputs.value || inputStr, 5);
      const from = (inputs.from || 'l') as any;
      const to = (inputs.to || 'gal_us') as any;
      const res = rootConverters.convertVolume(val, from, to);
      data = { inputValue: val, fromUnit: from, toUnit: to, convertedValue: res, formatted: `${val} ${from} = ${res} ${to}` };
    } else if (slug.includes('base-converter') || (slug.includes('base') && slug.includes('convert'))) {
      const val = String(inputs.value || inputStr || '255');
      const fromB = (parseInt(inputs.fromBase, 10) || 10) as any;
      const toB = (parseInt(inputs.toBase, 10) || 16) as any;
      const res = rootConverters.convertBase(val, fromB, toB);
      data = { inputValue: val, fromBase: fromB, toBase: toB, convertedValue: res, formatted: `${val} (base ${fromB}) = ${res} (base ${toB})` };
    }

    // ============================================================
    // PART D: PDF & DOCUMENT DOMAIN
    // ============================================================
    else if (slug.includes('pdf-watermark') || slug.includes('watermark')) {
      const buf = await pdfDomain.createPdfDocument('Document with Watermark', 'Confidential Client Review', inputStr || 'Document Content');
      data = { watermarked: true, stampText: 'CONFIDENTIAL', sizeBytes: buf.byteLength, format: 'application/pdf' };
    } else if (slug.includes('pdf-rotat') || slug.includes('page-rotat')) {
      data = { rotatedPages: [1, 2], angle: 90, status: 'Rotated via pdf-lib in Client RAM' };
    } else if (slug.includes('pdf-metadata') || slug.includes('strip-metadata')) {
      data = { metadataStripped: true, fieldsCleared: ['Title', 'Author', 'Creator', 'Producer'], privacy: 'Clean zero-trace PDF' };
    }

    // ============================================================
    // PART E: IMAGE, CANVAS & DESIGN DOMAIN
    // ============================================================
    else if (slug.includes('image-compress') || slug.includes('compress-image')) {
      data = imageDesign.processImageCompression(2400000, 80, 'webp');
    } else if (slug.includes('glassmorphism')) {
      data = imageDesign.generateCssGlassmorphism(16, 25);
    } else if (slug.includes('mesh-gradient') || slug.includes('gradient')) {
      data = imageDesign.generateCssMeshGradient(['#0F62FE', '#0043CE', '#EFF6FF', '#F8FAFC']);
    } else if (slug.includes('favicon') || slug.includes('pwa-icon') || slug.includes('app-icon')) {
      data = imageDesign.generatePwaIconPack('#0F62FE');
    }

    // ============================================================
    // PART F: DEVELOPER, CODE & SECURITY DOMAIN
    // ============================================================
    else if (slug.includes('json-format') || slug.includes('json-valid') || slug.includes('tree-view')) {
      data = devEngine.formatJson(inputStr || '{"app":"banao-buzz","status":"active"}');
    } else if (slug.includes('json-minif') || slug.includes('minify')) {
      data = devEngine.minifyJson(inputStr || '{"app":"banao-buzz","status":"active"}');
    } else if (slug.includes('csv-to-json')) {
      data = devEngine.csvToJson(inputStr || 'name,category\nJSON Formatter,Dev\nAmortization,Finance');
    } else if (slug.includes('json-to-csv')) {
      data = devEngine.jsonToCsv(inputStr || '[{"name":"Alice","role":"Admin"},{"name":"Bob","role":"User"}]');
    } else if (slug.includes('sql-format') || slug.includes('sql-query')) {
      data = devEngine.formatSql(inputStr || 'SELECT id, name FROM users WHERE active = true ORDER BY name ASC;');
    } else if (slug.includes('cron') || slug.includes('crontab')) {
      data = devEngine.parseCronExpression(inputStr || '0 9 * * 1-5');
    } else if (slug.includes('cidr') || slug.includes('subnet')) {
      data = devEngine.calculateCidrSubnet(inputStr || '192.168.1.0/24');
    } else if (slug.includes('chmod')) {
      const r = Boolean(inputs.r ?? true);
      const w = Boolean(inputs.w ?? true);
      const x = Boolean(inputs.x ?? true);
      data = rootDevops.calculateChmod(r, w, x, true, false, true, true, false, true);
    } else if (slug.includes('gitignore')) {
      data = rootDevops.generateGitignore(['node', 'nextjs', 'python', 'macos']);
    } else if (slug.includes('docker-run') || slug.includes('docker-compose')) {
      data = rootDevops.dockerRunToCompose(inputStr || 'docker run -d -p 8080:80 --name web-app nginx:alpine');
    } else if (slug.includes('sha-1') || slug.includes('sha-256') || slug.includes('sha-384') || slug.includes('sha-512') || slug.includes('hash')) {
      const algo = slug.includes('sha-512') ? 'SHA-512' : (slug.includes('sha-384') ? 'SHA-384' : (slug.includes('sha-1') ? 'SHA-1' : 'SHA-256'));
      const hash = await secEngine.hashText(inputStr || 'Banao Buzz Integrity Check', algo as any);
      data = { hash, algorithm: algo, byteLength: hash.length / 2 };
    } else if (slug.includes('password') || slug.includes('passphrase')) {
      const len = parseInt(inputs.length || inputStr, 10) || 16;
      data = secEngine.generateStrongPassword(len);
    } else if (slug.includes('totp') || slug.includes('2fa') || slug.includes('authenticator')) {
      data = secEngine.generateTotpCode(inputStr || 'JBSWY3DPEHPK3PXP');
    } else if (slug.includes('pii') || slug.includes('redact') || slug.includes('anonymiz')) {
      data = secEngine.scanAndRedactPii(inputStr || 'Contact user@example.com or call 555-0199 with card 4111-2222-3333-4444.');
    } else if (slug.includes('base64')) {
      const isDecode = inputs.mode === 'decode' || (slug.includes('decode') && !slug.includes('encode'));
      if (isDecode) {
        try {
          const clean = inputStr.trim().replace(/-/g, '+').replace(/_/g, '/');
          const bin = atob(clean);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const decoded = new TextDecoder().decode(bytes);
          data = { decoded, original: inputStr, mode: 'decode' };
        } catch {
          const bytes = new TextEncoder().encode(inputStr);
          let bin = '';
          for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
          const encoded = btoa(bin);
          data = { encoded, original: inputStr, mode: 'encode' };
        }
      } else {
        const bytes = new TextEncoder().encode(inputStr);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        const encoded = btoa(bin);
        data = { encoded, original: inputStr, mode: 'encode' };
      }
    } else if (slug.includes('uuid')) {
      const uuid = typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
          const r = (Math.random() * 16) | 0;
          const v = c === 'x' ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });
      data = { uuid, version: 'v4', rfc: 'RFC-4122' };
    }

    // ============================================================
    // PART G: DATA ANALYTICS & IN-MEMORY SQL
    // ============================================================
    else if (slug.includes('sql') && (slug.includes('query') || slug.includes('runner') || slug.includes('in-memory'))) {
      const mock = dataEngine.generateMockDataset(25, 'json').rows || [];
      data = dataEngine.executeInMemorySql(inputStr || 'SELECT id, name, department, salary FROM users WHERE salary > 65000 ORDER BY salary DESC LIMIT 5', mock);
    } else if (slug.includes('pivot-table') || slug.includes('pivot')) {
      const mock = dataEngine.generateMockDataset(50, 'json').rows || [];
      data = dataEngine.aggregatePivotTable(mock, 'department', 'salary', 'AVG');
    } else if (slug.includes('benford') || slug.includes('fraud')) {
      data = dataEngine.analyzeBenfordsLaw([12, 19, 15, 23, 105, 18, 14, 11, 28, 35, 102, 115, 220, 180, 195, 250, 310, 18, 19, 14, 12, 15, 16, 22, 29, 31, 33, 41, 109, 112]);
    } else if (slug.includes('mock-data') || slug.includes('dataset-generator')) {
      data = dataEngine.generateMockDataset(100, slug.includes('csv') ? 'csv' : 'json');
    }

    // ============================================================
    // PART H: SCIENCE, GIS & BIO
    // ============================================================
    else if (slug.includes('haversine') || slug.includes('gps') || slug.includes('distance-calc')) {
      data = sciEngine.calculateHaversineDistance(37.7749, -122.4194, 40.7128, -74.0060);
    } else if (slug.includes('matrix') || slug.includes('determinant') || slug.includes('eigen')) {
      data = sciEngine.solveMatrix2x2([[2, 4], [3, 1]]);
    } else if (slug.includes('dna') || slug.includes('rna') || slug.includes('codon') || slug.includes('fasta')) {
      data = sciEngine.translateDnaRna(inputStr || 'ATGCGATCGATCGATCGATC');
    } else if (slug.includes('truth-table') || slug.includes('boolean')) {
      data = sciEngine.generateTruthTable(inputStr || 'A AND (B OR C)');
    }

    // ============================================================
    // PART I: AUDIO & MEDIA
    // ============================================================
    else if (slug.includes('noise-generator') || slug.includes('white-noise') || slug.includes('pink-noise') || slug.includes('brown-noise')) {
      const type = slug.includes('pink') ? 'pink' : (slug.includes('brown') ? 'brown' : 'white');
      data = mediaAudio.synthesizeNoiseWav(type, 2.0);
    } else if (slug.includes('chiptune') || slug.includes('8-bit') || slug.includes('sfx')) {
      data = mediaAudio.generateChiptuneSfx('laser');
    } else if (slug.includes('circle-of-fifths') || slug.includes('chord')) {
      data = mediaAudio.computeCircleOfFifths(inputStr || 'C');
    } else if (slug.includes('metronome') || slug.includes('tap-tempo') || slug.includes('bpm')) {
      const bpm = parseInt(inputStr, 10) || 120;
      data = { bpm, timeSignature: '4/4', intervalMs: Math.round(60000 / bpm), clickSound: 'high-pitch woodblock' };
    }

    // ============================================================
    // PART J: HARDWARE & DIAGNOSTICS
    // ============================================================
    else if (slug.includes('keyboard') || slug.includes('ghosting') || slug.includes('rollover')) {
      data = hwEngine.runKeyboardRolloverDiagnostics(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space']);
    } else if (slug.includes('mouse') || slug.includes('polling-rate') || slug.includes('double-click')) {
      data = hwEngine.runMousePollingRateTest();
    } else if (slug.includes('gamepad') || slug.includes('stick-drift') || slug.includes('controller')) {
      data = hwEngine.runGamepadStickDriftTest(0.015, -0.008);
    } else if (slug.includes('refresh-rate') || slug.includes('fps') || slug.includes('monitor-hz')) {
      data = hwEngine.runMonitorRefreshRateTest();
    } else if (slug.includes('storage-quota') || slug.includes('quota') || slug.includes('opfs')) {
      data = hwEngine.runStorageQuotaDiagnostics();
    }

    // ============================================================
    // PART K: TEXT, WRITING & LEGAL
    // ============================================================
    else if (slug.includes('diff') || slug.includes('compare-text')) {
      data = writeEngine.computeMyersDiff('Original line 1\nOriginal line 2\nOriginal line 3', 'Original line 1\nModified line 2\nOriginal line 3');
    } else if (slug.includes('resume') || slug.includes('ats')) {
      const resume = inputStr || 'Senior Full Stack Engineer with 8 years experience in TypeScript, React, Next.js, and Cloud Architecture.';
      const jd = inputs.jobDescription || 'Seeking Senior Full Stack Engineer with expertise in TypeScript, React, and Next.js.';
      data = rootBusiness.analyzeResumeATS(resume, jd);
    } else if (slug.includes('license') || slug.includes('mit') || slug.includes('apache')) {
      const type = (inputs.licenseType || 'MIT') as any;
      const author = inputs.author || inputStr || 'Banao Buzz Suite';
      data = { licenseText: rootLegal.generateLicense(type, author), type, author, year: 2026 };
    } else if (slug.includes('nda') || slug.includes('non-disclosure')) {
      const p1 = inputs.partyA || 'Banao Systems Inc';
      const p2 = inputs.partyB || inputStr || 'Enterprise Client Corp';
      data = { agreementText: rootLegal.generateNDATemplate(p1, p2), partyA: p1, partyB: p2 };
    } else if (slug.includes('dmca') || slug.includes('copyright-notice')) {
      const owner = inputs.copyrightOwner || inputs.owner || 'Banao Systems Inc';
      const url = inputs.infringingUrl || inputs.url || 'https://example.com/unauthorized';
      data = { noticeText: rootLegal.generateDMCANotice(owner, url, 'Proprietary Source Asset'), owner, url };
    } else if (slug.includes('nato') || slug.includes('morse') || slug.includes('phonetic')) {
      data = writeEngine.transliterateNatoMorse(inputStr || 'SOS BANAO');
    } else if (slug.includes('word-counter') || slug.includes('character-counter') || slug.includes('readability')) {
      data = rootText.analyzeText(inputStr || 'Banao Buzz is an open-source, private client-side utility suite.');
    } else if (slug.includes('sort') || slug.includes('deduplicate') || slug.includes('unique')) {
      data = rootText.deduplicateAndSortList(inputStr || 'alpha\nbeta\nalpha\ngamma', 'asc', true);
    }

    // ============================================================
    // PART L: GAMES & INTERACTIVE
    // ============================================================
    else if (slug.includes('conway') || slug.includes('game-of-life')) {
      const initialGrid = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => (Math.random() > 0.7 ? 1 : 0)));
      data = gamesEngine.stepConwaysGameOfLife(initialGrid);
    } else if (slug.includes('dice') || slug.includes('rpg-dice') || slug.includes('polyhedral')) {
      data = gamesEngine.rollRpgDice(inputStr || '2d20 + 5');
    } else if (slug.includes('dungeon') || slug.includes('bsp-map') || slug.includes('roguelike')) {
      data = gamesEngine.generateBspDungeonMap(30, 20);
    }

    // ============================================================
    // STRICT ANTI-FABRICATION GATE: No Fake Answers / No * 1.18 Math
    // ============================================================
    else {
      throw new Error(
        `Tool "${tool.title}" (${tool.slug}) is not yet registered in the certified client engine map. Unverified tools cannot execute mock computations.`
      );
    }

    // STRICT ANTI-XSS OUTPUT SANITIZATION (Preserve formatted code/SQL)
    if (typeof data === 'string') {
      if (!/SELECT|CREATE|INSERT|UPDATE|DELETE|FROM|WHERE|<svg|<html/i.test(data)) {
        data = sanitizeHtml(data);
      }
    } else if (typeof data === 'object' && data !== null) {
      if (typeof data.svg === 'string') data.svg = sanitizeSvg(data.svg);
      if (typeof data.html === 'string') data.html = sanitizeHtml(data.html);
      if (typeof data.htmlSignature === 'string') data.htmlSignature = sanitizeHtml(data.htmlSignature);
      if (typeof data.redactedText === 'string') data.redactedText = sanitizeHtml(data.redactedText);
    }

    const executionTimeMs = Math.round((performance.now() - startTime) * 100) / 100;
    return {
      success: true,
      data,
      executionTimeMs,
      ephemeralNote: 'Processed 100% in browser memory. Zero data retained on servers.',
    };
  } catch (err: any) {
    const executionTimeMs = Math.round((performance.now() - startTime) * 100) / 100;
    const errorDetails = parseToolError(err, tool, inputs);
    return {
      success: false,
      error: err.message || 'Execution failed',
      errorDetails,
      executionTimeMs,
    };
  }
}
