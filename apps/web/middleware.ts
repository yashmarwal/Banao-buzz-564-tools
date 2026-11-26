import { NextResponse, type NextRequest } from 'next/server';
import { slugFromHost } from '@/lib/cloud/landing-rules';
import { ROOT_DOMAIN } from '@/lib/site';

/**
 * shop.<our domain> shows the landing page at /s/shop. Only the front page of a subdomain is rewritten; the root
 * domain, www and the site's own names are left alone. The domain is ROOT_DOMAIN (lib/site.ts, banao-buzz.com), and
 * it needs wildcard DNS (*.banao-buzz.com) pointing at the host. "localhost" always works for trying it locally:
 * shop.localhost:3300.
 */
export function middleware(request: NextRequest) {
  const slug = slugFromHost(request.headers.get('host'), [ROOT_DOMAIN, 'localhost']);
  if (!slug) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/s/${slug}`;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ['/'] };
