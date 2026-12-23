import type { NextConfig } from 'next'

const config: NextConfig = {
  // Development request URLs may include a one-time authorization code.
  logging: false,
  reactStrictMode: true,
  async rewrites() {
    return ['register','login','me','profile','logout','google/status','google/start','google/callback'].map(action => ({
      source: '/api/auth/' + action,
      destination: 'http://127.0.0.1:4000/auth/' + action,
    }))
  },
}
export default config
