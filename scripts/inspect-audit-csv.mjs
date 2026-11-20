import fs from 'fs';

function parseCSV(text) {
  const lines = [];
  let row = [];
  let inQuotes = false;
  let cur = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (inQuotes && text[i+1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      row.push(cur);
      cur = '';
    } else if ((c === '\r' || c === '\n') && !inQuotes) {
      if (c === '\r' && text[i+1] === '\n') i++;
      row.push(cur);
      cur = '';
      if (row.length > 1) lines.push(row);
      row = [];
    } else {
      cur += c;
    }
  }
  if (cur || row.length) {
    row.push(cur);
    lines.push(row);
  }
  return lines;
}

for (const filepath of ['docs/banao-buzz-564-LAUNCH-SET.csv', 'banao-buzz-564-tool-audit.csv']) {
  if (!fs.existsSync(filepath)) continue;
  console.log(`\n================== ${filepath} ==================`);
  const csv = parseCSV(fs.readFileSync(filepath, 'utf-8'));
  const headers = csv[0].map(h => h.trim());
  console.log('Headers:', headers);

  const bugIdx = headers.findIndex(h => h.toLowerCase().includes('bug') || h.toLowerCase().includes('notes'));
  const slugIdx = headers.findIndex(h => h.toLowerCase().includes('slug') || h.toLowerCase() === 'id');
  const titleIdx = headers.findIndex(h => h.toLowerCase().includes('tool') || h.toLowerCase().includes('title'));
  const statusIdx = headers.findIndex(h => h.toLowerCase().includes('status'));

  console.log(`Indices -> bugIdx: ${bugIdx}, slugIdx: ${slugIdx}, titleIdx: ${titleIdx}, statusIdx: ${statusIdx}`);

  let bugs = [];
  for (let i = 1; i < csv.length; i++) {
    const row = csv[i];
    const bug = row[bugIdx]?.trim();
    if (bug && bug !== '-' && bug !== 'none' && bug !== 'OK' && bug !== 'ok' && bug !== 'Pass') {
      bugs.push({ title: row[titleIdx], slug: row[slugIdx], bug, status: row[statusIdx] });
    }
  }
  console.log(`Total rows with bug/notes: ${bugs.length}`);
  bugs.forEach((b, idx) => {
    console.log(`${idx + 1}. [${b.slug}] (${b.status}): ${b.bug}`);
  });
}
