import fs from 'fs';

const content = fs.readFileSync('packages/tool-registry/src/tools-data.ts', 'utf8');
const idRegex = /"id":\s*"([^"]+)"[\s\S]*?"categoryId":\s*"([^"]+)"[\s\S]*?"title":\s*"([^"]+)"/g;
const allTools = [];
let m;
while ((m = idRegex.exec(content)) !== null) {
  allTools.push({ id: m[1], categoryId: m[2], title: m[3] });
}
console.log('Total tools in registry:', allTools.length);

const registeredIds = new Set();
const checkFiles = [
  'packages/tool-engines/src/engines/definitions/index.ts',
  'packages/tool-engines/src/engines/definitions/developer-tools.ts',
  'packages/tool-engines/src/engines/definitions/extra-image-tools.ts',
  'packages/tool-engines/src/engines/definitions/data-analytics.ts',
  'packages/tool-engines/src/engines/definitions/math-science.ts',
  'packages/tool-engines/src/engines/definitions/home-diy.ts',
  'packages/tool-engines/src/engines/definitions/electronics.ts',
  'packages/tool-engines/src/engines/definitions/web-design.ts',
  'packages/tool-engines/src/engines/definitions/network-security.ts',
  'packages/tool-engines/src/engines/definitions/business-freelance.ts',
  'packages/tool-engines/src/engines/definitions/language-cultural.ts',
  'packages/tool-engines/src/engines/definitions/photo-cinema.ts',
  'packages/tool-engines/src/engines/definitions/creator-social.ts',
  'packages/tool-engines/src/engines/definitions/devops-git.ts',
  'packages/tool-engines/src/engines/definitions/health-fitness.ts',
  'packages/tool-engines/src/engines/definitions/reading-writing.ts',
  'packages/tool-engines/src/engines/definitions/gaming-rpg.ts',
  'packages/tool-engines/src/engines/definitions/music-audio.ts',
  'packages/tool-engines/src/engines/definitions/gis-geo.ts',
  'packages/tool-engines/src/engines/definitions/legal-governance.ts',
  'packages/tool-engines/src/engines/definitions/hardware-cad.ts',
  'packages/tool-engines/src/engines/definitions/expanded-suite-a.ts',
  'packages/tool-engines/src/engines/definitions/expanded-suite-b.ts',
  'packages/tool-engines/src/engines/definitions/expanded-suite-c.ts'
];

for (const file of checkFiles) {
  if (fs.existsSync(file)) {
    const fc = fs.readFileSync(file, 'utf8');
    const idMatches = fc.match(/id:\s*'([a-z0-9\-]+)'/g) || [];
    for (const im of idMatches) {
      const id = im.replace(/id:\s*'/, '').replace(/'/, '');
      registeredIds.add(id);
    }
  }
}

// Also check index.ts CORE_TOOL_DEFINITIONS keys or alias mappings
const indexFc = fs.readFileSync('packages/tool-engines/src/engines/definitions/index.ts', 'utf8');
const keyMatches = indexFc.match(/'([a-z0-9\-]+)':\s*(?:[A-Za-z0-9_]+|CORE_TOOL_DEFINITIONS)/g) || [];
for (const km of keyMatches) {
  const k = km.split(':')[0].replace(/'/g, '').trim();
  registeredIds.add(k);
}

const missing = allTools.filter(t => !registeredIds.has(t.id));
console.log('Registered definition IDs found:', registeredIds.size);
console.log('Missing count in registry:', missing.length);

const byDomain = {};
for (const t of missing) {
  byDomain[t.categoryId] = byDomain[t.categoryId] || [];
  byDomain[t.categoryId].push(t);
}

for (const [dom, list] of Object.entries(byDomain)) {
  console.log(`\n--- ${dom} (${list.length}) ---`);
  list.slice(0, 15).forEach(t => console.log(`  '${t.id}', // ${t.title}`));
}
