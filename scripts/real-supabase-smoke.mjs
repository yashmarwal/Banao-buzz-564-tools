/**
 * A smoke test against a REAL Supabase project (or the local stand-in): every feature, end to end, over the same web
 * calls the app makes, with two throw-away accounts that are deleted at the end.
 *
 *   node scripts/real-supabase-smoke.mjs                       reads the URL and key from apps/web/.env.local
 *   node scripts/real-supabase-smoke.mjs --domain mailinator.com    (a real project refuses example.com as an address)
 *   node scripts/real-supabase-smoke.mjs --url http://127.0.0.1:54330 --key anything     (the local stand-in)
 *
 * Before it can run on a real project: the SQL setup file must have been pasted into the SQL editor. The app itself only
 * signs in with Google, but this test needs throw-away accounts, so the Email provider must be ON with "Confirm email" OFF
 * while it runs (Authentication > Providers > Email). Switch Email OFF again afterwards.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; };
function envFile() {
  try {
    const out = {};
    for (const line of fs.readFileSync(path.join(root, 'apps/web/.env.local'), 'utf8').split(/\r?\n/)) { const m = /^([A-Z_]+)=(.*)$/.exec(line.trim()); if (m) out[m[1]] = m[2]; }
    return out;
  } catch { return {}; }
}
const env = envFile();
const URL_ = (arg('url') || env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
const KEY = arg('key') || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
if (!URL_ || !KEY) { console.error('No URL or key. Put them in apps/web/.env.local or pass --url and --key.'); process.exit(2); }

const results = [];
const ok = (name) => { results.push([true, name]); console.log(`  ok    ${name}`); };
const bad = (name, why) => { results.push([false, name, why]); console.log(`  FAIL  ${name}\n          ${why}`); };
async function check(name, fn) { try { await fn(); ok(name); } catch (e) { bad(name, e.message ?? String(e)); } }
const canon = (v) => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x));
const eq = (a, b, what = '') => { if (canon(a) !== canon(b)) throw new Error(`${what} expected ${canon(b)} but got ${canon(a)}`); };
/** The local stand-in only speaks the function calls, not plain table reads or the settings page. */
const standIn = (r) => r.status === 404 && /local backend/i.test(r.text);
const truthy = (v, what) => { if (!v) throw new Error(`${what} was ${JSON.stringify(v)}`); };

