import React from 'react';
import Link from 'next/link';
import type { PublicLanding } from '@/lib/cloud/landing';
import { ContactForm } from './ContactForm';

/**
 * A business's public page. Every piece of text is shown as plain text (React escapes it), the picture is a checked
 * data URL, and nothing here needs the visitor to have an account. Rendered on the server so search engines see it.
 */
export function LandingPageView({ page }: { page: PublicLanding }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <main className="flex-1">
        <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
          <header className="space-y-4">
            {page.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={page.image} alt={`${page.name}`} className="mx-auto max-h-[420px] w-full rounded-2xl border-2 border-pop-ink bg-surface object-cover shadow-toon-sm dark:border-black" />
            )}
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">{page.name}</h1>
            {page.tagline && <p className="text-lg font-semibold text-text-secondary">{page.tagline}</p>}
          </header>

          {page.description && (
            <section aria-label="About" className="mt-6">
              <p className="whitespace-pre-line break-words text-[15px] leading-relaxed text-text-secondary">{page.description}</p>
            </section>
          )}

          <section aria-labelledby="contact-title" className="mt-10 rounded-2xl border-2 border-pop-ink bg-surface p-5 shadow-toon-sm dark:border-black sm:p-6">
            <h2 id="contact-title" className="mb-4 font-display text-xl font-extrabold text-text-primary">Get in touch</h2>
            <ContactForm pageName={page.name} email={page.email} whatsapp={page.whatsapp} />
          </section>
        </div>
      </main>
      <footer className="border-t-2 border-pop-ink py-5 text-center text-[12.5px] font-semibold text-text-muted dark:border-black">
        Made with <Link href="/" className="font-extrabold text-text-secondary underline">Banao Buzz</Link>
        {' · '}
        <Link href="/share/landing" className="font-extrabold text-text-secondary underline">Make your own page</Link>
      </footer>
    </div>
  );
}
