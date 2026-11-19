import React from 'react';

export const metadata = {
  title: 'Privacy Policy — Banao Buzz 564',
  description: 'Zero-Retention Privacy Policy for Banao Buzz 564.',
};

export default function PrivacyPolicyPage() {
  return (
    <article className="space-y-6">
      <div className="border-b border-zinc-800 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-white mb-2">Privacy Policy</h1>
        <p className="text-xs font-mono text-zinc-500 uppercase">Effective Date: November 19, 2026</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">1. Core Architecture: Zero Data Retention</h2>
        <p>
          Banao Buzz 564 operates under a strict, verifiable <strong>Zero Data Retention Architecture</strong>. Unlike traditional software-as-a-service providers that upload your data to remote cloud servers for analysis, our platform is engineered so that tool operations run 100% client-side in your web browser memory using modern Web Standards (Web Workers, WebAssembly, Web Audio API, and SubtleCrypto).
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">2. What We Collect & Store</h2>
        <p>
          Our database (hosted on Supabase) strictly restricts persisted records to the following minimal parameters:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Authentication Information:</strong> Your registered email address, encrypted authentication tokens, and user ID managed via Supabase Auth.</li>
          <li><strong>Feature Usage Counters:</strong> Anonymous aggregated telemetry recording only <em>which tool</em> you accessed and your personal execution count (e.g., &quot;User 42 ran JSON Formatter 14 times&quot;) to render your &quot;Most Used Features&quot; dashboard.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">3. What We NEVER Collect or Store</h2>
        <div className="p-4 bg-zinc-900/80 border border-zinc-800 rounded text-xs space-y-2">
          <p className="font-semibold text-white uppercase tracking-wider font-mono text-[11px] text-[#ff4400]">
            Strict Zero-Retention Guarantee:
          </p>
          <p>&bull; We NEVER store your tool input text, code snippets, numbers, or parameters.</p>
          <p>&bull; We NEVER store or upload uploaded PDF files, images, videos, audio memos, or archives.</p>
          <p>&bull; We NEVER log passwords, hashes, encryption keys, or cryptographic secrets.</p>
          <p>&bull; We NEVER sell, license, or monetize any user usage metrics to third parties or ad networks.</p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">4. Local Browser Storage & PWA Caching</h2>
        <p>
          When you install Banao Buzz 564 as a Progressive Web App (PWA), your browser utilizes local CacheStorage and IndexedDB to cache application code assets and offline libraries. This data remains solely under your control on your physical device. You may purge this storage at any time through your browser settings or our built-in Storage Inspector tool.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">5. GDPR & CCPA Compliance</h2>
        <p>
          Under the General Data Protection Regulation (GDPR) and California Consumer Privacy Act (CCPA), you retain the right to request deletion of your authentication account. Because we store zero tool data or user history, deletion of your profile permanently purges all traces of your account from our database.
        </p>
      </section>
    </article>
  );
}
