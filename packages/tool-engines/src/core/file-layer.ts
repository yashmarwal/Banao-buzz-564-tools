/**
 * Shared Client-Side File Layer (Section 3.4)
 * Magic-byte inspection, size enforcement, and safe ArrayBuffer extraction.
 * 100% in-browser RAM execution. Files never leave the device.
 */

export interface DetectedFileType {
  mimeType: string;
  extension: string;
  description: string;
}

export function detectFileType(data: Uint8Array | ArrayBuffer): DetectedFileType | null {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  if (bytes.length < 4) return null;

  // PDF: %PDF-
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    return { mimeType: 'application/pdf', extension: 'pdf', description: 'PDF Document' };
  }

  // PNG: \x89PNG\r\n\x1a\n
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { mimeType: 'image/png', extension: 'png', description: 'PNG Image' };
  }

  // JPEG: \xFF\xD8\xFF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mimeType: 'image/jpeg', extension: 'jpg', description: 'JPEG Image' };
  }

  // GIF: GIF87a / GIF89a
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return { mimeType: 'image/gif', extension: 'gif', description: 'GIF Animation' };
  }

  // WEBP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return { mimeType: 'image/webp', extension: 'webp', description: 'WebP Image' };
  }

  // ZIP: PK\x03\x04
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05) && (bytes[3] === 0x04 || bytes[3] === 0x06)) {
    return { mimeType: 'application/zip', extension: 'zip', description: 'ZIP Archive' };
  }

  return null;
}

/**
 * How big a file may be. Nothing is uploaded, so the only real limit is the memory of the person's own device.
 * Documents are what people bring big (scans, brochures), so they get the most room; a picture is decoded into
 * pixels, which costs far more memory than its file size suggests, so it gets less.
 */
export function defaultMaxMb(accept?: string): number {
  const a = (accept || '').toLowerCase();
  if (a.includes('pdf') && !a.includes('image')) return 500;
  if (a.includes('image') && !a.includes('pdf')) return 100;
  return 300;
}

/** A file size the way people read it: 850 KB, 12.4 MB, 1.2 GB. */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function validateFile(
  fileName: string,
  fileSize: number,
  bytes?: Uint8Array,
  options?: { accept?: string; maxSizeMb?: number }
): { ok: true } | { ok: false; error: string; suggestion: string } {
  const maxMb = options?.maxSizeMb || defaultMaxMb(options?.accept);
  const maxBytes = maxMb * 1024 * 1024;

  if (fileSize > maxBytes) {
    const sizeMb = fileSize / (1024 * 1024);
    return {
      ok: false,
      error: `"${fileName}" is ${sizeMb >= 1000 ? `${(sizeMb / 1024).toFixed(1)} GB` : `${Math.round(sizeMb)} MB`}. Files up to ${maxMb} MB work here.`,
      suggestion: 'Everything runs on your own device, so very large files can run out of memory. Split the file into parts and do them one at a time.'
    };
  }

  if (bytes && options?.accept) {
    const detected = detectFileType(bytes);
    const accept = options.accept.toLowerCase();

    if (accept.includes('pdf')) {
      if (detected && detected.extension !== 'pdf') {
        return {
          ok: false,
          error: `The uploaded file is not a valid PDF document (detected: ${detected.description}).`,
          suggestion: 'Please verify and upload an uncorrupted .pdf file.'
        };
      }
    } else if (accept.includes('image')) {
      if (detected && !detected.mimeType.startsWith('image/')) {
        return {
          ok: false,
          error: `The uploaded file is not a recognized image.`,
          suggestion: 'Please upload a valid PNG, JPG, or WebP image.'
        };
      }
    }
  }

  return { ok: true };
}
