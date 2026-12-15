import { test, expect } from '@playwright/test';

/**
 * Tools the way an ordinary person uses them: the answer is there as you type, buttons say what they do,
 * the wheel really spins, and sample dates never go stale. Needs the E2E auth-bypass build (see playwright.config.ts).
 */
test.use({ viewport: { width: 420, height: 900 } });

test('a calculator answers as you type, with no Run step', async ({ page }) => {
  await page.goto('/tool/tip-bill-splitter-calculator');
  await expect(page.getByText(/Each Person Pays/i).first()).toBeVisible();
  await expect(page.getByText(/shared by 2 people/i).first()).toBeVisible();
  const bill = page.getByRole('spinbutton').first();
  await bill.fill('200');
  await expect(page.getByText(/Total bill: .*236/).first()).toBeVisible({ timeout: 5000 });
});

test('run buttons say what they do, never "Run Tool"', async ({ page }) => {
  for (const [slug, label] of [
    ['bmi-calculator', /Calculate/],
    ['percentage-calculator', /Calculate/],
    ['celsius-fahrenheit-converter', /Convert/]
  ] as const) {
    await page.goto(`/tool/${slug}`);
    await expect(page.getByTestId('run-tool').filter({ visible: true }).first()).toContainText(label);
    await expect(page.getByTestId('run-tool').filter({ visible: true }).first()).not.toContainText('Run Tool');
  }
});

test('the time zone converter reads the time in the zone you picked', async ({ page }) => {
  await page.goto('/tool/time-zone-converter');
  await page.getByLabel('Date & Time').fill('2026-11-20T12:00');
  await page.getByLabel('Source Time Zone').selectOption('Europe/London');
  await page.getByLabel('Target Time Zone').selectOption('Asia/Kolkata');
  await expect(page.getByText(/05:30:00 PM/).first()).toBeVisible({ timeout: 5000 });
});

test('date tools start from today, not from a date in the past', async ({ page }) => {
  await page.goto('/tool/pregnancy-due-date-milestone-calculator');
  await expect(page.getByText(/10 weeks/).first()).toBeVisible();
  await expect(page.getByText(/past the due date/i)).toHaveCount(0);
  await page.goto('/tool/days-until-date-counter');
  await expect(page.getByText(/30 Days Remaining/).first()).toBeVisible();
});

test('the spin wheel draws a wheel, spins, and names a winner from the list', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' }); // the suite runs with reduced motion; here we want the spin
  await page.goto('/tool/spin-the-wheel-raffle-picker');
  await expect(page.getByTestId('spin-wheel')).toBeVisible();
  await page.getByTestId('spin-button').click();
  await expect(page.getByTestId('spin-button')).toHaveText(/Spinning/);
  await expect(page.getByTestId('wheel-winner')).toContainText(/Emma|Liam|Sophia|Jackson|Olivia|Noah|Ava/, { timeout: 9000 });
  await expect(page.getByTestId('spin-button')).toHaveText('Spin');
});

test('the spin wheel can take winners off, down to the last name', async ({ page }) => {
  await page.goto('/tool/spin-the-wheel-raffle-picker');
  await page.getByLabel(/Names or options/).fill('Ana\nBo');
  await page.getByLabel(/Take the winner off the wheel/).check();
  await page.getByTestId('spin-button').click();
  await expect(page.getByTestId('wheel-winner')).toContainText(/Ana|Bo/, { timeout: 9000 });
  await expect(page.getByTestId('wheel-winner')).toContainText(/Only one name left|🎉/);
  await expect(page.getByRole('button', { name: /Start over/ })).toBeVisible();
});

test('the road-trip splitter works in kilometres and litres', async ({ page }) => {
  await page.goto('/tool/fuel-economy-road-trip-cost-splitter');
  await expect(page.getByText(/26\.7 litres/).first()).toBeVisible();
});

test('colours are picked from a spectrum, not typed as codes', async ({ page }) => {
  await page.goto('/tool/qr-code-generator');
  const picker = page.getByLabel('Foreground Color: pick any colour');
  await expect(picker).toHaveAttribute('type', 'color');
  await page.getByLabel('Foreground Color code').fill('#abc');
  await expect(picker).toHaveValue('#aabbcc'); // a short code still lights up the picker
  await page.getByRole('group', { name: 'Quick colours' }).first().getByRole('button', { name: 'Use #EF4444' }).click();
  await expect(page.getByLabel('Foreground Color code')).toHaveValue('#EF4444');
});

test('time and number choices have real pickers and one-tap chips', async ({ page }) => {
  await page.goto('/tool/sleep-cycle-bedtime-wake-time-planner');
  await expect(page.getByLabel('I want to wake up at')).toHaveAttribute('type', 'time');
  await page.goto('/tool/tip-bill-splitter-calculator');
  await page.getByRole('button', { name: '20%' }).click();
  await expect(page.getByText(/20% Tip/).first()).toBeVisible({ timeout: 5000 });
});

test('the phone menu shows the open-source report and privacy as full buttons', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Toggle navigation menu' }).click();
  for (const name of ['All Tools', 'Daily open-source report', 'Privacy']) {
    await expect(page.locator('header').getByRole('link', { name, exact: true }).last()).toHaveClass(/shadow-toon-sm/);
  }
});

test('the bracket is drawn as rounds, and the dice settle on a real roll', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/tool/tournament-bracket-generator');
  await expect(page.getByTestId('bracket')).toBeVisible();
  await expect(page.getByLabel('Final').first()).toBeVisible();
  await page.goto('/tool/dice-roller-tabletop-rpg-probability-visualizer');
  await page.getByTestId('run-tool').filter({ visible: true }).first().click();
  await expect(page.getByTestId('dice-total')).toHaveText(/^\d+$/, { timeout: 4000 });
  await page.getByLabel(/What to roll/).fill('banana');
  await page.getByTestId('run-tool').filter({ visible: true }).first().click();
  await expect(page.getByText(/not a dice roll I can read/i).first()).toBeVisible();
});

test('a file tool says "Choose a file first" and cannot run without one', async ({ page }) => {
  await page.goto('/tool/image-compressor');
  const run = page.getByTestId('run-tool').filter({ visible: true }).first();
  await expect(run).toContainText('Choose a file first');
  await expect(run).toBeDisabled();
});

test('a document tool opens empty and "Try an example" fills it', async ({ page }) => {
  await page.goto('/tool/gst-vat-invoice-generator');
  await expect(page.getByLabel(/Seller/).first()).toHaveValue('');
  await page.getByRole('button', { name: /Tech Consulting Invoice/ }).first().click();
  await expect(page.getByLabel(/Seller/).first()).not.toHaveValue('');
});

test('the legal page does not claim an MIT licence', async ({ page }) => {
  await page.goto('/legal/open-source');
  await expect(page.getByText(/not open-source software/i).first()).toBeVisible();
  await expect(page.getByText('Permission is hereby granted')).toHaveCount(0);
});
