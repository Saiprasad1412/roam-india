import type {PoolClient} from 'pg'
const uuid=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s)
const validTitle=(s:unknown):s is string=>typeof s==='string'&&s.trim().length>=1&&s.trim().length<=60&&!/[\x00-\x1f\x7f@]|https?:|www\.|\d{7,}/i.test(s)
const slug=(s:unknown):s is string=>typeof s==='string'&&s.length<=80&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)
type Args={op:string;collection:string|null;target:string|null;payload:Record<string,unknown>}
export function collectionArgs(read:boolean,query:Record<string,unknown>,body:unknown):Args|undefined{
 const base={collection:null,target:null,payload:{}}
 if(read){if(!Object.keys(query).length)return {...base,op:'list'};if(Object.keys(query).length===1&&uuid(query.id))return {...base,op:'detail',collection:query.id};return}
 if(Object.keys(query).length||!body||typeof body!=='object'||Array.isArray(body))return
 const b=body as Record<string,unknown>,n=Object.keys(b).length,op=b.action
 if(op==='create'&&n===2&&validTitle(b.title))return {...base,op,payload:{title:b.title.trim()}}
 if(!uuid(b.id))return
 if(op==='rename'&&n===3&&validTitle(b.title))return {...base,op,collection:b.id,payload:{title:b.title.trim()}}
 if(op==='archive'&&n===2)return {...base,op,collection:b.id}
 if(op==='add'&&n===4&&(b.kind==='package'||b.kind==='destination')&&slug(b.value))return {...base,op,collection:b.id,payload:{kind:b.kind,value:b.value}}
 if(op==='remove'&&n===3&&uuid(b.target))return {...base,op,collection:b.id,target:b.target}
}
export async function privateCollections(db:PoolClient,user:string,hash:Buffer,read:boolean,query:Record<string,unknown>,body:unknown){
 const args=collectionArgs(read,query,body)
 if(!args)return {status:400}
 const {rows}=await db.query('SELECT private_collection_action($1,$2,$3,$4,$5,$6) AS result',[user,hash,args.op,args.collection,args.target,args.payload])
 return rows[0].result
}
