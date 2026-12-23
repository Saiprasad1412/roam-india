import type { NextConfig } from 'next'

const config: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return ['register','login','me','profile','logout'].map(action => ({
      source: '/api/auth/' + action,
      destination: 'http://127.0.0.1:4000/auth/' + action,
    }))
  },
}
export default config
