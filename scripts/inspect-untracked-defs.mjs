import fs from 'node:fs';

const files = [
  'packages/tool-engines/src/engines/definitions/math-science.ts',
  'packages/tool-engines/src/engines/definitions/home-diy.ts',
  'packages/tool-engines/src/engines/definitions/electronics.ts',
  'packages/tool-engines/src/engines/definitions/web-design.ts',
  'packages/tool-engines/src/engines/definitions/network-security.ts'
];

for (const f of files) {
  const content = fs.readFileSync(f, 'utf8');
  const matches = [...content.matchAll(/export\s+const\s+(\w+)\s*=\s*defineTool\([\s\S]*?id:\s*['"]([^'"]+)['"]/g)];
  console.log(`${f} (${matches.length} tools):`);
  matches.forEach(m => console.log(`  - ${m[1]} -> ${m[2]}`));
}
