import type { DownloadFile } from './session';

/** Decodes a "data:" address into its bytes (base64 or plain/percent-encoded text), or null when it is not one. */
function decodeDataUrl(dataUrl: string): { mimeType: string; bytes: Uint8Array } | null {
  const comma = dataUrl.indexOf(',');
  if (!dataUrl.startsWith('data:') || comma < 0) return null;
  const params = dataUrl.slice(5, comma).split(';');
  const payload = dataUrl.slice(comma + 1);
  try {
    if (params.slice(1).some((p) => p.trim().toLowerCase() === 'base64')) {
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      return { mimeType: params[0] || 'application/octet-stream', bytes };
    }
    return { mimeType: params[0] || 'text/plain', bytes: new TextEncoder().encode(decodeURIComponent(payload)) };
  } catch {
    return null;
  }
}

/**
 * The file a download should contain. A "data:" address (how the PDF tools return their file) is turned back into its
 * bytes: saving the address itself as text gives a file that only looks like a PDF, and browsers refuse long data
 * addresses in links anyway.
 */
export function contentToBlob(content: DownloadFile['content'], mimeType: string): Blob {
  if (content instanceof Blob) return content;
  if (typeof content === 'string' && content.startsWith('data:')) {
    const decoded = decodeDataUrl(content);
    if (decoded) return new Blob([decoded.bytes as BlobPart], { type: mimeType || decoded.mimeType });
  }
  return new Blob([content as BlobPart], { type: mimeType });
}

/** Browser download of a result file. Object URLs it creates are revoked afterwards. */
export function saveFile({ filename, mimeType, content }: DownloadFile): void {
  const url = URL.createObjectURL(contentToBlob(content, mimeType));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  // Revoking immediately can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
