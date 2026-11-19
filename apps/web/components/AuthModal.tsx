'use client';

import React, { useState } from 'react';
import { X, Lock, Zap, Mail, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { BanaoBuzzLogo } from './BanaoBuzzLogo';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { signIn, signInWithDemo } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setMessage(null);

    const { error } = await signIn(email);
    setLoading(false);

    if (error) {
      setMessage(`Notice: ${error}`);
    } else {
      setMessage('Session active! Loading tool suite...');
      setTimeout(() => {
        onClose();
      }, 500);
    }
  };

  const handleDemo = () => {
    signInWithDemo();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white border border-[#E2E5EB] rounded-xl shadow-enterprise-lg p-6 relative text-[#111827]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-[#6B7280] hover:text-[#111827] rounded-md hover:bg-[#F3F4F6] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-4">
          <BanaoBuzzLogo size="sm" showText={true} />
        </div>

        <h2 className="text-xl font-bold tracking-tight text-[#111827] mb-1.5">
          Sign In to Banao Buzz Suite
        </h2>
        <p className="text-xs text-[#4B5563] leading-relaxed mb-5">
          Zero-retention ephemeral security. All tools execute strictly in client browser RAM; authentication only persists your usage metrics and pinned utilities.
        </p>

        {/* 1-Click Instant Demo Button */}
        <div className="p-3.5 rounded-lg bg-[#EDF5FF] border border-[#D0E2FF] mb-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#0F62FE] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              <span>Instant Guest Mode</span>
            </div>
            <div className="text-[11px] text-[#4B5563] mt-0.5">
              Immediate access without entering email credentials.
            </div>
          </div>
          <button
            onClick={handleDemo}
            className="px-3.5 py-1.5 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-xs font-semibold text-white shadow-sm transition-colors"
          >
            Start Demo
          </button>
        </div>

        <div className="relative flex py-2 items-center mb-5">
          <div className="flex-grow border-t border-[#E2E5EB]"></div>
          <span className="flex-shrink mx-3 text-[10px] font-mono uppercase tracking-wider text-[#6B7280]">
            Or Sign In via Email
          </span>
          <div className="flex-grow border-t border-[#E2E5EB]"></div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">
              Work Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-2.5" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                required
                className="w-full pl-9 pr-3 py-2 bg-[#F8F9FA] border border-[#E2E5EB] rounded-md text-xs text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#0F62FE] transition-colors"
              />
            </div>
          </div>

          {message && (
            <div className="p-2.5 rounded-md bg-[#EDF5FF] border border-[#D0E2FF] text-xs text-[#0F62FE]">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-50"
          >
            <span>{loading ? 'Verifying...' : 'Continue with Email'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#F1F3F7] flex items-center justify-between text-[11px] font-mono text-[#6B7280]">
          <span className="flex items-center gap-1 text-emerald-700">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Zero Server Retention
          </span>
          <span>584 Tools Active</span>
        </div>
      </div>
    </div>
  );
}
