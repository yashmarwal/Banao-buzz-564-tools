import React from 'react';
import { ShieldCheck, Lock, Cpu, ServerOff } from 'lucide-react';

export const metadata = {
  title: 'Ephemeral Zero-Retention Guarantee — Banao Buzz 564',
  description: 'Our technical and cryptographic guarantee that user data never touches servers.',
};

export default function DataGuaranteePage() {
  const pillars = [
    {
      icon: Cpu,
      title: '100% In-Browser Execution',
      desc: 'All 560+ tools run through your own CPU and GPU using WebAssembly, Web Workers, and HTML5 Canvas. Your files and keystrokes never leave your browser tabs.'
    },
    {
      icon: ServerOff,
      title: 'Zero Server-Side Storage',
      desc: 'Our backend API has strict middleware that immediately aborts and rejects any payload containing file streams, user inputs, or text content.'
    },
    {
      icon: Lock,
      title: 'Standard Web Crypto',
      desc: 'Hashes, AES-256 ciphers, and passwords utilize the native SubtleCrypto engine. Your master keys and plaintext data remain strictly ephemeral in RAM.'
    },
    {
      icon: ShieldCheck,
      title: 'Verifiable Air-Gap Readiness',
      desc: 'Once the PWA is installed, you can disconnect your Wi-Fi, put your laptop or phone into Airplane Mode, and run the tools completely offline.'
    }
  ];

  return (
    <article className="space-y-6">
      <div className="border-b border-zinc-800 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-white mb-2">Ephemeral Zero-Retention Guarantee</h1>
        <p className="text-xs font-mono text-zinc-500 uppercase">Cryptographic & Architectural Proof</p>
      </div>

      <p className="text-zinc-300">
        In an era where modern cloud apps harvest user files to train third-party AI models or build behavioral ad profiles, Banao Buzz 564 was intentionally designed with an **anti-surveillance, ephemeral-first architecture**.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
        {pillars.map((pillar, i) => {
          const Icon = pillar.icon;
          return (
            <div key={i} className="p-4 bg-zinc-900/50 border border-zinc-800 rounded space-y-2">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-[#ff4400]" />
                <h3 className="text-sm font-semibold text-white">{pillar.title}</h3>
              </div>
              <p className="text-xs text-zinc-400 leading-normal">{pillar.desc}</p>
            </div>
          );
        })}
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">How You Can Verify This Yourself</h2>
        <p>
          You do not have to take our word for it. You can independently verify our data policy at any moment:
        </p>
        <ol className="list-decimal pl-5 space-y-2 text-xs">
          <li>Open your browser&apos;s Developer Tools (Press <code>F12</code> or <code>Cmd+Option+I</code>).</li>
          <li>Navigate to the <strong>Network</strong> tab and check the <strong>Fetch/XHR</strong> filter.</li>
          <li>Execute any tool—format a 5MB JSON file, encrypt an image, or calculate a 30-year mortgage.</li>
          <li>Observe that <strong>zero outbound HTTP requests</strong> transmitting your data are dispatched.</li>
        </ol>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">The Only Exceptions: Tools Marked &quot;Online&quot;</h2>
        <p>
          Out of 560+ tools, only a tiny handful are explicitly tagged with <span className="text-[#ff4400] font-mono text-xs">(Online)</span>. These are tools that by definition require public third-party endpoints:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-xs">
          <li>Live Currency Converter (fetches public central bank exchange rate feeds)</li>
          <li>YouTube Thumbnail Downloader (fetches public YouTube CDN images)</li>
          <li>Open Graph Social Card Checker (queries public meta tags)</li>
        </ul>
        <p>
          Every other tool executes 100% offline inside your local sandbox.
        </p>
      </section>
    </article>
  );
}
