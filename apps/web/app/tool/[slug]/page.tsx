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
    title: `${tool.title} — Free Online PWA Tool | Banao Buzz`,
    description: `${tool.description} Runs 100% in-browser with zero file storage and zero data retention.`,
    keywords: [tool.title, tool.category, ...tool.tags, 'PWA tools', 'online utility'],
    openGraph: {
      title: `${tool.title} — Banao Buzz 564`,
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

  // Related tools from the same category
  const relatedTools = getToolsByCategory(tool.categoryId)
    .filter(t => t.id !== tool.id)
    .slice(0, 4);

  // Schema.org WebApplication markup for search visibility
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
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col font-sans selection:bg-[#ff4400] selection:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-zinc-500 font-mono">
          <Link href="/" className="hover:text-white transition-colors">Tools</Link>
          <span>/</span>
          <span className="text-zinc-400">{tool.category}</span>
          <span>/</span>
          <span className="text-white font-medium truncate">{tool.title}</span>
        </nav>

        {/* User-Friendly Tool Runner Card */}
        <ToolRunner tool={tool} />

        {/* Related Tools in Same Category */}
        {relatedTools.length > 0 && (
          <section className="pt-8 border-t border-zinc-800 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white tracking-tight">
                Related {tool.category} Tools
              </h2>
              <Link 
                href={`/?category=${tool.categoryId}`} 
                className="text-xs text-[#ff4400] hover:underline font-medium"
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

        {/* How It Works & Privacy Guarantee */}
        <section className="pt-8 border-t border-zinc-800 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-zinc-400">
          <div className="p-4 rounded-lg bg-[#0c0c0e] border border-zinc-800 space-y-2">
            <h3 className="font-semibold text-white text-sm flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#ff4400]" />
              <span>100% In-Browser Execution</span>
            </h3>
            <p className="leading-relaxed">
              This utility is executed strictly within your client browser session. No data, files, or sensitive values are transmitted to or stored on external servers.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#0c0c0e] border border-zinc-800 space-y-2">
            <h3 className="font-semibold text-white text-sm flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Zero-Retention Policy</span>
            </h3>
            <p className="leading-relaxed">
              Your inputs exist only in temporary device memory. As soon as you navigate away, all data is automatically erased.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#0c0c0e] border border-zinc-800 space-y-2">
            <h3 className="font-semibold text-white text-sm flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-[#ff4400]" />
              <span>Installable PWA</span>
            </h3>
            <p className="leading-relaxed">
              You can install Banao Buzz to your device home screen and run this tool completely offline without an internet connection.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
