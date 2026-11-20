/**
 * Domain 5: Web Crypto, Hashes & Security Engine
 * 100% in-browser client RAM execution. Zero Node.js dependencies, zero require('crypto'), zero Buffer.
 */

// Pure TypeScript SHA-1 implementation for synchronous RFC 6238 TOTP computation
function sha1(message: Uint8Array): Uint8Array {
  function rotl(n: number, s: number): number {
    return (n << s) | (n >>> (32 - s));
  }

  const ml = message.length;
  const bitLen = ml * 8;
  const wordCount = ((ml + 8) >> 6) + 1;
  const totalBytes = wordCount * 64;
  const padded = new Uint8Array(totalBytes);
  padded.set(message);
  padded[ml] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(totalBytes - 4, bitLen & 0xffffffff, false);
  view.setUint32(totalBytes - 8, Math.floor(bitLen / 0x100000000), false);

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;

  const w = new Uint32Array(80);

  for (let i = 0; i < totalBytes; i += 64) {
    for (let j = 0; j < 16; j++) {
      w[j] = view.getUint32(i + j * 4, false);
    }
    for (let j = 16; j < 80; j++) {
      w[j] = rotl(w[j - 3] ^ w[j - 8] ^ w[j - 14] ^ w[j - 16], 1);
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;

    for (let j = 0; j < 80; j++) {
      let f = 0;
      let k = 0;
      if (j < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (j < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (j < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }

      const temp = (rotl(a, 5) + f + e + k + w[j]) | 0;
      e = d;
      d = c;
      c = rotl(b, 30);
      b = a;
      a = temp;
    }

    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
  }

  const result = new Uint8Array(20);
  const outView = new DataView(result.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  return result;
}

function hmacSha1(key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockSize = 64;
  let formattedKey = new Uint8Array(blockSize);
  if (key.length > blockSize) {
    const hashed = sha1(key);
    formattedKey.set(hashed);
  } else {
    formattedKey.set(key);
  }

  const oKeyPad = new Uint8Array(blockSize);
  const iKeyPad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    oKeyPad[i] = formattedKey[i] ^ 0x5c;
    iKeyPad[i] = formattedKey[i] ^ 0x36;
  }

  const innerMsg = new Uint8Array(blockSize + message.length);
  innerMsg.set(iKeyPad, 0);
  innerMsg.set(message, blockSize);
  const innerHash = sha1(innerMsg);

  const outerMsg = new Uint8Array(blockSize + 20);
  outerMsg.set(oKeyPad, 0);
  outerMsg.set(innerHash, blockSize);
  return sha1(outerMsg);
}

export async function hashText(text: string, algorithm: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512' = 'SHA-256'): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(text);

  // Modern browser and Node 18+ WebCrypto
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    const hashBuf = await globalThis.crypto.subtle.digest(algorithm, data);
    return Array.from(new Uint8Array(hashBuf))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  // Fallback for SHA-1
  if (algorithm === 'SHA-1') {
    const hash = sha1(data);
    return Array.from(hash)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  throw new Error(`WebCrypto API is required for ${algorithm} in client-side execution.`);
}

export function generateStrongPassword(length: number = 16, includeSymbols: boolean = true) {
  const len = Math.max(8, Math.min(128, length || 16));
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789' + (includeSymbols ? '!@#$%^&*()_+-=[]{}|;:,.<>?' : '');
  let password = '';

  const randBytes = new Uint8Array(len);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(randBytes);
  } else {
    for (let i = 0; i < len; i++) {
      randBytes[i] = Math.floor(Math.random() * 256);
    }
  }

  for (let i = 0; i < len; i++) {
    password += chars[randBytes[i] % chars.length];
  }

  return {
    password,
    length: len,
    entropyBits: Math.round(len * Math.log2(chars.length)),
    strength: len >= 16 ? 'Very Strong (Enterprise Grade)' : 'Moderate',
  };
}

export function generateTotpCode(
  secret: string = 'JBSWY3DPEHPK3PXP',
  timeStepSec: number = 30,
  options?: { timeSec?: number; digits?: number; isAscii?: boolean }
) {
  const digits = options?.digits === 8 ? 8 : 6;
  let keyBytes: Uint8Array;

  if (options?.isAscii) {
    keyBytes = new TextEncoder().encode(secret);
  } else {
    // Base32 decode
    const base32Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const cleanSecret = secret.toUpperCase().replace(/[\s=]/g, '');
    let bits = '';
    for (let i = 0; i < cleanSecret.length; i++) {
      const val = base32Chars.indexOf(cleanSecret[i]);
      if (val !== -1) {
        bits += val.toString(2).padStart(5, '0');
      }
    }
    const byteArr: number[] = [];
    for (let i = 0; i + 8 <= bits.length; i += 8) {
      byteArr.push(parseInt(bits.substring(i, i + 8), 2));
    }
    keyBytes = new Uint8Array(byteArr);
  }

  const epoch = options?.timeSec !== undefined ? options.timeSec : Math.floor(Date.now() / 1000);
  const step = timeStepSec > 0 ? timeStepSec : 30;
  const counter = Math.floor(epoch / step);
  const secondsRemaining = step - (epoch % step);

  // 8-byte big-endian counter
  const counterBytes = new Uint8Array(8);
  const counterView = new DataView(counterBytes.buffer);
  counterView.setUint32(0, Math.floor(counter / 0x100000000), false);
  counterView.setUint32(4, counter & 0xffffffff, false);

  const hmac = hmacSha1(keyBytes, counterBytes);

  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const mod = digits === 8 ? 100000000 : 1000000;
  const otp = (binary % mod).toString().padStart(digits, '0');

  return {
    totpCode: otp,
    secondsRemaining,
    timeStepSec: step,
    secret,
    algorithm: 'HMAC-SHA1 (RFC 6238)',
  };
}

export function scanAndRedactPii(text: string) {
  const findings: { type: string; original: string; redacted: string }[] = [];
  let redacted = text || '';

  // 1. Email Redaction
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  redacted = redacted.replace(emailRegex, match => {
    findings.push({ type: 'Email Address', original: match, redacted: '[REDACTED_EMAIL]' });
    return '[REDACTED_EMAIL]';
  });

  // 2. Credit Card Redaction (13-16 digits)
  const ccRegex = /\b(?:\d{4}[ -]?){3}\d{4}\b|\b\d{15,16}\b/g;
  redacted = redacted.replace(ccRegex, match => {
    findings.push({ type: 'Credit Card Number', original: match, redacted: '[REDACTED_CC]' });
    return '[REDACTED_CC]';
  });

  // 3. Phone Number Redaction
  const phoneRegex = /\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g;
  redacted = redacted.replace(phoneRegex, match => {
    findings.push({ type: 'Phone Number', original: match, redacted: '[REDACTED_PHONE]' });
    return '[REDACTED_PHONE]';
  });

  // 4. API Keys & JWTs
  const apiKeyRegex = /\b(?:sk_[a-zA-Z0-9]{24,}|ey[a-zA-Z0-9_-]{20,}\.ey[a-zA-Z0-9_-]{20,})\b/g;
  redacted = redacted.replace(apiKeyRegex, match => {
    findings.push({ type: 'Secret API Key / JWT', original: match, redacted: '[REDACTED_KEY]' });
    return '[REDACTED_KEY]';
  });

  return {
    redactedText: redacted,
    findingsCount: findings.length,
    findings,
    status: 'Scanned 100% locally in browser memory',
  };
}
