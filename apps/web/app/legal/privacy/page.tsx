import React from 'react';
import Link from 'next/link';
import { LEGAL } from '@/lib/legal';

export const metadata = {
  title: 'Privacy Policy — Banao Buzz',
  description: 'What Banao Buzz keeps, why, for how long, who it is shared with, and your rights under the DPDP Act 2023, the GDPR and the CCPA.',
};

const Code = ({ children }: { children: React.ReactNode }) => <code className="text-text-primary font-mono text-[11px]">{children}</code>;
const H2 = ({ children, id }: { children: React.ReactNode; id?: string }) => <h2 id={id} className="text-base font-bold text-text-primary">{children}</h2>;

export default function PrivacyPage() {
  const k = LEGAL.keep;
  return (
    <article className="space-y-6 text-text-secondary leading-relaxed">
      <div className="border-b border-border-subtle pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-text-primary mb-2">Privacy Policy</h1>
        <p className="text-xs font-semibold text-text-muted uppercase">Last Updated: {LEGAL.updated}</p>
      </div>

      <section className="space-y-3">
        <H2>1. Who We Are and What This Covers</H2>
        <p>
          {LEGAL.brand} (&quot;we&quot;, &quot;us&quot;) is a free website and installable web app with tools for documents, images, numbers and text, plus optional online features (Share &amp; Play). For the personal data described below we are the &quot;Data Fiduciary&quot; under India&apos;s Digital Personal Data Protection Act, 2023 (the <strong className="text-text-primary">DPDP Act</strong>) and the &quot;controller&quot; under the EU and UK GDPR. You can reach us at <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
        </p>
        <p>
          This policy applies to the website, the installed web app, and the features inside them. It is written to be read: where a law gives you a right, we say so in plain words in section 10.
        </p>
      </section>

      <section className="space-y-3">
        <H2>2. Our Core Principle: On-Device Processing</H2>
        <p>
          We keep as little about you as we can. Unlike many online utilities, our tools run inside your own browser using standard Web APIs (Canvas, Web Workers and SubtleCrypto). Your files, text and numbers are processed on your device and are not sent to us.
        </p>
      </section>

      <section className="space-y-3">
        <H2>3. What We Store (and Where)</H2>
        <div className="space-y-3 text-xs">
          <div className="p-4 rounded-xl bg-canvas border border-border-subtle space-y-2">
            <h3 className="font-bold text-text-primary text-sm">A. On Your Device (always):</h3>
            <p>
              <strong>Your files and tool inputs are never transmitted to or stored on our servers.</strong> These small preferences stay on your own device, in your browser&apos;s storage, and nothing in this list is sent to us:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-text-muted">
              <li><Code>banao_usage_v1</Code>: Local execution counts for your recent tools. Which tools you use is not recorded online.</li>
              <li><Code>banao_favourites_v1</Code>: Tool slugs you have pinned as favourites.</li>
              <li><Code>banao_recents_v1</Code>: Your recently opened tools list.</li>
              <li><Code>banao_currency_v1</Code>: The currency you picked for money tools (rupees by default).</li>
              <li><Code>banao_studio_v1</Code>: Which tools are open in your Studio tabs.</li>
              <li><Code>banao_theme_v1</Code>: Your light or dark appearance choice.</li>
              <li><Code>banao_studio_rail_v1</Code>: Whether the Studio side panel is open or collapsed.</li>
              <li><Code>banao_tool_requests_v1</Code>: Tool requests you type into the &quot;Request a tool&quot; box, kept on this device only.</li>
              <li><Code>banao_avatar_v1</Code>: Which cartoon avatar you picked, on this device only.</li>
              <li><Code>banao_review_v1</Code>: The day the star-rating pop-up was last shown, so it asks at most once a day.</li>
              <li><Code>banao_game_feedback</Code>: Whether game sounds and the turn buzz are on or off, on this device only.</li>
              <li><Code>banao_tray_v1</Code> (browser database): results you choose to send to the Studio Tray, including files. They stay on this device only, are deleted automatically {k.trayHours} hours after you add them, and are cleared when you sign out. Remove them any time from the Tray.</li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-canvas border border-border-subtle space-y-2">
            <h3 className="font-bold text-text-primary text-sm">B. For Authenticated (Signed-In) Users:</h3>
            <p>
              A free account is required to run tools. <strong className="text-text-primary">You sign in with your Google account only</strong>: there are no passwords and no separate sign-up. The first time you sign in with Google, your account is made. The sign-in itself is handled for us by Supabase. Our database keeps only <strong className="text-text-primary">four kinds of lasting data</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-text-muted">
              <li><strong className="text-text-primary">Your profile:</strong> what Google shares when you sign in: your verified email address, your name, your profile picture address, and Google&apos;s ID for your account. We never receive your Google password, and we do not ask for your contacts, Drive, Gmail, calendar or anything else.</li>
              <li><strong className="text-text-primary">Star rating (optional):</strong> if you rate the site, one number from 1 to 5 is kept in your profile, and a small counter of how many people gave 1, 2, 3, 4 or 5 stars goes up by one. The counter holds no names and no text. You can change your rating, and deleting your account removes it from the count.</li>
              <li><strong className="text-text-primary">Landing page (only if you make one):</strong> the business name, tagline, description, one small picture, email address and WhatsApp number you enter, and the web address you choose. <strong className="text-text-primary">All of it is public</strong>: anyone who opens your page, signed in or not, can see it. The contact form on the page keeps nothing and sends nothing to us: it opens the visitor&apos;s own WhatsApp or email app with their message. Your page stays until you hide or delete it, and is deleted if you delete your account or use <em>Delete everything I made</em>.</li>
              <li><strong className="text-text-primary">Saved chains (Studio, signed-in accounts):</strong> the chains you save, with their name and the tools and settings in each step. Nothing you run, no file and no result is stored. They stay in your account until you delete them or delete your account.</li>
              <li><strong className="text-text-primary">Tool use totals:</strong> for each tool we keep one number: how many times it has been used, by everyone together. It holds only the tool&apos;s address (like <Code>pdf-merger</Code>) and a total, so we can see which features are used most. It is not linked to you, to your account or to anything you typed, and it stays when an account is deleted because it was never about one person. One account can add at most 300 to the totals in a day.</li>
            </ul>
            <p>
              Besides these, the Share &amp; Play features keep short-lived data that is deleted automatically (section 7). Which tools <em>you</em> use is not recorded against you: your own recent tools stay on your device.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-canvas border border-border-subtle space-y-2">
            <h3 className="font-bold text-text-primary text-sm">C. When You Write to Us:</h3>
            <p>
              The feedback form and the review pop-up open <em>your own</em> email app with a message already written; nothing is sent until you press send in that app. If you do send it, we receive the message and your email address, as any email, and keep it for as long as it helps us reply and improve the service. Ask us to delete it at any time.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <H2>4. What We Never Collect or Upload</H2>
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs space-y-1.5 text-emerald-900 dark:text-emerald-200">
          <p className="font-bold uppercase tracking-wider text-[11px] text-emerald-800 dark:text-emerald-300">
            Absolute Protections:
          </p>
          <p>&bull; We never upload or inspect your PDF files, images, or documents.</p>
          <p>&bull; We never log your calculation numbers, loan parameters, tax details, or salary data.</p>
          <p>&bull; We never record passwords, cryptographic keys, or generated hashes.</p>
          <p>&bull; We use no advertising, no analytics trackers and no behavioural profiling. We do not record which tools <em>you</em> use: the site only adds one to a total for that tool, for everyone together, with nothing that points to you.</p>
          <p>&bull; We never sell, rent, or share user data with advertisers, data brokers, or marketing networks.</p>
        </div>
      </section>

      <section className="space-y-3">
        <H2>5. Why We Use Your Data (Legal Basis)</H2>
        <ul className="list-disc pl-5 space-y-1.5 text-xs">
          <li><strong className="text-text-primary">To give you an account and let you sign in with Google</strong> (profile). India: your consent, given when you press <em>Continue with Google</em> after reading the notice in the sign-in window (DPDP Act, section 6). EU/UK: performing our contract with you (GDPR Art. 6(1)(b)).</li>
          <li><strong className="text-text-primary">To run what you ask for</strong> (a landing page, forms, polls, trips, game rooms). Same bases as above; you ask for these features and we process only what you put into them.</li>
          <li><strong className="text-text-primary">To count star ratings</strong>, only if you choose to rate. Your consent (DPDP Act s.6; GDPR Art. 6(1)(a)); you can withdraw it by changing or deleting your account.</li>
          <li><strong className="text-text-primary">To count how much each tool is used</strong> (tool use totals). We keep only an anonymous total per tool, so it is not personal data once added. EU/UK: our legitimate interest in knowing which features to improve (Art. 6(1)(f)); India: a legitimate use.</li>
          <li><strong className="text-text-primary">To keep the service safe and working</strong> (limits per account, spotting abuse, fixing faults). EU/UK: our legitimate interests (Art. 6(1)(f)); India: a legitimate use (DPDP Act, section 7).</li>
          <li><strong className="text-text-primary">To answer you and meet legal duties</strong> (replying to emails and complaints, responding to lawful orders). Legal obligation or legitimate use.</li>
        </ul>
        <p className="text-xs">You can withdraw consent at any time; it is as easy to withdraw as to give. Withdrawing does not make earlier processing unlawful.</p>
      </section>

      <section className="space-y-3">
        <H2>6. Who We Share It With, and Where It Goes</H2>
        <p className="text-xs">
          We do not sell your data. These providers help us run the service and handle data only on our instructions. This is the complete list of outside destinations the app contacts:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs">
          <li>
            <strong className="text-text-primary">Supabase (supabase.co):</strong> our authentication and database provider. It holds your profile, star rating, landing page and the short-lived Share &amp; Play data. Its servers are in the cloud region we selected when we created the project, which may be outside your country.
          </li>
          <li>
            <strong className="text-text-primary">Google (accounts.google.com), for signing in:</strong> the only way into an account. Nothing is loaded from Google when you simply visit the site; Google is contacted only <em>after you press</em> <em>Continue with Google</em>. Google then acts on its own account as an independent controller under its own <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>, and learns that you signed in to Banao Buzz, along with the usual technical details such as your IP address. It sends us only your verified email address, name, profile picture address and Google account ID. Google may process data in the United States and other countries. You can stop Banao Buzz using your Google account at any time at <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">myaccount.google.com/permissions</a>.
          </li>
          <li>
            <strong className="text-text-primary">Exchange Rate Public APIs:</strong> contacted only by the currency converter, to fetch market rates. They receive the request for rates and the usual connection details (such as your IP address), not your amounts.
          </li>
          <li>
            <strong className="text-text-primary">Vercel:</strong> our hosting provider, delivering the website, the offline-app files and cached page bundles. Like any web host it sees the technical details of each request (IP address, browser type, time) in server logs.
          </li>
        </ul>
        <p className="text-xs">
          <strong className="text-text-primary">Transfers across borders.</strong> The DPDP Act allows transfers except to countries the Indian Government restricts. For people in the EU and UK, our providers use approved safeguards such as the Standard Contractual Clauses.
        </p>
        <p className="text-xs">
          <strong className="text-text-primary">What we do not use from Google (or anyone like it):</strong> no Google Fonts (our fonts are stored on our own server, so a page visit sends nothing to Google), no Google Analytics or Tag Manager, no reCAPTCHA, no Google Maps, no embedded YouTube or other video, no advertising or social-media buttons that load scripts. A <em>link</em> to YouTube or WhatsApp does nothing until you click it. A test checks that opening our pages makes no request to any other company.
        </p>
        <p className="text-xs">
          <strong className="text-text-primary">Legal disclosures.</strong> We may share data when a court or competent authority lawfully requires it, or to protect people from serious harm. We tell you first where the law lets us.
        </p>
      </section>

      <section className="space-y-3" id="share-and-play">
        <H2>7. Share &amp; Play: What Is Kept Online, and for How Long</H2>
        <p className="text-xs">
          Separate from the tools above, the optional <strong className="text-text-primary">Share &amp; Play</strong> features need a shared place to work, so they keep what you put into them in our database for a short time. The tools themselves still keep nothing. Everything below is deleted automatically when its time is up, immediately when you delete it, and when you delete your account. You can also delete everything you made at once with the <em>Delete everything I made</em> button on the Share &amp; Play page.
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs">
          <li>
            <strong className="text-text-primary">Forms:</strong> the title and questions you write, and the answers people give. Deleted {k.forms} days after you make the form. We store which account answered only so nobody answers twice; the person who made the form sees the answers but never who gave them.
          </li>
          <li>
            <strong className="text-text-primary">Polls:</strong> the question and options you write, and one vote per account (stored only so nobody votes twice and so a vote can be changed). Results show counts, never who voted for what. Deleted {k.polls} days after you make the poll.
          </li>
          <li>
            <strong className="text-text-primary">Games:</strong> a game room holds the name you chose to show other players, which seat you took, and the list of moves and dice rolls. Only people in the room can read it. The room is deleted {k.gameHours} hours after its last move, when the host deletes it, and when you delete your account or use <em>Delete everything I made</em>.
          </li>
          <li>
            <strong className="text-text-primary">Trip planner:</strong> the trip&apos;s title, place, dates and plans, the packing list, the expenses (what, how much, who paid), and the name each person chose for the trip. Only people who joined the trip can read it; someone with just the link sees only its title. A trip is deleted {k.trips} days after its last change, when its maker deletes it, and when its maker deletes their account or uses <em>Delete everything I made</em>. If you leave a trip, or delete your account, your name and place on it are removed.
          </li>
        </ul>
        <p className="text-xs">
          <strong className="text-text-primary">If you collect other people&apos;s answers.</strong> When you make a form or a poll, you decide what to ask. Please tell people why you are asking, ask only what you need, and do not collect passwords, payment card numbers, government ID numbers, health or other sensitive information. You are responsible for how you use what people tell you.
        </p>
        <p className="text-xs">
          Deleted data may remain for a short extra time in the database provider&apos;s backups before those backups are overwritten; it is not used for anything.
        </p>
      </section>

      <section className="space-y-3">
        <H2>8. How Long We Keep Things</H2>
        <div className="overflow-x-auto border border-border-subtle rounded-xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-canvas border-b border-border-subtle text-text-primary font-bold">
                <th className="py-2.5 px-3">What</th>
                <th className="py-2.5 px-3">How long</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              <tr><td className="py-2 px-3">Profile and Google sign-in record</td><td className="py-2 px-3">Until you delete your account</td></tr>
              <tr><td className="py-2 px-3">Star rating and its place in the count</td><td className="py-2 px-3">Until you change it or delete your account</td></tr>
              <tr><td className="py-2 px-3">Landing page</td><td className="py-2 px-3">Until you hide or delete it, or delete your account</td></tr>
              <tr><td className="py-2 px-3">Forms / Polls</td><td className="py-2 px-3">{k.forms} days / {k.polls} days after you make them</td></tr>
              <tr><td className="py-2 px-3">Trips</td><td className="py-2 px-3">{k.trips} days after the last change</td></tr>
              <tr><td className="py-2 px-3">Game rooms</td><td className="py-2 px-3">{k.gameHours} hours after the last move</td></tr>
              <tr><td className="py-2 px-3">Emails you send us</td><td className="py-2 px-3">As long as needed to reply and improve; deleted when you ask</td></tr>
              <tr><td className="py-2 px-3">Tool use totals (one number per tool, not about anyone)</td><td className="py-2 px-3">Kept; they hold no personal data, so deleting an account does not change them</td></tr>
              <tr><td className="py-2 px-3">Hosting logs (Vercel)</td><td className="py-2 px-3">Kept by the host for a short period under its own policy</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <H2>9. Keeping It Secure</H2>
        <ul className="list-disc pl-5 space-y-1 text-xs">
          <li>Everything travels over encrypted connections (HTTPS).</li>
          <li>The database tables cannot be read or changed directly from a browser. Every read and write goes through a database function that checks who you are and applies the rules (who may see what, how many, for how long).</li>
          <li>Pages use a strict Content Security Policy and other protective headers, and user-written text is shown as plain text, never as code.</li>
          <li>We keep what we hold to the minimum above, which is the strongest protection there is.</li>
        </ul>
        <p className="text-xs">
          No service can promise perfect security. If a breach affects your personal data, we will tell the Data Protection Board of India and the people affected, and the authorities and people affected under the GDPR, as those laws require.
        </p>
      </section>

      <section className="space-y-3">
        <H2>10. Your Rights and How to Use Them</H2>
        <p className="text-xs">
          Wherever you live, you can ask us for these, and we will not charge for it or treat you differently:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs">
          <li><strong className="text-text-primary">Know and get a copy</strong> of the personal data we hold about you and who we share it with.</li>
          <li><strong className="text-text-primary">Correct or complete</strong> anything wrong (you can edit your landing page yourself at any time).</li>
          <li><strong className="text-text-primary">Delete</strong> your data yourself, any time. The <Link href="/account">Account page</Link> has a <em>Delete my account</em> button that removes, at once and for good, your sign-in and profile, star rating (it leaves the count), landing page, everything you made, and your places in other people&apos;s forms, polls, trips and games. This does not delete your Google account, which belongs to Google: to stop Banao Buzz using it, remove access at <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">myaccount.google.com/permissions</a>. <em>Delete everything I made</em> on the Share &amp; Play page removes what you made but keeps the account. You can also email us and we will do it for you.</li>
          <li><strong className="text-text-primary">Withdraw consent</strong>, object to processing, restrict it, or receive your data in a portable format (GDPR Arts. 15 to 22).</li>
          <li><strong className="text-text-primary">Nominate</strong> another person to use your rights if you die or cannot act (DPDP Act, section 14).</li>
          <li><strong className="text-text-primary">Complain.</strong> Write to our Grievance Officer first (section 14); we aim to acknowledge within {LEGAL.acknowledgeHours} hours and resolve within {LEGAL.resolveDays} days. If you are not satisfied, you may approach the Data Protection Board of India once it is operating, or, if you are in the EU or UK, your local data protection authority.</li>
        </ul>
        <p className="text-xs">
          <strong className="text-text-primary">India (DPDP Act, 2023):</strong> you have the rights of a Data Principal in sections 11 to 14 of the Act, including the right to grievance redressal. <strong className="text-text-primary">EU and UK:</strong> you have the rights in the GDPR and UK GDPR described above. <strong className="text-text-primary">California (CCPA/CPRA):</strong> you may ask to know, correct and delete your personal information, and to opt out of its sale or sharing. We do not sell or share personal information for advertising, and we give these rights to everyone, not only to people the law requires us to.
        </p>
      </section>

      <section className="space-y-3">
        <H2>11. Children</H2>
        <p className="text-xs">
          Banao Buzz is for people aged 18 and over. We do not knowingly create accounts for, or collect personal data from, anyone under 18 (the age of a child under the DPDP Act; under 13 in the US COPPA, and under 16 or the local age in parts of the EU). If you believe a child has made an account, write to us and we will delete it.
        </p>
      </section>

      <section className="space-y-3">
        <H2>12. Cookies and Similar Storage</H2>
        <p className="text-xs">
          We use only the storage the site needs to work, listed in the <Link href="/legal/cookies">Cookie &amp; Storage Disclosure</Link>. There are no advertising or tracking cookies, so no consent banner is needed for them.
        </p>
      </section>

      <section className="space-y-3">
        <H2>13. Changes to This Policy</H2>
        <p className="text-xs">
          When we change this policy in a way that matters, we update the date above and, for new uses of your data, ask for your consent again where the law requires it. The latest version is always on this page.
        </p>
      </section>

      <section className="space-y-3" id="grievance">
        <H2>14. Contact and Grievance Officer</H2>
        <p className="text-xs">
          For any question, request or complaint about your data (under the Information Technology Act, 2000, the Intermediary Guidelines Rules, 2021 and the DPDP Act, 2023):
        </p>
        <div className="p-4 rounded-xl bg-canvas border border-border-subtle text-xs space-y-1">
          <p><strong className="text-text-primary">{LEGAL.grievanceOfficerTitle}{LEGAL.grievanceOfficerName ? `: ${LEGAL.grievanceOfficerName}` : ''}</strong>, {LEGAL.operator}</p>
          <p>Email: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a></p>
          {LEGAL.postalAddress && <p>Address: {LEGAL.postalAddress}</p>}
          <p>We acknowledge complaints within {LEGAL.acknowledgeHours} hours and aim to resolve them within {LEGAL.resolveDays} days.</p>
        </div>
      </section>
    </article>
  );
}
