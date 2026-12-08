export function buildContentSecurityPolicy(environment: string): string {
  const scriptSources = ["'self'", "'unsafe-inline'"];

  if (environment === 'development') {
    scriptSources.push("'unsafe-eval'");
    // @vercel/analytics loads its debug build from this host in development.
    // In production it is served same-origin from /_vercel/insights/script.js.
    scriptSources.push('https://va.vercel-scripts.com');
  }

  return [
    "default-src 'self'",
    `script-src ${scriptSources.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "connect-src 'self'",
    "font-src 'self' data:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
