import React from 'react';
import { ShieldCheck, Cpu, HardDrive, WifiOff, FileCheck, CheckCircle2 } from 'lucide-react';
import { LEGAL } from '@/lib/legal';

export const metadata = {
  title: 'Data & Privacy Guarantee — Banao Buzz',
  description: 'Verified on-device processing architecture and data security guarantees.',
};

export default function DataGuaranteePage() {
  const pillars = [
    {
      title: 'Local Browser Processing',
      desc: 'All tools run directly inside your web browser. Your input numbers, text payloads, and files are processed in local memory and never transmitted to remote processing servers.',
      icon: Cpu
    },
    {
      title: 'Device Memory Lifecycle',
      desc: 'Raw tool inputs and outputs reside in your browser session. The moment you refresh or close your browser tab, volatile memory buffers are cleared.',
      icon: HardDrive
    },
    {
      title: 'Offline Capability',
      desc: 'Once cached by our PWA Service Worker, ready tools operate with zero internet connectivity required, so while you are offline your data cannot leave your device.',
      icon: WifiOff
    },
    {
      title: 'Auditable Network Traffic',
      desc: 'You can verify our privacy guarantee at any second using standard browser Developer Tools (F12 > Network tab). File operations dispatch 0 upload bytes.',
      icon: FileCheck
    }
  ];

  return (
    <article className="space-y-6 text-text-secondary leading-relaxed">
      <div className="border-b border-border-subtle pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-text-primary mb-2">Data &amp; Privacy Guarantee</h1>
        <p className="text-xs font-semibold text-text-muted uppercase">Last Updated: {LEGAL.updated} · On-Device Execution Proof &amp; Privacy Standards</p>
      </div>

      <p>
        Many online utility websites silently transmit your documents, images, and financial details to third-party cloud servers for processing. Banao Buzz was engineered from day one with an authentic <strong className="text-text-primary">on-device execution model</strong>.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
        {pillars.map((pillar, i) => {
          const Icon = pillar.icon;
          return (
            <div key={i} className="p-4 bg-canvas border border-border-subtle rounded-xl space-y-2">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-accent" />
                <h3 className="text-xs font-bold text-text-primary">{pillar.title}</h3>
              </div>
              <p className="text-xs text-text-secondary leading-normal">{pillar.desc}</p>
            </div>
          );
        })}
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-text-primary">How You Can Verify Our Guarantee</h2>
        <ol className="list-decimal pl-5 space-y-2 text-xs text-text-secondary">
          <li>Open your browser Developer Tools (<kbd className="px-1.5 py-0.5 rounded bg-surface border border-border-subtle font-mono text-[10px]">F12</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border-subtle font-mono text-[10px]">⌘+Option+I</kbd>).</li>
          <li>Navigate to the <strong>Network</strong> tab and filter by <strong>Fetch/XHR</strong>.</li>
          <li>Execute any tool—compress an image, calculate loan amortization, merge PDF files, or generate a QR code.</li>
          <li>Notice that zero outbound file payloads or calculation inputs are dispatched to external servers. File upload payload: <span className="font-bold text-emerald-600">0 Bytes</span>.</li>
        </ol>
      </section>

      <div className="mt-8 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <strong className="block font-bold">100% Client Privacy Guarantee</strong>
          <span>Banao Buzz will never store, inspect, sell, or train upon your private files, financial calculations, source code, or processed documents.</span>
        </div>
      </div>
    </article>
  );
}
