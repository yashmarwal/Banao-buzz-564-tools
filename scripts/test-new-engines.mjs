import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const jiti = require('../node_modules/.pnpm/jiti@1.21.7/node_modules/jiti')(fileURLToPath(import.meta.url));

const { executeTool } = jiti('../packages/tool-engines/src/runner.ts');
const { ALL_TOOLS, getToolBySlug } = jiti('../packages/tool-registry/src/index.ts');

async function testEngines() {
  console.log('Testing newly built specialized interactive engines...');

  // 1. YouTube Thumbnail Downloader
  const ytTool = getToolBySlug('youtube-thumbnail-downloader') || ALL_TOOLS.find(t => t.id.includes('youtube'));
  console.log('Testing YouTube Tool:', ytTool?.title);
  const ytRes = (await executeTool(ytTool, { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })).data;
  if (!ytRes.thumbnails || !ytRes.videoId) throw new Error('YouTube engine failed: ' + JSON.stringify(ytRes));
  console.log('✓ YouTube Engine PASS: videoId =', ytRes.videoId, 'maxres =', ytRes.thumbnails.maxres);

  // 2. Color Palette Generator
  const colorTool = getToolBySlug('color-palette-generator') || ALL_TOOLS.find(t => t.id.includes('color-palette'));
  console.log('Testing Color Tool:', colorTool?.title);
  const colorRes = (await executeTool(colorTool, { hex: '#0F62FE' })).data;
  if (!colorRes.hex || !colorRes.analogous || !colorRes.complementary) throw new Error('Color palette engine failed: ' + JSON.stringify(colorRes));
  console.log('✓ Color Palette Engine PASS: hex =', colorRes.hex, 'complementary =', colorRes.complementary);

  // 3. Invoice Generator
  const invTool = getToolBySlug('gst-vat-invoice-generator') || ALL_TOOLS.find(t => t.id.includes('invoice'));
  console.log('Testing Invoice Tool:', invTool?.title);
  const invRes = (await executeTool(invTool, {
    sellerName: 'Acme Corp',
    buyerName: 'Beta LLC',
    invoiceNumber: 'INV-TEST-1',
    taxPercent: 18,
    currency: 'INR',
    items: 'Dev Services, 1, 1500'
  })).data;
  if (!invRes || !invRes.invoiceNumber || !invRes.grandTotal) throw new Error('Invoice engine failed: ' + JSON.stringify(invRes));
  console.log('✓ Invoice Engine PASS: invoiceNumber =', invRes.invoiceNumber, 'grandTotal =', invRes.grandTotal);

  // 4. QR Code Generator
  const qrTool = getToolBySlug('qr-code-generator') || ALL_TOOLS.find(t => t.id.includes('qr-code'));
  console.log('Testing QR Code Tool:', qrTool?.title);
  const qrRes = (await executeTool(qrTool, { text: 'https://banao-buzz.com' })).data;
  if (!qrRes.dataUrl || !qrRes.text) throw new Error('QR code engine failed: ' + JSON.stringify(qrRes));
  console.log('✓ QR Code Engine PASS: length =', qrRes.dataUrl.length);

  // 5. Pomodoro Timer
  const pomoTool = getToolBySlug('pomodoro-focus-timer') || ALL_TOOLS.find(t => t.id.includes('pomodoro'));
  console.log('Testing Pomodoro Tool:', pomoTool?.title);
  const pomoRes = (await executeTool(pomoTool, { workDurationMinutes: 25 })).data;
  if (!pomoRes.workDurationSeconds || !pomoRes.cycles) throw new Error('Pomodoro engine failed: ' + JSON.stringify(pomoRes));
  console.log('✓ Pomodoro Timer Engine PASS: workDurationSeconds =', pomoRes.workDurationSeconds);

  // 6. JWT Decoder
  const jwtTool = getToolBySlug('jwt-token-decoder') || ALL_TOOLS.find(t => t.id.includes('jwt'));
  console.log('Testing JWT Tool:', jwtTool?.title);
  const jwtToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
  const jwtRes = (await executeTool(jwtTool, { token: jwtToken })).data;
  if (!jwtRes.header || !jwtRes.payload) throw new Error('JWT engine failed: ' + JSON.stringify(jwtRes));
  console.log('✓ JWT Decoder Engine PASS: alg =', jwtRes.header.alg, 'sub =', jwtRes.payload.sub);

  // 7. Contrast Checker
  const contrastTool = getToolBySlug('color-contrast-checker') || ALL_TOOLS.find(t => t.id.includes('contrast'));
  console.log('Testing Contrast Tool:', contrastTool?.title);
  const contrastRes = (await executeTool(contrastTool, { fg: '#000000', bg: '#ffffff' })).data;
  if (!contrastRes.ratioString || !contrastRes.aaNormal) throw new Error('Contrast engine failed: ' + JSON.stringify(contrastRes));
  console.log('✓ Contrast Engine PASS: ratio =', contrastRes.ratioString);

  // 8. Aspect Ratio Calculator
  // The engine is registered by its own address (it is not in the public catalogue, so it is run directly).
  const { runToolEngine } = jiti('../packages/tool-engines/src/core/runner-framework.ts');
  const ratioRun = await runToolEngine('aspect-ratio-letterbox-pillarbox-calculator', { width: 1920, height: 1080 }, {});
  const ratioRes = ratioRun.success ? ratioRun.rawOutput : { error: ratioRun.error?.message };
  if (!ratioRun.success || ratioRes.ratioString !== '16:9') throw new Error('Aspect ratio engine failed: ' + JSON.stringify(ratioRes));
  console.log('✓ Aspect Ratio Engine PASS: ratio =', ratioRes.ratioString, 'name =', ratioRes.commonName);

  // 9. Email Signature Generator
  const sigTool = getToolBySlug('html-email-signature-generator') || ALL_TOOLS.find(t => t.id.includes('email-signature'));
  console.log('Testing Email Signature Tool:', sigTool?.title);
  const sigRes = (await executeTool(sigTool, { name: 'Sarah Connor', title: 'Security Architect', company: 'Cyberdyne Systems' })).data;
  if (!sigRes.htmlSignature || !sigRes.name) throw new Error('Email signature engine failed: ' + JSON.stringify(sigRes));
  console.log('✓ Email Signature Engine PASS: length =', sigRes.htmlSignature.length);

  // 10. PDF Merger
  const pdfTool = getToolBySlug('pdf-merger') || ALL_TOOLS.find(t => t.id.includes('pdf-merger'));
  console.log('Testing PDF Merger Tool:', pdfTool?.title);
  const pdfRes = (await executeTool(pdfTool, {})).data;
  if (!pdfRes.dataUrl || pdfRes.totalDocuments !== 2 || pdfRes.totalPageCount !== 2) {
    throw new Error('PDF Merger engine failed: ' + JSON.stringify(pdfRes));
  }
  console.log('✓ PDF Merger Engine PASS: merged docs =', pdfRes.totalDocuments, 'pages =', pdfRes.totalPageCount, 'bytes =', pdfRes.totalSizeBytes);

  // 11. Markdown Previewer
  const mdTool = getToolBySlug('markdown-to-html-preview') || ALL_TOOLS.find(t => t.id.includes('markdown'));
  console.log('Testing Markdown Tool:', mdTool?.title);
  const mdRes = (await executeTool(mdTool, { input: '# Architecture\n\n**RAM-only** execution.\n\n- Zero cloud\n- Sub-ms latency' })).data;
  if (!mdRes.html || !mdRes.wordCount) throw new Error('Markdown engine failed: ' + JSON.stringify(mdRes));
  console.log('✓ Markdown Preview Engine PASS: words =', mdRes.wordCount, 'headings =', mdRes.headingCount);

  // 12. Regex Tester
  const regexTool = getToolBySlug('regex-tester') || ALL_TOOLS.find(t => t.id.includes('regex'));
  console.log('Testing Regex Tool:', regexTool?.title);
  const regexRes = (await executeTool(regexTool, {
    pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
    flags: 'g',
    testString: 'Contact us at team@banao-buzz.com and support@company.org'
  })).data;
  if (!regexRes.valid || regexRes.matchCount !== 2) throw new Error('Regex engine failed: ' + JSON.stringify(regexRes));
  console.log('✓ Regex Tester Engine PASS: matchCount =', regexRes.matchCount, 'matches =', regexRes.matches.map(m => m.fullMatch));

  // 13. Unix Timestamp Converter
  const timeTool = getToolBySlug('unix-timestamp') || ALL_TOOLS.find(t => t.id.includes('timestamp') || t.id.includes('epoch'));
  console.log('Testing Timestamp Tool:', timeTool?.title);
  const timeRes = (await executeTool(timeTool, { input: 1774000000 })).data;
  if (!timeRes.iso8601 || !timeRes.unixSeconds) throw new Error('Timestamp engine failed: ' + JSON.stringify(timeRes));
  console.log('✓ Timestamp Converter Engine PASS: iso8601 =', timeRes.iso8601, 'relative =', timeRes.relativeTime);

  // 14. YAML Converter
  const yamlTool = getToolBySlug('json-to-yaml') || ALL_TOOLS.find(t => t.id.includes('yaml'));
  console.log('Testing YAML Tool:', yamlTool?.title);
  const yamlRes = (await executeTool(yamlTool, { input: '{\n  "service": "gateway",\n  "port": 8080\n}' })).data;
  if (!yamlRes.yaml || !yamlRes.lineCount) throw new Error('YAML engine failed: ' + JSON.stringify(yamlRes));
  console.log('✓ YAML Converter Engine PASS: lineCount =', yamlRes.lineCount);

  // 15. Discount & Tip Calculator
  const discTool = getToolBySlug('discount-calculator') || ALL_TOOLS.find(t => t.id.includes('discount') || t.id.includes('tip'));
  console.log('Testing Discount/Tip Tool:', discTool?.title);
  const discRes = (await executeTool(discTool, { originalPrice: 120, discountPercent: 15, taxPercent: 8.5, tipPercent: 18, splitCount: 2 })).data;
  if (!discRes.totalBillFormatted || discRes.discountAmount !== 18) throw new Error('Discount/Tip engine failed: ' + JSON.stringify(discRes));
  console.log('✓ Discount/Tip Engine PASS: total =', discRes.totalBillFormatted, 'savings =', discRes.savingsPercentage, 'perPerson =', discRes.perPersonBillFormatted);

  // 16. Countdown Timer with Alarm Presets
  const timerTool = getToolBySlug('countdown-timer-with-alarm-presets') || ALL_TOOLS.find(t => t.id.includes('countdown-timer'));
  console.log('Testing Countdown Timer Tool:', timerTool?.title);
  const timerRes = (await executeTool(timerTool, { durationMinutes: 5, alarmSound: 'chime', autoLoop: true })).data;
  if (!timerRes.durationSeconds || timerRes.durationSeconds !== 300 || !timerRes.presets) {
    throw new Error('Countdown timer engine failed: ' + JSON.stringify(timerRes));
  }
  console.log('✓ Countdown Timer Engine PASS: durationSeconds =', timerRes.durationSeconds, 'presets =', timerRes.presets.length, 'alarm =', timerRes.alarmSound);

  console.log('\n=========================================');
  console.log('ALL 16 SPECIALIZED ENGINES PASSED 100%!');
  console.log('=========================================');
}

testEngines().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
