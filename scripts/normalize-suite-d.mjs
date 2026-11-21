import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const filePath = path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions/expanded-suite-d.ts');

let content = fs.readFileSync(filePath, 'utf8');

// Replace parameters: [ with inputs: [
content = content.replace(/\bparameters:\s*\[/g, 'inputs: [');

// Replace execute: (inputs) with run(inputs)
content = content.replace(/\bexecute:\s*\((inputs[a-zA-Z0-9_]*)\)\s*=>/g, 'async run($1)');

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully normalized expanded-suite-d.ts to inputs/run.');
