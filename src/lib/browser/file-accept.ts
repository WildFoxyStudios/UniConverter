/**
 * Mirrors the browser's <input accept> rules so drag-and-drop and paste get the
 * same filtering as the file picker. Accepts MIME types, wildcards (video/*)
 * and extensions (.mp4).
 */
export function parseAccept(accept?: string | string[]): string[] {
  if (!accept) return [];
  const list = Array.isArray(accept) ? accept : accept.split(',');
  return list.map((s) => s.trim().toLowerCase()).filter(Boolean);
}

export function fileMatchesAccept(file: { name: string; type: string }, accept?: string | string[]): boolean {
  const rules = parseAccept(accept);
  if (rules.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

/** Human list of extensions for messages, e.g. "MP4, WEBM, MOV". */
export function describeAccept(accept?: string | string[]): string {
  const ext = parseAccept(accept)
    .filter((r) => r.startsWith('.'))
    .map((r) => r.slice(1).toUpperCase());
  return Array.from(new Set(ext)).join(', ');
}

const EXT_BY_MIME: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/mpeg': 'mp3',
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
  'application/zip': 'zip',
};

/**
 * Makes a download name agree with the bytes inside it, e.g. a WebM result of
 * "clip.mp4" becomes "clip.webm". Names without a known extension are kept.
 */
export function nameForBlobType(fileName: string, mime: string): string {
  const base = (mime || '').split(';')[0].trim().toLowerCase();
  const ext = EXT_BY_MIME[base];
  if (!ext) return fileName;
  const m = fileName.match(/^(.*)\.([a-z0-9]{2,5})$/i);
  if (!m) return `${fileName}.${ext}`;
  const current = m[2].toLowerCase();
  if (current === ext || (ext === 'jpg' && current === 'jpeg')) return fileName;
  const known = new Set([...Object.values(EXT_BY_MIME), 'jpeg', 'mkv', 'avi', 'm4a', 'aac', 'flac']);
  return known.has(current) ? `${m[1]}.${ext}` : fileName;
}
