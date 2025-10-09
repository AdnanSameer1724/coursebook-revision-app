/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone', // Add this for Vercel
  images: {
    domains: ['localhost'],
    unoptimized: true, // Add this for PDF handling
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
    };
    
    config.resolve.fallback = {
      ...config.resolve.fallback,
      canvas: false,
      fs: false,
    };
    
    return config;
  },
}

module.exports = nextConfig