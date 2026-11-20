import React from 'react';

export const metadata = {
  title: 'Acceptable Use Policy — Banao Buzz',
  description: 'Acceptable Use Policy for Banao Buzz.',
};

export default function AcceptableUsePage() {
  return (
    <article className="space-y-6 text-text-secondary">
      <div className="border-b border-border-subtle pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-text-primary mb-2">Acceptable Use Policy</h1>
        <p className="text-xs font-semibold text-text-muted uppercase">Effective Date: November 19, 2026</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">1. Lawful &amp; Ethical Utilization</h2>
        <p>
          You agree to utilize Banao Buzz solely for lawful, authorized purposes. While our client-side utilities offer diagnostic capabilities, they may not be used to conduct unauthorized penetration testing, denial-of-service attacks, password cracking against unowned systems, or illicit data exfiltration.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">2. Intellectual Property Respect</h2>
        <p>
          You retain full ownership and intellectual property rights over all source code, documents, spreadsheets, images, and data processed through our browser tools.
        </p>
      </section>
    </article>
  );
}
