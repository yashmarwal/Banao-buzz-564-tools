'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Download, Copy, Check, ExternalLink, Image as ImageIcon, 
  Printer, Play, Pause, RotateCcw, Key, QrCode, Table, Sparkles,
  Code, Eye, Calendar, DollarSign, Users, Database, Layers, CheckCircle2, AlertCircle,
  Bell, Volume2, Plus, Minus, Repeat
} from 'lucide-react';
import { TOTAL_READY_TOOLS_COUNT } from '@banao/tool-registry';
import { safeHtml } from '@/lib/safeHtml';
import { 
  YouTubeThumbnailResult, 
  ColorPaletteResult, 
  InvoiceData,
  MarkdownResult,
  RegexTestResult,
  TimestampResult,
  DiscountTipResult,
  StorageUnitsResult,
  CountdownTimerData
} from '@banao/tool-engines';

// ============================================================
// 1. YOUTUBE THUMBNAIL VIEWER
// ============================================================
/** "#0F62FE" -> "cmyk(94%, 61%, 0%, 0%)" for swatches whose data carries no CMYK of its own. */
function cmykOf(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return '';
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
  const k = 1 - Math.max(r, g, b);
  const c = (v: number) => (k >= 1 ? 0 : Math.round(((1 - v - k) / (1 - k)) * 100));
  return `cmyk(${c(r)}%, ${c(g)}%, ${c(b)}%, ${Math.round(k * 100)}%)`;
}

