/**
 * Client-side cryptographic hash calculator using Web Crypto API
 */
export async function calculateFileHash(
  file: File | Blob,
  algorithm: 'SHA-256' | 'SHA-512' | 'SHA-1' = 'SHA-256'
): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest(algorithm, buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
