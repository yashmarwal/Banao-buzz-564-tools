import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { READY_TOOLS, ALL_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));
const { ENGINES, getToolDefinition } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/core/runner-framework.ts'));
jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/index.ts'));

const registeredKeys = Object.keys(ENGINES);
console.log('READY_TOOLS count:', READY_TOOLS.length);
console.log('Unique ENGINES count:', new Set(Object.values(ENGINES)).size);

const readyMissingDef = READY_TOOLS.filter(t => !ENGINES[t.slug] && !ENGINES[t.id]);
console.log('Ready tools missing engines:', readyMissingDef.map(t => t.slug));

const { generateTotpCode } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/engines/security.ts'));
const totpRes = generateTotpCode('12345678901234567890', 30, { timeSec: 59, digits: 8, isAscii: true });
console.log('TOTP RFC 6238 KAT:', totpRes.totpCode, '=== 94287082 ?', totpRes.totpCode === '94287082');








