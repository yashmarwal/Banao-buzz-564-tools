import React from 'react';
import { notFound } from 'next/navigation';
import { ALL_TOOLS, getToolBySlug } from '@banao/tool-registry';
import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck, Zap, Globe, Share2 } from 'lucide-react';
import { DesktopWorkbench } from '@/components/desktop/DesktopWorkbench';

interface ToolPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  // Pre-generate top 25 core tools for rapid SSG build
  return ALL_TOOLS.slice(0, 25).map(tool => ({
    slug: tool.slug
  }));
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return { title: 'Tool Not Found' };

  return {
    title: `${tool.title} — Free Online PWA Tool | Banao Buzz 564`,
    description: `${tool.description} Runs 100% client-side in the browser with zero user data stored.`,
    keywords: [tool.title, tool.category, ...tool.tags, 'PWA tool', 'free online utility', 'ephemeral tools'],
    openGraph: {
      title: `${tool.title} — Banao Buzz 564`,
      description: tool.description,
      type: 'website',
    }
  };
}

export default async function ToolDetailPage({ params }: ToolPageProps) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool) {
    notFound();
  }

  // Schema.org WebApplication structured data for SEO dominance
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
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Sub-Header */}
      <div className="h-12 border-b border-zinc-800 bg-[#0c0c0e] px-4 md:px-6 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2 text-xs font-mono text-zinc-400 hover:text-white transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All 584 Tools</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-zinc-500 uppercase">{tool.category}</span>
          <span className="text-zinc-600">&bull;</span>
          <span className="text-[11px] font-mono text-emerald-400">100% Client-Side</span>
        </div>
      </div>

      {/* Live Workbench */}
      <div className="flex-1 flex overflow-hidden">
        <DesktopWorkbench initialTool={tool} />
      </div>

      {/* SEO & Technical Overview Section */}
      <section className="border-t border-zinc-800 bg-[#0c0c0e] px-6 py-10 max-w-4xl mx-auto w-full space-y-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white mb-2">
            About {tool.title}
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {tool.description}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded bg-zinc-950 border border-zinc-800 space-y-1">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#ff4400]" />
              <span>Offline First</span>
            </div>
            <p className="text-xs text-zinc-400">Install as PWA and run without network connectivity.</p>
          </div>

          <div className="p-4 rounded bg-zinc-950 border border-zinc-800 space-y-1">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#ff4400]" />
              <span>Zero Retention</span>
            </div>
            <p className="text-xs text-zinc-400">Inputs and files are processed strictly in local browser memory.</p>
          </div>

          <div className="p-4 rounded bg-zinc-950 border border-zinc-800 space-y-1">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#ff4400]" />
              <span>Free Forever</span>
            </div>
            <p className="text-xs text-zinc-400">No subscription fees, no credit limits, and no ads.</p>
          </div>
        </div>

        <div className="pt-4 border-t border-zinc-900 text-xs text-zinc-500 font-mono flex items-center justify-between">
          <span>Tool ID: {tool.slug}</span>
          <span>Banao Buzz 564 Ephemeral Suite</span>
        </div>
      </section>
    </div>
  );
}
