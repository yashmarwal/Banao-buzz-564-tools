'use client';

import React from 'react';
import { Check, X, ShieldCheck, Zap, HardDrive, EyeOff, WifiOff } from 'lucide-react';
import { TOTAL_READY_TOOLS_COUNT } from '@banao/tool-registry';

export function EnterpriseComparisonMatrix() {
  const comparisons = [
    {
      feature: 'Data Processing & Storage',
      icon: ShieldCheck,
      banao: '100% Client Device RAM (Zero bytes uploaded to any cloud server)',
      competitors: 'Uploaded to external AWS/GCP servers & stored for minutes to hours',
      banaoWin: true
    },
    {
      feature: 'File Size & Usage Caps',
      icon: HardDrive,
      banao: 'No artificial caps (Limited only by your physical device RAM)',
      competitors: 'Restricted (25MB–100MB paywalls, 2 free tasks per day)',
      banaoWin: true
    },
    {
      feature: 'Execution Speed & Latency',
      icon: Zap,
      banao: 'Instant 4ms–25ms (Native WebAssembly & V8 execution)',
      competitors: 'Slow (File upload wait + remote server worker queue + download wait)',
      banaoWin: true
    },
    {
      feature: 'Tracking, Cookies & Ads',
      icon: EyeOff,
      banao: '0 tracking cookies, 0 banner ads, 0 telemetry harvesting',
      competitors: 'Ad-supported networks, Google Ads, persistent marketing trackers',
      banaoWin: true
    },
    {
      feature: 'Offline & Air-Gap Support',
      icon: WifiOff,
      banao: 'Full PWA Offline Support (Works seamlessly on flights or air-gapped nets)',
      competitors: 'Completely inoperable without an active internet connection',
      banaoWin: true
    }
  ];

  return (
    <div className="space-y-6">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="text-xs font-mono uppercase tracking-wider text-[#6B7280]">
          Competitive Architectural Advantage
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
          Banao Buzz vs. Traditional Cloud Utility Sites
        </h2>
        <p className="text-xs sm:text-sm text-[#4B5563]">
          Why privacy-focused engineering teams and enterprises abandon ad-heavy cloud converters.
        </p>
      </div>

      <div className="rounded-xl border border-[#E2E5EB] bg-white overflow-hidden shadow-enterprise">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E5EB] bg-[#F8F9FA]">
                <th className="py-4 px-6 font-bold text-[#111827] font-mono uppercase text-[11px] tracking-wider w-1/3">
                  Enterprise Capability
                </th>
                <th className="py-4 px-6 font-bold text-[#0F62FE] font-mono uppercase text-[11px] tracking-wider w-1/3 bg-[#EDF5FF]/60 border-x border-[#E2E5EB]">
                  Banao Buzz Suite ({TOTAL_READY_TOOLS_COUNT} Tools)
                </th>
                <th className="py-4 px-6 font-bold text-[#6B7280] font-mono uppercase text-[11px] tracking-wider w-1/3">
                  Typical Cloud Tools (iLove*, Small*, Convert*)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E5EB]">
              {comparisons.map((row, idx) => {
                const Icon = row.icon;
                return (
                  <tr key={idx} className="hover:bg-[#F9FAFB] transition-colors">
                    <td className="py-4 px-6 font-semibold text-[#111827]">
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4 text-[#0F62FE] shrink-0" />
                        <span>{row.feature}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 bg-[#EDF5FF]/30 border-x border-[#E2E5EB] text-[#111827]">
                      <div className="flex items-start gap-2">
                        <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3 h-3 stroke-[2.5]" />
                        </div>
                        <span className="font-medium">{row.banao}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-[#6B7280]">
                      <div className="flex items-start gap-2">
                        <div className="w-4 h-4 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
                          <X className="w-3 h-3 stroke-[2.5]" />
                        </div>
                        <span>{row.competitors}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
