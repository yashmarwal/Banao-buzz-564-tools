import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const dir = path.resolve(rootDir, 'packages/tool-engines/src/engines/definitions');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.ts') && f !== 'index.ts');

const imports = [
  `import { registerTools, registerTool, ToolDefinition } from '../../core/runner-framework';`
];

const arrayItems = [];
const namedExports = [];

for (const f of files) {
  const content = fs.readFileSync(path.join(dir, f), 'utf8');
  const modName = f.replace('.ts', '');
  const rawExports = Array.from(content.matchAll(/export const ([a-zA-Z0-9_]+)/g)).map(m => m[1]);
  const exportMatches = rawExports.filter(e => e !== 'ALL_CONVERTER_TOOLS' && e !== 'ALL_PDF_TOOLS');

  if (exportMatches.length > 0) {
    imports.push(`import {\n  ${exportMatches.join(',\n  ')}\n} from './${modName}';`);
    for (const v of exportMatches) {
      if (v === 'EXPANDED_SUITE_D') {
        arrayItems.push(`  ...${v}`);
      } else {
        arrayItems.push(`  ${v}`);
        namedExports.push(v);
      }
    }
  }
}

// Read the existing index.ts aliases block so we don't lose any of the registerTool(...) alias lines
const existingIndex = fs.readFileSync(path.join(dir, 'index.ts'), 'utf8');
const aliasRegex = /registerTool\([a-zA-Z0-9_]+,\s*\[[^\]]+\]\);/g;
const aliasMatches = existingIndex.match(aliasRegex) || [];

const indexSource = `/**
 * Unified Core Tool Definitions Registry Map (Phase 1, 2, 3)
 * Maps every tool ID and slug to its genuine client-side ToolDefinition.
 * Zero substring guessing. All registered tools are 100% computed from real input.
 */

${imports.join('\n\n')}

export const CORE_TOOL_DEFINITIONS: ToolDefinition[] = [
${arrayItems.join(',\n')}
];

// Automatically register all core tools on import
registerTools(CORE_TOOL_DEFINITIONS);

// Register bidirectional aliases to ensure exact match regardless of historical slug
${aliasMatches.join('\n')}

export {
${namedExports.join(',\n')}
};
`;

fs.writeFileSync(path.join(dir, 'index.ts'), indexSource, 'utf8');
console.log('Successfully wrote index.ts with', arrayItems.length, 'entries and', aliasMatches.length, 'aliases.');
