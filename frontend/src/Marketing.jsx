import { ArrowRight, FileText, ClipboardCheck, Layers, Check, MapPin, ListChecks, Scale, FolderOpen, ChevronRight } from "lucide-react"
import dashboard from "./assets/optimized/loanscreen-1280.webp"
import smallDashboard from "./assets/optimized/loanscreen-480.webp"
import editor from "./assets/optimized/loanscreen2-1280.webp"
import smallEditor from "./assets/optimized/loanscreen2-480.webp"

export function TileIcon({icon:Icon=FileText}) {
  return <span className="mk-icon"><Icon size={23} strokeWidth={1.8} aria-hidden="true"/></span>
}

export function Preview({detail=false}){
  return <figure className="mk-preview">
    <figcaption><i/><i/><i/>{detail?"Loan information":"ZapDocs dashboard"}</figcaption>
    <img src={detail?editor:dashboard} srcSet={(detail?smallEditor:smallDashboard)+" 480w, "+(detail?editor:dashboard)+" 1280w"}
      sizes="(max-width:850px) 92vw, 540px" alt={detail?"ZapDocs loan record editor with transaction details":"Saved loans in the ZapDocs dashboard"}/>
  </figure>
}

export function Package({state}){
  return <div className="mk-package">
    <div className="mk-label"><MapPin size={17}/>{state.name} · {state.code}</div>
    <h2>Available documents</h2>
    <ul>{state.docs.map(doc=><li key={doc}><Check size={17}/>{doc}</li>)}</ul>
    <small>{state.note}</small>
  </div>
}

export function Steps({items}){
  return <div className="mk-steps">{items.map(([title,text],i)=>
    <article key={title}><TileIcon icon={[FolderOpen,Layers,ClipboardCheck][i%3]}/>
      <small>Step {i+1}</small><h3>{title}</h3><p>{text}</p>
      {i<items.length-1&&<ChevronRight className="mk-next" aria-hidden="true"/>}
    </article>)}</div>
}

export function Checklist({compare=false}){
  return <div className="mk-package">
    <TileIcon icon={compare?Scale:ListChecks}/>
    <h2>{compare?"Compare on the same file":"Closing checklist"}</h2>
    <ul>{(compare?["State and loan type","Included documents","Redraws and review","Total cost per closing"]:
      ["Confirm parties and terms","Match title and exhibits","Reconcile settlement figures","Track signing and recording"]).map(x=><li key={x}><Check size={18}/>{x}</li>)}</ul>
  </div>
}

export function ActionBand(){
  return <section className="mk-action"><div><h2>See ZapDocs in action</h2>
    <p>Explore document generation for your loan type and state.</p></div>
    <nav><a href="/demo" className="mk-primary">Book a demo <ArrowRight size={17}/></a>
      <a href="/pricing">Compare pricing</a><a href="/supported-states">State coverage</a></nav></section>
}
