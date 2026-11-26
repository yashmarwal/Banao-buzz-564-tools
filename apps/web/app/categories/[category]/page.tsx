import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ACTIVE_USER_CATEGORIES, getToolsByUserCategory } from '@banao/tool-registry';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ToolCard } from '@/components/ToolCard';
import { absoluteUrl } from '@/lib/site';
import { categoryDescription, categoryTitle } from '@/lib/seo';

interface CategoryPageProps {
  params: Promise<{ category: string }>;
}

export function generateStaticParams() {
  return ACTIVE_USER_CATEGORIES.map((c) => ({ category: c.id }));
}

function find(id: string) {
  return ACTIVE_USER_CATEGORIES.find((c) => c.id === id);
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  const cat = find(category);
  if (!cat) return { title: 'Not found — Banao Buzz' };
  const title = categoryTitle(cat.name);
  const description = categoryDescription(cat.description, cat.toolCount);
  const url = absoluteUrl(`/categories/${cat.id}`);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'Banao Buzz', type: 'website', images: [{ url: absoluteUrl('/og-image.png'), width: 1200, height: 630, alt: `${cat.name}: Banao Buzz` }] },
    twitter: { card: 'summary_large_image', title, description, images: [absoluteUrl('/og-image.png')] }
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category } = await params;
  const cat = find(category);
  if (!cat) notFound();
  const tools = getToolsByUserCategory(cat.id);
  const others = ACTIVE_USER_CATEGORIES.filter((c) => c.id !== cat.id);
  const url = absoluteUrl(`/categories/${cat.id}`);

  const collectionLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${cat.name}: free online tools`,
    description: cat.description,
    url,
    isPartOf: { '@type': 'WebSite', name: 'Banao Buzz', url: absoluteUrl('/') },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: tools.length,
      itemListElement: tools.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.title, url: absoluteUrl(`/tool/${t.slug}`) }))
    }
  };
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'All tools', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: cat.name, item: url }
    ]
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-text-primary">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <Navbar />
      <main className="flex-1">
        <div className="container-page py-8 sm:py-12">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[12px] text-text-muted">
            <Link href="/" className="font-medium hover:text-text-primary">All tools</Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-text-primary">{cat.name}</span>
          </nav>

          <header className="mb-8 max-w-3xl">
            <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{cat.name}: free tools that run in your browser</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-text-secondary">{cat.description}</p>
            <p className="mt-2 text-[15px] leading-relaxed text-text-secondary">
              {tools.length} free {tools.length === 1 ? 'tool' : 'tools'} in this group. Everything is processed on your own device, so your files and numbers are never uploaded. You need a free account to run a tool, and there are no watermarks or daily limits.
            </p>
          </header>

          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label={`${cat.name} tools`}>
            {tools.map((tool) => (
              <li key={tool.id}>
                <ToolCard tool={tool} />
              </li>
            ))}
          </ul>

          <section className="mt-12" aria-labelledby="more-groups">
            <h2 id="more-groups" className="font-display text-lg font-extrabold">More groups of tools</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {others.map((c) => (
                <li key={c.id}>
                  <Link href={`/categories/${c.id}`} className="inline-flex min-h-[44px] items-center rounded-full border-2 border-pop-ink bg-surface px-4 text-[13px] font-bold shadow-toon-sm focus-ring dark:border-black">
                    {c.name} <span className="ml-1.5 text-text-muted">({c.toolCount})</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
