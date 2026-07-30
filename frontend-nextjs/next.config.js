const withNextIntl = require('next-intl/plugin')('./i18n.js');

const isDevelopment = process.env.NODE_ENV === 'development';
const publicApiUrl = String(process.env.NEXT_PUBLIC_API_URL || '').trim();
const configuredBackend =
  process.env.API_BACKEND_URL ||
  publicApiUrl ||
  'http://localhost:5000';
const backend = /^https?:\/\//i.test(configuredBackend)
  ? configuredBackend
  : `http://${configuredBackend}`;

try {
  new URL(backend);
} catch {
  throw new Error('API_BACKEND_URL must be a valid URL or host:port value.');
}

let publicApiOrigin = '';
if (publicApiUrl) {
  try {
    publicApiOrigin = new URL(publicApiUrl).origin;
  } catch {
    throw new Error('NEXT_PUBLIC_API_URL must be empty or a valid absolute URL.');
  }
}

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data:${publicApiOrigin ? ` ${publicApiOrigin}` : ''}`,
  "font-src 'self' data:",
  `connect-src 'self'${publicApiOrigin ? ` ${publicApiOrigin}` : ''}${isDevelopment ? ' http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:*' : ''}`,
  "media-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  ...(isDevelopment ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-XSS-Protection', value: '0' },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  { key: 'Origin-Agent-Cluster', value: '?1' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  },
  ...(
    isDevelopment
      ? []
      : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
  ),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // All pages use client-side auth/cart — no static prerendering needed
  poweredByHeader: false,
  // Keep dev and production artifacts separate so `next build` cannot corrupt
  // a running development server's chunk manifest.
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  images: {
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: publicApiOrigin
      ? [
          {
            protocol: new URL(publicApiOrigin).protocol.slice(0, -1),
            hostname: new URL(publicApiOrigin).hostname,
            port: new URL(publicApiOrigin).port,
            pathname: '/uploads/**',
          },
        ]
      : [],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${backend.replace(/\/$/, '')}/api/:path*`,
      },
      {
        source: '/uploads/:path*',
        destination: `${backend.replace(/\/$/, '')}/uploads/:path*`,
      },
    ];
  },
};

module.exports = withNextIntl(nextConfig);
