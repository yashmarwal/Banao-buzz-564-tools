import React from 'react';
import { notFound } from 'next/navigation';
import { ALL_TOOLS, getToolBySlug, getToolsByCategory } from '@banao/tool-registry';
import { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ToolRunner } from '@/components/ToolRunner';
import { ToolCard } from '@/components/ToolCard';
import { ArrowLeft, ShieldCheck, Zap, Globe, Sparkles } from 'lucide-react';

interface ToolPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return ALL_TOOLS.slice(0, 25).map(tool => ({
    slug: tool.slug
  }));
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return { title: 'Tool Not Found' };

  return {
    title: `${tool.title} — Enterprise Online PWA Tool | Banao Buzz`,
    description: `${tool.description} Runs 100% in-browser with zero file storage and zero data retention.`,
    keywords: [tool.title, tool.category, ...tool.tags, 'PWA tools', 'online utility'],
    openGraph: {
      title: `${tool.title} — Banao Buzz Suite`,
      description: tool.description,
      type: 'website'
    }
  };
}

export default async function ToolDetailPage({ params }: ToolPageProps) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);

  if (!tool) {
    notFound();
  }

  const relatedTools = getToolsByCategory(tool.categoryId)
    .filter(t => t.id !== tool.id)
    .slice(0, 4);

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

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-[#6B7280] font-mono">
          <Link href="/" className="hover:text-[#111827] transition-colors">Suite</Link>
          <span>/</span>
          <span className="text-[#4B5563]">{tool.category}</span>
          <span>/</span>
          <span className="text-[#111827] font-semibold truncate">{tool.title}</span>
        </nav>

        {/* User-Friendly Tool Runner Card */}
        <ToolRunner tool={tool} />

        {/* Related Tools in Same Category */}
        {relatedTools.length > 0 && (
          <section className="pt-8 border-t border-[#E2E5EB] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#111827] tracking-tight">
                Related {tool.category} Applications
              </h2>
              <Link 
                href={`/?category=${tool.categoryId}`} 
                className="text-xs text-[#0F62FE] hover:underline font-semibold"
              >
                View all in category &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {relatedTools.map(rel => (
                <ToolCard key={rel.id} tool={rel} />
              ))}
            </div>
          </section>
        )}

        {/* Enterprise Architecture Notes */}
        <section className="pt-8 border-t border-[#E2E5EB] grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[#4B5563]">
          <div className="p-4 rounded-lg bg-white border border-[#E2E5EB] shadow-enterprise space-y-2">
            <h3 className="font-bold text-[#111827] text-sm flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#0F62FE]" />
              <span>Client Memory Execution</span>
            </h3>
            <p className="leading-relaxed">
              This utility is executed strictly within your client browser session. No data or files are transmitted to external servers.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-white border border-[#E2E5EB] shadow-enterprise space-y-2">
            <h3 className="font-bold text-[#111827] text-sm flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Zero Server Logging</span>
            </h3>
            <p className="leading-relaxed">
              Inputs exist only in ephemeral RAM. When the tab is refreshed or closed, all in-memory buffers are cleanly destroyed.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-white border border-[#E2E5EB] shadow-enterprise space-y-2">
            <h3 className="font-bold text-[#111827] text-sm flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-[#0F62FE]" />
              <span>PWA Offline Support</span>
            </h3>
            <p className="leading-relaxed">
              Install Banao Buzz to your device home screen and run this utility in complete air-gap mode without WiFi or mobile data.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
