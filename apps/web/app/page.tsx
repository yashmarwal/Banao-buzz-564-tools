'use client';

import React, { useState, useEffect } from 'react';
import { Header } from '@/components/Header';
import { DesktopWorkbench } from '@/components/desktop/DesktopWorkbench';
import { MobileWorkbench } from '@/components/mobile/MobileWorkbench';
import { CommandPalette } from '@/components/CommandPalette';
import { AuthModal } from '@/components/AuthModal';
import { ALL_TOOLS, getFeaturedTools } from '@banao/tool-registry';
import { ToolItem } from '@banao/shared-types';
import { useAuth } from '@/context/AuthContext';
import { Shield, Zap, Sparkles } from 'lucide-react';

export default function HomePage() {
  const { user, signInWithDemo } = useAuth();
  const [selectedTool, setSelectedTool] = useState<ToolItem>(ALL_TOOLS[0]);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] text-zinc-100 overflow-hidden">
      {/* Top Header */}
      <Header
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      {/* Public Awareness / Anti-Slop Banner for Guests */}
      {!user && (
        <div className="bg-zinc-950 border-b border-zinc-800/80 px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-zinc-300">
            <span className="w-2 h-2 rounded-full bg-[#ff4400]"></span>
            <span>
              <strong>Public Preview:</strong> 584 client-side tools available. Sign in or click Demo to activate full compute memory.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={signInWithDemo}
              className="px-2.5 py-1 rounded bg-[#ff4400] text-[11px] font-semibold text-white hover:bg-[#ff5511] transition-colors"
            >
              1-Click Demo
            </button>
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] font-medium text-zinc-300 hover:text-white transition-colors"
            >
              Sign In
            </button>
          </div>
        </div>
      )}

      {/* Responsive View: Desktop Multi-Pane Workbench vs. Mobile Ergonomic Touch Interface */}
      <div className="flex-1 flex overflow-hidden">
        {isMobile ? (
          <MobileWorkbench
            initialTool={selectedTool}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
          />
        ) : (
          <DesktopWorkbench
            initialTool={selectedTool}
          />
        )}
      </div>

      {/* Global Modals */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onSelectTool={(tool) => setSelectedTool(tool)}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />
    </div>
  );
}
