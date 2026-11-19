import React from 'react';
import { ShieldCheck, Cpu, HardDrive, WifiOff, FileCheck, CheckCircle2 } from 'lucide-react';

export default function DataGuaranteePage() {
  const pillars = [
    {
      title: 'Local Browser Sandboxing',
      desc: 'All computational engines (WebAssembly, WebGPU, and JS workers) execute directly inside your browser sandbox. No input payloads or files ever touch a remote server.',
      icon: Cpu
    },
    {
      title: 'Volatile RAM Storage Only',
      desc: 'Tool inputs and transformation results reside solely in ephemeral device memory. The moment you close the tab, all buffers are permanently wiped by the operating system.',
      icon: HardDrive
    },
    {
      title: 'Air-Gap & Offline Capability',
      desc: 'Once loaded via Progressive Web App (PWA) caching, 580+ of the 584 tools operate with absolute zero internet access, preventing any accidental background exfiltration.',
      icon: WifiOff
    },
    {
      title: 'Auditable Client Code',
      desc: 'Our browser client contains zero hidden trackers, zero third-party analytics pixels, and zero upload background calls. Inspect network tabs to verify 0 bytes outbound.',
      icon: FileCheck
    }
  ];

  return (
    <article className="space-y-6">
      <div className="border-b border-[#E2E5EB] pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] mb-2">Ephemeral Zero-Retention Guarantee</h1>
        <p className="text-xs font-mono text-[#6B7280] uppercase">Cryptographic &amp; Architectural Proof</p>
      </div>

      <p className="text-[#4B5563]">
        In an era where modern cloud utility sites harvest user files to train third-party AI models or build behavioral ad profiles, Banao Buzz was intentionally architected with a strict <strong className="text-[#111827]">zero-retention, ephemeral-first design</strong>.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
        {pillars.map((pillar, i) => {
          const Icon = pillar.icon;
          return (
            <div key={i} className="p-4 bg-[#F8F9FA] border border-[#E2E5EB] rounded-lg space-y-2">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-[#0F62FE]" />
                <h3 className="text-xs font-bold text-[#111827]">{pillar.title}</h3>
              </div>
              <p className="text-xs text-[#4B5563] leading-normal">{pillar.desc}</p>
            </div>
          );
        })}
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-[#111827]">How You Can Verify This in Your Browser</h2>
        <ol className="list-decimal pl-5 space-y-2 text-[#4B5563]">
          <li>Open your browser Developer Tools (<kbd className="px-1.5 py-0.5 rounded bg-[#F3F4F6] border border-[#E5E7EB] font-mono text-[10px]">F12</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-[#F3F4F6] border border-[#E5E7EB] font-mono text-[10px]">⌘+Option+I</kbd>).</li>
          <li>Navigate to the <strong>Network</strong> tab and check the <strong>Fetch/XHR</strong> filter.</li>
          <li>Execute any tool—compress an image, format a SQL query, calculate loan amortization, or extract PDF pages.</li>
          <li>Observe that zero outbound requests are dispatched to any external host. Total bytes uploaded: <span className="font-mono font-bold text-emerald-600">0 Bytes</span>.</li>
        </ol>
      </section>

      <div className="mt-8 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <strong className="block font-bold">100% Privacy Certification</strong>
          <span>Banao Buzz will never store, inspect, train upon, or transmit your proprietary spreadsheets, code, financial projections, or documents.</span>
        </div>
      </div>
    </article>
  );
}
