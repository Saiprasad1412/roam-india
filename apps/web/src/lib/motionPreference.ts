/** Keep explicit smooth-scroll requests consistent with the user's motion preference. */
export function preferredScrollBehavior(reduced?:boolean):ScrollBehavior{
 const shouldReduce=reduced??(typeof window!=='undefined'&&typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)
 return shouldReduce?'auto':'smooth'
}
