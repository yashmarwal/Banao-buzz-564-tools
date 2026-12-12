/**
 * Bytes to base64 text, fast enough for a file of hundreds of megabytes.
 * (Adding one character per byte to a string takes minutes at that size; this works in 32 KB pieces.)
 */
export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  const parts: string[] = [];
  const piece = 0x6000; // a multiple of 3, so every piece but the last encodes with no padding and the pieces join cleanly
  for (let i = 0; i < bytes.length; i += piece) {
    parts.push(btoa(String.fromCharCode.apply(null, bytes.subarray(i, i + piece) as unknown as number[])));
  }
  return parts.join('');
}

export function bytesToDataUrl(bytes: Uint8Array, mime: string): string {
  return `data:${mime};base64,${bytesToBase64(bytes)}`;
}

/** The reverse: the bytes inside a base64 "data:" address, without a per-byte string walk on the way. */
export function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}
