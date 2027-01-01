import React,{type ReactNode} from 'react'
export type LineIconName='chevron-down'|'menu'|'close'|'heart'|'filters'|'search'|'arrow-right'|'arrow-left'|'grid'|'list'|'user'
const shapes:Record<LineIconName,ReactNode>={
 'chevron-down':<path d="m6 9 6 6 6-6"/>,
 menu:<path d="M3 6h18M3 12h18M3 18h18"/>,
 close:<path d="m6 6 12 12M18 6 6 18"/>,
 heart:<path d="M20.8 8.6C20.8 13.5 12 18.7 12 18.7S3.2 13.5 3.2 8.6C3.2 4.5 8.5 3.2 12 7c3.5-3.8 8.8-2.5 8.8 1.6Z"/>,
 filters:<><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="white"/><circle cx="15" cy="17" r="2.5" fill="white"/></>,
 search:<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
 'arrow-right':<path d="M4 12h15m-6-6 6 6-6 6"/>,
 'arrow-left':<path d="M20 12H5m6-6-6 6 6 6"/>,
 grid:<><rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/></>,
 user:<><circle cx="12" cy="8" r="3.4"/><path d="M4.5 20c.4-4.1 3-6 7.5-6s7.1 1.9 7.5 6"/></>,
 list:<path d="M4 6h16M4 12h16M4 18h16"/>
}
/** Decorative line icon. The containing action supplies its accessible name. */
export function LineIcon({name,size=20,className}:{name:LineIconName;size?:number;className?:string}){
 return <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} style={{flexShrink:0,verticalAlign:'middle'}}>{shapes[name]}</svg>
}
