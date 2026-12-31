import {ArticleCard,MoreReading,topicFor,topics,published,duration} from "./Insights"
import { ArrowRight, Bookmark, BookOpen, Building2, Calculator as CalculatorIcon, CalendarDays, CalendarRange, ChartPie, ChevronRight, CircleHelp, ClipboardList, FileCheck, Files, House, Layers, PanelsTopLeft, Percent, RotateCcw, Scale, ScanText, Search, Sigma, Users, Wallet, Workflow } from "lucide-react"
import { ActionBand, Checklist, Preview, Steps, TileIcon } from "./Marketing"
import { ComparisonTable } from "./Highlights"
import {usePublicPlans} from "./usePublicPlans.js"
import { useState } from "react"
import { canonicalUrl, brandTitle, useSiteSeo } from "./SiteSeo"
import { estimatePlanCost } from "./plans.js"
import { tools, calculate } from "./calculations"
import { guides } from "./guides"
import { track } from "./metrics"
import "./library.css"
export { Highlights } from "./Highlights"

const solutions = {
  "/small-lenders":["Loan document software for small lenders",
    "Prepare occasional private loans from a saved record and choose a package based on the property state.",
    "For a two-person office, start with one repeat lender profile. Check the current legal name and address before reusing it. Enter the approved terms and give the second reviewer the note and security instrument together.",
    "A fictional Florida lender preparing three rentals in one month can compare three individual packages with a monthly allowance. Factor in the time to check each mortgage exhibit even when the lender stays the same.",
    "Do I need a monthly plan?", "Check pricing for per-package availability. Confirm which standalone forms your access includes.", "/tools/loan-document-preparation-cost-calculator"],
  "/investor-documents":["Investor document preparation for private loans",
    "Organize lender details alongside the loan and prepare eligible lender disclosures and servicing agreements for California and Florida.",
    "Start with approved funding instructions. Match legal names, contributions and contact information to the transaction. Select the available standalone output and check it against the note before distribution.",
    "For a fictional $400,000 California loan with two funding sources, reconcile $150,000 and $250,000 to the total. Confirm who is named as lender and which disclosure each party should receive with your reviewer.",
    "Does this distribute payments?", "ZapDocs prepares drafts. Arrange collection, allocation and reporting with your servicing provider.", "/resources/multiple-investors"],
  "/loan-closing-documents":["Loan closing document preparation",
    "Turn approved terms into reviewable drafts and organize the handoff to title, settlement and servicing.",
    "Start with party authority and the approved title file. Match the property state to its package. Check dates and payment terms across the note and security instrument, then compare the legal exhibit with the title instructions.",
    "A fictional Georgia LLC changes its authorized signer one day before closing. Update the saved record, regenerate the combined package and inspect signature blocks on the secured note and security deed before releasing a replacement.",
    "Is generation the last step?", "Have counsel review the drafts and coordinate signing and recording with the appropriate professionals.", "/resources/closing-checklist"],
  "/dossdocs-alternative":["ZapDocs vs. DossDocs for private lenders",
    "Compare DossDocs business-purpose and investor questionnaires with the saved-loan workflow in ZapDocs.",
    "Test a typical loan and a late change. Ask each vendor to demonstrate a corrected closing date, a new lender allocation and the final exported package. Compare the list of included forms and the price of additional outputs.",
    "For a California broker, price the closing file and investor paperwork separately. A package price alone may omit the individual forms the broker needs.",
    "Are these interchangeable packages?", "Check state coverage, transaction eligibility, included forms and redraw terms before comparing totals.", "/investor-documents"],
  "/best-loan-document-software-for-small-lenders":["Best loan document software for small private lenders",
    "The best fit depends on which steps your team handles. Start with required forms, then compare time and effective cost on the same file.",
    "For occasional closings, check per-file pricing and redraw terms. For recurring loans, measure how quickly a saved participant can be verified and reused. Require a successful test of every essential output before scoring convenience.",
    "A fictional lender closes two loans in January and ten in June. For each month, multiply the per-file rate by volume and compare the result with a plan that covers the entire month. Compare both months and confirm current availability.",
    "When should I look at servicing software?", "If your priority is collecting payments or maintaining investor ledgers, evaluate servicing functionality separately.", "/resources/software-selection"]
}
export const library = {
  "/tools":["Free private lending calculators","Estimate interest, leverage, loan fees and document preparation costs with transparent formulas and worked examples."],
  "/resources":["Private lending resource center","Search practical guides to loan terms, closing documents, title reports and private lending operations."],
  ...solutions
}
for(const [slug,tool] of Object.entries(tools)) library["/tools/"+slug+"-calculator"]=[tool[0]+" calculator",tool[2],tool]
for(const [slug,guide] of Object.entries(guides)) library["/resources/"+slug]=[guide[1],guide[2],guide]

