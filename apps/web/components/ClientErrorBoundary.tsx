'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import Link from 'next/link';
import { AlertCircle, RotateCcw, RefreshCw, Home, ChevronDown, ChevronRight, Copy, Check } from 'lucide-react';
import { logClientError } from '@/lib/logger';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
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
    logClientError(error, { componentName: 'ClientErrorBoundary' });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, showDetails: false });
  };

  handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  handleCopyDiagnostics = () => {
    const diagnosticPayload = {
      timestamp: new Date().toISOString(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      url: typeof window !== 'undefined' ? window.location.pathname : 'unknown',
      errorName: this.state.error?.name || 'Error',
      message: this.state.error?.message || 'Unknown error',
      stack: this.state.error?.stack || 'No stack trace available'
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
        <div className="min-h-screen bg-canvas text-text-primary flex flex-col items-center justify-center p-6 text-center font-sans selection:bg-accent selection:text-white">
          <div className="mb-6">
            <BanaoBuzzLogo size="lg" showText={true} />
          </div>

          <div className="max-w-md w-full bg-surface rounded-2xl border border-border-subtle p-6 sm:p-7 shadow-sm text-left space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center justify-center shrink-0 text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400 block">
                  Application Notice
                </span>
                <h2 className="text-base font-bold text-text-primary mt-0.5">
                  {fallbackTitle || 'Something went wrong'}
                </h2>
                <p className="text-xs text-text-secondary mt-1 leading-relaxed">
                  {fallbackMessage ||
                    'An unexpected issue occurred while rendering this tool. Your data was not sent to any server.'}
                </p>
              </div>
            </div>

            {/* Useful Recovery Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-subtle">
              <button
                type="button"
                onClick={this.handleReset}
                className="py-2.5 px-3 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Try Again</span>
              </button>

              <button
                type="button"
                onClick={this.handleReload}
                className="py-2.5 px-3 rounded-xl bg-canvas hover:bg-surface border border-border-subtle text-text-secondary hover:text-text-primary text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Page</span>
              </button>
            </div>

            <div className="pt-1 flex items-center justify-between text-[11px] text-text-muted">
              <Link
                href="/"
                className="text-accent hover:underline flex items-center gap-1 font-medium"
              >
                <Home className="w-3 h-3" />
                <span>Back to Home</span>
              </Link>

              <button
                type="button"
                onClick={() => this.setState({ showDetails: !showDetails })}
                className="hover:text-text-primary flex items-center gap-1 transition-colors cursor-pointer"
              >
                {showDetails ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                <span>Technical Details</span>
              </button>
            </div>

            {/* Diagnostics */}
            {showDetails && (
              <div className="mt-3 p-3.5 rounded-xl bg-canvas border border-border-subtle font-mono text-[11px] text-text-secondary space-y-2">
                <div className="flex items-center justify-between pb-1.5 border-b border-border-subtle">
                  <span className="text-rose-500 font-semibold truncate">
                    {error?.name || 'Error'}
                  </span>
                  <button
                    type="button"
                    onClick={this.handleCopyDiagnostics}
                    className="flex items-center gap-1 text-[10px] text-text-muted hover:text-text-primary transition-colors cursor-pointer shrink-0 ml-2"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="text-rose-600 dark:text-rose-400 max-h-24 overflow-auto break-all font-mono leading-relaxed">
                  {error?.message || 'Unknown runtime error'}
                </div>
                {error?.stack && (
                  <div className="text-[10px] text-text-muted max-h-32 overflow-auto break-all leading-tight font-mono">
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
