import type {MetadataRoute} from 'next'
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:'*',allow:'/',disallow:['/account','/trips','/wishlist','/bookings','/checkout','/holds','/payments','/reviews','/notifications','/workspace','/api/']}}}
