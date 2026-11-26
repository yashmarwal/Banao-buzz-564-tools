import React from 'react';
import { notFound } from 'next/navigation';
import { READY_TOOLS, getToolBySlug, getToolsByCategory, getUserCategoryForTool, isMostSearched } from '@banao/tool-registry';
import { ToolItem } from '@banao/shared-types';
import { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ToolRunner } from '@/components/ToolRunner';
import { ToolCard } from '@/components/ToolCard';
import { ShieldCheck, Zap, Globe, HelpCircle, AlertCircle, ArrowRight, Lock, WifiOff } from 'lucide-react';
import { FavouriteButton } from './FavouriteButton';
import { Disclosure } from '@/components/ui/Disclosure';
import { Reveal } from '@/components/motion/Reveal';
import { absoluteUrl, SITE_NAME } from '@/lib/site';
import { toolDescription, toolTitle } from '@/lib/seo';
import { LEGAL } from '@/lib/legal';

interface ToolPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return READY_TOOLS.map(tool => ({
    slug: tool.slug
  }));
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool || tool.status === 'hidden') return { title: 'Tool Not Found — Banao Buzz' };

  const canonicalUrl = absoluteUrl(`/tool/${slug}`);
  const fullDescription = toolDescription(tool.description);
  const title = toolTitle(tool.title);

  return {
    title,
    description: fullDescription,
    keywords: [tool.title, tool.category, ...tool.tags, 'free online tools', 'PWA utility', 'private client tool'],
    alternates: {
      canonical: canonicalUrl
    },
    openGraph: {
      title,
      description: fullDescription,
      url: canonicalUrl,
      siteName: SITE_NAME,
      type: 'website',
      images: [
        {
          url: absoluteUrl('/og-image.png'),
          width: 1200,
          height: 630,
          alt: `${tool.title} — Banao Buzz`
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: fullDescription,
      images: [absoluteUrl('/og-image.png')]
    }
  };
}

function getToolFaqs(tool: ToolItem) {
  const isCalc = tool.categoryId.includes('calculator') || tool.engineType === 'calculator';
  const isPdf = tool.categoryId.includes('pdf');
  const isImg = tool.categoryId.includes('image');

  return [
    {
      q: `How does the ${tool.title} calculate results?`,
      a: isCalc
        ? `The calculator computes results instantly in your browser using verified standard mathematical and financial formulas. Computations occur entirely on your local device.`
        : isPdf
        ? `All PDF processing is executed locally directly on your device. Your documents are never uploaded to any server.`
        : isImg
        ? `Image compression, transformation, and analysis run directly on your device without remote processing.`
        : `All processing executes client-side using standard web APIs, ensuring instant results without server latency or data collection.`
    },
    {
      q: `Is my data private and secure?`,
      a: tool.isOnline
        ? `This online utility processes your request via a secure, encrypted connection and never retains your input or parameters on persistent storage.`
        : `Yes, 100%. This tool operates with zero server uploads. All inputs, files, and outputs exist solely in your local browser session and are cleared when you refresh or close the tab.`
    },
    {
      q: `Can I use this tool offline on mobile?`,
      a: `Yes. Banao Buzz is an offline-capable Progressive Web App. Once you visit the tool, your browser caches the logic so you can use it without an active internet connection.`
    },
    {
      q: `Are there any hidden costs, limits, or watermarks?`,
      a: `No. Every utility on Banao Buzz is free. You only need a free account (Google or email) to run a tool. No subscription, no file watermark, and no daily usage cap.`
    },
    {
      q: `How can I report an issue or suggest a feature?`,
      a: `Use the "Report an issue" link in the sidebar. We review feedback to keep every utility accurate, simple, and error-free.`
    }
  ];
}

function getHowItWorks(tool: ToolItem) {
  if (tool.categoryId.includes('calculator') || tool.engineType === 'calculator') {
    return `Enter your input values in the designated fields above. The calculator validates each number in real-time and applies official mathematical formulas to compute your results. You can copy the calculated values directly to your clipboard or reset the inputs at any time.`;
  }
  if (tool.categoryId.includes('pdf')) {
    return `Select or drop your PDF documents into the drop zone. The tool inspects your document structure locally in your browser's memory, applies the selected operations, and generates a clean, downloadable PDF file without sending any data over the internet.`;
  }
  if (tool.categoryId.includes('image')) {
    return `Upload or drag-and-drop your image file. The browser processes image pixels locally using HTML5 Canvas and client-side encoding algorithms, allowing you to preview the result and download optimized assets immediately.`;
  }
  return `Provide your text, data, or file input in the field above and click run. The tool processes your data client-side in memory and presents clean, human-readable results ready to copy or download.`;
}

export default async function ToolDetailPage({ params }: ToolPageProps) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool || tool.status === 'hidden') {
    notFound();
  }

  const relatedTools = getToolsByCategory(tool.categoryId)
    .filter(t => t.id !== tool.id)
    .slice(0, 3);

  const faqs = getToolFaqs(tool);
  const howItWorks = getHowItWorks(tool);
  const userCategory = getUserCategoryForTool(tool);

  const canonicalUrl = absoluteUrl(`/tool/${tool.slug}`);
  const categoryUrl = absoluteUrl(`/categories/${userCategory}`);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': ['SoftwareApplication', 'WebApplication'],
    name: tool.title,
    description: tool.description,
    applicationCategory: tool.category,
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript and HTML5 Web Standards',
    url: canonicalUrl,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD'
    },
    featureList: [
      '100% Client-Side In-Browser Execution',
      'Zero Server Uploads & Complete Privacy',
      'Offline Capable Progressive Web App'
    ]
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'All tools', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: tool.category, item: categoryUrl },
      { '@type': 'ListItem', position: 3, name: tool.title, item: canonicalUrl }
    ]
  };

  const reportHref = `mailto:${LEGAL.email}?subject=Issue%20Report%3A%20${encodeURIComponent(tool.title)}&body=Tool%20Slug%3A%20${tool.slug}%0A%0ADescription%20of%20issue%3A%0A`;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-text-primary selection:bg-accent selection:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <Navbar />

      <main className="flex-1">
        <div className="container-page pb-24 pt-6 lg:pb-16 lg:pt-10">

          {/* Breadcrumb */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav className="flex min-w-0 items-center gap-2 text-[12px] text-text-muted" aria-label="Breadcrumb">
              <Link href="/" className="shrink-0 font-medium transition-colors hover:text-text-primary">Tools</Link>
              <span className="hidden text-border-strong sm:inline">/</span>
              <Link
                href={`/categories/${userCategory}`}
                className="hidden shrink-0 font-medium transition-colors hover:text-text-primary sm:inline"
              >
                {tool.category}
              </Link>
              <span className="hidden text-border-strong sm:inline">/</span>
              <span className="truncate font-medium text-text-primary">{tool.title}</span>
            </nav>

            <div className="flex items-center gap-2">
              {isMostSearched(tool.slug) && (
                <span className="sticker bg-pop-sun text-[9.5px] uppercase text-pop-ink">
                  Most searched
                </span>
              )}
              <FavouriteButton toolId={tool.id} toolTitle={tool.title} />
            </div>
          </div>

          <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">

            <div className="min-w-0 space-y-6">
              <ToolRunner tool={tool} />

              <Reveal>
                <Disclosure
                  className="toon rounded-2xl bg-surface p-5 sm:p-6"
                  summaryClassName="font-display text-[15px] font-extrabold text-text-primary"
                  summary={
                    <span className="flex items-center gap-2">
                      <HelpCircle className="h-4 w-4 text-accent" aria-hidden="true" />
                      How it works
                    </span>
                  }
                >
                  <p className="mt-3 text-[13px] leading-relaxed text-text-secondary">
                    {howItWorks}
                  </p>
                  <div className="mt-4 flex items-start gap-2 rounded-xl border-2 border-border-subtle bg-canvas p-3 text-[12px] text-text-secondary">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                      <strong className="font-bold text-text-primary">Privacy guarantee: </strong>
                      {tool.isOnline
                        ? 'Encrypted in transit and no inputs retained.'
                        : 'Runs on your device. Files and data are not uploaded.'}
                    </span>
                  </div>
                </Disclosure>
              </Reveal>

              <Reveal>
                <section className="toon rounded-2xl bg-surface p-5 sm:p-6">
                  <h2 className="font-display text-[15px] font-extrabold text-text-primary">Frequently asked questions</h2>
                  <div className="mt-2 divide-y-2 divide-border-subtle">
                    {faqs.map((faq, i) => (
                      <Disclosure
                        key={i}
                        className="py-3 first:pt-0 last:pb-0"
                        summaryClassName="text-[13px] font-bold text-text-primary"
                        summary={faq.q}
                      >
                        <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">{faq.a}</p>
                      </Disclosure>
                    ))}
                  </div>
                </section>
              </Reveal>

              {relatedTools.length > 0 && (
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-[15px] font-semibold text-text-primary">
                      Related {tool.category.toLowerCase()} tools
                    </h2>
                    <Link
                      href={`/categories/${userCategory}`}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-accent hover:underline"
                    >
                      View all <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                  <div className="stagger-in grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {relatedTools.map(rel => (
                      <ToolCard key={rel.id} tool={rel} />
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Desktop sidebar */}
            <aside className="hidden space-y-4 lg:sticky lg:top-24 lg:block">
              <div className="toon rounded-2xl bg-surface p-5">
                <p className="eyebrow mb-3">At a glance</p>
                <dl className="space-y-3 text-[12px]">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-text-muted">Category</dt>
                    <dd className="text-right font-medium text-text-primary">{tool.category}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-text-muted">Processing</dt>
                    <dd className="inline-flex items-center gap-1.5 font-medium text-text-primary">
                      {tool.isOnline ? <Globe className="h-3.5 w-3.5" /> : <Zap className="h-3.5 w-3.5" />}
                      {tool.isOnline ? 'Online' : 'On device'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-text-muted">Price</dt>
                    <dd className="font-medium text-text-primary">Free</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-text-muted">Offline</dt>
                    <dd className="font-medium text-text-primary">Yes</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-text-muted">Account</dt>
                    <dd className="font-medium text-text-primary">Free, to run tools</dd>
                  </div>
                </dl>
              </div>

              <div className="toon rounded-2xl bg-[#E4FBF1] p-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-pop-ink bg-pop-mint text-pop-ink dark:border-black">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <p className="mt-3 text-[12px] font-semibold text-text-primary">Private by default</p>
                <p className="mt-1 text-[12px] leading-relaxed text-text-secondary">
                  Your inputs stay in browser memory. Nothing is stored on a server.
                </p>
                <Link
                  href="/legal/data-guarantee"
                  className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-accent hover:underline"
                >
                  Privacy guarantee <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              <a
                href={reportHref}
                className="flex items-center gap-2 rounded-xl border-2 border-pop-ink bg-surface px-4 py-3 text-[12px] font-bold text-text-secondary shadow-toon-sm transition-transform hover:-translate-y-0.5 dark:border-black"
              >
                <AlertCircle className="h-4 w-4" />
                Report an issue with this tool
              </a>

              <p className="px-1 text-[11px] leading-relaxed text-text-muted">
                Free · No watermark · Works on mobile and desktop
              </p>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
