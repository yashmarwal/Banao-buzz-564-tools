import React from 'react';

export const metadata = {
  title: 'Terms of Service — Banao Buzz',
  description: 'Terms governing the access and use of Banao Buzz in-browser utilities and progressive web app.',
};

export default function TermsPage() {
  return (
    <article className="space-y-6 text-text-secondary leading-relaxed">
      <div className="border-b border-border-subtle pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-text-primary mb-2">Terms of Service</h1>
        <p className="text-xs font-semibold text-text-muted uppercase">Last Updated: November 25, 2026</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">1. Agreement to Terms</h2>
        <p>
          By accessing or using Banao Buzz (the &quot;Platform&quot; or &quot;Service&quot;), including any associated progressive web application (PWA) software, you agree to be bound by these Terms of Service. If you do not agree to all provisions herein, you must refrain from accessing or utilizing the platform.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">2. Scope of Services &amp; In-Browser Processing</h2>
        <p>
          Banao Buzz provides a suite of client-side web utilities, calculators, converters, and generators. Unless explicitly designated as &quot;Online&quot; (which query designated public endpoints), all computations, text manipulations, and file conversions occur strictly inside your local browser runtime.
        </p>
        <p>
          We do not store, copy, inspect, or retain your raw data, uploaded files, source text, passwords, or computational outputs on any server. This applies to the tools. The optional Share &amp; Play features keep only what you enter into them, for a short time, as described in section 6 of the Privacy Policy.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">3. User Accounts</h2>
        <p>
          Running a tool requires a free account, created with Google or an email address and password. Accounts are free and tools carry no charge. Authentication is handled by Supabase; we store your email, user ID and a simple per-tool usage count. You can delete your account data at any time.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">4. Document Templates &amp; Non-Legal Advice Disclaimer</h2>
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
        <h2 className="text-base font-bold text-text-primary">5. Disclaimer of Warranties</h2>
        <p className="text-xs">
          THE PLATFORM AND ALL UTILITIES ARE PROVIDED ON AN &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; BASIS WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, MATHEMATICAL ACCURACY, REGULATORY COMPLIANCE, OR NON-INFRINGEMENT.
        </p>
        <p className="text-xs">
          Outputs from financial calculators, tax estimators, health calculators, and cryptographic utilities are provided for general educational, diagnostic, and development convenience only and do not constitute certified legal, financial, or medical advice.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">6. Limitation of Liability</h2>
        <p className="text-xs">
          TO THE MAXIMUM EXTENT PERMITTED UNDER APPLICABLE LAW, IN NO EVENT SHALL BANAO BUZZ, ITS DEVELOPERS, OR AFFILIATES BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, CONSEQUENTIAL, SPECIAL, OR EXEMPLARY DAMAGES RESULTING FROM YOUR USE OF OR INABILITY TO USE THE SERVICE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGES.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">7. Share &amp; Play (Forms and Other Online Features)</h2>
        <p>
          These features are free and are provided as they are. What you create is yours, but it is kept only for a short time and is deleted automatically (see the Privacy Policy, section 6); do not rely on them to store anything you cannot lose. You are responsible for what you ask people and for how you use their answers. Do not use a form to collect passwords, payment card numbers, government ID numbers or other sensitive secrets, to harass or deceive people, or to send spam. We may remove anything, or limit an account, to protect people or the service, and we may change or end a feature at any time.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">8. Modifications to Terms</h2>
        <p className="text-xs">
          We reserve the right to revise these Terms at any time by updating this page. Your continued use of the platform after any changes constitutes acceptance of the amended terms.
        </p>
      </section>
    </article>
  );
}
