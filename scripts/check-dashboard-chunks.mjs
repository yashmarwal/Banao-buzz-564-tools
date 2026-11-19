import http from 'http';

async function testPage(path) {
  console.log(`\nTesting page: ${path}`);
  const res = await fetch(`http://localhost:3000${path}`);
  console.log(`Status: ${res.status}`);
  const html = await res.text();
  const scriptRegex = /<script[^>]+src="([^"]+)"/g;
  let match;
  const scripts = [];
  while ((match = scriptRegex.exec(html)) !== null) {
    scripts.push(match[1]);
  }
  console.log(`Found ${scripts.length} script tags.`);
  for (const src of scripts) {
    const url = src.startsWith('http') ? src : `http://localhost:3000${src}`;
    try {
      const sRes = await fetch(url);
      console.log(`  [${sRes.status}] ${src}`);
    } catch (err) {
      console.error(`  [FAIL] ${src} -> ${err.message}`);
    }
  }
}

async function run() {
  await testPage('/dashboard');
  await testPage('/tool/countdown-timer-with-alarm-presets');
}

run();
