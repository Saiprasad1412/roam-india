'use client'
import {usePackagePriceText} from './packagePriceLocale'
import type {TourTier} from '../../../../contracts/catalog'
import {packageEstimate} from './packagePricing'
import {money} from './tours'
export function PriceEstimate({price,travellers,tier,compact=false}:{price:number;travellers:number;tier?:TourTier;compact?:boolean}){
 const {locale,tr}=usePackagePriceText()
 const estimate=packageEstimate(price,travellers)
 return <div lang={locale} className={'ri-estimate '+(compact?'ri-estimate-compact':'')}>
   <div aria-live="polite" aria-atomic="true" className="ri-estimate-total"><span>{tr("Estimated package subtotal")}</span><strong>{estimate?money(estimate.subtotal):tr('Choose valid travellers')}</strong><small>{estimate?`${money(estimate.perPerson)} × ${estimate.travellers} ${tr(estimate.travellers===1?'traveller':'travellers')}`:'Select 1–12 travellers'}</small></div>
   <details className="ri-estimate-breakdown"><summary>{tr("Price breakdown")}</summary><dl><div><dt>{tr("Per traveller")}</dt><dd>{money(price)}</dd></div><div><dt>{tr("Package subtotal")}</dt><dd>{estimate?money(estimate.subtotal):'—'}</dd></div><div><dt>{tr("Taxes")}</dt><dd>{tr("Extra, not yet priced")}</dd></div><div><dt>{tr("Pickup & return")}</dt><dd>{tr(tier==='Essential'?'Common pickup included; travel to point extra':tier?'Doorstep pickup quote required':'See reviewed transfer terms; extra costs not quoted')}</dd></div><div><dt>{tr("Optional expenses")}</dt><dd>{tr("Excluded unless listed")}</dd></div><div><dt>{tr("Discounts")}</dt><dd>{tr("None applied")}</dd></div><div><dt>{tr("Final payable")}</dt><dd>{tr("Not quoted")}</dd></div></dl><p>{tr("No real booking or charge. Taxes, additional transfer and optional costs are not included in the estimate.")}</p></details>
 </div>
}
