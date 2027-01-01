import {reviewTables} from "./reviewTables"
import {VolumePricing} from "./VolumePricing"
import {ArticleCard,MoreReading,topicFor,topics,articles as catalog,Cover,duration} from "./Insights"
import { ArrowRight, Bookmark, BookOpen, Building2, Calculator as CalculatorIcon, CalendarDays, CalendarRange, ChartPie, ChevronRight, CircleHelp, ClipboardList, Files, House, Layers, Percent, RotateCcw, Scale, Search, Sigma, Wallet, Workflow } from "lucide-react"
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

const volumePage="/pay-per-loan-document-software"
const solutions = {
  [volumePage]:["Pay-per-loan document software pricing comparison",
    "Compare ZapDocs pay-as-you-go package fees with monthly plans at your actual volume. See effective costs per closing and where a quote is needed.",
    "For a broker with occasional files, a package purchase ties cost to activity. A team with recurring volume can compare the monthly fee with the same number of individual purchases.",
    "A fictional team opens two packages in April and eight in May. Calculate both months separately. A five-file average hides the different use of the monthly allowance.",
    "What else should a buyer price?","Confirm redraw terms, plan eligibility and access to standalone documents. Add internal review time before estimating savings.","/tools/loan-document-preparation-cost-calculator"],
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
  "/resources":["ZapDocs Insights and private lending guides","Search practical guides to loan terms, closing documents, title reports and private lending operations."],
  ...solutions
}
for(const [slug,tool] of Object.entries(tools)) library["/tools/"+slug+"-calculator"]=[tool[0]+" calculator",tool[2],tool]
for(const [slug,guide] of Object.entries(guides)) library["/resources/"+slug]=[guide[1],guide[2],guide]

const money = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"})
const topicIcons = {Closing:ClipboardList, Operations:Layers, Documents:Files, "Loan terms":Percent}
const toolIcons = {"hard-money":Building2,"interest-only-payment":CalendarDays,"balloon-payment":ChartPie,
  "prepaid-interest":CalendarRange,"combined-loan-to-value":Layers,"loan-to-value":House,"origination-fee":Percent,"loan-document-preparation-cost":Wallet}


function Costs({values,manual}){
  const {plans}=usePublicPlans()
  const [volume,,hourly,,remaining]=values.map(Number)
  return <section className="mk-costs"><h2>Monthly software and review costs</h2>
    <a href={volumePage}>Compare package fees by volume</a>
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
      <h2>{main[0]}</h2><strong>{main[0].endsWith("(%)")?main[1].toFixed(2)+"%":money.format(main[1])}</strong>
      {entries.map(([key,value])=><p key={key}>{key} <b>{money.format(value)}</b></p>)}
      <Breakdown tool={tool} results={results} values={values}/>
    </>}</section></div>
    {results && tool===tools["loan-document-preparation-cost"] && <Costs values={values} manual={results["Manual monthly cost"]}/>}
    <div className="mk-cards">{[[Sigma,"Formula",tool[3]],[BookOpen,"Worked example",tool[4]],[CircleHelp,tool[5],tool[6]]].map(([icon,title,text])=>
      <article key={title}><TileIcon icon={icon}/><h2>{title}</h2><p>{text}</p></article>)}</div>
    <p>Illustrative estimates only. Check the agreed terms before using a figure in a document.</p>
    <a href="/loan-workflow">See how to record loan terms</a> · <a href="/document-generation">Explore document generation</a> · <a href="/interactive-demo">Try a fictional loan</a>
  </>
}
// A homepage-only preview. Reuse the actual Insights cards and registered guides.
export function HomeInsights(){
  const latest=Object.keys(guides)
    .filter(slug=>Boolean(library["/resources/"+slug] && catalog[slug]?.date))
    .sort((a,b)=>String(catalog[b].date).localeCompare(String(catalog[a].date)) || a.localeCompare(b))
    .slice(0,3)

  if(!latest.length) return null

  return <section className="zap-home-insights" id="insights" aria-labelledby="zap-home-insights-title">
    <style>{`
      .zap-home-insights{background:#fff;box-sizing:border-box;padding:clamp(44px,6vw,84px) 0;color:#10143b}
      .zap-home-insights .zap-home-insights-inner.zd-library.mk{width:min(1220px,calc(100% - 48px));max-width:1220px;min-height:0;margin:0 auto;padding:0;background:transparent;box-sizing:border-box}
      .zap-home-insights .zap-home-insights-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;margin:0 0 26px}
      .zap-home-insights .zap-home-insights-head h2{font-size:clamp(30px,4vw,44px);line-height:1.12;letter-spacing:-.035em;margin:0;color:#10143b;font-weight:750}
      .zap-home-insights .zap-home-insights-link{display:inline-flex;align-items:center;gap:8px;white-space:nowrap;color:#302dfb;font-size:15px;font-weight:650;text-decoration:none}
      .zap-home-insights .zap-home-insights-link:hover{text-decoration:underline}
      .zap-home-insights .zap-home-insights-link:focus-visible{outline:2px solid #302dfb;outline-offset:4px;border-radius:4px}
      .zap-home-insights .zap-home-insights-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;margin:0;padding:0}
      .zap-home-insights .zap-home-insights-grid>*{min-width:0}
      @media(max-width:900px){.zap-home-insights .zap-home-insights-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}}
      @media(max-width:560px){.zap-home-insights .zap-home-insights-inner.zd-library.mk{width:calc(100% - 32px)}.zap-home-insights .zap-home-insights-grid{grid-template-columns:minmax(0,1fr)}}
    `}</style>
    <div className="zd-library mk zap-home-insights-inner">
      <div className="zap-home-insights-head">
        <h2 id="zap-home-insights-title">ZapDocs Insights</h2>
        <a className="zap-home-insights-link" href="/resources">View all insights <ArrowRight size={18} aria-hidden="true"/></a>
      </div>
      <div className="zd-grid mk-cards journal-grid zap-home-insights-grid">
        {latest.map(slug=><ArticleCard key={slug} slug={slug}/>)}
      </div>
    </div>
  </section>
}

