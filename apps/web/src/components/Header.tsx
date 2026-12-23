import { useRef, useState } from 'react'
import { brand } from '../lib/brand'

export function Header({ browse }: { browse: () => void }) {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const account = useRef<HTMLDialogElement>(null)
  return <header className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-center justify-between px-5 py-5 lg:px-10"
    onKeyDown={event => {
      if (open && event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }}>
    <span className="flex items-center gap-2 text-2xl font-bold tracking-tight">
      <svg width="38" height="36" viewBox="0 0 38 36" aria-hidden="true">
        <circle cx="23" cy="12" r="10" fill="var(--color-accent)"/>
        <path d="M1 23Q11 1 21 19L28 14L37 23ZM2 27Q11 23 20 27T36 27M7 32Q13 29 20 32T32 32" fill="var(--color-brand)" stroke="var(--color-brand)" strokeWidth="2"/>
      </svg>{brand.name}
    </span>
    <button ref={toggle} aria-expanded={open} aria-controls="navigation" className="p-3 lg:hidden"
      onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
    <nav id="navigation" aria-label="Main" onClick={() => setOpen(false)}
      className={`${open ? 'flex' : 'hidden'} w-full flex-col text-sm font-semibold lg:flex lg:w-auto lg:flex-row lg:items-center lg:gap-7 [&>*]:p-3 [&>*]:text-left`}>
      <a href="#destinations">Destinations</a>
      <button onClick={browse}>Tour packages</button>
      <a href="#guide">How it works</a>
      <button className="rounded-full border border-brand/40 text-brand" onClick={() => account.current?.showModal()}>Account · Preview</button>
    </nav>
    <dialog onClose={() => {
      if (toggle.current?.offsetWidth) toggle.current.focus()
    }} ref={account} aria-labelledby="account-title" className="m-auto max-w-xs rounded-2xl p-7 backdrop:bg-black/50">
      <h2 id="account-title" className="font-semibold text-2xl">Account preview</h2>
      <p className="my-4">Explore demo tours as a guest. Sign-in and saved trips are unavailable.</p>
      <form method="dialog"><button className="rounded-lg bg-brand px-5 py-3 text-white">Close</button></form>
    </dialog>
  </header>
}
