export function splitSavings(total:string, months:string) {
  if (!/^\d{1,9}(?:\.\d{1,2})?$/.test(total) || !/^([1-9]|[12]\d|3[0-6])$/.test(months)) return
  const [whole, fraction=''] = total.split('.')
  const paise = Number(whole)*100 + Number(fraction.padEnd(2,'0'))
  if (!paise) return
  const count = Number(months)
  const base = Math.floor(paise/count)
  return Array.from({length:count}, (_,i)=>base + Number(i<paise%count))
}

export function inr(paise:number) {
  return '₹'+Math.floor(paise/100).toLocaleString('en-IN')+'.'+String(paise%100).padStart(2,'0')
}
