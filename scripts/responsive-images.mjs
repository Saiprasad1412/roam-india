import sharp from 'sharp'
import {mkdir,readdir,stat,writeFile} from 'node:fs/promises'
import path from 'node:path'
const cwd=process.cwd()
const root=path.join(cwd,'apps','web','public','images')
const output=path.join(root,'variants')
await mkdir(output,{recursive:true})
const widths={}
const stats=[]
for(const file of (await readdir(root)).filter(f=>/^[a-z0-9-]+\.webp$/.test(f)).sort()){
 const original=path.join(root,file)
 const name=file.slice(0,-5)
 const {width}=await sharp(original).metadata()
 if(!width)continue
 const generated=[]
 const originalBytes=(await stat(original)).size
 for(const target of [480,800,1200].filter(x=>x<width)){
   const dest=path.join(output,name+'-'+target+'.webp')
   await sharp(original).resize({width:target,withoutEnlargement:true}).webp({quality:82,effort:5}).toFile(dest)
   generated.push(target)
   stats.push({name,originalWidth:width,originalBytes,width:target,bytes:(await stat(dest)).size})
 }
 widths[name]={original:width,variants:generated}
}
const data=JSON.stringify(widths,null,2)
await writeFile(path.join(cwd,'apps','web','src','lib','travelImageSources.ts'), '// Generated from existing licensed WebP photos by scripts/responsive-images.mjs.\nconst widths: Record<string,{original:number;variants:number[]}> = '+data+'\nexport function travelImageSources(file:string){\n const base="/images/"+file+".webp"\n const sizes=widths[file]\n if(!sizes)return {src:base,srcSet:undefined}\n return {src:base,srcSet:[...sizes.variants.map(w=>"/images/variants/"+file+"-"+w+".webp "+w+"w"),base+" "+sizes.original+"w"].join(", ")}\n}\n')
console.log(JSON.stringify({originals:Object.keys(widths).length,variants:stats.length,originalBytes:[...new Map(stats.map(x=>[x.name,x.originalBytes])).values()].reduce((a,b)=>a+b,0),sizes:stats.filter(x=>x.width===480).reduce((a,b)=>({bytes:a.bytes+b.bytes,originalBytes:a.originalBytes+b.originalBytes}),{bytes:0,originalBytes:0})},null,2))
await writeFile(path.join(cwd,'.tmp','roam-image-variant-evidence.json'),JSON.stringify(stats,null,2))