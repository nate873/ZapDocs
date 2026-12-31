import {ArrowRight, Clock3} from "lucide-react"
import {guides} from "./guides"
import {TileIcon} from "./Marketing"

// Slugs are shared with guides.js. Add dates only when known.
export const topics={
  "Private lending":["interest-only","business-purpose"],
  "Loan documentation":["notes-and-deeds","mortgage-vs-deed","california-mlds"],
  "Title & escrow":["prelim-review","closing-checklist"],
  "Operations":["multiple-investors","preparation-costs"],
  "Software comparisons":["software-selection"],
  "Lending technology":["automation"]
}
export const topicFor=slug=>Object.keys(topics).find(topic=>topics[topic].includes(slug))
export const published="2026-12-30"
export const duration=data=>Math.max(1,Math.ceil(data.slice(2,6).join(" ").split(/\s+/).length/200))+" min read"
export function ArticleCard({slug,icon}){
  const data=guides[slug]
  return <article><a href={"/resources/"+slug}>
    <div className="insight-cover" data-topic={topicFor(slug)}><TileIcon icon={icon}/><span>{topicFor(slug)}</span></div>
    <h2>{data[1]}</h2><p>{data[2]}</p>
    <span className="mk-link"><Clock3 size={15}/> {duration(data)} <ArrowRight size={18}/></span>
  </a></article>
}
export function MoreReading({slug}){
  const same=topics[topicFor(slug)]
  const related=[...new Set([...same,"closing-checklist","preparation-costs","automation"])].filter(key=>key!==slug).slice(0,2)
  const payments=["interest-only","notes-and-deeds","mortgage-vs-deed","business-purpose"].includes(slug)
  return <><b>Related insights</b>{related.map(key=><a href={"/resources/"+key} key={key}>{guides[key][1]}</a>)}
    <b>Try a calculator</b>
    {payments?<a href="/tools/interest-only-payment-calculator">Interest-only payments</a>:<a href="/tools/loan-document-preparation-cost-calculator">Document preparation costs</a>}</>
}
