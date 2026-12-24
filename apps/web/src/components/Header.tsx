'use client'

import { useRef, useState } from 'react'
import { brand } from '../lib/brand'

export function Header() {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  return <header className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-center justify-between px-5 py-5 lg:px-10"
    onBlur={event=>{if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)}}
    onKeyDown={event => {
      if (open && event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }}>
    <a href="/" className="flex items-center gap-2 text-2xl font-bold tracking-tight">
      <svg width="38" height="36" viewBox="0 0 38 36" aria-hidden="true">
        <circle cx="23" cy="12" r="10" fill="var(--color-accent)"/>
        <path d="M1 23Q11 1 21 19L28 14L37 23ZM2 27Q11 23 20 27T36 27M7 32Q13 29 20 32T32 32" fill="var(--color-brand)" stroke="var(--color-brand)" strokeWidth="2"/>
      </svg>{brand.name}
    </a>
    <button ref={toggle} aria-expanded={open} aria-controls="navigation" className="p-3 lg:hidden"
      onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
    <nav id="navigation" aria-label="Main" onClick={() => setOpen(false)}
      className={`${open ? 'flex' : 'hidden'} w-full flex-col text-sm font-semibold lg:flex lg:w-auto lg:flex-row lg:items-center lg:gap-2 xl:gap-6 [&>*]:p-3 [&>*]:text-left`}>
      <a href="/destinations">Destinations</a>
      <a href="/packages">Tour packages</a>
      <a href="/services">Services</a>
      <a href="/planner">Trip planner</a>
      <a href="/#guide">How it works</a>
      <a className="rounded-full border border-brand/40 text-brand" href="/account">Account</a>
    </nav>
  </header>
}
