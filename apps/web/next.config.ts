import type { NextConfig } from 'next'

const config: NextConfig = {
  // Development request URLs may include a one-time authorization code.
  logging: false,
  distDir: process.env.TRAVEL_BUILD_DIR || ".next",
  reactStrictMode: true,
  async rewrites() {
    const auth = ['payments','reviews','workspace/support/reviews','security','notifications','test-review','workspace/finance/test-reviews','holds','group-reservations','payment-config','test-payment','workspace/marketing/demo-campaigns','workspace/support/demo-cases','workspace/ops/demo-fulfilment','workspace/finance/demo-report','workspace/partner/packages','workspace/partner-applications','workspace/admin/catalog','partner-application','workspace','workspace/login','support','bookings','trips','wishlist','register','login','me','profile','logout','google/status','google/start','google/callback'].map(action => ({
      source: '/api/auth/' + action,
      destination: 'http://127.0.0.1:4000/auth/' + action,
    }))
    return [...auth, {source:'/api/ready', destination:'http://127.0.0.1:4000/ready'}, {source:'/api/group-departures',destination:'http://127.0.0.1:4000/group-departures'}, {source:'/api/group-departures/:id',destination:'http://127.0.0.1:4000/group-departures/:id'}, {source:'/api/planner',destination:'http://127.0.0.1:4000/planner'}, {source:'/api/departures/:slug',destination:'http://127.0.0.1:4000/departures/:slug'}, {source:'/api/services/:path*', destination:'http://127.0.0.1:4000/services/:path*'}, {source:'/api/destinations/:path*', destination:'http://127.0.0.1:4000/destinations/:path*'}, {source:'/api/packages/:path*', destination:'http://127.0.0.1:4000/packages/:path*'}]
  },
}
export default config
