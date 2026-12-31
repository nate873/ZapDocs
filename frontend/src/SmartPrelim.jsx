import {ArrowRight,ScanText,Upload,ClipboardCheck} from "lucide-react"
import {Preview,TileIcon} from "./Marketing"

export function PrelimDiagram(){
  return <div className="sp-diagram">
    <div className="sp-originals"><Preview image="address"/><Preview image="parcel"/></div>
    <div className="sp-connector"><ScanText aria-hidden="true"/><ArrowRight aria-hidden="true"/></div>
    <Preview image="review"/>
  </div>
}
export function PrelimWalkthrough(){
  return <section className="sp-walk zseo-container">
    <div><div><TileIcon icon={Upload}/><h2>Start with an authorized PDF</h2>
      <p>Choose or drop a preliminary title report of up to 10 MB and 40 pages. Confirm you have authorization and understand the report will be sent to OpenAI for extraction before starting.</p></div>
      <Preview image="upload" lazy/></div>
    <div><div><TileIcon icon={ClipboardCheck}/><h2>Check the source before importing</h2>
      <p>Expand a page reference and compare it with the original PDF. In this example the address comes from PDF page 2 and the county and APN from PDF page 4. Correct a suggestion or leave it unchecked.</p>
      <p>Nothing is applied automatically. Select verified fields, confirm the loan document state and create a draft. Review the draft before saving. Vesting, liens and exceptions remain review-only.</p>
      <a href="/resources/prelim-review">Read the verification guide →</a></div>
      <Preview image="review" lazy/></div>
  </section>
}
