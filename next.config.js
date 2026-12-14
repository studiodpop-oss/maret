/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
    ],
  },
  experimental: {
    optimizePackageImports: [
      'lucide-react',
    ],
  },
  // Pin the tracing root to this project (avoids picking up a lockfile from a parent directory).
  outputFileTracingRoot: __dirname,
}

module.exports = nextConfig