export function YouTubeThumbnailViewer({ data }: { data: YouTubeThumbnailResult }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedQuality, setSelectedQuality] = useState<'maxres' | 'standard' | 'high' | 'medium'>('maxres');

  const activeUrl = data.thumbnails[selectedQuality] || data.recommendedUrl;

  const handleCopyUrl = (url: string, key: string) => {
    navigator.clipboard?.writeText(url);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDownload = (url: string, quality: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `youtube-thumbnail-${data.videoId}-${quality}.jpg`;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-5">
      {/* Main Preview Card */}
      <div className="rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] overflow-hidden shadow-sm">
        <div className="px-4 py-2.5 bg-white dark:bg-[#13161C] border-b border-[#E2E5EB] dark:border-[#2B3242] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-600" />
            <span className="text-xs font-bold text-[#111827] dark:text-white font-mono tracking-wider">
              YouTube video ID: {data.videoId}
            </span>
          </div>
          <a
            href={data.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-mono text-[#0F62FE] hover:underline flex items-center gap-1 font-semibold"
          >
            <span>Open on YouTube</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Thumbnail Image Display */}
        <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeUrl}
            alt={`YouTube thumbnail for ${data.videoId}`}
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
          />
          <div className="absolute top-3 right-3 bg-black/75 backdrop-blur-sm text-white px-2.5 py-1 rounded text-[11px] font-mono uppercase tracking-wider font-semibold">
            {selectedQuality === 'maxres' ? '1280 × 720 (HD)' : selectedQuality === 'standard' ? '640 × 480 (SD)' : selectedQuality === 'high' ? '480 × 360' : '320 × 180'}
          </div>
        </div>

        {/* Action Bar */}
        <div className="p-4 bg-white dark:bg-[#13161C] flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E5EB] dark:border-[#2B3242]">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleDownload(activeUrl, selectedQuality)}
              className="py-2 px-3.5 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Image ({selectedQuality.toUpperCase()})</span>
            </button>
            <button
              onClick={() => handleCopyUrl(activeUrl, 'active')}
              className="py-2 px-3 rounded-md bg-[#F8F9FA] hover:bg-[#EEF1F6] dark:bg-[#1C2029] dark:hover:bg-[#252B37] text-[#111827] dark:text-white border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedKey === 'active' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#6B7280]" />}
              <span>{copiedKey === 'active' ? 'Copied URL' : 'Copy Direct URL'}</span>
            </button>
          </div>

          <a
            href={activeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[#4B5563] dark:text-zinc-300 hover:text-[#0F62FE] flex items-center gap-1 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open in Fullscreen</span>
          </a>
        </div>
      </div>

      {/* Resolution Variants Grid */}
      <div className="space-y-2">
        <span className="text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider block font-mono">
          All Available Resolution Assets
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {data.resolutions.map((res) => (
            <div
              key={res.label}
              className="p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] flex items-center justify-between gap-3 shadow-xs hover:border-[#CBD5E1] transition-colors"
            >
              <div className="min-w-0">
                <span className="text-xs font-bold text-[#111827] dark:text-white block truncate">
                  {res.label}
                </span>
                <span className="text-[11px] font-mono text-[#6B7280] block">
                  {res.dimensions} &bull; {res.quality}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleCopyUrl(res.url, res.label)}
                  className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-[#1F242F] text-[#6B7280] transition-colors"
                  title="Copy URL"
                >
                  {copiedKey === res.label ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <a
                  href={res.url}
                  download={`youtube-${data.videoId}-${res.quality}.jpg`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1 px-2.5 rounded bg-blue-50 dark:bg-blue-950/40 text-[#0F62FE] hover:bg-blue-100 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                >
                  <Download className="w-3 h-3" />
                  <span>Get</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 2. COLOR PALETTE VIEWER
// ============================================================
export function ColorPaletteViewer({ data }: { data: ColorPaletteResult }) {
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  const copy = (val: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedValue(val);
    setTimeout(() => setCopiedValue(null), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Big Hero Color Swatch */}
      <div
        className="h-32 rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] flex flex-col justify-end p-4 shadow-sm relative overflow-hidden transition-colors"
        style={{ backgroundColor: data.hex }}
      >
        <div className="bg-black/60 backdrop-blur-md rounded-lg p-2.5 text-white flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-gray-300 block">Selected Color</span>
            <span className="text-base font-bold font-mono tracking-wider">{data.hex}</span>
          </div>
          <button
            onClick={() => copy(data.hex)}
            className="py-1 px-2.5 rounded bg-white/20 hover:bg-white/30 text-white text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
          >
            {copiedValue === data.hex ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedValue === data.hex ? 'Copied' : 'Copy Hex'}</span>
          </button>
        </div>
      </div>

      {/* Format Representation Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { label: 'HEX', value: data.hex },
          { label: 'RGB', value: data.rgb },
          { label: 'HSL', value: data.hsl },
          { label: 'CMYK', value: data.cmyk || cmykOf(data.hex) }
        ].map((fmt) => (
          <div
            key={fmt.label}
            onClick={() => copy(fmt.value)}
            className="p-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] hover:border-[#0F62FE] transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between text-[10px] font-mono text-[#6B7280]">
              <span>{fmt.label}</span>
              <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-[#0F62FE]" />
            </div>
            <span className="text-xs font-bold font-mono text-[#111827] dark:text-white block truncate mt-0.5">
              {fmt.value}
            </span>
          </div>
        ))}
      </div>

      {/* Harmonic Palettes */}
      <div className="space-y-3 pt-2 border-t border-[#E2E5EB] dark:border-[#2B3242]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#111827] dark:text-white font-mono uppercase tracking-wider">
            Harmonic Swatches (1-Click Copy)
          </span>
          <span className="text-[10px] font-mono text-[#6B7280]">Click swatch to copy hex</span>
        </div>

        <div className="space-y-3">
          <div>
            <span className="text-[11px] font-medium text-[#4B5563] dark:text-zinc-400 block mb-1.5">Complementary</span>
            <div
              onClick={() => copy(data.complementary)}
              className="h-9 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] flex items-center justify-between px-3 cursor-pointer shadow-xs hover:opacity-90 transition-opacity"
              style={{ backgroundColor: data.complementary }}
            >
              <span className="text-xs font-mono font-bold bg-black/60 text-white px-1.5 py-0.5 rounded">
                {data.complementary}
              </span>
            </div>
          </div>

          <div>
            <span className="text-[11px] font-medium text-[#4B5563] dark:text-zinc-400 block mb-1.5">Analogous Harmony</span>
            <div className="grid grid-cols-2 gap-2">
              {data.analogous.map((hex, i) => (
                <div
                  key={i}
                  onClick={() => copy(hex)}
                  className="h-9 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] flex items-center justify-between px-2.5 cursor-pointer shadow-xs hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: hex }}
                >
                  <span className="text-xs font-mono font-bold bg-black/60 text-white px-1.5 py-0.5 rounded">
                    {hex}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <span className="text-[11px] font-medium text-[#4B5563] dark:text-zinc-400 block mb-1.5">Monochromatic Scale</span>
            <div className="grid grid-cols-4 gap-2">
              {data.monochromatic.map((hex, i) => (
                <div
                  key={i}
                  onClick={() => copy(hex)}
                  className="h-10 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] flex items-center justify-center cursor-pointer shadow-xs hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: hex }}
                >
                  <span className="text-[10px] font-mono font-bold bg-black/60 text-white px-1 py-0.5 rounded">
                    {hex}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 3. INVOICE DOCUMENT VIEWER
// ============================================================
export function InvoiceViewer({ data }: { data: InvoiceData }) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-4">
      {/* Top Action Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E2E5EB] dark:border-[#2B3242]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#111827] dark:text-white uppercase tracking-wider font-mono">
            Generated Invoice #{data.invoiceNumber}
          </span>
        </div>
        <button
          onClick={handlePrint}
          className="py-1.5 px-3 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print / Export PDF</span>
        </button>
      </div>

      {/* Styled Printable A4 Document Sheet */}
      <div className="p-6 rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] shadow-sm space-y-6 text-[#111827] dark:text-[#F8FAFC]">
        {/* Invoice Header */}
        <div className="flex justify-between items-start pb-4 border-b border-[#E2E5EB] dark:border-[#2B3242]">
          <div>
            <h3 className="text-lg font-extrabold tracking-tight text-[#111827] dark:text-white">
              {data.seller.name}
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">{data.seller.address}</p>
            <p className="text-xs text-[#6B7280]">{data.seller.email}</p>
            {data.seller.taxId && <p className="text-[11px] font-mono text-[#6B7280] mt-1">Tax ID: {data.seller.taxId}</p>}
          </div>
          <div className="text-right">
            <span className="text-xl font-bold font-mono text-[#0F62FE]">INVOICE</span>
            <p className="text-xs font-mono font-bold mt-1 text-[#111827] dark:text-white">#{data.invoiceNumber}</p>
            <p className="text-xs text-[#6B7280] mt-0.5">Date: {data.date}</p>
            <p className="text-xs text-[#6B7280]">Due: {data.dueDate}</p>
          </div>
        </div>

        {/* Bill To Info */}
        <div className="p-3.5 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B7280] block font-bold">Billed To</span>
          <span className="text-sm font-bold text-[#111827] dark:text-white block mt-0.5">{data.buyer.name}</span>
          <span className="text-xs text-[#4B5563] dark:text-zinc-300 block">{data.buyer.address}</span>
          <span className="text-xs text-[#4B5563] dark:text-zinc-300 block">{data.buyer.email}</span>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E5EB] dark:border-[#2B3242] text-[10px] font-mono uppercase text-[#6B7280] bg-gray-50 dark:bg-[#1C2029]">
              <tr>
                <th className="py-2.5 px-3">Description</th>
                <th className="py-2.5 px-2 text-right">Qty</th>
                <th className="py-2.5 px-2 text-right">Rate</th>
                <th className="py-2.5 px-2 text-right">Tax</th>
                <th className="py-2.5 px-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E5EB] dark:divide-[#2B3242] font-mono text-[11px]">
              {data.items.map((item, idx) => (
                <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-[#1C2029]/50">
                  <td className="py-2.5 px-3 font-sans text-xs text-[#111827] dark:text-white font-medium">
                    {item.description}
                  </td>
                  <td className="py-2.5 px-2 text-right">{item.quantity}</td>
                  <td className="py-2.5 px-2 text-right">{data.currencySymbol}{item.rate.toFixed(2)}</td>
                  <td className="py-2.5 px-2 text-right text-[#6B7280]">{item.taxPercent}%</td>
                  <td className="py-2.5 px-3 text-right font-bold text-[#111827] dark:text-white">
                    {data.currencySymbol}{item.total.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals Summary */}
        <div className="flex justify-end pt-2">
          <div className="w-64 space-y-2 text-xs font-mono">
            <div className="flex justify-between text-[#6B7280]">
              <span>Subtotal:</span>
              <span className="font-semibold text-[#111827] dark:text-white">{data.currencySymbol}{data.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#6B7280]">
              <span>Tax Amount:</span>
              <span className="font-semibold text-[#111827] dark:text-white">{data.currencySymbol}{data.totalTax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold pt-2 border-t border-[#E2E5EB] dark:border-[#2B3242] text-[#111827] dark:text-white">
              <span>Grand Total:</span>
              <span className="text-[#0F62FE]">{data.currencySymbol}{data.grandTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 4. QR CODE VIEWER
// ============================================================
export function QRCodeViewer({ data }: { data: any }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (data.encodedText) {
      navigator.clipboard?.writeText(data.encodedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-6 rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] shadow-sm flex flex-col items-center justify-center text-center">
        {data.dataUrl ? (
          <div className="p-4 bg-white rounded-lg border border-[#E2E5EB] shadow-xs inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={data.dataUrl} alt="QR Code" className="w-56 h-56 mx-auto object-contain" />
          </div>
        ) : (
          <div className="w-56 h-56 bg-gray-100 dark:bg-[#1C2029] rounded-lg flex items-center justify-center text-gray-400">
            <QrCode className="w-16 h-16" />
          </div>
        )}

        <div className="mt-4 space-y-1">
          <span className="text-xs font-mono uppercase tracking-wider text-[#6B7280] block">Encoded Content</span>
          <p className="text-xs font-mono font-semibold text-[#111827] dark:text-white max-w-sm truncate">
            {data.encodedText || 'https://banao-buzz.com'}
          </p>
        </div>

        <div className="flex items-center gap-2 mt-4">
          <a
            href={data.dataUrl}
            download="qrcode.png"
            target="_blank"
            rel="noopener noreferrer"
            className="py-2 px-3.5 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PNG</span>
          </a>
          <button
            onClick={handleCopy}
            className="py-2 px-3 rounded-md bg-[#F8F9FA] hover:bg-[#EEF1F6] dark:bg-[#1C2029] text-[#111827] dark:text-white border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Text'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 5. INTERACTIVE POMODORO TIMER VIEWER
// ============================================================
/** A short beep from the browser's own audio, so no sound file has to be downloaded. */
function playBeep(times = 2) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    for (let i = 0; i < times; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const start = ctx.currentTime + i * 0.35;
      gain.gain.setValueAtTime(0.3, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.start(start);
      osc.stop(start + 0.3);
    }
    setTimeout(() => ctx.close().catch(() => {}), times * 350 + 500);
  } catch {
    // no audio available: the on-screen change still tells the person
  }
}

type PomodoroPhase = 'work' | 'short' | 'long';

export function PomodoroTimerViewer({ data }: { data: any }) {
  const workSecs = Number(data?.workDurationSeconds) || 25 * 60;
  const shortSecs = Number(data?.breakDurationSeconds) || 5 * 60;
  const longSecs = Number(data?.longBreakDurationSeconds) || 15 * 60;
  const cycles = Math.max(1, Number(data?.cycles) || 4);
  const lengthOf = (p: PomodoroPhase) => (p === 'work' ? workSecs : p === 'short' ? shortSecs : longSecs);

  const [phase, setPhase] = useState<PomodoroPhase>('work');
  const [secondsLeft, setSecondsLeft] = useState(workSecs);
  const [isRunning, setIsRunning] = useState(false);
  const [completed, setCompleted] = useState(0);
  // The timer follows the clock, not the number of ticks, so a background tab cannot make it run slow.
  const endsAt = useRef<number | null>(null);

  // A new plan (different lengths) starts over.
  useEffect(() => {
    setPhase('work');
    setSecondsLeft(workSecs);
    setIsRunning(false);
    setCompleted(0);
    endsAt.current = null;
  }, [workSecs, shortSecs, longSecs, cycles]);

  const advance = (fromPhase: PomodoroPhase, doneSoFar: number) => {
    let next: PomodoroPhase = 'work';
    let done = doneSoFar;
    if (fromPhase === 'work') {
      done += 1;
      next = done % cycles === 0 ? 'long' : 'short';
    }
    setCompleted(done);
    setPhase(next);
    setSecondsLeft(lengthOf(next));
    endsAt.current = Date.now() + lengthOf(next) * 1000;
  };

  useEffect(() => {
    if (!isRunning) return;
    if (endsAt.current === null) endsAt.current = Date.now() + secondsLeft * 1000;
    const tick = setInterval(() => {
      const left = Math.max(0, Math.round(((endsAt.current ?? Date.now()) - Date.now()) / 1000));
      if (left > 0) {
        setSecondsLeft(left);
        return;
      }
      playBeep(phase === 'work' ? 3 : 2);
      advance(phase, completed);
    }, 250);
    return () => clearInterval(tick);
    // advance only reads state that is listed here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, phase, completed]);

  useEffect(() => {
    if (!isRunning) return;
    const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const ss = String(secondsLeft % 60).padStart(2, '0');
    const previous = document.title;
    document.title = `${mm}:${ss} · ${phase === 'work' ? 'Focus' : 'Break'}`;
    return () => {
      document.title = previous;
    };
  }, [isRunning, secondsLeft, phase]);

  const toggle = () => {
    if (isRunning) {
      setIsRunning(false);
      endsAt.current = null; // resume from the seconds that are left
    } else {
      endsAt.current = Date.now() + secondsLeft * 1000;
      setIsRunning(true);
    }
  };
  const reset = () => {
    setIsRunning(false);
    setPhase('work');
    setSecondsLeft(workSecs);
    setCompleted(0);
    endsAt.current = null;
  };
  const skip = () => {
    advance(phase, completed);
    if (!isRunning) endsAt.current = null;
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const label = phase === 'work' ? 'Focus' : phase === 'short' ? 'Short break' : 'Long break';
  const position = (completed % cycles) + (phase === 'work' ? 1 : 0);
  const buttonClass =
    'inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-pop-ink px-5 text-sm font-extrabold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black';

  return (
    <div className="toon rounded-2xl bg-surface p-6 sm:p-8 text-center space-y-5">
      <div className="space-y-2" role="timer" aria-live="off">
        <span className={`inline-block rounded-full border-2 border-pop-ink px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider dark:border-black ${phase === 'work' ? 'bg-pop-sun text-pop-ink' : 'bg-pop-mint text-pop-ink'}`}>
          {label}
        </span>
        <p className="font-display text-6xl sm:text-7xl font-extrabold tabular-nums text-text-primary">
          {mm}:{ss}
        </p>
        <p className="text-xs font-semibold text-text-muted">
          Focus {Math.round(workSecs / 60)} min · short break {Math.round(shortSecs / 60)} min · long break {Math.round(longSecs / 60)} min after {cycles} sessions
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={toggle} className={`${buttonClass} ${isRunning ? 'bg-surface text-text-primary' : 'bg-accent text-white'}`}>
          {isRunning ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          {isRunning ? 'Pause' : secondsLeft === lengthOf(phase) && completed === 0 && phase === 'work' ? 'Start focus' : 'Resume'}
        </button>
        <button type="button" onClick={skip} className={`${buttonClass} bg-surface text-text-primary`}>
          Skip
        </button>
        <button type="button" onClick={reset} className={`${buttonClass} bg-surface text-text-primary`}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="flex items-center justify-around border-t-2 border-border-subtle pt-4 text-xs font-semibold text-text-muted">
        <p>
          Completed sessions: <span className="font-extrabold text-text-primary">{completed}</span>
        </p>
        <p>
          Session <span className="font-extrabold text-text-primary">{position} / {cycles}</span>
        </p>
      </div>
    </div>
  );
}

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mmss = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return h > 0 ? `${h}:${mmss}` : mmss;
}

type ChessSide = 'white' | 'black';

/** A two-player game clock with Fischer increment. Tap your side after your move to hand the clock over. */
export function ChessClockViewer({ data }: { data: any }) {
  const baseMs = Math.max(1, Number(data?.baseSeconds) || 600) * 1000;
  const incrementMs = Math.max(0, Number(data?.incrementSeconds) || 0) * 1000;

  const [times, setTimes] = useState<Record<ChessSide, number>>({ white: baseMs, black: baseMs });
  const [turn, setTurn] = useState<ChessSide | null>(null); // whose clock is running; null = not started or paused
  const [started, setStarted] = useState(false);
  const [loser, setLoser] = useState<ChessSide | null>(null);
  const [moves, setMoves] = useState(0);
  const [faceToFace, setFaceToFace] = useState(false); // Black's side upside down for the player across the table
  const lastTick = useRef<number>(0);

  const reset = () => {
    setTimes({ white: baseMs, black: baseMs });
    setTurn(null);
    setStarted(false);
    setLoser(null);
    setMoves(0);
  };

  // A different time control starts a fresh game.
  useEffect(reset, [baseMs, incrementMs]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!turn) return;
    lastTick.current = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const elapsed = now - lastTick.current;
      lastTick.current = now;
      setTimes((prev) => {
        const left = prev[turn] - elapsed;
        if (left <= 0) {
          setLoser(turn);
          setTurn(null);
          return { ...prev, [turn]: 0 };
        }
        return { ...prev, [turn]: left };
      });
    }, 100);
    return () => clearInterval(id);
  }, [turn]);

  const pressSide = (side: ChessSide) => {
    if (loser) return;
    if (!started) {
      // The first press starts the game: White moves first, so Black's side is not used yet.
      if (side !== 'white') return;
      setStarted(true);
      setTurn('white');
      return;
    }
    if (turn !== side) return; // only the player whose clock is running can end their turn
    setTimes((prev) => ({ ...prev, [side]: prev[side] + incrementMs }));
    setMoves((m) => m + 1);
    setTurn(side === 'white' ? 'black' : 'white');
  };

  const pauseResume = () => {
    if (loser || !started) return;
    if (turn) {
      setTurn(null);
    } else {
      // resume the side that was on the move: the one with the lower move parity
      setTurn(moves % 2 === 0 ? 'white' : 'black');
    }
  };

  const side = (who: ChessSide) => {
    const mine = turn === who;
    const low = times[who] < 10000;
    const lost = loser === who;
    return (
      <button
        type="button"
        onClick={() => pressSide(who)}
        aria-label={`${who === 'white' ? 'White' : 'Black'} clock, ${formatClock(times[who])}${mine ? ', running. Tap to end your move.' : ''}`}
        className={`flex min-h-[170px] flex-1 flex-col items-center justify-center rounded-2xl border-2 border-pop-ink p-4 text-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black ${faceToFace && who === 'black' ? 'rotate-180 ' : ''}${
          lost ? 'bg-pop-coral text-pop-ink' : mine ? 'bg-pop-mint text-pop-ink shadow-toon-sm' : 'bg-surface text-text-primary'
        }`}
      >
        <span className="text-xs font-extrabold uppercase tracking-wider opacity-80">{who === 'white' ? 'White' : 'Black'}</span>
        <span className={`font-display text-5xl font-extrabold tabular-nums sm:text-6xl ${low && !lost ? 'text-red-600' : ''}`}>{formatClock(times[who])}</span>
        <span className="text-[11px] font-semibold opacity-80">
          {lost ? 'Out of time' : !started && who === 'white' ? 'Tap to start' : mine ? 'Tap after your move' : ''}
        </span>
      </button>
    );
  };

  const buttonClass =
    'inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-pop-ink bg-surface px-5 text-sm font-extrabold text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black';

  return (
    <div className="toon rounded-2xl bg-surface p-4 sm:p-6 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        {side('black')}
        {side('white')}
      </div>
      <p role="status" className="text-center text-sm font-bold text-text-primary">
        {loser
          ? `${loser === 'white' ? 'White' : 'Black'} ran out of time. ${loser === 'white' ? 'Black' : 'White'} wins on time.`
          : !started
            ? 'White taps their side to start the clock.'
            : turn
              ? `${turn === 'white' ? 'White' : 'Black'} to move`
              : 'Paused'}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={pauseResume} disabled={!started || Boolean(loser)} className={`${buttonClass} disabled:opacity-50`}>
          {turn ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          {turn ? 'Pause' : 'Resume'}
        </button>
        <button type="button" onClick={reset} className={buttonClass}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          New game
        </button>
        <button type="button" onClick={() => setFaceToFace((v) => !v)} aria-pressed={faceToFace} className={`${buttonClass} ${faceToFace ? 'bg-pop-sun' : ''}`}>
          <RotateCcw className="h-4 w-4 rotate-90" aria-hidden="true" />
          Face to face
        </button>
      </div>
      <p className="text-center text-xs font-semibold text-text-muted">
        {Math.round(baseMs / 60000)} min{incrementMs > 0 ? ` + ${Math.round(incrementMs / 1000)}s per move` : ' no increment'} · moves played: {moves}
      </p>
    </div>
  );
}


// ============================================================
// 6. JWT DECODER VIEWER
// ============================================================
export function JWTViewer({ data }: { data: any }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copy = (val: any, key: string) => {
    navigator.clipboard?.writeText(typeof val === 'object' ? JSON.stringify(val, null, 2) : String(val));
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Expiration Status Strip */}
      <div className={`p-3 rounded-lg border flex items-center justify-between text-xs font-mono ${
        data.isExpired 
          ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300' 
          : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
      }`}>
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${data.isExpired ? 'bg-rose-500' : 'bg-emerald-500'}`} />
          <span className="font-bold uppercase tracking-wider">
            Token Status: {data.isExpired ? 'EXPIRED' : 'ACTIVE / VALID'}
          </span>
        </div>
        <span>Algorithm: {data.algorithm || 'HS256'}</span>
      </div>

      {/* Header Card */}
      <div className="rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] overflow-hidden shadow-xs">
        <div className="px-4 py-2 bg-[#F8F9FA] dark:bg-[#1C2029] border-b border-[#E2E5EB] dark:border-[#2B3242] flex items-center justify-between">
          <span className="text-xs font-bold font-mono uppercase tracking-wider text-purple-600 dark:text-purple-400">
            1. Decoded Header
          </span>
          <button
            onClick={() => copy(data.header, 'header')}
            className="text-[11px] text-[#6B7280] hover:text-[#111827] flex items-center gap-1"
          >
            {copiedKey === 'header' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span>Copy</span>
          </button>
        </div>
        <pre className="p-3 text-xs font-mono text-[#111827] dark:text-zinc-200 overflow-x-auto leading-relaxed">
          {JSON.stringify(data.header, null, 2)}
        </pre>
      </div>

      {/* Payload Card */}
      <div className="rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] overflow-hidden shadow-xs">
        <div className="px-4 py-2 bg-[#F8F9FA] dark:bg-[#1C2029] border-b border-[#E2E5EB] dark:border-[#2B3242] flex items-center justify-between">
          <span className="text-xs font-bold font-mono uppercase tracking-wider text-[#0F62FE]">
            2. Decoded Payload (Claims &amp; Timestamps)
          </span>
          <button
            onClick={() => copy(data.payload, 'payload')}
            className="text-[11px] text-[#6B7280] hover:text-[#111827] flex items-center gap-1"
          >
            {copiedKey === 'payload' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span>Copy</span>
          </button>
        </div>
        <pre className="p-3 text-xs font-mono text-[#111827] dark:text-zinc-200 overflow-x-auto leading-relaxed">
          {JSON.stringify(data.payload, null, 2)}
        </pre>
      </div>
    </div>
  );
}

// ============================================================
// 7. WCAG COLOR CONTRAST VIEWER
// ============================================================
export function ContrastViewer({ data }: { data: any }) {
  return (
    <div className="space-y-4">
      {/* Ratio Card */}
      <div className="p-6 rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] shadow-sm text-center space-y-2">
        <span className="text-xs font-mono uppercase tracking-wider text-[#6B7280]">Calculated Contrast Ratio</span>
        <div className="text-4xl sm:text-5xl font-extrabold font-mono text-[#0F62FE] tracking-tight">
          {data.ratioString}
        </div>
        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase font-mono ${
          data.rating === 'AAA' ? 'bg-emerald-100 text-emerald-800' : data.rating === 'AA' ? 'bg-blue-100 text-blue-800' : 'bg-rose-100 text-rose-800'
        }`}>
          WCAG Level: {data.rating}
        </span>
      </div>

      {/* Compliance Matrix */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029]">
          <span className="font-semibold block mb-1">Normal Text (Body)</span>
          <div className="space-y-1 font-mono text-[11px]">
            <div className="flex justify-between">
              <span>AA (&ge; 4.5:1)</span>
              <span className={data.normalTextAA ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                {data.normalTextAA ? 'PASS ✓' : 'FAIL ✗'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>AAA (&ge; 7.0:1)</span>
              <span className={data.normalTextAAA ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                {data.normalTextAAA ? 'PASS ✓' : 'FAIL ✗'}
              </span>
            </div>
          </div>
        </div>

        <div className="p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029]">
          <span className="font-semibold block mb-1">Large Text &amp; UI</span>
          <div className="space-y-1 font-mono text-[11px]">
            <div className="flex justify-between">
              <span>Large AA (&ge; 3.0:1)</span>
              <span className={data.largeTextAA ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                {data.largeTextAA ? 'PASS ✓' : 'FAIL ✗'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>UI Components (&ge; 3:1)</span>
              <span className={data.uiComponentAA ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                {data.uiComponentAA ? 'PASS ✓' : 'FAIL ✗'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 8. ASPECT RATIO VIEWER
// ============================================================
export function AspectRatioViewer({ data }: { data: any }) {
  return (
    <div className="space-y-4">
      <div className="p-6 rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] shadow-sm text-center space-y-2">
        <span className="text-xs font-mono uppercase tracking-wider text-[#6B7280]">Simplified Aspect Ratio</span>
        <div className="text-4xl font-extrabold font-mono text-[#0F62FE] tracking-tight">
          {data.ratioString}
        </div>
        <p className="text-xs text-[#4B5563] dark:text-zinc-300 font-medium">{data.commonName}</p>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-xs font-mono text-center">
        <div className="p-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029]">
          <span className="text-[10px] text-[#6B7280] block">Width</span>
          <span className="font-bold text-[#111827] dark:text-white">{data.width}px</span>
        </div>
        <div className="p-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029]">
          <span className="text-[10px] text-[#6B7280] block">Height</span>
          <span className="font-bold text-[#111827] dark:text-white">{data.height}px</span>
        </div>
        <div className="p-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029]">
          <span className="text-[10px] text-[#6B7280] block">Decimal Multiplier</span>
          <span className="font-bold text-[#0F62FE]">{data.decimal}</span>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 9. EMAIL SIGNATURE VIEWER
// ============================================================
export function EmailSignatureViewer({ data }: { data: any }) {
  const [copied, setCopied] = useState(false);

  const handleCopyHTML = () => {
    if (data.htmlSignature) {
      navigator.clipboard?.writeText(data.htmlSignature);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-[#E2E5EB] dark:border-[#2B3242]">
        <span className="text-xs font-bold font-mono uppercase tracking-wider text-[#111827] dark:text-white">
          Rendered HTML Email Signature
        </span>
        <button
          onClick={handleCopyHTML}
          className="py-1.5 px-3 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'HTML Copied!' : 'Copy HTML'}</span>
        </button>
      </div>

      <div className="p-6 rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] shadow-sm">
        <div dangerouslySetInnerHTML={{ __html: safeHtml(data.htmlSignature) }} />
      </div>
    </div>
  );
}

// ============================================================
// 10. PDF MERGER VIEWER
// ============================================================
export function PDFMergerViewer({ data }: { data: any }) {
  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = data.dataUrl;
    a.download = data.fileName || 'merged-document.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const formattedSize = data.totalSizeBytes 
    ? data.totalSizeBytes > 1024 * 1024 
      ? `${(data.totalSizeBytes / (1024 * 1024)).toFixed(2)} MB`
      : `${(data.totalSizeBytes / 1024).toFixed(1)} KB`
    : 'Ready';

  return (
    <div className="space-y-4">
      {/* Metrics Banner */}
      <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
            ✓
          </div>
          <div>
            <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
              PDFs Successfully Merged in RAM
            </h4>
            <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
              {data.totalDocuments} Documents &bull; {data.totalPageCount} Pages &bull; {formattedSize} &bull; 0 Bytes Uploaded
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownload}
            className="py-1.5 px-3.5 rounded-lg bg-[#0F62FE] hover:bg-[#0043CE] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </button>
          <a
            href={data.dataUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="py-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#2B3242] bg-white dark:bg-[#13161C] hover:border-[#0F62FE] text-xs font-semibold text-[#111827] dark:text-white flex items-center gap-1 transition-colors"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Open</span>
          </a>
        </div>
      </div>

      {/* Embedded Live PDF Canvas Preview */}
      <div className="rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] overflow-hidden bg-gray-100 dark:bg-[#13161C] shadow-sm">
        <div className="px-4 py-2 bg-white dark:bg-[#181C24] border-b border-[#E2E5EB] dark:border-[#2B3242] flex items-center justify-between text-xs font-mono text-[#6B7280]">
          <span>Document: {data.fileName}</span>
          <span>{data.totalPageCount} total pages</span>
        </div>
        <iframe
          src={data.dataUrl}
          className="w-full h-[460px] border-0"
          title="Merged PDF Document"
        />
      </div>
    </div>
  );
}

// ============================================================
// 11. MARKDOWN VIEWER
// ============================================================
export function MarkdownViewer({ data }: { data: MarkdownResult }) {
  const [tab, setTab] = useState<'preview' | 'html'>('preview');
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(data.html);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Header Stat Strip */}
      <div className="p-3 bg-white dark:bg-[#13161C] rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-4 text-xs font-mono text-[#4B5563] dark:text-[#9CA3AF]">
          <span><strong>{data.wordCount}</strong> words</span>
          <span>&bull;</span>
          <span><strong>{data.headingCount}</strong> headings</span>
          <span>&bull;</span>
          <span><strong>{data.paragraphCount}</strong> paragraphs</span>
          <span>&bull;</span>
          <span><strong>{data.linkCount}</strong> links</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 rounded-lg bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono">
            <button
              onClick={() => setTab('preview')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                tab === 'preview' 
                  ? 'bg-white dark:bg-[#13161C] text-[#0F62FE] font-bold shadow-xs' 
                  : 'text-[#6B7280]'
              }`}
            >
              <Eye className="w-3 h-3 inline mr-1" />
              Preview
            </button>
            <button
              onClick={() => setTab('html')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                tab === 'html' 
                  ? 'bg-white dark:bg-[#13161C] text-[#0F62FE] font-bold shadow-xs' 
                  : 'text-[#6B7280]'
              }`}
            >
              <Code className="w-3 h-3 inline mr-1" />
              HTML
            </button>
          </div>

          <button
            onClick={handleCopy}
            className="py-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#2B3242] bg-white dark:bg-[#13161C] hover:border-[#0F62FE] text-xs font-semibold text-[#111827] dark:text-white flex items-center gap-1"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy HTML'}</span>
          </button>
        </div>
      </div>

      {/* Main Canvas */}
      <div className="rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] p-6 shadow-sm overflow-hidden min-h-[300px]">
        {tab === 'preview' ? (
          <div 
            className="prose dark:prose-invert max-w-none text-xs leading-relaxed"
            dangerouslySetInnerHTML={{ __html: safeHtml(data.html) }}
          />
        ) : (
          <pre className="p-4 bg-[#F8F9FA] dark:bg-[#1C2029] rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] font-mono text-xs text-[#111827] dark:text-[#F8FAFC] overflow-x-auto whitespace-pre-wrap select-text">
            {data.html}
          </pre>
        )}
      </div>
    </div>
  );
}

// ============================================================
// 12. REGEX VIEWER
// ============================================================
export function RegexViewer({ data }: { data: RegexTestResult }) {
  const [copied, setCopied] = useState(false);

  const handleCopyMatches = () => {
    const list = data.matches.map(m => m.fullMatch).join('\n');
    navigator.clipboard?.writeText(list);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Pattern Status Bar */}
      <div className="p-4 bg-white dark:bg-[#13161C] rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-xs font-mono font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>PATTERN VALID</span>
          </div>
          <span className="text-xs font-mono font-bold text-[#111827] dark:text-white">
            /{data.pattern}/{data.flags}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-[#0F62FE] bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 rounded border border-blue-200 dark:border-blue-800 font-bold">
            {data.matchCount} {data.matchCount === 1 ? 'match' : 'matches'} found
          </span>
          {data.matchCount > 0 && (
            <button
              onClick={handleCopyMatches}
              className="py-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#2B3242] bg-white dark:bg-[#13161C] hover:border-[#0F62FE] text-xs font-semibold text-[#111827] dark:text-white flex items-center gap-1"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy Matches'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Visual Match Highlighter */}
      <div className="rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] p-4 shadow-sm space-y-2">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#6B7280] block">
          Highlighted Match Corpus
        </span>
        <div className="p-4 bg-[#F8F9FA] dark:bg-[#1C2029] rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] font-mono text-xs leading-relaxed overflow-x-auto">
          {data.highlightedSegments.map((seg, idx) => (
            seg.isMatch ? (
              <span
                key={idx}
                className="bg-amber-200 dark:bg-amber-900/60 text-amber-950 dark:text-amber-100 font-bold px-1 rounded mx-0.5 border border-amber-300 dark:border-amber-700"
                title={`Match #${seg.matchIndex}`}
              >
                {seg.text}
              </span>
            ) : (
              <span key={idx} className="text-[#374151] dark:text-[#D1D5DB]">{seg.text}</span>
            )
          ))}
        </div>
      </div>

      {/* Matches List / Capture Groups Table */}
      {data.matchCount > 0 && (
        <div className="rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] overflow-hidden shadow-sm">
          <div className="px-4 py-2.5 border-b border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] flex items-center justify-between text-xs font-mono font-bold">
            <span>Match List & Capture Groups</span>
            <span className="text-[#6B7280] font-normal">{data.explanation.flagsDescription}</span>
          </div>
          <div className="divide-y divide-[#E2E5EB] dark:divide-[#2B3242] max-h-60 overflow-y-auto">
            {data.matches.map((m, idx) => (
              <div key={idx} className="p-3 text-xs font-mono flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#EDF5FF] dark:bg-[#182238] text-[#0F62FE] flex items-center justify-center font-bold text-[10px]">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-[#111827] dark:text-white truncate max-w-xs">{m.fullMatch}</span>
                </div>
                <div className="text-[11px] text-[#6B7280]">
                  <span>Index: {m.index}</span> &bull; <span>Len: {m.length}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// 13. TIMESTAMP VIEWER
// ============================================================
export function TimestampViewer({ data }: { data: TimestampResult }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyVal = (val: string, key: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const formats = [
    { label: 'Local Time', value: data.localString, key: 'local' },
    { label: 'UTC / GMT Time', value: data.utcString, key: 'utc' },
    { label: 'ISO-8601 (Standard)', value: data.iso8601, key: 'iso' },
    { label: 'Unix Seconds (Epoch)', value: data.unixSeconds.toString(), key: 'sec' },
    { label: 'Unix Milliseconds', value: data.unixMilliseconds.toString(), key: 'ms' },
    { label: 'Relative Time', value: data.relativeTime, key: 'rel' },
    { label: 'Day of Week', value: `${data.dayOfWeek} (Day ${data.dayOfYear} of year)`, key: 'day' },
    { label: 'System Timezone', value: data.timezone, key: 'tz' }
  ];

  return (
    <div className="space-y-4">
      {/* Featured Primary Card */}
      <div className="p-5 bg-white dark:bg-[#13161C] rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] shadow-sm flex items-center justify-between flex-wrap gap-3">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#6B7280] block">
            Target Moment in Time
          </span>
          <span className="text-lg font-mono font-extrabold text-[#111827] dark:text-white block mt-0.5">
            {data.localString}
          </span>
          <span className="text-xs font-mono text-[#0F62FE] font-bold block mt-1">
            {data.relativeTime} &bull; {data.dayOfWeek}
          </span>
        </div>

        <div className="text-right">
          <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded border border-emerald-200 dark:border-emerald-800">
            {data.isLeapYear ? 'Leap Year' : 'Regular Year'}
          </span>
        </div>
      </div>

      {/* Complete Format Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {formats.map((fmt) => (
          <div
            key={fmt.key}
            className="p-3.5 rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] flex items-center justify-between group hover:border-[#0F62FE] transition-colors"
          >
            <div className="min-w-0 pr-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#6B7280] block">
                {fmt.label}
              </span>
              <span className="text-xs font-mono font-bold text-[#111827] dark:text-white block truncate mt-0.5">
                {fmt.value}
              </span>
            </div>
            <button
              onClick={() => copyVal(fmt.value, fmt.key)}
              className="p-1.5 rounded-md hover:bg-white dark:hover:bg-[#13161C] border border-transparent hover:border-[#E2E5EB] dark:hover:border-[#2B3242] text-[#6B7280] hover:text-[#0F62FE] shrink-0"
              title="Copy value"
            >
              {copiedKey === fmt.key ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// 14. DISCOUNT & TIP CALCULATOR VIEWER
// ============================================================
export function DiscountTipViewer({ data }: { data: DiscountTipResult }) {
  const [copied, setCopied] = useState(false);

  const handleCopySummary = () => {
    const summary = `Bill Summary:\nOriginal Price: ${data.originalPriceFormatted}\nDiscount (${data.discountPercent}%): -${data.discountAmountFormatted}\nTax (${data.taxPercent}%): +${data.taxAmountFormatted}\nTip (${data.tipPercent}%): +${data.tipAmountFormatted}\nGrand Total: ${data.totalBillFormatted}\nPer Person (${data.splitCount} people): ${data.perPersonBillFormatted}`;
    navigator.clipboard?.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Executive Financial Hero Banner */}
      <div className="p-5 bg-white dark:bg-[#13161C] rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] shadow-sm flex items-center justify-between flex-wrap gap-4">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#6B7280] block">
            Final Total Due
          </span>
          <span className="text-2xl font-mono font-black text-[#111827] dark:text-white block mt-0.5">
            {data.totalBillFormatted}
          </span>
          {data.splitCount > 1 && (
            <span className="text-xs font-mono font-bold text-[#0F62FE] block mt-1">
              {data.perPersonBillFormatted} per person ({data.splitCount} people)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {data.discountAmount > 0 && (
            <div className="text-right px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
              <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-bold block">
                SAVINGS
              </span>
              <span className="text-sm font-mono font-black text-emerald-800 dark:text-emerald-300">
                -{data.discountAmountFormatted} ({data.savingsPercentage})
              </span>
            </div>
          )}
          <button
            onClick={handleCopySummary}
            className="py-2 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#2B3242] bg-white dark:bg-[#13161C] hover:border-[#0F62FE] text-xs font-semibold text-[#111827] dark:text-white flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Summary'}</span>
          </button>
        </div>
      </div>

      {/* Itemized Commercial Receipt Table */}
      <div className="rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] overflow-hidden shadow-sm">
        <div className="px-4 py-2.5 bg-[#F8F9FA] dark:bg-[#1C2029] border-b border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono font-bold text-[#111827] dark:text-white uppercase tracking-wider">
          Itemized Financial Breakdown
        </div>
        <div className="p-4 space-y-2.5 text-xs font-mono">
          <div className="flex justify-between py-1 text-[#4B5563] dark:text-[#9CA3AF]">
            <span>Original Price</span>
            <span className="font-bold text-[#111827] dark:text-white">{data.originalPriceFormatted}</span>
          </div>
          {data.discountPercent > 0 && (
            <div className="flex justify-between py-1 text-emerald-700 dark:text-emerald-400 font-bold">
              <span>Discount ({data.discountPercent}%)</span>
              <span>-{data.discountAmountFormatted}</span>
            </div>
          )}
          <div className="flex justify-between py-1 text-[#4B5563] dark:text-[#9CA3AF] border-t border-dashed border-[#E2E5EB] dark:border-[#2B3242] pt-2">
            <span>Subtotal After Discount</span>
            <span className="font-bold text-[#111827] dark:text-white">{data.priceAfterDiscountFormatted}</span>
          </div>
          <div className="flex justify-between py-1 text-[#4B5563] dark:text-[#9CA3AF]">
            <span>Sales Tax ({data.taxPercent}%)</span>
            <span className="font-bold text-[#111827] dark:text-white">+{data.taxAmountFormatted}</span>
          </div>
          <div className="flex justify-between py-1 text-[#4B5563] dark:text-[#9CA3AF]">
            <span>Tip / Gratuity ({data.tipPercent}%)</span>
            <span className="font-bold text-[#111827] dark:text-white">+{data.tipAmountFormatted}</span>
          </div>
          <div className="flex justify-between py-2 border-t-2 border-[#111827] dark:border-white text-sm font-black text-[#111827] dark:text-white">
            <span>Grand Total</span>
            <span>{data.totalBillFormatted}</span>
          </div>
          {data.splitCount > 1 && (
            <div className="flex justify-between py-1.5 bg-[#F0F5FF] dark:bg-[#182238] px-3 rounded-lg text-xs font-bold text-[#0F62FE]">
              <span>Split Amount ({data.splitCount} people)</span>
              <span>{data.perPersonBillFormatted} each</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 15. DATA CONVERTER & STORAGE VIEWER
// ============================================================
export function DataConverterViewer({ data }: { data: any }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const text = typeof data === 'object' ? JSON.stringify(data, null, 2) : String(data);
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // If storage units result
  if (data?.binaryUnits && data?.decimalUnits) {
    const res = data as StorageUnitsResult;
    return (
      <div className="space-y-4">
        <div className="p-4 bg-white dark:bg-[#13161C] rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#6B7280] block">
              Base Size in Bytes
            </span>
            <span className="text-xl font-mono font-black text-[#111827] dark:text-white block mt-0.5">
              {res.inputBytes.toLocaleString()} Bytes ({res.bits.toLocaleString()} bits)
            </span>
          </div>
          <button
            onClick={handleCopy}
            className="py-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#2B3242] bg-white dark:bg-[#13161C] hover:border-[#0F62FE] text-xs font-semibold text-[#111827] dark:text-white flex items-center gap-1"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        {/* Binary vs Decimal Table */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] overflow-hidden shadow-sm">
            <div className="px-4 py-2 bg-[#F8F9FA] dark:bg-[#1C2029] border-b border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono font-bold text-[#111827] dark:text-white">
              Binary Standard (Base-2 / 1024)
            </div>
            <div className="divide-y divide-[#E2E5EB] dark:divide-[#2B3242] p-2">
              {res.binaryUnits.map((u) => (
                <div key={u.unit} className="py-1.5 px-2 flex justify-between text-xs font-mono">
                  <span className="text-[#6B7280]">{u.name}</span>
                  <span className="font-bold text-[#111827] dark:text-white">{u.valueFormatted}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] overflow-hidden shadow-sm">
            <div className="px-4 py-2 bg-[#F8F9FA] dark:bg-[#1C2029] border-b border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono font-bold text-[#111827] dark:text-white">
              Decimal Standard (Base-10 / 1000)
            </div>
            <div className="divide-y divide-[#E2E5EB] dark:divide-[#2B3242] p-2">
              {res.decimalUnits.map((u) => (
                <div key={u.unit} className="py-1.5 px-2 flex justify-between text-xs font-mono">
                  <span className="text-[#6B7280]">{u.name}</span>
                  <span className="font-bold text-[#111827] dark:text-white">{u.valueFormatted}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Generic syntax-highlighted code viewer (YAML, JSON, text)
  const displayText = data?.yaml || data?.json || (typeof data === 'object' ? JSON.stringify(data, null, 2) : String(data));

  return (
    <div className="space-y-3">
      <div className="p-3 bg-white dark:bg-[#13161C] rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] flex items-center justify-between text-xs font-mono">
        <span className="font-bold text-[#111827] dark:text-white">
          {data?.yaml ? 'Formatted YAML Output' : data?.json ? 'Formatted JSON Output' : 'Computed Result'}
        </span>
        <button
          onClick={handleCopy}
          className="py-1 px-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#2B3242] bg-white dark:bg-[#13161C] hover:border-[#0F62FE] font-semibold text-[#111827] dark:text-white flex items-center gap-1"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>

      <pre className="p-4 bg-[#F8F9FA] dark:bg-[#1C2029] rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] font-mono text-xs text-[#111827] dark:text-[#F8FAFC] overflow-x-auto leading-relaxed select-text max-h-[500px]">
        {displayText}
      </pre>
    </div>
  );
}

// ============================================================
// 16. COUNTDOWN TIMER WITH ALARM PRESETS VIEWER
// ============================================================
export function CountdownTimerViewer({ data }: { data: CountdownTimerData | any }) {
  const norm = Array.isArray(data) && data.length > 0 ? data[0] : (data || {});
  const initialSeconds = Number(norm?.durationSeconds) || (Number(norm?.durationMinutes) ? Number(norm.durationMinutes) * 60 : 300);
  const [totalSeconds, setTotalSeconds] = useState(initialSeconds);
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [alarmSound, setAlarmSound] = useState(norm?.alarmSound || 'chime');
  const [autoLoop, setAutoLoop] = useState(Boolean(norm?.autoLoop));
  const [isCompleted, setIsCompleted] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);

  // Sync state if new duration props arrive
  useEffect(() => {
    const updatedSecs = Number(norm?.durationSeconds) || (Number(norm?.durationMinutes) ? Number(norm.durationMinutes) * 60 : 0);
    if (updatedSecs > 0) {
      setTotalSeconds(updatedSecs);
      setSecondsLeft(updatedSecs);
      setIsCompleted(false);
    }
  }, [norm?.durationSeconds, norm?.durationMinutes]);

  // Play synthesized Web Audio alarm tone (Zero external assets required)
  const playAlarmTone = (soundType: string) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (soundType === 'beep') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(880, now);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (soundType === 'marimba') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
        osc.start(now);
        osc.stop(now + 0.7);
      } else if (soundType === 'pulse') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.linearRampToValueAtTime(900, now + 0.2);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } else {
        // Harmonic Chime (C5 -> E5)
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.2);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        osc.start(now);
        osc.stop(now + 1.2);
      }
    } catch (e) {}
  };

  // Live countdown timer loop
  useEffect(() => {
    let interval: any = null;
    if (isRunning && secondsLeft > 0) {
      interval = setInterval(() => {
        setSecondsLeft((prev: number) => {
          if (prev <= 1) {
            playAlarmTone(alarmSound);
            setIsCompleted(true);
            setCompletedCount(c => c + 1);
            if (autoLoop) {
              return totalSeconds;
            } else {
              setIsRunning(false);
              return 0;
            }
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning, secondsLeft, alarmSound, autoLoop, totalSeconds]);

  // Tab Title synchronization
  useEffect(() => {
    if (isRunning) {
      const h = Math.floor(secondsLeft / 3600);
      const m = Math.floor((secondsLeft % 3600) / 60);
      const s = secondsLeft % 60;
      const timeStr = h > 0 
        ? `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
        : `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
      document.title = `(${timeStr}) Countdown Timer — Banao Buzz`;
    } else {
      document.title = `Banao Buzz — ${TOTAL_READY_TOOLS_COUNT} Free Enterprise Browser Tools & Utilities`;
    }
    return () => {
      document.title = `Banao Buzz — ${TOTAL_READY_TOOLS_COUNT} Free Enterprise Browser Tools & Utilities`;
    };
  }, [isRunning, secondsLeft]);

  // Time format calculations
  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) {
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsCompleted(false);
    setSecondsLeft(totalSeconds);
  };

  const adjustTime = (deltaSecs: number) => {
    setSecondsLeft(prev => Math.max(0, prev + deltaSecs));
    setTotalSeconds(prev => Math.max(1, prev + deltaSecs));
    setIsCompleted(false);
  };

  const setPreset = (mins: number) => {
    const secs = mins * 60;
    setTotalSeconds(secs);
    setSecondsLeft(secs);
    setIsCompleted(false);
  };

  const radius = 88;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = totalSeconds > 0 ? Math.min(1, Math.max(0, secondsLeft / totalSeconds)) : 0;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <div className="space-y-6">
      {/* Main Radial Clock Card */}
      <div className="p-8 rounded-2xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] shadow-sm flex flex-col items-center justify-center text-center space-y-6">
        {/* Top Status & Alarm Header */}
        <div className="flex items-center gap-3">
          <span className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold uppercase tracking-wider border ${
            isCompleted 
              ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
              : isRunning 
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
              : 'bg-blue-50 text-[#0F62FE] border-blue-200'
          }`}>
            {isCompleted ? "TIME'S UP! ALARM SOUNDING" : isRunning ? 'COUNTDOWN RUNNING' : 'TIMER PAUSED / READY'}
          </span>

          <button
            type="button"
            onClick={() => playAlarmTone(alarmSound)}
            className="flex items-center gap-1 text-xs font-mono text-[#0F62FE] hover:underline"
          >
            <Bell className="w-3.5 h-3.5" />
            <span className="capitalize">{alarmSound} Alert</span>
          </button>
        </div>

        {/* Circular SVG Gauge & Giant Clock */}
        <div className="relative w-56 h-56 flex items-center justify-center my-2">
          <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 200 200">
            {/* Background Track */}
            <circle
              cx="100"
              cy="100"
              r={radius}
              stroke="currentColor"
              strokeWidth="8"
              fill="transparent"
              className="text-[#E2E5EB] dark:text-[#272A30]"
            />
            {/* Progress Stroke */}
            <circle
              cx="100"
              cy="100"
              r={radius}
              stroke="currentColor"
              strokeWidth="8"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className={`transition-[stroke-dashoffset,color] duration-500 ${
                isCompleted 
                  ? 'text-rose-600 animate-pulse' 
                  : progressRatio < 0.15 
                  ? 'text-amber-500' 
                  : 'text-[#0F62FE]'
              }`}
            />
          </svg>

          {/* Central Time Typography */}
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-1">
            <span className="text-4xl sm:text-5xl font-extrabold font-mono tracking-tight text-[#111827] dark:text-white tabular-nums">
              {formatTime(secondsLeft)}
            </span>
            <span className="text-[11px] font-mono text-[#6B7280]">
              of {formatTime(totalSeconds)} target
            </span>
          </div>
        </div>

        {/* Live +/- Bump Controls */}
        <div className="flex items-center gap-2 flex-wrap justify-center">
          <button
            onClick={() => adjustTime(-60)}
            disabled={secondsLeft <= 60}
            className="py-1.5 px-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono font-bold text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0F62FE] disabled:opacity-30"
          >
            -1m
          </button>
          <button
            onClick={() => adjustTime(30)}
            className="py-1.5 px-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono font-bold text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0F62FE]"
          >
            +30s
          </button>
          <button
            onClick={() => adjustTime(60)}
            className="py-1.5 px-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono font-bold text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0F62FE]"
          >
            +1m
          </button>
          <button
            onClick={() => adjustTime(300)}
            className="py-1.5 px-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-xs font-mono font-bold text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0F62FE]"
          >
            +5m
          </button>
        </div>

        {/* Main Action Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={() => {
              if (secondsLeft === 0) setSecondsLeft(totalSeconds);
              setIsRunning(!isRunning);
              setIsCompleted(false);
            }}
            className={`h-12 px-8 rounded-xl text-white text-xs font-mono uppercase tracking-wider font-bold flex items-center gap-2 shadow-enterprise active:scale-[0.98] transition-[color,background-color,border-color,box-shadow,transform] cursor-pointer ${
              isRunning ? 'bg-amber-600 hover:bg-amber-700' : 'bg-[#0F62FE] hover:bg-[#0043CE]'
            }`}
          >
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
            <span>{isRunning ? 'Pause Countdown' : secondsLeft === 0 ? 'Restart Timer' : 'Start Countdown'}</span>
          </button>

          <button
            onClick={handleReset}
            className="h-12 px-5 rounded-xl bg-white dark:bg-[#1C2029] hover:bg-[#F8F9FA] dark:hover:bg-[#252B37] text-[#4B5563] dark:text-zinc-300 border border-[#CBD5E1] dark:border-[#2B3242] text-xs font-mono font-bold flex items-center gap-1.5 active:scale-[0.98] transition-[color,background-color,border-color,box-shadow,transform] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>
        </div>

        {/* Preset Duration Selector Bar */}
        <div className="pt-4 border-t border-[#E2E5EB] dark:border-[#2B3242] w-full space-y-2">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#6B7280] block text-left">
            Select Preset Duration:
          </span>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[1, 3, 5, 10, 15, 25, 30, 45, 60].map(mins => (
              <button
                key={mins}
                onClick={() => setPreset(mins)}
                className={`py-1.5 px-2 rounded-lg border text-xs font-mono font-bold transition-colors ${
                  totalSeconds === mins * 60
                    ? 'border-[#0F62FE] bg-[#EDF5FF] dark:bg-[#182238] text-[#0F62FE]'
                    : 'border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0F62FE]'
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Metas: Alarm Selector & Repeat Toggle */}
        <div className="pt-4 border-t border-[#E2E5EB] dark:border-[#2B3242] w-full flex items-center justify-between flex-wrap gap-4 text-xs font-mono text-[#6B7280]">
          <div className="flex items-center gap-2">
            <Bell className="w-3.5 h-3.5 text-[#0F62FE]" />
            <span>Alarm:</span>
            <select
              value={alarmSound}
              onChange={(e) => {
                setAlarmSound(e.target.value);
                playAlarmTone(e.target.value);
              }}
              className="py-1 px-2 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#1C2029] text-xs font-mono text-[#111827] dark:text-white"
            >
              <option value="chime">Harmonic Chime</option>
              <option value="beep">Digital Beep</option>
              <option value="marimba">Soft Marimba</option>
              <option value="pulse">Urgent Pulse</option>
            </select>
          </div>

          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={autoLoop}
              onChange={(e) => setAutoLoop(e.target.checked)}
              className="rounded border-[#CBD5E1] text-[#0F62FE] focus:ring-[#0F62FE] w-3.5 h-3.5"
            />
            <span className="text-[11px] font-semibold text-[#111827] dark:text-white">Repeat when finished</span>
          </label>

          <div>
            <span>Completed: </span>
            <span className="font-bold text-[#111827] dark:text-white">{completedCount}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// UNIVERSAL HUMAN RESULT VIEWER (Zero Raw JSON by default)
// ============================================================
export function UniversalHumanResultViewer({ 
  tool, 
  output 
}: { 
  tool: any; 
  output: any; 
}) {
  const [copied, setCopied] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);

  // Normalize array outputs (e.g. if an engine wrapped in array or returned array of objects)
  const data = Array.isArray(output) && output.length > 0 && typeof output[0] === 'object' && output[0] !== null
    ? output[0]
    : Array.isArray(output) && output.length === 1
    ? output[0]
    : output;
  const slug = tool?.slug || '';

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadText = (content: string, filename = `${slug}-result.txt`) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // 1. Specialized Viewers First (Exact Slug or Data Contract Match - Zero Substring Routing)
  const s = slug;
  if (s === 'countdown-timer-with-alarm-presets' || s === 'countdown-timer') {
    return <CountdownTimerViewer data={data} />;
  }
  if ((s === 'pomodoro-focus-timer' || s === 'pomodoro-timer') && data?.workDurationSeconds) {
    return <PomodoroTimerViewer data={data} />;
  }
  if ((s === 'youtube-thumbnail-downloader' || s === 'youtube-thumbnail') && data?.thumbnails) {
    return <YouTubeThumbnailViewer data={data} />;
  }
  if ((s === 'color-palette-generator' || s === 'color-palette') && data?.hex && data?.analogous) {
    return <ColorPaletteViewer data={data} />;
  }
  if ((s === 'gst-vat-invoice-generator' || s === 'payment-receipt-generator-with-paid-stamp' || s === 'pay-stub-generator') && data?.items && data?.seller) {
    return <InvoiceViewer data={data} />;
  }
  if ((s === 'qr-code-generator' || s === 'qr-code-barcode-studio') && data?.dataUrl) {
    return <QRCodeViewer data={data} />;
  }
  if (s === 'jwt-decoder' && (data?.header || data?.payload)) {
    return <JWTViewer data={data} />;
  }
  if ((s === 'wcag-aa-aaa-color-contrast-checker' || s === 'contrast-ratio-wcag-accessibility-checker') && data?.ratioString) {
    return <ContrastViewer data={data} />;
  }
  if ((s === 'aspect-ratio-letterbox-pillarbox-calculator' || s === 'aspect-ratio-calculator-social-video-presets') && data?.ratioString && data?.gcd) {
    return <AspectRatioViewer data={data} />;
  }
  if (s === 'html-email-signature-generator' && data?.htmlSignature) {
    return <EmailSignatureViewer data={data} />;
  }
  if (s === 'pdf-merger' && data?.dataUrl) {
    return <PDFMergerViewer data={data} />;
  }
  if (s === 'markdown-to-html-previewer' && data?.html) {
    return <MarkdownViewer data={data} />;
  }
  if (s === 'javascript-regex-tester-match-highlighter' && data?.matches) {
    return <RegexViewer data={data} />;
  }
  if (s === 'unix-timestamp-converter' && data?.iso8601) {
    return <TimestampViewer data={data} />;
  }
  if ((s === 'discount-sale-price-calculator' || s === 'tip-bill-splitter-calculator') && data?.totalBillFormatted) {
    return <DiscountTipViewer data={data} />;
  }
  if (data?.yaml || data?.binaryUnits) {
    return <DataConverterViewer data={data} />;
  }

  // 2. Primary Generated Key / Password / Hash / UUID / Base64 Display
  const primaryKey = data?.password || data?.uuid || data?.hash || data?.base64 || (typeof data === 'string' ? data : null);
  if (primaryKey && typeof primaryKey === 'string') {
    return (
      <div className="space-y-4">
        <div className="p-6 rounded-2xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#6B7280]">
              Generated Output / Security Key
            </span>
            {data?.strength && (
              <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                {data.strength} {data.entropyBits ? `(${data.entropyBits} bits)` : ''}
              </span>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] font-mono text-base font-bold text-[#111827] dark:text-white break-all select-all flex items-center justify-between gap-4">
            <span>{primaryKey}</span>
            <button
              onClick={() => handleCopy(primaryKey)}
              className="py-2 px-4 rounded-xl bg-[#0F62FE] hover:bg-[#0353E9] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 shadow-sm active:scale-95 transition-transform cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>

          {typeof data === 'object' && !Array.isArray(data) && (
            <div className="flex items-center gap-2 flex-wrap pt-1 text-xs font-mono text-[#6B7280]">
              {Object.entries(data)
                .filter(([k]) => !['password', 'uuid', 'hash', 'base64', 'strength', 'entropyBits'].includes(k))
                .map(([k, v]) => (
                  <span key={k} className="px-2 py-0.5 rounded bg-[#F8F9FA] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242]">
                    <strong>{k}:</strong> {String(v)}
                  </span>
                ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3. Formatted Document / Code / Text Result (e.g. Slug, Converted Text, License, NDA, DMCA, SQL, Minified, Gitignore, Compose)
  const documentText = data?.content || data?.converted || data?.slug || data?.formatted || data?.minified || data?.escaped || data?.licenseText || data?.agreementText || data?.noticeText || data?.composeYaml || data?.text || data?.output;
  if (documentText && typeof documentText === 'string') {
    return (
      <div className="space-y-4">
        <div className="p-6 rounded-2xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] shadow-sm space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#6B7280]">
              Computed Result / Formatted Document
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(documentText)}
                className="py-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#2B3242] bg-white dark:bg-[#13161C] hover:border-[#0F62FE] text-xs font-semibold text-[#111827] dark:text-white flex items-center gap-1.5 active:scale-95 transition-transform"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Result'}</span>
              </button>
              <button
                onClick={() => handleDownloadText(documentText)}
                className="py-1.5 px-3 rounded-lg bg-[#0F62FE] text-white text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-transform"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            </div>
          </div>

          <pre className="p-4 bg-[#F8F9FA] dark:bg-[#1C2029] rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] font-mono text-xs text-[#111827] dark:text-[#F8FAFC] overflow-x-auto leading-relaxed select-text whitespace-pre-wrap max-h-[500px]">
            {documentText}
          </pre>

          {typeof data === 'object' && !Array.isArray(data) && (
            <div className="flex items-center gap-2 flex-wrap pt-1 text-[11px] font-mono text-[#6B7280]">
              <span>Characters: {documentText.length}</span>
              <span>&bull;</span>
              <span>Words: {documentText.split(/\s+/).filter(Boolean).length}</span>
              <span>&bull;</span>
              <span>Lines: {documentText.split('\n').length}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. Mathematical & Financial Hero Calculation Card (Mortgage, Margin, Tax, BMI, Distance, Temp, Days)
  if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
    const heroEntries = Object.entries(data).filter(([_, v]) => typeof v === 'string' || typeof v === 'number');
    const primaryHero = heroEntries[0];

    return (
      <div className="space-y-4">
        <div className="p-6 rounded-2xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E5EB] dark:border-[#2B3242]">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#6B7280] block">
                Calculated Outcome
              </span>
              {primaryHero && (
                <span className="text-2xl sm:text-3xl font-mono font-black text-[#111827] dark:text-white block mt-0.5">
                  {String(primaryHero[1])}
                </span>
              )}
            </div>

            <button
              onClick={() => {
                const summary = heroEntries.map(([k, v]) => `${k.replace(/([A-Z])/g, ' $1')}: ${v}`).join('\n');
                handleCopy(summary);
              }}
              className="py-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#2B3242] bg-white dark:bg-[#13161C] hover:border-[#0F62FE] text-xs font-semibold text-[#111827] dark:text-white flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Summary' : 'Copy Summary'}</span>
            </button>
          </div>

          {/* Breakdown Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {heroEntries.map(([k, v]) => (
              <div key={k} className="p-3 rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029]">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B7280] block truncate">
                  {k.replace(/([A-Z])/g, ' $1')}
                </span>
                <span className="text-sm font-bold text-[#111827] dark:text-white font-mono block truncate mt-0.5">
                  {String(v)}
                </span>
              </div>
            ))}
          </div>

          {/* Amortization Table if Present (Loan / Mortgage calculators) */}
          {data?.schedule && Array.isArray(data.schedule) && (
            <div className="rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] overflow-hidden mt-4">
              <div className="px-4 py-2.5 bg-[#F8F9FA] dark:bg-[#1C2029] border-b border-[#E2E5EB] dark:border-[#2B3242] text-xs font-mono font-bold text-[#111827] dark:text-white uppercase tracking-wider">
                Annual Amortization Schedule
              </div>
              <div className="max-h-60 overflow-y-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-[#F8F9FA] dark:bg-[#1C2029] border-b border-[#E2E5EB] dark:border-[#2B3242] text-[10px] text-[#6B7280]">
                    <tr>
                      <th className="p-2.5">Year</th>
                      <th className="p-2.5">Interest Paid</th>
                      <th className="p-2.5">Principal Paid</th>
                      <th className="p-2.5">Remaining Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E5EB] dark:divide-[#2B3242] text-[11px]">
                    {data.schedule.map((row: any) => (
                      <tr key={row.year} className="hover:bg-[#F8F9FA] dark:hover:bg-[#1F242F]">
                        <td className="p-2.5 font-bold">{row.year}</td>
                        <td className="p-2.5 text-rose-600">${row.interestPaid}</td>
                        <td className="p-2.5 text-emerald-600">${row.principalPaid}</td>
                        <td className="p-2.5 font-bold">${row.balance}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5. Fallback for Arrays / Lists (Render clean HTML table or cards - never raw JSON dumps)
  if (Array.isArray(data)) {
    const isObjectList = data.length > 0 && typeof data[0] === 'object' && data[0] !== null;
    const headers = isObjectList ? Object.keys(data[0]) : [];
    const plainTextAll = isObjectList
      ? [
          headers.map(h => h.replace(/([A-Z])/g, ' $1').toUpperCase()).join('\t'),
          ...data.map((row: any) => headers.map(h => String(row[h] ?? '')).join('\t'))
        ].join('\n')
      : data.map(String).join('\n');

    return (
      <div className="space-y-4">
        <div className="p-4 rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#111827] dark:text-white">{data.length} Results Generated</span>
            <button
              onClick={() => handleCopy(plainTextAll)}
              className="py-1 px-2.5 rounded border border-[#CBD5E1] dark:border-[#2B3242] text-xs font-semibold flex items-center gap-1 hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] transition-colors"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy All'}</span>
            </button>
          </div>
          {isObjectList ? (
            <div className="overflow-x-auto rounded-lg border border-[#E2E5EB] dark:border-[#2B3242]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F9FA] dark:bg-[#1C2029] border-b border-[#E2E5EB] dark:border-[#2B3242] text-[11px] font-semibold text-[#6B7280]">
                  <tr>
                    {headers.map(h => (
                      <th key={h} className="p-2.5 capitalize">{h.replace(/([A-Z])/g, ' $1')}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E5EB] dark:divide-[#2B3242] text-[11px]">
                  {data.map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#F8F9FA] dark:hover:bg-[#1F242F]">
                      {headers.map(h => (
                        <td key={h} className="p-2.5">{String(row[h] ?? '')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="divide-y divide-[#E2E5EB] dark:divide-[#2B3242] max-h-72 overflow-y-auto">
              {data.map((item, idx) => (
                <div key={idx} className="py-2 px-1 text-xs flex items-center justify-between">
                  <span className="truncate">{String(item)}</span>
                  <button
                    onClick={() => handleCopy(String(item))}
                    className="p-1 hover:text-[#0F62FE]"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 bg-[#F8F9FA] rounded-xl border border-[#E2E5EB] text-xs font-mono">
      {String(output)}
    </div>
  );
}
