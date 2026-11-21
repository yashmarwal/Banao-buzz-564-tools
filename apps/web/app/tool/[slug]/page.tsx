import React from 'react';
import { notFound } from 'next/navigation';
import { READY_TOOLS, getToolBySlug, getToolsByCategory, getUserCategoryForTool } from '@banao/tool-registry';
import { ToolItem } from '@banao/shared-types';
import { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ToolRunner } from '@/components/ToolRunner';
import { ToolCard } from '@/components/ToolCard';
import { ShieldCheck, Zap, Globe, Heart, HelpCircle, AlertCircle, ArrowRight } from 'lucide-react';
import { FavouriteButton } from './FavouriteButton';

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

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://banaobuzz.com').replace(/\/$/, '');
  const canonicalUrl = `${baseUrl}/tool/${slug}`;
  const fullDescription = `${tool.description} Free, instant, and runs 100% in your browser with zero data uploads.`;

  return {
    title: `${tool.title} — 100% Free & Private Online Tool | Banao Buzz`,
    description: fullDescription,
    keywords: [tool.title, tool.category, ...tool.tags, 'free online tools', 'PWA utility', 'private client tool'],
    alternates: {
      canonical: canonicalUrl
    },
    openGraph: {
      title: `${tool.title} — Free Online Tool | Banao Buzz`,
      description: fullDescription,
      url: canonicalUrl,
      siteName: 'Banao Buzz',
      type: 'website',
      images: [
        {
          url: `${baseUrl}/og-image.png`,
          width: 1200,
          height: 630,
          alt: `${tool.title} — Banao Buzz`
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title: `${tool.title} — Banao Buzz`,
      description: tool.description,
      images: [`${baseUrl}/og-image.png`]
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
      a: `Yes! Banao Buzz is an offline-capable Progressive Web App (PWA). Once you visit the tool, your browser caches the logic so you can use it without an active internet connection.`
    },
    {
      q: `Are there any hidden costs, limits, or watermarks?`,
      a: `No. All utilities on Banao Buzz are 100% free with no sign-up requirements, no subscriptions, no file watermarks, and no artificial daily usage caps.`
    },
    {
      q: `How can I report an issue or suggest a feature?`,
      a: `Click the "Report an Issue" link below. We actively review feedback to keep every utility accurate, simple, and error-free.`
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
    .slice(0, 4);

  const faqs = getToolFaqs(tool);
  const howItWorks = getHowItWorks(tool);

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://banaobuzz.com').replace(/\/$/, '');
  const canonicalUrl = `${baseUrl}/tool/${tool.slug}`;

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

  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col font-sans selection:bg-accent selection:text-white transition-colors duration-150">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Navigation Breadcrumb + Favourite Action */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="flex items-center gap-2 text-xs text-text-muted" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-text-primary transition-colors font-medium">Home</Link>
            <span>/</span>
            <Link href={`/?category=${getUserCategoryForTool(tool)}`} className="hover:text-text-primary transition-colors text-text-secondary font-medium">
              {tool.category}
            </Link>
            <span>/</span>
            <span className="text-text-primary font-bold truncate max-w-[200px] sm:max-w-xs">{tool.title}</span>
          </nav>

          <FavouriteButton toolId={tool.id} toolTitle={tool.title} />
        </div>

        {/* User-Friendly Tool Runner Card */}
        <ToolRunner tool={tool} />

        {/* How It Works Section */}
        <section className="p-6 sm:p-8 rounded-2xl bg-surface border border-border-subtle shadow-sm space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-text-primary flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-accent" />
            <span>How It Works</span>
          </h2>
          <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
            {howItWorks}
          </p>
          <div className="pt-2 text-xs text-text-muted flex items-center gap-2">
            <span className="font-bold text-text-primary">Privacy Guarantee:</span>
            <span>
              {tool.isOnline 
                ? 'Online utility: Encrypted in-transit & zero inputs retained.'
                : 'Runs on your device. Your files and data are not uploaded.'}
            </span>
          </div>
        </section>

        {/* Frequently Asked Questions */}
        <section className="p-6 sm:p-8 rounded-2xl bg-surface border border-border-subtle shadow-sm space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-text-primary">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4 divide-y divide-border-subtle">
            {faqs.map((faq, i) => (
              <div key={i} className={i === 0 ? '' : 'pt-4'}>
                <h3 className="text-xs sm:text-sm font-bold text-text-primary mb-1">
                  {faq.q}
                </h3>
                <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Related Tools in Same Category */}
        {relatedTools.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-text-primary">
                Related {tool.category} Tools
              </h2>
              <Link 
                href={`/?category=${getUserCategoryForTool(tool)}`} 
                className="text-xs text-accent hover:underline font-bold flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {relatedTools.map(rel => (
                <ToolCard key={rel.id} tool={rel} />
              ))}
            </div>
          </section>
        )}

        {/* Report an Issue & Support Bar */}
        <div className="pt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-4 text-xs text-text-muted">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>100% Free &bull; No Sign-Up &bull; No Watermark</span>
          </div>

          <a
            href={`mailto:support@banaobuzz.com?subject=Issue%20Report%3A%20${encodeURIComponent(tool.title)}&body=Tool%20Slug%3A%20${tool.slug}%0A%0ADescription%20of%20issue%3A%0A`}
            className="text-accent hover:underline font-semibold inline-flex items-center gap-1"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Report an issue with this tool</span>
          </a>
        </div>
      </main>

      <Footer />
    </div>
  );
}
