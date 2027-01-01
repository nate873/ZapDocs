import {reviewTables} from "./reviewTables"
import {ArrowRight} from "lucide-react"
import {guides} from "./guides"
import {fieldNotes} from "./FieldNotes"
import "./insights.css"

const catalog = {
  "closing-checklist":["Title & escrow",3184291,"Colleagues reviewing a file at a meeting table"],
  "prelim-review":["Title & escrow","prelim-page-02","Fictional preliminary title report page"],
  "business-purpose":["Private lending",209251,"Interior of an industrial building"],
  "interest-only":["Private lending",669615,"Calculator and printed charts"],
  "notes-and-deeds":["Loan documentation",106399,"Two-story house at dusk"],
  "mortgage-vs-deed":["Loan documentation",1396132,"Detached house and driveway"],
  "california-mlds":["State guides",1643389,"Residential building framed by trees"],
  "multiple-investors":["Operations",7578895,"Two people discussing a property sale"],
  "preparation-costs":["Operations",5849563,"Loan paperwork, keys and a calculator"],
  "software-selection":["Software comparisons",323705,"Glass office building"],
  "automation":["Lending technology","loan-information","ZapDocs loan information screen"]
}
export const topics={}
export const articles={}
for(const slug of Object.keys(guides)){
  const entry=fieldNotes.find(item=>item.slug===slug)
  const [category,image,alt]=entry?[entry.category,entry.image,entry.alt]:catalog[slug]
  const src=typeof image==="number"?"/images/insights/"+image+".jpg":"/images/marketing/"+image+".webp"
  articles[slug]={category,src,alt,date:entry?.publishedAt??"2026-12-30"}
  ;(topics[category]??=[]).push(slug)
}
export const topicFor=slug=>articles[slug]?.category
export function duration(data){
  const slug=Object.keys(guides).find(key=>guides[key]===data)
  const text=[...data.slice(2,6),...(reviewTables[slug]||[]).flat()].join(" ")
  return Math.max(1,Math.ceil(text.split(/\s+/).length/200))+" min read"
}

export function Cover({slug,priority=false}){
  const {src,alt}=articles[slug]
  const [width,height]=({"prelim-review":[1224,1584],"smart-import":[1364,647],automation:[1345,647]})[slug]||[960,540]
  const responsive=src.endsWith(".jpg")?{
    srcSet:src.replace(".jpg","-480.webp")+" 480w, "+src+" 960w",
    sizes:priority?"(max-width: 740px) 95vw, 960px":"(max-width: 740px) 95vw, (max-width: 980px) 47vw, 380px"
  }:{}
  return <img {...responsive} className="journal-img" src={src} alt={alt} width={width} height={height}
    loading={priority?"eager":"lazy"} decoding="async"/>
}
export function ArticleCard({slug}){
  const data=guides[slug]
  return <article><a href={"/resources/"+slug}>
    <Cover slug={slug}/>
    <span className="journal-topic">{topicFor(slug)}</span>
    <h2>{data[1]}</h2><p>{data[2]}</p>
    <span className="mk-link"><time>{articles[slug].date}</time> · {duration(data)} <ArrowRight size={18}/></span>
  </a></article>
}
export function MoreReading({slug}){
  const same=topics[topicFor(slug)]
  const related=[...new Set([...same,"closing-checklist","preparation-costs","automation"])].filter(key=>key!==slug).slice(0,2)
  return <><b>Related insights</b>{related.map(key=><a href={"/resources/"+key} key={key}><Cover slug={key}/>{guides[key][1]}</a>)}
    <a href="/tools">Free lending calculators</a><a href="/interactive-demo">Try the interactive demo</a></>
}