const money = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"})
const topicIcons = {Closing:ClipboardList, Operations:Layers, Documents:Files, "Loan terms":Percent}
const guideIcons = {"prelim-review":ScanText,"multiple-investors":Users,"software-selection":PanelsTopLeft,
  "mortgage-vs-deed":Scale,"preparation-costs":Wallet,"california-mlds":FileCheck,"automation":Workflow}
const toolIcons = {"hard-money":Building2,"interest-only-payment":CalendarDays,"balloon-payment":ChartPie,
  "prepaid-interest":CalendarRange,"loan-to-value":House,"origination-fee":Percent,"loan-document-preparation-cost":Wallet}


function Costs({values,manual}){
  const {plans}=usePublicPlans()
  const [volume,,hourly,,remaining]=values.map(Number)
  return <section className="mk-costs"><h2>Monthly software and review costs</h2>
    <p>Proposed rates are estimates pending live checkout confirmation. Positive savings mean a lower estimated cost.</p>
    <div className="mk-cards">{plans.map(plan=>{
      const fee=estimatePlanCost(plan,volume)
      const total=fee+volume*hourly*remaining
      return <article key={plan.id}><small>{plan.live?"Available":"Proposed"} · {money.format(plan.rate)}/{plan.unit}</small>
        <h3>{plan.name}</h3>{fee===null?"Confirm allowance or request a quote":<>
          <strong>{money.format(total)} total</strong><p>{money.format(manual-total)} savings</p></>}</article>
    })}</div></section>
}
function Breakdown({tool,results,values}){
  const [first,second,total]=Object.values(results)
  let parts
  if(tool===tools["hard-money"]) parts=[["Term interest",total-second],["Upfront points",second]]
  if(tool===tools["balloon-payment"]) parts=[["Installment",first],["Balloon",second]]
  if(tool===tools["loan-to-value"] && first<=100) parts=[["Loan",Number(values[0])],["Remaining value",values[1]-values[0]]]
  if(tool===tools["loan-document-preparation-cost"]) parts=[["Labor",values[0]*values[1]*values[2]],["Other costs",values[0]*values[3]]]
  if(!parts) return null
  const sum=parts[0][1]+parts[1][1]
  if(!sum) return null
  return <div className="mk-chart">
    <div aria-hidden="true" style={{"--share":100*parts[0][1]/sum+"%"}}/>
    <ul>{parts.map(([key,n])=><li key={key}>{key} <b>{money.format(n)}</b></li>)}</ul>
  </div>
}
function Calculator({tool}){
  const defaults=()=>tool[1].map(field=>field[1])
  const [values,setValues]=useState(defaults)
  const [used,setUsed]=useState(false)
  let results,warning
  try{results=calculate(tool,values)}catch(error){warning=error.message}
  const entries=Object.entries(results||{})
  const main=tool===tools["interest-only-payment"]?entries.shift():entries.pop()
  return <>
    <div className="mk-calc"><section><header><h2>Loan details</h2>
      <button type="button" onClick={()=>setValues(defaults())}><RotateCcw size={15}/> Reset</button></header>
      <div className="mk-fields">{tool[1].map(([label,,min=0,max=1e12,whole],i)=><label key={label}>{label}
        <input required type="number" min={min} max={max} step={whole?1:"any"} value={values[i]} onChange={e=>{
          if(!used){track("calculator_use");setUsed(true)}
          setValues(values.map((value,j)=>i===j?e.target.value:value))
        }}/></label>)}</div>
    </section>
    <section className="zd-result" aria-live="polite">{warning || <>
      <div className="mk-label"><CalculatorIcon size={18}/> Your estimate</div>
      <h2>{main[0]}</h2><strong>{main[0]==="LTV (%)"?main[1].toFixed(2)+"%":money.format(main[1])}</strong>
      {entries.map(([key,value])=><p key={key}>{key} <b>{money.format(value)}</b></p>)}
      <Breakdown tool={tool} results={results} values={values}/>
    </>}</section></div>
    {results && tool===tools["loan-document-preparation-cost"] && <Costs values={values} manual={results["Manual monthly cost"]}/>}
    <div className="mk-cards">{[[Sigma,"Formula",tool[3]],[BookOpen,"Worked example",tool[4]],[CircleHelp,tool[5],tool[6]]].map(([icon,title,text])=>
      <article key={title}><TileIcon icon={icon}/><h2>{title}</h2><p>{text}</p></article>)}</div>
    <p>Illustrative estimates only. Check the agreed terms before using a figure in a document.</p>
    <a href="/loan-workflow">See how to record loan terms</a> · <a href="/document-generation">Explore document generation</a>
  </>
}
function Directory({path}){
  const [query,setQuery]=useState("")
  const [category,setCategory]=useState("")
  const articles=path==="/resources"
  const matches=Object.entries(library).filter(([url,[,,data]])=>url.startsWith(path+"/") &&
    (!category||category===topicFor(url.split("/").pop())) && (!articles||(topicFor(url.split("/").pop())+" "+data.slice(0,6).join(" ")).toLowerCase().includes(query.trim().toLowerCase())))
  const featured=articles&&!query.trim()&&!category
  return <>
    {articles&&<><label className="mk-search"><Search size={22}/>
      <input aria-label="Search guides" placeholder="Search lending guides…" type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      <div className="mk-filters" role="group" aria-label="Filter by topic">
      {["",...Object.keys(topics)].map(c=><button key={c} type="button" aria-pressed={category===c} onClick={()=>setCategory(c)}>{c||"All topics"}</button>)}</div></>}
    {featured&&<a className="mk-featured" href="/resources/closing-checklist">
      <div><span className="mk-label"><Bookmark size={17}/> Featured guide · {duration(guides["closing-checklist"])}</span>
      <h2>{guides["closing-checklist"][1]}</h2><p>{guides["closing-checklist"][2]}</p>
      <span className="mk-link">Read the checklist <ArrowRight size={18}/></span></div><Checklist/></a>}
    {featured&&<a className="insight-second" href="/resources/prelim-review"><ScanText/> Featured in title &amp; escrow · {guides["prelim-review"][1]} <ArrowRight/></a>}
    {articles&&<h2 aria-live="polite">{featured?"More guides":matches.length+" results"}</h2>}
    <div className="zd-grid mk-cards">{matches.filter(([url])=>!featured||url!=="/resources/closing-checklist").map(([url,[name,summary,data]])=>{
      const slug=url.split("/").pop()
      if(articles)return <ArticleCard key={url} slug={slug} icon={guideIcons[slug]||topicIcons[data[0]]}/>
      return <article key={url}><a href={url}><header><TileIcon icon={toolIcons[slug.replace(/-calculator$/,"")]}/>
        </header><h2>{name}</h2><p>{summary}</p>
        <span className="mk-link">Open calculator<ArrowRight size={18}/></span></a></article>
    })}</div>
    {!matches.length&&<p role="status">No matching guides. Try a broader search.</p>}
  </>
}
const workflows={
  "/small-lenders":[["Reuse a profile","Verify the repeat lender’s current details."],["Prepare the file","Choose the property state and enter approved terms."],["Review together","Compare the note and security instrument side by side."]],
  "/investor-documents":[["Confirm allocations","Reconcile investor contributions to the principal."],["Select the output","Check access to disclosures and servicing agreements."],["Verify recipients","Review lender roles and instructions before sharing."]],
  "/loan-closing-documents":[["Collect approvals","Check authority and title evidence."],["Prepare drafts","Generate the applicable state package."],["Coordinate release","Track revisions, signatures and recording with the closing team."]]
}

