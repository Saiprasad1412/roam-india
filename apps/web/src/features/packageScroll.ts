export const PACKAGE_SCROLL_KEY='roamPackageResultsScrollV1'
export type ResultsLayout='grid'|'list'
export type ResultsScroll={v:1;layout:ResultsLayout;mode:'page'|'results';offset:number}
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const maxOffset=10_000_000
export function readResultsScroll(state:unknown):ResultsScroll|null{
 if(!record(state))return null
 const value=state[PACKAGE_SCROLL_KEY]
 if(!record(value)||value.v!==1||!['grid','list'].includes(String(value.layout))||!['page','results'].includes(String(value.mode))||typeof value.offset!=='number'||!Number.isFinite(value.offset)||value.offset<0||value.offset>maxOffset)return null
 return {v:1,layout:value.layout as ResultsLayout,mode:value.mode as ResultsScroll['mode'],offset:value.offset}
}
export function captureResultsScroll(y:number,resultTop:number|null,layout:ResultsLayout):ResultsScroll|null{
 if(!Number.isFinite(y)||y<0||y>maxOffset)return null
 const relative=resultTop!==null&&Number.isFinite(resultTop)&&resultTop>=0&&y>=resultTop
 return {v:1,layout,mode:relative?'results':'page',offset:Math.round(relative?y-resultTop!:y)}
}
export function mergeResultsScroll(state:unknown,marker:ResultsScroll):Record<string,unknown>{
 return {...(record(state)?state:{}),[PACKAGE_SCROLL_KEY]:marker}
}
export function restoreResultsY(marker:ResultsScroll,resultTop:number|null,maxY:number):number|null{
 if(!Number.isFinite(maxY)||maxY<0||marker.mode==='results'&&(resultTop===null||!Number.isFinite(resultTop)))return null
 return Math.max(0,Math.min(maxY,marker.offset+(marker.mode==='results'?resultTop!:0)))
}
export function isResultHistoryReturn(navigationType:string|undefined,persisted=false){return persisted||navigationType==='back_forward'}
