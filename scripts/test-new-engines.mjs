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
  const invTool = getToolBySlug('invoice-generator') || ALL_TOOLS.find(t => t.id.includes('invoice'));
  console.log('Testing Invoice Tool:', invTool?.title);
  const invRes = (await executeTool(invTool, {
    seller: { name: 'Acme Corp' },
    buyer: { name: 'Beta LLC' },
    items: [{ description: 'Dev Services', quantity: 1, unitPrice: 1500 }]
  })).data;
  if (!invRes.invoiceNumber || !invRes.total) throw new Error('Invoice engine failed: ' + JSON.stringify(invRes));
  console.log('✓ Invoice Engine PASS: invoiceNumber =', invRes.invoiceNumber, 'total =', invRes.total);

  // 4. QR Code Generator
  const qrTool = getToolBySlug('qr-code-generator') || ALL_TOOLS.find(t => t.id.includes('qr-code'));
  console.log('Testing QR Code Tool:', qrTool?.title);
  const qrRes = (await executeTool(qrTool, { text: 'https://banaobuzz.com' })).data;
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
  if (!contrastRes.ratioString || !contrastRes.normalTextAA) throw new Error('Contrast engine failed: ' + JSON.stringify(contrastRes));
  console.log('✓ Contrast Engine PASS: ratio =', contrastRes.ratioString);

  // 8. Aspect Ratio Calculator
  const ratioTool = getToolBySlug('aspect-ratio-calculator') || ALL_TOOLS.find(t => t.id.includes('aspect-ratio'));
  console.log('Testing Aspect Ratio Tool:', ratioTool?.title);
  const ratioRes = (await executeTool(ratioTool, { width: 1920, height: 1080 })).data;
  if (ratioRes.ratioString !== '16:9') throw new Error('Aspect ratio engine failed: ' + JSON.stringify(ratioRes));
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

  console.log('\n=========================================');
  console.log('ALL 10 SPECIALIZED ENGINES PASSED 100%!');
  console.log('=========================================');
}

testEngines().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
