export type { Tour, CatalogPage } from '../../../../contracts/catalog'
export const money = (amount: number) => '₹' + amount.toLocaleString('en-IN')

export const filters = {
  region: { label: 'Destination', options: ['Kerala','Andhra Pradesh','Telangana'].map(region=>[region,region]) },
  days: { label: 'Duration', options: ['2', '3', '4'].map(d => [d, d + ' days']) },
  budget: { label: 'Budget per person', options: ['8000', '10000', '12000'].map(n => [n, 'Up to ' + money(Number(n))]) },
  sort: { label: 'Sort by', options: [['low', 'Lowest price'], ['high', 'Highest price'], ['short', 'Shortest first'], ['long', 'Longest first']] },
}

export const defaults = { q: '', destination: '', region: '', days: '', budget: '', sort: '' }
export type Criteria = typeof defaults
