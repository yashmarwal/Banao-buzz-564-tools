import React from 'react';
import Link from 'next/link';
import { LEGAL } from '@/lib/legal';

export const metadata = {
  title: 'Acceptable Use Policy — Banao Buzz',
  description: 'What you may and may not do with Banao Buzz, including landing pages, forms, polls, trips and games.',
};

const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="text-base font-bold text-text-primary">{children}</h2>;

export default function AcceptableUsePage() {
  return (
    <article className="space-y-6 text-text-secondary">
      <div className="border-b border-border-subtle pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-text-primary mb-2">Acceptable Use Policy</h1>
        <p className="text-xs font-semibold text-text-muted uppercase">Last Updated: {LEGAL.updated}</p>
      </div>

      <p>
        This policy is part of our <Link href="/legal/terms">Terms of Service</Link>. It tells you what you may not do, as the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 require us to tell every user. It applies to everything you publish or send through the Service: landing pages, forms, polls, trip plans, game names and anything else you type into it.
      </p>

      <section className="space-y-3">
        <H2>1. Lawful &amp; Ethical Use</H2>
        <p>
          Use {LEGAL.brand} only for lawful, authorised purposes. Our developer tools may be used to test things you own or have written permission to test. They may not be used for unauthorised penetration testing, denial-of-service attacks, password cracking against systems you do not own, or taking data you have no right to.
        </p>
      </section>

      <section className="space-y-3">
        <H2>2. Content You May Not Publish or Send</H2>
        <p>You may not publish, host, display, upload, share or send anything that:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>belongs to another person and you have no right to it, or infringes a patent, trademark, copyright or other proprietary right (including a picture you do not have permission to use);</li>
          <li>is obscene, pornographic, paedophilic, or harmful to a child in any way;</li>
          <li>invades another person&apos;s privacy, including their bodily privacy, or exposes personal data without their consent (for example, a landing page that lists a private person&apos;s phone number against their wishes);</li>
          <li>is defamatory, insulting or harassing on the basis of gender, hateful or racially or ethnically objectionable, or encourages money laundering or gambling for money;</li>
          <li>deceives or misleads about where it comes from, or impersonates a person, business or organisation;</li>
          <li>contains software, a link or code that damages or interferes with a computer, or that is meant to steal data;</li>
          <li>threatens the unity, integrity, defence, security or sovereignty of India, friendly relations with other countries, or public order, or incites an offence, or is otherwise against the law in force.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <H2>3. Landing Pages</H2>
        <ul className="list-disc pl-5 space-y-1">
          <li>A landing page is public. Only add contact details you are happy for anyone to see.</li>
          <li>Describe a real business or activity honestly. No fake businesses, fake reviews or lookalike addresses meant to pass as someone else.</li>
          <li>No adult content, weapons, drugs, counterfeit goods, or the sale of anything that is unlawful where you or your visitors are.</li>
          <li>Do not take addresses that copy or imitate a well-known brand or a person&apos;s name to mislead.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <H2>4. Forms, Polls, Trips and Games</H2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Do not use a form to collect passwords, payment card numbers, bank or government ID numbers, health information or other sensitive secrets, or to trick people into giving them (phishing).</li>
          <li>Ask only what you need, and tell people why. Do not use what people tell you for anything they would not expect.</li>
          <li>Do not use a form, poll or trip invite to send spam or to harass anyone.</li>
          <li>Play fair: no betting or gambling for money in games, no abusive names, and no tampering with a room to spoil it for others.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <H2>5. Looking After the Service</H2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Do not overload, probe, scan or disrupt the Service, or try to get around its limits (for example by making many accounts to get more forms or trips).</li>
          <li>Do not try to read, change or delete anyone else&apos;s data, or to reach anything you are not meant to.</li>
          <li>Do not scrape the Service in bulk, or run automated sign-ups.</li>
          <li><strong className="text-text-primary">Found a security problem?</strong> Please tell us at <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> and give us a reasonable time to fix it before you share it. Good-faith research that does not harm others&apos; data is welcome.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <H2>6. Respect for Intellectual Property</H2>
        <p>
          You keep full ownership of the source code, documents, spreadsheets, images and data you process through our browser tools, which stay on your device. Respect other people&apos;s rights in the same way: do not use the Service to copy or share work you have no right to.
        </p>
      </section>

      <section className="space-y-3">
        <H2>7. Reporting and What We Do</H2>
        <p>
          To report something that breaks this policy, write to our Grievance Officer at <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> with the page address and what is wrong (see section 12 of the Terms). We acknowledge within {LEGAL.acknowledgeHours} hours and aim to act within {LEGAL.resolveDays} days.
        </p>
        <p>
          If something breaks this policy or the law, we may remove it, hide it, limit a feature, or suspend or end an account, and we may tell the authorities or help them where the law requires. We remove content within the time the law sets after a valid court order or a notice from an authorised government agency.
        </p>
      </section>
    </article>
  );
}
