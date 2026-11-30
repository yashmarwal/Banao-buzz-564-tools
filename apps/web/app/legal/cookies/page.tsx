import React from 'react';

export const metadata = {
  title: 'Cookie & Storage Disclosure — Banao Buzz',
  description: 'Complete disclosure of local storage keys and third-party endpoints utilized by Banao Buzz.',
};

export default function CookiePolicyPage() {
  return (
    <article className="space-y-6 text-text-secondary leading-relaxed">
      <div className="border-b border-border-subtle pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-text-primary mb-2">Cookie &amp; Local Storage Disclosure</h1>
        <p className="text-xs font-semibold text-text-muted uppercase">Last Updated: December 1, 2026</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">1. Zero Advertising or Tracking Cookies</h2>
        <p>
          Banao Buzz does not set any advertising cookies, behavioral tracking tags, retargeting pixels, or surveillance scripts. We do not integrate Google Analytics, Meta Pixel, or commercial ad networks.
        </p>
        <p className="text-xs">
          Everything listed below is strictly necessary to make the site work or to remember a choice you made (like dark mode), so under the EU ePrivacy rules and India&apos;s DPDP Act no consent banner is needed. It never leaves your device unless stated, and you can clear it any time in your browser&apos;s site settings. Clearing it signs you out and resets your preferences.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">2. Local Storage Keys Used</h2>
        <p className="text-xs">
          The table below lists every key stored in your browser&apos;s local storage by Banao Buzz, along with its specific purpose and lifetime:
        </p>

        <div className="overflow-x-auto border border-border-subtle rounded-xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-canvas border-b border-border-subtle text-text-primary font-bold">
                <th className="py-2.5 px-3 font-mono">Storage Key</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Purpose</th>
                <th className="py-2.5 px-3">Stored On Server?</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_usage_v1</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Keeps your personal execution counts on this device.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_studio_v1</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Remembers which tools are open in your Studio tabs.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_tray_v1</td>
                <td className="py-2.5 px-3">Browser database (IndexedDB)</td>
                <td className="py-2.5 px-3">Holds results you send to the Studio Tray, including files, for 24 hours. Deleted automatically after that and when you sign out.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_favourites_v1</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Stores the list of tools you pinned as favourites.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_recents_v1</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Stores your recently used tool slugs for quick navigation.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_currency_v1</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Remembers the currency you chose for the Currency Converter and price displays.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_studio_rail_v1</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Remembers whether the Studio side panel is open or collapsed.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_tool_requests_v1</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Keeps, on this device only, the tool requests you type into the &quot;Request a tool&quot; box.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_favourites, banao_usage_metrics, banao_local_tool_usage</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Older names of the favourites and usage lists above. They are read once, moved to the current keys, and nothing else is done with them.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_theme_v1</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Remembers your light or dark appearance choice.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_avatar_v1</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Remembers which cartoon avatar you picked for your account on this device.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_review_v1</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Remembers the day the star-rating pop-up was last shown (and the day you sent a review), so it asks at most once a day.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_game_feedback</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Remembers whether game sounds and the turn buzz are on or off.</td>
                <td className="py-2.5 px-3 font-semibold text-emerald-600">No (Device Only)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-mono text-[11px] text-accent">banao_supabase_auth_token</td>
                <td className="py-2.5 px-3">Local Storage</td>
                <td className="py-2.5 px-3">Stores your active authentication JWT (signed-in users only).</td>
                <td className="py-2.5 px-3 text-text-muted">Managed by Supabase</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-text-primary">3. Third-Party Requests</h2>
        <ul className="list-disc pl-5 space-y-1 text-xs">
          <li><strong>Supabase:</strong> Authenticated sessions, star ratings and the data of the Share &amp; Play features.</li>
          <li><strong>Google OAuth:</strong> the only way to sign in. Google is contacted only after you press <em>Continue with Google</em>; nothing from Google loads when you just visit. Google may set its own cookies on accounts.google.com while you sign in, under its own Cookie Policy. We use no Google Fonts, Analytics, reCAPTCHA or Maps.</li>
          <li><strong>Exchange Rate API:</strong> Public market rates used solely by the Currency Converter.</li>
          <li><strong>Offline app files:</strong> the installable app stores copies of the site&apos;s own files (pages, scripts, icons) in your browser&apos;s cache so tools work without internet. They hold no personal data and can be removed by uninstalling the app or clearing site data.</li>
        </ul>
      </section>
    </article>
  );
}
