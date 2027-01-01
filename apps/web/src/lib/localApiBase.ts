/** Explicit loopback API origin; hosted mode always uses its co-located service. */
export function localApiBase(environment:Record<string,string|undefined>=process.env){
 const port=environment.ROAM_HOSTED_DEMO==='1'?'4000':environment.TRAVEL_LOCAL_API_PORT==='4003'?'4003':environment.TRAVEL_LOCAL_API_PORT==='4002'?'4002':environment.TRAVEL_LOCAL_API_PORT==='4001'||environment.TRAVEL_LOCAL_API_4001==='1'?'4001':'4000'
 return 'http://127.0.0.1:'+port
}