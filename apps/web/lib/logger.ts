/**
 * Privacy-First Structured Client Logger
 * Logs errors and diagnostic telemetry without capturing or transmitting
 * any user inputs, form values, files, passwords, or personal data.
 */

export interface StructuredLogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  toolSlug?: string;
  errorName?: string;
  errorStack?: string;
  userAgent?: string;
  url?: string;
}

export function logClientError(error: Error | unknown, context?: { toolSlug?: string; componentName?: string }): StructuredLogEntry {
  const err = error instanceof Error ? error : new Error(String(error));

  const entry: StructuredLogEntry = {
    timestamp: new Date().toISOString(),
    level: 'error',
    message: err.message || 'Unknown runtime error',
    errorName: err.name || 'Error',
    errorStack: err.stack ? err.stack.split('\n').slice(0, 5).join('\n') : undefined,
    toolSlug: context?.toolSlug,
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    url: typeof window !== 'undefined' ? window.location.pathname : undefined
  };

  // Safe structured output — Never logs payload arguments or user inputs
  if (process.env.NODE_ENV === 'development') {
    console.error(`[BanaoBuzz:${context?.componentName || 'Client'}]`, entry.message, {
      toolSlug: entry.toolSlug,
      errorName: entry.errorName
    });
  } else {
    console.error(JSON.stringify(entry));
  }

  return entry;
}
