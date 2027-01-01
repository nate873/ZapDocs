import {StateShape} from "./StateArt"
import { ArrowRight, FileText, ClipboardCheck, Layers, Check, MapPin, ListChecks, Scale, FolderOpen, ChevronRight } from "lucide-react"
export function TileIcon({icon:Icon=FileText}) {
  return <span className="mk-icon"><Icon size={23} strokeWidth={1.8} aria-hidden="true"/></span>
}

const screens={
  editor:["loan-information",1345,647,"Loan information","Loan details form with loan name, state and payment fields"],
  portfolio:["loans-list",1343,620,"Loan portfolio","Portfolio search, state filters and loan table"],
  upload:["dashboard-prelim-upload",1362,643,"Dashboard upload","Dashboard PDF uploader with processing consent and extraction controls"],
  review:["prelim-extraction",1364,647,"Extraction review","Property fields and links to supporting PDF pages"],
  address:["prelim-page-02",1224,1584,"PDF page 2 · Property","Preliminary title report showing the example property address"],
  parcel:["prelim-page-04",1224,1584,"PDF page 4 · Parcel","Legal description exhibit with parcel and county information"]
}
export function ProductImage({image,lazy=false}){
  const [file,width,height,,alt]=screens[image]
  return <img width={width} height={height} alt={alt} loading={lazy?"lazy":"eager"}
    decoding="async" src={"/images/marketing/"+file+".webp"}/>
}
export function Preview({detail=false,image=detail?"editor":"portfolio",lazy=false}){
  const [file,,,caption]=screens[image]
  return <figure className="mk-preview">
    <figcaption><i/><i/><i/>{caption} · Anonymized</figcaption>
    <a href={"/images/marketing/"+file+".webp"} aria-label={"View full-size "+caption}>
      <ProductImage image={image} lazy={lazy}/>
    </a>
  </figure>
}

export function Package({state}){
  return <div className="mk-package">
    <StateShape code={state.code}/><div className="mk-label"><MapPin size={17}/>{state.name} · {state.code}</div>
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
    <nav><a href="/interactive-demo">Try interactive demo</a><a href="/demo" className="mk-primary">Book a demo <ArrowRight size={17}/></a>
      <a href="/pricing">Compare pricing</a><a href="/supported-states">State coverage</a></nav></section>
}

export function DocumentGallery(){
  return [
    ["loan-and-security-agreement","Loan and security agreement"],
    ["florida-mortgage","Florida mortgage and security agreement"],
    ["deed-of-trust","Deed of trust"]
  ].map(([file,title])=><figure key={file}>
    <img src={"/images/marketing/"+file+".webp"} alt={title+" · example first page"}
      width={1836} height={2376} loading="eager" decoding="async"/>
  </figure>)
}
