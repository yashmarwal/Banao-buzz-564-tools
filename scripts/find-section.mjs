import fs from 'fs';
import readline from 'readline';

async function printSection5() {
  const fileStream = fs.createReadStream('C:/Users/yash/.gemini/antigravity/brain/39e6c8e0-446b-45e2-b645-847742963f8a/.system_generated/logs/transcript_full.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  for await (const line of rl) {
    if (line.includes('MASTER PROMPT — Make Banao Buzz 564 Real')) {
      const obj = JSON.parse(line);
      const text = obj.content;
      const idx5 = text.indexOf('## 5. SPECIFIC REAL IMPLEMENTATIONS REQUIRED');
      const idx6 = text.indexOf('## 6. UX COPY RULES FOR RESULTS');
      console.log(text.slice(idx5, idx6));
      break;
    }
  }
}

printSection5();
