/**
 * Where the daily report looks, besides GitHub's own search:
 *  - Hacker News (its public search API, no key needed): posts from the last day that link to a GitHub project.
 *  - Reddit's developer and self-hosting communities (public listings, no key needed; Reddit may rate-limit).
 * A link found in a post is only a lead. Each one is checked against GitHub before it can be considered, so a
 * post cannot put a project in the report that GitHub does not confirm.
 */
import { canonicalUrl, keyOf, mapLimit, searchCandidates, verifyRepo, MIN_STARS, type Candidate, type Fetch } from './discovery';

/** Every GitHub repository address mentioned in a piece of text, canonical and without repeats. */
export function githubLinksIn(text: string): string[] {
  // GitHub names are not case-sensitive, so the same project written two ways is one link.
  const out = new Map<string, string>();
  for (const m of String(text).matchAll(/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/gi)) {
    const canon = canonicalUrl(`https://${m[0]}`);
    if (canon && !out.has(keyOf(canon))) out.set(keyOf(canon), canon);
  }
  return [...out.values()];
}

const UA = 'banao-buzz-discovery/1.0 (daily open-source report)';
/** The most links from Hacker News and Reddit that one daily run will check against GitHub. */
export const MAX_LEADS = 40;

/** Links from Hacker News stories posted since the given time. Empty when the source does not answer. */
export async function hackerNewsLinks(fetchFn: Fetch, since: Date): Promise<string[]> {
  try {
    const unix = Math.floor(since.getTime() / 1000);
    const url = `https://hn.algolia.com/api/v1/search_by_date?query=github&tags=story&numericFilters=created_at_i>${unix}&hitsPerPage=100`;
    const res = await fetchFn(url, { headers: { 'user-agent': UA } });
    if (!res.ok) return [];
    const body = await res.json();
    const links = new Set<string>();
    for (const hit of body.hits ?? []) {
      for (const link of githubLinksIn([hit.url ?? '', hit.title ?? '', hit.story_text ?? ''].join(' '))) links.add(link);
    }
    return [...links];
  } catch {
    return [];
  }
}

/**
 * Communities read for leads, across the fields the report covers. Reddit reads them as one listing, so a community
 * that does not exist would empty the whole listing: keep these to real, active ones.
 * Known limit: when this was tested, Reddit answered 403 to unauthenticated requests for every community, so this
 * source can return nothing. A failed source is skipped and the run goes on without it.
 */
export const REDDIT_COMMUNITIES = [
  'opensource', 'selfhosted', 'SaaS', 'webdev', 'programming', 'devtools',
  'VideoEditing', 'generativeAI', 'marketing', 'Entrepreneur', 'fintech', 'ecommerce',
  'gamedev', 'photography', 'Design', 'agriculture', 'edtech', 'Accounting'
];

/** Links from the newest posts in the communities that talk about open-source software. */
export async function redditLinks(fetchFn: Fetch): Promise<string[]> {
  try {
    const subs = REDDIT_COMMUNITIES.join('+');
    const res = await fetchFn(`https://www.reddit.com/r/${subs}/new.json?limit=100`, { headers: { 'user-agent': UA } });
    if (!res.ok) return [];
    const body = await res.json();
    const links = new Set<string>();
    for (const child of body?.data?.children ?? []) {
      const d = child?.data ?? {};
      for (const link of githubLinksIn([d.url ?? '', d.title ?? '', d.selftext ?? ''].join(' '))) links.add(link);
    }
    return [...links];
  } catch {
    return [];
  }
}

/**
 * Everything the report may consider: projects from GitHub's topic search, plus projects that Hacker News and Reddit
 * linked to, each confirmed by GitHub. One entry per project; small projects below the star floor are left out.
 */
export async function collectCandidates(fetchFn: Fetch, token: string | undefined, since: Date): Promise<Candidate[]> {
  const fromGithub = await searchCandidates(fetchFn, token, since);
  const leads = [...(await hackerNewsLinks(fetchFn, since)), ...(await redditLinks(fetchFn))];
  const seen = new Map(fromGithub.map((c) => [keyOf(c.url), c]));
  // Each link costs one GitHub request, so a day's leads are capped. The checks run a few at a time.
  const toCheck = [...new Set(leads.map(keyOf))].filter((link) => !seen.has(link)).slice(0, MAX_LEADS);
  const verified = await mapLimit(toCheck, 8, (link) => verifyRepo(fetchFn, token, link).catch(() => null));
  verified.forEach((c, i) => {
    if (c && c.stars >= MIN_STARS) seen.set(toCheck[i], c);
  });
  return [...seen.values()].sort((a, b) => b.stars - a.stars);
}
