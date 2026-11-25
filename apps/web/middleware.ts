import { NextResponse, type NextRequest } from 'next/server';
import { slugFromHost } from '@/lib/cloud/landing-rules';

/**
 * shop.<our domain> shows the landing page at /s/shop. Only the front page of a subdomain is rewritten; the root
 * domain, www and the site's own names are left alone. Set NEXT_PUBLIC_ROOT_DOMAIN to the domain (for example
 * banaobuzz.in) once wildcard DNS points at the host. "localhost" always works for trying it locally:
 * shop.localhost:3300.
 */
export function middleware(request: NextRequest) {
  const slug = slugFromHost(request.headers.get('host'), [process.env.NEXT_PUBLIC_ROOT_DOMAIN, 'localhost']);
  if (!slug) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/s/${slug}`;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ['/'] };
