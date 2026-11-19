import React from 'react';

export const metadata = {
  title: 'Acceptable Use Policy — Banao Buzz Suite',
  description: 'Acceptable Use Policy for Banao Buzz Suite.',
};

export default function AcceptableUsePage() {
  return (
    <article className="space-y-6 text-[#4B5563]">
      <div className="border-b border-[#E2E5EB] pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] mb-2">Acceptable Use Policy</h1>
        <p className="text-xs font-mono text-[#6B7280] uppercase">Effective Date: November 19, 2026</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827]">1. Lawful &amp; Ethical Utilization</h2>
        <p>
          You agree to utilize Banao Buzz solely for lawful, authorized purposes. While our client-side cryptographic and developer tools offer enterprise diagnostic capabilities, they may not be used to conduct unauthorized penetration testing, denial-of-service attacks, password cracking against unowned systems, or illicit data exfiltration.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827]">2. Intellectual Property Respect</h2>
        <p>
          You retain full ownership and intellectual property rights over all source code, documents, spreadsheets, images, and data processed through our browser workstation.
        </p>
      </section>
    </article>
  );
}
