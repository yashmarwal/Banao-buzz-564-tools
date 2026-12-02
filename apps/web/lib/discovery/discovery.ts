/**
 * Open-source discovery: once a day, find GitHub projects that are new or freshly updated, check each one against
 * GitHub itself, and have a research model write the evaluations. The model can only write about projects GitHub
 * returned, and the facts shown (stars, licence, dates, archived) always come from GitHub, never from the model.
 *
 * Everything that touches the network or the database is passed in (see DiscoveryDeps), so the rules here are tested
 * without either.
 */

/** The daily run looks back over the previous day. */
export const WINDOW_HOURS = 24;
export const MAX_CANDIDATES_FOR_MODEL = 25;
/** The report recommends at most this many repositories a day. */
export const MAX_RECOMMENDED = 5;
export const MIN_STARS = 5;
/** Reports and the repeat history are kept this many days, then deleted (see purge_discovery in the database). */
export const RETENTION_DAYS = 7;
/** A project reported in the last this many days is not reported again (unless it has new activity, see updates). */
export const REPEAT_AFTER_DAYS = RETENTION_DAYS;

/**
 * One GitHub search per topic a day, across the fields people work in (not only software). GitHub allows 30 searches a
 * minute with a token and 10 without one, so keep this list at 30 or fewer.
 */
export const TOPICS = [
  // creative and media
  'video-editing', 'audio', 'photography', 'graphic-design', 'game-development',
  // AI
  'generative-ai', 'llm', 'ai-agent', 'mcp', 'speech-recognition',
  // business and money
  'marketing', 'seo', 'sales', 'ecommerce', 'accounting', 'fintech', 'invoicing', 'human-resources',
  // public and everyday life
  'healthcare', 'education', 'legal-tech', 'real-estate', 'agriculture', 'logistics', 'nonprofit', 'science',
  // the building blocks
  'self-hosted', 'developer-tools', 'cybersecurity', 'workflow-automation'
];

export interface Candidate {
  url: string;
  name: string;
  owner: string;
  description: string;
  stars: number;
  forks: number;
  license: string | null;
  pushed_at: string;
  created_at: string;
  topics: string[];
  homepage: string | null;
  /** The topic whose search found it first (the field it was found in). Set by the search, not by GitHub. */
  found_under?: string;
}

export interface ReportEntry {
  name: string;
  url: string;
  industry: string;
  category: string;
  description: string;
  problem_solved: string;
  why_it_matters: string;
  key_features: string[];
  pricing: string;
  self_hosting: string;
  tech_stack: string[];
  installation: string;
  documentation_url: string | null;
  use_cases: string;
  integration_potential: string;
  limitations: string;
  verdict: string;
  usefulness_score: number;
  hidden_gem: boolean;
  // filled from GitHub, never from the model:
  stars: number;
  forks: number;
  license: string | null;
  last_updated: string;
}

export interface Opportunity {
  repo_url: string;
  opportunity: string;
  buyer: string;
  differentiation: string;
}

export interface Update {
  repo_url: string;
  name: string;
  stars: number;
  last_updated: string;
  what_changed: string;
}

export interface ReportBody {
  summary: { candidates_checked: number; recommended: number; window_hours: number };
  repositories: ReportEntry[];
  hidden_gems: string[];
  opportunities: Opportunity[];
  updates: Update[];
}

export interface HistoryRow {
  last_reported: string;
  pushed_at: string | null;
}

// ---------------------------------------------------------------- GitHub
export type Fetch = (url: string, init?: { headers?: Record<string, string> }) => Promise<{ ok: boolean; status: number; json(): Promise<any> }>;

/** The canonical address of a repository (https://github.com/owner/name), or null when the text is not one. */
export function canonicalUrl(input: string): string | null {
  const m = String(input).trim().match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/i);
  return m ? `https://github.com/${m[1]}/${m[2]}` : null;
}

/** The key two addresses of the same repository share (GitHub names are not case-sensitive). */
export const keyOf = (url: string): string => url.toLowerCase();

function toCandidate(item: any): Candidate | null {
  if (!item || typeof item.html_url !== 'string' || item.archived === true || item.fork === true) return null;
  const url = canonicalUrl(item.html_url);
  if (!url) return null;
  return {
    url,
    name: String(item.name ?? ''),
    owner: String(item.owner?.login ?? ''),
    description: String(item.description ?? '').trim(),
    stars: Number(item.stargazers_count) || 0,
    forks: Number(item.forks_count) || 0,
    license: item.license?.spdx_id && item.license.spdx_id !== 'NOASSERTION' ? String(item.license.spdx_id) : null,
    pushed_at: String(item.pushed_at ?? ''),
    created_at: String(item.created_at ?? ''),
    topics: Array.isArray(item.topics) ? item.topics.map(String) : [],
    homepage: item.homepage ? String(item.homepage) : null
  };
}

