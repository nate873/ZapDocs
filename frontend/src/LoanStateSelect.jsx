import {ChevronDown} from "lucide-react"
import "./loanState.css"

export function LoanStateSelect({names,value,onChange,counts}){
  const filter=Boolean(counts)
  const id=filter?"zd-filter-state":"zd-loan-state"
  return <div className={"zd-loan-select"+(filter?" is-filter":"")}>
    <label className="zd-field-label" htmlFor={id}>{filter?"Filter by state":"Loan state"}</label>
    <div>
      <select className="zd-input" id={id} value={value} onChange={e=>onChange(e.target.value)}>
        {filter&&<option value="all">All states ({counts.all})</option>}
        {Object.entries(names).sort((a,b)=>a[1].localeCompare(b[1])).map(([code,name])=>
          <option key={code} value={filter?code.toLowerCase():code}>{name}{filter?" ("+counts[code.toLowerCase()]+")":""}</option>)}
      </select>
      <ChevronDown size={17} aria-hidden="true"/>
    </div>
  </div>
}

export function PortfolioFilters({names,tabs,selected,onChange,rows,busy}){
  const counts=Object.fromEntries(tabs.map(([key,,test])=>[key,busy?"…":rows.filter(test).length]))
  const state=Object.hasOwn(names,selected.toUpperCase())?selected:"all"
  return <nav className="zd-portfolio-tabs zd-loan-filters" aria-label="Filter loans">
    <LoanStateSelect names={names} value={state} onChange={onChange} counts={counts}/>
    {tabs.filter(([key])=>!Object.hasOwn(names,key.toUpperCase())).map(([key,title])=>
      <button type="button" key={key} aria-pressed={selected===key} className={selected===key?"active":""}
        onClick={()=>onChange(key)}>{title}<span>{counts[key]}</span></button>)}
  </nav>
}
