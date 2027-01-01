const principal = ["Loan amount ($)", 240000, 0.01]
const rate = ["Annual interest (%)", 10]
const months = ["Months to maturity",12,1,1200,true]
const points = ["Origination points (%)",2]
export const tools = {
  "hard-money": ["Hard money loan", [principal,rate,months,points],
    "Estimate interest and upfront points for a fixed-rate, interest-only bridge loan.",
    "Multiply principal by annual rate and months divided by 12. Add points multiplied by principal. Convert percentages to decimals first.",
    "At 10% for 12 months, $240,000 costs $24,000 in interest plus $4,800 for two points.",
    "Does this include the payoff?", "The cost excludes principal, draws, extensions and third-party fees. Budget separately for repayment of the full advance.",
    (p,r,n,f)=>({"Monthly interest":p*r/1200,"Upfront points":p*f/100,"Total financing cost":p*(r*n/1200+f/100)})],
  "interest-only-payment": ["Interest-only payment",[principal,rate],
    "Find the regular monthly payment while the principal stays constant.",
    "Monthly interest equals outstanding balance times annual percentage divided by 1,200.",
    "On $240,000 at 10%, each equal month costs $2,000.",
    "Why might a statement differ?", "Daily accrual, partial months and changes in the funded balance can change the amount due.",
    (p,r)=>({"Monthly payment":p*r/1200,"Principal remaining":p})],
  "balloon-payment": ["Balloon payment",[principal,rate,["Amortization months",360,1,1200,true],months],
    "Estimate the balance due after the last scheduled installment on a partially amortizing loan.",
    "With monthly rate i, principal P and amortization N, payment A = P × i ÷ (1 − (1+i)⁻ᴺ). After k payments the balloon is the present value of the remaining N − k payments. At zero interest use straight-line principal.",
    "At 0% over 360 months with maturity in month 12, $240,000 leaves $232,000 after twelve payments.",
    "Is the final installment included?", "The balloon is additional to the last regular payment. Figures assume full precision, monthly compounding and no extra principal.",
    (p,r,n,k)=>{
      if(k>n) throw Error("Maturity cannot exceed amortization.")
      const i=r/1200
      const factor=t=>i ? -Math.expm1(-t*Math.log1p(i))/i : t
      const payment=p/factor(n)
      return {"Monthly installment":payment,"Additional balloon":payment*factor(n-k),"Total at maturity":payment*(1+factor(n-k))}
    }],
  "prepaid-interest": ["Prepaid interest",[principal,rate,["Accrual days",15,0,366,true],["Days in year",365,360,366,true]],
    "Estimate simple interest for a short period at funding.",
    "Principal times annual rate as a decimal times accrual days divided by the contractual year basis.",
    "Fifteen days on $240,000 at 10% using a 360-day basis costs $1,000.",
    "Which days count?", "Check the note for inclusive dates and year basis. Enter the agreed day count directly, including any adjustments.",
    (p,r,d,y)=>{
      if(![360,365,366].includes(y)) throw Error("Use 360, 365 or 366 days.")
      return {"Per day":p*r/100/y,"Prepaid interest":p*r/100*d/y}
    }],
  "combined-loan-to-value": ["Combined loan-to-value",[principal,["Other retained secured balances ($)",40000],["Property value ($)",320000,0.01]],
    "Measure total secured balances against a single property valuation, including a proposed loan and retained liens.",
    "Add the proposed principal and other retained balances, divide by the property value and multiply by 100. Exclude debt paid off at closing.",
    "A $240,000 loan plus a $40,000 retained balance on a $320,000 property gives 87.50% CLTV.",
    "What about unused credit lines?", "This illustration uses balances. Confirm the required treatment of credit limits and the valuation date with the lender.",
    (p,b,v)=>({"Combined debt":p+b,"CLTV (%)":100*(p+b)/v})],
  "loan-to-value": ["Loan-to-value",[principal,["Property value ($)",320000,0.01]],
    "Measure one loan against the property value you select.",
    "Divide principal by property value and multiply by 100.",
    "A $240,000 loan on a $320,000 property has a 75% LTV.",
    "Is this combined LTV?", "Only the entered amount counts. Identify whether the value is current or projected before comparing scenarios.",
    (p,v)=>({"LTV (%)":100*p/v})],
  "origination-fee": ["Origination fee",[principal,points],
    "Convert origination points into dollars on the stated loan amount.",
    "Multiply principal by the points entered and divide by 100.",
    "Two points on $240,000 equal $4,800.",
    "Does this calculate cash to close?", "No. Other fees, credits and prepaid interest require a separate reconciliation.",
    (p,f)=>({"Fee":p*f/100})],
  "loan-document-preparation-cost": ["Loan document preparation cost",[["New packages per month",5,1,100000,true],["Staff hours per package",2],["Hourly cost ($)",60],["Other manual cost per package ($)",25],["Remaining staff hours with software",0.5]],
    "Compare monthly manual preparation with each ZapDocs plan, including the review time you expect to retain.",
    "Manual total = volume × (hours × hourly cost + other manual costs). Software total = plan cost + volume × remaining hours × hourly cost.",
    "Five files at two hours each, $60 per hour and $25 extra per file cost $725 manually. Half an hour of review per file adds $150 to software fees.",
    "What if I exceed an allowance?", "No overage is assumed. Per-package estimates assume one purchase per file. Include only avoidable extras and exclude costs common to both workflows.",
    (n,h,r,c)=>({"Manual monthly cost":n*(h*r+c)})]
}

export function calculate(tool,values){
  const fields=tool[1]
  if(values.length!==fields.length || fields.some(([, ,min=0,max=1e12,whole],i)=>{
    const x=Number(values[i])
    return !String(values[i]).trim() || !Number.isFinite(x) || x<min || x>max || (whole&&!Number.isInteger(x))
  })) throw Error("Check the highlighted inputs and use whole numbers for counts.")
  return tool.at(-1)(...values.map(Number))
}
