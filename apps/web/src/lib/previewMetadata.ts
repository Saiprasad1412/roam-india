import type {Metadata} from 'next'
export const siteOrigin='https://roam-india.onrender.com'
// The public launch is a simulation, not actual commercial inventory. Indexing needs a separate production decision.
export function previewMetadata(title:string,description:string,path:string,image='/images/kerala-hero.webp'):Metadata{
 const url=new URL(path,siteOrigin).href
 const cleanTitle=title.replace(/\s*[|\u00b7]\s*Roam India$/i,'').trim()||'Roam India'
 return {title:"Roam India",description,alternates:{canonical:url},robots:{index:false,follow:false},openGraph:{title:cleanTitle+' | Roam India',description,url,siteName:'Roam India',type:'website',images:[{url:new URL(image,siteOrigin).href,alt:'Roam India destination photography'}]},twitter:{card:'summary_large_image',title:cleanTitle+' | Roam India',description,images:[new URL(image,siteOrigin).href]}}
}

// Only identify the demo website. Never emit Product, Offer, Review, rating, inventory or provider markup.
export const previewWebsiteJsonLd = Object.freeze({'@context':'https://schema.org','@type':'WebSite',name:'Roam India',url:siteOrigin,description:'South India travel planning demonstration. No actual travel sale or reservation.'})
export function previewWebsiteJsonLdText(){return JSON.stringify(previewWebsiteJsonLd).replace(/</g,'\\u003c')}
