'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, Download, User, LogOut, LayoutDashboard, Shield, Grid, Menu, X, Sun, Moon, RotateCcw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AuthModal } from '@/components/AuthModal';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';
import { CommandPalette } from '@/components/CommandPalette';
import { useRouter } from 'next/navigation';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut, signInWithDemo } = useAuth();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const toggleTheme = () => {
    if (isDarkMode) {
      document.documentElement.classList.remove('dark');
      setIsDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      setIsDarkMode(true);
    }
  };

  const handleHardPurge = () => {
    try {
      if ('caches' in window) {
        caches.keys().then(keys => {
          keys.forEach(k => caches.delete(k));
        });
      }
      localStorage.clear();
      window.location.reload();
    } catch (e) {
      window.location.reload();
    }
  };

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
      <header className="sticky top-0 z-40 w-full border-b border-[#E2E5EB] bg-white/95 backdrop-blur-md shadow-enterprise">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Odoo / Zoho Style Brand Mark (#banao-buzz-mark) */}
          <Link href="/" className="flex items-center group">
            <BanaoBuzzLogo size="md" showText={true} isDark={isDarkMode} />
          </Link>

          {/* Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
            <Link 
              href="/" 
              className={`transition-colors ${pathname === '/' ? 'text-[#0F62FE]' : 'hover:text-[#111827]'}`}
            >
              Tools Directory
            </Link>
            <Link 
              href="/dashboard" 
              className={`transition-colors ${pathname === '/dashboard' ? 'text-[#0F62FE]' : 'hover:text-[#111827]'}`}
            >
              Desktop Workstation
            </Link>
            <Link 
              href="/legal/data-guarantee" 
              className={`transition-colors ${pathname.startsWith('/legal') ? 'text-[#0F62FE]' : 'hover:text-[#111827]'}`}
            >
              Zero-Server Pipeline
            </Link>
          </nav>

          {/* Quick Search & User CTAs */}
          <div className="flex items-center gap-3">
            {/* Quick Search Button */}
            <button
              onClick={() => setIsCommandPaletteOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-[#E2E5EB] bg-[#F8F9FA] hover:bg-white hover:border-[#CBD5E1] text-xs text-[#4B5563] transition-all cursor-pointer shadow-enterprise"
            >
              <Search className="w-3.5 h-3.5 text-[#9CA3AF]" />
              <span className="hidden sm:inline">Search 584 tools...</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[9px] font-mono rounded bg-white border border-[#E2E5EB] text-[#6B7280]">
                ⌘K
              </kbd>
            </button>

            {/* Daylight / Carbon Dark Toggle */}
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-md border border-[#E2E5EB] bg-white hover:bg-[#F8F9FA] text-[#4B5563] hover:text-[#111827] transition-colors shadow-enterprise"
              title={isDarkMode ? 'Switch to Daylight Light Mode' : 'Switch to Carbon Dark Mode'}
            >
              {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            {/* Cache Reset Button */}
            <button
              onClick={handleHardPurge}
              className="hidden sm:inline-flex p-1.5 rounded-md border border-[#E2E5EB] bg-white hover:bg-[#F8F9FA] text-[#6B7280] hover:text-[#111827] transition-colors shadow-enterprise"
              title="Purge Local Cache & Refresh"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {/* Install PWA Button */}
            <button
              onClick={handleInstallClick}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E2E5EB] hover:border-[#CBD5E1] bg-white text-xs font-semibold text-[#111827] transition-colors shadow-enterprise"
              title="Download installable PWA"
            >
              <Download className="w-3.5 h-3.5 text-[#6B7280]" />
              <span>Install PWA</span>
            </button>

            {/* Auth / Account State */}
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#EDF5FF] border border-[#D0E2FF] text-xs font-semibold text-[#0F62FE] transition-colors"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span className="max-w-[120px] truncate">{user.displayName}</span>
                </Link>
                <button
                  onClick={() => signOut()}
                  className="p-1.5 rounded-md text-[#6B7280] hover:text-red-600 hover:bg-[#F3F4F6] transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={signInWithDemo}
                  className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-[#E2E5EB] hover:border-[#CBD5E1] text-xs font-semibold text-[#4B5563] hover:text-[#111827] transition-colors shadow-enterprise"
                >
                  Demo Mode
                </button>
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="px-4 py-1.5 rounded-md bg-[#0F62FE] hover:bg-[#0353E9] text-xs font-bold text-white transition-colors shadow-sm"
                >
                  Sign In
                </button>
              </div>
            )}

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-[#4B5563] hover:text-[#111827]"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-[#E2E5EB] bg-white px-4 py-4 space-y-3">
            <Link 
              href="/" 
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold text-[#111827] py-1"
            >
              Tools Directory
            </Link>
            <Link 
              href="/dashboard" 
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold text-[#111827] py-1"
            >
              Dashboard Workstation
            </Link>
            <Link 
              href="/legal/data-guarantee" 
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-semibold text-[#111827] py-1"
            >
              Zero-Server Pipeline
            </Link>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleInstallClick();
              }}
              className="w-full text-left text-sm text-[#0F62FE] font-bold py-1"
            >
              Install as PWA App
            </button>
          </div>
        )}
      </header>

      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      <CommandPalette 
        isOpen={isCommandPaletteOpen} 
        onClose={() => setIsCommandPaletteOpen(false)} 
        onSelectTool={(tool) => router.push(`/tool/${tool.slug}`)} 
      />
    </>
  );
}
