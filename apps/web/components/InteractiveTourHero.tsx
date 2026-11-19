'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, Image, Terminal, Cpu, Box, Play, 
  Check, ArrowRight, Zap, ShieldCheck, Download, Sparkles 
} from 'lucide-react';

export function InteractiveTourHero() {
  const [activeTab, setActiveTab] = useState<'pdf' | 'image' | 'dev' | 'ai' | '3d'>('pdf');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDone, setIsDone] = useState(true);

  const tabs = [
    { id: 'pdf', label: 'PDF Redactor', icon: FileText, category: 'pdf' },
    { id: 'image', label: 'Image Optimizer', icon: Image, category: 'image' },
    { id: 'dev', label: 'SQL Formatter', icon: Terminal, category: 'dev' },
    { id: 'ai', label: 'Local OCR', icon: Cpu, category: 'ai' },
    { id: '3d', label: 'STL CAD Viewer', icon: Box, category: '3d' },
  ];

  const handleSimulateRun = () => {
    setIsProcessing(true);
    setIsDone(false);
    setTimeout(() => {
      setIsProcessing(false);
      setIsDone(true);
    }, 600);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      {/* Left Column: Value Proposition & Live Counters */}
      <div className="lg:col-span-6 space-y-6 text-left">
        {/* Live Enterprise Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#EDF5FF] border border-[#D0E2FF] text-xs font-mono text-[#0F62FE]">
          <span className="w-2 h-2 rounded-full bg-[#0F62FE] animate-pulse"></span>
          <span>584 FREE BROWSER TOOLS &bull; 0 UPLOADS &bull; OPEN SOURCE</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#111827] leading-[1.12]">
          The Enterprise Utility Suite. <br />
          <span className="text-[#4B5563] font-normal">Runs 100% in your browser.</span>
        </h1>

        <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed max-w-xl">
          A flagship browser workstation built for developers, designers, and finance professionals. All 584 tools run directly in browser RAM with zero server data retention.
        </p>

        {/* Action CTAs */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href="/dashboard"
            className="px-6 py-3 rounded-md bg-[#0F62FE] hover:bg-[#0353E9] text-white font-semibold text-xs transition-colors flex items-center gap-2 shadow-sm"
          >
            <span>Start Using Free</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <a
            href="#categories-grid"
            className="px-5 py-3 rounded-md bg-white hover:bg-zinc-50 border border-[#E2E5EB] text-[#111827] font-semibold text-xs transition-colors shadow-enterprise"
          >
            Browse All 584 Tools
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
            <span>Air-Gap / Offline Capable</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>No File Size Caps</span>
          </div>
        </div>
      </div>

      {/* Right Column: Interactive Animated Workstation Preview Frame */}
      <div className="lg:col-span-6">
        <div className="rounded-xl border border-[#E2E5EB] bg-white shadow-enterprise-lg overflow-hidden">
          {/* Mock Window Titlebar */}
          <div className="h-10 border-b border-[#E2E5EB] bg-[#F8F9FA] px-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E2E5EB]"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#E2E5EB]"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#E2E5EB]"></span>
              <span className="text-[11px] font-mono text-[#6B7280] ml-2">banao-buzz.internal / workstation</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
              <span>LOCAL WASM READY</span>
            </div>
          </div>

          {/* Interactive Category Tabs */}
          <div className="flex border-b border-[#E2E5EB] bg-[#F6F7F9] p-1 gap-1 overflow-x-auto scrollbar-none">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    handleSimulateRun();
                  }}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    isActive ? 'text-[#0F62FE]' : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="activeTabBadge"
                      className="absolute inset-0 bg-white border border-[#E2E5EB] rounded-md -z-10 shadow-enterprise"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Live Preview Canvas */}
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
                {activeTab === 'pdf' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#111827]">Live PDF Text Redactor</span>
                      <span className="text-[10px] font-mono text-emerald-600">Client Memory Clean</span>
                    </div>
                    <div className="p-3 rounded-lg border border-[#E2E5EB] bg-white font-mono text-xs text-[#374151] space-y-1">
                      <p>Employee SSN: <span className="bg-black text-black px-2 py-0.5 rounded select-none">XXX-XX-XXXX</span> [REDACTED]</p>
                      <p>Corporate Tax ID: <span className="bg-black text-black px-2 py-0.5 rounded select-none">XX-XXXXXXX</span> [REDACTED]</p>
                      <p className="text-[11px] text-zinc-400 pt-1">// Underlying streams wiped locally via WebAssembly</p>
                    </div>
                  </div>
                )}

                {activeTab === 'image' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#111827]">WebP / AVIF Compressor</span>
                      <span className="text-[10px] font-mono text-emerald-600">76% Bytes Saved</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-lg border border-[#E2E5EB] bg-white text-center">
                        <div className="text-[11px] font-mono text-zinc-400">ORIGINAL FILE</div>
                        <div className="text-sm font-bold text-[#111827]">4.82 MB</div>
                      </div>
                      <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/50 text-center">
                        <div className="text-[11px] font-mono text-emerald-700">WASM COMPRESSED</div>
                        <div className="text-sm font-bold text-emerald-700">1.15 MB</div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'dev' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#111827]">PostgreSQL / MySQL Query Formatter</span>
                      <span className="text-[10px] font-mono text-[#0F62FE]">Syntax Valid</span>
                    </div>
                    <pre className="p-3 rounded-lg border border-[#E2E5EB] bg-white font-mono text-xs text-[#111827] overflow-x-auto leading-relaxed">
{`SELECT p.id, p.tool_name, COUNT(u.id) as runs
FROM pwa_tools p
JOIN user_feature_usage u ON p.id = u.tool_id
WHERE p.is_ephemeral = true
GROUP BY p.id
ORDER BY runs DESC;`}
                    </pre>
                  </div>
                )}

                {activeTab === 'ai' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#111827]">In-Browser Tesseract OCR</span>
                      <span className="text-[10px] font-mono text-emerald-600">Zero Cloud APIs</span>
                    </div>
                    <div className="p-3 rounded-lg border border-[#E2E5EB] bg-white font-mono text-xs text-[#111827] space-y-1">
                      <p className="text-zinc-400">// Scanned Receipt Extracted Text:</p>
                      <p className="font-semibold">BANAO BUZZ ENTERPRISE - ORDER #84912</p>
                      <p>Total: $0.00 (Free Open Source Utility Suite)</p>
                    </div>
                  </div>
                )}

                {activeTab === '3d' && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#111827]">STL / GLTF Bounding-Box Checker</span>
                      <span className="text-[10px] font-mono text-[#4F46E5]">Three.js WebGL</span>
                    </div>
                    <div className="p-3 rounded-lg border border-[#E2E5EB] bg-white font-mono text-xs text-[#111827] grid grid-cols-3 gap-2 text-center">
                      <div><span className="text-zinc-400 block text-[10px]">X (WIDTH)</span>120.4 mm</div>
                      <div><span className="text-zinc-400 block text-[10px]">Y (DEPTH)</span>84.2 mm</div>
                      <div><span className="text-zinc-400 block text-[10px]">Z (HEIGHT)</span>15.0 mm</div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Bottom Execution Bar in Preview */}
            <div className="pt-4 border-t border-[#E2E5EB] flex items-center justify-between">
              <button
                onClick={handleSimulateRun}
                className="px-3.5 py-1.5 rounded-md bg-[#111827] hover:bg-[#1f2937] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Play className="w-3 h-3 fill-white" />
                <span>{isProcessing ? 'Processing in RAM...' : 'Re-run Local Benchmark'}</span>
              </button>

              <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                <Check className="w-3.5 h-3.5" />
                <span>DONE IN 18ms &bull; 0 BYTES UPLOADED</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
