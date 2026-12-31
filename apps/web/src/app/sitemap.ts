import type {MetadataRoute} from 'next'
// No inventory or account page should be advertised to crawlers while this is a demo.
// Enable a public, factual editorial sitemap only after production readiness has been separately reviewed.
export default function sitemap():MetadataRoute.Sitemap{return []}
