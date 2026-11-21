'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Download, User, LogOut, LayoutDashboard, Menu, X, Sun, Moon, Laptop, Heart } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AuthModal } from '@/components/AuthModal';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';
import { CommandPalette } from '@/components/CommandPalette';
import { ToolItem } from '@banao/shared-types';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut, signInWithDemo, loading } = useAuth();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');
  const [favoritesCount, setFavoritesCount] = useState(0);

  // Sync theme with localStorage and system preference
  useEffect(() => {
    try {
      const stored = localStorage.getItem('banao_theme_v1') as 'light' | 'dark' | 'system' | null;
      if (stored) {
        setTheme(stored);
        applyTheme(stored);
      } else {
        setTheme('system');
        applyTheme('system');
      }

      // Read favourites count
      const favsRaw = localStorage.getItem('banao_favourites_v1');
      if (favsRaw) {
        const favs = JSON.parse(favsRaw);
        if (Array.isArray(favs)) {
          setFavoritesCount(favs.length);
        }
      }
    } catch { }
  }, []);

  const applyTheme = (nextTheme: 'light' | 'dark' | 'system') => {
    const isDark =
      nextTheme === 'dark' ||
      (nextTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const cycleTheme = () => {
    let next: 'light' | 'dark' | 'system' = 'light';
    if (theme === 'system') next = 'light';
    else if (theme === 'light') next = 'dark';
    else next = 'system';

    setTheme(next);
    try {
      localStorage.setItem('banao_theme_v1', next);
    } catch { }
    applyTheme(next);
  };

  // Global Cmd/Ctrl+K keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // PWA install prompt handler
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
      alert('To install Banao Buzz as an offline app, tap the Share or Install icon in your browser menu and select "Add to Home Screen".');
      return;
    }
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border-subtle bg-surface/90 backdrop-blur-md transition-colors duration-150">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center group gap-2" aria-label="Banao Buzz Home">
            <BanaoBuzzLogo size="md" showText={true} />
          </Link>

          {/* Clean User Navigation */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-text-secondary">
            <Link
              href="/"
              className={`transition-colors ${pathname === '/' ? 'text-accent font-bold' : 'hover:text-text-primary'}`}
            >
              All Tools
            </Link>
            <Link
              href="/#categories"
              className="hover:text-text-primary transition-colors"
            >
              Categories
            </Link>
            <Link
              href="/legal/data-guarantee"
              className={`transition-colors ${pathname.startsWith('/legal') ? 'text-accent font-bold' : 'hover:text-text-primary'}`}
            >
              Privacy & Offline Guarantee
            </Link>
          </nav>

          {/* Search Bar & Actions */}
          <div className="flex items-center gap-2.5">
            {/* Quick Search Button */}
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border-subtle bg-canvas hover:bg-surface hover:border-border-strong text-xs text-text-secondary transition-all cursor-pointer shadow-sm"
              aria-label="Search tools"
            >
              <Search className="w-3.5 h-3.5 text-text-muted" />
              <span className="hidden sm:inline">Search tools...</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded bg-surface border border-border-subtle text-text-muted">
                ⌘K
              </kbd>
            </button>

            {/* Light / Dark / System Theme Switcher */}
            <button
              onClick={cycleTheme}
              className="p-2 rounded-lg border border-border-subtle bg-surface hover:bg-canvas text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
              title={`Current theme: ${theme}. Click to change.`}
              aria-label="Toggle color theme"
            >
              {theme === 'light' ? (
                <Sun className="w-4 h-4 text-amber-500" />
              ) : theme === 'dark' ? (
                <Moon className="w-4 h-4 text-blue-400" />
              ) : (
                <Laptop className="w-4 h-4 text-text-muted" />
              )}
            </button>

            {/* Install PWA Button */}
            <button
              onClick={handleInstallClick}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-subtle hover:border-border-strong bg-surface text-xs font-semibold text-text-primary transition-colors shadow-sm"
              title="Install offline web app"
            >
              <Download className="w-3.5 h-3.5 text-text-muted" />
              <span>Install App</span>
            </button>

            {/* Optional Account / Sync (Non-blocking) */}
            {loading ? (
              <div className="w-20 h-7 rounded-lg bg-surface border border-border-subtle animate-pulse" aria-hidden="true" />
            ) : user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/10 border border-accent/20 text-xs font-semibold text-accent transition-colors"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span className="max-w-[100px] truncate">{user.displayName || 'Account'}</span>
                </Link>
                <button
                  onClick={() => signOut()}
                  className="p-1.5 rounded-lg text-text-muted hover:text-red-500 hover:bg-canvas transition-colors"
                  title="Sign Out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsAuthModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-xs font-semibold text-white transition-colors shadow-sm"
              >
                Sign In
              </button>
            )}

            {/* Mobile Hamburger Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-text-secondary hover:text-text-primary rounded-lg"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-border-subtle bg-surface px-4 py-4 space-y-3 animate-in slide-in-from-top-2 duration-150">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold text-text-primary py-1"
            >
              All Tools
            </Link>
            <Link
              href="/#categories"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold text-text-primary py-1"
            >
              Categories
            </Link>
            <Link
              href="/legal/data-guarantee"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold text-text-primary py-1"
            >
              Privacy & Offline Guarantee
            </Link>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleInstallClick();
              }}
              className="w-full text-left text-sm text-accent font-semibold py-1 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Install as Offline App</span>
            </button>
          </div>
        )}
      </header>

      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onSelectTool={(tool: ToolItem) => router.push(`/tool/${tool.slug}`)}
      />
    </>
  );
}
