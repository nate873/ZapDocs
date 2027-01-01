import {usePublicPlans} from "./usePublicPlans"
import {estimatePlanCost} from "./plans"
import {useState} from "react"
import {track} from "./metrics"

export function VolumePricing(){
  const {plans}=usePublicPlans()
  const [count,setCount]=useState("5")
  const [used,setUsed]=useState(false)
  const volume=Number(count)
  const valid=Number.isSafeInteger(volume)&&volume>0&&volume<=100000
  const usd=value=>value.toLocaleString("en-US",{style:"currency",currency:"USD"})
  return <section className="mk-table" id="package-cost">
    <h2>What would a month of packages cost?</h2>
    <p>Count new packages in a single month. For seasonal lending, try a slow month and a busy month separately. The comparison assumes one purchase per new package and excludes staff time, taxes and third-party work.</p>
    <label className="mk-search">New packages
      <input type="number" required min="1" max="100000" value={count} onChange={e=>{setCount(e.target.value);if(!used){track("calculator_use");setUsed(true)}}}/>
    </label>
    <div aria-live="polite">{!valid?<p>Enter a whole number from 1 to 100,000.</p>:
      <div className="mk-scroll" role="region" aria-label="Plan cost by volume" tabIndex={0}><table>
        <thead><tr><th>Plan</th><th>Rate</th><th>Monthly total</th><th>Per package used</th></tr></thead>
        <tbody>{plans.map(plan=>{
          const cost=estimatePlanCost(plan,volume)
          return <tr key={plan.id}><th scope="row">{plan.name} · {plan.live?"Live":"Proposed"}</th>
            <td>{usd(plan.rate)} / {plan.unit}</td><td>{cost===null?"Confirm allowance":usd(cost)}</td><td>{cost===null?"—":usd(cost/volume)}</td></tr>
        })}</tbody>
      </table></div>}</div>
    <p>Per-package total equals the rate times the number of files. For a monthly plan, divide its fee by the number actually used within the allowance. No overage price is assumed. Confirm proposed rates and access at <a href="/pricing">checkout pricing</a>.</p>
  </section>
}