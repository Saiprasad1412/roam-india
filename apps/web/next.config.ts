import type { NextConfig } from 'next'

// Alternate API only for isolated local review; normal and hosted builds stay on port 4000.
const localApiPort=process.env.TRAVEL_LOCAL_API_PORT==='4002'?'4002':process.env.TRAVEL_LOCAL_API_4001==='1'?'4001':'4000'
const apiBase='http://127.0.0.1:'+(process.env.ROAM_HOSTED_DEMO==='1'?'4000':localApiPort)
const config: NextConfig = {
  // Development request URLs may include a one-time authorization code.
  logging: false,
  distDir: process.env.TRAVEL_BUILD_DIR || ".next",
  reactStrictMode: true,
  async rewrites() {
    const auth = ['payments','reviews','workspace/support/reviews','security','notifications','test-review','workspace/finance/test-reviews','holds','group-reservations','payment-config','test-payment','workspace/marketing/demo-campaigns','workspace/support/demo-cases','workspace/ops/demo-fulfilment','workspace/finance/demo-report','workspace/partner/packages','workspace/partner-applications','workspace/admin/catalog','partner-application','workspace','workspace/login','support','bookings','trips','wishlist','register','login','me','profile','logout','google/status','google/start','google/callback'].map(action => ({
      source: '/api/auth/' + action,
      destination: apiBase+'/auth/' + action,
    }))
    return [...auth, {source:'/api/ready', destination:apiBase+'/ready'}, {source:'/api/group-departures',destination:apiBase+'/group-departures'}, {source:'/api/group-departures/:id',destination:apiBase+'/group-departures/:id'}, {source:'/api/planner',destination:apiBase+'/planner'}, {source:'/api/departures/:slug',destination:apiBase+'/departures/:slug'}, {source:'/api/services/:path*', destination:apiBase+'/services/:path*'}, {source:'/api/destinations/:path*', destination:apiBase+'/destinations/:path*'}, {source:'/api/packages/:path*', destination:apiBase+'/packages/:path*'}]
  },
}
export default config