const githubHeaders = (token: string | undefined): Record<string, string> => ({
  accept: 'application/vnd.github+json',
  'user-agent': 'banao-buzz-discovery',
  ...(token ? { authorization: `Bearer ${token}` } : {})
});

/**
 * Runs `fn` over every item, at most `limit` at a time, and returns the results in the items' order. The daily job runs
 * many GitHub calls; one after another they take longer than a serverless function is allowed to run.
 */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/** How many GitHub searches run at once (GitHub allows a steady pace, so keep this modest). */
export const SEARCH_CONCURRENCY = 6;

/**
 * New or freshly updated projects, across every topic, with the small-but-useful ones kept. One search per topic: a
 * repository created in the window is also pushed in it, so "pushed since" finds new and updated projects alike.
 */
export async function searchCandidates(fetchFn: Fetch, token: string | undefined, since: Date, topics: string[] = TOPICS): Promise<Candidate[]> {
  const when = since.toISOString().slice(0, 19) + 'Z';
  const seen = new Map<string, Candidate>();
  const pages = await mapLimit(topics, SEARCH_CONCURRENCY, async (topic) => {
    const q = `topic:${topic} pushed:>=${when} fork:false archived:false`;
    try {
      const res = await fetchFn(`https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=10`, { headers: githubHeaders(token) });
      return { topic, body: res.ok ? await res.json() : null };
    } catch {
      return { topic, body: null }; // one failed search does not stop the others
    }
  });
  for (const { topic, body } of pages) {
    for (const item of body?.items ?? []) {
      const c = toCandidate(item);
      if (c && c.stars >= MIN_STARS && !seen.has(keyOf(c.url))) seen.set(keyOf(c.url), { ...c, found_under: topic });
    }
  }
  return [...seen.values()].sort((a, b) => b.stars - a.stars);
}

/**
 * Up to `max` projects, taking turns across the fields they were found in, so a small project from a niche field
 * reaches the model even when a big field has many more stars. Inside each field the most-starred come first.
 */
