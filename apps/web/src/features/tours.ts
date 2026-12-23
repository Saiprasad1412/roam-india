export const destinations = [
  { region: 'Kerala', place: 'Alappuzha', aliases: 'Alleppey' },
  { region: 'Andhra Pradesh', place: 'Araku Valley', aliases: 'Vizag Visakhapatnam' },
  { region: 'Telangana', place: 'Hyderabad', aliases: 'Charminar' },
] as const

export const tours = [
  { ...destinations[0], title: 'Alappuzha by boat', days: 2, includes: 'a houseboat stay and lunch',
    id: 'lake-cruise', price: 8500, pickup: 'Alappuzha', stay: 'Houseboat', meals: 'Lunch', transport: 'Boat only', guide: 'Excluded' },
  { ...destinations[0], title: 'Village canals of Alappuzha', days: 3, includes: 'a homestay and guided canoe ride',
    id: 'canal-stay', price: 11500, pickup: 'Kochi', stay: 'Homestay', meals: 'Breakfast', transport: 'Shared van and canoe', guide: 'Canoe ride' },
  { ...destinations[1], title: 'Vizag to Araku Valley', days: 3, includes: 'hotel stays and a coffee estate walk',
    id: 'coffee-walk', price: 9800, pickup: 'Visakhapatnam', stay: 'Hotel', meals: 'Breakfast', transport: 'Shared coach', guide: 'Estate walk' },
  { ...destinations[1], title: 'Araku Valley trails', days: 4, includes: 'a lodge stay and guided hikes from Vizag',
    id: 'hill-trails', price: 14500, pickup: 'Visakhapatnam', stay: 'Lodge', meals: 'Breakfast and dinner', transport: 'Shared jeep', guide: 'Hikes' },
  { ...destinations[2], title: 'Old Hyderabad', days: 2, includes: 'a hotel stay and Charminar walk',
    id: 'old-city', price: 5600, pickup: 'Hyderabad', stay: 'Hotel', meals: 'Excluded', transport: 'Excluded', guide: 'Charminar walk' },
  { ...destinations[2], title: 'Hyderabad food trail', days: 3, includes: 'hotel stays and a tasting tour near Charminar',
    id: 'food-trail', price: 8900, pickup: 'Hyderabad', stay: 'Hotel', meals: 'Breakfast and tastings', transport: 'Shared cab', guide: 'Food walk' },
]

export function findTours(query: string) {
  const words = query.trim().toLowerCase().split(/\s+/)
  return tours.filter(({region, place, aliases, title, pickup}) => {
    const terms = [region, place, aliases, title, pickup].join(' ').toLowerCase()
    return words.every(word => terms.includes(word))
  })
}

export type Tour = typeof tours[number]
export const money = (amount: number) => '₹' + amount.toLocaleString('en-IN')

export const filters = {
  region: { label: 'Destination', options: destinations.map(d => [d.region, d.region]) },
  days: { label: 'Duration', options: ['2', '3', '4'].map(d => [d, d + ' days']) },
  budget: { label: 'Budget per person', options: ['8000', '10000', '12000'].map(n => [n, 'Up to ' + money(Number(n))]) },
  sort: { label: 'Sort by', options: [['low', 'Lowest price'], ['high', 'Highest price'], ['short', 'Shortest first'], ['long', 'Longest first']] },
}

export const defaults = { q: '', region: '', days: '', budget: '', sort: '' }
export type Criteria = typeof defaults

export function listTours({ q, region, days, budget, sort }: Criteria) {
  return findTours(q).filter(t =>
    (!region || t.region === region) && (!days || t.days === Number(days)) &&
    (!budget || t.price <= Number(budget))
  ).sort((a, b) => {
    switch (sort) {
      case 'low': return a.price - b.price
      case 'high': return b.price - a.price
      case 'short': return a.days - b.days
      case 'long': return b.days - a.days
      default: return 0
    }
  })
}
