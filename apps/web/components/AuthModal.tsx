'use client';

import React, { useState } from 'react';
import { X, Lock, Zap, Mail, ArrowRight, Shield } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-[#0c0c0e] border border-zinc-800 rounded-lg shadow-2xl p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 text-zinc-500 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-1">
          <div className="w-6 h-6 rounded bg-zinc-900 border border-zinc-700 flex items-center justify-center text-xs text-[#ff4400]">
            <Lock className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
            Access Verification
          </span>
        </div>

        <h2 className="text-xl font-bold tracking-tight text-white mb-2">
          Sign In to Access 560+ Tools
        </h2>
        <p className="text-xs text-zinc-400 leading-relaxed mb-6">
          To maintain zero-retention ephemeral security, we save only your authentication identity and tool usage counts. No tool input content is ever saved.
        </p>

        {/* 1-Click Instant Demo Button */}
        <div className="p-3.5 rounded bg-zinc-900/80 border border-zinc-800 mb-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#ff4400]" />
              <span>Instant Guest Mode</span>
            </div>
            <div className="text-[11px] text-zinc-400">
              Immediate access without entering email credentials.
            </div>
          </div>
          <button
            onClick={handleDemo}
            className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-medium text-white transition-colors"
          >
            Start Demo
          </button>
        </div>

        <div className="relative flex py-2 items-center mb-5">
          <div className="flex-grow border-t border-zinc-800"></div>
          <span className="flex-shrink mx-3 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
            Or Sign In via Email
          </span>
          <div className="flex-grow border-t border-zinc-800"></div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Work or Personal Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-9 pr-3 py-2 bg-zinc-950 border border-zinc-800 rounded text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-[#ff4400] transition-colors"
              />
            </div>
          </div>

          {message && (
            <div className="p-2.5 rounded bg-zinc-900 border border-zinc-700 text-xs text-zinc-300">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded bg-[#ff4400] hover:bg-[#ff5511] disabled:opacity-50 text-xs font-semibold text-white transition-colors"
          >
            <span>{loading ? 'Authenticating...' : 'Continue to Workbench'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-zinc-900 flex items-center justify-center gap-1 text-[11px] font-mono text-zinc-500">
          <Shield className="w-3 h-3 text-emerald-500" />
          <span>Protected by Supabase Auth &bull; Zero Log Retention</span>
        </div>
      </div>
    </div>
  );
}
