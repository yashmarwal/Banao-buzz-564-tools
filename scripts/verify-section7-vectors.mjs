import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { 
  calculateMortgage,
  calculateLoan,
  calculateCompoundGrowth,
  calculateBMI,
  calculatePercentage,
  convertTemperature,
  convertLength,
  convertVolume,
  hashText,
  generateTotpCode,
  haversineDistance
} = jiti(path.resolve(rootDir, 'packages/tool-engines/src/index.ts'));

const loanRes = calculateLoan(25000, 7.5, 60);
console.log('Loan 25k @ 7.5% 60m:', loanRes);

const emiRes = calculateLoan(1000000, 9.0, 60);
console.log('EMI 10L @ 9% 60m:', emiRes);

const { runToolEngine } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts'));
jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

const qrRes = await runToolEngine('qr-code-generator', { text: 'https://banao-buzz.com' });
console.log('QR Code resultView:', qrRes.success, qrRes.resultView);




