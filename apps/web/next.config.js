/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@banao/shared-types', '@banao/tool-registry', '@banao/tool-engines'],
  experimental: {
    // optimize packages
  }
};

module.exports = nextConfig;
