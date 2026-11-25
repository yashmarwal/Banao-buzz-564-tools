'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Cloud, LogIn } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { useAuth } from '@/context/AuthContext';
import { Panel, PrimaryButton } from './ui';

/** The page frame for every online feature: site header, a title, the content, site footer. */
export function CloudShell({ title, subtitle, back, children }: { title: string; subtitle?: string; back?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <div className="container-page py-6 sm:py-10">
          {back && (
            <Link href={back.href} className="mb-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg text-[13px] font-bold text-text-secondary hover:text-text-primary focus-ring">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {back.label}
            </Link>
          )}
          <header className="mb-6 max-w-2xl">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">{title}</h1>
            {subtitle && <p className="mt-2 text-sm leading-relaxed text-text-secondary">{subtitle}</p>}
          </header>
          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}

/**
 * Shows its children only to a signed-in person when the online service is connected. Otherwise it says plainly why
 * not (and what to do), so nothing here ever fails silently.
 */
export function CloudGate({ children }: { children: React.ReactNode }) {
  const { isConfigured, user, loading, openAuthModal } = useAuth();

  if (!isConfigured) {
    return (
      <Panel role="status" tone="sun">
        <div className="flex items-start gap-3">
          <Cloud className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-extrabold">Not switched on in this copy of the app</p>
            <p className="mt-1 text-sm leading-relaxed">These features keep a little data online for a short time, so they need the online service (Supabase) connected. The tools on the rest of the site work without it.</p>
          </div>
        </div>
      </Panel>
    );
  }
  if (loading) {
    return <div className="skeleton h-40 max-w-2xl rounded-2xl" aria-busy="true" aria-label="Loading" />;
  }
  if (!user) {
    return (
      <Panel className="max-w-xl">
        <h2 className="font-display text-lg font-extrabold">Sign in to continue</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">It is free. Signing in keeps it to one person, one vote or answer, and lets you find your own things again.</p>
        <PrimaryButton className="mt-4" onClick={openAuthModal}><LogIn className="h-4 w-4" aria-hidden="true" /> Sign in or create an account</PrimaryButton>
      </Panel>
    );
  }
  return <>{children}</>;
}
