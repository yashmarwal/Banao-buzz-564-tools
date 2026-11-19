import React from 'react';

export const metadata = {
  title: 'Privacy Policy — Banao Buzz Suite',
  description: 'Zero-Retention Privacy Policy for Banao Buzz Suite.',
};

export default function PrivacyPolicyPage() {
  return (
    <article className="space-y-6 text-[#4B5563]">
      <div className="border-b border-[#E2E5EB] pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] mb-2">Zero-Retention Privacy Policy</h1>
        <p className="text-xs font-mono text-[#6B7280] uppercase">Effective Date: November 19, 2026</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827]">1. Core Architecture: Zero Data Retention</h2>
        <p>
          Banao Buzz operates under a strict, verifiable <strong className="text-[#111827]">Zero Data Retention Architecture</strong>. Unlike traditional cloud utility sites that transmit your data to remote cloud servers for analysis, our platform is engineered so that tool operations run 100% client-side in your web browser memory using modern Web Standards (Web Workers, WebAssembly, Web Audio API, and SubtleCrypto).
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827]">2. What We Collect &amp; Store</h2>
        <p>
          Our database strictly restricts persisted records to minimal metadata:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong className="text-[#111827]">Authentication Information:</strong> Your registered email address and user ID for login sessions.</li>
          <li><strong className="text-[#111827]">Feature Usage Counters:</strong> Anonymous aggregated telemetry recording only <em>which tool</em> you accessed and your personal execution count to render your &quot;Most Used Features&quot; list.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827]">3. What We NEVER Collect or Store</h2>
        <div className="p-4 bg-[#F8F9FA] border border-[#E2E5EB] rounded-lg text-xs space-y-2">
          <p className="font-semibold uppercase tracking-wider font-mono text-[11px] text-[#0F62FE]">
            Strict Zero-Retention Guarantee:
          </p>
          <p>&bull; We NEVER store your tool input text, code snippets, numbers, or parameters.</p>
          <p>&bull; We NEVER store or upload uploaded PDF files, images, videos, audio memos, or archives.</p>
          <p>&bull; We NEVER log passwords, hashes, encryption keys, or cryptographic secrets.</p>
          <p>&bull; We NEVER sell, license, or monetize any user usage metrics to third parties or ad networks.</p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827]">4. Local Browser Storage &amp; PWA Caching</h2>
        <p>
          When you install Banao Buzz as a Progressive Web App (PWA), your browser utilizes local CacheStorage to cache application code assets and offline libraries. This data remains solely under your control on your physical device. You may purge this storage at any time through your browser settings.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827]">5. GDPR &amp; CCPA Compliance</h2>
        <p>
          Under the General Data Protection Regulation (GDPR) and California Consumer Privacy Act (CCPA), you retain the right to request deletion of your authentication account. Because we store zero tool data or user history, deletion of your profile permanently purges all traces of your account from our database.
        </p>
      </section>
    </article>
  );
}
