import {useState} from "react"
import {STATES} from "./coverage"
import {track} from "./metrics"
import "./samples.css"

const types={
  "promissory-note":"Promissory note",
  "deed-of-trust":"Deed of trust",
  mortgage:"Mortgage",
  "security-deed":"Security deed",
  "loan-and-security-agreement":"Loan and security agreement",
  guaranty:"Guaranty",
  "lender-disclosure":"Lender disclosure",
  "servicing-agreement":"Servicing agreement"
}
const inventory={
  CA:["deed-of-trust","promissory-note","lender-disclosure","servicing-agreement"],
  FL:["mortgage","promissory-note","loan-and-security-agreement","guaranty"],
  TN:["deed-of-trust","promissory-note","loan-and-security-agreement","guaranty"],
  TX:["deed-of-trust","promissory-note","loan-and-security-agreement","guaranty"],
  GA:["security-deed","promissory-note","loan-and-security-agreement","guaranty"]
}
export function Samples({state="all",doc,compact=false}){
  const available=STATES.filter(({code})=>(state==="all"||code===state)&&(!doc||inventory[code].includes(doc)))
  const [selection,select]=useState(available[0]?.code)
  const current=available.find(item=>item.code===selection)||available[0]
  if(!current)return null
  const pages=doc?[doc]:inventory[current.code]
  return <section className="sample-pages">
    <h2>First-page samples</h2>
    <p>Fictional information from ZapDocs templates. These watermarked pages are for illustration only and cannot be used for signing.</p>
    {available.length>1&&<div role="group" aria-label="Sample state">{available.map(item=><button type="button" key={item.code} aria-pressed={current===item} onClick={()=>select(item.code)}>{item.name}</button>)}</div>}
    <div className="sample-grid">{pages.slice(0,compact?2:pages.length).map(key=>{
      const name=current.name+" "+types[key].toLowerCase()
      return <details key={name} onToggle={e=>{if(e.currentTarget.open)track("sample_viewed")}}>
        <summary>{name}</summary>
        <img src={"/images/samples/"+current.code+"-"+key+".webp"} alt={name+", fictional watermarked first page"} loading="lazy" width="1020" height="1320"/>
      </details>
    })}</div>
    <a href="/interactive-demo">Change the terms in the interactive demo →</a>
  </section>
}