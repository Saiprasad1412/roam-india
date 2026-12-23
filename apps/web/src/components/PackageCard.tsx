import { SaveButton } from '@/features/Wishlist'
import { useRef } from 'react'
import { money, type Tour } from '@/features/tours'
import { TravelPhoto } from './TravelPhoto'

const facts = [
  ['Stay', 'stay'], ['Meals', 'meals'], ['Local transport', 'transport'], ['Guide', 'guide'],
] as const

const terms = 'Only listed services are included. Travel to the pickup city and taxes are excluded. Availability is unconfirmed.'

export function PackageCard({ tour, checked, full, toggle }: {
  tour: Tour, checked: boolean, full: boolean, toggle: () => void
}) {
  return <article className="flex flex-col rounded-xl border border-ink/10 bg-white shadow-sm">
    <div className="relative aspect-[1.85] overflow-hidden rounded-t-xl">
      <TravelPhoto region={tour.region}/>
      <span className="absolute bottom-3 left-4 rounded bg-ink/90 px-3 py-1 text-sm font-medium text-white">
        {tour.days} days · {tour.days - 1} {tour.days === 2 ? 'night' : 'nights'}
      </span>
    </div>
    <div className="flex flex-1 flex-col p-5">
      <p className="text-xs font-bold tracking-widest text-brand uppercase">{tour.region}</p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight"><a href={`/packages/${tour.slug}`} className="hover:underline">{tour.title}</a></h2>
      <p className="mt-1 text-sm text-muted">Pickup in {tour.pickup}</p>
      <p className="my-4"><strong className="text-2xl">{money(tour.price)}</strong> / person</p>
      <a href={`/packages/${tour.slug}`} className="mb-3 text-sm font-semibold text-brand underline" aria-label={`View details for ${tour.title}`}>View details →</a>
      <SaveButton tour={tour}/>
      <details className="mt-auto border-t border-ink/10 text-sm">
        <summary className="cursor-pointer py-3 font-semibold text-brand">Demo inclusions &amp; exclusions</summary>
        <p>Includes {tour.includes}.</p>
        <dl className="my-3 space-y-1">
          {facts.map(([label, key]) => <div key={key} className="flex justify-between gap-3">
            <dt>{label}</dt><dd className="text-right font-medium">{tour[key]}</dd>
          </div>)}
        </dl>
        <p className="mb-3 text-muted">{terms}</p>
      </details>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg bg-canvas px-3 text-sm font-semibold has-checked:bg-brand/10 has-disabled:cursor-default">
        <input id={'compare-' + tour.id} type="checkbox" checked={checked} disabled={!checked && full} onChange={toggle}
          className="size-5 accent-brand"/>
        {checked ? 'Selected' : full ? 'Comparison full' : 'Compare'}
        <span className="sr-only">{tour.title}</span>
      </label>
    </div>
  </article>
}

export function CompareTray({ selected, remove }: { selected: Tour[], remove: (id: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [first, second] = selected
  if (!first) return null
  return <aside aria-label="Selected packages" className="sticky bottom-0 z-10 border-t border-ink/15 bg-white shadow-lg">
    <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3 lg:px-10">
      <div className="min-w-0">
        <p role="status" className="text-sm font-semibold">{second ? '2 of 2 selected' : 'Select one more package'}</p>
        <div className="flex flex-col sm:flex-row sm:gap-5">
          {selected.map(t => <button key={t.id} onClick={() => remove(t.id)} aria-label={'Remove ' + t.title}
            className="flex min-w-0 items-center gap-2 py-1 text-left text-sm text-brand hover:underline">
            <span className="truncate">{t.title}</span> ×
          </button>)}
        </div>
      </div>
      {second && <button onClick={() => dialog.current?.showModal()}
        className="rounded-lg bg-brand px-5 py-3 font-semibold text-white hover:bg-ink">Compare</button>}
    </div>
    {second && <dialog ref={dialog} aria-labelledby="compare-title"
      className="m-auto max-h-[90dvh] w-[94vw] max-w-2xl overflow-auto rounded-xl bg-white px-4 pb-6 text-ink backdrop:bg-ink/60 sm:px-7">
      <form method="dialog" className="sticky top-0 flex items-center justify-between gap-2 bg-white py-4">
        <h2 id="compare-title" className="text-xl font-semibold">Demo comparison</h2>
        <button className="p-2 font-semibold text-brand underline">Close</button>
      </form>
      <p className="mb-4 text-sm">Price difference per person · <strong>{money(Math.abs(first.price - second.price))}</strong>. Shading marks differences.</p>
      <table className="w-full table-fixed text-left text-sm wrap-anywhere [&_th]:p-2 [&_td]:p-2">
        <thead><tr><th scope="col">Package</th>{selected.map(t => <th scope="col" key={t.id}>{t.title}</th>)}</tr></thead>
        <tbody>{([['Total / person', 'price'], ['Days', 'days'], ['Pickup', 'pickup'], ...facts] as const).map(([label, key]) =>
          <tr key={key} className={first[key] !== second[key] ? 'bg-brand/10 border-b border-white' : ''}>
            <th scope="row">{label}</th>
            {selected.map(t => <td key={t.id}>{key === 'price' ? money(t.price) : t[key]}</td>)}
          </tr>)}</tbody>
      </table>
      <p className="mt-4 text-sm text-muted">{terms}</p>
    </dialog>}
  </aside>
}
