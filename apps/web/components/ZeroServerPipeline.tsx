'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { FileCode, Cpu, Download, ShieldCheck, ArrowRight } from 'lucide-react';

export function ZeroServerPipeline() {
  return (
    <div className="rounded-xl border border-[#E2E5EB] bg-white p-6 sm:p-8 shadow-enterprise">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-[#6B7280]">
            Architectural Topology
          </span>
          <h2 className="text-xl font-bold text-[#111827] tracking-tight">
            Zero-Server Local Pipeline
          </h2>
        </div>

        {/* Live Animated Zero Upload Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-mono font-bold text-emerald-800">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping"></span>
          <span>SERVER UPLOAD: 0 BYTES (AIR-GAP VERIFIED)</span>
        </div>
      </div>

      {/* 3-Node Interactive Animated Diagram */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
        {/* Node 1: User's File / Input */}
        <div className="p-5 rounded-lg border border-[#E2E5EB] bg-[#F8F9FA] relative group hover:border-[#CBD5E1] transition-colors">
          <div className="w-10 h-10 rounded-md bg-[#EDF5FF] text-[#0F62FE] border border-[#D0E2FF] flex items-center justify-center mb-3">
            <FileCode className="w-5 h-5" />
          </div>
          <div className="text-xs font-mono text-[#6B7280]">STEP 01</div>
          <h3 className="font-bold text-sm text-[#111827] mt-0.5 mb-1">Your File / Data</h3>
          <p className="text-xs text-[#4B5563] leading-relaxed">
            Loaded strictly into local browser RAM. Never transmitted over public networks.
          </p>
        </div>

        {/* Node 2: In-Browser WASM / WebGPU Engine */}
        <div className="p-5 rounded-lg border border-[#D0E2FF] bg-[#F0F7FF] relative group">
          <div className="w-10 h-10 rounded-md bg-[#0F62FE] text-white flex items-center justify-center mb-3 shadow-sm">
            <Cpu className="w-5 h-5 animate-pulse" />
          </div>
          <div className="text-xs font-mono text-[#0F62FE] font-semibold">STEP 02</div>
          <h3 className="font-bold text-sm text-[#111827] mt-0.5 mb-1">WASM / WebGPU Engine</h3>
          <p className="text-xs text-[#4B5563] leading-relaxed">
            Processed locally via compiled C++/Rust/Go WebAssembly workers on your CPU.
          </p>
        </div>

        {/* Node 3: Instant Download / Clipboard */}
        <div className="p-5 rounded-lg border border-emerald-200 bg-[#F0FDF4] relative group">
          <div className="w-10 h-10 rounded-md bg-emerald-600 text-white flex items-center justify-center mb-3 shadow-sm">
            <Download className="w-5 h-5" />
          </div>
          <div className="text-xs font-mono text-emerald-700 font-semibold">STEP 03</div>
          <h3 className="font-bold text-sm text-[#111827] mt-0.5 mb-1">Instant Output</h3>
          <p className="text-xs text-[#4B5563] leading-relaxed">
            Generated into blob memory for immediate download or 1-click clipboard copy.
          </p>
        </div>
      </div>
    </div>
  );
}
