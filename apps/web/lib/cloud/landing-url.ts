/**
 * Where a landing page lives. On the real site it is <name>.<our domain> (asha-bakery.banao-buzz.com); the older
 * <our domain>/s/<name> keeps working too. While trying the site on a computer or a test copy (a host that is not
 * under our domain) a subdomain would not open, so there the /s/ address is the main one.
 */

/** The domain pages hang off: the one set on purpose, else the site address's own domain; none for localhost or a bare IP. */
export function rootDomainFor({ explicit, siteUrl }: { explicit?: string | null; siteUrl: string }): string | null {
  const set = (explicit ?? '').trim().toLowerCase();
  if (set) return set;
  try {
    const host = new URL(siteUrl).hostname.toLowerCase().replace(/^www\./, '');
    return host === 'localhost' || /^[\d.]+$/.test(host) || !host.includes('.') ? null : host;
  } catch {
    return null;
  }
}

export interface LandingAddresses {
  /** The address a person should share and open. */
  primary: string;
  /** <name>.<domain>, or null when this host cannot serve subdomains. */
  subdomain: string | null;
  /** <this site>/s/<name>, which always works. */
  path: string;
}

export function landingAddresses(slug: string, { origin, rootDomain }: { origin: string; rootDomain: string | null }): LandingAddresses {
  const path = `${origin}/s/${slug}`;
  let host = '';
  try { host = new URL(origin).hostname.toLowerCase(); } catch { /* no origin while rendering on the server */ }
  const onOurDomain = !!rootDomain && !!host && (host === rootDomain || host.endsWith(`.${rootDomain}`));
  const subdomain = onOurDomain ? `https://${slug}.${rootDomain}` : null;
  return { primary: subdomain ?? path, subdomain, path };
}
