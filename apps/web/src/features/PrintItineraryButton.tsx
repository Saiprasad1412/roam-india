'use client'
import {usePackageText} from './packageLocale'
export function PrintItineraryButton(){
 const {tr}=usePackageText();return <button type="button" className="ri-btn ri-btn-primary" onClick={()=>window.print()}>{tr("Print / Save as PDF")}</button>}
