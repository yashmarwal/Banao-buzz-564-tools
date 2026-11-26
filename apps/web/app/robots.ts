import { MetadataRoute } from 'next';
import { absoluteUrl, SITE_URL } from '../lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    // Only the server's own endpoints are closed. Private screens (account, forms, polls, trips, games) are kept out of
    // search by a noindex tag on the page itself, which a crawler can only read if it is allowed to open the page.
    rules: { userAgent: '*', allow: '/', disallow: ['/api/'] },
    sitemap: absoluteUrl('/sitemap.xml'),
    host: SITE_URL
  };
}
