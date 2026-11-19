import React from 'react';

export const metadata = {
  title: 'Acceptable Use Policy — Banao Buzz 564',
  description: 'Rules governing proper and lawful usage of Banao Buzz 564.',
};

export default function AcceptableUsePage() {
  return (
    <article className="space-y-6">
      <div className="border-b border-zinc-800 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-white mb-2">Acceptable Use Policy</h1>
        <p className="text-xs font-mono text-zinc-500 uppercase">Effective Date: November 19, 2026</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">1. Lawful Purpose</h2>
        <p>
          You agree to utilize Banao Buzz 564 solely for lawful personal, educational, commercial, and development purposes. You may not use any tool to violate any local, national, or international law or regulation.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">2. Prohibited Activities</h2>
        <p>You may not use the Platform or any of its tools to:</p>
        <ul className="list-disc pl-5 space-y-1 text-xs">
          <li>Generate, distribute, or inject malicious software, malware, ransomware, or exploits.</li>
          <li>Conduct unauthorized vulnerability scanning, distributed denial of service (DDoS), or automated scraping against our hosting infrastructure or third-party targets.</li>
          <li>Circumvent or tamper with authentication mechanisms, rate limiters, or access controls.</li>
          <li>Generate fraudulent, deceptive, or infringing financial, legal, or governmental documents with intent to defraud.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">3. Enforcement & Account Termination</h2>
        <p>
          Violation of this Acceptable Use Policy may result in the immediate suspension or permanent termination of your account without notice.
        </p>
      </section>
    </article>
  );
}
