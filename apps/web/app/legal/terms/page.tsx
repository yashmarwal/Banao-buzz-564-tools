import React from 'react';

export const metadata = {
  title: 'Terms of Service — Banao Buzz 564',
  description: 'Terms governing the access and use of Banao Buzz 564 client-side utilities and PWA.',
};

export default function TermsPage() {
  return (
    <article className="space-y-6 text-[#4B5563]">
      <div className="border-b border-[#E2E5EB] pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] mb-2">Terms of Service</h1>
        <p className="text-xs font-mono text-[#6B7280] uppercase">Effective Date: November 19, 2026</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827]">1. Agreement to Terms</h2>
        <p>
          By accessing or using Banao Buzz 564 (the &quot;Platform&quot; or &quot;Service&quot;), including any associated progressive web application (PWA) software, you agree to be bound by these Terms of Service. If you do not agree to all provisions herein, you must refrain from accessing or utilizing the platform.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827]">2. Scope of Services & Ephemeral Processing</h2>
        <p>
          Banao Buzz 564 provides a suite of 560+ client-side web utilities, calculators, converters, diagnostics, and generators. Unless explicitly designated as &quot;Online&quot; (which query designated public endpoints), all computations, code executions, text manipulations, and file conversions occur strictly inside your local browser runtime.
        </p>
        <p>
          We do not store, copy, inspect, or retain your raw data, uploaded files, source text, passwords, or computational outputs on any server.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">3. User Accounts & Access Control</h2>
        <p>
          To access the full tool execution workbench, users must register or sign in using a verified email address or authentication provider powered by Supabase. You are responsible for safeguarding your authentication credentials.
        </p>
        <p>
          In our database, we record only your user profile identifier and aggregate counters of which tools you execute (for your personal usage statistics dashboard).
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">4. Disclaimer of Warranties</h2>
        <p>
          THE PLATFORM AND ALL UTILITIES ARE PROVIDED ON AN &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; BASIS WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, MATHEMATICAL ACCURACY, REGULATORY COMPLIANCE, OR NON-INFRINGEMENT.
        </p>
        <p>
          Outputs from financial calculators, legal templates, medical estimation tools, and cryptographic utilities are provided for general educational, diagnostic, and development convenience only and do not constitute certified legal, financial, architectural, or medical advice.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">5. Limitation of Liability</h2>
        <p>
          TO THE MAXIMUM EXTENT PERMITTED UNDER APPLICABLE LAW, IN NO EVENT SHALL BANAO BUZZ, ITS DEVELOPERS, OR AFFILIATES BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, CONSEQUENTIAL, SPECIAL, OR EXEMPLARY DAMAGES RESULTING FROM YOUR USE OF OR INABILITY TO USE THE SERVICE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGES.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">6. Modifications to Terms</h2>
        <p>
          We reserve the right to revise these Terms at any time by updating this page. Your continued use of the platform after any changes constitutes acceptance of the amended terms.
        </p>
      </section>
    </article>
  );
}
