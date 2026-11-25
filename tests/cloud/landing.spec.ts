import { test, expect, type Page } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { person } from './helpers';
import { callAs, sql } from './backend';

/** The landing page, end to end: the owner builds it, a signed-out visitor uses it, against the real database rules. */
const unique = () => `shop-${randomBytes(3).toString('hex')}`;

interface Details { slug: string; name: string; tagline?: string; description?: string; email?: string; whatsapp?: string }

async function fillAndSave(page: Page, d: Details, button = 'Create my page') {
  await page.getByLabel('Web address').fill(d.slug);
  await page.getByLabel('Business name').fill(d.name);
  await page.getByLabel('Tagline (optional)').fill(d.tagline ?? '');
  await page.getByLabel('About your business (optional)').fill(d.description ?? '');
  await page.getByLabel('Email address').fill(d.email ?? '');
  await page.getByLabel('WhatsApp number').fill(d.whatsapp ?? '');
  await page.getByRole('button', { name: button }).click();
}

async function makePage(page: Page, over: Partial<Details> = {}): Promise<Details> {
  const d = { slug: unique(), name: "Asha's Bakery", tagline: 'Fresh every morning', description: 'Breads and cakes.\nOrder a day ahead.', email: 'hello@asha.example', whatsapp: '919876543210', ...over };
  await page.goto('/share/landing');
  await fillAndSave(page, d);
  await expect(page.getByRole('heading', { name: 'Your page is live' })).toBeVisible();
  return d;
}

