import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async redirects() {
    // The page was renamed from "Social Media Organic" to "Social Media"
    return [{ source: '/social-media-organic', destination: '/social-media', permanent: true }];
  },
};

export default nextConfig;
