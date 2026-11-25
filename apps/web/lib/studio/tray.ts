/**
 * Studio Tray: results parked so they can be sent into another tool. Items are kept on this device for 24 hours
 * (see trayStorage.ts), then deleted. Pure and import-free so it is unit-tested directly with node:test.
 * Nothing here uploads.
 */

export const MAX_TRAY_ITEMS = 12;
/** How long a parked result is kept on this device. */
export const TRAY_TTL_MS = 24 * 60 * 60 * 1000;
/** Items with less than this left are flagged, so people can download what they want to keep. */
export const TRAY_WARN_MS = 2 * 60 * 60 * 1000;

export interface TrayItem {
  id: string;
  kind: 'text' | 'file';
  name: string;
  mimeType: string;
  text?: string;
  bytes?: Uint8Array;
  size: number;
  /** Where it came from (a tool slug or title), shown in the Tray. */
  source: string;
  createdAt: number;
}

export type TrayAction =
  | { type: 'add'; items: TrayItem[] }
  | { type: 'remove'; id: string }
  | { type: 'clear' }
  /** Items read back from this device's storage after a reload. */
  | { type: 'restore'; items: TrayItem[] }
  /** Drop everything older than 24 hours as of `now`. */
  | { type: 'expire'; now: number };

export const trayExpiresAt = (item: TrayItem): number => item.createdAt + TRAY_TTL_MS;
export const isTrayExpired = (item: TrayItem, now: number): boolean => now >= trayExpiresAt(item);

/** Items that will be deleted within the warning window (and are not already gone). */
export function expiringSoon(items: TrayItem[], now: number): TrayItem[] {
  return items.filter((i) => {
    const left = trayExpiresAt(i) - now;
    return left > 0 && left <= TRAY_WARN_MS;
  });
}

/** 19_200_000 -> "5 h 20 min". */
export function formatTimeLeft(ms: number): string {
  const totalMinutes = Math.floor(ms / 60000);
  if (totalMinutes < 1) return 'under a minute';
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** What has to change in storage to make it match the Tray: new items to write, deleted ones to remove. */
export function diffForStorage(storedIds: Set<string>, items: TrayItem[]): { put: TrayItem[]; remove: string[] } {
  const now = new Set(items.map((i) => i.id));
  return {
    put: items.filter((i) => !storedIds.has(i.id)),
    remove: Array.from(storedIds).filter((id) => !now.has(id))
  };
}

/** A record read from storage, if it is a well-formed Tray item; otherwise null (damaged records are dropped). */
export function sanitizeStoredItem(raw: any): TrayItem | null {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.id !== 'string' || !raw.id) return null;
  if (raw.kind !== 'text' && raw.kind !== 'file') return null;
  if (typeof raw.name !== 'string' || typeof raw.mimeType !== 'string' || typeof raw.source !== 'string') return null;
  if (typeof raw.size !== 'number' || !Number.isFinite(raw.size)) return null;
  if (typeof raw.createdAt !== 'number' || !Number.isFinite(raw.createdAt)) return null;
  if (raw.kind === 'text' && typeof raw.text !== 'string') return null;
  if (raw.kind === 'file' && !(raw.bytes instanceof Uint8Array)) return null;
  return raw as TrayItem;
}

export function trayReducer(items: TrayItem[], action: TrayAction): TrayItem[] {
  switch (action.type) {
    case 'add':
      return [...action.items, ...items].slice(0, MAX_TRAY_ITEMS); // newest first, oldest fall off
    case 'remove':
      return items.some((i) => i.id === action.id) ? items.filter((i) => i.id !== action.id) : items;
    case 'clear':
      return [];
    case 'restore': {
      const known = new Set(items.map((i) => i.id));
      const fresh = action.items.filter((i) => !known.has(i.id));
      if (fresh.length === 0) return items; // nothing to add: keep the same array so nothing re-renders
      return [...items, ...fresh].sort((a, b) => b.createdAt - a.createdAt).slice(0, MAX_TRAY_ITEMS);
    }
    case 'expire': {
      const live = items.filter((i) => !isTrayExpired(i, action.now));
      return live.length === items.length ? items : live;
    }
  }
}

const baseMime = (mime: string) => mime.split(';')[0].trim().toLowerCase();

/** Does a file input's `accept` string take this file? Same rules as the HTML accept attribute. */
export function acceptsMime(accept: string | undefined, mimeType: string, filename: string): boolean {
  const tokens = (accept || '')
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0 || tokens.includes('*/*')) return true;

  const mime = baseMime(mimeType);
  const name = filename.toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith('.')) return name.endsWith(token);
    if (token.endsWith('/*')) return mime.startsWith(token.slice(0, -1));
    return mime === token;
  });
}

export interface FieldLike {
  id: string;
  label?: string;
  type: string;
  accept?: string;
}

export interface ToolLike {
  slug: string;
  title: string;
  inputs: FieldLike[];
}

/** Longest text that may go into a single-line box (page range, URL, title). */
const MAX_SINGLE_LINE_CHARS = 200;

