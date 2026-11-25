import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LandingPageView } from '@/components/cloud/landing/LandingPageView';
import { fetchPublicLanding } from '@/lib/cloud/landing-server';

// A page can be edited or hidden at any moment, so it is read fresh for each visit.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await fetchPublicLanding(slug);
  if (!page) return { title: 'Page not found — Banao Buzz', robots: { index: false, follow: false } };
  const title = page.tagline ? `${page.name} — ${page.tagline}` : page.name;
  const description = (page.description || page.tagline || page.name).replace(/\s+/g, ' ').slice(0, 160);
  return { title, description, openGraph: { title, description, type: 'website' } };
}

export default async function LandingRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await fetchPublicLanding(slug);
  if (!page) notFound();
  return <LandingPageView page={page} />;
}
