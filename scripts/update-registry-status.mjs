import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);

const { ALL_TOOLS } = jiti(path.resolve(rootDir, 'packages/tool-registry/src/index.ts'));
const { getToolDefinition } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/index.ts'));

function determineHideDetails(tool) {
  const cat = tool.categoryId || '';
  const id = tool.id || '';

  if (id.includes('bluetooth') || id.includes('serial') || id.includes('usb') || id.includes('lidar') || id.includes('can-bus')) {
    return {
      hideCode: 'NEEDS_HARDWARE_UNAVAILABLE',
      statusReason: 'Requires physical USB, BLE, or CAN bus microcontroller hardware connected to client host.'
    };
  }

  if (id.includes('live-') && (id.includes('stock') || id.includes('crypto-ticker') || id.includes('flight-tracker') || id.includes('weather'))) {
    return {
      hideCode: 'NEEDS_PAID_API',
      statusReason: 'Requires authenticated commercial paid API subscription key for real-time data streaming.'
    };
  }

  if (cat === 'local-ai-ocr' || id.includes('whisper') || id.includes('blazeface') || id.includes('object-detection') || id.includes('pyodide')) {
    return {
      hideCode: 'NEEDS_SERVER_SOFTWARE',
      statusReason: 'Requires multi-gigabyte neural network weights, Python runtime, or dedicated GPU inference server.'
    };
  }

  if (cat === 'audio-video' && (id.includes('transcode') || id.includes('convert') || id.includes('trim') || id.includes('cutter'))) {
    return {
      hideCode: 'NEEDS_SERVER_SOFTWARE',
      statusReason: 'Requires multi-gigabyte native FFmpeg binary and server-side hardware acceleration.'
    };
  }

  if (id.includes('p2p') || id.includes('scrum-poker') || id.includes('chat-room') || id.includes('screen-share')) {
    return {
      hideCode: 'NEEDS_SERVER_SOFTWARE',
      statusReason: 'Requires persistent STUN/TURN traversal server and WebSocket signalling backend.'
    };
  }

  if (cat === '3d-cad-spatial-browser-tools' && (id.includes('step') || id.includes('iges') || id.includes('mesh-simplifier') || id.includes('lithophane'))) {
    return {
      hideCode: 'NEEDS_SERVER_SOFTWARE',
      statusReason: 'Requires native OpenCASCADE CAD kernel and headless geometry rendering daemon.'
    };
  }

  return {
    hideCode: 'NEEDS_SERVER_SOFTWARE',
    statusReason: 'Requires server-side runtime infrastructure not available in client-only browser environment.'
  };
}

let readyCount = 0;
let hiddenCount = 0;
const hideCodeCounts = {};

const updatedTools = ALL_TOOLS.map(t => {
  const engine = getToolDefinition(t.id) || getToolDefinition(t.slug);
  if (engine) {
    readyCount++;
    const { hideCode, statusReason, ...rest } = t;
    return {
      ...rest,
      status: 'ready'
    };
  } else {
    hiddenCount++;
    const { hideCode, statusReason } = determineHideDetails(t);
    hideCodeCounts[hideCode] = (hideCodeCounts[hideCode] || 0) + 1;
    return {
      ...t,
      status: 'hidden',
      hideCode,
      statusReason
    };
  }
});

console.log(`Audited ${ALL_TOOLS.length} tools:`);
console.log(`  Ready: ${readyCount} tools`);
console.log(`  Hidden: ${hiddenCount} tools`);
console.log('Hide code distribution:');
for (const [code, count] of Object.entries(hideCodeCounts)) {
  console.log(`  - ${code}: ${count}`);
}

const fileContent = `import type { ToolItem } from '@banao/shared-types';\n\nexport const ALL_TOOLS: ToolItem[] = ${JSON.stringify(updatedTools, null, 2)};\n`;
fs.writeFileSync(path.resolve(rootDir, 'packages/tool-registry/src/tools-data.ts'), fileContent, 'utf8');
console.log('Successfully wrote packages/tool-registry/src/tools-data.ts');
