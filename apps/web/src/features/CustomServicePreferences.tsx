'use client'
import type {CustomPreferences} from '../../../../contracts/trips'
import {useLocale} from '@/lib/locale'
import {doorRequested,vehiclePlanning,cleanCustomPreferences} from './customPreferences'
import {money} from './tours'
const field='mt-1 block w-full min-w-0 rounded-lg border border-ink/25 bg-white p-3'
export function CustomServicePreferences({value,onChange,services,transport,days,travelers}:{value:CustomPreferences;onChange:(p:CustomPreferences)=>void;services:readonly string[];transport:string;days:number;travelers:number}){
 const {t}=useLocale()
 const p=cleanCustomPreferences(value,services,transport,days)
 const change=(patch:Partial<CustomPreferences>)=>onChange({...value,...patch})
 const privateTransport=services.includes('transport')&&transport==='Private'
 return <div className="ri-builder-preferences">
 <h3>{t('Arrangement details','ఏర్పాట్ల వివరాలు')}</h3>
 {services.includes('stay')&&(days>1?<section className="ri-builder-tip"><h4>{t('Room preferences','గది ఎంపికలు')}</h4><div className="ri-builder-fields">
 <label>{t('Travelers per room (planning assumption)','ఒక్కో గదిలో ప్రయాణికులు (అంచనా)')}<select className={field} value={p.roomOccupancy} onChange={e=>change({roomOccupancy:Number(e.target.value) as CustomPreferences['roomOccupancy']})}>{[1,2,3,4].map(n=><option key={n} value={n}>{n}</option>)}</select></label>
 <label>{t('Number of rooms (blank = automatic minimum)','గదుల సంఖ్య (ఖాళీగా ఉంటే కనీస సంఖ్య)')}<input className={field} type="number" min={1} max={12} value={p.roomCount??''} placeholder={String(Math.ceil(travelers/p.roomOccupancy))} onChange={e=>change({roomCount:e.target.value===''?null:Number(e.target.value)})}/></label></div>
 <p>{t('Room capacity and rate are planning assumptions. Extra beds, actual occupancy and property availability require confirmation.','గదిలో సామర్థ్యం, ధర అంచనాలు మాత్రమే. అదనపు పడకలు, అసలు గదుల లభ్యత నిర్ధారించాలి.')}</p></section>:<p className="ri-builder-tip">{t('No overnight stay in a one-day trip; no room allowance is added.','ఒక రోజు ప్రయాణానికి రాత్రి బస లేదు; గది ఖర్చు చేర్చలేదు.')}</p>)}
 {privateTransport&&<section className="ri-builder-tip"><h4>{t('Private vehicle preference','ప్రైవేట్ వాహనం ఎంపిక')}</h4><div className="ri-builder-fields">
 <label>{t('Vehicle type','వాహనం రకం')}<select className={field} value={p.vehicleType} onChange={e=>change({vehicleType:e.target.value as CustomPreferences['vehicleType']})}><option value="sedan">{t('Sedan · up to 4 passengers','సెడాన్ · 4 మంది వరకు')}</option><option value="suv">{t('SUV / MPV · up to 6 passengers','ఎస్‌యూవీ / ఎంపీవీ · 6 మంది వరకు')}</option><option value="minibus">{t('Minibus · up to 10 passengers','మినీబస్ · 10 మంది వరకు')}</option></select></label>
 <label>{t('Vehicles (blank = automatic minimum)','వాహనాల సంఖ్య (ఖాళీగా ఉంటే కనీస సంఖ్య)')}<input className={field} type="number" min={1} max={12} value={p.vehicleCount??''} placeholder={String(Math.ceil(travelers/vehiclePlanning[p.vehicleType].capacity))} onChange={e=>change({vehicleCount:e.target.value===''?null:Number(e.target.value)})}/></label>
 <label>{t('Pickup preference','పికప్ ఎంపిక')}<select className={field} value={p.pickup} onChange={e=>change({pickup:e.target.value as CustomPreferences['pickup']})}><option value="route">{t('Meet at first route stop','మొదటి ప్రదేశంలో కలవండి')}</option><option value="door">{t('Door-to-door pickup · quote needed','ఇంటి వద్ద పికప్ · ధర నిర్ధారించాలి')}</option></select></label>
 <label>{t('Return preference','తిరుగు ప్రయాణ ఎంపిక')}<select className={field} value={p.return} onChange={e=>change({return:e.target.value as CustomPreferences['return']})}><option value="route">{t('Drop at final route stop','చివరి ప్రదేశంలో దింపాలి')}</option><option value="door">{t('Door-to-door return · quote needed','ఇంటి వద్ద దింపాలి · ధర నిర్ధారించాలి')}</option></select></label>
 {doorRequested(p)&&<label>{t('Pickup/return city or locality only','పికప్/తిరుగు ప్రయాణ నగరం లేదా ప్రాంతం మాత్రమే')}<input className={field} maxLength={100} value={p.originCity??''} placeholder={t('e.g. Hyderabad (no home address)','ఉదా. హైదరాబాద్ (ఇంటి చిరునామా వద్దు)')} onChange={e=>change({originCity:e.target.value})}/></label>}</div>
 <p>{t('Vehicle sizes and luggage fit must be confirmed; estimated road-day allowance excludes separate doorstep journeys, tolls and actual provider rates.','వాహన పరిమాణం, సామాను సరిపోవడం నిర్ధారించాలి. అంచనాలో ఇంటి వద్ద పికప్/రిటర్న్ ప్రయాణం, టోల్‌లు, అసలు సరఫరాదారు ధరలు చేర్చలేదు.')}</p>
 {doorRequested(p)&&<p role="status"><strong>{t('Door transfer quote pending; no transfer is reserved.','ఇంటి వద్ద రవాణా ధర ఇంకా నిర్ధారించాలి; రవాణా రిజర్వ్ కాలేదు.')}</strong></p>}</section>}
 {services.includes('transport')&&transport==='Self-arranged'&&<p>{t('Own transport: no road transport allowance or pickup included.','సొంత రవాణా: రవాణా ఖర్చు లేదా పికప్ చేర్చలేదు.')}</p>}
 {services.includes('transport')&&(transport==='Shared'||transport==='Flexible')&&<p>{t('Shared/flexible travel estimate assumes a common route pickup and drop; no vehicle is reserved.','షేర్డ్/సాధారణ ప్రయాణ అంచనాలో మార్గంలోని పికప్, డ్రాప్ మాత్రమే; వాహనం రిజర్వ్ కాలేదు.')}</p>}
 <label>{t('Optional total group budget (INR)','ఐచ్ఛిక మొత్తం బృంద బడ్జెట్ (రూ.)')}<input className={field} type="number" min={1000} max={10000000} value={p.budget??''} onChange={e=>change({budget:e.target.value===''?null:Number(e.target.value)})}/></label>
 </div>
}
export function CustomArrangementSummary({value,services,transport,days,travelers,estimate}:{value:CustomPreferences;services:readonly string[];transport:string;days:number;travelers:number;estimate?:{low:number;high:number}|null}){
 const {t}=useLocale()
 const p=cleanCustomPreferences(value,services,transport,days)
 return <div className="ri-builder-tip">
 {services.includes('stay')&&days>1&&<p>{t('Planned rooms','అంచనా గదులు')}: {p.roomCount??Math.ceil(travelers/p.roomOccupancy)} · {p.roomOccupancy} {t('people per room','గదికి మంది')}</p>}
 {services.includes('transport')&&transport==='Private'&&<><p>{t('Planned vehicles','అంచనా వాహనాలు')}: {p.vehicleCount??Math.ceil(travelers/vehiclePlanning[p.vehicleType].capacity)} × {p.vehicleType} ({vehiclePlanning[p.vehicleType].capacity} {t('passengers max','మంది వరకు')})</p><p>{t('Pickup','పికప్')}: {p.pickup==='door'?t('Door-to-door','ఇంటి వద్ద'):t('First route stop','మొదటి ప్రదేశం')} · {t('Return','తిరుగు ప్రయాణం')}: {p.return==='door'?t('Door-to-door','ఇంటి వద్ద'):t('Final route stop','చివరి ప్రదేశం')}</p>{doorRequested(p)&&<p><strong>{t('Separate transfer quote pending','రవాణా ధర ఇంకా నిర్ధారించాలి')}</strong>{p.originCity?' · '+p.originCity:''}</p>}</>}
 {estimate&&travelers>0&&<p>{t('Estimated per person','ఒక్కరికి అంచనా')}: {money(Math.ceil(estimate.low/travelers))}–{money(Math.ceil(estimate.high/travelers))}</p>}
 {p.budget!==null&&<p>{t('Group budget target','బృంద బడ్జెట్ లక్ష్యం')}: {money(p.budget)}{estimate?' · '+(estimate.low>p.budget?t('Range above target','అంచనా లక్ష్యం కంటే ఎక్కువ'):estimate.high<=p.budget?t('Range within target, exclusions extra','అంచనా లక్ష్యంలో ఉంది, అదనపు ఖర్చులు వేరు'):t('Range overlaps target','అంచనాలో లక్ష్యం ఉంది')):''}</p>}
 </div>
}
