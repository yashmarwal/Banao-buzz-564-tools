import React from 'react';

export const metadata = {
  title: 'Cookie Policy — Banao Buzz Suite',
  description: 'Zero Tracking Cookie Policy for Banao Buzz Suite.',
};

export default function CookiePolicyPage() {
  return (
    <article className="space-y-6 text-[#4B5563]">
      <div className="border-b border-[#E2E5EB] pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] mb-2">Cookie &amp; Local Storage Policy</h1>
        <p className="text-xs font-mono text-[#6B7280] uppercase">Effective Date: November 19, 2026</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827]">1. Zero Third-Party Advertising Cookies</h2>
        <p>
          Banao Buzz does not employ third-party advertising cookies, retargeting trackers, Google Analytics pixels, or surveillance scripts.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827]">2. Functional Local Storage Only</h2>
        <p>
          We utilize browser local storage strictly for essential user preferences:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>banao_user_session:</strong> Caches your active user authentication token so you remain logged in across browser sessions.</li>
          <li><strong>banao_usage_metrics:</strong> Stores your local execution counts to render your personal &quot;Most Used Tools&quot; workstation rail.</li>
        </ul>
      </section>
    </article>
  );
}
