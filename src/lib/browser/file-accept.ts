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
