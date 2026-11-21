import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const dir = path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.ts') && f !== 'index.ts');

const imports = [];
const allVarNames = [];

for (const f of files) {
  const content = fs.readFileSync(path.join(dir, f), 'utf8');
  const modName = f.replace('.ts', '');
  const exportMatches = Array.from(content.matchAll(/export const ([a-zA-Z0-9_]+)/g)).map(m => m[1]);
  if (exportMatches.length > 0) {
    imports.push(`import {\n  ${exportMatches.join(',\n  ')}\n} from './${modName}';`);
    for (const v of exportMatches) {
      if (v === 'ALL_CONVERTER_TOOLS' || v === 'ALL_PDF_TOOLS' || v === 'EXPANDED_SUITE_D') {
        allVarNames.push(`...${v}`);
      } else {
        allVarNames.push(v);
      }
    }
  }
}

console.log('Total files:', files.length);
console.log('Total exported tool entries:', allVarNames.length);
