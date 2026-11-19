'use client';

import React, { useState, useEffect } from 'react';
import { 
  Download, Copy, Check, ExternalLink, Image as ImageIcon, 
  Printer, Play, Pause, RotateCcw, Key, QrCode, Table, Sparkles
} from 'lucide-react';
import { YouTubeThumbnailResult, ColorPaletteResult, InvoiceData } from '@banao/tool-engines';

// ============================================================
// 1. YOUTUBE THUMBNAIL VIEWER
// ============================================================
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
            <span className="text-xs font-bold text-[#111827] dark:text-white font-mono uppercase tracking-wider">
              YouTube Video ID: {data.videoId}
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
        className="h-32 rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] flex flex-col justify-end p-4 shadow-sm relative overflow-hidden transition-all"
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
          { label: 'CMYK', value: data.cmyk }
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
            {data.encodedText || 'https://banaobuzz.com'}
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
export function PomodoroTimerViewer({ data }: { data: any }) {
  const [secondsLeft, setSecondsLeft] = useState(data.workDurationSeconds || 25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);

  useEffect(() => {
    let interval: any = null;
    if (isRunning && secondsLeft > 0) {
      interval = setInterval(() => {
        setSecondsLeft((prev: number) => prev - 1);
      }, 1000);
    } else if (secondsLeft === 0 && isRunning) {
      setIsRunning(false);
      setSessionCount((prev: number) => prev + 1);
    }
    return () => clearInterval(interval);
  }, [isRunning, secondsLeft]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(data.workDurationSeconds || 25 * 60);
  };

  return (
    <div className="p-8 rounded-xl border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#13161C] shadow-sm flex flex-col items-center justify-center text-center space-y-6">
      <div className="space-y-1">
        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-blue-50 text-[#0F62FE] border border-blue-200">
          Focus Session Mode
        </span>
        <h3 className="text-4xl sm:text-5xl font-extrabold font-mono tracking-tight text-[#111827] dark:text-white mt-2">
          {formatTime(secondsLeft)}
        </h3>
        <p className="text-xs text-[#6B7280]">Target: 25 minutes of high-intensity focus</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => setIsRunning(!isRunning)}
          className={`py-2.5 px-6 rounded-md text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-colors cursor-pointer ${
            isRunning ? 'bg-amber-600 hover:bg-amber-700' : 'bg-[#0F62FE] hover:bg-[#0043CE]'
          }`}
        >
          {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <span>{isRunning ? 'Pause Timer' : 'Start Focus'}</span>
        </button>

        <button
          onClick={handleReset}
          className="py-2.5 px-4 rounded-md bg-[#F8F9FA] hover:bg-[#EEF1F6] dark:bg-[#1C2029] text-[#4B5563] dark:text-zinc-300 border border-[#E2E5EB] dark:border-[#2B3242] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="pt-4 border-t border-[#E2E5EB] dark:border-[#2B3242] w-full flex items-center justify-around text-xs font-mono text-[#6B7280]">
        <div>
          <span>Completed Sessions: </span>
          <span className="font-bold text-[#111827] dark:text-white">{sessionCount}</span>
        </div>
        <div>
          <span>Cycle: </span>
          <span className="font-bold text-[#0F62FE]">{sessionCount % 4 + 1} / 4</span>
        </div>
      </div>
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
        <div dangerouslySetInnerHTML={{ __html: data.htmlSignature }} />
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
