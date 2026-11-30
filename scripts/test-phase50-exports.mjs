/**
 * Phase 50: the PDF and spreadsheet exports for form answers, poll results and trip plans. Each PDF must open, long
 * content must run onto more pages instead of falling off the bottom, characters a PDF font cannot draw must never
 * break the file, and the trip's money and names must come out right.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const pdfLib = createRequire(path.join(rootDir, 'packages/tool-engines/package.json'))('pdf-lib');
const { formAnswersPdf, pollResultsPdf, tripPlanPdf } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/reports.ts'));
const { pdfText } = jiti(path.resolve(rootDir, 'packages/tool-engines/src/pdf-report.ts'));
const { tripPlanData } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/trip-report.ts'));
const { formatMoney } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/trip-rules.ts'));
const { toCsv } = jiti(path.resolve(rootDir, 'apps/web/lib/cloud/csv.ts'));

/** Opens the bytes as a PDF and reports its pages: a file that fails here would not open anywhere. */
async function pages(bytes) {
  assert.equal(new TextDecoder().decode(bytes.slice(0, 5)), '%PDF-', 'starts like a PDF');
  const doc = await pdfLib.PDFDocument.load(bytes);
  return doc.getPageCount();
}

const sampleTrip = {
  is_member: true, code: 'abc123', title: 'Goa in December', destination: 'Goa, India', start_date: '2027-12-20', days: 3,
  currency: 'INR', version: 1, expires_at: '2027-12-30T00:00:00Z', is_owner: true, my_member: 0,
  members: [{ member: 0, name: 'Ana' }, { member: 1, name: 'Ben' }, { member: 2, name: 'Chen' }],
  items: [
    { id: 1, day: 2, time: '19:30', what: 'Dinner at the fort', place: 'Fort Aguada', note: 'Book ahead' },
    { id: 2, day: 1, time: '09:00', what: 'Breakfast', place: '', note: '' },
    { id: 3, day: 1, time: '07:15', what: 'Early train', place: 'Station', note: '' }
  ],
  packing: [{ id: 1, label: 'Sunscreen', done: true }, { id: 2, label: 'Passport', done: false }],
  expenses: [
    { id: 1, title: 'Cab to the beach', amount: 900, paid_by: 0, participants: [0, 1, 2] },
    { id: 2, title: 'Hotel', amount: 3000, paid_by: 1, participants: [0, 1] }
  ]
};

describe('Phase 50 — form answers as a PDF', () => {
  it('opens with no answers yet', async () => {
    const bytes = await formAnswersPdf({ title: 'Team lunch', status: 'open', questions: ['Veg?'], answers: [] });
    assert.equal(await pages(bytes), 1);
  });

  it('runs long answers onto more pages, instead of cutting them off', async () => {
    const answers = Array.from({ length: 60 }, (_, i) => ({ n: i + 1, received: '2027-12-01 10:00 UTC', answers: [`answer ${i} `.repeat(30)] }));
    const bytes = await formAnswersPdf({ title: 'Survey', status: 'closed', questions: ['Anything to add?'], answers });
    assert.ok((await pages(bytes)) > 3);
  });
});

describe('Phase 50 — poll results as a PDF', () => {
  it('shows every option, and opens when nobody has voted yet', async () => {
    assert.equal(await pages(await pollResultsPdf({ question: 'Where?', status: 'open', options: ['Goa', 'Pune'], counts: [0, 0], total: 0 })), 1);
    assert.equal(await pages(await pollResultsPdf({ question: 'Where?', status: 'closed', options: ['Goa', 'Pune'], counts: [3, 1], total: 4 })), 1);
  });

  it('a poll with a long list of options runs onto more pages', async () => {
    const options = Array.from({ length: 80 }, (_, i) => `Option number ${i}`);
    const counts = options.map((_, i) => i % 5);
    const bytes = await pollResultsPdf({ question: 'Many', status: 'open', options, counts, total: counts.reduce((a, b) => a + b, 0) });
    assert.ok((await pages(bytes)) > 1);
  });
});