export function Library({path}){
  const [name,description,data]=library[path]
  const article=path.startsWith("/resources/")
  const canonical=canonicalUrl(path)
  const parent=article?"/resources":path.startsWith("/tools/")?"/tools":"/"
  const org={"@id":canonicalUrl("/")+"#organization"}
  const date=published
  const crumbs=[["/","Home"],...(parent==="/"?[]:[[parent,library[parent][0]]]),[path,name]]
  useSiteSeo({title:brandTitle(name),description,canonical,type:article?"article":"website",schemaJson:JSON.stringify({
    "@context":"https://schema.org","@graph":[
      { "@type":article?"Article":"WebPage",name,description,url:canonical,publisher:org,
        ...(article?{headline:name,datePublished:date,author:org}:{}) },
      {"@type":"BreadcrumbList",itemListElement:crumbs.map(([url,label],i)=>({"@type":"ListItem",position:i+1,name:label,item:canonicalUrl(url)}))}
    ]
  })})
  const workflow=workflows[path]
  const comparison=solutions[path]&&!workflow
  const tool=parent==="/tools"
  const label=article?topicFor(path.split("/").pop()):comparison?"Software comparison":workflow?"Lending solutions":path==="/resources"?"Private lending resource center":"Free calculators"
  return <main className="zd-library mk">
    <nav className="mk-crumbs" aria-label="Breadcrumb">{crumbs.slice(0,-1).map(([url,label])=><a key={url} href={url}>{label}<ChevronRight size={14}/></a>)}<span aria-current="page">{name}</span></nav>
    <header className={"mk-head"+(solutions[path]?" mk-split":"")}>
      <div><div className="mk-label"><TileIcon icon={article?topicIcons[data[0]]:comparison?Scale:workflow?Workflow:path==="/resources"?BookOpen:CalculatorIcon}/>{label}</div>
      <h1>{path==="/resources"?"ZapDocs Insights":name}</h1>
      <p className="mk-summary">{path==="/investor-documents"?"Organize lender details and prepare eligible disclosures and servicing agreements across five supported states. Check state coverage for standalone downloads.":description}</p>
      {article&&<small>By ZapDocs · <time dateTime={date}>December 30, 2026</time> · {duration(data)}</small>}
      {solutions[path]&&<a className="mk-primary" href={comparison?"#vendor-comparison":"/demo"}>{comparison?"See comparison":"Book a demo"}<ArrowRight size={18}/></a>}</div>
      {workflow?<Preview detail={path!=="/small-lenders"}/>:comparison?<Checklist compare/>:null}
    </header>
    {article?<div className="mk-reading"><article>
      <h2 id="collect">What to collect</h2><p>{data[3]}</p><h2 id="review">Review before release</h2><p>{data[4]}</p>
      <section id="example" className="mk-note"><TileIcon icon={BookOpen}/><h2>Fictional example</h2><p>{data[5]}</p></section>
      <p>Educational material. Have qualified counsel review legal questions, form selection and transaction requirements.</p>
      <p>Reference · <a href={data[6][1]}>{data[6][0]}</a>{path.endsWith("california-mlds")&&<> and <a href="https://www.dre.ca.gov/files/pdf/forms/re885.pdf">California DRE — RE 885</a></>}</p>
      <a className="mk-link" href={data[7]}>Explore the related workflow <ArrowRight size={17}/></a>
    </article><aside><b>In this guide</b><a href="#collect">What to collect</a><a href="#review">Review before release</a><a href="#example">Fictional example</a><a href="/resources">Browse all guides</a><MoreReading slug={path.split("/").pop()}/></aside></div>
    :tool?<Calculator tool={data}/>:solutions[path]?<>
      {comparison&&<ComparisonTable path={path}/>}
      <h2>How to evaluate the workflow</h2><p>{library[path][2]}</p>
      {workflow&&<Steps items={workflow}/>}
      <div className="mk-note">{library[path][3]}</div>
      <h2>{library[path][4]}</h2><p>{library[path][5]}</p><a href={library[path][6]}>Related guide or tool</a>
    </>:<Directory path={path}/>}
    <ActionBand/>
  </main>
}
