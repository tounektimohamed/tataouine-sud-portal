import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@tataouine/shared'],
  images: {
    unoptimized: true,
  },
  async rewrites() {
    const apiBase = process.env.API_INTERNAL_URL || 'http://127.0.0.1:4000';
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiBase}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
