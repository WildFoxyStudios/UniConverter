/**
 * Universal Developer Encoder/Decoder Engine
 * Client-side bidirectional encoding & decoding for Base64, URL, HTML, Hex, Binary, and JWT
 */

export type CodecMode = 'base64' | 'base64url' | 'url' | 'html' | 'hex' | 'binary' | 'jwt' | 'rot13';

/**
 * UTF-8 safe Base64 encode
 */
export function encodeBase64(str: string, urlSafe: boolean = false): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  let base64 = btoa(binary);
  if (urlSafe) {
    base64 = base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  return base64;
}

/**
 * UTF-8 safe Base64 decode
 */
export function decodeBase64(str: string, urlSafe: boolean = false): string {
  let clean = str.trim();
  if (urlSafe) {
    clean = clean.replace(/-/g, '+').replace(/_/g, '/');
    while (clean.length % 4) {
      clean += '=';
    }
  }
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Hex encode
 */
export function encodeHex(str: string, delimiter: string = ' '): string {
  const bytes = new TextEncoder().encode(str);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(delimiter);
}

/**
 * Hex decode
 */
export function decodeHex(hexStr: string): string {
  const clean = hexStr.replace(/[^0-9a-fA-F]/g, '');
  if (clean.length % 2 !== 0) throw new Error('Invalid Hex string length');

  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.substring(i, i + 2), 16);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Binary encode (8-bit)
 */
export function encodeBinary(str: string, delimiter: string = ' '): string {
  const bytes = new TextEncoder().encode(str);
  return Array.from(bytes)
    .map((b) => b.toString(2).padStart(8, '0'))
    .join(delimiter);
}

/**
 * Binary decode
 */
export function decodeBinary(binStr: string): string {
  const clean = binStr.replace(/[^01]/g, '');
  if (clean.length % 8 !== 0) throw new Error('Binary string must have length divisible by 8');

  const bytes = new Uint8Array(clean.length / 8);
  for (let i = 0; i < clean.length; i += 8) {
    bytes[i / 8] = parseInt(clean.substring(i, i + 8), 2);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * HTML Entities encode
 */
export function encodeHtml(str: string): string {
  return str.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      case "'": return '&#39;';
      default: return char;
    }
  });
}

/**
 * HTML Entities decode
 */
export function decodeHtml(str: string): string {
  const doc = new DOMParser().parseFromString(str, 'text/html');
  return doc.documentElement.textContent || '';
}

/**
 * ROT13
 */
export function rot13(str: string): string {
  return str.replace(/[a-zA-Z]/g, (c) => {
    const code = c.charCodeAt(0);
    const base = code <= 90 ? 65 : 97;
    return String.fromCharCode(((code - base + 13) % 26) + base);
  });
}

/**
 * JWT Inspector (Decodes Header and Payload safely)
 */
export interface JwtDecoded {
  header: any;
  payload: any;
  signature: string;
  isExpired?: boolean;
  expiresAtFormatted?: string;
  issuedAtFormatted?: string;
}

export function decodeJwt(token: string): JwtDecoded {
  const parts = token.trim().split('.');
  if (parts.length < 2) {
    throw new Error('Invalid JWT format (must have at least header.payload.signature)');
  }

  const decodePart = (p: string) => {
    let clean = p.replace(/-/g, '+').replace(/_/g, '/');
    while (clean.length % 4) clean += '=';
    return JSON.parse(decodeURIComponent(escape(atob(clean))));
  };

  const header = decodePart(parts[0]);
  const payload = decodePart(parts[1]);
  const signature = parts[2] || '';

  let isExpired = false;
  let expiresAtFormatted: string | undefined;
  let issuedAtFormatted: string | undefined;

  if (payload.exp && typeof payload.exp === 'number') {
    const expDate = new Date(payload.exp * 1000);
    isExpired = Date.now() > expDate.getTime();
    expiresAtFormatted = expDate.toLocaleString();
  }

  if (payload.iat && typeof payload.iat === 'number') {
    issuedAtFormatted = new Date(payload.iat * 1000).toLocaleString();
  }

  return {
    header,
    payload,
    signature,
    isExpired,
    expiresAtFormatted,
    issuedAtFormatted,
  };
}

/**
 * Execute encoding
 */
export function processEncode(input: string, mode: CodecMode): string {
  if (!input) return '';
  switch (mode) {
    case 'base64':
      return encodeBase64(input, false);
    case 'base64url':
      return encodeBase64(input, true);
    case 'url':
      return encodeURIComponent(input);
    case 'html':
      return encodeHtml(input);
    case 'hex':
      return encodeHex(input);
    case 'binary':
      return encodeBinary(input);
    case 'rot13':
      return rot13(input);
    case 'jwt':
      return 'JWT mode is decode-only for inspection.';
    default:
      return input;
  }
}

/**
 * Execute decoding
 */
export function processDecode(input: string, mode: CodecMode): string {
  if (!input) return '';
  switch (mode) {
    case 'base64':
      return decodeBase64(input, false);
    case 'base64url':
      return decodeBase64(input, true);
    case 'url':
      return decodeURIComponent(input);
    case 'html':
      return decodeHtml(input);
    case 'hex':
      return decodeHex(input);
    case 'binary':
      return decodeBinary(input);
    case 'rot13':
      return rot13(input);
    case 'jwt': {
      const decoded = decodeJwt(input);
      return JSON.stringify(
        {
          header: decoded.header,
          payload: decoded.payload,
          signature: decoded.signature,
          isExpired: decoded.isExpired,
          expiresAt: decoded.expiresAtFormatted,
          issuedAt: decoded.issuedAtFormatted,
        },
        null,
        2
      );
    }
    default:
      return input;
  }
}
