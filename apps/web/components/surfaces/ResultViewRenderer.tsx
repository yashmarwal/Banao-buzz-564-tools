'use client';

import { SpinWheelViewer } from './SpinWheelViewer';
import { AnimatedCheck } from '@/components/motion/AnimatedCheck';
import { Collapse } from '@/components/ui/Collapse';
import { safeSvg } from '@/lib/safeHtml';
import { saveFile } from '@/lib/tool/saveFile';
import React, { useState } from 'react';
import { ResultView, ResultTable, ResultPreview, ResultDownload } from '@banao/tool-engines';
import {
  Check, Copy, Download, ChevronDown, ChevronUp, FileText,
  ExternalLink, Sparkles, Volume2, Image as ImageIcon, Eye
} from 'lucide-react';
import {
  CountdownTimerViewer,
  PomodoroTimerViewer,
  ChessClockViewer,
  QRCodeViewer,
  ContrastViewer,
  AspectRatioViewer,
  YouTubeThumbnailViewer,
  ColorPaletteViewer,
  InvoiceViewer,
  JWTViewer,
  MarkdownViewer,
  RegexViewer,
  TimestampViewer,
  DiscountTipViewer
} from './InteractiveToolViewers';
import { GradientViewer } from './GradientViewer';
import { InvoiceSheetViewer } from './InvoiceSheetViewer';
import { MoodPaletteViewer } from './MoodPaletteViewer';
import { CompareViewer } from './CompareViewer';
import { DocumentSheetViewer } from './DocumentSheetViewer';
import {
  Game2048Viewer,
  MousePollingRateViewer,
  DisplayRefreshRateViewer,
  KeyboardRolloverViewer,
  TabAudioRecorderViewer
} from './LiveHardwareViewers';

interface ResultViewRendererProps {
  view: ResultView;
  toolTitle?: string;
  onReset?: () => void;
}

