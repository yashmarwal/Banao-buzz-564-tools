import { CLOUD_LIMITS as L } from './limits';

/**
 * Names the site uses for itself. Must be exactly the list in the database (cloud.reserved_slugs); a test checks that.
 */
export const RESERVED_SLUGS = [
  'www', 'app', 'api', 'admin', 'studio', 'tool', 'tools', 'share', 'legal', 'offline', 'play', 'help', 'support',
  'mail', 'email', 'blog', 'static', 'assets', 'cdn', 'status', 'login', 'signin', 'signup', 'logout', 'account',
  'dashboard', 'banao', 'buzz', 'banaobuzz', 'robots', 'sitemap', 'manifest', 'favicon', 'localhost', 'test', 'demo',
  'null', 'undefined', 'root', 'ftp', 'smtp', 'ns1', 'ns2'
] as const;

/** Our brand and our company's name, anywhere in an address (banao-sweets, my-banao, phaseline-labs). Same rule as the database. */
const BRAND_NAME = /banao|phaseline/;

const SLUG_FORMAT = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

export function normalizeSlug(raw: string): string {
  return raw.trim().toLowerCase();
}

/** Why a slug cannot be used (before asking the server whether someone has it), or null. */
export function slugProblem(raw: string): 'invalid' | 'reserved' | null {
  const slug = normalizeSlug(raw);
  if (!SLUG_FORMAT.test(slug)) return 'invalid';
  if ((RESERVED_SLUGS as readonly string[]).includes(slug) || BRAND_NAME.test(slug)) return 'reserved';
  return null;
}

/** Digits only: spaces, dashes, brackets and a plus are allowed when typing, and dropped. */
export function normalizeWhatsapp(raw: string): string {
  return raw.replace(/[\s+\-()]/g, '');
}

export const IMAGE_DATA_URL = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export interface LandingDraft {
  slug: string; name: string; tagline: string; description: string; email: string; whatsapp: string;
}

export type LandingField = 'slug' | 'name' | 'tagline' | 'description' | 'email' | 'whatsapp' | 'contact';

/**
 * The same checks the database makes, so a person is told what to fix before sending. The database still decides
 * (scripts/test-phase23-cloud-app.mjs runs both on the same inputs). Returns the field and a sentence, or null.
 */
export function checkLandingDraft(d: LandingDraft): { field: LandingField; message: string } | null {
  const slug = slugProblem(d.slug);
  if (slug === 'invalid') return { field: 'slug', message: `The address must be ${L.landing_slug_min} to ${L.landing_slug_max} letters, numbers or dashes, and cannot start or end with a dash.` };
  if (slug === 'reserved') return { field: 'slug', message: 'That address is used by the site itself. Please choose another.' };
  const name = d.name.trim();
  if (name === '' || name.length > L.landing_name_chars) return { field: 'name', message: `Give your page a name of up to ${L.landing_name_chars} characters.` };
  if (d.tagline.trim().length > L.landing_tagline_chars) return { field: 'tagline', message: `The tagline can be up to ${L.landing_tagline_chars} characters.` };
  if (d.description.trim().length > L.landing_description_chars) return { field: 'description', message: `The description can be up to ${L.landing_description_chars} characters.` };
  const email = d.email.trim();
  if (email !== '' && (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email))) return { field: 'email', message: 'That email address does not look right.' };
  const wa = normalizeWhatsapp(d.whatsapp);
  if (wa !== '' && !/^[1-9][0-9]{7,14}$/.test(wa)) return { field: 'whatsapp', message: 'Type the WhatsApp number with its country code first, for example 919876543210. Digits only, 8 to 15 of them.' };
  if (email === '' && wa === '') return { field: 'contact', message: 'Add an email address or a WhatsApp number so people can reach you.' };
  return null;
}

/**
 * The subdomain a request is for, or null. "shop.example.com" with root "example.com" is "shop". The bare root, "www"
 * and the site's own names are not pages. Plain "localhost" works as a root for trying it locally (shop.localhost:3300).
 */
export function slugFromHost(host: string | null | undefined, roots: (string | null | undefined)[]): string | null {
  if (!host) return null;
  const hostname = host.toLowerCase().replace(/:\d+$/, '');
  for (const root of roots) {
    if (!root) continue;
    const r = root.toLowerCase().replace(/:\d+$/, '');
    if (hostname.length <= r.length + 1 || !hostname.endsWith(`.${r}`)) continue;
    const label = hostname.slice(0, -(r.length + 1));
    if (label.includes('.')) return null; // only one level: shop.example.com, not a.b.example.com
    return slugProblem(label) === null ? label : null;
  }
  return null;
}

export type SubdomainAction =
  | { kind: 'none' }
  | { kind: 'rewrite'; slug: string }
  | { kind: 'redirect'; root: string };

/**
 * What to do with a request, from its host and path. A name under our domain (shop.example.com) is only for the
 * landing page at its front page: that is shown, and every other path (the Studio, the tools, the API) sends people
 * to the same path on the main site, so a made-up name never shows the whole app. Names that can never be a page
 * (app, banao-sweets, a.b) also go to the main site. The main site, www and any other host are left alone.
 */
export function subdomainAction(host: string | null | undefined, pathname: string, roots: (string | null | undefined)[]): SubdomainAction {
  if (!host) return { kind: 'none' };
  const hostname = host.toLowerCase().replace(/:\d+$/, '');
  for (const root of roots) {
    if (!root) continue;
    const r = root.toLowerCase().replace(/:\d+$/, '');
    if (hostname.length <= r.length + 1 || !hostname.endsWith(`.${r}`)) continue;
    if (hostname.slice(0, -(r.length + 1)) === 'www') return { kind: 'none' }; // the host redirects www to the main site
    if (pathname === '/') {
      const slug = slugFromHost(host, roots);
      if (slug) return { kind: 'rewrite', slug };
    }
    return { kind: 'redirect', root: r };
  }
  return { kind: 'none' };
}
