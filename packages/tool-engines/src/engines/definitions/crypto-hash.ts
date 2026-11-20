/**
 * Cryptographic Hash & Base64 Engines (Section 2.5-2.7, 7 & Phase 2)
 * Pure WebCrypto standards-compliant SHA-1/256/384/512, UTF-8 Base64, and PBKDF2.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';

/**
 * Universal WebCrypto Hash Helper
 * Works on both Node.js (globalThis.crypto.subtle) and Browser.
 */
export async function computeSubtleHash(algorithm: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512', data: Uint8Array): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new ToolUserError('WebCrypto Unavailable', 'WebCrypto API is not supported in this runtime.', 'Use a modern browser.');
  }
  const hashBuffer = await subtle.digest(algorithm, data as any);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// 1. SHA-1 / SHA-256 / SHA-384 / SHA-512 Hash Generator
export const hashGeneratorTool = defineTool({
  id: 'sha-1-sha-256-sha-384-sha-512-hash-generator',
  slug: 'sha-1-sha-256-sha-384-sha-512-hash-generator',
  title: 'Cryptographic Hash Generator (SHA-1 / 256 / 384 / 512)',
  summary: 'Generate secure cryptographic checksums and message digests for plain text or files.',
  category: 'Cryptography & Security',
  categoryId: 'cryptography-security',
  status: 'ready',
  inputs: [
    {
      id: 'text',
      label: 'Input Text',
      type: 'textarea',
      defaultValue: 'abc',
      placeholder: 'Enter text to calculate cryptographic digest...',
      help: 'UTF-8 encoded text'
    },
    {
      id: 'algorithm',
      label: 'Hash Algorithm',
      type: 'select',
      defaultValue: 'SHA-256',
      options: [
        { label: 'SHA-256 (Standard 256-bit)', value: 'SHA-256' },
        { label: 'SHA-512 (High Security 512-bit)', value: 'SHA-512' },
        { label: 'SHA-384 (384-bit)', value: 'SHA-384' },
        { label: 'SHA-1 (Legacy 160-bit)', value: 'SHA-1' }
      ]
    },
    {
      id: 'format',
      label: 'Output Case',
      type: 'select',
      defaultValue: 'lowercase',
      options: [
        { label: 'Lowercase Hex', value: 'lowercase' },
        { label: 'Uppercase Hex', value: 'uppercase' }
      ]
    }
  ],
  examples: [
    { label: 'SHA-256 of "abc"', values: { text: 'abc', algorithm: 'SHA-256', format: 'lowercase' } },
    { label: 'SHA-1 of "abc"', values: { text: 'abc', algorithm: 'SHA-1', format: 'lowercase' } }
  ],
  async run(inputs, ctx) {
    const raw = String(inputs.text ?? '');
    const algo = (inputs.algorithm as any) || 'SHA-256';
    const isUpper = inputs.format === 'uppercase';

    // Support both direct string and file layer
    let bytes: Uint8Array;
    const fileBytes = ctx?.files?.[0]?.bytes ? new Uint8Array(ctx.files[0].bytes as any) : null;
    if (fileBytes) {
      bytes = fileBytes;
    } else {
      bytes = new TextEncoder().encode(raw);
    }

    const hex = await computeSubtleHash(algo, bytes);
    const finalHash = isUpper ? hex.toUpperCase() : hex.toLowerCase();

    return {
      inputLength: bytes.length,
      algorithm: algo,
      hash: finalHash,
      bitLength: algo === 'SHA-1' ? 160 : algo === 'SHA-256' ? 256 : algo === 'SHA-384' ? 384 : 512
    };
  },
  present(output) {
    return {
      headline: `${output.algorithm}: ${output.hash}`,
      subheadline: `Computed from ${output.inputLength} bytes • ${output.bitLength}-bit digest`,
      badge: `${output.algorithm}`,
      textResult: output.hash,
      details: [
        { label: 'Cryptographic Hash', value: output.hash },
        { label: 'Algorithm', value: output.algorithm },
        { label: 'Digest Size', value: `${output.bitLength} bits (${output.bitLength / 8} bytes)` },
        { label: 'Input Size', value: `${output.inputLength} bytes` }
      ],
      copyText: output.hash
    };
  }
});

/**
 * UTF-8 Safe Base64 Helpers
 */
export function utf8ToBase64(str: string, urlSafe = false): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  let b64 = btoa(bin);
  if (urlSafe) {
    b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  return b64;
}

