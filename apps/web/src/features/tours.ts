export type { Tour, CatalogPage } from '../../../../contracts/catalog'
export const money = (amount: number) => '₹' + amount.toLocaleString('en-IN')

export const filters = {
  region: { label: 'Destination', options: ['Kerala','Andhra Pradesh','Telangana','Karnataka','Tamil Nadu'].map(region=>[region,region]) },
  days: { label: 'Duration', options: ['1','2','3','4','5','6','7'].map(d => [d, d + (d==='1'?' day':' days')]) },
  budget: { label: 'Budget per person', options: ['5000','10000','15000','20000','30000'].map(n => [n, 'Up to ' + money(Number(n))]) },
  sort: { label: 'Sort by', options: [['low', 'Lowest price'], ['high', 'Highest price'], ['short', 'Shortest first'], ['long', 'Longest first']] },
}

export const defaults = { q: '', destination: '', region: '', days: '', budget: '', sort: '' }
export type Criteria = typeof defaults
