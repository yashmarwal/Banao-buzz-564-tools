import React from 'react';
import Link from 'next/link';
import { LEGAL } from '@/lib/legal';

export const metadata = {
  title: 'Terms of Service — Banao Buzz',
  description: 'The terms for using Banao Buzz: who may use it, what you may and may not do, what we promise and what we do not.',
};

const H2 = ({ children, id }: { children: React.ReactNode; id?: string }) => <h2 id={id} className="text-base font-bold text-text-primary">{children}</h2>;

export default function TermsPage() {
  const k = LEGAL.keep;
  return (
    <article className="space-y-6 text-text-secondary leading-relaxed">
      <div className="border-b border-border-subtle pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-text-primary mb-2">Terms of Service</h1>
        <p className="text-xs font-semibold text-text-muted uppercase">Last Updated: {LEGAL.updated}</p>
      </div>

      <section className="space-y-3">
        <H2>1. Agreement to Terms</H2>
        <p>
          By accessing or using {LEGAL.brand} (the &quot;Platform&quot; or &quot;Service&quot;), including the website and the installable web app, you agree to be bound by these Terms of Service and by our <Link href="/legal/privacy">Privacy Policy</Link>, <Link href="/legal/acceptable-use">Acceptable Use Policy</Link> and <Link href="/legal/cookies">Cookie &amp; Storage Disclosure</Link>. If you do not agree, please do not use the Service. These terms are an electronic record under the Information Technology Act, 2000, and need no signature.
        </p>
      </section>

      <section className="space-y-3">
        <H2>2. Who May Use It</H2>
        <p>
          You must be at least 18 years old and able to form a binding contract under the law that applies to you (in India, the Indian Contract Act, 1872). If you use the Service for a business, you confirm you may bind that business. Do not use the Service if you have been barred from it, or if the law of your country forbids it.
        </p>
      </section>

      <section className="space-y-3">
        <H2>3. Scope of Services &amp; In-Browser Processing</H2>
        <p>
          {LEGAL.brand} provides a suite of client-side web utilities, calculators, converters, and generators. Unless a tool is explicitly marked &quot;Online&quot; (which contacts a public data source), all computations, text manipulations, and file conversions happen inside your own browser.
        </p>
        <p>
          We do not store, copy, inspect, or retain your raw data, uploaded files, source text, passwords, or computational outputs on any server. This applies to the tools. The optional Share &amp; Play features keep only what you enter into them, for a short time, as described in section 7 of the <Link href="/legal/privacy">Privacy Policy</Link>.
        </p>
        <p>
          The Service is free. We work to keep it available and correct, but we may change, pause or end any tool or feature at any time, and we do not promise it will always be available or error-free.
        </p>
      </section>

      <section className="space-y-3">
        <H2>4. Your Account</H2>
        <p>
          Running a tool requires a free account, and you sign in with your <strong className="text-text-primary">Google account only</strong> (there are no passwords here). Your account is made the first time you sign in. You also need to follow Google&apos;s own terms for your Google account, which we do not control. Keep your Google account secure and tell us at once if you think someone else is using your account here; you are responsible for what is done through it. One person should keep one account. Our database keeps only your profile, your optional star rating, your landing page if you make one, and anonymous totals of how much each tool is used, as set out in the Privacy Policy. You can delete your account yourself at any time on the <Link href="/account">Account page</Link> (or email {LEGAL.email}); it is removed at once and cannot be undone. Deleting it does not delete your Google account.
        </p>
      </section>

      <section className="space-y-3">
        <H2>5. Your Content and Our Permission to Show It</H2>
        <p>
          What you put into the Service (a landing page, a form, a poll, a trip, a game name) stays yours. You give us a limited, free, worldwide permission to store, copy and display it only as needed to run the feature you used, for as long as it exists. For a landing page that means showing it publicly at its address. We do not use your content for advertising or to train AI models, and we do not sell it.
        </p>
        <p>
          You promise that you have the right to put it there (for example, the picture on your landing page is yours or you have permission to use it), that it is lawful, and that it follows the <Link href="/legal/acceptable-use">Acceptable Use Policy</Link>.
        </p>
      </section>

      <section className="space-y-3">
        <H2>6. Document Templates &amp; Non-Legal Advice Disclaimer</H2>
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-2">
          <strong className="block font-bold uppercase tracking-wider text-[11px] text-amber-800 dark:text-amber-300">
            Important Legal Notice:
          </strong>
          <p>
            Any document, contract, policy, notice, or agreement generated on Banao Buzz (including Non-Disclosure Agreements, Privacy Policy builders, Terms of Service generators, Invoices, and Employment Pay Stubs) is provided strictly as a self-help template for informational and convenience purposes.
          </p>
          <p>
            <strong>Banao Buzz is not a law firm and does not provide legal advice or legal representation.</strong> The templates provided do not account for jurisdictional variations or specific contractual requirements. You are solely responsible for reviewing any generated document with a qualified attorney licensed in your jurisdiction prior to execution.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <H2>7. Calculators and Other Results</H2>
        <p className="text-xs">
          Outputs from financial calculators, tax estimators, health calculators, unit and currency converters, and cryptographic utilities are for general information and convenience. They are not certified legal, tax, financial, investment or medical advice, may rely on rates or rules that change, and should be checked before you rely on them. Currency rates come from public sources and may be delayed.
        </p>
      </section>

      <section className="space-y-3">
        <H2>8. Share &amp; Play (Forms, Polls, Trips, Games)</H2>
        <p className="text-xs">
          These features are free and provided as they are. What you create is kept only for a short time and then deleted automatically (forms {k.forms} days, polls {k.polls} days, trips {k.trips} days after the last change, game rooms {k.gameHours} hours after the last move). Do not rely on them to store anything you cannot lose.
        </p>
        <ul className="list-disc pl-5 space-y-1 text-xs">
          <li><strong className="text-text-primary">Forms and polls.</strong> You decide what to ask and are responsible for how you use the answers, including telling people why you ask and keeping to the data protection law that applies to you. Respondents are never shown to you by name. Do not collect passwords, payment card numbers, government ID numbers, health or other sensitive information.</li>
          <li><strong className="text-text-primary">Trips.</strong> Everyone who joins can read and change the trip. The expense split is arithmetic to help friends settle up; it does not move money and is not a record for tax or accounting.</li>
          <li><strong className="text-text-primary">Games.</strong> Games are for fun between people who join the same room. Do not use them for betting or gambling for money.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <H2>9. Landing Pages</H2>
        <p className="text-xs">
          You may have one landing page per account. It is <strong className="text-text-primary">public</strong>, including the email address and WhatsApp number you add, and it appears at a web address you choose. You are the publisher of what is on it and responsible for it. Do not impersonate another person or business, sell anything unlawful, or mislead visitors. The contact form only opens the visitor&apos;s own email or WhatsApp app; we do not receive, store or pass on their messages, and we are not a party to any dealing between you and a visitor. We may hide or remove a page that breaks these terms or the law, and some addresses are reserved for the site.
        </p>
      </section>

      <section className="space-y-3">
        <H2>10. Reviews and Feedback</H2>
        <p className="text-xs">
          A star rating is stored only as a count, as described in the Privacy Policy. If you send us a suggestion or review by email, you let us use it to improve the Service without paying you or crediting you, and without any duty on us to use it.
        </p>
      </section>

      <section className="space-y-3">
        <H2>11. Our Property and Open Source</H2>
        <p className="text-xs">
          The {LEGAL.brand} name, logo, design and our own code belong to us or our licensors; these terms do not give you any of them. Parts of the Service use open-source software under their own licences, listed on the <Link href="/legal/open-source">Open-Source &amp; Attribution</Link> page. Your results from the tools are yours.
        </p>
        <p className="text-xs" id="third-party-projects">
          <strong>Projects in the daily open-source report.</strong> The report on <Link href="/discover">/discover</Link> lists projects that other people made and host on GitHub, in fields including software, AI, video, business, health, education and more. We do not write, own, test, host or support them, and a listing is not an endorsement or a promise that a project is safe, legal for you, or suitable for your purpose. The descriptions, scores, industries and &quot;hidden gem&quot; picks are written by an AI model from public GitHub information and may be wrong or out of date. Stars, licences and dates are taken from GitHub and can change. Before you install, use or rely on any project, read its own licence, terms and security notes. We are not responsible for any project, for anything you do with the report, or for loss or damage from using a listed project, to the extent section 13 and section 14 allow. Nothing here takes away rights you have under the law that cannot be waived.
        </p>
      </section>

      <section className="space-y-3" id="intermediary">
        <H2>12. Our Role as an Intermediary, and Reporting Problems</H2>
        <p className="text-xs">
          For landing pages and the other things people publish or share through the Service, we are an intermediary under section 2(1)(w) of the Information Technology Act, 2000. We follow the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021: we tell you what you may not post (see the Acceptable Use Policy), we act on lawful orders and notices, and we have a Grievance Officer.
        </p>
        <p className="text-xs">
          To report content that is unlawful, infringes copyright or other rights, or breaks these terms, write to the Grievance Officer at <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> with the address of the page, what is wrong, and your contact details. We acknowledge within {LEGAL.acknowledgeHours} hours and aim to resolve within {LEGAL.resolveDays} days, and we remove content within the time the law requires after a valid court order or government notice.
        </p>
      </section>

      <section className="space-y-3">
        <H2>13. Disclaimer of Warranties</H2>
        <p className="text-xs">
          THE PLATFORM AND ALL UTILITIES ARE PROVIDED ON AN &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; BASIS WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, MATHEMATICAL ACCURACY, REGULATORY COMPLIANCE, OR NON-INFRINGEMENT, TO THE EXTENT THE LAW ALLOWS.
        </p>
      </section>

      <section className="space-y-3">
        <H2>14. Limitation of Liability</H2>
        <p className="text-xs">
          TO THE MAXIMUM EXTENT PERMITTED UNDER APPLICABLE LAW, IN NO EVENT SHALL {LEGAL.brand.toUpperCase()}, ITS DEVELOPERS, OR AFFILIATES BE LIABLE FOR ANY INDIRECT, INCIDENTAL, CONSEQUENTIAL, SPECIAL, OR EXEMPLARY DAMAGES, OR FOR LOST PROFITS, LOST DATA OR LOST BUSINESS, RESULTING FROM YOUR USE OF OR INABILITY TO USE THE FREE SERVICE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGES. BECAUSE THE SERVICE IS FREE, OUR TOTAL LIABILITY FOR ANY CLAIM IS LIMITED TO ONE THOUSAND INDIAN RUPEES (INR 1,000) OR THE AMOUNT YOU PAID US, WHICHEVER IS HIGHER.
        </p>
        <p className="text-xs">
          Nothing in these terms limits liability that the law does not allow to be limited (for example, for fraud, or for death or personal injury caused by negligence), or takes away rights you have under consumer protection law that cannot be waived.
        </p>
      </section>

      <section className="space-y-3">
        <H2>15. If You Break These Terms</H2>
        <p className="text-xs">
          You agree to cover reasonable losses we suffer from a third-party claim that arises from content you published or from your breach of these terms or the law. We may warn you, remove content, limit features, or suspend or end your account, with notice where we can give it, to protect people or the Service. You may stop using the Service and ask us to delete your account at any time.
        </p>
      </section>

      <section className="space-y-3">
        <H2>16. Changes to These Terms and the Service</H2>
        <p className="text-xs">
          We may update these terms by changing this page and its date. For a change that matters, we will make it visible on the site before it applies. Using the Service after a change means you accept it; if you do not, stop using the Service.
        </p>
      </section>

      <section className="space-y-3">
        <H2>17. Governing Law and Disputes</H2>
        <p className="text-xs">
          These terms are governed by the laws of India. Please write to us first at <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> so we can try to settle a problem informally. If that does not work, the courts in India with jurisdiction will decide it. If you use the Service as a consumer in the EU, the UK or another place whose consumer laws cannot be waived, you keep the protection of those laws and may also bring a claim in your home courts.
        </p>
      </section>

      <section className="space-y-3">
        <H2>18. General</H2>
        <p className="text-xs">
          If part of these terms is found unenforceable, the rest stays in force. Not enforcing a term at once does not waive it. These terms, with the policies they link to, are the whole agreement between you and us about the Service. You may not transfer your account to someone else. Questions: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
        </p>
      </section>
    </article>
  );
}
