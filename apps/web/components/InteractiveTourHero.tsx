'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Calculator, Lock, ArrowRight, Check, Hash, Type, 
  Sparkles, ShieldCheck, Zap
} from 'lucide-react';
import { convertUnits } from '@banao/tool-engines/src/core/unit-converter';
import { convertCases } from '@banao/tool-engines/src/core/archetypes';
import { utf8ToBase64 } from '@banao/tool-engines/src/engines/definitions/crypto-hash';

export function InteractiveTourHero() {
  const [activeTab, setActiveTab] = useState<'miles' | 'hash' | 'case' | 'tip' | 'base64'>('miles');

  // Interactive Live State
  const [milesVal, setMilesVal] = useState<number>(10);
  const [hashInput, setHashInput] = useState<string>('abc');
  const [hashOutput, setHashOutput] = useState<string>('');
  const [caseInput, setCaseInput] = useState<string>('Banao Buzz Monorepo');
  const [tipBill, setTipBill] = useState<number>(100);
  const [tipPct, setTipPct] = useState<number>(18);
  const [tipSplit, setTipSplit] = useState<number>(2);
  const [b64Input, setB64Input] = useState<string>('नमस्ते');

  // Real WebCrypto SHA-256 calculation
  useEffect(() => {
    let isCurrent = true;
    if (globalThis.crypto?.subtle) {
      const data = new TextEncoder().encode(hashInput);
      globalThis.crypto.subtle.digest('SHA-256', data).then(buf => {
        if (!isCurrent) return;
        const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
        setHashOutput(hex);
      }).catch(() => {
        if (isCurrent) setHashOutput('Hashing error');
      });
    } else {
      setHashOutput('WebCrypto Subtle digest active');
    }
    return () => { isCurrent = false; };
  }, [hashInput]);

  const tabs = [
    { id: 'miles', label: 'Miles to Km', icon: Calculator },
    { id: 'hash', label: 'SHA-256 Hash', icon: Hash },
    { id: 'case', label: 'Case Converter', icon: Type },
    { id: 'tip', label: 'Tip Splitter', icon: Zap },
    { id: 'base64', label: 'UTF-8 Base64', icon: Lock }
  ];

  // Real calculations
  const kmResult = convertUnits(milesVal || 0, 'mile', 'km', 'length').result;
  const casesResult = convertCases(caseInput);
  const tipAmount = (tipBill || 0) * ((tipPct || 0) / 100);
  const tipTotal = (tipBill || 0) + tipAmount;
  const tipPerPerson = tipTotal / Math.max(1, tipSplit || 1);
  const b64Result = utf8ToBase64(b64Input || '');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      {/* Left Column: Value Proposition & Live Counters */}
      <div className="lg:col-span-6 space-y-6 text-left">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#EDF5FF] border border-[#D0E2FF] text-xs font-mono text-[#0F62FE]">
          <span className="w-2 h-2 rounded-full bg-[#0F62FE] animate-pulse"></span>
          <span>100% PRIVATE &bull; ZERO SERVER UPLOADS &bull; FREE FOREVER</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#111827] leading-[1.12]">
          Simple, honest utilities. <br />
          <span className="text-[#4B5563] font-normal">Runs completely in your browser.</span>
        </h1>

        <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed max-w-xl">
          No signups, no watermarks, no technical jargon. Type or paste your data, and get an immediate, readable answer computed directly in your device RAM.
        </p>

        {/* Action CTAs */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href="/dashboard"
            className="px-6 py-3 rounded-md bg-[#0F62FE] hover:bg-[#0353E9] text-white font-semibold text-xs transition-colors flex items-center gap-2 shadow-sm"
          >
            <span>Explore All Tools</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <a
            href="#categories-grid"
            className="px-5 py-3 rounded-md bg-white hover:bg-zinc-50 border border-[#E2E5EB] text-[#111827] font-semibold text-xs transition-colors shadow-enterprise"
          >
            Browse Categories
          </a>
        </div>

        {/* Live Feature Ticks */}
        <div className="pt-4 flex flex-wrap gap-5 text-xs text-[#4B5563] font-medium">
          <div className="flex items-center gap-1.5">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>Installable as PWA</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>Works 100% Offline</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>Zero Trackers or Limits</span>
          </div>
        </div>
      </div>

      {/* Right Column: Live Real Interactive Tool Demo */}
      <div className="lg:col-span-6">
        <div className="rounded-xl border border-[#E2E5EB] bg-white shadow-enterprise-lg overflow-hidden">
          {/* Window Titlebar */}
          <div className="h-10 border-b border-[#E2E5EB] bg-[#F8F9FA] px-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
              <span className="text-[11px] font-mono text-[#6B7280] ml-2">live-interactive-engine</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
              <span>LIVE BROWSER ENGINE</span>
            </div>
          </div>

          {/* Interactive Tool Tabs */}
          <div className="flex border-b border-[#E2E5EB] bg-[#F6F7F9] p-1 gap-1 overflow-x-auto scrollbar-none">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    isActive ? 'text-[#0F62FE]' : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="activeHeroTab"
                      className="absolute inset-0 bg-white border border-[#E2E5EB] rounded-md -z-10 shadow-enterprise"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Live Interactive Workspace Box */}
          <div className="p-6 bg-[#FAFAFC] min-h-[260px] flex flex-col justify-between">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
                className="space-y-4"
              >
                {/* 1. Miles to Km */}
                {activeTab === 'miles' && (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-[#111827]">
                      Convert Miles to Kilometers (Try typing a number):
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="relative flex-1">
                        <input
                          type="number"
                          value={milesVal}
                          onChange={(e) => setMilesVal(parseFloat(e.target.value) || 0)}
                          className="w-full px-3 py-2 text-sm font-mono border border-[#E2E5EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F62FE]"
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-zinc-400 font-mono">miles</span>
                      </div>
                      <span className="text-zinc-400 font-bold">→</span>
                      <div className="flex-1 px-3 py-2 text-sm font-mono font-bold border border-emerald-200 bg-emerald-50 text-emerald-800 rounded-lg">
                        {kmResult.toFixed(4)} km
                      </div>
                    </div>
                    <p className="text-[11px] text-zinc-500 font-mono">
                      Exact standard: 1 mile = 1.609344 km (Computed locally in ~0ms)
                    </p>
                  </div>
                )}

                {/* 2. Real SHA-256 Hash */}
                {activeTab === 'hash' && (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-[#111827]">
                      WebCrypto SHA-256 Digest (Type any text below):
                    </label>
                    <input
                      type="text"
                      value={hashInput}
                      onChange={(e) => setHashInput(e.target.value)}
                      placeholder="Type text to digest..."
                      className="w-full px-3 py-2 text-sm font-mono border border-[#E2E5EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F62FE]"
                    />
                    <div className="p-2.5 rounded-lg border border-indigo-200 bg-indigo-50/50 font-mono text-xs text-indigo-900 break-all select-all">
                      {hashOutput || 'Calculating digest...'}
                    </div>
                    <p className="text-[11px] text-zinc-500 font-mono">
                      Computed via native browser <code className="text-[#0F62FE]">window.crypto.subtle.digest</code>
                    </p>
                  </div>
                )}

                {/* 3. Case Converter */}
                {activeTab === 'case' && (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-[#111827]">
                      Live Case Transformation:
                    </label>
                    <input
                      type="text"
                      value={caseInput}
                      onChange={(e) => setCaseInput(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#E2E5EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F62FE]"
                    />
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                      <div className="p-2 rounded border border-[#E2E5EB] bg-white">
                        <span className="text-[10px] text-zinc-400 block font-sans">camelCase</span>
                        <span className="font-semibold text-[#0F62FE]">{casesResult.camelCase}</span>
                      </div>
                      <div className="p-2 rounded border border-[#E2E5EB] bg-white">
                        <span className="text-[10px] text-zinc-400 block font-sans">kebab-case</span>
                        <span className="font-semibold text-emerald-600">{casesResult.kebabCase}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. Tip Splitter */}
                {activeTab === 'tip' && (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-[#111827]">
                      Restaurant Gratuity & Splitter:
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <span className="text-[10px] text-zinc-500 block mb-1">Bill Amount ($)</span>
                        <input
                          type="number"
                          value={tipBill}
                          onChange={(e) => setTipBill(parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-xs font-mono border border-[#E2E5EB] rounded bg-white"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500 block mb-1">Tip (%)</span>
                        <input
                          type="number"
                          value={tipPct}
                          onChange={(e) => setTipPct(parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 text-xs font-mono border border-[#E2E5EB] rounded bg-white"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-500 block mb-1">People</span>
                        <input
                          type="number"
                          value={tipSplit}
                          onChange={(e) => setTipSplit(parseInt(e.target.value, 10) || 1)}
                          className="w-full px-2 py-1.5 text-xs font-mono border border-[#E2E5EB] rounded bg-white"
                        />
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900 flex justify-between items-center text-xs">
                      <span>Total: <strong>${tipTotal.toFixed(2)}</strong> (${tipAmount.toFixed(2)} tip)</span>
                      <span className="font-mono font-bold text-sm bg-emerald-600 text-white px-2 py-0.5 rounded">
                        ${tipPerPerson.toFixed(2)} / person
                      </span>
                    </div>
                  </div>
                )}

                {/* 5. UTF-8 Base64 */}
                {activeTab === 'base64' && (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-[#111827]">
                      UTF-8 Safe Base64 (Unicode & Hindi supported):
                    </label>
                    <input
                      type="text"
                      value={b64Input}
                      onChange={(e) => setB64Input(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-[#E2E5EB] rounded-lg bg-white"
                    />
                    <div className="p-2 rounded border border-purple-200 bg-purple-50 font-mono text-xs text-purple-900 break-all">
                      {b64Result}
                    </div>
                    <p className="text-[11px] text-zinc-500 font-mono">
                      Proper Unicode byte encoding via TextEncoder
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Bottom Execution Bar */}
            <div className="pt-4 mt-2 border-t border-[#E2E5EB] flex items-center justify-between">
              <Link
                href="/dashboard"
                className="text-xs font-semibold text-[#0F62FE] hover:underline flex items-center gap-1"
              >
                <span>Open full workstation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>

              <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                <Check className="w-3.5 h-3.5" />
                <span>COMPUTED LOCALLY &bull; 0 BYTES SENT</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
