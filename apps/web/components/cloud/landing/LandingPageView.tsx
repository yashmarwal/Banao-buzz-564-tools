import React from 'react';
import { Mail, MessageCircle } from 'lucide-react';
import type { PublicLanding } from '@/lib/cloud/landing';
import { absoluteUrl } from '@/lib/site';
import { ContactForm } from './ContactForm';

const BUTTON = 'inline-flex min-h-[44px] items-center justify-center rounded-full px-6 text-[13px] font-extrabold uppercase tracking-[0.12em] transition-colors duration-150';

/**
 * A business's public page, laid out like a company website: a banner with the picture, a coloured strip with the ways
 * to reach them, an About section and a contact box. Every piece of text is shown as plain text (React escapes it), the
 * picture is a checked data URL, each fact appears once, and nothing here needs the visitor to have an account.
 * Rendered on the server so search engines see it.
 */
export function LandingPageView({ page }: { page: PublicLanding }) {
  const hasAbout = page.description.trim() !== '';
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="relative isolate flex min-h-[420px] flex-col overflow-hidden bg-pop-ink text-white sm:min-h-[500px]">
        {page.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={page.image} alt={page.name} className="absolute inset-0 -z-20 h-full w-full object-cover" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-pop-ink/95 via-pop-ink/80 to-pop-ink/55" aria-hidden="true" />

        <nav aria-label="Page sections" className="mx-auto flex w-full max-w-5xl items-center justify-end gap-5 px-5 pt-5 text-[12.5px] font-bold uppercase tracking-[0.14em] sm:px-8">
          {hasAbout && <a href="#about" className="inline-flex min-h-[44px] items-center text-white/85 hover:text-white">About</a>}
          <a href="#contact" className="inline-flex min-h-[44px] items-center text-white/85 hover:text-white">Contact</a>
        </nav>

        <div className="mx-auto flex w-full max-w-5xl flex-1 items-center px-5 pb-12 pt-6 sm:px-8 sm:pb-20">
          <div className="max-w-2xl border-l-4 border-pop-sun pl-5 sm:pl-7">
            <h1 className="font-display text-3xl font-extrabold uppercase leading-tight tracking-wide [overflow-wrap:anywhere] sm:text-5xl">{page.name}</h1>
            {page.tagline && <p className="mt-4 text-base leading-relaxed text-white/90 [overflow-wrap:anywhere] sm:text-lg">{page.tagline}</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#contact" className={`${BUTTON} bg-pop-sun text-pop-ink hover:brightness-105`}>Get in touch</a>
              {hasAbout && <a href="#about" className={`${BUTTON} border-2 border-white/80 text-white hover:bg-white/10`}>About us</a>}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section aria-label="Ways to reach us" className="bg-gradient-to-r from-pop-sun to-pop-coral text-pop-ink">
          <ul className="mx-auto grid w-full max-w-5xl gap-5 px-5 py-7 sm:grid-cols-2 sm:px-8">
            {page.email && (
              <li className="flex items-center gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-pop-ink" aria-hidden="true"><Mail className="h-5 w-5" /></span>
                <span className="min-w-0">
                  <span className="block text-[12px] font-extrabold uppercase tracking-[0.14em]">Email</span>
                  <a href={`mailto:${page.email}`} className="block text-[14px] font-semibold underline [overflow-wrap:anywhere]">{page.email}</a>
                </span>
              </li>
            )}
            {page.whatsapp && (
              <li className="flex items-center gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-pop-ink" aria-hidden="true"><MessageCircle className="h-5 w-5" /></span>
                <span className="min-w-0">
                  <span className="block text-[12px] font-extrabold uppercase tracking-[0.14em]">WhatsApp</span>
                  <a href={`https://wa.me/${page.whatsapp}`} target="_blank" rel="noopener noreferrer" className="block text-[14px] font-semibold underline [overflow-wrap:anywhere]">+{page.whatsapp}</a>
                </span>
              </li>
            )}
          </ul>
        </section>

        {hasAbout && (
          <section id="about" aria-labelledby="about-title" className="scroll-mt-4 bg-canvas">
            <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
              <h2 id="about-title" className="font-display text-2xl font-extrabold uppercase tracking-wide text-text-primary sm:text-3xl">About us</h2>
              <div className="mb-6 mt-3 h-1 w-16 rounded-full bg-gradient-to-r from-pop-sun to-pop-coral" aria-hidden="true" />
              <p className="max-w-3xl whitespace-pre-line break-words text-[15.5px] leading-[1.8] text-text-secondary">{page.description}</p>
            </div>
          </section>
        )}

        <section id="contact" aria-labelledby="contact-title" className="scroll-mt-4 border-t border-border-subtle bg-surface">
          <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
            <h2 id="contact-title" className="font-display text-2xl font-extrabold uppercase tracking-wide text-text-primary sm:text-3xl">Get in touch</h2>
            <div className="mb-6 mt-3 h-1 w-16 rounded-full bg-gradient-to-r from-pop-sun to-pop-coral" aria-hidden="true" />
            <div className="max-w-2xl rounded-lg border border-border-subtle bg-canvas p-5 shadow-sm sm:p-6">
              <ContactForm pageName={page.name} email={page.email} whatsapp={page.whatsapp} />
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-pop-ink px-5 py-6 text-center text-[12.5px] font-semibold text-white/75">
        {/* Plain links to the main site: on a name like shop.banao-buzz.com a "/" link would just show this page again. */}
        Made with <a href={absoluteUrl('/')} className="font-extrabold text-white underline">Banao Buzz</a>
        {' · '}
        <a href={absoluteUrl('/share/landing')} className="font-extrabold text-white underline">Make your own page</a>
      </footer>
    </div>
  );
}
