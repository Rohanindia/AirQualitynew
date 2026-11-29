import type { NextConfig } from 'next';
import { buildSecurityHeaders } from './src/lib/securityHeaders';

const isDevelopment = process.env.NODE_ENV === 'development';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  headers: async () => [{ source: '/(.*)', headers: buildSecurityHeaders(isDevelopment) }],
};

export default nextConfig;
