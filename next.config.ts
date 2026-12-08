import type { NextConfig } from "next";
import { buildContentSecurityPolicy } from './src/lib/security/content-security-policy';

const nextConfig: NextConfig = {
  allowedDevOrigins: ['127.0.0.1'],
  // Tailwind output is small; inlining it removes the render-blocking stylesheet request
  experimental: {
    inlineCss: true,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()',
          },
          {
            key: 'Content-Security-Policy',
            value: buildContentSecurityPolicy(process.env.NODE_ENV),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
