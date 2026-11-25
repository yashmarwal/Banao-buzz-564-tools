/**
 * Phase 23: the app side of the cloud features: limits that must match the database exactly, error codes turned into
 * sentences a person can act on, and the source rules (every call goes through a function, nothing is read directly).
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createDb } from './lib/pg-harness.mjs';

const __filename = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(__filename), '..');
const require = createRequire(import.meta.url);
const jiti = require(path.resolve(rootDir, 'node_modules/.pnpm/jiti@1.21.7/node_modules/jiti'))(__filename);
const lib = (name) => jiti(path.resolve(rootDir, `apps/web/lib/cloud/${name}.ts`));
const read = (rel) => fs.readFileSync(path.resolve(rootDir, rel), 'utf8');

let h;
before(async () => { h = await createDb(); });
after(async () => { await h.close(); });

describe('Phase 23 — limits match the database', () => {
  it('every limit the app shows is the number the database enforces, and the database has no limit the app does not know', async () => {
    const { CLOUD_LIMITS } = lib('limits');
    const rows = await h.sql('select name, value from cloud.limits');
    const db = Object.fromEntries(rows.map((r) => [r.name, r.value]));
    for (const [name, value] of Object.entries(CLOUD_LIMITS)) assert.equal(db[name], value, `limit ${name}`);
    for (const name of Object.keys(db)) {
      if (name.startsWith('t_')) continue; // scratch limits from other tests
      assert.ok(name in CLOUD_LIMITS, `the app does not know the database limit ${name}`);
    }
  });
});

describe('Phase 23 — errors become sentences', () => {
  const { toCloudError, describeCloudError, CloudError } = lib('errors');

  it('reads the short code the database raises, with its detail', () => {
    const e = toCloudError({ message: 'limit_reached', details: 'forms' });
    assert.ok(e instanceof CloudError);
    assert.equal(e.code, 'limit_reached');
    assert.equal(e.detail, 'forms');
  });

  it('treats a lost connection as a connection problem and anything else as unknown, never as a raw message', () => {
    assert.equal(toCloudError(new TypeError('Failed to fetch')).code, 'network');
    assert.equal(toCloudError({ message: 'NetworkError when attempting to fetch resource.' }).code, 'network');
    assert.equal(toCloudError({ message: 'permission denied for function create_form' }).code, 'not_signed_in');
    assert.equal(toCloudError({ message: 'something odd happened inside' }).code, 'unknown');
    assert.equal(toCloudError('weird').code, 'unknown');
    assert.equal(toCloudError(null).code, 'unknown');
  });

  it('every code the database can raise has a plain title and message, and none leaks code-speak', () => {
    const codes = ['not_signed_in', 'not_found', 'forbidden', 'limit_reached', 'closed', 'already_done', 'invalid', 'full', 'own_form', 'network', 'unavailable', 'unknown'];
    for (const code of codes) {
      const { title, message } = describeCloudError(new CloudError(code));
      assert.ok(title.length > 2 && message.length > 10, code);
      assert.ok(!/_|exception|postgres|sql|rpc/i.test(title + message), `${code} sounds technical: ${title} / ${message}`);
    }
  });

  it('limit and invalid messages use the real numbers and say which thing', () => {
    const { CLOUD_LIMITS } = lib('limits');
    assert.match(describeCloudError(new CloudError('limit_reached', 'forms')).message, new RegExp(String(CLOUD_LIMITS.forms_total)));
    assert.match(describeCloudError(new CloudError('invalid', 'questions')).message, new RegExp(String(CLOUD_LIMITS.form_questions)));
    assert.match(describeCloudError(new CloudError('full')).message, /full|reached/i);
  });

  it('every code the SQL raises is one the app can describe', () => {
    const sql = fs.readdirSync(path.resolve(rootDir, 'supabase/migrations')).filter((f) => f.startsWith('202611250')).map((f) => read(`supabase/migrations/${f}`)).join('\n');
    const raised = new Set([...sql.matchAll(/cloud\.fail\('([a-z_]+)'/g)].map((m) => m[1]));
    const internal = new Set(['unknown_limit']); // a bug in our own SQL, never something a person triggers
    for (const code of raised) {
      if (internal.has(code)) continue;
      const e = describeCloudError(new CloudError(code));
      assert.ok(!/something went wrong/i.test(e.title), `the SQL raises ${code}, which the app has no sentence for`);
    }
  });
});

describe('Phase 23 — the app only ever calls functions', () => {
  it('no cloud screen reads or writes a table directly', () => {
    const dir = path.resolve(rootDir, 'apps/web');
    const files = [];
    const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', '.next'].includes(e.name)) continue; const p = path.join(d, e.name); e.isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(e.name) && files.push(p); } };
    walk(path.join(dir, 'lib', 'cloud'));
    for (const sub of ['components/cloud', 'app/share', 'app/f', 'app/v', 'app/s', 'app/t', 'app/g']) { const p = path.join(dir, sub); if (fs.existsSync(p)) walk(p); }
    for (const f of files) {
      const src = fs.readFileSync(f, 'utf8');
      assert.ok(!/supabase\s*\.\s*from\(/.test(src) && !/\.from\(['"]cloud_/.test(src), `${path.relative(rootDir, f)} opens a table directly`);
    }
  });
});

describe('Phase 23 — spreadsheet download of answers', () => {
  const { toCsv, csvCell } = lib('csv');

  it('quotes cells, keeps commas, quotes and line breaks intact', () => {
    assert.equal(csvCell('plain'), '"plain"');
    assert.equal(csvCell('a,b'), '"a,b"');
    assert.equal(csvCell('say "hi"'), '"say ""hi"""');
    assert.equal(csvCell('line1\r\nline2'), '"line1\nline2"');
  });

  it('defuses answers that a spreadsheet would run as a formula', () => {
    for (const bad of ['=HYPERLINK("http://evil","click")', '+1+1', '-2+3', '@SUM(A1)', '\t=1', '\r=1']) {
      const cell = csvCell(bad);
      assert.ok(cell.startsWith('"\''), `${JSON.stringify(bad)} became ${cell}`);
    }
    assert.equal(csvCell('5 apples'), '"5 apples"');
    assert.equal(csvCell('a=b'), '"a=b"');
  });

  it('writes a header row and one row per answer, with a byte-order mark so Excel reads accents', () => {
    const csv = toCsv(['#', 'Name'], [['1', 'Zoë'], ['2', 'Ana, B']]);
    assert.equal(csv.charCodeAt(0), 0xfeff);
    assert.equal(csv.slice(1), '"#","Name"\r\n"1","Zoë"\r\n"2","Ana, B"');
  });
});

describe('Phase 23 — the screen and the database agree on what a form may be', () => {
  const { checkFormDraft, checkAnswers } = lib('form-rules');
  const words = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
  const q = (text, kind = 'short') => ({ q: text, kind });

  it('every draft is accepted or refused by the screen exactly as the database does', async () => {
    const u = await h.user('parity');
    const drafts = [
      ['Fine', [q('ok')]], ['', [q('ok')]], ['x'.repeat(80), [q('ok')]], ['x'.repeat(81), [q('ok')]], ['  padded  ', [q('ok')]],
      ['t', []], ['t', Array.from({ length: 10 }, (_, i) => q(`q${i}`))], ['t', Array.from({ length: 11 }, (_, i) => q(`q${i}`))],
      ['t', [q('   ')]], ['t', [q('a'.repeat(140))]], ['t', [q('a'.repeat(141))]], ['t', [q('ok', 'long')]]
    ];
    for (const [title, questions] of drafts) {
      await h.sql('delete from cloud_forms where owner = $1', [u]);
      const screen = checkFormDraft(title, questions) === null;
      let database = true;
      try { await h.rpc(u, 'create_form', { p_title: title, p_questions: questions }); } catch { database = false; }
      assert.equal(screen, database, `draft ${JSON.stringify([title.slice(0, 12), questions.length])}: screen ${screen}, database ${database}`);
    }
  });

  it('every set of answers is accepted or refused by the screen exactly as the database does', async () => {
    const maker = await h.user('parity-maker'), taker = await h.user('parity-taker');
    const questions = [q('short'), q('long', 'long')];
    await h.sql('delete from cloud_forms where owner = $1', [maker]);
    const { id } = await h.rpc(maker, 'create_form', { p_title: 'Parity', p_questions: questions });
    const cases = [
      ['a', 'b'], ['x'.repeat(100), words(50)], ['x'.repeat(101), 'b'], ['a', words(51)], ['a', 'y'.repeat(400)], ['a', 'y'.repeat(401)],
      ['  ', 'b'], ['a', ' '], ['a'], ['a', 'b', 'c']
    ];
    for (const answers of cases) {
      await h.sql('delete from cloud_form_answers where form_id = $1', [id]);
      const screen = checkAnswers(questions, answers) === null;
      let database = true;
      try { await h.rpc(taker, 'submit_form_answers', { p_id: id, p_answers: answers }); } catch { database = false; }
      assert.equal(screen, database, `answers ${JSON.stringify(answers.map((a) => a.length))}: screen ${screen}, database ${database}`);
    }
  });
});

describe('Phase 23 — the screen and the database agree on what a poll may be', () => {
  const { checkPollDraft, percentOf } = lib('poll-rules');

  it('every draft poll is accepted or refused by the screen exactly as the database does', async () => {
    const u = await h.user('poll-parity');
    const six = ['1', '2', '3', '4', '5', '6'];
    const drafts = [
      ['Q?', ['a', 'b']], ['Q?', six], ['Q?', [...six, '7']], ['Q?', ['only']], ['Q?', []], ['', ['a', 'b']], ['   ', ['a', 'b']],
      ['q'.repeat(140), ['a', 'b']], ['q'.repeat(141), ['a', 'b']], ['Q?', ['a', '  ']], ['Q?', ['a'.repeat(60), 'b']], ['Q?', ['a'.repeat(61), 'b']],
      ['Q?', ['Same', ' same ']], ['Q?', ['Ja', 'JA']], ['Q?', ['a', 'b', 'a']]
    ];
    for (const [question, options] of drafts) {
      await h.sql('delete from cloud_polls where owner = $1', [u]);
      const screen = checkPollDraft(question, options) === null;
      let database = true;
      try { await h.rpc(u, 'create_poll', { p_question: question, p_options: options }); } catch { database = false; }
      assert.equal(screen, database, `poll ${JSON.stringify([question.slice(0, 8), options.map((o) => o.length)])}: screen ${screen}, database ${database}`);
    }
  });

  it('percentages are whole numbers and never divide by zero', () => {
    assert.equal(percentOf(0, 0), 0);
    assert.equal(percentOf(1, 3), 33);
    assert.equal(percentOf(2, 3), 67);
    assert.equal(percentOf(5, 5), 100);
  });
});
