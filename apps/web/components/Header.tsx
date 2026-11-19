'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, Download, ShieldCheck, User, LogOut, Zap, Terminal } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface HeaderProps {
  onOpenCommandPalette: () => void;
  onOpenAuthModal: () => void;
}

export function Header({ onOpenCommandPalette, onOpenAuthModal }: HeaderProps) {
  const { user, signOut, signInWithDemo } = useAuth();
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      alert('To install Banao Buzz as a PWA, use your browser menu and select "Install" or "Add to Home Screen".');
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstallable(false);
    }
    setDeferredPrompt(null);
  };

  return (
    <header className="h-14 border-b border-zinc-800 bg-[#09090b] px-4 md:px-6 flex items-center justify-between sticky top-0 z-40 select-none">
      {/* Brand & Stats */}
      <div className="flex items-center gap-3">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-7 h-7 rounded bg-zinc-900 border border-zinc-700 flex items-center justify-center font-mono font-bold text-xs text-white group-hover:border-[#ff4400] transition-colors">
            564
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-sm tracking-tight text-white group-hover:text-zinc-200">
              BANAO BUZZ
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 hidden sm:inline">
              584 Ephemeral Tools
            </span>
          </div>
        </Link>

        <div className="hidden lg:flex items-center gap-1.5 ml-4 px-2.5 py-1 rounded bg-zinc-900/80 border border-zinc-800 text-[11px] font-mono text-zinc-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>100% Client-Side &bull; Zero Server Retention</span>
        </div>
      </div>

      {/* Center Search Trigger */}
      <div className="flex-1 max-w-md mx-4 hidden md:block">
        <button
          onClick={onOpenCommandPalette}
          className="w-full flex items-center justify-between px-3 py-1.5 rounded border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-900 hover:border-zinc-700 text-xs text-zinc-400 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-zinc-500" />
            <span>Search 584 tools...</span>
          </div>
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-zinc-800 border border-zinc-700 text-zinc-400">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        {/* Mobile Search Button */}
        <button
          onClick={onOpenCommandPalette}
          className="md:hidden p-2 text-zinc-400 hover:text-white rounded border border-zinc-800 bg-zinc-900/60"
          aria-label="Search Tools"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* PWA Install Button */}
        <button
          onClick={handleInstallClick}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-zinc-800 hover:border-zinc-700 bg-zinc-900 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
          title="Install as Progressive Web App"
        >
          <Download className="w-3.5 h-3.5 text-zinc-400" />
          <span className="hidden sm:inline">Install PWA</span>
        </button>

        {/* Guarantee Link */}
        <Link
          href="/legal/data-guarantee"
          className="hidden xl:flex items-center gap-1 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#ff4400]" />
          <span>Privacy Guarantee</span>
        </Link>

        {/* Auth State */}
        {user ? (
          <div className="flex items-center gap-2 pl-2 border-l border-zinc-800">
            <div className="flex items-center gap-1.5 text-xs font-mono text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-[#ff4400]"></span>
              <span className="hidden sm:inline">{user.displayName}</span>
            </div>
            <button
              onClick={() => signOut()}
              className="p-1.5 text-zinc-400 hover:text-red-400 rounded hover:bg-zinc-900 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              onClick={signInWithDemo}
              className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs font-mono text-zinc-300 hover:text-white transition-colors"
              title="Instant 1-Click Sandbox Session"
            >
              <Zap className="w-3.5 h-3.5 text-[#ff4400]" />
              <span>Demo</span>
            </button>
            <button
              onClick={onOpenAuthModal}
              className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#ff4400] hover:bg-[#ff5511] text-xs font-semibold text-white transition-colors"
            >
              <User className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
