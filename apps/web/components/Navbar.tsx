'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, Download, User, LogOut, LayoutDashboard, Shield, Wrench, Menu, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AuthModal } from '@/components/AuthModal';
import { CommandPalette } from '@/components/CommandPalette';
import { ALL_TOOLS } from '@banao/tool-registry';
import { useRouter } from 'next/navigation';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut, signInWithDemo } = useAuth();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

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
      alert('To install Banao Buzz as a PWA, tap the Share or Install icon in your browser menu and choose "Add to Home Screen".');
      return;
    }
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-zinc-800 bg-[#09090b]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-md bg-[#ff4400] flex items-center justify-center text-white font-bold text-sm tracking-tight shadow-sm">
              564
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-base tracking-tight text-white group-hover:text-zinc-200 transition-colors">
                Banao Buzz
              </span>
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                584 Free PWA Tools
              </span>
            </div>
          </Link>

          {/* Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm">
            <Link 
              href="/" 
              className={`transition-colors ${pathname === '/' ? 'text-[#ff4400] font-medium' : 'text-zinc-400 hover:text-white'}`}
            >
              Explore Tools
            </Link>
            <Link 
              href="/dashboard" 
              className={`transition-colors ${pathname === '/dashboard' ? 'text-[#ff4400] font-medium' : 'text-zinc-400 hover:text-white'}`}
            >
              Dashboard
            </Link>
            <Link 
              href="/legal/data-guarantee" 
              className={`transition-colors ${pathname.startsWith('/legal') ? 'text-[#ff4400] font-medium' : 'text-zinc-400 hover:text-white'}`}
            >
              Zero-Retention
            </Link>
          </nav>

          {/* Quick Search & User CTAs */}
          <div className="flex items-center gap-3">
            {/* Quick Search Button */}
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-900 hover:border-zinc-700 text-xs text-zinc-400 transition-all cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-zinc-400" />
              <span className="hidden sm:inline">Search 584 tools...</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded bg-zinc-800 border border-zinc-700 text-zinc-400">
                ⌘K
              </kbd>
            </button>

            {/* Install PWA */}
            <button
              onClick={handleInstallClick}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-800 hover:border-zinc-700 bg-zinc-900 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
              title="Download installable PWA"
            >
              <Download className="w-3.5 h-3.5 text-zinc-400" />
              <span>Install PWA</span>
            </button>

            {/* Auth / Account State */}
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs text-zinc-200 transition-colors"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-[#ff4400]" />
                  <span className="max-w-[120px] truncate">{user.displayName}</span>
                </Link>
                <button
                  onClick={() => signOut()}
                  className="p-1.5 rounded-md text-zinc-400 hover:text-red-400 hover:bg-zinc-900 transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={signInWithDemo}
                  className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
                >
                  Demo Mode
                </button>
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-md bg-[#ff4400] hover:bg-[#ff5511] text-xs font-semibold text-white transition-colors shadow-sm"
                >
                  Sign In
                </button>
              </div>
            )}

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-zinc-400 hover:text-white"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-zinc-800 bg-[#0c0c0e] px-4 py-4 space-y-3">
            <Link 
              href="/" 
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm text-zinc-300 hover:text-white py-1"
            >
              Explore Tools
            </Link>
            <Link 
              href="/dashboard" 
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm text-zinc-300 hover:text-white py-1"
            >
              Dashboard
            </Link>
            <Link 
              href="/legal/data-guarantee" 
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm text-zinc-300 hover:text-white py-1"
            >
              Zero-Retention Guarantee
            </Link>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleInstallClick();
              }}
              className="w-full text-left text-sm text-[#ff4400] font-medium py-1"
            >
              Install as PWA App
            </button>
          </div>
        )}
      </header>

      {/* Global Modals */}
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      <CommandPalette 
        isOpen={isCommandPaletteOpen} 
        onClose={() => setIsCommandPaletteOpen(false)} 
        onSelectTool={(tool) => router.push(`/tool/${tool.slug}`)} 
      />
    </>
  );
}
