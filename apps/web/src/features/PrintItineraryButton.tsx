'use client'
import {usePackagePageText} from './packagePageLocale'
export function PrintItineraryButton(){
 const {tr}=usePackagePageText();return <button type="button" className="ri-btn ri-btn-primary" onClick={()=>window.print()}>{tr("Print / Save as PDF")}</button>}