/** The input field an item should be poured into, or null when this tool cannot take it. */
export function targetField(item: TrayItem, inputs: FieldLike[]): FieldLike | null {
  if (item.kind === 'text') {
    // Free text belongs in a textarea. A multi-line report squeezed into a one-line field (a page range,
    // a URL) loses its line breaks and breaks that tool, so single-line fields only take short single lines,
    // and never in a tool whose real input is a file.
    const textarea = inputs.find((f) => f.type === 'textarea');
    if (textarea) return textarea;

    const text = item.text ?? '';
    const fitsOneLine = !text.includes('\n') && text.length <= MAX_SINGLE_LINE_CHARS;
    if (!fitsOneLine || inputs.some((f) => f.type === 'file')) return null;
    return inputs.find((f) => f.type === 'text' || f.type === 'string') ?? null;
  }
  return inputs.find((f) => f.type === 'file' && acceptsMime(f.accept, item.mimeType, item.name)) ?? null;
}

export function compatibleTools(
  item: TrayItem,
  tools: ToolLike[],
  excludeSlug?: string
): Array<{ slug: string; title: string; field: FieldLike }> {
  const out: Array<{ slug: string; title: string; field: FieldLike }> = [];
  for (const tool of tools) {
    if (tool.slug === excludeSlug) continue;
    const field = targetField(item, tool.inputs);
    if (field) out.push({ slug: tool.slug, title: tool.title, field });
  }
  return out.sort((a, b) => a.title.localeCompare(b.title));
}

/** 1536 -> "1.5 KB". Short sizes for Tray rows. */
export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const trim = (x: number) => String(Math.round(x * 10) / 10);
  if (n < 1024 * 1024) return `${trim(n / 1024)} KB`;
  return `${trim(n / (1024 * 1024))} MB`;
}

export function bytesToDataUrl(bytes: Uint8Array, mimeType: string): string {
  let binary = '';
  const chunk = 8192; // String.fromCharCode(...bigArray) overflows the call stack on large files
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk) as unknown as number[]);
  }
  return `data:${mimeType || 'application/octet-stream'};base64,${btoa(binary)}`;
}

export function dataUrlToBytes(dataUrl: string): { mimeType: string; bytes: Uint8Array } | null {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return null;
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return null;

  const params = dataUrl.slice(5, comma).split(';');
  const mimeType = params[0] || 'text/plain';
  const payload = dataUrl.slice(comma + 1);
  const isBase64 = params.slice(1).some((p) => p.trim().toLowerCase() === 'base64');

  try {
    if (isBase64) {
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return { mimeType, bytes };
    }
    return { mimeType, bytes: new TextEncoder().encode(decodeURIComponent(payload)) };
  } catch {
    return null;
  }
}

/** Values to merge into a tool's inputs so it behaves as if the user had typed or uploaded the item. */
export function prefillFor(item: TrayItem, field: FieldLike): Record<string, any> {
  if (item.kind === 'text') return { [field.id]: item.text ?? '' };

  const bytes = item.bytes ?? new Uint8Array(0);
  const dataUrl = bytesToDataUrl(bytes, item.mimeType);
  // Exactly what the upload form stores, so engines and the preview cannot tell the difference.
  return {
    [field.id]: bytes,
    __uploadedFiles: [{ name: item.name, size: bytes.byteLength, bytes, dataUrl }],
    fileName: item.name,
    dataUrl
  };
}

const encoder = new TextEncoder();

/** What a tool result can offer the Tray: its download (as a file) and/or its text. */
export function resultToTrayItems(
  output: any,
  opts: { toolTitle: string; source: string; now: number; newId: () => string }
): TrayItem[] {
  if (!output || typeof output !== 'object' || output.error) return [];
  const items: TrayItem[] = [];

  const d = output.download;
  if (d && d.content !== undefined && d.content !== null) {
    let bytes: Uint8Array | null = null;
    let mimeType: string = d.mimeType || '';

    if (d.content instanceof Uint8Array) {
      bytes = d.content;
    } else if (typeof d.content === 'string') {
      if (d.content.startsWith('data:')) {
        const parsed = dataUrlToBytes(d.content);
        if (parsed) {
          bytes = parsed.bytes;
          mimeType = mimeType || parsed.mimeType;
        }
      } else {
        bytes = encoder.encode(d.content);
      }
    } // Blob/ArrayBuffer: the caller resolves those to bytes before calling

    if (bytes) {
      items.push({
        id: opts.newId(),
        kind: 'file',
        name: d.filename || 'download',
        mimeType: mimeType || 'application/octet-stream',
        bytes,
        size: bytes.byteLength,
        source: opts.source,
        createdAt: opts.now
      });
    }
  }

  // A result that already has a file only adds its text when the tool says that text is a real result
  // (a QR code's content, an invoice summary). A caption like "Merged PDF generated via ..." is not worth a Tray slot.
  const hasFile = items.length > 0;
  const text =
    typeof output.textResult === 'string' && output.textResult && !(hasFile && output.textIsCaption)
      ? output.textResult
      : !hasFile && typeof output.copyText === 'string'
        ? output.copyText
        : '';
  if (text) {
    items.push({
      id: opts.newId(),
      kind: 'text',
      name: `${opts.toolTitle} result`,
      mimeType: 'text/plain',
      text,
      size: encoder.encode(text).byteLength,
      source: opts.source,
      createdAt: opts.now
    });
  }

  return items;
}
