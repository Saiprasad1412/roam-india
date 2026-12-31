import type {TourTier} from '../../../../contracts/catalog'
import {packageEstimate} from './packagePricing'
import {money} from './tours'
export function PriceEstimate({price,travellers,tier,compact=false}:{price:number;travellers:number;tier?:TourTier;compact?:boolean}){
 const estimate=packageEstimate(price,travellers)
 return <div className={'ri-estimate '+(compact?'ri-estimate-compact':'')}>
   <div aria-live="polite" aria-atomic="true" className="ri-estimate-total"><span>Estimated package subtotal</span><strong>{estimate?money(estimate.subtotal):'Choose valid travellers'}</strong><small>{estimate?`${money(estimate.perPerson)} × ${estimate.travellers} ${estimate.travellers===1?'traveller':'travellers'}`:'Select 1–12 travellers'}</small></div>
   <details className="ri-estimate-breakdown"><summary>Price breakdown</summary><dl><div><dt>Per traveller</dt><dd>{money(price)}</dd></div><div><dt>Package subtotal</dt><dd>{estimate?money(estimate.subtotal):'—'}</dd></div><div><dt>Taxes</dt><dd>Extra, not yet priced</dd></div><div><dt>Pickup &amp; return</dt><dd>{tier==='Essential'?'Common pickup included; travel to point extra':tier?'Doorstep pickup quote required':'See reviewed transfer terms; extra costs not quoted'}</dd></div><div><dt>Optional expenses</dt><dd>Excluded unless listed</dd></div><div><dt>Discounts</dt><dd>None applied</dd></div><div><dt>Final payable</dt><dd>Not quoted</dd></div></dl><p>No real booking or charge. Taxes, additional transfer and optional costs are not included in the estimate.</p></details>
 </div>
}
