// Deduplicate only simultaneous same-page auth reads. No settled response, token, or user data is cached.
export function makeCustomerSessionReader(request:typeof fetch=fetch){
 let inflight:Promise<Response>|undefined
 return async function read(){
   if(!inflight){inflight=request('/api/auth/me',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(8000)}).finally(()=>{inflight=undefined})}
   return (await inflight).clone()
 }
}
export const readCustomerSession=makeCustomerSessionReader()