/** Bounded GET covering response headers and body consumption. Never retries a mutation. */
export async function deadlineRead<T>(
 path:string,init:RequestInit,consume:(response:Response)=>Promise<T>,
 timeoutMs=10000,request:typeof fetch=fetch
):Promise<T>{
 if(init.method&&init.method.toUpperCase()!=='GET')throw new Error('Only GET is supported')
 const parent=init.signal,controller=new AbortController()
 const cancelled=()=>controller.abort(parent?.reason)
 if(parent?.aborted)cancelled()
 else parent?.addEventListener('abort',cancelled,{once:true})
 const timer=setTimeout(()=>controller.abort(new DOMException('Request timed out','TimeoutError')),timeoutMs)
 try{
  controller.signal.throwIfAborted()
  const response=await request(path,{...init,method:'GET',signal:controller.signal})
  controller.signal.throwIfAborted()
  const result=await consume(response)
  controller.signal.throwIfAborted()
  return result
 }finally{clearTimeout(timer);parent?.removeEventListener('abort',cancelled)}
}