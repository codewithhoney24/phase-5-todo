/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  images: {
    unoptimized: true
  },
  experimental: {
    // Next.js 16 specific configurations can go here
  }
}

export default nextConfig;