test.describe('landing page: the owner', () => {
  test('makes a page, sees it is live, and the address check says it is free', async ({ browser }) => {
    const owner = await person(browser, 'owner');
    await owner.page.goto('/share/landing');
    const slug = unique();
    await owner.page.getByLabel('Web address').fill(slug);
    await expect(owner.page.getByText('That address is available.')).toBeVisible();
    await owner.page.getByLabel('Web address').fill('');
    const d = await makePage(owner.page, { slug });
    await expect(owner.page.getByLabel('Link to share').first()).toHaveValue(new RegExp(`/s/${d.slug}$`));
    await expect(owner.page.getByRole('button', { name: 'Save changes' })).toBeVisible(); // now it edits, it does not make another
    await owner.context.close();
  });

  test('says what to fix: address rules, a taken address, a missing contact', async ({ browser }) => {
    const owner = await person(browser, 'owner');
    const other = await person(browser, 'other');
    const taken = (await makePage(other.page)).slug;

    await owner.page.goto('/share/landing');
    await owner.page.getByLabel('Web address').fill('www');
    await expect(owner.page.getByText('That address is used by the site itself.')).toBeVisible();
    await owner.page.getByLabel('Web address').fill('ab');
    await expect(owner.page.getByText(/Use 3 to 30 letters, numbers or dashes/)).toBeVisible();
    await owner.page.getByLabel('Web address').fill(taken);
    await expect(owner.page.getByText('Someone else already has that address.')).toBeVisible();

    // saving with the taken address is refused by the database too, and the person is told in words
    await fillAndSave(owner.page, { slug: taken, name: 'Copycat', email: 'c@c.example' });
    await expect(owner.page.getByRole('alert').getByText('That address is taken')).toBeVisible();

    await fillAndSave(owner.page, { slug: unique(), name: 'No contact' });
    await expect(owner.page.getByRole('alert').filter({ hasText: 'Add an email address or a WhatsApp number' })).toBeVisible();
    await fillAndSave(owner.page, { slug: unique(), name: 'Bad number', whatsapp: '12345' });
    await expect(owner.page.getByRole('alert').filter({ hasText: 'country code first' })).toBeVisible();
    await owner.context.close(); await other.context.close();
  });

  test('a big photo is shrunk on the device to a small picture the database accepts', async ({ browser }) => {
    const owner = await person(browser, 'owner');
    await owner.page.goto('/share/landing');
    const big = Buffer.from(await owner.page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 3000; c.height = 2000;
      const x = c.getContext('2d')!; const img = x.createImageData(3000, 2000);
      crypto.getRandomValues(img.data.subarray(0, 65536)); // noise is hard to compress
      for (let i = 0; i < img.data.length; i += 4) { img.data[i] = (i / 4) % 256; img.data[i + 1] = ((i / 4) >> 8) % 256; img.data[i + 2] = 120; img.data[i + 3] = 255; }
      x.putImageData(img, 0, 0);
      return c.toDataURL('image/png').split(',')[1];
    }), 'base64');
    expect(big.length).toBeGreaterThan(200_000); // a truly big original

    await owner.page.getByLabel('Picture file').setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: big });
    await expect(owner.page.getByAltText('Your page picture')).toBeVisible();
    const d = { slug: unique(), name: 'With picture', email: 'p@p.example' };
    await fillAndSave(owner.page, d);
    await expect(owner.page.getByRole('heading', { name: 'Your page is live' })).toBeVisible();

    const [{ image }] = await sql('select image from cloud_landings where slug = $1', [d.slug]);
    expect(image).toMatch(/^data:image\/(webp|jpeg);base64,/);
    expect(image.length).toBeLessThanOrEqual(200_000);

    const visitor = await person(browser, 'visitor', { signedIn: false });
    await visitor.page.goto(`/s/${d.slug}`);
    const shown = visitor.page.getByRole('img', { name: 'With picture' });
    await expect(shown).toBeVisible();
    const natural = await shown.evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight]);
    expect(Math.max(...natural)).toBeLessThanOrEqual(1000);
    expect(natural[0] / natural[1]).toBeCloseTo(1.5, 1); // the shape is kept
    await owner.context.close(); await visitor.context.close();
  });

  test('a file that is not a picture is refused with a clear message and nothing is saved', async ({ browser }) => {
    const owner = await person(browser, 'owner');
    await owner.page.goto('/share/landing');
    await owner.page.getByLabel('Picture file').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not a picture') });
    await expect(owner.page.getByRole('alert').getByText(/picture could not be used/i)).toBeVisible();
    await expect(owner.page.getByAltText('Your page picture')).toHaveCount(0);
    await owner.context.close();
  });

  test('hide, show and delete: each does exactly what it says', async ({ browser }) => {
    const owner = await person(browser, 'owner');
    const visitor = await person(browser, 'visitor', { signedIn: false });
    const d = await makePage(owner.page);

    await visitor.page.goto(`/s/${d.slug}`);
    await expect(visitor.page.getByRole('heading', { name: d.name })).toBeVisible();

    await owner.page.getByRole('button', { name: 'Hide my page' }).click();
    await expect(owner.page.getByRole('heading', { name: 'Your page is hidden' })).toBeVisible();
    const hidden = await visitor.page.goto(`/s/${d.slug}`);
    expect(hidden?.status()).toBe(404);
    await expect(owner.page.getByLabel('Business name')).toHaveValue(d.name); // hiding keeps what was written

    await owner.page.getByRole('button', { name: 'Show my page' }).click();
    await expect(owner.page.getByRole('heading', { name: 'Your page is live' })).toBeVisible();
    expect((await visitor.page.goto(`/s/${d.slug}`))?.status()).toBe(200);

    await owner.page.getByRole('button', { name: 'Delete my page' }).click();
    await owner.page.getByRole('button', { name: 'Keep it' }).click();
    expect((await sql('select count(*)::int as n from cloud_landings where slug = $1', [d.slug]))[0].n).toBe(1); // asking is not deleting
    await owner.page.getByRole('button', { name: 'Delete my page' }).click();
    await owner.page.getByRole('button', { name: 'Yes, delete it' }).click();
    await expect(owner.page.getByRole('button', { name: 'Create my page' })).toBeVisible();
    expect((await sql('select count(*)::int as n from cloud_landings where slug = $1', [d.slug]))[0].n).toBe(0);
    expect((await visitor.page.goto(`/s/${d.slug}`))?.status()).toBe(404);
    await owner.context.close(); await visitor.context.close();
  });
});

