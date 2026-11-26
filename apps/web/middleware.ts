import { NextResponse, type NextRequest } from 'next/server';
import { subdomainAction } from '@/lib/cloud/landing-rules';
import { ROOT_DOMAIN } from '@/lib/site';

/**
 * shop.<our domain> shows the landing page at /s/shop, and only its front page: any other path on a name under our
 * domain goes to the same path on the main site (see subdomainAction). The domain is ROOT_DOMAIN (lib/site.ts,
 * banao-buzz.com), and it needs wildcard DNS (*.banao-buzz.com) pointing at the host. "localhost" always works for
 * trying it locally: shop.localhost:3300.
 */
export function middleware(request: NextRequest) {
  const action = subdomainAction(request.headers.get('host'), request.nextUrl.pathname, [ROOT_DOMAIN, 'localhost']);
  if (action.kind === 'none') return NextResponse.next();
  const url = request.nextUrl.clone();
  if (action.kind === 'rewrite') {
    url.pathname = `/s/${action.slug}`;
    return NextResponse.rewrite(url);
  }
  url.hostname = action.root;
  return NextResponse.redirect(url, 308);
}

// Everything except the page's own files (scripts, fonts, pictures, robots, sitemap, the service worker): those must
// load from the landing address so the page can draw itself.
export const config = { matcher: ['/((?!_next/|fonts/|brand/|.*\\..*).*)'] };