export function spreadAcrossTopics(cands: Candidate[], max: number): Candidate[] {
  const groups = new Map<string, Candidate[]>();
  for (const c of cands) {
    const key = c.found_under ?? '';
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  const out: Candidate[] = [];
  const lists = [...groups.values()];
  for (let round = 0; out.length < max && lists.some((l) => l.length > round); round++) {
    for (const l of lists) {
      if (l.length > round && out.length < max) out.push(l[round]);
    }
  }
  return out;
}

/** One repository, as GitHub has it now. Null when GitHub does not have it, or it is an archived copy or a fork. */
export async function verifyRepo(fetchFn: Fetch, token: string | undefined, url: string): Promise<Candidate | null> {
  const canon = canonicalUrl(url);
  if (!canon) return null;
  const path = canon.replace('https://github.com/', '');
  const res = await fetchFn(`https://api.github.com/repos/${path}`, { headers: githubHeaders(token) });
  if (!res.ok) return null;
  return toCandidate(await res.json());
}

// ---------------------------------------------------------------- the model
export function buildPrompt(fresh: Candidate[], known: string[], now: Date): string {
  const facts = spreadAcrossTopics(fresh, MAX_CANDIDATES_FOR_MODEL).map((c) => ({
    url: c.url, name: c.name, description: c.description, stars: c.stars, forks: c.forks, license: c.license,
    last_pushed: c.pushed_at, created: c.created_at, topics: c.topics, homepage: c.homepage,
    field_searched: c.found_under ?? 'community link'
  }));
  return [
    'You are a research analyst for a daily report of useful open-source projects in every field, not only software:',
    'video and media, design, music and audio, games, AI, business, marketing, finance and accounting, sales, e-commerce,',
    'HR, health, education, law, real estate, agriculture, logistics, science, non-profit and civic work, and developer tools.',
    'For each project below, decide whether it is genuinely useful to someone in its field and write a short, honest evaluation.',
    `Today is ${now.toISOString().slice(0, 10)}. Research window: the last ${WINDOW_HOURS} hours.`,
    '',
    'Rules (mandatory):',
    '- Only write about the projects listed below. Never add a project from memory.',
    '- Use only the facts given. If a fact (pricing, self-hosting, installation) is not clear from the description, say "not stated" rather than guessing.',
    '- Name each project\'s industry in a few words in "industry" (for example "Video editing", "Generative AI", "Healthcare", "Accounting"). Fields that are not software are welcome: datasets, models, courses, templates, research code, design assets and hardware designs. Where a software-only question does not fit, write "not applicable".',
    '- Prefer variety. When good projects come from several fields, report from several fields rather than many from one.',
    '- Clearly distinguish: completely free and open source; open source needing paid third-party APIs; source-available with restrictions; freemium or open-core.',
    '- Recommend at most five projects: the best five across the fields. It is fine to recommend fewer. Never pad.',
    '- Do not recommend a project only because it has many stars. A small project solving a real problem can be the best find.',
    '',
    `Projects already reported recently (do not include them): ${known.length ? known.slice(0, 200).join(', ') : 'none'}`,
    '',
    'Projects to evaluate (facts from GitHub):',
    JSON.stringify(facts, null, 1),
    '',
    'Reply with JSON only, in this shape:',
    '{"repositories":[{"url":"...","name":"...","industry":"...","category":"...","description":"what it does, in plain language",' +
      '"problem_solved":"...","why_it_matters":"...","key_features":["..."],"pricing":"free | needs paid API (say which) | open-core | ...",' +
      '"self_hosting":"supported | not stated | ...","tech_stack":["..."],"installation":"...","documentation_url":"https://... or null",' +
      '"use_cases":"how a small team could use it","integration_potential":"...","limitations":"...","verdict":"try now | watchlist | explore for product | skip",' +
      '"usefulness_score":7,"hidden_gem":false}],' +
      '"hidden_gems":["url of a smaller lesser-known project worth watching, if any"],' +
      '"opportunities":[{"repo_url":"...","opportunity":"what could be built on it","buyer":"who would pay","differentiation":"what makes it valuable, within its licence"}]}'
  ].join('\n');
}

/** The JSON object in a model's reply, or null when there is none. */
export function extractJson(text: string): any | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/**
 * Turns the model's reply into a report, using only the projects GitHub returned. Every fact that GitHub knows is
 * taken from GitHub. Anything the model invents (a project GitHub did not return) is dropped.
 */
export function buildReport(reply: any, fresh: Candidate[], history: Map<string, HistoryRow>, now: Date, updatesFrom: Candidate[]): ReportBody {
  const byKey = new Map(fresh.map((c) => [keyOf(c.url), c]));
  const repositories: ReportEntry[] = [];
  for (const raw of Array.isArray(reply?.repositories) ? reply.repositories : []) {
    const url = canonicalUrl(String(raw?.url ?? ''));
    const c = url ? byKey.get(keyOf(url)) : undefined;
    if (!c || !isText(raw.name) || !isText(raw.description) || !isText(raw.verdict)) continue;
    const score = Number(raw.usefulness_score);
    if (!Number.isFinite(score) || score < 0 || score > 10) continue;
    repositories.push({
      name: c.name,
      url: c.url,
      industry: isText(raw.industry) ? String(raw.industry).slice(0, 60) : 'General',
      category: String(raw.category ?? 'General'),
      description: String(raw.description),
      problem_solved: String(raw.problem_solved ?? 'not stated'),
      why_it_matters: String(raw.why_it_matters ?? 'not stated'),
      key_features: Array.isArray(raw.key_features) ? raw.key_features.map(String).slice(0, 8) : [],
      pricing: String(raw.pricing ?? 'not stated'),
      self_hosting: String(raw.self_hosting ?? 'not stated'),
      tech_stack: Array.isArray(raw.tech_stack) ? raw.tech_stack.map(String).slice(0, 8) : [],
      installation: String(raw.installation ?? 'not stated'),
      documentation_url: isText(raw.documentation_url) && /^https:\/\//.test(raw.documentation_url) ? raw.documentation_url : null,
      use_cases: String(raw.use_cases ?? 'not stated'),
      integration_potential: String(raw.integration_potential ?? 'not stated'),
      limitations: String(raw.limitations ?? 'not stated'),
      verdict: String(raw.verdict),
      usefulness_score: Math.round(score * 10) / 10,
      hidden_gem: c.stars < 5000 && raw.hidden_gem === true,
      stars: c.stars,
      forks: c.forks,
      license: c.license,
      last_updated: c.pushed_at
    });
  }
  // The best few only: highest usefulness first, then the most-starred.
  repositories.sort((a, b) => b.usefulness_score - a.usefulness_score || b.stars - a.stars);
  repositories.splice(MAX_RECOMMENDED);
  const reported = new Set(repositories.map((r) => keyOf(r.url)));
  const hidden_gems = (Array.isArray(reply?.hidden_gems) ? reply.hidden_gems : [])
    .map((u: unknown) => canonicalUrl(String(u)))
    .filter((u: string | null): u is string => !!u && reported.has(keyOf(u)));
  const opportunities: Opportunity[] = (Array.isArray(reply?.opportunities) ? reply.opportunities : [])
    .filter((o: any) => o && reported.has(keyOf(canonicalUrl(String(o.repo_url)) ?? '')) && isText(o.opportunity))
    .map((o: any) => ({
      repo_url: canonicalUrl(String(o.repo_url)) as string,
      opportunity: String(o.opportunity),
      buyer: String(o.buyer ?? 'not stated'),
      differentiation: String(o.differentiation ?? 'not stated')
    }));
  // Projects reported before that have had new activity since: a fact from GitHub, not a claim from the model.
  const updates: Update[] = updatesFrom.map((c) => ({
    repo_url: c.url,
    name: c.name,
    stars: c.stars,
    last_updated: c.pushed_at,
    what_changed: `New activity since it was last reported on ${(history.get(keyOf(c.url))?.last_reported ?? '').slice(0, 10) || 'an earlier date'}.`
  }));
  return {
    summary: { candidates_checked: fresh.length, recommended: repositories.length, window_hours: WINDOW_HOURS },
    repositories,
    hidden_gems,
    opportunities,
    updates
  };
}

// ---------------------------------------------------------------- the run
export interface DiscoveryDeps {
  now(): Date;
  candidates(since: Date): Promise<Candidate[]>;
  history(): Promise<Map<string, HistoryRow>>;
  ask(prompt: string): Promise<string>;
  save(report: { window_from: Date; window_to: Date; candidates_checked: number; body: ReportBody }, history: Array<{ url: string; stars: number; pushed_at: string }>): Promise<void>;
  purge(): Promise<void>;
}

export interface RunOutcome {
  saved: boolean;
  reason: string;
  repositories: number;
}

/** One run: search, drop what was reported lately, ask the model, check the answer, save, and tidy old reports. */
export async function runDiscovery(deps: DiscoveryDeps): Promise<RunOutcome> {
  const now = deps.now();
  const since = new Date(now.getTime() - WINDOW_HOURS * 3600_000);
  const found = await deps.candidates(since);
  if (found.length === 0) return { saved: false, reason: 'No new or freshly updated projects in the last day.', repositories: 0 };

  const history = await deps.history();
  const cutoff = now.getTime() - REPEAT_AFTER_DAYS * 86400_000;
  const recentlyReported = (key: string): boolean => {
    const row = history.get(key);
    return !!row && new Date(row.last_reported).getTime() >= cutoff;
  };
  // Not reported lately (a project reported long ago can be reported again).
  const fresh = found.filter((c) => !recentlyReported(keyOf(c.url)));
  // Projects reported before, with newer activity than last time, are shown as updates (no model needed).
  const updatesFrom = found.filter((c) => {
    const row = history.get(keyOf(c.url));
    return !!row && recentlyReported(keyOf(c.url)) && !!row.pushed_at && c.pushed_at > (row.pushed_at ?? '');
  });

  let body: ReportBody = { summary: { candidates_checked: fresh.length, recommended: 0, window_hours: WINDOW_HOURS }, repositories: [], hidden_gems: [], opportunities: [], updates: [] };
  if (fresh.length > 0) {
    const known = [...history.entries()].filter(([, r]) => new Date(r.last_reported).getTime() >= cutoff).map(([key]) => key);
    const reply = extractJson(await deps.ask(buildPrompt(fresh, known, now)));
    if (reply === null) return { saved: false, reason: 'The research model did not return a usable report this time.', repositories: 0 };
    body = buildReport(reply, fresh, history, now, updatesFrom);
  } else {
    body = buildReport({}, fresh, history, now, updatesFrom);
  }

  if (body.repositories.length === 0 && body.updates.length === 0) {
    return { saved: false, reason: 'Nothing worth reporting this time.', repositories: 0 };
  }
  await deps.save(
    { window_from: since, window_to: now, candidates_checked: found.length, body },
    [...body.repositories.map((r) => ({ url: r.url, stars: r.stars, pushed_at: r.last_updated })), ...body.updates.map((u) => ({ url: u.repo_url, stars: u.stars, pushed_at: u.last_updated }))]
  );
  await deps.purge();
  return { saved: true, reason: 'Saved.', repositories: body.repositories.length };
}
