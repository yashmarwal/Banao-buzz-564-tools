'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search, Download, LogOut, LayoutDashboard, Menu, X,
  ArrowUpRight, UserRound
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';
import { CommandPalette } from '@/components/CommandPalette';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Collapse } from '@/components/ui/Collapse';
import { ToolItem } from '@banao/shared-types';

// `bar: false` links live in the phone menu and the footer only, so the top bar stays short and never wraps.
const NAV_LINKS = [
  { href: '/', label: 'All Tools', bar: true, match: (p: string) => p === '/' },
  { href: '/studio', label: 'Studio', bar: true, match: (p: string) => p.startsWith('/studio') },
  { href: '/share', label: 'Share & Play', bar: true, match: (p: string) => /^\/(share|f|v|s|t|g)(\/|$)/.test(p) },
  { href: '/#categories', label: 'Categories', bar: true, match: () => false },
  { href: '/legal/data-guarantee', label: 'Privacy', bar: false, match: (p: string) => p.startsWith('/legal') }
];

interface NavbarProps {
  /** Override what picking a tool in ⌘K does (Studio opens a tab instead of navigating). */
  onSelectTool?: (tool: ToolItem) => void;
}

export function Navbar({ onSelectTool }: NavbarProps = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut, openAuthModal } = useAuth();
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
      }
    };
    // Other surfaces (e.g. the Studio "+" tab button) open the palette through this event.
    const openFromEvent = () => setIsCommandPaletteOpen(true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('banao:open-palette', openFromEvent);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('banao:open-palette', openFromEvent);
    };
  }, []);

  useEffect(() => {
    // Already opened as an installed app: nothing left to offer.
    setInstalled(window.matchMedia('(display-mode: standalone)').matches);
  }, []);

  useEffect(() => {
    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      alert('To install Banao Buzz as an offline app, open your browser menu and choose "Install app" or "Add to Home Screen".');
      return;
    }
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b-2 border-pop-ink bg-canvas dark:border-black">
        <div className="container-page flex h-[64px] items-center gap-2">

          <Link href="/" className="flex items-center rounded-xl focus-ring" aria-label="Banao Buzz home">
            <BanaoBuzzLogo size="md" showText={true} />
          </Link>

          {/* Desktop primary navigation */}
          <nav className="ml-6 hidden shrink-0 items-center gap-1 lg:flex xl:ml-8 xl:gap-1.5" aria-label="Primary">
            {NAV_LINKS.filter((link) => link.bar).map((link) => {
              const active = link.match(pathname);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-bold transition-colors ${
                    active
                      ? 'border-2 border-pop-ink bg-pop-sun text-pop-ink shadow-toon-sm dark:border-black'
                      : 'text-text-secondary hover:bg-surface hover:text-text-primary'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            {/* Desktop search trigger */}
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="hidden h-10 w-[240px] items-center gap-2 rounded-xl border-2 border-pop-ink bg-surface px-3 text-[13px] font-semibold text-text-muted shadow-toon-sm transition-transform hover:-translate-y-0.5 dark:border-black xl:flex"
              aria-label="Search tools"
            >
              <Search className="h-4 w-4 text-accent" />
              <span className="flex-1 text-left">Search tools</span>
              <kbd className="rounded border-2 border-pop-ink bg-pop-sun px-1.5 py-0.5 font-mono text-[10px] font-bold text-pop-ink dark:border-black">
                ⌘K
              </kbd>
            </button>

            <div className="hidden md:block">
              <ThemeToggle />
            </div>

            {/* Mobile search trigger */}
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-pop-ink bg-surface text-text-primary shadow-toon-sm dark:border-black xl:hidden"
              aria-label="Search tools"
            >
              <Search className="h-4 w-4" />
            </button>


            <button
              onClick={handleInstallClick}
              className="hidden h-9 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 text-[13px] font-medium text-text-secondary transition-colors hover:text-text-primary xl:flex"
              title="Install offline app"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Install</span>
            </button>

            <span className="mx-1 hidden h-5 w-px bg-border-subtle sm:block" aria-hidden="true" />

            {user ? (
              <div className="flex items-center gap-1">
                <Link
                  href="/studio"
                  className="hidden h-9 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 text-[13px] font-medium text-text-primary transition-colors hover:border-border-strong xl:flex"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-text-muted" />
                  <span className="max-w-[110px] truncate">{user.displayName || 'Workspace'}</span>
                </Link>
                <Link
                  href="/account"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-canvas hover:text-text-primary"
                  title="Your account"
                  aria-label="Your account"
                >
                  <UserRound className="h-4 w-4" />
                </Link>
                <button
                  onClick={() => signOut()}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-canvas hover:text-red-500"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={openAuthModal}
                className="toon-press flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-pop-ink bg-accent px-3 text-[13px] font-extrabold text-white shadow-toon-sm hover:bg-accent-hover dark:border-black sm:px-4"
              >
                <span>Sign in</span>
                <ArrowUpRight className="hidden h-3.5 w-3.5 sm:block" />
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-pop-ink bg-surface text-text-primary shadow-toon-sm dark:border-black lg:hidden"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile sheet: slides open */}
        <Collapse open={mobileMenuOpen} className="lg:hidden">
          <div className="border-t-2 border-pop-ink bg-canvas dark:border-black">
            <div className="container-page py-4">
              <div className="grid grid-cols-2 gap-2">
                {[...NAV_LINKS, ...(user ? [{ href: '/account', label: 'Your account', bar: false, match: () => false }] : [])].map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl border-2 border-pop-ink bg-surface px-3 py-3 text-sm font-bold text-text-primary shadow-toon-sm dark:border-black"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleInstallClick();
                }}
                className="mt-2 flex w-full items-center gap-2 rounded-lg border border-dashed border-border-strong px-3 py-2.5 text-sm font-medium text-text-secondary"
              >
                <Download className="h-4 w-4" />
                Install as offline app
              </button>
            </div>
          </div>
        </Collapse>
      </header>

      {/* Phones: the two things that used to hide in the menu sit right under the header and scroll away with the page.
          The Studio has its own phone navigation, so it does not get this row. */}
      {!pathname.startsWith('/studio') && (
        <nav aria-label="Quick links" className="border-b border-border-subtle bg-canvas lg:hidden">
          <div className="container-page flex gap-2 overflow-x-auto py-2 no-scrollbar">
            {NAV_LINKS.filter((link) => link.href === '/studio' || link.href === '/share').map((link) => {
              const active = link.match(pathname);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full border-2 border-pop-ink px-4 text-[13px] font-extrabold dark:border-black ${
                    active ? 'bg-pop-sun text-pop-ink shadow-toon-sm' : 'bg-surface text-text-primary'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
            {!installed && (
              <button
                onClick={handleInstallClick}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-dashed border-border-strong px-4 text-[13px] font-bold text-text-secondary"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Install app
              </button>
            )}
          </div>
        </nav>
      )}

      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onSelectTool={onSelectTool ?? ((tool: ToolItem) => router.push(`/tool/${tool.slug}`))}
      />
    </>
  );
}
