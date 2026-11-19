'use client';

import React from 'react';
import { 
  Sliders, Link2, Sparkles, Upload, Palette, QrCode, 
  FileText, Clock, Key, Calculator, Plus, Trash2,
  ArrowUp, ArrowDown, Code, Hash, Calendar, DollarSign,
  Database, Percent, Users, RefreshCw, Volume2, Bell
} from 'lucide-react';
import { ToolItem } from '@banao/shared-types';

interface ToolInputProps {
  tool: ToolItem;
  inputs: Record<string, any>;
  setInputs: React.Dispatch<React.SetStateAction<Record<string, any>>>;
  onFileDrop?: (e: React.DragEvent) => void;
  onFileInputChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isDragOver?: boolean;
  setIsDragOver?: (over: boolean) => void;
  inputBytes?: number;
}

export function InteractiveToolInputs({
  tool,
  inputs,
  setInputs,
  onFileDrop,
  onFileInputChange,
  isDragOver = false,
  setIsDragOver,
  inputBytes = 0
}: ToolInputProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const slug = tool.slug;

  const handleInternalFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (onFileInputChange) {
      onFileInputChange(e);
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = (event.target?.result as string) || '';
      setInputs((prev) => ({ ...prev, input: content, fileName: file.name }));
    };
    if (file.type.startsWith('image/')) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  };

  const isYouTube = slug.includes('youtube') || slug.includes('thumbnail');
  const isQRCode = slug.includes('qr-code') || slug.includes('qr-generator');
  const isColor = slug.includes('color') || slug.includes('palette') || slug.includes('hex');
  const isContrast = slug.includes('contrast');
  const isAspectRatio = slug.includes('aspect-ratio');
  const isJWT = slug.includes('jwt');
  const isEmailSignature = slug.includes('email-signature');
  const isInvoice = slug.includes('invoice') || slug.includes('pay-stub') || slug.includes('receipt') || slug.includes('gst');
  const isCountdownTimer = slug.includes('countdown-timer') || slug === 'countdown-timer-with-alarm-presets';
  const isPomodoro = !isCountdownTimer && (slug.includes('pomodoro') || slug.includes('focus-timer') || slug.includes('stopwatch'));
  const isPassword = slug.includes('password');
  const isUUID = slug.includes('uuid') || slug.includes('guid');
  const isMortgage = (slug.includes('mortgage') || slug.includes('amortization')) && !slug.includes('loan');
  const isLoan = (slug.includes('loan-payment') || slug.includes('loan')) && !slug.includes('mortgage');
  const isInvestment = slug.includes('investment') || slug.includes('compound-growth') || slug.includes('retirement');
  const isSalary = slug.includes('salary') || slug.includes('hourly-to-annual') || slug.includes('paycheck');
  const isProfit = slug.includes('profit-margin') || slug.includes('margin') || slug.includes('markup');
  const isTax = slug.includes('sales-tax') || (slug.includes('tax') && !slug.includes('paycheck') && !isProfit);
  const isPercentage = slug.includes('percentage');
  const isBMI = slug.includes('bmi');
  const isBase64 = slug.includes('base64');
  const isTextCase = slug.includes('case') || slug.includes('slug-generator');
  const isPDFMerger = slug.includes('pdf-merger') || slug === 'pdf-merger';
  const isMarkdown = slug.includes('markdown') || slug.includes('md-to-html');
  const isRegex = slug.includes('regex');
  const isTimestamp = slug.includes('timestamp') || slug.includes('epoch');
  const isYaml = slug.includes('yaml');
  const isDiscountTip = slug.includes('discount') || slug.includes('tip') || slug.includes('bill-split');
  const isStorageUnits = slug.includes('storage') || slug.includes('byte') || slug.includes('file-size');

  const isFileTool = !isYouTube && !isQRCode && !isColor && !isContrast && !isAspectRatio && !isJWT && !isEmailSignature && !isInvoice && !isPomodoro && !isCountdownTimer && !isPassword && !isUUID && !isMortgage && !isLoan && !isInvestment && !isSalary && !isProfit && !isTax && !isPercentage && !isBMI && !isPDFMerger && !isMarkdown && !isRegex && !isTimestamp && !isYaml && !isDiscountTip && !isStorageUnits &&
    (tool.categoryId === 'pdf-documents' || tool.categoryId === 'image-design' || tool.categoryId === 'audio-video' || slug.includes('file') || slug.includes('extractor') || slug.includes('convert'));

  // 1. YouTube Thumbnail Downloader Input Panel
  if (isYouTube) {
    return (
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
            YouTube Video URL or 11-Character ID
          </label>
          <div className="relative">
            <Link2 className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-3" />
            <input
              type="text"
              value={inputs.url || inputs.input || ''}
              onChange={(e) => setInputs({ ...inputs, url: e.target.value, input: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=dQw4w9WgXcQ or dQw4w9WgXcQ"
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE] shadow-xs"
            />
          </div>
          <span className="text-[11px] text-[#6B7280] mt-1 block">
            Supports standard watch links, youtu.be short links, embed URLs, and shorts.
          </span>
        </div>

        {/* Quick Sample Presets */}
        <div className="p-3.5 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827] dark:text-white font-mono uppercase">
            <Sparkles className="w-3.5 h-3.5 text-[#0F62FE]" />
            <span>Quick Test Samples</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Rick Astley', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
              { label: 'Lofi Girl', url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk' },
              { label: 'NASA Artemis', url: 'https://www.youtube.com/watch?v=21X5lGlDOfg' }
            ].map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => setInputs({ ...inputs, url: sample.url, input: sample.url })}
                className="py-1 px-2.5 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] hover:border-[#0F62FE] text-xs font-medium text-[#4B5563] dark:text-zinc-300 transition-colors cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* Resolution Preference */}
        <div>
          <label className="block text-xs font-semibold text-[#111827] dark:text-zinc-200 mb-1.5">
            Default Target Resolution:
          </label>
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            {[
              { id: 'maxres', label: '1080p / 720p HD' },
              { id: 'standard', label: '640 × 480 SD' },
              { id: 'high', label: '480 × 360 HQ' },
              { id: 'medium', label: '320 × 180 MQ' }
            ].map((res) => (
              <button
                key={res.id}
                type="button"
                onClick={() => setInputs({ ...inputs, targetResolution: res.id })}
                className={`py-2 px-3 rounded-md border text-left font-medium transition-colors cursor-pointer ${
                  (inputs.targetResolution || 'maxres') === res.id
                    ? 'border-[#0F62FE] bg-blue-50 dark:bg-blue-950/40 text-[#0F62FE] font-bold'
                    : 'border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] text-[#4B5563] dark:text-zinc-300 hover:border-[#CBD5E1]'
                }`}
              >
                {res.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 2. QR Code Generator Input Panel
  if (isQRCode) {
    return (
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
            Text, URL or Configuration to Encode
          </label>
          <textarea
            rows={4}
            value={inputs.text || inputs.input || ''}
            onChange={(e) => setInputs({ ...inputs, text: e.target.value, input: e.target.value })}
            placeholder="https://yourwebsite.com or custom plain text..."
            className="w-full p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-xs text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">
              QR Dimension ({inputs.size || 256}px)
            </label>
            <input
              type="range"
              min={128}
              max={512}
              step={32}
              value={inputs.size || 256}
              onChange={(e) => setInputs({ ...inputs, size: Number(e.target.value) })}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">
              Error Correction
            </label>
            <select
              value={inputs.ecc || 'M'}
              onChange={(e) => setInputs({ ...inputs, ecc: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            >
              <option value="L">L - Low (7%)</option>
              <option value="M">M - Medium (15%)</option>
              <option value="Q">Q - High (25%)</option>
              <option value="H">H - Ultra (30%)</option>
            </select>
          </div>
        </div>
      </div>
    );
  }

  // 3. Color Picker & Palette Input Panel
  if (isColor) {
    const currentColor = inputs.hex || inputs.input || '#0F62FE';
    return (
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
            Visual Color Selector
          </label>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
            <input
              type="color"
              value={currentColor.startsWith('#') ? currentColor : `#${currentColor}`}
              onChange={(e) => setInputs({ ...inputs, hex: e.target.value, input: e.target.value })}
              className="w-12 h-12 rounded cursor-pointer border border-[#E2E5EB] bg-transparent"
            />
            <div className="flex-1">
              <span className="text-[10px] font-mono uppercase text-[#6B7280] block">Hex Code Value</span>
              <input
                type="text"
                value={currentColor}
                onChange={(e) => setInputs({ ...inputs, hex: e.target.value, input: e.target.value })}
                className="w-full p-1.5 rounded border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] font-mono text-xs font-bold"
              />
            </div>
          </div>
        </div>

        {/* Enterprise Brand Presets */}
        <div className="space-y-2">
          <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200">
            Enterprise Palette Presets:
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'IBM Cobalt', hex: '#0F62FE' },
              { label: 'Emerald', hex: '#0E7C5B' },
              { label: 'Amethyst', hex: '#6D28D9' },
              { label: 'Amber', hex: '#B45309' },
              { label: 'Ruby', hex: '#DC2626' },
              { label: 'Obsidian', hex: '#0B0D11' }
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setInputs({ ...inputs, hex: p.hex, input: p.hex })}
                className="p-2 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] flex items-center gap-2 hover:border-[#CBD5E1] transition-colors cursor-pointer text-left"
              >
                <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: p.hex }} />
                <span className="text-xs truncate">{p.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 4. Invoice & Billing Input Panel
  if (isInvoice) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Seller / Business</label>
            <input
              type="text"
              value={inputs.sellerName || 'Acme Global Technologies Inc.'}
              onChange={(e) => setInputs({ ...inputs, sellerName: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Buyer / Client</label>
            <input
              type="text"
              value={inputs.buyerName || 'Apex Strategic Solutions LLC'}
              onChange={(e) => setInputs({ ...inputs, buyerName: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Invoice Number</label>
            <input
              type="text"
              value={inputs.invoiceNumber || 'INV-2026-0042'}
              onChange={(e) => setInputs({ ...inputs, invoiceNumber: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Currency</label>
            <select
              value={inputs.currency || 'USD'}
              onChange={(e) => setInputs({ ...inputs, currency: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="INR">INR (₹)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Default Tax %</label>
            <input
              type="number"
              value={inputs.taxPercent || 18}
              onChange={(e) => setInputs({ ...inputs, taxPercent: Number(e.target.value) })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
        </div>
      </div>
    );
  }

  // 5. Pomodoro Focus Timer Input Panel
  if (isPomodoro) {
    return (
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-2">
            Focus &amp; Break Durations
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[11px] font-semibold text-[#111827] dark:text-zinc-200 block mb-1">Work Interval (Mins)</span>
              <input
                type="number"
                min={1}
                max={90}
                value={inputs.workDuration || 25}
                onChange={(e) => setInputs({ ...inputs, workDuration: Number(e.target.value) })}
                className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
              />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-[#111827] dark:text-zinc-200 block mb-1">Break Interval (Mins)</span>
              <input
                type="number"
                min={1}
                max={30}
                value={inputs.breakDuration || 5}
                onChange={(e) => setInputs({ ...inputs, breakDuration: Number(e.target.value) })}
                className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 6. Password Generator Input Panel
  if (isPassword) {
    return (
      <div className="space-y-4">
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono">
              Password Length ({inputs.length || 16} Characters)
            </label>
          </div>
          <input
            type="range"
            min={8}
            max={64}
            value={inputs.length || 16}
            onChange={(e) => setInputs({ ...inputs, length: Number(e.target.value), input: String(e.target.value) })}
            className="w-full"
          />
        </div>
      </div>
    );
  }

  // 7. Mortgage Calculator Input Panel
  if (isMortgage) {
    return (
      <div className="space-y-3 p-4 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#0F62FE] font-bold block">
          Mortgage &amp; Amortization Parameters
        </span>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Home Loan ($)</label>
            <input
              type="number"
              value={inputs.principal || 300000}
              onChange={(e) => setInputs({ ...inputs, principal: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Interest Rate (%)</label>
            <input
              type="number"
              step="0.05"
              value={inputs.rate || 6.5}
              onChange={(e) => setInputs({ ...inputs, rate: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Term (Years)</label>
            <input
              type="number"
              value={inputs.years || 30}
              onChange={(e) => setInputs({ ...inputs, years: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
        </div>
      </div>
    );
  }

  // 7b. Loan Payment Calculator Input Panel
  if (isLoan) {
    return (
      <div className="space-y-3 p-4 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#0F62FE] font-bold block">
          Loan Payment Parameters
        </span>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Loan Amount ($)</label>
            <input
              type="number"
              value={inputs.principal || 25000}
              onChange={(e) => setInputs({ ...inputs, principal: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Annual Rate (%)</label>
            <input
              type="number"
              step="0.1"
              value={inputs.rate || 5.5}
              onChange={(e) => setInputs({ ...inputs, rate: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Term (Years)</label>
            <input
              type="number"
              value={inputs.years || 5}
              onChange={(e) => setInputs({ ...inputs, years: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
        </div>
      </div>
    );
  }

  // 7c. Investment & Compound Growth Input Panel
  if (isInvestment) {
    return (
      <div className="space-y-3 p-4 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#0F62FE] font-bold block">
          Investment &amp; Compound Growth Parameters
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Initial ($)</label>
            <input
              type="number"
              value={inputs.principal || 10000}
              onChange={(e) => setInputs({ ...inputs, principal: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Monthly ($)</label>
            <input
              type="number"
              value={inputs.monthlyContribution || 500}
              onChange={(e) => setInputs({ ...inputs, monthlyContribution: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Return (%)</label>
            <input
              type="number"
              step="0.5"
              value={inputs.rate || 8.0}
              onChange={(e) => setInputs({ ...inputs, rate: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Years</label>
            <input
              type="number"
              value={inputs.years || 20}
              onChange={(e) => setInputs({ ...inputs, years: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
        </div>
      </div>
    );
  }

  // 7d. Salary & Wage Converter Input Panel
  if (isSalary) {
    return (
      <div className="space-y-3 p-4 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#0F62FE] font-bold block">
          Salary &amp; Wage Conversion Parameters
        </span>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Hourly Wage ($)</label>
            <input
              type="number"
              value={inputs.hourlyRate || 45}
              onChange={(e) => setInputs({ ...inputs, hourlyRate: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Hours / Week</label>
            <input
              type="number"
              value={inputs.hoursPerWeek || 40}
              onChange={(e) => setInputs({ ...inputs, hoursPerWeek: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Weeks / Year</label>
            <input
              type="number"
              value={inputs.weeksPerYear || 52}
              onChange={(e) => setInputs({ ...inputs, weeksPerYear: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
        </div>
      </div>
    );
  }

  // 7e. Profit Margin & Markup Panel
  if (isProfit) {
    return (
      <div className="space-y-3 p-4 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#0F62FE] font-bold block">
          Profit Margin &amp; Markup Parameters
        </span>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Cost to Produce / Buy ($)</label>
            <input
              type="number"
              value={inputs.cost || 60}
              onChange={(e) => setInputs({ ...inputs, cost: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Selling Price / Revenue ($)</label>
            <input
              type="number"
              value={inputs.revenue || 100}
              onChange={(e) => setInputs({ ...inputs, revenue: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
        </div>
      </div>
    );
  }

  // 8. Sales Tax Input Panel
  if (isTax) {
    return (
      <div className="space-y-3 p-4 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#0F62FE] font-bold block">
          Sales Tax Parameters
        </span>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Amount ($)</label>
            <input
              type="number"
              value={inputs.amount || 100}
              onChange={(e) => setInputs({ ...inputs, amount: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Tax Rate (%)</label>
            <input
              type="number"
              step="0.25"
              value={inputs.rate || 8.25}
              onChange={(e) => setInputs({ ...inputs, rate: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
        </div>
      </div>
    );
  }

  // 8b. Percentage Calculator Panel
  if (isPercentage) {
    return (
      <div className="space-y-3 p-4 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#0F62FE] font-bold block">
          Percentage Parameters
        </span>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Mode</label>
            <select
              value={inputs.calcType || 'of'}
              onChange={(e) => setInputs({ ...inputs, calcType: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            >
              <option value="of">What is X% of Y?</option>
              <option value="ratio">X is what % of Y?</option>
              <option value="increase">% Change from X to Y</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Value X</label>
            <input
              type="number"
              value={inputs.val1 !== undefined ? inputs.val1 : 20}
              onChange={(e) => setInputs({ ...inputs, val1: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Value Y</label>
            <input
              type="number"
              value={inputs.val2 !== undefined ? inputs.val2 : 150}
              onChange={(e) => setInputs({ ...inputs, val2: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
        </div>
      </div>
    );
  }

  // 8c. BMI Calculator Panel
  if (isBMI) {
    return (
      <div className="space-y-3 p-4 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#0F62FE] font-bold block">
          Body Mass Index (BMI) Parameters
        </span>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Weight (kg)</label>
            <input
              type="number"
              value={inputs.weight || 70}
              onChange={(e) => setInputs({ ...inputs, weight: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#111827] dark:text-zinc-200 mb-1">Height (cm)</label>
            <input
              type="number"
              value={inputs.height || 175}
              onChange={(e) => setInputs({ ...inputs, height: e.target.value })}
              className="w-full p-2 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
            />
          </div>
        </div>
      </div>
    );
  }

  // 9. Base64 Input Panel
  if (isBase64) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
          <span className="text-xs font-semibold text-[#111827] dark:text-zinc-200">Operation Mode:</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setInputs({ ...inputs, mode: 'encode' })}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                inputs.mode !== 'decode' ? 'bg-[#0F62FE] text-white shadow-xs' : 'bg-white dark:bg-[#13161C] text-[#4B5563]'
              }`}
            >
              Encode
            </button>
            <button
              type="button"
              onClick={() => setInputs({ ...inputs, mode: 'decode' })}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                inputs.mode === 'decode' ? 'bg-[#0F62FE] text-white shadow-xs' : 'bg-white dark:bg-[#13161C] text-[#4B5563]'
              }`}
            >
              Decode
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#111827] dark:text-white mb-1.5">
            {inputs.mode === 'decode' ? 'Base64 Encoded Input' : 'Raw Text to Encode'}
          </label>
          <textarea
            value={inputs.input || ''}
            onChange={(e) => setInputs({ ...inputs, input: e.target.value })}
            rows={8}
            className="w-full p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-xs text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE]"
            placeholder="Enter string here..."
          />
        </div>
      </div>
    );
  }

  // 10. Text Case Converter Input Panel
  if (isTextCase) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
          <label className="text-xs font-semibold text-[#111827] dark:text-zinc-200">Convert Format:</label>
          <select
            value={inputs.caseType || 'title'}
            onChange={(e) => setInputs({ ...inputs, caseType: e.target.value })}
            className="p-1.5 rounded-md bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono"
          >
            <option value="title">Title Case</option>
            <option value="upper">UPPERCASE</option>
            <option value="lower">lowercase</option>
            <option value="snake">snake_case</option>
            <option value="camel">camelCase</option>
            <option value="kebab">kebab-case</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#111827] dark:text-white mb-1.5">
            Prose or Text to Convert
          </label>
          <textarea
            value={inputs.input || ''}
            onChange={(e) => setInputs({ ...inputs, input: e.target.value })}
            rows={8}
            className="w-full p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-xs text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE]"
            placeholder="Type or paste text..."
          />
        </div>
      </div>
    );
  }

  // 11. JWT Token Inspector Input Panel
  if (isJWT) {
    return (
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
            JSON Web Token (JWT) String
          </label>
          <textarea
            value={inputs.token || inputs.input || ''}
            onChange={(e) => setInputs({ ...inputs, token: e.target.value, input: e.target.value })}
            rows={7}
            className="w-full p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-xs text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE] leading-relaxed break-all"
            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              const sample = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzk5NDgyMSIsIm5hbWUiOiJBbGV4IENoZW4iLCJyb2xlIjoiZGV2ZWxvcGVyIiwiaWF0IjoxNzAwMDAwMDAwLCJleHAiOjE4MDAwMDAwMDB9.sample_signature_only";
              setInputs({ ...inputs, token: sample, input: sample });
            }}
            className="py-1.5 px-3 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] hover:border-[#0F62FE] text-xs font-mono text-[#0F62FE] cursor-pointer"
          >
            Load Sample Token
          </button>
          <button
            type="button"
            onClick={() => setInputs({ ...inputs, token: '', input: '' })}
            className="py-1.5 px-3 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] hover:border-red-500 text-xs font-mono text-[#6B7280] hover:text-red-600 cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>
    );
  }

  // 12. Color Contrast Checker Input Panel
  if (isContrast) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] space-y-2">
            <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono">
              Foreground (Text) Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={inputs.fg || '#0F62FE'}
                onChange={(e) => setInputs({ ...inputs, fg: e.target.value })}
                className="w-10 h-10 rounded border border-[#CBD5E1] dark:border-[#4B5563] cursor-pointer"
              />
              <input
                type="text"
                value={inputs.fg || '#0F62FE'}
                onChange={(e) => setInputs({ ...inputs, fg: e.target.value })}
                className="flex-1 py-1.5 px-2.5 rounded border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] font-mono text-xs uppercase"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] space-y-2">
            <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono">
              Background Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={inputs.bg || '#FFFFFF'}
                onChange={(e) => setInputs({ ...inputs, bg: e.target.value })}
                className="w-10 h-10 rounded border border-[#CBD5E1] dark:border-[#4B5563] cursor-pointer"
              />
              <input
                type="text"
                value={inputs.bg || '#FFFFFF'}
                onChange={(e) => setInputs({ ...inputs, bg: e.target.value })}
                className="flex-1 py-1.5 px-2.5 rounded border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] font-mono text-xs uppercase"
              />
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] space-y-2">
          <span className="text-xs font-bold text-[#111827] dark:text-white font-mono uppercase">
            Test Pairs
          </span>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Black on White', fg: '#000000', bg: '#FFFFFF' },
              { label: 'White on Blue', fg: '#FFFFFF', bg: '#0F62FE' },
              { label: 'Cobalt on Gray', fg: '#0F62FE', bg: '#F8F9FA' },
              { label: 'Muted Gray on White', fg: '#9CA3AF', bg: '#FFFFFF' }
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setInputs({ ...inputs, fg: p.fg, bg: p.bg })}
                className="py-1 px-2.5 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] hover:border-[#0F62FE] text-xs font-medium text-[#4B5563] dark:text-zinc-300 transition-colors cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 13. Aspect Ratio Calculator Input Panel
  if (isAspectRatio) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
              Source Width (px)
            </label>
            <input
              type="number"
              value={inputs.width || 1920}
              onChange={(e) => setInputs({ ...inputs, width: Number(e.target.value) })}
              className="w-full p-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-xs text-[#111827] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
              Source Height (px)
            </label>
            <input
              type="number"
              value={inputs.height || 1080}
              onChange={(e) => setInputs({ ...inputs, height: Number(e.target.value) })}
              className="w-full p-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-xs text-[#111827] dark:text-white"
            />
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] space-y-2">
          <span className="text-xs font-bold text-[#111827] dark:text-white font-mono uppercase">
            Common Resolution Presets
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[
              { label: '1080p FHD (1920×1080)', w: 1920, h: 1080 },
              { label: '4K UHD (3840×2160)', w: 3840, h: 2160 },
              { label: 'Story / Reel (1080×1920)', w: 1080, h: 1920 },
              { label: 'Square (1080×1080)', w: 1080, h: 1080 },
              { label: 'Social Card (1200×675)', w: 1200, h: 675 },
              { label: 'Open Graph (1200×630)', w: 1200, h: 630 }
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setInputs({ ...inputs, width: preset.w, height: preset.h })}
                className="py-1.5 px-2 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] hover:border-[#0F62FE] text-[11px] font-medium text-[#4B5563] dark:text-zinc-300 text-left transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 14. HTML Email Signature Input Panel
  if (isEmailSignature) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-white mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={inputs.name || 'Alex Morgan'}
              onChange={(e) => setInputs({ ...inputs, name: e.target.value })}
              className="w-full p-2 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-white mb-1">
              Job Title
            </label>
            <input
              type="text"
              value={inputs.title || 'Principal Solutions Architect'}
              onChange={(e) => setInputs({ ...inputs, title: e.target.value })}
              className="w-full p-2 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-white mb-1">
              Company
            </label>
            <input
              type="text"
              value={inputs.company || 'Enterprise Systems Ltd'}
              onChange={(e) => setInputs({ ...inputs, company: e.target.value })}
              className="w-full p-2 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-white mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={inputs.email || 'alex.morgan@example.com'}
              onChange={(e) => setInputs({ ...inputs, email: e.target.value })}
              className="w-full p-2 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-white mb-1">
              Phone Number
            </label>
            <input
              type="text"
              value={inputs.phone || '+1 (555) 019-2834'}
              onChange={(e) => setInputs({ ...inputs, phone: e.target.value })}
              className="w-full p-2 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-white mb-1">
              Website URL
            </label>
            <input
              type="text"
              value={inputs.website || 'https://enterprise.example.com'}
              onChange={(e) => setInputs({ ...inputs, website: e.target.value })}
              className="w-full p-2 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-white"
            />
          </div>
        </div>
      </div>
    );
  }

  // 15. PDF Merger Staging Surface
  if (isPDFMerger) {
    const stagedFiles: any[] = inputs.files || [];

    const handleAddPDFs = (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = Array.from(e.target.files || []);
      if (selected.length === 0) return;

      const newFiles: any[] = [];
      let loaded = 0;

      selected.forEach((file) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          newFiles.push({
            name: file.name,
            size: file.size,
            data: event.target?.result as string,
          });
          loaded += 1;
          if (loaded === selected.length) {
            setInputs({
              ...inputs,
              files: [...stagedFiles, ...newFiles],
              outputName: inputs.outputName || 'merged-document.pdf'
            });
          }
        };
        reader.readAsDataURL(file);
      });
    };

    const handleMove = (index: number, direction: 'up' | 'down') => {
      const newIndex = direction === 'up' ? index - 1 : index + 1;
      if (newIndex < 0 || newIndex >= stagedFiles.length) return;
      const updated = [...stagedFiles];
      const [moved] = updated.splice(index, 1);
      updated.splice(newIndex, 0, moved);
      setInputs({ ...inputs, files: updated });
    };

    const handleRemove = (index: number) => {
      const updated = stagedFiles.filter((_, i) => i !== index);
      setInputs({ ...inputs, files: updated });
    };

    const handleLoadSample = () => {
      setInputs({
        ...inputs,
        outputName: 'merged-enterprise-report.pdf',
        files: [
          { name: '1_Architecture_Overview.pdf', size: 142300, isSample: true },
          { name: '2_Security_Audit_2026.pdf', size: 218500, isSample: true }
        ]
      });
    };

    return (
      <div className="space-y-4">
        {/* Output File Name */}
        <div>
          <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
            Merged PDF Output File Name
          </label>
          <input
            type="text"
            value={inputs.outputName || 'merged-document.pdf'}
            onChange={(e) => setInputs({ ...inputs, outputName: e.target.value })}
            className="w-full p-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-xs text-[#111827] dark:text-white"
            placeholder="merged-document.pdf"
          />
        </div>

        {/* Dropzone for Multi-PDF files */}
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragOver?.(true); }}
          onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setIsDragOver?.(false); }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragOver?.(false);
            const droppedFiles = Array.from(e.dataTransfer.files || []).filter(f => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf');
            if (droppedFiles.length === 0) return;
            const newFiles: any[] = [];
            let loaded = 0;
            droppedFiles.forEach((file) => {
              const reader = new FileReader();
              reader.onload = (event) => {
                newFiles.push({
                  name: file.name,
                  size: file.size,
                  data: event.target?.result as string,
                });
                loaded += 1;
                if (loaded === droppedFiles.length) {
                  setInputs({ ...inputs, files: [...stagedFiles, ...newFiles] });
                }
              };
              reader.readAsDataURL(file);
            });
          }}
          className={`p-6 rounded-xl border-2 border-dashed text-center transition-all cursor-pointer ${
            isDragOver 
              ? 'border-[#0F62FE] bg-[#EDF5FF] dark:bg-[#182238] scale-[1.01]' 
              : 'border-[#CBD5E1] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] hover:border-[#0F62FE]'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleAddPDFs}
            multiple
            accept="application/pdf,.pdf"
            className="hidden"
          />
          <FileText className="w-8 h-8 text-[#0F62FE] mx-auto mb-2" />
          <p className="text-xs font-semibold text-[#111827] dark:text-white">
            Drop PDF files here, or click to browse
          </p>
          <p className="text-[11px] text-[#6B7280] mt-1">
            Combine 2 or more PDF documents into a single file in memory
          </p>
        </div>

        {/* Staged PDFs List & Ordering */}
        {stagedFiles.length > 0 ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[#111827] dark:text-white">
              <span>Staged Documents ({stagedFiles.length})</span>
              <button
                type="button"
                onClick={() => setInputs({ ...inputs, files: [] })}
                className="text-[11px] font-mono text-rose-600 hover:underline cursor-pointer"
              >
                Clear all
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {stagedFiles.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="p-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] flex items-center justify-between shadow-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
                    <span className="w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-[#0F62FE] text-[10px] font-mono font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <FileText className="w-4 h-4 text-[#6B7280] shrink-0" />
                    <div className="truncate">
                      <p className="text-xs font-semibold text-[#111827] dark:text-white truncate">
                        {file.name}
                      </p>
                      <p className="text-[10px] font-mono text-[#6B7280]">
                        {file.size ? `${(file.size / 1024).toFixed(1)} KB` : 'Ready'} {file.isSample ? '(Demo Sample)' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, 'up')}
                      className="p-1 rounded hover:bg-gray-100 dark:hover:bg-[#1F242F] disabled:opacity-30 cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === stagedFiles.length - 1}
                      onClick={() => handleMove(idx, 'down')}
                      className="p-1 rounded hover:bg-gray-100 dark:hover:bg-[#1F242F] disabled:opacity-30 cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      className="p-1 rounded hover:bg-rose-50 text-rose-600 cursor-pointer ml-1"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] flex items-center justify-between">
            <span className="text-xs text-[#6B7280]">Want to test PDF merging right now?</span>
            <button
              type="button"
              onClick={handleLoadSample}
              className="py-1 px-2.5 rounded bg-white dark:bg-[#13161C] border border-[#CBD5E1] dark:border-[#2B3242] hover:border-[#0F62FE] text-xs font-semibold text-[#0F62FE] cursor-pointer"
            >
              Load Demo PDFs
            </button>
          </div>
        )}
      </div>
    );
  }

  // 16. Markdown Previewer Input Panel
  if (isMarkdown) {
    const handleInsert = (prefix: string, suffix = '') => {
      const cur = String(inputs.input || '');
      setInputs({ ...inputs, input: `${cur}\n${prefix}Sample Text${suffix}\n` });
    };

    return (
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono">
              Markdown Prose / Code Editor
            </label>
            <button
              type="button"
              onClick={() => setInputs({
                ...inputs,
                input: '# Enterprise Privacy & Security Protocol 2026\n\nBanao Buzz processes **100% in client RAM** with *zero server storage*.\n\n### Core Tenets\n- Zero cloud telemetry\n- Local WebAssembly compilation\n- Instant sub-millisecond execution\n\n```typescript\nconst architecture = {\n  runtime: "client-ram",\n  retentionBytes: 0\n};\n```\n\n> "Security by architecture, not by promise."'
              })}
              className="text-[11px] font-semibold text-[#0F62FE] hover:underline flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              <span>Load Template</span>
            </button>
          </div>

          {/* Quick Syntax Insertion Bar */}
          <div className="flex items-center gap-1.5 p-1.5 bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] rounded-t-lg border-b-0 text-xs flex-wrap">
            <button type="button" onClick={() => handleInsert('# ')} className="px-2 py-1 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] font-bold text-[#111827] dark:text-white">H1</button>
            <button type="button" onClick={() => handleInsert('## ')} className="px-2 py-1 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] font-semibold text-[#111827] dark:text-white">H2</button>
            <button type="button" onClick={() => handleInsert('**', '**')} className="px-2 py-1 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] font-bold text-[#111827] dark:text-white">B</button>
            <button type="button" onClick={() => handleInsert('*', '*')} className="px-2 py-1 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] italic text-[#111827] dark:text-white">I</button>
            <button type="button" onClick={() => handleInsert('```\n', '\n```')} className="px-2 py-1 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] font-mono text-[#0F62FE]">Code</button>
            <button type="button" onClick={() => handleInsert('> ')} className="px-2 py-1 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-[#4B5563]">Quote</button>
            <button type="button" onClick={() => handleInsert('- ')} className="px-2 py-1 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-[#4B5563]">List</button>
          </div>

          <textarea
            value={inputs.input !== undefined ? inputs.input : ''}
            onChange={(e) => setInputs({ ...inputs, input: e.target.value })}
            rows={10}
            className="w-full p-3 rounded-b-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-xs text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE] leading-relaxed resize-none"
            placeholder="# Enter markdown prose here..."
          />
        </div>
      </div>
    );
  }

  // 17. Regex Tester Input Panel
  if (isRegex) {
    const activeFlags = String(inputs.flags || 'g');
    const toggleFlag = (f: string) => {
      let nextFlags = activeFlags.includes(f) ? activeFlags.replace(f, '') : activeFlags + f;
      setInputs({ ...inputs, flags: nextFlags });
    };

    return (
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
            Regular Expression Pattern
          </label>
          <div className="flex items-center rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] px-3 focus-within:border-[#0F62FE]">
            <span className="text-sm font-mono font-bold text-[#0F62FE] select-none">/</span>
            <input
              type="text"
              value={inputs.pattern !== undefined ? inputs.pattern : (inputs.input || '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}')}
              onChange={(e) => setInputs({ ...inputs, pattern: e.target.value, input: e.target.value })}
              placeholder="[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}"
              className="w-full px-2 py-2.5 bg-transparent text-xs font-mono text-[#111827] dark:text-[#F8FAFC] focus:outline-none"
            />
            <span className="text-sm font-mono font-bold text-[#0F62FE] select-none">/{activeFlags}</span>
          </div>
        </div>

        {/* Regex Flags Toggles */}
        <div>
          <label className="block text-[11px] font-bold text-[#6B7280] uppercase tracking-wider font-mono mb-1.5">
            Execution Flags
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'g', label: 'Global (g)', desc: 'Find all matches' },
              { id: 'i', label: 'Case Insensitive (i)', desc: 'Ignore uppercase' },
              { id: 'm', label: 'Multiline (m)', desc: '^/$ match per line' },
              { id: 's', label: 'DotAll (s)', desc: '. matches newlines' }
            ].map(flag => (
              <button
                key={flag.id}
                type="button"
                onClick={() => toggleFlag(flag.id)}
                className={`p-2 rounded-lg border text-left transition-all ${
                  activeFlags.includes(flag.id)
                    ? 'border-[#0F62FE] bg-[#EDF5FF] dark:bg-[#182238] text-[#0F62FE]'
                    : 'border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-[#6B7280]'
                }`}
              >
                <span className="text-xs font-bold block">{flag.label}</span>
                <span className="text-[10px] opacity-80 block truncate">{flag.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Test String Input */}
        <div>
          <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
            Test String (Corpus)
          </label>
          <textarea
            value={inputs.testString !== undefined ? inputs.testString : 'Contact our architecture team at team@banaobuzz.com or enterprise-support@domain.org for inquiries.'}
            onChange={(e) => setInputs({ ...inputs, testString: e.target.value })}
            rows={5}
            className="w-full p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-xs text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE] leading-relaxed resize-none"
            placeholder="Enter test text corpus here to evaluate regex matches..."
          />
        </div>

        {/* Quick Presets */}
        <div className="flex items-center gap-1.5 flex-wrap text-xs">
          <span className="text-[11px] font-mono text-[#6B7280]">Presets:</span>
          <button
            type="button"
            onClick={() => setInputs({
              ...inputs,
              pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
              flags: 'g',
              testString: 'Mail info@banao.io or security@company.org'
            })}
            className="px-2 py-0.5 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-[#0F62FE] text-[11px] font-semibold"
          >
            Email Address
          </button>
          <button
            type="button"
            onClick={() => setInputs({
              ...inputs,
              pattern: 'https?:\\/\\/(www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b([-a-zA-Z0-9()@:%_\\+.~#?&//=]*)',
              flags: 'gi',
              testString: 'Visit https://banaobuzz.com and http://localhost:3000/dashboard today.'
            })}
            className="px-2 py-0.5 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-[#0F62FE] text-[11px] font-semibold"
          >
            Web URL
          </button>
          <button
            type="button"
            onClick={() => setInputs({
              ...inputs,
              pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b',
              flags: 'g',
              testString: 'Loopback 127.0.0.1 and DNS gateway 8.8.8.8 active.'
            })}
            className="px-2 py-0.5 rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-[#0F62FE] text-[11px] font-semibold"
          >
            IPv4 Address
          </button>
        </div>
      </div>
    );
  }

  // 18. Unix Timestamp Converter Input Panel
  if (isTimestamp) {
    return (
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono">
              Timestamp or Date Input
            </label>
            <button
              type="button"
              onClick={() => setInputs({ ...inputs, input: Math.floor(Date.now() / 1000).toString() })}
              className="text-[11px] font-semibold text-[#0F62FE] hover:underline flex items-center gap-1 font-mono"
            >
              <Clock className="w-3 h-3" />
              <span>Current Epoch (Now)</span>
            </button>
          </div>
          <input
            type="text"
            value={inputs.input !== undefined ? inputs.input : Math.floor(Date.now() / 1000).toString()}
            onChange={(e) => setInputs({ ...inputs, input: e.target.value })}
            placeholder="e.g. 1774000000 or 2026-11-19T18:00:00Z"
            className="w-full px-3 py-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE]"
          />
          <span className="text-[11px] text-[#6B7280] mt-1 block">
            Accepts Unix seconds (10 digits), milliseconds (13 digits), or ISO-8601 strings.
          </span>
        </div>

        {/* Quick Interval Modifiers */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              const cur = Number(inputs.input) || Math.floor(Date.now() / 1000);
              setInputs({ ...inputs, input: (cur - 86400).toString() });
            }}
            className="px-2.5 py-1 rounded bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0F62FE]"
          >
            -1 Day
          </button>
          <button
            type="button"
            onClick={() => {
              const cur = Number(inputs.input) || Math.floor(Date.now() / 1000);
              setInputs({ ...inputs, input: (cur + 3600).toString() });
            }}
            className="px-2.5 py-1 rounded bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0F62FE]"
          >
            +1 Hour
          </button>
          <button
            type="button"
            onClick={() => {
              const cur = Number(inputs.input) || Math.floor(Date.now() / 1000);
              setInputs({ ...inputs, input: (cur + 86400).toString() });
            }}
            className="px-2.5 py-1 rounded bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0F62FE]"
          >
            +1 Day
          </button>
        </div>
      </div>
    );
  }

  // 19. YAML / JSON Converter Input Panel
  if (isYaml) {
    return (
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono">
              YAML / JSON Source Text
            </label>
            <button
              type="button"
              onClick={() => setInputs({
                ...inputs,
                input: 'version: "3.9"\nservices:\n  gateway:\n    image: "nginx:alpine"\n    ports:\n      - "80:80"\n    environment:\n      NODE_ENV: "production"\n      CLUSTER_ID: "buzz-564"'
              })}
              className="text-[11px] font-semibold text-[#0F62FE] hover:underline flex items-center gap-1 font-mono"
            >
              <Sparkles className="w-3 h-3" />
              <span>Load Compose Sample</span>
            </button>
          </div>
          <textarea
            value={inputs.input !== undefined ? inputs.input : 'version: "3.9"\nservices:\n  gateway:\n    image: "nginx:alpine"'}
            onChange={(e) => setInputs({ ...inputs, input: e.target.value })}
            rows={9}
            className="w-full p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-xs text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE] leading-relaxed resize-none"
            placeholder="Paste YAML or JSON data here..."
          />
        </div>
      </div>
    );
  }

  // 20. Discount & Tip Calculator Input Panel
  if (isDiscountTip) {
    const orig = inputs.originalPrice !== undefined ? inputs.originalPrice : 120;
    const disc = inputs.discountPercent !== undefined ? inputs.discountPercent : 15;
    const tax = inputs.taxPercent !== undefined ? inputs.taxPercent : 8.5;
    const tip = inputs.tipPercent !== undefined ? inputs.tipPercent : 18;
    const split = inputs.splitCount !== undefined ? inputs.splitCount : 2;

    return (
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
            Bill / Purchase Amount ($)
          </label>
          <div className="relative">
            <DollarSign className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-3" />
            <input
              type="number"
              min="0"
              step="0.01"
              value={orig}
              onChange={(e) => setInputs({ ...inputs, originalPrice: parseFloat(e.target.value) || 0, input: e.target.value })}
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE]"
              placeholder="120.00"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-bold text-[#111827] dark:text-white font-mono">Discount (%):</span>
              <span className="font-mono text-[#0F62FE] font-bold">{disc}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="90"
              step="1"
              value={disc}
              onChange={(e) => setInputs({ ...inputs, discountPercent: parseInt(e.target.value, 10) })}
              className="w-full accent-[#0F62FE]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-bold text-[#111827] dark:text-white font-mono">Tip (%):</span>
              <span className="font-mono text-[#0F62FE] font-bold">{tip}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="40"
              step="1"
              value={tip}
              onChange={(e) => setInputs({ ...inputs, tipPercent: parseInt(e.target.value, 10) })}
              className="w-full accent-[#0F62FE]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-bold text-[#111827] dark:text-white font-mono">Sales Tax (%):</span>
              <span className="font-mono text-[#0F62FE] font-bold">{tax}%</span>
            </div>
            <input
              type="number"
              min="0"
              step="0.1"
              value={tax}
              onChange={(e) => setInputs({ ...inputs, taxPercent: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-bold text-[#111827] dark:text-white font-mono">Split Between (People):</span>
              <span className="font-mono text-[#0F62FE] font-bold">{split}</span>
            </div>
            <input
              type="number"
              min="1"
              max="50"
              value={split}
              onChange={(e) => setInputs({ ...inputs, splitCount: Math.max(1, parseInt(e.target.value, 10) || 1) })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>
        </div>
      </div>
    );
  }

  // 21. Data Storage Converter Input Panel
  if (isStorageUnits) {
    const val = inputs.value !== undefined ? inputs.value : (parseFloat(inputs.input) || 2048);
    const unit = inputs.fromUnit || 'MB';

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
              Magnitude / Quantity
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={val}
              onChange={(e) => setInputs({ ...inputs, value: parseFloat(e.target.value) || 0, input: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE]"
              placeholder="2048"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
              Source Unit
            </label>
            <select
              value={unit}
              onChange={(e) => setInputs({ ...inputs, fromUnit: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE]"
            >
              <option value="B">Bytes (B)</option>
              <option value="KB">Kilobytes (KB)</option>
              <option value="MB">Megabytes (MB)</option>
              <option value="GB">Gigabytes (GB)</option>
              <option value="TB">Terabytes (TB)</option>
              <option value="PB">Petabytes (PB)</option>
            </select>
          </div>
        </div>
      </div>
    );
  }

  // 22. Countdown Timer with Alarm Presets Input Panel
  if (isCountdownTimer) {
    const mins = inputs.durationMinutes !== undefined ? inputs.durationMinutes : (parseFloat(inputs.input) || 5);
    const sound = inputs.alarmSound || 'chime';
    const loop = Boolean(inputs.autoLoop);

    const testTone = (type: string) => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (type === 'beep') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(880, now);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
          osc.start(now);
          osc.stop(now + 0.3);
        } else if (type === 'marimba') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, now);
          gain.gain.setValueAtTime(0.3, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
          osc.start(now);
          osc.stop(now + 0.6);
        } else if (type === 'pulse') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(600, now);
          osc.frequency.linearRampToValueAtTime(800, now + 0.15);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
          osc.start(now);
          osc.stop(now + 0.3);
        } else {
          // Harmonic Chime
          osc.type = 'sine';
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.setValueAtTime(659.25, now + 0.15);
          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
          osc.start(now);
          osc.stop(now + 0.8);
        }
      } catch (e) {}
    };

    const presets = [
      { label: '1 min', val: 1 },
      { label: '3 min', val: 3 },
      { label: '5 min', val: 5 },
      { label: '10 min', val: 10 },
      { label: '15 min', val: 15 },
      { label: '25 min', val: 25 },
      { label: '30 min', val: 30 },
      { label: '45 min', val: 45 },
      { label: '60 min', val: 60 }
    ];

    return (
      <div className="space-y-4">
        {/* Preset Chips */}
        <div>
          <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-2">
            Quick Duration Presets
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {presets.map(p => (
              <button
                key={p.val}
                type="button"
                onClick={() => setInputs({ ...inputs, durationMinutes: p.val, input: String(p.val) })}
                className={`py-2 px-3 rounded-lg border text-xs font-mono font-bold transition-all ${
                  mins === p.val
                    ? 'border-[#0F62FE] bg-[#EDF5FF] dark:bg-[#182238] text-[#0F62FE]'
                    : 'border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0F62FE]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Duration Input */}
        <div>
          <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono mb-1.5">
            Custom Duration (Minutes)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0.1"
              max="720"
              step="any"
              value={mins}
              onChange={(e) => setInputs({ ...inputs, durationMinutes: parseFloat(e.target.value) || 0, input: e.target.value })}
              className="flex-1 px-3 py-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE]"
              placeholder="5"
            />
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setInputs({ ...inputs, durationMinutes: Math.max(1, mins - 1), input: String(Math.max(1, mins - 1)) })}
                className="px-2.5 py-2 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] text-xs font-mono font-bold hover:border-[#0F62FE]"
              >
                -1m
              </button>
              <button
                type="button"
                onClick={() => setInputs({ ...inputs, durationMinutes: mins + 1, input: String(mins + 1) })}
                className="px-2.5 py-2 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] text-xs font-mono font-bold hover:border-[#0F62FE]"
              >
                +1m
              </button>
              <button
                type="button"
                onClick={() => setInputs({ ...inputs, durationMinutes: mins + 5, input: String(mins + 5) })}
                className="px-2.5 py-2 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] text-xs font-mono font-bold hover:border-[#0F62FE]"
              >
                +5m
              </button>
            </div>
          </div>
        </div>

        {/* Alarm Sound Presets with Web Audio Audition */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono">
              Web Audio Alert Preset
            </label>
            <button
              type="button"
              onClick={() => testTone(sound)}
              className="text-[11px] font-semibold text-[#0F62FE] hover:underline flex items-center gap-1 font-mono"
            >
              <Volume2 className="w-3 h-3" />
              <span>Test Audio Alert</span>
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'chime', label: 'Harmonic Chime', desc: 'Pleasant 2-tone' },
              { id: 'beep', label: 'Digital Beep', desc: 'Electronic pulse' },
              { id: 'marimba', label: 'Soft Marimba', desc: 'Warm resonant' },
              { id: 'pulse', label: 'Urgent Pulse', desc: 'High alert' }
            ].map(s => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setInputs({ ...inputs, alarmSound: s.id });
                  testTone(s.id);
                }}
                className={`p-2.5 rounded-lg border text-left transition-all ${
                  sound === s.id
                    ? 'border-[#0F62FE] bg-[#EDF5FF] dark:bg-[#182238] text-[#0F62FE]'
                    : 'border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-[#6B7280]'
                }`}
              >
                <div className="flex items-center gap-1 text-xs font-bold">
                  <Bell className="w-3 h-3" />
                  <span>{s.label}</span>
                </div>
                <span className="text-[10px] opacity-80 block truncate mt-0.5">{s.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Auto-loop checkbox */}
        <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029]">
          <input
            type="checkbox"
            checked={loop}
            onChange={(e) => setInputs({ ...inputs, autoLoop: e.target.checked })}
            className="rounded border-[#CBD5E1] text-[#0F62FE] focus:ring-[#0F62FE] w-4 h-4"
          />
          <span className="text-xs font-semibold text-[#111827] dark:text-white">
            Auto-repeat countdown when alarm rings
          </span>
        </label>
      </div>
    );
  }

  // 11. Generic Tool Input Panel
  return (
    <div className="space-y-4">
      {/* Universal Dropzone for Files & Data */}
      {onFileDrop && (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragOver?.(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragOver?.(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragOver?.(false);
            onFileDrop(e);
          }}
          className={`p-6 rounded-lg border-2 border-dashed text-center transition-all cursor-pointer ${
            isDragOver 
              ? 'border-[#0F62FE] bg-[#EDF5FF] dark:bg-[#182238] animate-dropzone-dash scale-[1.01]' 
              : 'border-[#CBD5E1] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] hover:border-[#0F62FE] hover:bg-[#F0F5FF] dark:hover:bg-[#1F242F]'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={onFileInputChange || handleInternalFileInput}
            className="hidden"
          />
          <Upload className="w-6 h-6 text-[#0F62FE] mx-auto mb-2" />
          <p className="text-xs font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Drop file here or click to browse
          </p>
          <p className="text-[11px] text-[#6B7280] mt-0.5">
            Auto-detects file format &bull; Processed 100% in client device RAM &bull; 0 bytes uploaded
          </p>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono">
            {tool.inputs[0]?.label || 'Input Parameters / Data'}
          </label>
          {inputs.fileName && (
            <span className="text-[11px] font-mono text-[#0F62FE] bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800">
              File: {inputs.fileName}
            </span>
          )}
        </div>
        <textarea
          value={inputs.input !== undefined ? inputs.input : ''}
          onChange={(e) => setInputs({ ...inputs, input: e.target.value })}
          rows={8}
          className="w-full p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-xs text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#0F62FE] leading-relaxed resize-none"
          placeholder={tool.inputs[0]?.placeholder || "Enter, paste, or drop file contents..."}
        />
      </div>
    </div>
  );
}
