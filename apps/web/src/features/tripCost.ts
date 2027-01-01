export const costCategories=['Travel to starting city','Additional accommodation','Additional meals','Additional local transport','Entry tickets / activity expenses','Taxes / service charges','Other optional expenses','Return transportation'] as const
export function amount(value:string){if(value==='')return null;return /^\d{1,8}$/.test(value)?Number(value):null}
export function tripCost(base:number,values:string[]){if(!Number.isSafeInteger(base)||base<0||values.length!==costCategories.length)return null;const parsed=values.map(amount);if(values.some((value,i)=>value!==''&&parsed[i]===null))return null;const extra=parsed.reduce<number>((sum,value)=>sum+(value??0),0);if(!Number.isSafeInteger(base+extra))return null;return {base,extra,total:base+extra,unknown:parsed.filter(value=>value===null).length}}

/** Anonymous whole-rupee planning allocation; largest remainder, stable input order on ties. */
export function splitKnownSubtotal(total:number,party:number,weights?:readonly number[]){
 if(!Number.isSafeInteger(total)||total<0||!Number.isInteger(party)||party<1||party>12)return null
 const shares=weights??Array<number>(party).fill(1)
 if(shares.length!==party||shares.some(w=>!Number.isInteger(w)||w<0||w>100))return null
 const sum=shares.reduce((a,b)=>a+b,0)
 if(sum<=0)return null
 const denominator=BigInt(sum),value=BigInt(total)
 const rows=shares.map((weight,index)=>{const numerator=value*BigInt(weight);return {index,amount:Number(numerator/denominator),remainder:numerator%denominator}})
 const residual=total-rows.reduce((n,r)=>n+r.amount,0)
 const order=[...rows].sort((a,b)=>a.remainder===b.remainder?a.index-b.index:a.remainder>b.remainder?-1:1)
 for(let i=0;i<residual;i++)order[i].amount++
 return rows.map(row=>row.amount)
}