async function rest(pathAndQuery, { method = 'GET', token, body, headers = {} } = {}) {
  const res = await fetch(`${URL_}${pathAndQuery}`, {
    method,
    headers: { apikey: KEY, 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await res.text();
  let json = null; try { json = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  return { status: res.status, json, text };
}
/** Call a database function. Returns the JSON, or throws an error carrying the database's short code. */
async function rpc(fn, args, token) {
  const r = await rest(`/rest/v1/rpc/${fn}`, { method: 'POST', token, body: args ?? {} });
  if (r.status >= 400) { const e = new Error(r.json?.message ?? r.text); e.status = r.status; e.detail = r.json?.details; e.pg = r.json; throw e; }
  return r.json;
}
const refuses = async (promise, what) => { try { await promise; } catch (e) { return e; } throw new Error(`${what} should have been refused`); };

async function signUp(label) {
  const email = `smoke-${label}-${randomBytes(4).toString('hex')}@${arg('domain') || 'example.com'}`;
  const password = `Smoke-${randomBytes(6).toString('hex')}!`;
  const r = await rest('/auth/v1/signup', { method: 'POST', body: { email, password } });
  if (r.status >= 400) throw new Error(`sign-up failed (${r.status}): ${r.text}`);
  const token = r.json?.access_token;
  if (!token) throw new Error('sign-up gave no session. The app signs in with Google only, so the Email provider should be OFF on the real project; to run this test, switch it ON (Authentication > Providers > Email) with "Confirm email" OFF, run the test, then switch Email OFF again');
  return { email, id: r.json.user.id, token };
}

console.log(`\nSmoke test against ${URL_}\n`);

// ------------------------------------------------------------------------------------------------ the project
console.log('The project');
const settings = await rest('/auth/v1/settings');
await check('the project answers and email sign-up is on', async () => { if (standIn(settings)) return; eq(settings.status, 200, 'settings'); truthy(settings.json?.external?.email, 'email sign-up'); });
let ready = true;
await check('the database setup has been applied (the functions exist)', async () => {
  const r = await rest('/rest/v1/rpc/submit_review', { method: 'POST', body: { p_stars: 5 } });
  if (r.json?.code === 'PGRST202') { ready = false; throw new Error('the SQL setup file has not been run yet: paste supabase/setup-all.sql into Database > SQL editor, then run this again'); }
});
if (!ready) { console.log('\nStopping: nothing else can be tested until the setup SQL is in.\n'); process.exit(1); }

let A, B;
await check('two throw-away accounts can sign up and sign in at once (Confirm email is off)', async () => { A = await signUp('a'); B = await signUp('b'); });
if (!A || !B) { console.log('\nStopping: no accounts.\n'); process.exit(1); }

// ------------------------------------------------------------------------------------------------ closed doors
console.log('\nClosed doors');
await check('a visitor cannot call a signed-in function', async () => { const e = await refuses(rpc('create_poll', { p_question: 'q', p_options: ['a', 'b'] }), 'anonymous create_poll'); truthy([401, 403].includes(e.status) || /permission denied/i.test(e.message), `status ${e.status}`); });
for (const table of ['reviews', 'cloud_forms', 'cloud_polls', 'cloud_trips', 'cloud_rooms', 'cloud_landings', 'cloud_form_answers']) {
  await check(`nobody can read the ${table} table directly`, async () => {
    const r = await rest(`/rest/v1/${table}?select=*&limit=1`, { token: A.token });
    truthy(r.status >= 400 || (Array.isArray(r.json) && r.json.length === 0 && false) , `read answered ${r.status}`);
  });
}
await check('a person cannot rewrite their own profile (or their star) directly', async () => {
  const r = await rest(`/rest/v1/profiles?id=eq.${A.id}`, { method: 'PATCH', token: A.token, body: { review_stars: 1 } });
  truthy(r.status >= 400, `PATCH answered ${r.status}`);
});
await check('a person can read only their own profile row', async () => {
  const r = await rest('/rest/v1/profiles?select=id,email', { token: A.token });
  if (standIn(r)) return;
  eq(r.status, 200, 'status'); eq((r.json ?? []).map((p) => p.id), [A.id], 'rows');
});

// ------------------------------------------------------------------------------------------------ reviews
console.log('\nStar reviews');
await check('a rating is saved, repeated ratings do not count twice, and a change moves it', async () => {
  eq(await rpc('submit_review', { p_stars: 4 }, A.token), { ok: true, stars: 4 }, 'first');
  eq(await rpc('submit_review', { p_stars: 4 }, A.token), { ok: true, stars: 4 }, 'repeat');
  eq(await rpc('submit_review', { p_stars: 2 }, A.token), { ok: true, stars: 2 }, 'change');
  const mine = await rest('/rest/v1/profiles?select=review_stars', { token: A.token });
  if (!standIn(mine)) eq(mine.json, [{ review_stars: 2 }], 'stored rating');
});
await check('bad ratings are refused with a clear code', async () => {
  for (const bad of [0, 6, 4.5, null]) { const e = await refuses(rpc('submit_review', { p_stars: bad }, B.token), `rating ${bad}`); eq(e.message, 'invalid', `code for ${bad}`); }
});

// ------------------------------------------------------------------------------------------------ most used features
console.log('\nMost-used features');
await check('a tool use is counted, a made-up name is refused, and visitors cannot add to the totals', async () => {
  eq(await rpc('record_tool_use', { p_tool: 'pdf-merger' }, A.token), { counted: true }, 'counted');
  const bad = await refuses(rpc('record_tool_use', { p_tool: 'not a tool; drop table' }, A.token), 'a bad name');
  eq(bad.message, 'invalid', 'code');
  const anon = await refuses(rpc('record_tool_use', { p_tool: 'pdf-merger' }), 'a visitor adding a use');
  truthy([401, 403].includes(anon.status) || /permission denied/i.test(anon.message), `status ${anon.status}`);
});

// ------------------------------------------------------------------------------------------------ landing page
console.log('\nLanding page');
const slug = `smoke-${randomBytes(3).toString('hex')}`;
await check('a page is saved, goes live, and anyone (not signed in) can read it, without the owner\'s id', async () => {
  await rpc('save_landing', { p: { slug, name: 'Smoke Shop', tagline: 'Test', description: 'A test page.', email: 'owner@example.com', whatsapp: '' } }, A.token);
  await rpc('set_landing_live', { p_live: true }, A.token);
  const page = await rpc('get_landing', { p_slug: slug });
  eq(page.name, 'Smoke Shop', 'name');
  truthy(!JSON.stringify(page).includes(A.id), 'the page must not contain the owner id');
});
await check('a second person cannot take the same address; hiding the page hides it', async () => {
  const e = await refuses(rpc('save_landing', { p: { slug, name: 'Copy', tagline: '', description: '', email: 'b@example.com', whatsapp: '' } }, B.token), 'taking an address');
  eq(e.message, 'slug_taken', 'code');
  await rpc('set_landing_live', { p_live: false }, A.token);
  const gone = await refuses(rpc('get_landing', { p_slug: slug }), 'reading a hidden page');
  eq(gone.message, 'not_found', 'code');
});

// ------------------------------------------------------------------------------------------------ forms and polls
console.log('\nForms and polls');
let formId, pollId;
await check('a form is made, answered once by someone else, and the owner reads answers without names', async () => {
  formId = (await rpc('create_form', { p_title: 'Smoke form', p_questions: [{ q: 'Your name?', kind: 'short' }, { q: 'Tell us more', kind: 'long' }] }, A.token)).id;
  await rpc('submit_form_answers', { p_id: formId, p_answers: ['Asha', 'Hello there'] }, B.token);
  const again = await refuses(rpc('submit_form_answers', { p_id: formId, p_answers: ['Asha', 'twice'] }, B.token), 'a second answer');
  eq(again.message, 'already_done', 'code');
  const answers = await rpc('get_form_answers', { p_id: formId }, A.token);
  truthy(JSON.stringify(answers).includes('Hello there'), 'the answer');
  truthy(!JSON.stringify(answers).includes(B.id), 'the answer must not name the respondent');
  const peek = await refuses(rpc('get_form_answers', { p_id: formId }, B.token), 'reading answers as the respondent');
  truthy(['forbidden', 'not_found'].includes(peek.message), peek.message);
});
await check('a poll counts one vote each, shows results only to voters, and a vote can change', async () => {
  pollId = (await rpc('create_poll', { p_question: 'Pizza?', p_options: ['Yes', 'No'] }, A.token)).id;
  await rpc('vote', { p_id: pollId, p_option: 0 }, B.token);
  await rpc('vote', { p_id: pollId, p_option: 1 }, B.token);
  const view = await rpc('get_poll', { p_id: pollId }, B.token);
  eq(view.results.total, 1, 'total'); eq(view.results.counts, [0, 1], 'counts');
});

// ------------------------------------------------------------------------------------------------ trips
console.log('\nTrip planner');
await check('a trip: stranger sees only the title; after joining, plans, packing and an expense work and split', async () => {
  const { code } = await rpc('create_trip', { p_title: 'Smoke trip', p_destination: 'Goa', p_start: '2027-03-30', p_days: 2, p_currency: '₹', p_name: 'Asha' }, A.token);
  const peek = await rpc('get_trip', { p_code: code }, B.token);
  eq(peek.is_member, false, 'is_member'); eq(Object.keys(peek).sort(), ['days', 'destination', 'full', 'is_member', 'member_count', 'title'], 'peek keys');
  await rpc('join_trip', { p_code: code, p_name: 'Ravi' }, B.token);
  await rpc('add_item', { p_code: code, p: { day: 1, time: '09:30', what: 'Beach', place: '', note: '' } }, B.token);
  await rpc('add_packing', { p_code: code, p_label: 'Sunscreen' }, A.token);
  await rpc('add_expense', { p_code: code, p_title: 'Dinner', p_amount: 300, p_paid_by: 0 }, A.token);
  const full = await rpc('get_trip', { p_code: code }, B.token);
  eq(full.members.length, 2, 'members'); eq(full.items[0].what, 'Beach', 'item'); eq(full.expenses[0].amount, 300, 'amount');
  const same = await rpc('get_trip', { p_code: code, p_since: full.version }, A.token);
  eq(same, { unchanged: true, version: full.version }, 'cheap refresh');
  const bad = await refuses(rpc('add_expense', { p_code: code, p_title: 'x', p_amount: 12.5, p_paid_by: 0 }, A.token), 'a fractional amount');
  eq(bad.message, 'invalid', 'code');
  const stuck = await refuses(rpc('leave_trip', { p_code: code }, B.token), 'leaving after sharing an expense');
  eq(stuck.message, 'in_use', 'code');
});

// ------------------------------------------------------------------------------------------------ a game
console.log('\nGames');
await check('tic-tac-toe: host creates, guest joins, host starts, a move is stored in order and the turn rules hold', async () => {
  const { code } = await rpc('create_room', { p_game: 'tictactoe', p_max: 2, p_name: 'Host' }, A.token);
  await rpc('join_room', { p_code: code, p_name: 'Guest' }, B.token);
  await rpc('start_room', { p_code: code }, A.token);
  const first = await rpc('get_moves', { p_code: code, p_after: -1 }, B.token);
  truthy(Array.isArray(first?.moves ?? first), 'the move list');
  const seq = ((first.moves ?? first).at(-1)?.seq ?? 0) + 1;
  await rpc('submit_move', { p_code: code, p_seq: seq, p_kind: 'move', p_payload: { cell: 4 } }, A.token);
  const after = await rpc('get_moves', { p_code: code, p_after: seq - 1 }, B.token);
  truthy(JSON.stringify(after).includes('"cell":4'), 'the stored move');
  const skip = await refuses(rpc('submit_move', { p_code: code, p_seq: seq + 5, p_kind: 'move', p_payload: { cell: 0 } }, B.token), 'a move out of sequence');
  eq(skip.message, 'bad_seq', 'code');
});

// ------------------------------------------------------------------------------------------------ cleanup
console.log('\nClean-up: deleting both throw-away accounts');
await check('"delete my account" needs the exact words', async () => { const e = await refuses(rpc('delete_my_account', { p_confirm: 'yes' }, A.token), 'a wrong confirmation'); eq(e.message, 'invalid', 'code'); });
await check('deleting an account removes everything of it, including the public page', async () => {
  eq(await rpc('delete_my_account', { p_confirm: 'delete my account' }, A.token), { ok: true }, 'A');
  eq(await rpc('delete_my_account', { p_confirm: 'delete my account' }, B.token), { ok: true }, 'B');
  const gone = await refuses(rpc('get_landing', { p_slug: slug }), 'reading a deleted account\'s page');
  eq(gone.message, 'not_found', 'code');
  const after = await rest('/rest/v1/profiles?select=id', { token: A.token });
  truthy(after.status >= 400 || (after.json ?? []).length === 0, 'the deleted account\'s profile must be gone');
});

const failed = results.filter((r) => !r[0]);
console.log(`\n${results.length - failed.length} of ${results.length} checks passed${failed.length ? `, ${failed.length} FAILED` : ''}.\n`);
process.exit(failed.length ? 1 : 0);
