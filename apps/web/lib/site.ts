/**
 * The one place that says which address the site lives at. Canonical links, the sitemap, robots.txt, structured data
 * and share pictures all read it, so they can never disagree. Set NEXT_PUBLIC_APP_URL on the host to change it;
 * without it the real address is used.
 */
import { rootDomainFor } from './cloud/landing-url';

export const DEFAULT_SITE_URL = 'https://banao-buzz.com';
export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
/** The domain landing pages hang off (asha-bakery.banao-buzz.com). Set NEXT_PUBLIC_ROOT_DOMAIN only to override it. */
export const ROOT_DOMAIN = rootDomainFor({ explicit: process.env.NEXT_PUBLIC_ROOT_DOMAIN, siteUrl: SITE_URL });
export const SITE_NAME = 'Banao Buzz';
export const SITE_TAGLINE = 'Tools, minus the upload';

/** A full address for a path on this site. "/" gives the home page with its slash, like the canonical link. */
export function absoluteUrl(path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${clean}`;
}