test.describe('landing page: the visitor', () => {
  test('a signed-out visitor sees the page as finished HTML, with a proper title and description for search engines', async ({ browser, request }) => {
    const owner = await person(browser, 'owner');
    const d = await makePage(owner.page);
    const res = await request.get(`/s/${d.slug}`); // no browser, no scripts: what a search engine gets
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toContain('<title>Asha&#x27;s Bakery — Fresh every morning</title>');
    expect(html).toMatch(/<meta name="description" content="Breads and cakes\. Order a day ahead\."/);
    expect(html).toContain('Fresh every morning');
    expect(html).not.toMatch(/noindex/);

    const visitor = await person(browser, 'visitor', { signedIn: false });
    await visitor.page.goto(`/s/${d.slug}`);
    await expect(visitor.page.getByRole('heading', { name: "Asha's Bakery" })).toBeVisible();
    await expect(visitor.page.getByText('Order a day ahead.')).toBeVisible();
    await expect(visitor.page.getByText('Breads and cakes.')).toBeVisible(); // line breaks are kept
    await expect(visitor.page.getByRole('link', { name: 'Make your own page' })).toBeVisible();
    await owner.context.close(); await visitor.context.close();
  });

  test('the contact buttons open WhatsApp and email with the exact structured message, and nothing is stored', async ({ browser }) => {
    const owner = await person(browser, 'owner');
    const d = await makePage(owner.page, { name: 'Tom & Jerry\'s #1' });
    const visitor = await person(browser, 'visitor', { signedIn: false });
    await visitor.context.route('https://wa.me/**', (route) => route.fulfill({ status: 200, body: 'wa.me stand-in' }));
    await visitor.page.goto(`/s/${d.slug}`);

    await visitor.page.getByLabel('Your name').fill('Ravi Kumar');
    await visitor.page.getByLabel('Your phone or email (optional)').fill('ravi@example.com');
    await visitor.page.getByLabel('Your message').fill('Do you take orders for Sunday?\nAround 20 people.');

    const expected = ['New enquiry from your page "Tom & Jerry\'s #1"', '', 'Name: Ravi Kumar', 'Contact: ravi@example.com', 'Message:', 'Do you take orders for Sunday?', 'Around 20 people.'].join('\n');
    const wa = visitor.page.getByRole('link', { name: 'Send on WhatsApp' });
    expect(await wa.getAttribute('href')).toBe(`https://wa.me/919876543210?text=${encodeURIComponent(expected)}`);
    const mail = visitor.page.getByRole('link', { name: 'Send by email' });
    const href = (await mail.getAttribute('href'))!;
    expect(href.startsWith('mailto:hello@asha.example?subject=')).toBe(true);
    const params = new URLSearchParams(href.split('?')[1]);
    expect(params.get('subject')).toBe("Enquiry from Ravi Kumar via Tom & Jerry's #1");
    expect(params.get('body')).toBe(expected);

    // tapping WhatsApp really opens it, in a new tab, safely
    const [popup] = await Promise.all([visitor.context.waitForEvent('page'), wa.click()]);
    const opened = new URL(popup.url()); // the browser may write an apostrophe as %27; the text it carries is what matters
    expect(opened.origin + opened.pathname).toBe('https://wa.me/919876543210');
    expect(opened.searchParams.get('text')).toBe(expected);
    expect(await wa.getAttribute('rel')).toContain('noopener');

    // nothing about the visitor reached our database (no table holds an enquiry at all)
    const tables = await sql("select table_name from information_schema.tables where table_schema = 'public' and table_name like 'cloud_%'");
    expect(tables.map((t) => t.table_name).sort()).not.toContain('cloud_enquiries');
    await owner.context.close(); await visitor.context.close();
  });

  test('an incomplete message does not open anything, and says what is missing', async ({ browser }) => {
    const owner = await person(browser, 'owner');
    const d = await makePage(owner.page);
    const visitor = await person(browser, 'visitor', { signedIn: false });
    let opened = 0;
    visitor.context.on('page', () => { opened++; });
    await visitor.page.goto(`/s/${d.slug}`);

    await visitor.page.getByRole('link', { name: 'Send on WhatsApp' }).click();
    await expect(visitor.page.getByRole('alert').filter({ hasText: 'Please tell them your name.' })).toBeVisible();
    await visitor.page.getByLabel('Your name').fill('Ravi');
    await visitor.page.getByRole('link', { name: 'Send on WhatsApp' }).click();
    await expect(visitor.page.getByRole('alert').filter({ hasText: 'Please write your message.' })).toBeVisible();
    expect(opened).toBe(0); // nothing popped open
    await visitor.page.getByLabel('Your message').fill('x'.repeat(501));
    await expect(visitor.page.getByText('501/500')).toBeVisible();
    await visitor.page.getByRole('link', { name: 'Send by email' }).click();
    await expect(visitor.page.getByRole('alert').filter({ hasText: 'up to 500 characters' })).toBeVisible();
    await owner.context.close(); await visitor.context.close();
  });

  test('a page with only an email, or only a WhatsApp number, shows only that button', async ({ browser }) => {
    const owner = await person(browser, 'owner');
    const onlyEmail = await makePage(owner.page, { whatsapp: '' });
    const visitor = await person(browser, 'visitor', { signedIn: false });
    await visitor.page.goto(`/s/${onlyEmail.slug}`);
    await expect(visitor.page.getByRole('link', { name: 'Send by email' })).toBeVisible();
    await expect(visitor.page.getByRole('link', { name: 'Send on WhatsApp' })).toHaveCount(0);

    await owner.page.goto('/share/landing');
    await owner.page.getByLabel('Email address').fill('');
    await owner.page.getByLabel('WhatsApp number').fill('+91 98765-43210');
    await owner.page.getByRole('button', { name: 'Save changes' }).click();
    await expect(owner.page.getByText(/^Saved\./)).toBeVisible();
    await visitor.page.reload();
    await expect(visitor.page.getByRole('link', { name: 'Send on WhatsApp' })).toHaveAttribute('href', /^https:\/\/wa\.me\/919876543210\?text=/);
    await expect(visitor.page.getByRole('link', { name: 'Send by email' })).toHaveCount(0);
    await owner.context.close(); await visitor.context.close();
  });

  test('hostile text is shown as plain text and runs nothing', async ({ browser }) => {
    const owner = await person(browser, 'owner');
    const visitor = await person(browser, 'visitor', { signedIn: false });
    let alerts = 0;
    visitor.page.on('dialog', async (dialog) => { alerts++; await dialog.dismiss(); });
    const d = await makePage(owner.page, {
      name: '<img src=x onerror=alert(1)>Shop',
      tagline: '"><script>alert(2)</script>',
      description: '<b>bold?</b> <a href="javascript:alert(3)">click</a>\n<iframe src="https://evil.example"></iframe>'
    });
    await visitor.page.goto(`/s/${d.slug}`);
    await expect(visitor.page.getByRole('heading', { name: '<img src=x onerror=alert(1)>Shop' })).toBeVisible();
    await expect(visitor.page.getByText('<b>bold?</b>')).toBeVisible();
    await visitor.page.waitForTimeout(500);
    expect(alerts).toBe(0);
    expect(await visitor.page.locator('main iframe, main script, main b, main img[src="x"]').count()).toBe(0);
    await owner.context.close(); await visitor.context.close();
  });

  test('an address that does not exist is a real 404 that search engines are told to skip', async ({ request }) => {
    const res = await request.get('/s/nothing-lives-here');
    expect(res.status()).toBe(404);
    expect(await res.text()).toMatch(/noindex/);
  });

  test('the page also answers at <address>.localhost, the way a real subdomain will', async ({ browser }) => {
    const owner = await person(browser, 'owner');
    const d = await makePage(owner.page, { name: 'Subdomain Shop' });
    const visitor = await person(browser, 'visitor', { signedIn: false });
    const res = await visitor.page.goto(`http://${d.slug}.localhost:3300/`);
    expect(res?.status()).toBe(200);
    await expect(visitor.page.getByRole('heading', { name: 'Subdomain Shop' })).toBeVisible();
    const plain = await visitor.page.goto('http://localhost:3300/');
    await expect(visitor.page.getByRole('heading', { name: 'Subdomain Shop' })).toHaveCount(0); // the bare domain is still the site
    expect(plain?.status()).toBe(200);
    await owner.context.close(); await visitor.context.close();
  });
});

test.describe('landing page: the database says no', () => {
  test('a person cannot write someone else\'s page, or a bad picture, by calling the function directly', async ({ browser }) => {
    const owner = await person(browser, 'owner');
    const attacker = await person(browser, 'attacker');
    const d = await makePage(owner.page);
    // the attacker has no page of their own to change: saving makes THEIR page and leaves the owner's alone
    const own = await callAs(attacker.user, 'save_landing', { p: { slug: unique(), name: 'Mine', email: 'x@x.example' } });
    expect(own.status).toBe(200);
    const stolen = await callAs(attacker.user, 'save_landing', { p: { slug: d.slug, name: 'Stolen', email: 'x@x.example' } });
    expect(stolen.status).toBe(400);
    expect(stolen.body.message).toBe('slug_taken');
    const evil = await callAs(attacker.user, 'save_landing', { p: { slug: unique(), name: 'Evil', email: 'x@x.example', image: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' } });
    expect(evil.body.message).toBe('invalid');
    expect((await sql('select name from cloud_landings where slug = $1', [d.slug]))[0].name).toBe("Asha's Bakery");
    await owner.context.close(); await attacker.context.close();
  });
});
