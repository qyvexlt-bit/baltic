/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    serverComponentsExternalPackages: ['mysql2'],
    staleTimes: { dynamic: 20, static: 30 }, // grįžtant į ką tik matytą puslapį jis rodomas iškart
  },
};
module.exports = nextConfig;
