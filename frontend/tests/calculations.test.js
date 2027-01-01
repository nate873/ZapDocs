import test from "node:test"
import assert from "node:assert/strict"
import {tools,calculate} from "../src/calculations.js"
import {resolvePricingPlans,estimatePlanCost} from "../src/plans.js"

test("worked examples for all eight tools",()=>{
  const expected={
    "hard-money":[2000,4800,28800],
    "interest-only-payment":[2000,240000],
    "prepaid-interest":[24000/365,360000/365],
    "loan-to-value":[75],
    "combined-loan-to-value":[280000,87.5],
    "origination-fee":[4800],
    "loan-document-preparation-cost":[725]
  }
  for(const [slug,outputs] of Object.entries(expected)){
    const tool=tools[slug]
    const actual=Object.values(calculate(tool,tool[1].map(field=>field[1])))
    outputs.forEach((v,i)=>assert(Math.abs(actual[i]-v)<1e-8,slug))
  }
  assert.equal(calculate(tools["prepaid-interest"],[240000,10,15,360])["Prepaid interest"],1000)
  assert.equal(calculate(tools["balloon-payment"],[240000,0,360,12])["Additional balloon"],232000)
})
test("balloon matches independent principal ledger and full amortization",()=>{
  const balloon=tools["balloon-payment"]
  const [payment,extra,total]=Object.values(calculate(balloon,[100000,6,360,60]))
  assert.equal(payment.toFixed(2),"599.55")
  let balance=100000
  for(let m=0;m<60;m++) balance+=balance*.005-payment
  assert(Math.abs(balance-extra)<1e-6)
  assert(Math.abs(total-extra-payment)<1e-6)
  assert.equal(calculate(balloon,[100000,6,360,360])["Additional balloon"],0)
})
test("reject invalid values",()=>{
  for(const args of [[1,0],[1,""],[-1,100],[Infinity,1]]) assert.throws(()=>calculate(tools["loan-to-value"],args))
  assert.throws(()=>calculate(tools["balloon-payment"],[1,1,12,13]))
  assert.throws(()=>calculate(tools["prepaid-interest"],[1,1,1,361]))
  assert.throws(()=>calculate(tools["loan-document-preparation-cost"],[1.5,1,1,1,1]))
})
test("plan cost respects live status, amount in cents and package caps",()=>{
  const data={mode:"live",checkout_enabled:true,plans:[{id:"professional",amount:45600,monthly_limit:7}]}
  const [single,monthly,business]=resolvePricingPlans(data)
  assert.equal(estimatePlanCost(single,2),198)
  assert.equal(estimatePlanCost(monthly,7),456)
  assert.equal(estimatePlanCost(monthly,8),null)
  assert.equal(estimatePlanCost(business,25),799)
  assert.equal(estimatePlanCost(business,26),null)
  assert.equal(resolvePricingPlans({...data,mode:"test"})[1].live,false)
})
