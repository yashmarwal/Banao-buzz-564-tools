'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import Link from 'next/link';
import { AlertCircle, RotateCcw, RefreshCw, Home, ChevronDown, ChevronRight, Copy, Check } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  fallbackSubtitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
  copied: boolean;
}

export class ClientErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
      copied: false
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    console.error('[ClientErrorBoundary] Captured unhandled runtime error:', error, errorInfo);
  }

  handleSoftReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleHardPurgeAndReload = async () => {
    try {
      if (typeof window !== 'undefined') {
        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations();
          for (const reg of registrations) {
            await reg.unregister();
          }
        }
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
        localStorage.clear();
        sessionStorage.clear();
        window.location.href = window.location.pathname + '?purge=' + Date.now();
      }
    } catch {
      window.location.reload();
    }
  };

  handleCopyDiagnostics = () => {
    const diagnosticPayload = {
      timestamp: new Date().toISOString(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      url: typeof window !== 'undefined' ? window.location.href : 'unknown',
      name: this.state.error?.name || 'Error',
      message: this.state.error?.message || 'Unknown error',
      stack: this.state.error?.stack || 'No stack trace available',
      componentStack: this.state.errorInfo?.componentStack || 'No component stack'
    };

    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(JSON.stringify(diagnosticPayload, null, 2));
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 2000);
    }
  };

  render() {
    if (this.state.hasError) {
      const { fallbackTitle, fallbackMessage } = this.props;
      const { error, showDetails, copied } = this.state;

      return (
        <div className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col items-center justify-center p-6 text-center font-sans">
          {/* Emblem */}
          <div className="mb-6 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#0B0D11] flex items-center justify-center text-white font-mono font-bold text-sm shadow-sm border border-[#232834]">
              BB
            </div>
            <div className="text-left">
              <span className="text-xs font-bold tracking-tight text-[#111827] block">BANAO BUZZ</span>
              <span className="text-[10px] font-mono tracking-wider text-[#6B7280] block">ENTERPRISE RECOVERY</span>
            </div>
          </div>

          <div className="max-w-lg w-full bg-white rounded-xl border border-[#E2E5EB] p-6 shadow-sm text-left space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0 text-amber-600">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold uppercase bg-amber-100 text-amber-800 border border-amber-200">
                    Client State Preserved
                  </span>
                  <span className="text-[10px] font-mono text-[#6B7280]">
                    Zero-Retention Protected
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#111827] mt-1">
                  {fallbackTitle || 'Workspace Restored to Safe Boundary'}
                </h2>
                <p className="text-xs text-[#4B5563] mt-1 leading-relaxed">
                  {fallbackMessage ||
                    'A dynamic interface component encountered a runtime transition anomaly. No data was transmitted, and your zero-retention environment remains protected.'}
                </p>
              </div>
            </div>

            {/* Recovery Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#F1F3F7]">
              <button
                type="button"
                onClick={this.handleSoftReset}
                className="py-2.5 px-3 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Resume Session</span>
              </button>

              <button
                type="button"
                onClick={this.handleHardPurgeAndReload}
                className="py-2.5 px-3 rounded-md bg-[#F8F9FA] hover:bg-[#EEF1F6] text-[#111827] border border-[#E2E5EB] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#0F62FE]" />
                <span>Clean Cache & Reload</span>
              </button>
            </div>

            <div className="pt-1 flex items-center justify-between text-[11px] text-[#6B7280]">
              <Link
                href="/"
                className="text-[#0F62FE] hover:underline flex items-center gap-1 font-medium"
              >
                <Home className="w-3 h-3" />
                <span>Return to Suite Home</span>
              </Link>

              <button
                type="button"
                onClick={() => this.setState({ showDetails: !showDetails })}
                className="hover:text-[#111827] flex items-center gap-1 transition-colors cursor-pointer"
              >
                {showDetails ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                <span>Technical Trace</span>
              </button>
            </div>

            {/* Diagnostic Details Accordion */}
            {showDetails && (
              <div className="mt-3 p-3 rounded-lg bg-[#0B0D11] text-gray-200 font-mono text-[11px] border border-gray-800 space-y-2">
                <div className="flex items-center justify-between pb-1.5 border-b border-gray-800">
                  <span className="text-amber-400 font-semibold">
                    {error?.name || 'Runtime Exception'}
                  </span>
                  <button
                    type="button"
                    onClick={this.handleCopyDiagnostics}
                    className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="text-rose-400 max-h-24 overflow-auto break-all font-mono">
                  {error?.message || 'Unknown runtime error'}
                </div>
                {error?.stack && (
                  <div className="text-[10px] text-gray-500 max-h-32 overflow-auto break-all leading-tight font-mono">
                    {error.stack}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ClientErrorBoundary;
