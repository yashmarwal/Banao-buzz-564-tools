'use client';

import { useEffect, useRef } from 'react';
import type { useToolSession } from '@/hooks/useToolSession';

type Session = ReturnType<typeof useToolSession>;

/**
 * Pours values sent in from another tool (via the Tray) into this tool's session. A prefill fills the
 * target field(s), keeps the rest of the form and drops the stale result. Each new `token` applies once.
 * On first mount this runs after the session's own initialisation, so the sent values win.
 */
export function useToolPrefill(
  session: Pick<Session, 'setInputs' | 'setOutput' | 'setErrorDetails' | 'setFieldErrors'>,
  prefill: { token: number; values: Record<string, any> } | undefined,
  onPrefillApplied?: () => void
): void {
  const { setInputs, setOutput, setErrorDetails, setFieldErrors } = session;
  const appliedPrefillToken = useRef<number | null>(null);

  useEffect(() => {
    if (!prefill || appliedPrefillToken.current === prefill.token) return;
    appliedPrefillToken.current = prefill.token;
    setInputs((prev) => ({ ...prev, ...prefill.values }));
    setOutput(null);
    setErrorDetails(null);
    setFieldErrors({});
    onPrefillApplied?.();
    // If this effect is torn down and re-run (React's dev double-run, a remount), the session's own
    // initialisation runs again and resets the form, so the prefill must be applied again too.
    return () => {
      appliedPrefillToken.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill?.token]);
}
