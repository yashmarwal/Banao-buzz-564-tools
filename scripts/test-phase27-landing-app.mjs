/**
 * Phase 27: the Landing Page on the app side: the screen's rules agree with the database's, the contact form builds
 * exactly the message and links it promises, subdomains are read correctly, pictures are sized.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createDb } from './lib/pg-harness.mjs';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const lib = (name) => jiti(path.resolve(rootDir, `apps/web/lib/cloud/${name}.ts`));

let h;
before(async () => { h = await createDb(); });
after(async () => { await h.close(); });

describe('Phase 27 — landing page rules agree with the database', () => {
  const { RESERVED_SLUGS, checkLandingDraft, slugProblem, normalizeWhatsapp, slugFromHost } = lib('landing-rules');
  const draft = (over = {}) => ({ slug: 'my-shop', name: 'My Shop', tagline: 'Hi', description: 'Text', email: 'a@b.co', whatsapp: '', ...over });

  it('the reserved names are exactly the database list', async () => {
    const rows = await h.sql('select unnest(cloud.reserved_slugs()) as s');
    assert.deepEqual([...RESERVED_SLUGS].sort(), rows.map((r) => r.s).sort());
  });

  it('every draft page is accepted or refused by the screen exactly as the database does', async () => {
    const u = await h.user('landing-parity');
    const slugs = ['my-shop', 'ab', 'a'.repeat(30), 'a'.repeat(31), '-bad', 'bad-', 'has space', 'UPPER', 'www', 'studio', 'x-y-z', '', 'ünï'];
    const drafts = [
      ...slugs.map((slug) => draft({ slug })),
      draft({ name: '' }), draft({ name: 'n'.repeat(60) }), draft({ name: 'n'.repeat(61) }),
      draft({ tagline: 't'.repeat(100) }), draft({ tagline: 't'.repeat(101) }),
      draft({ description: 'd'.repeat(600) }), draft({ description: 'd'.repeat(601) }),
      draft({ email: '', whatsapp: '' }), draft({ email: 'nope' }), draft({ email: 'a@b' }), draft({ email: 'a b@c.co' }),
      draft({ email: '', whatsapp: '919876543210' }), draft({ email: '', whatsapp: '+91 98765-43210' }), draft({ email: '', whatsapp: '12345' }),
      draft({ email: '', whatsapp: '0123456789' }), draft({ email: '', whatsapp: 'abcd' }), draft({ email: 'ok@ok.co', whatsapp: '999' })
    ];
    for (const d of drafts) {
      await h.sql('delete from cloud_landings where owner = $1', [u]);
      const screen = checkLandingDraft(d) === null;
      let database = true;
      try { await h.rpc(u, 'save_landing', { p: d }); } catch { database = false; }
      assert.equal(screen, database, `${JSON.stringify(d).slice(0, 110)}: screen ${screen}, database ${database}`);
    }
  });

  it('digits-only normalisation drops spaces, dashes, brackets and plus', () => {
    assert.equal(normalizeWhatsapp('+91 (98765) 432-10'), '919876543210');
  });

  it('finds the page for a subdomain, and only for a subdomain', () => {
    const roots = ['banaobuzz.in', 'localhost'];
    assert.equal(slugFromHost('shop.banaobuzz.in', roots), 'shop');
    assert.equal(slugFromHost('Shop.BanaoBuzz.in:443', roots), 'shop');
    assert.equal(slugFromHost('my-shop.localhost:3300', roots), 'my-shop');
    for (const host of ['banaobuzz.in', 'www.banaobuzz.in', 'app.banaobuzz.in', 'a.b.banaobuzz.in', 'localhost:3300', 'evil.example.com', 'shop.banaobuzz.in.evil.com', 'xbanaobuzz.in', '', null, undefined]) {
      assert.equal(slugFromHost(host, roots), null, String(host));
    }
    assert.equal(slugFromHost('shop.banaobuzz.in', [undefined, null]), null);
    assert.equal(slugProblem('shop'), null);
  });
});

describe('Phase 27 — the contact form builds exactly the message and links it promises', () => {
  const { enquiryText, enquirySubject, whatsappUrl, mailtoUrl, mailtoTooLong, checkEnquiry, ENQUIRY_LIMITS } = lib('contact');
  const e = { pageName: "Asha's Bakery", name: 'Ravi Kumar', contact: 'ravi@example.com', message: 'Do you take orders for Sunday?\nAround 20 people.' };

  it('writes the same structured lines for WhatsApp and email', () => {
    assert.equal(enquiryText(e), [
      'New enquiry from your page "Asha\'s Bakery"', '', 'Name: Ravi Kumar', 'Contact: ravi@example.com', 'Message:',
      'Do you take orders for Sunday?', 'Around 20 people.'
    ].join('\n'));
    assert.equal(enquirySubject(e), "Enquiry from Ravi Kumar via Asha's Bakery");
  });

  it('shows a dash when no contact detail was given, and tidies line endings and spaces', () => {
    assert.match(enquiryText({ ...e, contact: '   ' }), /\nContact: -\n/);
    assert.equal(enquiryText({ ...e, message: '  hi\r\nthere  ' }).split('Message:\n')[1], 'hi\nthere');
  });

  it('builds a wa.me link to the owner number carrying the whole message, safely encoded', () => {
    const text = enquiryText({ ...e, message: 'Tom & Jerry? 50% off #1 = yes\nनमस्ते 🙂' });
    const url = whatsappUrl('+91 98765-43210', text);
    assert.ok(url.startsWith('https://wa.me/919876543210?text='));
    assert.equal(decodeURIComponent(url.split('?text=')[1]), text);
    assert.ok(!/[&# ]/.test(url.split('?text=')[1]), 'nothing unencoded can break the link');
  });

  it('builds a mailto link to the owner email with a subject and the same body', () => {
    const url = mailtoUrl('hello@asha.example', enquirySubject(e), enquiryText(e));
    assert.ok(url.startsWith('mailto:hello@asha.example?subject='));
    const params = new URLSearchParams(url.split('?')[1]);
    assert.equal(params.get('subject'), enquirySubject(e));
    assert.equal(params.get('body'), enquiryText(e));
  });

  it('warns when a link is long enough that some email apps would cut it', () => {
    assert.equal(mailtoTooLong(mailtoUrl('a@b.co', 'subject', 'नमस्ते '.repeat(120))), true);
    assert.equal(mailtoTooLong(mailtoUrl('a@b.co', enquirySubject(e), enquiryText(e))), false);
  });

  it('needs a name and a message, keeps within limits, and lets the contact detail be left out', () => {
    assert.equal(checkEnquiry({ name: 'R', contact: '', message: 'Hi' }), null);
    assert.match(checkEnquiry({ name: ' ', contact: '', message: 'Hi' }), /name/i);
    assert.match(checkEnquiry({ name: 'R', contact: '', message: '  ' }), /message/i);
    assert.match(checkEnquiry({ name: 'R'.repeat(ENQUIRY_LIMITS.name + 1), contact: '', message: 'Hi' }), /name/i);
    assert.match(checkEnquiry({ name: 'R', contact: 'c'.repeat(ENQUIRY_LIMITS.contact + 1), message: 'Hi' }), /contact/i);
    assert.match(checkEnquiry({ name: 'R', contact: '', message: 'm'.repeat(ENQUIRY_LIMITS.message + 1) }), /message/i);
    assert.equal(checkEnquiry({ name: 'R', contact: '', message: 'm'.repeat(ENQUIRY_LIMITS.message) }), null);
  });
});

describe('Phase 27 — picture sizing', () => {
  const { fitWithin } = lib('image-fit');
  it('shrinks to fit, keeps the shape, and never enlarges', () => {
    assert.deepEqual(fitWithin(4000, 2000, 1000), { width: 1000, height: 500 });
    assert.deepEqual(fitWithin(2000, 4000, 1000), { width: 500, height: 1000 });
    assert.deepEqual(fitWithin(800, 600, 1000), { width: 800, height: 600 });
    assert.deepEqual(fitWithin(5000, 1, 1000), { width: 1000, height: 1 });
    assert.deepEqual(fitWithin(0, 0, 1000), { width: 1, height: 1 });
  });
});

describe('Phase 27 — addresses: xyz.banao-buzz.com', () => {
  const { slugProblem, slugFromHost } = lib('landing-rules');
  const { landingAddresses, rootDomainFor } = lib('landing-url');

  it('a page lives at <name>.banao-buzz.com, and the old /s/<name> way in still works', () => {
    const a = landingAddresses('asha-bakery', { origin: 'https://banao-buzz.com', rootDomain: 'banao-buzz.com' });
    assert.equal(a.subdomain, 'https://asha-bakery.banao-buzz.com');
    assert.equal(a.primary, 'https://asha-bakery.banao-buzz.com');
    assert.equal(a.path, 'https://banao-buzz.com/s/asha-bakery');
  });

  it('while trying it on a computer or a test copy (not on banao-buzz.com), the /s/ address is the main one', () => {
    for (const origin of ['http://localhost:3400', 'http://127.0.0.1:3300', 'https://my-branch.vercel.app']) {
      const a = landingAddresses('shop', { origin, rootDomain: 'banao-buzz.com' });
      assert.equal(a.subdomain, null, origin);
      assert.equal(a.primary, `${origin}/s/shop`);
    }
  });

  it('from a visit through www or through a page\'s own address, the main address is still the page\'s subdomain', () => {
    for (const origin of ['https://www.banao-buzz.com', 'https://other.banao-buzz.com']) {
      assert.equal(landingAddresses('shop', { origin, rootDomain: 'banao-buzz.com' }).primary, 'https://shop.banao-buzz.com');
    }
  });

  it('the root domain is the one that was set, else the site address\'s own domain, and none on localhost', () => {
    assert.equal(rootDomainFor({ explicit: 'example.in', siteUrl: 'https://banao-buzz.com' }), 'example.in');
    assert.equal(rootDomainFor({ explicit: undefined, siteUrl: 'https://banao-buzz.com' }), 'banao-buzz.com');
    assert.equal(rootDomainFor({ explicit: undefined, siteUrl: 'http://localhost:3400' }), null);
    assert.equal(rootDomainFor({ explicit: '', siteUrl: 'https://www.banao-buzz.com/' }), 'banao-buzz.com');
  });

  it('a request for xyz.banao-buzz.com is read as the page "xyz"; the site itself, www and our own names are not pages', () => {
    const roots = ['banao-buzz.com', 'localhost'];
    assert.equal(slugFromHost('asha-bakery.banao-buzz.com', roots), 'asha-bakery');
    assert.equal(slugFromHost('ASHA-Bakery.Banao-Buzz.com:443', roots), 'asha-bakery');
    for (const host of ['banao-buzz.com', 'www.banao-buzz.com', 'app.banao-buzz.com', 'banao-buzz.banao-buzz.com', 'phaseline.banao-buzz.com', 'a.b.banao-buzz.com', 'evilbanao-buzz.com', 'banao-buzz.com.evil.example']) {
      assert.equal(slugFromHost(host, roots), null, host);
    }
  });

  it('the screen refuses our own names the same way the database does', () => {
    for (const s of ['banao-buzz', 'phaseline', 'banao-sweets', 'my-banao', 'phaseline-labs']) assert.equal(slugProblem(s), 'reserved', s);
    for (const s of ['banana-shop', 'buzzfeed-fan', 'phase-line']) assert.equal(slugProblem(s), null, s);
  });

  it('the middleware reads the root domain from the same place as everything else (default banao-buzz.com)', async () => {
    const fs = await import('node:fs');
    const mw = fs.readFileSync(path.resolve(rootDir, 'apps/web/middleware.ts'), 'utf8');
    assert.match(mw, /ROOT_DOMAIN/);
    assert.ok(!/banaobuzz\.in/.test(mw));
  });
});

describe('Phase 27 — a landing address shows only the landing page', () => {
  const { subdomainAction } = lib('landing-rules');
  const roots = ['banao-buzz.com', 'localhost'];

  it('the front page of a live-looking name is the landing page; every other page sends people to the main site', () => {
    assert.deepEqual(subdomainAction('asha-bakery.banao-buzz.com', '/', roots), { kind: 'rewrite', slug: 'asha-bakery' });
    for (const p of ['/studio', '/tool/pdf-merger', '/share/landing', '/s/asha-bakery', '/api/health', '/account']) {
      assert.deepEqual(subdomainAction('asha-bakery.banao-buzz.com', p, roots), { kind: 'redirect', root: 'banao-buzz.com' }, p);
    }
  });

  it('names that can never be pages, and deeper names, also go to the main site instead of showing the app', () => {
    for (const host of ['app.banao-buzz.com', 'banao-sweets.banao-buzz.com', 'a.b.banao-buzz.com']) {
      assert.deepEqual(subdomainAction(host, '/', roots), { kind: 'redirect', root: 'banao-buzz.com' }, host);
      assert.deepEqual(subdomainAction(host, '/studio', roots), { kind: 'redirect', root: 'banao-buzz.com' }, host);
    }
  });

  it('the main site, www and look-alike hosts are left alone', () => {
    for (const host of ['banao-buzz.com', 'www.banao-buzz.com', 'evilbanao-buzz.com', 'banao-buzz.com.evil.example', 'my-app.vercel.app', null]) {
      for (const p of ['/', '/studio']) assert.deepEqual(subdomainAction(host, p, roots), { kind: 'none' }, `${host} ${p}`);
    }
  });

  it('trying it on a computer works the same way (shop.localhost:3300)', () => {
    assert.deepEqual(subdomainAction('shop.localhost:3300', '/', roots), { kind: 'rewrite', slug: 'shop' });
    assert.deepEqual(subdomainAction('shop.localhost:3300', '/studio', roots), { kind: 'redirect', root: 'localhost' });
  });

  it('the middleware keeps page files (pictures, fonts, scripts, robots) out of the redirect so the landing page can load', async () => {
    const fs = await import('node:fs');
    const mw = fs.readFileSync(path.resolve(rootDir, 'apps/web/middleware.ts'), 'utf8');
    // the value the program really gets (a backslash in a quoted string means something), not the raw text of the file
    const literal = /matcher:\s*\[('(?:[^'\\]|\\.)*')\]/.exec(mw)?.[1];
    assert.ok(literal, 'a matcher is declared');
    const source = new Function(`return ${literal}`)();
    assert.ok(source, 'a matcher is declared');
    const inner = /^\/\((.*)\)$/.exec(source)?.[1];
    assert.ok(inner, 'matcher is "everything except ..."');
    const re = new RegExp(`^/(${inner})$`);
    for (const p of ['/', '/studio', '/tool/pdf-merger', '/s/x', '/api/health']) assert.ok(re.test(p), `${p} should go through the middleware`);
    for (const p of ['/_next/static/chunks/a.js', '/fonts/nunito-400.woff2', '/brand/mark.svg', '/robots.txt', '/sitemap.xml', '/sw.js', '/icon.svg', '/manifest.json']) assert.ok(!re.test(p), `${p} must not be redirected`);
  });
});
