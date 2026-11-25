import React from 'react';

export const metadata = {
  title: 'Privacy Policy — Banao Buzz',
  description: 'Transparent privacy policy detailing on-device processing, stored data, and third-party requests.',
};

export default function PrivacyPolicyPage() {
  return (
    <article className="space-y-6 text-text-secondary leading-relaxed">
      <div className="border-b border-border-subtle pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-text-primary mb-2">Privacy Policy</h1>
        <p className="text-xs font-semibold text-text-muted uppercase">Last Updated: November 25, 2026</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">1. Our Core Principle: On-Device Processing</h2>
        <p>
          Banao Buzz is built with a commitment to data minimization. Unlike traditional online utilities that upload your files, documents, and private calculations to cloud servers, our tools execute directly inside your browser runtime using standard Web APIs (Canvas, Web Workers, and SubtleCrypto).
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">2. What We Store (and Where)</h2>
        <div className="space-y-3 text-xs">
          <div className="p-4 rounded-xl bg-canvas border border-border-subtle space-y-2">
            <h3 className="font-bold text-text-primary text-sm">A. On Your Device (always):</h3>
            <p>
              <strong>Your files and tool inputs are never transmitted to or stored on our servers.</strong> These small preferences stay on your physical device:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-text-muted">
              <li><code className="text-text-primary font-mono text-[11px]">banao_usage_v1</code>: Local execution counts for your recent tools.</li>
              <li><code className="text-text-primary font-mono text-[11px]">banao_favourites_v1</code>: Tool slugs you have pinned as favourites.</li>
              <li><code className="text-text-primary font-mono text-[11px]">banao_recents_v1</code>: Your recently opened tools list.</li>
              <li><code className="text-text-primary font-mono text-[11px]">banao_currency_v1</code>: The currency you picked for money tools (rupees by default).</li>
              <li><code className="text-text-primary font-mono text-[11px]">banao_studio_v1</code>: Which tools are open in your Studio tabs.</li>
              <li><code className="text-text-primary font-mono text-[11px]">banao_theme_v1</code>: Your light or dark appearance choice.</li>
              <li><code className="text-text-primary font-mono text-[11px]">banao_tray_v1</code> (browser database): results you choose to send to the Studio Tray, including files. They stay on this device only, are deleted automatically 24 hours after you add them, and are cleared when you sign out. Remove them any time from the Tray.</li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-canvas border border-border-subtle space-y-2">
            <h3 className="font-bold text-text-primary text-sm">B. For Authenticated (Signed-In) Users:</h3>
            <p>
              A free account is required to run tools. You sign in through Supabase with Google OAuth or an email address and password. Our database keeps only three kinds of lasting data:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-text-muted">
              <li><strong className="text-text-primary">Authentication Record:</strong> Your verified email address, user ID, display name, and avatar URL.</li>
              <li><strong className="text-text-primary">Star rating (optional):</strong> if you rate the site, one number from 1 to 5 is kept in your profile, and a small counter of how many people gave 1, 2, 3, 4 or 5 stars goes up by one. The counter holds no names and no text. The tools you use are <strong className="text-text-primary">not</strong> recorded online: your recent tools stay on your device.</li>
              <li><strong className="text-text-primary">Landing page (only if you make one):</strong> described in section 6.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">3. What We Never Collect or Upload</h2>
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs space-y-1.5 text-emerald-900 dark:text-emerald-200">
          <p className="font-bold uppercase tracking-wider text-[11px] text-emerald-800 dark:text-emerald-300">
            Absolute Protections:
          </p>
          <p>&bull; We never upload or inspect your PDF files, images, or documents.</p>
          <p>&bull; We never log your calculation numbers, loan parameters, tax details, or salary data.</p>
          <p>&bull; We never record passwords, cryptographic keys, or generated hashes.</p>
          <p>&bull; We never sell, rent, or share user data with advertisers, data brokers, or marketing networks.</p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">4. Third-Party Network Requests</h2>
        <p className="text-xs">
          To maintain transparency, here is the complete list of external network destinations accessed by Banao Buzz:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs">
          <li>
            <strong className="text-text-primary">Supabase (supabase.co):</strong> Handles user authentication sessions, star ratings, and the short-lived data of the Share &amp; Play features (section 6).
          </li>
          <li>
            <strong className="text-text-primary">Google OAuth (accounts.google.com):</strong> Used exclusively if you select &quot;Continue with Google&quot; during sign in.
          </li>
          <li>
            <strong className="text-text-primary">Exchange Rate Public APIs:</strong> Queried strictly by the currency converter tool to fetch real-time market exchange rates.
          </li>
          <li>
            <strong className="text-text-primary">Vercel:</strong> Our edge hosting provider, delivering static assets, PWA service workers, and cached page bundles.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">5. User Control &amp; GDPR / CCPA Rights</h2>
        <p className="text-xs">
          You have full control over your data. Under the General Data Protection Regulation (GDPR) and California Consumer Privacy Act (CCPA):
        </p>
        <ul className="list-disc pl-5 space-y-1 text-xs">
          <li>You can delete your account, which also removes your profile and your star rating from the count, at any time via your dashboard or Supabase self-service deletion policy.</li>
          <li>You can clear all local storage data instantly by clearing your browser site data or cookies for this domain.</li>
        </ul>
      </section>

      <section className="space-y-3" id="share-and-play">
        <h2 className="text-base font-bold text-text-primary">6. Share &amp; Play: What Is Kept Online</h2>
        <p className="text-xs">
          Separate from the tools above, the optional <strong className="text-text-primary">Share &amp; Play</strong> features need a shared place to work, so they keep what you put into them in our database (Supabase) for a short time. The tools themselves still keep nothing. Everything below is deleted automatically when its time is up, immediately when you delete it, and when you delete your account. You can also delete everything you made at once with the <em>Delete everything I made</em> button on the Share &amp; Play page.
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs">
          <li>
            <strong className="text-text-primary">Forms:</strong> the title and questions you write, and the answers people give. Deleted 14 days after you make the form. We store which account answered only so nobody answers twice; the person who made the form sees the answers but never who gave them.
          </li>
          <li>
            <strong className="text-text-primary">Polls:</strong> the question and options you write, and one vote per account (stored only so nobody votes twice and so a vote can be changed). Results show counts, never who voted for what. Deleted 7 days after you make the poll.
          </li>
          <li>
            <strong className="text-text-primary">Games:</strong> a game room holds the name you chose to show other players, which seat you took, and the list of moves and dice rolls. Only people in the room can read it. The room is deleted a day after its last move, when the host deletes it, and when you delete your account or use <em>Delete everything I made</em>.
          </li>
          <li>
            <strong className="text-text-primary">Trip planner:</strong> the trip&apos;s title, place, dates and plans, the packing list, the expenses (what, how much, who paid), and the name each person chose for the trip. Only people who joined the trip can read it; someone with just the link sees only its title. A trip is deleted 60 days after its last change, when its maker deletes it, and when its maker deletes their account or uses <em>Delete everything I made</em>. If you leave a trip, or delete your account, your name and place on it are removed.
          </li>
          <li>
            <strong className="text-text-primary">Landing page:</strong> the business name, words, one small picture, email address and WhatsApp number you enter, and the web address you choose. <strong className="text-text-primary">All of it is public:</strong> anyone who opens your page, signed in or not, can see it. The contact form on the page keeps nothing and sends nothing to us: it opens the visitor&apos;s own WhatsApp or email app with their message. Your page stays until you hide or delete it, and is deleted if you delete your account or use <em>Delete everything I made</em>.
          </li>
        </ul>
        <p className="text-xs">
          We do not use this data for advertising, do not read it except to keep the service running and safe, and do not sell or share it. Please do not collect passwords, payment card numbers or government ID numbers with a form.
        </p>
      </section>
    </article>
  );
}