function Directory({path}){
  const [query,setQuery]=useState("")
  const [category,setCategory]=useState("")
  const articles=path==="/resources"
  const [order,setOrder]=useState("newest")
  const [limit,setLimit]=useState(9)
  const matches=Object.entries(library).filter(([url,[,,data]])=>url.startsWith(path+"/") &&
    (!category||category===topicFor(url.split("/").pop())) && (!articles||(topicFor(url.split("/").pop())+" "+data.slice(0,6).join(" ")).toLowerCase().includes(query.trim().toLowerCase())))
  const dateOf=url=>catalog[url.split("/").pop()].date
  if(articles) matches.sort(([a],[b])=>dateOf(a).localeCompare(dateOf(b))*(order==="oldest"?1:-1))
  const featured=articles&&!query.trim()&&!category&&order==="newest"
  const rows=matches.filter(([url])=>!featured||url!=="/resources/closing-checklist")
  return <>
    {articles&&<><label className="mk-search"><Search size={22}/>
      <input aria-label="Search guides" placeholder="Search lending guides…" type="search" value={query} onChange={e=>{setLimit(9);setQuery(e.target.value)}}/></label>
      <div className="mk-filters" role="group" aria-label="Filter by topic">
      {["",...Object.keys(topics)].map(c=><button key={c} type="button" aria-pressed={category===c} onClick={()=>{setLimit(9);setCategory(c)}}>{c||"All topics"}</button>)}</div>
      <label className="journal-sort">Publication date<select value={order} onChange={e=>{setLimit(9);setOrder(e.target.value)}}>
        <option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label></>}
    {featured&&<a className="mk-featured journal-lead" href="/resources/closing-checklist">
      <div><span className="mk-label"><Bookmark size={17}/> Featured guide · {catalog["closing-checklist"].date} · {duration(guides["closing-checklist"])}</span>
      <h2>{guides["closing-checklist"][1]}</h2><p>{guides["closing-checklist"][2]}</p>
      <span className="mk-link">Read the checklist <ArrowRight size={18}/></span></div><Cover slug="closing-checklist" priority/></a>}
    {articles&&<h2 aria-live="polite">{featured?"More guides":matches.length+" results"}</h2>}
    <div className={"zd-grid mk-cards"+(articles?" journal-grid":"")}>{rows.slice(0,articles?limit:undefined).map(([url,[name,summary,data]])=>{
      const slug=url.split("/").pop()
      if(articles)return <ArticleCard key={url} slug={slug}/>
      return <article key={url}><a href={url}><header><TileIcon icon={toolIcons[slug.replace(/-calculator$/,"")]}/>
        </header><h2>{name}</h2><p>{summary}</p>
        <span className="mk-link">Open calculator<ArrowRight size={18}/></span></a></article>
    })}</div>
    {articles&&rows.length>limit&&<button type="button" className="mk-primary" onClick={()=>setLimit(limit+9)}>Load more guides ({rows.length-limit} remaining)</button>}
    {articles&&<details><summary>All guides by title</summary><ul>{matches.map(([url,[title]])=><li key={url}><a href={url}>{title}</a></li>)}</ul></details>}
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
  const slug=path.split("/").pop()
  const info=article?catalog[slug]:null
  const date=info?.date
  const checks=article?reviewTables[slug]:null
  const crumbs=[["/","Home"],...(parent==="/"?[]:[[parent,library[parent][0]]]),[path,name]]
  useSiteSeo({...(article?{image:canonicalUrl(info.src),imageAlt:info.alt}:{}),title:brandTitle(name),description,canonical,type:article?"article":"website",schemaJson:JSON.stringify({
    "@context":"https://schema.org","@graph":[
      { "@type":article?"Article":"WebPage",name,description,url:canonical,publisher:org,
        ...(article?{headline:name,datePublished:date,...(checks?{dateModified:"2027-01-01"}:{}),author:org,image:canonicalUrl(info.src),articleSection:info.category}:{}) },
      {"@type":"BreadcrumbList",itemListElement:crumbs.map(([url,label],i)=>({"@type":"ListItem",position:i+1,name:label,item:canonicalUrl(url)}))}
    ]
  })})
  const workflow=workflows[path]
  const comparison=solutions[path]&&!workflow&&path!==volumePage
  const tool=parent==="/tools"
  const label=path===volumePage?"Package pricing":article?topicFor(path.split("/").pop()):comparison?"Software comparison":workflow?"Lending solutions":path==="/resources"?"Private lending resource center":"Free calculators"
  return <main className="zd-library mk">
    <nav className="mk-crumbs" aria-label="Breadcrumb">{crumbs.slice(0,-1).map(([url,label])=><a key={url} href={url}>{label}<ChevronRight size={14}/></a>)}<span aria-current="page">{name}</span></nav>
    <header className={"mk-head"+(solutions[path]?" mk-split":"")}>
      <div><div className="mk-label"><TileIcon icon={article?topicIcons[data[0]]:comparison?Scale:workflow?Workflow:path==="/resources"?BookOpen:CalculatorIcon}/>{label}</div>
      <h1>{path==="/resources"?"ZapDocs Insights":name}</h1>
      <p className="mk-summary">{description}</p>
      {article&&<small>By ZapDocs · <time dateTime={date}>{date}</time>{checks&&<> · Updated <time>2027-01-01</time></>} · {duration(data)}</small>}
      {solutions[path]&&<a className="mk-primary" href={path===volumePage?"#package-cost":comparison?"#vendor-comparison":"/demo"}>{comparison||path===volumePage?"See comparison":"Book a demo"}<ArrowRight size={18}/></a>}</div>
      {workflow?<Preview detail={path!=="/small-lenders"}/>:comparison?<Checklist compare/>:null}
    </header>
    {article&&<Cover slug={slug} priority/>}
    {article?<div className="mk-reading"><article>
      <h2 id="collect">What to collect</h2><p>{data[3]}</p><h2 id="review">Review before release</h2><p>{data[4]}</p>
      {checks&&<section id="checks" className="mk-table"><h2>File review checklist</h2>
        <div className="mk-scroll" role="region" tabIndex={0} aria-label="File review checklist"><table>
          <thead><tr><th scope="col">Item</th><th scope="col">How to check it</th></tr></thead>
          <tbody>{checks.map(([item,check])=><tr key={item}><th scope="row">{item}</th><td>{check}</td></tr>)}</tbody>
        </table></div></section>}
      <section id="example" className="mk-note"><TileIcon icon={BookOpen}/><h2>Fictional example</h2><p>{data[5]}</p></section>
      <p>Educational material. Have qualified counsel review legal questions, form selection and transaction requirements.</p>
      <p>Reference · <a href={data[6][1]}>{data[6][0]}</a>{path.endsWith("california-mlds")&&<> and <a href="https://www.dre.ca.gov/files/pdf/forms/re885.pdf">California DRE — RE 885</a></>}</p>
      <a className="mk-link" href={data[7]}>Explore the related workflow <ArrowRight size={17}/></a>
    </article><aside><b>In this guide</b><a href="#collect">What to collect</a><a href="#review">Review before release</a>{checks&&<a href="#checks">File review checklist</a>}<a href="#example">Fictional example</a><a href="/resources">Browse all guides</a><MoreReading slug={path.split("/").pop()}/></aside></div>
    :tool?<Calculator tool={data}/>:solutions[path]?<>
      {path===volumePage&&<VolumePricing/>}
      {comparison&&<ComparisonTable path={path}/>}
      <h2>How to evaluate the workflow</h2><p>{library[path][2]}</p>
      {workflow&&<Steps items={workflow}/>}
      <div className="mk-note">{library[path][3]}</div>
      <h2>{library[path][4]}</h2><p>{library[path][5]}</p><a href={library[path][6]}>Related guide or tool</a>
    </>:<Directory path={path}/>}
    <ActionBand/>
  </main>
}
