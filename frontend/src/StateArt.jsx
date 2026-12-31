import {ZAP_STATE_PATHS,boxes} from "./statePaths"
import {STATES} from "./coverage"

export function StateShape({code}){
  return <svg viewBox={boxes[code]} className="brand-state" aria-hidden="true">
    <path d={ZAP_STATE_PATHS.find(([key])=>key===code)[1]} fill="currentColor"/>
  </svg>
}
export function CoverageMap(){
  return <svg className="zpr-sc-us-map" viewBox="0 0 580 340" role="img" aria-label="Contiguous United States highlighting California, Florida, Georgia, Tennessee and Texas">
    {ZAP_STATE_PATHS.map(([key,d])=><path key={key} d={d} stroke="white" strokeWidth="1.25" fill={STATES.some(s=>s.code===key)?"var(--brand-primary)":"#dddff3"}/>)}
  </svg>
}