export function ResultViewRenderer({ view, toolTitle }: ResultViewRendererProps) {
  const [copied, setCopied] = useState(false);
  const [tableExpanded, setTableExpanded] = useState(view.table?.defaultExpanded ?? false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = (download: ResultDownload) => {
    // The same saver every other download uses: a "data:" address is turned back into the real file.
    saveFile({ filename: download.filename, mimeType: download.mimeType || 'application/octet-stream', content: download.content });
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 2500);
  };

  if (view.customViewer === 'gradient' && view.customData) {
    return <GradientViewer data={view.customData} />;
  }
  if (view.customViewer === 'document-sheet' && view.customData) {
    const pdf = view.download;
    return <DocumentSheetViewer data={view.customData} onDownload={pdf ? () => handleDownload(pdf) : undefined} />;
  }
  if (view.customViewer === 'compare' && view.customData) {
    const file = view.download;
    return <CompareViewer data={view.customData} onDownload={file ? () => handleDownload(file) : undefined} />;
  }
  if (view.customViewer === 'mood-palette' && view.customData) {
    return <MoodPaletteViewer data={view.customData} />;
  }
  if (view.customViewer === 'invoice-sheet' && view.customData) {
    const pdf = view.download;
    return <InvoiceSheetViewer data={view.customData} onDownload={pdf ? () => handleDownload(pdf) : undefined} />;
  }

  // If a specialized interactive widget is requested (countdown, pomodoro, etc.)
  // These timers keep their settings at the top of the result, so use it when there is no separate customData.
  if (view.customViewer === 'countdown' || view.customViewer === 'countdown-timer') {
    return <CountdownTimerViewer data={view.customData ?? view} />;
  }
  if (view.customViewer === 'pomodoro' || view.customViewer === 'pomodoro-timer') {
    return <PomodoroTimerViewer data={view.customData ?? view} />;
  }
  if (view.customViewer === 'chess-clock') {
    return <ChessClockViewer data={view} />;
  }
  if (view.customViewer === 'contrast' && view.customData) {
    return <ContrastViewer data={view.customData} />;
  }
  if (view.customViewer === 'aspectRatio' && view.customData) {
    return <AspectRatioViewer data={view.customData} />;
  }
  if (view.customViewer === 'qr' && view.customData) {
    return <QRCodeViewer data={view.customData} />;
  }
  if (view.customViewer === 'youtube' && view.customData) {
    return <YouTubeThumbnailViewer data={view.customData} />;
  }
  if (view.customViewer === 'color-palette' && view.customData) {
    return <ColorPaletteViewer data={view.customData} />;
  }
  if (view.customViewer === 'invoice' && view.customData) {
    return <InvoiceViewer data={view.customData} />;
  }
  if (view.customViewer === 'jwt' && view.customData) {
    return <JWTViewer data={view.customData} />;
  }
  if (view.customViewer === 'spin-wheel') {
    return <SpinWheelViewer names={Array.isArray(view.customData?.names) ? view.customData.names : []} />;
  }
  if (view.customViewer === '2048' || toolTitle?.includes('2048')) {
    return <Game2048Viewer initialData={view.customData} />;
  }
  if (view.customViewer === 'mouse-polling' || toolTitle?.includes('Mouse Polling')) {
    return <MousePollingRateViewer />;
  }
  if (view.customViewer === 'refresh-rate' || toolTitle?.includes('Refresh Rate')) {
    return <DisplayRefreshRateViewer />;
  }
  if (view.customViewer === 'keyboard-rollover' || toolTitle?.includes('Rollover')) {
    return <KeyboardRolloverViewer />;
  }
  if (view.customViewer === 'audio-recorder' || toolTitle?.includes('Audio Recorder')) {
    return <TabAudioRecorderViewer bitrate={view.details?.find(d => d.label.includes('Bitrate'))?.value as string || '192'} />;
  }

  const copyPayload = view.copyText || view.textResult || view.headline;

  return (
    <div className="space-y-6">
      {/* 1. Main Headline Card */}
      <div className="toon rounded-2xl bg-surface p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 max-w-xl">
            {view.badge && (
              <span                 className="sticker bg-pop-mint text-[10px] uppercase text-pop-ink">
                {typeof view.badge === 'string' ? view.badge : view.badge.label}
              </span>
            )}
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-text-primary tracking-tight">
              {view.headline}
            </h2>
            {view.subheadline && (
              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                {view.subheadline}
              </p>
            )}
          </div>

          {/* Quick Copy / Download Action Buttons */}
          <div className="flex items-center gap-2">
            {copyPayload && !(view.download && view.textIsCaption) && (
              <button
                type="button"
                onClick={() => handleCopyText(copyPayload)}
                className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 border-pop-ink bg-surface text-xs font-extrabold text-text-primary shadow-toon-sm transition-transform hover:-translate-y-0.5 dark:border-black cursor-pointer"
                title="Copy primary result to clipboard"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-text-muted" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            )}

            {view.download && (
              <button
                type="button"
                onClick={() => handleDownload(view.download!)}
                className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl border-2 border-pop-ink bg-accent text-white text-xs font-extrabold shadow-toon-sm transition-transform hover:-translate-y-0.5 dark:border-black cursor-pointer"
                title={`Download ${view.download.filename}`}
              >
                {downloadSuccess ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Saved!</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Download File</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* 2. Key Details Grid */}
        {Array.isArray(view.details) && view.details.length > 0 && (
          <div className="pt-4 border-t border-border-subtle">
            <div className="stagger-in grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {view.details.map((detail, idx) => {
                const isHexColor = typeof detail.value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(detail.value.trim());
                return (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border-2 border-border-subtle bg-canvas space-y-1"
                  >
                    <span className="text-[11px] font-semibold tracking-wider text-text-muted uppercase block">
                      {detail.label}
                    </span>
                    <div className="flex items-center gap-2">
                      {isHexColor && (
                        <span
                          className="w-4 h-4 rounded-full border border-black/20 shadow-xs inline-block shrink-0"
                          style={{ backgroundColor: String(detail.value).trim() }}
                        />
                      )}
                      <div className="text-sm sm:text-base font-extrabold text-text-primary truncate">
                        {detail.value}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3. Text Result Box with One-Click Copy */}
      {view.textResult && (
        <div className="toon rounded-2xl bg-surface p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-text-primary flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-accent" />
              <span>Result Output</span>
            </span>

            <button
              type="button"
              onClick={() => handleCopyText(view.textResult!)}
              className="inline-flex min-h-11 items-center gap-1 px-2 text-xs font-semibold text-accent hover:underline cursor-pointer"
            >
              {copied ? <AnimatedCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy to Clipboard'}</span>
            </button>
          </div>

          <div className="relative">
            <pre className="p-4 rounded-xl border-2 border-border-subtle bg-canvas text-xs sm:text-[13px] font-mono text-text-primary overflow-x-auto whitespace-pre-wrap break-words leading-relaxed max-h-96">
              {view.textResult}
            </pre>
          </div>
        </div>
      )}

      {/* 4. Visual Previews (SVG, Image, PDF, Audio) */}
      {view.preview && (
        <div className="toon rounded-2xl bg-surface p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-text-primary flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-accent" />
              <span>Visual Preview</span>
            </span>
            {view.download && (
              <button
                type="button"
                onClick={() => handleDownload(view.download!)}
                className="text-xs font-semibold text-accent hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save Asset</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-center p-3 sm:p-4 rounded-xl bg-[repeating-conic-gradient(#00000008_0_25%,transparent_0_50%)] bg-[length:20px_20px] border-2 border-border-subtle min-h-[160px] overflow-hidden">
            {view.preview.type === 'svg' && view.preview.svgContent && (
              <div
                className="max-w-full overflow-hidden flex items-center justify-center"
                dangerouslySetInnerHTML={{ __html: safeSvg(view.preview.svgContent) }}
              />
            )}

            {view.preview.type === 'image' && view.preview.dataUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={view.preview.dataUrl}
                alt="Generated Visual Preview"
                className="max-h-[min(70vh,560px)] w-auto max-w-full rounded-lg border border-border-subtle bg-white object-contain"
              />
            )}

            {view.preview.type === 'pdf' && (
              <div className="text-center space-y-2 p-6">
                <FileText className="w-12 h-12 text-accent mx-auto" />
                <p className="text-xs font-medium text-text-secondary">
                  PDF generated and ready on your device.
                </p>
                {view.download && (
                  <button
                    type="button"
                    onClick={() => handleDownload(view.download!)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold shadow-sm cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download {view.download.filename}</span>
                  </button>
                )}
              </div>
            )}

            {view.preview.type === 'audio' && view.preview.dataUrl && (
              <audio controls className="w-full max-w-md">
                <source src={view.preview.dataUrl} />
                Your browser does not support audio playback.
              </audio>
            )}
          </div>
        </div>
      )}

      {/* 5. Collapsible Data Table (Amortization, breakdown, etc.) */}
      {view.table && Array.isArray(view.table.rows) && view.table.rows.length > 0 && (
        <div className="toon rounded-2xl bg-surface overflow-hidden">
          <div
            onClick={() => setTableExpanded(!tableExpanded)}
            className="p-4 bg-canvas/60 border-b border-border-subtle flex items-center justify-between cursor-pointer select-none hover:bg-canvas transition-colors"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-text-primary">
                Detailed Schedule & Breakdown
              </span>
              <span className="text-[11px] font-mono text-text-muted bg-surface px-2 py-0.5 rounded-md border border-border-subtle">
                {view.table.rows.length} entries
              </span>
            </div>

            <button
              type="button"
              className="text-xs font-semibold text-accent flex items-center gap-1 cursor-pointer"
            >
              <span>{tableExpanded ? 'Hide Table' : 'Show Full Table'}</span>
              {tableExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          <Collapse open={tableExpanded}>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left text-xs">
                <thead className="bg-canvas text-text-secondary border-b border-border-subtle sticky top-0 shadow-sm">
                  <tr>
                    {view.table.headers.map((h, i) => (
                      <th key={i} className="px-4 py-2.5 font-semibold uppercase tracking-wider text-[11px]">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-text-primary">
                  {view.table.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-canvas/50 transition-colors font-mono">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-4 py-2">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Collapse>
        </div>
      )}
    </div>
  );
}
