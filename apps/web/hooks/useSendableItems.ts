'use client';

import { useEffect, useState } from 'react';
import type { ToolItem } from '@banao/shared-types';
import { resultToTrayItems, type TrayItem } from '@/lib/studio/tray';

export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * What a finished result can offer the Tray and other tools: its file and/or its text. A Blob download
 * is read into bytes first. Used by the desktop panel and the phone panel alike.
 */
export function useSendableItems(tool: ToolItem, output: any, errorDetails: unknown): TrayItem[] {
  const [sendable, setSendable] = useState<TrayItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    setSendable([]); // never offer the previous result while the new one is being read
    (async () => {
      if (!output || errorDetails) {
        setSendable([]);
        return;
      }
      let result = output;
      const content = output?.download?.content;
      if (typeof Blob !== 'undefined' && content instanceof Blob) {
        result = { ...output, download: { ...output.download, content: new Uint8Array(await content.arrayBuffer()) } };
      } else if (content instanceof ArrayBuffer) {
        result = { ...output, download: { ...output.download, content: new Uint8Array(content) } };
      }
      if (!cancelled) {
        setSendable(resultToTrayItems(result, { toolTitle: tool.title, source: tool.title, now: Date.now(), newId }));
      }
    })().catch(() => {
      if (!cancelled) setSendable([]);
    });
    return () => {
      cancelled = true;
    };
  }, [output, errorDetails, tool.title]);

  return sendable;
}
