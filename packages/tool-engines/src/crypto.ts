export async function generateHash(text: string, algorithm: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512' = 'SHA-256'): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest(algorithm, data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function generateUUID(version: 'v4' | 'v7' | 'nil' = 'v4'): string {
  if (version === 'nil') return '00000000-0000-0000-0000-000000000000';
  if (version === 'v4' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Standard v4 fallback
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export function generatePassword(length = 16, includeSymbols = true, includeNumbers = true, includeUppercase = true): string {
  let charset = 'abcdefghijklmnopqrstuvwxyz';
  if (includeUppercase) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (includeNumbers) charset += '0123456789';
  if (includeSymbols) charset += '!@#$%^&*()_+-=[]{}|;:,.<>?';

  const array = new Uint32Array(length);
  crypto.getRandomValues(array);
  let password = '';
  for (let i = 0; i < length; i++) {
    password += charset[array[i] % charset.length];
  }
  return password;
}

export function base64Encode(text: string): string {
  return btoa(unescape(encodeURIComponent(text)));
}

export function base64Decode(encoded: string): string {
  try {
    return decodeURIComponent(escape(atob(encoded)));
  } catch (err: any) {
    throw new Error('Invalid Base64 string format: ' + err.message);
  }
}

export function urlEncode(text: string): string {
  return encodeURIComponent(text);
}

export function urlDecode(text: string): string {
  return decodeURIComponent(text);
}

export function luhnCheck(cardNumber: string): { valid: boolean; issuer: string } {
  const sanitized = cardNumber.replace(/\D/g, '');
  if (!sanitized) return { valid: false, issuer: 'Unknown' };

  let sum = 0;
  let alternate = false;
  for (let i = sanitized.length - 1; i >= 0; i--) {
    let n = parseInt(sanitized.charAt(i), 10);
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  const valid = (sum % 10 === 0);

  let issuer = 'Unknown';
  if (/^4/.test(sanitized)) issuer = 'Visa';
  else if (/^5[1-5]/.test(sanitized)) issuer = 'Mastercard';
  else if (/^3[47]/.test(sanitized)) issuer = 'American Express';
  else if (/^6(?:011|5)/.test(sanitized)) issuer = 'Discover';

  return { valid, issuer };
}
