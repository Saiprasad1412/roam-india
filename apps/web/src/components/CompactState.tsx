import type {ReactNode} from 'react'
import styles from './CompactState.module.css'

type StateKind='loading'|'error'|'empty'
export function CompactState({kind,title,description,children,level=2}:{kind:StateKind;title:string;description:string;children?:ReactNode;level?:1|2|3}){
  const Heading=level===1?'h1':level===2?'h2':'h3'
  const path=kind==='error'?'M12 8v5m0 4h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z':kind==='loading'?'M12 3v3m9 6h-3m-6 9v-3m-9-6h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1':'M4 4h16v16H4zM7 9h10m-10 4h6'
  return <div className={styles.panel} data-state={kind}>
    <div className={styles.icon} aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" width="24" height="24" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg></div>
    <div className={styles.message} role={kind==='error'?'alert':'status'} aria-atomic="true"><Heading>{title}</Heading><p>{description}</p></div>
    {children&&<div className={styles.actions}>{children}</div>}
  </div>
}
