import React from 'react';

export const metadata = {
  title: 'Cookie & Storage Policy — Banao Buzz 564',
  description: 'Disclosure on browser cookies and local storage mechanisms.',
};

export default function CookiesPage() {
  return (
    <article className="space-y-6">
      <div className="border-b border-zinc-800 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-white mb-2">Cookie & Local Storage Policy</h1>
        <p className="text-xs font-mono text-zinc-500 uppercase">Effective Date: November 19, 2026</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">1. Strict Minimal Cookie Policy</h2>
        <p>
          Banao Buzz 564 does <strong>not</strong> employ third-party tracking cookies, marketing pixels, social tracker scripts, or behavioral profiling cookies.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">2. Essential Cookies Only</h2>
        <p>
          We utilize strictly necessary first-party session cookies to keep you signed in to your account via Supabase Auth (e.g. <code>sb-*-auth-token</code>). These cookies are essential for verifying your account status and ensuring authorized access to the tool workbench.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">3. Client-Side Browser Storage (IndexedDB & LocalStorage)</h2>
        <p>
          Our application makes use of browser-native storage APIs to provide an offline-first PWA experience:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-xs">
          <li><strong>localStorage:</strong> Stores your dark/light theme preference, offline feature usage counters, and pinned favorite tools.</li>
          <li><strong>IndexedDB / CacheStorage:</strong> Used by Service Workers to store WebAssembly binaries (such as DuckDB, Pyodide, and Tesseract OCR models) so they load instantly without redownloading.</li>
        </ul>
        <p className="text-xs text-zinc-400">
          This storage resides exclusively on your local hardware and is never synced to our servers without your explicit manual export.
        </p>
      </section>
    </article>
  );
}
