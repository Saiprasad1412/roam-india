import {readdir} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const root=new URL('../',import.meta.url)
const web=new URL('apps/web/',root)
const files=(await readdir(web)).filter(name=>name.endsWith('.test.ts')).sort().map(name=>fileURLToPath(new URL(name,web)))
if(!files.length)throw new Error('No web unit tests found')
const result=spawnSync(process.execPath,[fileURLToPath(new URL('node_modules/tsx/dist/cli.mjs',root)),'--test',...files],{cwd:fileURLToPath(root),stdio:'inherit'})
if(result.error)throw result.error
process.exitCode=result.status??1
