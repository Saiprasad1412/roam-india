/** Compact bounded catalogue paging, including first/last and the current neighbourhood. */
export type PaginationItem=number|'ellipsis'
export function paginationItems(page:number,pages:number):PaginationItem[]{
 if(!Number.isSafeInteger(pages)||pages<1)return []
 const selected=Math.min(Math.max(1,Number.isSafeInteger(page)?page:1),pages)
 if(pages<=5)return Array.from({length:pages},(_,i)=>i+1)
 const nearby=selected<=3?[1,2,3,4,pages]:selected>=pages-2?[1,pages-3,pages-2,pages-1,pages]:[1,selected-1,selected,selected+1,pages]
 const ordered=[...new Set(nearby)].sort((a,b)=>a-b)
 const items:PaginationItem[]=[]
 ordered.forEach((n,i)=>{if(i&&n-ordered[i-1]>1)items.push(n-ordered[i-1]===2?n-1:'ellipsis');items.push(n)})
 return items
}
export function paginationSummary(page:number,total:number,limit:number){
 if(!Number.isSafeInteger(total)||total<0||!Number.isSafeInteger(limit)||limit<1||!Number.isSafeInteger(page)||page<1)return null
 const pages=Math.max(1,Math.ceil(total/limit))
 return {pages,first:total>0&&page<=pages?(page-1)*limit+1:0,last:page<=pages?Math.min(total,page*limit):0}
}