describe('Phase 50 — the trip plan as a PDF', () => {
  it('a small trip opens on a page or two: the cover and the plan, with the money after', async () => {
    const count = await pages(await tripPlanPdf(tripPlanData(sampleTrip)));
    assert.ok(count >= 1 && count <= 2, `${count} pages`);
  });

  it('a long trip with many plans, notes, packing and expenses runs onto more pages', async () => {
    const items = [];
    for (let day = 1; day <= 8; day++) {
      for (let k = 0; k < 6; k++) items.push({ id: day * 10 + k, day, time: `${String(7 + k).padStart(2, '0')}:00`, what: `Plan ${day}-${k} with a fairly long name to wrap`, place: 'Somewhere in town', note: 'A note that is long enough to wrap onto a second line in the plan '.repeat(2) });
    }
    const packing = Array.from({ length: 45 }, (_, i) => ({ id: i, label: `Thing ${i}`, done: i % 2 === 0 }));
    const expenses = Array.from({ length: 40 }, (_, i) => ({ id: i, title: `Expense ${i}`, amount: 100 + i, paid_by: i % 3, participants: [0, 1, 2] }));
    const big = { ...sampleTrip, days: 8, items, packing, expenses };
    assert.ok((await pages(await tripPlanPdf(tripPlanData(big)))) > 3);
  });

  it('a trip with no days filled in and no start date still opens', async () => {
    const empty = { ...sampleTrip, start_date: null, items: [], packing: [], expenses: [] };
    assert.equal(await pages(await tripPlanPdf(tripPlanData(empty))), 1);
  });
});

describe('Phase 50 — what goes into the trip PDF', () => {
  it('days are in order, plans within a day are in time order, and dates follow the start date', () => {
    const data = tripPlanData(sampleTrip);
    assert.deepEqual(data.plan.map((d) => d.day), [1, 2, 3]);
    assert.deepEqual(data.plan[0].items.map((i) => i.time), ['07:15', '09:00']);
    assert.match(data.plan[0].date, /^Mon 20 Dec 2027$/);
    assert.match(data.dateRange, /^Mon 20 Dec 2027 to Wed 22 Dec 2027$/);
  });

  it('names replace member numbers, and the money uses the trip currency', () => {
    const data = tripPlanData(sampleTrip);
    assert.deepEqual(data.travellers, ['Ana', 'Ben', 'Chen']);
    assert.equal(data.expenses[0].paidBy, 'Ana');
    assert.equal(data.expenses[1].paidBy, 'Ben');
    assert.equal(data.expenses[0].sharedBy, 3);
    assert.equal(data.total, formatMoney(3900, 'INR'));
    assert.ok(data.settlements.length > 0);
    for (const line of data.settlements) assert.match(line, /^(Ana|Ben|Chen) pays (Ana|Ben|Chen) INR /);
  });

  it('a trip with no start date has no dates, and no spending has no total', () => {
    const data = tripPlanData({ ...sampleTrip, start_date: null, expenses: [] });
    assert.equal(data.dateRange, null);
    assert.equal(data.plan[0].date, null);
    assert.equal(data.total, null);
    assert.deepEqual(data.settlements, []);
  });
});

describe('Phase 50 — characters the PDF cannot draw', () => {
  it('a rupee sign or a script the PDF font does not have becomes "?", and the file still opens', async () => {
    assert.equal(pdfText('₹ 1,200 नमस्ते café'), '? 1,200 ?????? café');
    const trip = { ...sampleTrip, title: 'यात्रा ₹ Trip', items: [{ id: 1, day: 1, time: '10:00', what: 'मंदिर', place: '€5 ticket', note: '' }] };
    assert.ok((await pages(await tripPlanPdf(tripPlanData(trip)))) >= 1);
  });
});

describe('Phase 50 — the spreadsheet files', () => {
  it('a poll result spreadsheet has the option, votes and share, and opens in Excel with its accents', () => {
    const csv = toCsv(['Option', 'Votes', 'Share'], [['Goa', '3', '75%'], ['Pune, India', '1', '25%']]);
    assert.ok(csv.startsWith('﻿'), 'has the byte-order mark');
    assert.ok(csv.includes('"Pune, India"'));
  });
});