export function base64ToUtf8(b64: string): string {
  let normalized = b64.trim().replace(/-/g, '+').replace(/_/g, '/');
  while (normalized.length % 4 !== 0) {
    normalized += '=';
  }
  const bin = atob(normalized);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

// 2. Base64 Text & File Encoder / Decoder
export const base64Tool = defineTool({
  id: 'base64-text-file-encoder-decoder',
  slug: 'base64-text-file-encoder-decoder',
  title: 'Base64 Text & File Encoder / Decoder',
  summary: 'Convert text, Unicode, emojis, or binary files to and from UTF-8 safe standard or URL-safe Base64.',
  category: 'Cryptography & Security',
  categoryId: 'cryptography-security',
  status: 'ready',
  inputs: [
    {
      id: 'input',
      label: 'Input String',
      type: 'textarea',
      defaultValue: 'नमस्ते',
      placeholder: 'Enter plain text or Base64 string...',
      required: true,
      help: 'Full UTF-8 Unicode, Hindi, Japanese, and emoji support'
    },
    {
      id: 'mode',
      label: 'Operation Mode',
      type: 'select',
      defaultValue: 'encode',
      options: [
        { label: 'Encode to Base64', value: 'encode' },
        { label: 'Decode from Base64', value: 'decode' }
      ]
    },
    {
      id: 'urlSafe',
      label: 'URL-Safe Characters (- and _)',
      type: 'checkbox',
      defaultValue: false,
      help: 'Replaces + with - and / with _ for URL parameters'
    }
  ],
  examples: [
    { label: 'Encode Unicode "नमस्ते"', values: { input: 'नमस्ते', mode: 'encode', urlSafe: false } },
    { label: 'Decode "4KSo4KSu4KS44KWN4KSk4KWH"', values: { input: '4KSo4KSu4KS44KWN4KSk4KWH', mode: 'decode', urlSafe: false } }
  ],
  run(inputs) {
    const raw = String(inputs.input ?? '');
    const mode = String(inputs.mode || 'encode');
    const urlSafe = Boolean(inputs.urlSafe);

    if (mode === 'decode') {
      try {
        const decoded = base64ToUtf8(raw);
        return {
          mode: 'decode',
          result: decoded,
          inputLength: raw.length,
          outputLength: decoded.length
        };
      } catch (e: any) {
        throw new ToolUserError('Invalid Base64', 'The input string contains characters that are not valid Base64.', 'Ensure input is valid Base64.', 'input');
      }
    } else {
      const encoded = utf8ToBase64(raw, urlSafe);
      return {
        mode: 'encode',
        result: encoded,
        inputLength: raw.length,
        outputLength: encoded.length
      };
    }
  },
  present(output) {
    const isEncode = output.mode === 'encode';
    return {
      headline: isEncode ? 'Base64 Encoded Result' : 'Base64 Decoded Text',
      subheadline: `${output.inputLength} chars input → ${output.outputLength} chars output`,
      badge: isEncode ? 'Encoded' : 'Decoded',
      textResult: output.result,
      details: [
        { label: 'Operation', value: isEncode ? 'Encode (UTF-8 to Base64)' : 'Decode (Base64 to UTF-8)' },
        { label: 'Result Length', value: `${output.outputLength} characters` }
      ],
      copyText: output.result
    };
  }
});

// 3. PBKDF2 Password Key Derivation Tester
export const pbkdf2HashTool = defineTool({
  id: 'bcrypt-argon2-pbkdf2-hash-tester',
  slug: 'bcrypt-argon2-pbkdf2-hash-tester',
  title: 'PBKDF2 Password Key Derivation Tester',
  summary: 'Derive cryptographically strong keys using browser WebCrypto PBKDF2 with SHA-256 and configurable salt iterations.',
  category: 'Cryptography & Security',
  categoryId: 'cryptography-security',
  status: 'ready',
  inputs: [
    {
      id: 'password',
      label: 'Password / Passphrase',
      type: 'text',
      defaultValue: 'CorrectHorseBatteryStaple',
      required: true
    },
    {
      id: 'salt',
      label: 'Salt String',
      type: 'text',
      defaultValue: 'random-salt-12345',
      required: true
    },
    {
      id: 'iterations',
      label: 'Iteration Rounds',
      type: 'number',
      defaultValue: 100000,
      min: 1000,
      max: 500000,
      required: true,
      inputMode: 'numeric',
      help: 'OWASP recommends at least 100,000 rounds for PBKDF2-HMAC-SHA256'
    }
  ],
  examples: [
    { label: '100,000 Rounds PBKDF2-SHA256', values: { password: 'CorrectHorseBatteryStaple', salt: 'random-salt-12345', iterations: 100000 } }
  ],
  async run(inputs) {
    const pwd = String(inputs.password || '');
    const saltStr = String(inputs.salt || '');
    const iters = Number(inputs.iterations) || 100000;

    const subtle = globalThis.crypto?.subtle;
    if (!subtle) {
      throw new ToolUserError('WebCrypto Unavailable', 'Browser does not support WebCrypto subtle.', 'Use a modern browser.');
    }

    const pwdBytes = new TextEncoder().encode(pwd);
    const saltBytes = new TextEncoder().encode(saltStr);

    const baseKey = await subtle.importKey('raw', pwdBytes, 'PBKDF2', false, ['deriveBits']);
    const derived = await subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: iters,
        hash: 'SHA-256'
      },
      baseKey,
      256 // 32 bytes
    );

    const hex = Array.from(new Uint8Array(derived)).map(b => b.toString(16).padStart(2, '0')).join('');
    return {
      derivedKeyHex: hex,
      iterations: iters,
      algorithm: 'PBKDF2-HMAC-SHA256',
      salt: saltStr
    };
  },
  present(output) {
    return {
      headline: `Derived Key: ${output.derivedKeyHex}`,
      subheadline: `${output.algorithm} • ${output.iterations.toLocaleString()} rounds`,
      badge: 'PBKDF2-SHA256',
      textResult: output.derivedKeyHex,
      details: [
        { label: 'Derived 256-bit Key', value: output.derivedKeyHex },
        { label: 'Iterations', value: output.iterations.toLocaleString() },
        { label: 'Digest Hash', value: 'SHA-256' },
        { label: 'Salt String', value: output.salt }
      ],
      copyText: output.derivedKeyHex
    };
  }
});
