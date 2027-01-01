'use client'
import {useEffect,useRef,useState} from 'react'
import {Header} from '@/components/Header'
import {CompactState} from '@/components/CompactState'
import {readOwnerExport,projectProfile,exportSections,exportDescriptions} from '@/features/accountExport'

export default function PrivacyPage(){
 const [profile,setProfile]=useState<ReturnType<typeof projectProfile>>(),[error,setError]=useState(''),[version,retry]=useState(0),[busy,setBusy]=useState(false),[notice,setNotice]=useState('')
 const running=useRef<AbortController|null>(null)
 useEffect(()=>{
  const c=new AbortController()
  setProfile(undefined);setError('')
  fetch('/api/auth/me',{method:'GET',cache:'no-store',credentials:'same-origin',redirect:'error',signal:c.signal}).then(async res=>{
   if(c.signal.aborted)return
   if(res.status===401){location.replace('/login?returnTo=%2Faccount%2Fprivacy');return}
   if(res.status===403){location.replace('/account');return}
   if(!res.ok)throw Error()
   const value=projectProfile(await res.json())
   if(!value)throw Error()
   if(!c.signal.aborted)setProfile(value)
  }).catch(()=>{if(!c.signal.aborted)setError('Could not verify your private account. Try again.')})
  return()=>{c.abort();running.current?.abort()}
 },[version])
 async function download(){
  if(!profile||running.current)return
  const c=new AbortController();running.current=c;setBusy(true);setNotice('');setError('')
  const timeout=setTimeout(()=>c.abort(),45000)
  try{
   const data=await readOwnerExport(profile.id,c.signal)
   if(c.signal.aborted)return
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
   const link=document.createElement('a');link.href=url;link.download='roam-india-account-summary.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
   setNotice('Your account summary download was prepared. Keep the file private.')
  }catch(err){
   setError(err instanceof Error&&err.message==='session'?'Your session changed. Sign in again before exporting.':'The export could not be completed. No partial file was downloaded; try again.')
  }finally{clearTimeout(timeout);running.current=null;setBusy(false)}
 }
 return <><Header/><main id="main-content" tabIndex={-1} className="ri-workflow mx-auto max-w-3xl px-5 py-10">
   <a href="/account" className="text-brand underline">Back to account</a>
   <h1 className="my-5 text-3xl font-semibold">Privacy & your data</h1>
   {!profile?<CompactState kind={error?'error':'loading'} title={error?'Account unavailable':'Checking your account'} description={error||'Verifying access to your private account.'}>{error&&<button type="button" onClick={()=>retry(n=>n+1)}>Try again</button>}</CompactState>:<>
   <section className="ri-panel">
    <h2 className="text-xl font-semibold">Download your account summary</h2>
    <p className="my-3">Request a local JSON file containing only selected records available to your signed-in customer account. Nothing is transmitted to a third party by the export; the browser downloads it directly.</p>
    <ul className="list-disc pl-5 space-y-2"><li>Display name, email and account record ID</li>{exportSections.map(s=><li key={s}>{exportDescriptions[s]}</li>)}</ul>
    <p className="mt-4 text-sm text-muted">This is not a complete data archive. Each list is limited to 500 summary records. Notifications are excluded; review them separately. The file marks truncated lists. No passwords, tokens, provider credentials, payment details, notes, home addresses, or support message bodies are included.</p>
    <button type="button" className="ri-btn ri-btn-primary mt-4" disabled={busy} onClick={()=>void download()}>{busy?'Preparing summary…':'Download account summary (JSON)'}</button>
    {busy&&<p role="status">Reading your own records. Please wait.</p>}{notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{error}</p>}
   </section>
   <section className="ri-panel mt-5">
    <h2 className="text-xl font-semibold">Account deletion</h2>
    <p className="my-3">Permanent account deletion is not available in this local planning preview. Retention requirements and a verified reauthentication process must be defined before destructive deletion is enabled. You can review your records and use Support for a private demo request; this does not delete your account or contact an external provider.</p>
    <a href="/support" className="ri-btn ri-btn-outline">Open local support</a>
   </section>
   <p className="mt-5"><a href="/notifications" className="text-brand underline">View notifications</a> · <a href="/privacy" className="text-brand underline">Read the privacy policy</a> · <a href="/account/security" className="text-brand underline">Account security</a></p>
   </>}
 </main></>
}
