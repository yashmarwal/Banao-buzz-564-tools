import React from 'react';
import { notFound } from 'next/navigation';
import { READY_TOOLS, getToolBySlug, getToolsByCategory } from '@banao/tool-registry';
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

  return {
    title: `${tool.title} — Free Online Tool | Banao Buzz`,
    description: `${tool.description} Free, instant, and runs 100% in your browser with zero data uploads.`,
    keywords: [tool.title, tool.category, ...tool.tags, 'free online tools', 'PWA utility', 'private client tool'],
    openGraph: {
      title: `${tool.title} — Banao Buzz`,
      description: tool.description,
      type: 'website'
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
        ? `The calculator computes results instantly in your browser using verified standard mathematical and financial formulas. Computations occur entirely in local device memory.`
        : isPdf 
        ? `All PDF processing is executed locally in your browser RAM using modern WebAssembly and PDF standards. Your documents are never uploaded to an external server.`
        : isImg
        ? `Image compression, transformation, and analysis run directly on your device via HTML5 Canvas and browser Web APIs without remote processing.`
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

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.title,
    description: tool.description,
    applicationCategory: tool.category,
    operatingSystem: 'All',
    browserRequirements: 'Requires JavaScript and HTML5 Web Standards',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD'
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col font-sans selection:bg-[#0F62FE] selection:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Navigation Breadcrumb + Favourite Action */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="flex items-center gap-2 text-xs text-[#6B7280]">
            <Link href="/" className="hover:text-[#111827] transition-colors font-medium">Home</Link>
            <span>/</span>
            <Link href={`/?category=${tool.categoryId}`} className="hover:text-[#111827] transition-colors text-[#4B5563]">
              {tool.category}
            </Link>
            <span>/</span>
            <span className="text-[#111827] font-semibold truncate max-w-[200px] sm:max-w-xs">{tool.title}</span>
          </nav>

          <FavouriteButton toolId={tool.id} toolTitle={tool.title} />
        </div>

        {/* User-Friendly Tool Runner Card */}
        <ToolRunner tool={tool} />

        {/* How It Works Section */}
        <section className="p-6 rounded-xl bg-white border border-[#E2E5EB] shadow-enterprise space-y-3">
          <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#0F62FE]" />
            <span>How It Works</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
            {howItWorks}
          </p>
          <div className="pt-2 text-xs text-[#6B7280] flex items-center gap-2">
            <span className="font-semibold text-[#111827]">Privacy Guarantee:</span>
            <span>
              {tool.isOnline 
                ? 'Online tool: Requests are securely encrypted in-transit and not retained.'
                : 'Runs in your browser. Your files and data are not uploaded.'}
            </span>
          </div>
        </section>

        {/* Frequently Asked Questions */}
        <section className="p-6 rounded-xl bg-white border border-[#E2E5EB] shadow-enterprise space-y-4">
          <h2 className="text-base font-bold text-[#111827]">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4 divide-y divide-[#F1F3F7]">
            {faqs.map((faq, i) => (
              <div key={i} className={i === 0 ? '' : 'pt-4'}>
                <h3 className="text-xs sm:text-sm font-semibold text-[#111827] mb-1">
                  {faq.q}
                </h3>
                <p className="text-xs text-[#4B5563] leading-relaxed">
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
              <h2 className="text-base font-bold text-[#111827]">
                Related {tool.category} Tools
              </h2>
              <Link 
                href={`/?category=${tool.categoryId}`} 
                className="text-xs text-[#0F62FE] hover:underline font-semibold flex items-center gap-1"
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
        <div className="pt-4 border-t border-[#E2E5EB] flex flex-wrap items-center justify-between gap-4 text-xs text-[#6B7280]">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>100% Free &bull; No Sign-Up &bull; No Watermark</span>
          </div>

          <a
            href={`mailto:support@banaobuzz.com?subject=Issue%20Report%3A%20${encodeURIComponent(tool.title)}&body=Tool%20Slug%3A%20${tool.slug}%0A%0ADescription%20of%20issue%3A%0A`}
            className="text-[#0F62FE] hover:underline font-medium inline-flex items-center gap-1"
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
