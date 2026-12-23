export const destinations = [
  { region: 'Kerala', place: 'Alappuzha', aliases: 'Alleppey' },
  { region: 'Andhra Pradesh', place: 'Araku Valley', aliases: 'Vizag Visakhapatnam' },
  { region: 'Telangana', place: 'Hyderabad', aliases: 'Charminar' },
] as const

const tours = [
  { ...destinations[0], title: 'Alappuzha by boat', days: 2, includes: 'a houseboat stay and lunch' },
  { ...destinations[0], title: 'Village canals of Alappuzha', days: 3, includes: 'a homestay and guided canoe ride' },
  { ...destinations[1], title: 'Vizag to Araku Valley', days: 3, includes: 'hotel stays and a coffee estate walk' },
  { ...destinations[1], title: 'Araku Valley trails', days: 4, includes: 'a lodge stay and guided hikes from Vizag' },
  { ...destinations[2], title: 'Old Hyderabad', days: 2, includes: 'a hotel stay and Charminar walk' },
  { ...destinations[2], title: 'Hyderabad food trail', days: 3, includes: 'hotel stays and a tasting tour near Charminar' },
]

export function findTours(query: string) {
  const words = query.trim().toLowerCase().split(/\s+/)
  return tours.filter(({region, place, aliases, title}) => {
    const terms = [region, place, aliases, title].join(' ').toLowerCase()
    return words.every(word => terms.includes(word))
  })
}
