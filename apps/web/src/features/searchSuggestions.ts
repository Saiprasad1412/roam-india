import {PUBLIC_SEARCH_TERMS} from './recentTravel'

// OSA edit distance includes adjacent transpositions (e.g. "Arkau").
// Only a bounded, plausibly misspelled public term is considered; queries
// are never persisted, sent elsewhere, or used to generate new suggestions.
function distance(a:string,b:string):number{
 const matrix=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i===0?j:j===0?i:0))
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
  matrix[i][j]=Math.min(matrix[i-1][j]+1,matrix[i][j-1]+1,matrix[i-1][j-1]+(a[i-1]===b[j-1]?0:1))
  if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])matrix[i][j]=Math.min(matrix[i][j],matrix[i-2][j-2]+1)
 }
 return matrix[a.length][b.length]
}
const normalized=(term:string)=>term.toLowerCase().trim().replace(/\s+/g,' ')
export function searchSuggestions(query:string):string[]{
 const typed=normalized(query)
 if(!/^[a-z]+(?:[ -][a-z]+)*$/.test(typed)||typed.length<4||typed.length>40)return []
 if(PUBLIC_SEARCH_TERMS.some(term=>normalized(term)===typed))return []
 const max=typed.length<=5?1:2
 return PUBLIC_SEARCH_TERMS
  .map(term=>({term,key:normalized(term)}))
  .filter(({key})=>/^[a-z]+(?:[ -][a-z]+)*$/.test(key)&&Math.abs(key.length-typed.length)<=max)
  .map(({term,key})=>({term,score:distance(typed,key)}))
  .filter(({score})=>score>0&&score<=max)
  .sort((a,b)=>a.score-b.score||a.term.localeCompare(b.term))
  .slice(0,3).map(({term})=>term)
}
