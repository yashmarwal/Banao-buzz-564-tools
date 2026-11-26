import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LandingPageView } from '@/components/cloud/landing/LandingPageView';
import { fetchPublicLanding } from '@/lib/cloud/landing-server';
import { absoluteUrl, ROOT_DOMAIN } from '@/lib/site';
import { fitDescription, fitTitleText } from '@/lib/seo';

// A page can be edited or hidden at any moment, so it is read fresh for each visit.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await fetchPublicLanding(slug);
  if (!page) return { title: 'Page not found — Banao Buzz', robots: { index: false, follow: false } };
  const title = fitTitleText(page.tagline ? `${page.name} — ${page.tagline}` : page.name);
  const description = fitDescription((page.description || page.tagline || page.name).replace(/\s+/g, ' '));
  // One address per page: the business's own subdomain when the site has one, otherwise the /s/ address. The other
  // way in (a visit through the subdomain or through /s/) points here, so search engines never see two copies.
  const canonical = ROOT_DOMAIN ? `https://${slug}.${ROOT_DOMAIN}/` : absoluteUrl(`/s/${slug}`);
  return { title, description, alternates: { canonical }, openGraph: { title, description, type: 'website', url: canonical } };
}

export default async function LandingRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await fetchPublicLanding(slug);
  if (!page) notFound();
  return <LandingPageView page={page} />;
}
