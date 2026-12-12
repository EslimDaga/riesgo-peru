import withBundleAnalyzer from '@next/bundle-analyzer'
import type { NextConfig } from 'next'

const IMMUTABLE = 'public, max-age=31536000, immutable'

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
]

const config: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: { '/api/addresses': ['./public/places.json'] },
  experimental: {
    turbopackChunking: {
      minChunkSize: 60_000,
      maxChunkCountPerGroup: 4,
      maxMergeChunkSize: 400_000,
    },
  },
  headers: () =>
    Promise.resolve([
      { source: '/:path*', headers: securityHeaders },
      { source: '/vendor/:path*', headers: [{ key: 'Cache-Control', value: IMMUTABLE }] },
    ]),
}

export default withBundleAnalyzer({ enabled: process.env.ANALYZE === 'true' })(config)
