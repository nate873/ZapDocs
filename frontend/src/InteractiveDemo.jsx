import {track} from "./metrics"
import { useEffect, useRef, useState } from "react";
import { useSiteSeo } from "./SiteSeo.js";

const STATES = {
  CA: { name: "California", security: "Deed of trust" },
  FL: { name: "Florida", security: "Mortgage" },
  TN: { name: "Tennessee", security: "Deed of trust" },
  TX: { name: "Texas", security: "Deed of trust" },
  GA: { name: "Georgia", security: "Security deed" },
};
const INITIAL = { state: "CA", amount: "500000", rate: "11", term: "12" };
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = value => usd.format(value);

/** Fictional, fixed-rate interest-only illustration; no production billing or loan APIs. */
export function calculateDemoLoan(amountInput, rateInput, termInput) {
  const amount = Number(amountInput);
  const rate = Number(rateInput);
  const term = Number(termInput);
  if (String(amountInput).trim() === "" || String(rateInput).trim() === "" ||
      !Number.isFinite(amount) || amount < 1000 || amount > 100000000 ||
      !Number.isFinite(rate) || rate < 0 || rate > 100 ||
      !Number.isInteger(term) || term < 1 || term > 120) return null;
  const monthlyInterest = Math.round(amount * rate / 1200 * 100) / 100;
  return {
    amount, rate, term, monthlyInterest,
    principalAtMaturity: amount,
    finalPayment: Math.round((amount + monthlyInterest) * 100) / 100,
    totalInterest: Math.round(monthlyInterest * term * 100) / 100,
  };
}

// First-page positions and text were extracted from the supplied ZapDocs
// Word templates. Only these four pages are embedded; no DOCX or API call
// is needed. The public demo uses fictional, illustrative values only.
const TEMPLATE_PAGES = {"note":{"runs":[[54.1,712.5,134.44,10.0,0,"© Zapdocs | All Rights Reserved.",1],[303.5,724.05,8,10,0,"1",-1],[54.1,724.05,155,10.0,0,"Loan No. {{LOAN_NUMBER}}",2],[266.8,77.35,78.57,10.0,1,"SECURED NOTE",3],[54.1,98.4,97.47,9.5,1,"$ {{LOAN_AMOUNT}}",4],[461.45,98.4,24.52,9.5,1,"Date: ",5],[485.95,98.4,73.57,9.5,0,"{{NOTE_DATE}}",5],[365.55,109.35,193.86,9.5,0,"{{COUNTY}} County, {{PROPERTY_STATE}}",6],[73.0,130.3,70.36,9.5,3,"Property Address:",7],[148.45,130.3,389.51,9.5,3,"{{PROPERTY_ADDRESS}}, {{PROPERTY_CITY}}, {{PROPERTY_STATE}} {{PROPERTY_ZIP}}",7],[88.65,151.75,471.95,10.0,0,"FOR  VALUE  RECEIVED,  the  undersigned,  {{VESTING}}  (“Borrower”),  whose  address  is ",8],[54.1,163.3,506.55,10.0,0,"{{MAILING_ADDRESS}},  hereby  promises  to  pay  {{LENDER}}  (“Lender”),  whose  address  is  c/o ",9],[54.1,174.85,506.55,10.0,0,"{{LENDER_ADDRESS}}, the principal sum of ${{LOAN_AMOUNT}}, together with interest on the unpaid principal ",10],[54.1,186.4,128.7,10.0,0,"balance of this Note, as follows:",11],[54.1,199.95,7.5,10.0,1,"1.",12],[90.1,199.95,35.75,10.0,1,"Interest.",13],[125.9,199.95,438.15,10.0,0," Interest on the unpaid principal balance, including any Lender Retained Funds, will accrue from the date the ",13],[54.1,211.5,506.55,10.0,0,"proceeds have been distributed to or on behalf of the Borrower (the “Date of Advance”) at an annual rate equal to ",14],[54.1,223.05,105.76,10.0,0,"{{INTEREST_RATE}}%",15],[90.1,234.6,15.0,10.0,1,"1.1.",16],[126.1,234.6,106.28,10.0,1,"Computation of Interest.",17],[232.55,234.6,328.05,10.0,0," Interest on this Note is computed on a 30/365 simple interest basis; that is, with ",17],[54.1,246.15,506.6,10.0,0,"the exception of odd days before the first full payment cycle, monthly interest is calculated by applying the ratio of the interest ",18],[54.1,257.7,506.55,10.0,0,"rate over a year of 365 days, multiplied by the outstanding principal balance, multiplied by a month of 30 days. Interest for the ",19],[54.1,269.25,506.55,10.0,0,"odd days before the first full month and any partial month in which the loan is repaid in full is calculated on the basis of the ",20],[54.1,280.8,506.6,10.0,0,"actual days and a 365-day year and shall include the day of payoff. All interest payable under this Note is computed using this ",21],[54.1,292.35,32.44,10.0,0,"method.",22],[54.1,303.9,7.5,10.0,1,"2.",23],[90.1,303.9,92.14,10.0,1,"Payment Obligations.",24],[90.1,315.45,15.0,10.0,1,"2.1.",25],[126.1,315.45,48.81,10.0,1,"In General.",26],[174.95,315.45,387.65,10.0,0," Borrower will make a payment each month until the entire indebtedness evidenced by this Note ",26],[54.1,327.0,506.55,10.0,0,"and all accrued and unpaid principal, interest, and other charges have been paid in full. If Borrower still owes amounts under ",27],[54.1,338.55,506.5,10.0,0,"this Note on {{MATURITY_DATE}} (the “Maturity Date”), Borrower will pay those amounts in full on that date. Payments ",28],[54.1,350.1,506.55,10.0,0,"due under the Note shall be made in U.S. currency. Lender may charge a non-sufficient funds fee, in Lender’s discretion, for ",29],[54.1,361.65,506.55,10.0,0,"each payment that is returned unpaid by the Borrower’s bank. This charge may be in addition to any other charges provided  ",30],[54.1,373.2,506.55,10.0,0,"for herein. Further, if any check or other instrument received by Lender as payment under the Note or the Security Instrument ",31],[54.1,384.75,506.55,10.0,0,"is returned to Lender unpaid, Lender may require that any or all subsequent payments due under this Note and the Security  ",32],[54.1,396.3,506.6,10.0,0,"Instrument be made in one or more of the following forms, as selected by Lender: (a) cash; (b) money order; (c) certified check, ",33],[54.1,407.85,506.5,10.0,0,"bank check, treasurer’s check or cashier’s check, provided any such check is drawn upon an institution whose deposits are ",34],[54.1,419.4,506.5,10.0,0,"insured by a federal agency, instrumentality, or entity; (d) Electronic Funds Transfer; or (e) wire. Lender reserves the right, in ",35],[54.1,430.95,288.25,10.0,0,"its sole and absolute discretion, to require payment in any other manner.",36],[90.1,442.5,15.0,10.0,1,"2.2.",37],[126.1,442.5,90.79,10.0,1,"Payments of Interest.",38],[217.0,442.5,343.6,10.0,0," Interest-only payments shall be due and payable in consecutive  monthly installment ",38],[54.1,454.05,506.5,10.0,0,"of ${{MONTHLY_PAYMENT}} commencing with the first payment due {{FIRST_PAYMENT}} and continuing every ",39],[54.1,465.6,210.87,10.0,0,"month thereafter for a period of {{LOAN_TERM}}.",40],[90.1,477.15,15.0,10.0,1,"2.3.",41],[126.1,477.15,75.51,10.0,1,"Balloon Payment.",42],[201.65,477.15,360.75,10.0,0," The payment schedule for this Loan requires that on {{MATURITY_DATE}} Borrower ",42],[54.1,488.7,506.55,10.0,0,"make a balloon payment of all unpaid principal, interest, charges, fees, costs and any other unpaid amounts due under the Loan ",43],[54.1,500.25,47.97,10.0,0,"Documents.",44],[90.1,511.8,15.0,10.0,1,"2.4.",45],[126.1,511.8,93.48,10.0,1,"Delivery of Payments.",46],[219.65,511.8,347.4,10.0,0," Payments shall be made to Lender at Lender’s address, which is provided in the Loan ",46],[54.1,523.35,243.85,10.0,0,"Agreement, or to another address if so designated by Lender.",47],[90.1,534.9,15.0,10.0,1,"2.5.",48],[126.1,534.9,147.34,10.0,1,"Order of Application of Payments.",49],[273.6,534.9,287.0,10.0,0," Each payment under this Note shall be credited in the following order: ",49],[54.1,546.45,506.5,10.0,0,"(a) costs, fees, charges, and advances paid or incurred by Lender or payable to Lender and interest under any provision of this ",50],[54.1,558.0,506.55,10.0,0,"Note, the Loan Agreement, or the Security Instrument, in such order as Lender, in its sole and absolute discretion, elects, (b) ",51],[54.1,569.55,260.22,10.0,0,"interest payable under the Note, and (c) principal under the Note.",52],[90.1,581.1,12.5,10.0,1,"2.6",53],[126.1,581.1,55.92,10.0,1,"Other Terms",54],[182.1,581.1,378.5,10.0,0,". Agreement to Procure Lender allows {{BROKERAGE_NAME}} to record the commission ",54],[54.1,592.65,16.63,10.0,0,"of $",55],[70.75,592.65,86.76,10.0,1,"{{COMMISSION}} ",55],[157.6,592.65,403.0,10.0,0,"if borrower rejects loan AFTER Lender has wired funds to title, loan docs have been signed, and ",55],[54.1,604.2,192.22,10.0,0,"escrow and title have signed lender instructions.",56],[54.1,615.75,7.5,10.0,1,"3.",57],[90.1,615.75,56.02,10.0,1,"Late Charge.",58],[146.15,615.75,419.6,10.0,0," Borrower acknowledges that default in the payment of any sum due under this Note will result in losses ",58],[54.1,627.3,506.5,10.0,0,"and additional expenses to Lender in servicing the indebtedness evidenced by this Note, handling such delinquent payments, ",59],[54.1,638.85,506.6,10.0,0,"and meeting its other financial obligations. Borrower further acknowledges that the extent of such loss and additional expenses ",60],[54.1,650.4,506.6,10.0,0,"is extremely difficult and impractical to ascertain. Borrower acknowledges and agrees that, if any payment due under this Note ",61],[54.1,661.95,506.5,10.0,0,"is not received by Lender within ten (10) days when due, a charge of 10 cents ($0.10) for each dollar ($1.00) that is not paid ",62],[54.1,673.5,506.5,10.0,0,"when due would be a reasonable estimate of expenses so incurred (the “Late Charge”). Without prejudicing or affecting any ",63],[54.1,685.05,506.5,10.0,0,"other rights or remedies of Lender, Borrower shall pay the Late Charge to Lender as liquidated damages to cover expenses ",64],[54.1,696.6,185.92,10.0,0,"incurred in handling such delinquent payment.",65]],"rules":[[90.1,201.15,125.9,201.15,0.6],[126.1,235.8,232.5,235.8,0.6],[90.1,305.1,182.3,305.1,0.6],[126.1,316.65,174.9,316.65,0.6],[126.1,443.7,217.0,443.7,0.6],[126.1,478.35,201.6,478.35,0.6],[126.1,513.0,219.6,513.0,0.6],[126.1,536.1,273.5,536.1,0.6],[126.1,582.3,182.1,582.3,0.6],[90.1,616.95,146.1,616.95,0.6],[54.0,701.95,557.95,701.95,0.5]]},"dot":{"runs":[[36.1,726.55,66.59,6.0,4,"{{BROKERAGE_NAME}}",1],[531.1,726.55,44.96,6.0,4,"{{LOAN_NAME}}",2],[36.1,733.45,36.27,6.0,4,"Deed of Trust",3],[36.1,740.35,138.94,6.0,4,"© 2026 Zapdocs. All Rights Reserved.   Rev. 11/26  ",4],[495.55,740.35,35.59,6.0,4,"   Page 1 of 6",5],[40.6,45.35,105.46,10.0,1,"Recording Requested By",6],[40.6,56.9,114.66,10.0,0,"{{BROKERAGE_NAME}}",7],[40.6,68.45,130.76,10.0,0,"{{BROKERAGE_ADDRESS}}",8],[40.6,80.0,154.64,10.0,0,"{{BROKERAGE_CITYSTATEZIP}}",9],[40.6,114.65,105.73,10.0,1,"When Recorded Mail To",10],[40.6,126.2,114.66,10.0,0,"{{BROKERAGE_NAME}}",11],[40.6,137.75,130.76,10.0,0,"{{BROKERAGE_ADDRESS}}",12],[40.6,149.3,154.64,10.0,0,"{{BROKERAGE_CITYSTATEZIP}}",13],[40.6,183.95,159.27,10.0,0,"Title Order No: {{TITLE_NUMBER}}",14],[326.25,197.0,157.53,10.0,0,"Space above this line for recorder’s use",15],[250.1,215.3,111.89,14.0,1,"DEED OF TRUST",16],[36.1,227.65,193.75,10.0,0,"RECORDER: INDEX FOR SPECIAL NOTICE",17],[36.1,250.75,40.49,10.0,0,"Loan No: ",18],[76.6,250.75,94.02,10.0,1,"{{LOAN_NUMBER}}",18],[36.1,273.85,121.8,10.0,0,"This Deed of Trust, made this ",19],[158.0,273.85,70.69,10.0,1,"{{NOTE_DAY}}",19],[228.75,273.85,27.73,10.0,0," day of",19],[256.5,273.85,170.26,10.0,1," {{NOTE_MONTH}} {{NOTE_YEAR}}",19],[426.9,273.85,148.19,10.0,0,", among the Trustor, {{VESTING}} ",19],[36.1,285.4,268.85,10.0,0,"(herein “Borrower”) whose address is {{MAILING_ADDRESS}},",20],[305.2,285.4,256.89,10.0,1,"{{TRUSTEE}}, whose address is {{TRUSTEE_ADDRESS}} ",20],[36.1,296.95,94.81,10.0,0,"(herein “Trustee”), and ",21],[131.0,296.95,139.77,10.0,1,"{{LENDER}} (herein “Lender”).",21],[54.1,308.5,524.5,10.0,0,"The beneficiaries (or assignees) of this deed of trust have agreed in writing to be governed by the desires of the holders of more ",22],[36.1,320.05,542.55,10.0,0,"than 50% of the record beneficial interest therein with respect to actions to be taken on behalf of all holders in the event of default or  ",23],[36.1,331.6,542.55,10.0,0,"foreclosure or for matters that require direction or approval of the holders, including designation of the broker, servicing agent, or other ",24],[36.1,343.15,542.5,10.0,0,"person acting on their behalf, and the sale, encumbrance or lease of real property owned by the holders resulting from foreclosure or ",25],[36.1,354.7,154.75,10.0,0,"receipt of a deed in lieu of foreclosure.",26],[263.35,372.25,85.51,10.0,1,"GRANT IN TRUST",27],[36.1,383.8,542.6,10.0,0,"BORROWER, in consideration of the indebtedness herein recited and the trust herein created, irrevocably grants, transfers, conveys and ",28],[36.1,395.35,404.71,10.0,0,"assigns  to  Trustee,  in  trust,  with  power  of  sale,  the  following  described  property:",29],[441.8,395.35,136.8,10.0,1," {{PROPERTY_ADDRESS}}, ",29],[36.1,406.9,479.9,10.0,1,"{{PROPERTY_CITY}}, {{PROPERTY_STATE}} {{PROPERTY_ZIP}} (herein \"Property Address\"); (APN:",30],[521.15,406.9,32.63,9.0,1,"{{APN}}",30],[553.8,406.9,24.8,10.0,1,") See ",30],[36.1,418.45,134.85,10.0,1,"Exhibit A for Legal Description",31],[36.1,441.55,542.6,10.0,0,"TOGETHER with all the improvements now or hereafter erected on the property, and all easements, rights, appurtenances, rents (subject ",32],[36.1,453.1,542.5,10.0,0,"however to the rights and authorities given herein to Lender to collect and apply such rents), royalties, mineral, oil and gas rights and ",33],[36.1,464.65,542.5,10.0,0,"profits, water, and water rights, and water stock, and all fixtures now or hereafter attached to the property, all of which, including ",34],[36.1,476.2,542.55,10.0,0,"replacements and additions thereto, shall be deemed to be and remain a part of the property covered by this Deed of Trust; and all of the ",35],[36.1,487.75,542.5,10.0,0,"foregoing, together with said property (or the leasehold estate if this Deed of Trust is on a leasehold) are herein referred to as the ",36],[36.1,499.3,45.33,10.0,0,"\"Property\";",37],[168.2,522.4,275.72,10.0,1,"THIS DEED OF TRUST IS MADE TO SECURE TO LENDER:",38],[36.1,533.95,363.29,10.0,0,"(a) the repayment of the indebtedness evidenced by Borrower’s note (herein “Note”) dated",39],[400.4,533.95,79.38,10.0,1," {{NOTE_DATE}}",39],[479.85,533.95,98.7,10.0,0,", in the principal sum of ",39],[36.1,545.5,21.59,10.0,0,"U.S. ",40],[57.7,545.5,100.12,10.0,1,"${{LOAN_AMOUNT}}",40],[157.9,545.5,420.7,10.0,0," with payment of interest thereon, the payment of all other sums, with interest thereon, advanced in ",40],[36.1,557.05,542.55,10.0,0,"accordance herewith to protect the security of this Deed of Trust; the performance of the covenants and agreements of Borrower herein ",41],[36.1,568.6,542.55,10.0,0,"contained; and (b) repayment of any future advances, with interest thereon, made to the Borrower by Lender pursuant to paragraph 19 ",42],[36.1,580.15,542.5,10.0,0,"hereof (herein “Future Advances”); and in addition (c) this Deed of Trust shall provide the same security on behalf of the Lender, to ",43],[36.1,591.7,542.6,10.0,0,"cover extensions, modifications or renewals, including without limitation, extensions, modifications or renewals of the Note at a different ",44],[36.1,603.25,400.82,10.0,0,"rate of interest; and the performance of the covenants and agreements of Borrower herein contained.",45],[54.1,620.8,524.55,10.0,0,"Borrower covenants that Borrower is lawfully seised of the estate hereby conveyed and has the right to grant and convey the ",46],[36.1,632.35,542.5,10.0,1,"Property, that the Property is unencumbered except for encumbrances of record, and that Borrower will warrant and defend ",47],[36.1,643.9,403.06,10.0,0,"generally the title to the Property against all claims and demands, subject to encumbrances of record.",48],[36.1,661.45,421.96,10.0,0,"UNIFORM COVENANTS. BORROWER AND LENDER COVENANT AND AGREE AS FOLLOWS:",49],[54.1,673.0,182.58,10.0,1,"1. Payments of Principal and/or Interest.",50],[236.9,673.0,341.7,10.0,0," Borrower shall promptly pay, when due, the principal of and/or interest on the ",50],[36.1,684.55,542.5,10.0,0,"indebtedness evidenced by the Note, prepayment and late charges as provided in the Note, and the principal of and/or interest on any ",51],[36.1,696.1,188.65,10.0,0,"Future Advances secured by the Deed of Trust.",52]],"rules":[[36.9,186.95,569.0,186.95,1.5],[306.0,36.0,306.0,186.2,0.75]]},"mortgage":{"runs":[[54.1,712.5,134.44,10.0,0,"© Zapdocs | All Rights Reserved.",1],[303.5,724.05,8,10,0,"1",-1],[54.1,724.05,155,10.0,0,"Loan No. {{LOAN_NUMBER}}",2],[57.35,199.8,128.0,7.5,1,"THIS INSTRUMENT PREPARED BY:",3],[57.35,208.2,85.98,7.5,0,"{{BROKERAGE_NAME}}",4],[57.35,216.6,98.06,7.5,0,"{{BROKERAGE_ADDRESS}}",5],[57.35,225.0,115.95,7.5,0,"{{BROKERAGE_CITYSTATEZIP}}",6],[57.35,241.8,119.08,7.5,1,"WHEN RECORDED, RETURN TO:",7],[57.35,250.2,85.98,7.5,0,"{{BROKERAGE_NAME}}",8],[57.35,258.6,98.06,7.5,0,"{{BROKERAGE_ADDRESS}}",9],[57.35,267.0,115.95,7.5,0,"{{BROKERAGE_CITYSTATEZIP}}",10],[57.35,283.8,101.38,7.5,0,"Loan No: {{LOAN_NUMBER}}",11],[57.35,292.2,48.29,7.5,0,"APN: {{APN}}",12],[135.8,372.55,340.39,10.0,1,"MORTGAGE, ASSIGNMENT OF LEASES AND RENTS, FIXTURE FILING,",13],[234.15,382.55,143.78,10.0,1,"AND SECURITY AGREEMENT",14],[277.05,392.75,57.13,10.0,3,"(Commercial)",15],[54.1,411.25,60.75,10.0,1,"Note Amount:",17],[165.7,411.25,100.12,10.0,1,"${{LOAN_AMOUNT}}",18],[54.1,421.55,79.06,10.0,1,"Property Address:",19],[165.7,421.55,344.0,10.0,1,"{{PROPERTY_ADDRESS}}, {{PROPERTY_CITY}}, {{PROPERTY_STATE}} ",20],[54.1,431.85,92.33,10.0,1,"{{PROPERTY_ZIP}}",21],[91.25,453.0,455.3,10.0,1,"THIS IS A BALLOON MORTGAGE AND THE FINAL PRINCIPAL PAYMENT OR THE PRINCIPAL ",23],[81.0,461.6,452.7,10.0,1,"BALANCE DUE UPON MATURITY  IS ${{BALLOON_PAYMENT}}, TOGETHER WITH ACCRUED ",24],[62.9,470.2,488.9,10.0,1,"INTEREST, IF ANY, AND ALL ADVANCEMENTS MADE BY THE MORTGAGEE UNDER THE TERMS OF ",25],[173.75,478.8,264.54,10.0,1,"THIS MORTGAGE OR ANY OTHER UNPAID AMOUNTS.",26],[62.7,498.75,486.46,8.5,0,"THIS DOCUMENT CONSTITUTES A FIXTURE FILING IN ACCORDANCE WITH THE FLORIDA UNIFORM COMMERCIAL CODE.",27],[77.15,517.1,483.45,10.0,0,"This Mortgage, Assignment of Leases and Rents, Fixture Filing, and Security Agreement (the “Security Instrument” or ",28],[54.1,528.65,138.88,10.0,0,"“Mortgage”)  is  made  as  of",29],[203.94,528.65,76.79,10.0,1,"{{NOTE_DATE}}",30],[280.8,528.65,279.8,10.0,0,",  among  {{VESTING}},  (“Borrower”),  whose  address  is ",30],[54.1,540.2,113.45,10.0,1,"{{MAILING_ADDRESS}}",31],[167.65,540.2,310.83,10.0,0,"; and {{LENDER}} (“Lender”), whose address is {{LENDER_ADDRESS}}",31],[54.1,557.95,206.26,10.0,1,"TRANSFER OF RIGHTS IN THE PROPERTY",32],[90.1,573.7,470.5,10.0,0,"To secure the full and timely payment of the Indebtedness and the full and timely performance and discharge of the ",33],[54.1,585.25,506.5,10.0,0,"Obligations, Borrower MORTGAGES, WARRANTS, GRANTS, BARGAINS, SELLS, AND CONVEYS to Lender the ",34],[54.1,596.8,506.55,10.0,0,"Mortgaged Property, with power of sale and right of entry, subject only to the Permitted Encumbrances, to have and to hold  ",35],[54.1,608.35,506.55,10.0,0,"the Mortgaged Property to Lender, its successors and assigns forever, and Borrower does hereby bind itself, its successors, and ",36],[54.1,619.9,506.55,10.0,0,"its assigns to warrant and forever defend the title to the Mortgaged Property to Lender against anyone lawfully claiming it or ",37],[54.1,631.45,506.5,10.0,0,"any part of it; provided, however, that if the Indebtedness is paid in full as and when it becomes due and payable and the ",38],[54.1,643.0,506.5,10.0,0,"Obligations are performed on or before the date they are to be performed and discharged, then the liens, security interests, ",39],[54.1,654.55,506.55,10.0,0,"estates, and rights granted by the Loan Documents shall terminate; otherwise, they shall remain in full force and effect. As ",40],[54.1,666.1,506.5,10.0,0,"additional security for the full and timely payment of the Indebtedness and the full and timely performance and discharge of ",41],[54.1,677.65,506.6,10.0,0,"the Obligations, Borrower grants to Lender a security interest in the Personalty, Fixtures, Leases, and Rents under Article Nine ",42],[54.1,689.2,506.5,10.0,0,"of the Uniform Commercial Code in effect in the state where the Mortgaged Property is located. Borrower further grants, ",43]],"rules":[[54.0,357.0,558.0,357.0,0.75],[302.4,130.0,302.4,356.65,0.75],[54.0,701.95,557.95,701.95,0.5]]},"agreement":{"runs":[[54.1,712.5,134.44,10.0,0,"© Zapdocs | All Rights Reserved.",1],[303.5,724.05,8,10,0,"1",-1],[54.1,724.05,155,10.0,0,"Loan No. {{LOAN_NUMBER}}",2],[54.1,95.35,471.24,10.0,0,"THIS LOAN AND SECURITY AGREEMENT (this “Agreement”) dated as of {{NOTE_DATE}} is entered into by ",3],[54.1,106.9,487.21,10.0,0,"{{VESTING}} (“Borrower”), for the benefit of {{LENDER}} (“Lender”). In consideration of the covenants, conditions, ",4],[54.1,118.45,355.85,10.0,0,"representations, and warranties contained in this Agreement, the parties agree as follows:",5],[54.1,145.0,78.55,10.0,1,"1. DEFINITIONS.",6],[54.1,162.55,478.33,10.0,0,"As used herein, the following terms shall have the following meanings (all terms defined in this Section or in any other ",7],[54.1,174.1,476.95,10.0,0,"provision of this Agreement in the singular are to have the plural meanings when used in the plural and vice versa, and ",8],[54.1,185.65,302.06,10.0,0,"whenever the context requires, each gender shall include any other gender):",9],[54.1,205.2,74.61,10.0,1,"1.1. “Agreement”",10],[128.75,205.2,430.15,10.0,0," shall mean this Loan and Security Agreement together with all schedules and exhibits hereto, as amended, ",10],[54.1,216.75,221.4,10.0,0,"supplemented or otherwise modified from time to time.",11],[54.1,235.3,94.95,10.0,1,"1.2. “Applicable Law”",12],[149.1,235.3,402.18,10.0,0," shall mean: (a) with respect to matters relating to the creation, perfection and procedures relating to ",12],[54.1,246.85,499.62,10.0,0,"the enforcement of the liens created pursuant to a Security Instrument (including specifically, without limitation, the manner ",13],[54.1,258.4,466.33,10.0,0,"of establishing the amount of any deficiency for which Borrower is liable after any foreclosure of any Real Property ",14],[54.1,269.95,502.63,10.0,0,"Collateral), the laws of the state where the Real Property Collateral subject to such Security Instrument is located; or (b) with ",15],[54.1,281.5,478.35,10.0,0,"respect to any other Loan Document (including but not limited to the Note and this Agreement) the laws of the State of ",16],[54.1,293.05,498.83,10.0,0,"Florida (or any other jurisdiction whose laws are mandatorily applicable notwithstanding the parties’ choice of Florida law). ",17],[54.1,304.6,498.51,10.0,0,"In either case, Applicable Law shall refer to such laws, as such laws now exist, or may be changed or amended or come into ",18],[54.1,316.15,76.52,10.0,0,"effect in the future.",19],[54.1,334.7,91.83,10.0,1,"1.3. Attorneys’ Fees.”",20],[146.0,334.7,405.28,10.0,0," Any and all attorney fees (including the allocated cost of in-house counsel), paralegal, and law clerk ",20],[54.1,346.25,489.63,10.0,0,"fees, including, without limitation, fees for advice, negotiation, consultation, arbitration, and litigation at the pretrial, trial, ",21],[54.1,357.8,479.16,10.0,0,"and appellate levels, and in any bankruptcy proceedings. and attorney costs and expenses incurred or paid by Lender as ",22],[54.1,369.35,134.02,10.0,0,"provided in the Loan Documents.",23],[54.1,387.9,103.26,10.0,1,"1.4. “Bankruptcy Code”",24],[157.4,387.9,380.74,10.0,0," shall mean the provisions of Title 11 of the United States Code, as amended; I] U.S.C. §§ 101-",24],[54.1,399.45,290.45,10.0,0,"1532 or any bankruptcy, insolvency, state or federal debtor relief statute.",25],[54.1,418.0,70.21,10.0,1,"1.5. “Collateral”",26],[124.35,418.0,220.24,10.0,0," shall mean the collateral described in Section 2 below.",26],[54.1,436.55,117.14,10.0,1,"1.6. “Environmental Laws”",27],[171.3,436.55,367.63,10.0,0," shall mean any Governmental Requirements pertaining to health, industrial hygiene, or the ",27],[54.1,448.1,504.9,10.0,0,"environment, including, without limitation, the Comprehensive Environmental Response, Compensation, and Liability Act of ",28],[54.1,459.65,493.15,10.0,0,"1980 (CERCLA) as amended (42 United States Code (“U.S.C.”) §§ 9601-9675); the Resource Conservation and Recovery ",29],[54.1,471.2,504.35,10.0,0,"Act of 1976 (RCRA) (42 U.S.C, §§ 6901-6992k); the Hazardous Materials Transportation Act (49 U.S.C. §§ 5101-5127): the ",30],[54.1,482.75,486.55,10.0,0,"Federal Water Pollution Control Act (33 U.S.C. §§ 1251-1376); the Clean Air Act (42 U.S.C. §§ 7401-76714); the Toxic ",31],[54.1,494.3,490.71,10.0,0,"Substances Control Act (15 U.S.C. §§ 2601-2692); the Refuse Act (33 U.S.C. §§ 407-426p); the Emergency Planning and ",32],[54.1,505.85,496.03,10.0,0,"Community Right-To-Know Act (42 U.S.C. §§ 11001- 11050); the Safe Drinking Water Act (42 U.S.C, §§ 300f-300j), and ",33],[54.1,517.4,495.16,10.0,0,"all present or future environmental quality or protection laws, statutes or codes or other requirements of any federal or state ",34],[54.1,528.95,405.06,10.0,0,"governmental unit, or of any regional or local governmental unit with jurisdiction over the Collateral.",35],[54.1,547.5,99.9,10.0,1,"1.7. “Event of Default” ",36],[154.05,547.5,280.21,10.0,0,"shall mean any event specified in the Event of Default heading below.",36],[54.1,566.05,133.77,10.0,1,"1.8. “Governmental Authority”",37],[187.95,566.05,367.31,10.0,0," shall mean any and all courts, boards, agencies, commissions, offices, or authorities of any ",37],[54.1,577.6,491.86,10.0,0,"nature whatsoever for any governmental unit (federal, state, county, district, municipal, city, or otherwise) whether now or ",38],[54.1,589.15,70.12,10.0,0,"later in existence.",39],[54.1,607.7,151.49,10.0,1,"1.9. “Governmental Requirements”",40],[205.7,607.7,327.88,10.0,0," shall mean any and all laws, statutes, codes, ordinances, regulations, enactments, ",40],[54.1,619.25,254.7,10.0,0,"decrees, judgments, and orders of any Governmental Authority.",41],[54.1,637.8,78.57,10.0,1,"1.10. “Guarantor”",42],[132.7,637.8,353.5,10.0,0," shall mean {{SIGNATURE_FOOTER}},",42],[54.1,649.35,496.09,10.0,0,"and any other guarantor of any Indebtedness evidenced by a Loan Document ",43],[54.1,660.9,164.23,10.0,0,"between Lender and any other guarantor.",44],[54.1,679.45,74.13,10.0,1,"1.11. “Guaranty”",45],[128.25,679.45,414.54,10.0,0," shall mean each Guaranty, Limited Guaranty, Springing Guaranty, or Guaranty of Completion of even ",45],[54.1,691.0,154.5,10.0,0,"date herewith executed by a Guarantor",46],[218.5,77.3,175.16,10,1,"LOAN AND SECURITY AGREEMENT",-2]],"rules":[[54.1,146.2,132.7,146.2,0.6],[54.0,701.95,557.95,701.95,0.5]]}};

const TEMPLATE_STATES = {
  CA: {county: "Los Angeles", city: "Sample City"},
  FL: {county: "Orange", city: "Sample City"},
  TN: {county: "Davidson", city: "Sample City"},
  TX: {county: "Travis", city: "Sample City"},
  GA: {county: "Fulton", city: "Sample City"},
};
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "2-digit", day: "2-digit", year: "numeric", timeZone: "UTC",
});
const dateAt = months => dateFormat.format(new Date(Date.UTC(2027, months, 1)));
const bareMoney = value => money(value).replace(/^\$/, "");

function templateValues(page, stateCode, loan) {
  // The supplied collateral fronts are California and Florida reference
  // specimens, not substitutions for TN, TX or GA legal instruments.
  const code = page === "dot" ? "CA" :
    page === "mortgage" || page === "agreement" ? "FL" : stateCode;
  const sample = TEMPLATE_STATES[code] || TEMPLATE_STATES.CA;
  const locality = sample.city + ", " + code + " 00000";
  return {
    VESTING: "Example Borrower LLC",
    LENDER: "Example Lender LLC",
    LOAN_AMOUNT: bareMoney(loan.amount),
    INTEREST_RATE: loan.rate.toFixed(2),
    MONTHLY_PAYMENT: bareMoney(loan.monthlyInterest),
    BALLOON_PAYMENT: bareMoney(loan.principalAtMaturity),
    LOAN_TERM: loan.term + (loan.term === 1 ? " month" : " months"),
    NOTE_DATE: dateAt(0),
    FIRST_PAYMENT: dateAt(1),
    MATURITY_DATE: dateAt(loan.term),
    NOTE_DAY: "1st",
    NOTE_MONTH: "January",
    NOTE_YEAR: "2027",
    COUNTY: sample.county,
    PROPERTY_STATE: code,
    PROPERTY_ADDRESS: "100 Sample Ave",
    PROPERTY_CITY: sample.city,
    PROPERTY_ZIP: "00000",
    MAILING_ADDRESS: "100 Sample Ave, " + locality,
    LENDER_ADDRESS: "200 Example Ave, " + locality,
    BROKERAGE_NAME: "Example Brokerage",
    BROKERAGE_ADDRESS: "300 Sample Way",
    BROKERAGE_CITYSTATEZIP: locality,
    LOAN_NUMBER: "DEMO-001",
    LOAN_NAME: "Sample loan",
    APN: "000-000-000",
    TITLE_NUMBER: "DEMO-TITLE",
    TRUSTEE: "Example Trustee",
    TRUSTEE_ADDRESS: "400 Sample Way, " + locality,
    SIGNATURE_FOOTER: "Example Guarantor",
    COMMISSION: "0.00",
  };
}

function replaceTemplateFields(text, values) {
  return text.replace(/\{\{\s*([A-Z_0-9]+)\s*\}\}/g, (_, key) => values[key] ?? "—")
    .replace(/\{%[^%]*%\}/g, "");
}

// Render at 2.5x the original Letter-page dimensions to keep type legible
// when the preview is opened at full size. It remains a display-only sample.
function paintTemplate(canvas, page, stateCode, loan) {
  const data = TEMPLATE_PAGES[page];
  if (!data || !canvas || !loan) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const values = templateValues(page, stateCode, loan);
  const scale = canvas.width / 612;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 612, 792);
  ctx.strokeStyle = "#161616";
  for (const [x1,y1,x2,y2,width] of data.rules) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1,y1);
    ctx.lineTo(x2,y2);
    ctx.stroke();
  }
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = "#161616";
  const fontFor = (size, flags) => (flags & 2 ? "italic " : "") +
    (flags & 1 ? "bold " : "") + size + "px " +
    (flags & 4 ? 'Arial, "Liberation Sans", sans-serif' : '"Times New Roman", "Liberation Serif", serif');
  const lineMap = new Map();
  data.runs.forEach(run => {
    const id = run[6];
    if (!lineMap.has(id)) lineMap.set(id, []);
    lineMap.get(id).push(run);
  });
  const lines = [...lineMap.values()];
  for (const runs of lines) {
    const dynamic = runs.some(run => run[5] !== replaceTemplateFields(run[5], values));
    if (!dynamic) {
      for (const [x,y,width,size,flags,raw] of runs) {
        ctx.font = fontFor(size, flags);
        const measured = ctx.measureText(raw).width;
        const fit = measured > 0 ? Math.min(1.18, width / measured) : 1;
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(fit,1);
        ctx.fillText(raw,0,0);
        ctx.restore();
      }
      continue;
    }
    // Fit a changing line as a unit rather than squashing individual
    // placeholder values. Only distinct columns stay fixed in place.
    const sorted = [...runs].sort((a,b)=>a[0]-b[0]);
    const first = sorted[0], last = sorted[sorted.length-1];
    const left = first[0], right = last[0] + last[2];
    const y = first[1];
    const mid = (left + right) / 2;
    const center = Math.abs(mid - 306) < 10 && left > 60;
    const rightAlign = !center && right > 550 && left > 280;
    let rightLimit = page === "dot" ? 575 : 558;
    // A separate column or tab-aligned field on the same line remains intact.
    for (const other of lines) {
      if (other === runs) continue;
      const otherLeft = Math.min(...other.map(run=>run[0]));
      if (Math.abs(other[0][1] - y) < 1.5 && otherLeft > left + 8) {
        rightLimit = Math.min(rightLimit, otherLeft - 4);
      }
    }
    const layout = [];
    let cursor = 0;
    for (let i=0; i<sorted.length; i++) {
      const [x,baseline,width,size,flags,raw] = sorted[i];
      const text = replaceTemplateFields(raw, values);
      const previous = sorted[i-1];
      if (previous) cursor += Math.max(0, x - previous[0] - previous[2]);
      ctx.font = fontFor(size, flags);
      const natural = ctx.measureText(text).width;
      layout.push({text, baseline, size, flags, offset:cursor});
      cursor += natural;
    }
    const available = Math.max(5, center ? Math.min(mid - (page === "dot" ? 36 : 54),rightLimit-mid)*2 :
      rightAlign ? right - Math.max(300,left-50) : rightLimit-left);
    const fit = cursor > available ? available / cursor : 1;
    const lineX = center ? mid - cursor*fit/2 : rightAlign ? right - cursor*fit : left;
    ctx.save();
    ctx.translate(lineX,0);
    ctx.scale(fit,1);
    for (const run of layout) {
      ctx.font = fontFor(run.size,run.flags);
      ctx.fillText(run.text,run.offset,run.baseline);
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(306,396);
  ctx.rotate(-Math.PI / 6);
  ctx.font = 'bold 61px Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(56,35,238,0.13)";
  ctx.fillText("SAMPLE ONLY", 0, -10, 560);
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillText("NOT FOR SIGNATURE",0,37,380);
  ctx.restore();
}

function DocumentFront({ page, stateCode, loan, title }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    paintTemplate(canvasRef.current, page, stateCode, loan);
  }, [page, stateCode, loan]);
  return <canvas
    className="zid-template-canvas"
    ref={canvasRef}
    width={1530}
    height={1980}
    role="img"
    aria-label={title + " — fictional first page, sample only, not for signature"}
  >{title}: fictional first-page illustration. This public view is not a generated legal document.</canvas>;
}


export default function InteractiveDemo() {
  const [fields, setFields] = useState(INITIAL);
  const [preview, setPreview] = useState(false);
  const [activeDoc, setActiveDoc] = useState("note");
  const state = STATES[fields.state];
  const loan = calculateDemoLoan(fields.amount, fields.rate, fields.term);
  const dialogRef = useRef(null);
  const mortgage = { id: "mortgage", name: "Mortgage", desc: "Florida commercial mortgage · first page" };
  const deed = { id: "dot", name: "Deed of trust", desc: "California deed of trust · first page" };
  const documents = [
    { id: "note", name: "Secured note", desc: "Actual note template · first page" },
    ...(fields.state === "FL" ? [mortgage, deed] : [deed, mortgage]),
    { id: "agreement", name: "Loan and security agreement", desc: "Florida agreement · first page" },
  ];
  const current = documents.find(doc => doc.id === activeDoc) || documents[0];

  useSiteSeo({
    title: "Interactive Loan Document Software Demo | ZapDocs",
    description: "Explore a fictional private lending loan, estimate interest-only payments and preview state-specific document workflows. No account required.",
    canonical: "https://zapdocs.app/interactive-demo",
    schemaJson: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": "https://zapdocs.app/interactive-demo#webpage",
      name: "ZapDocs Interactive Demo",
      url: "https://zapdocs.app/interactive-demo",
      isPartOf: { "@id": "https://zapdocs.app/#website" },
      publisher: { "@id": "https://zapdocs.app/#organization" },
    }),
  });

  useEffect(() => { window.scrollTo(0, 0); }, []);
  function update(key, value) {
    setFields(old => ({ ...old, [key]: value }));
  }
  function reset() {
    setFields(INITIAL);
    setPreview(false);
    setActiveDoc("note");
  }
  function showPreview(event) {
    event.preventDefault();
    if (!loan) return;
    if (!preview) track("demo_completed");
    setPreview(true);
    setActiveDoc("note");
  }

  return <main className="zid">
    <style>{`
      .zid{--ink:#101333;--blue:#3823ee;--muted:#535e73;--line:#e0e5ee;--soft:#f4f6fb;background:#fff;color:var(--ink);font-family:Inter,system-ui,sans-serif;line-height:1.55}
      .zid *{box-sizing:border-box}.zid button,.zid input,.zid select{font:inherit}.zid a{color:var(--blue);text-decoration:none}.zid a:hover{text-decoration:underline}.zid :focus-visible{outline:3px solid #6587f5;outline-offset:3px}
      .zid-wrap{max-width:1240px;padding:0 28px;margin:auto}.zid-hero{padding:58px 0 34px;background:radial-gradient(ellipse at top,#e7e9ff 0,transparent 80%);text-align:center}
      .zid-kicker{font-size:12px;font-weight:800;letter-spacing:.11em;color:var(--blue);text-transform:uppercase;margin:0 0 10px}
      .zid h1{font-size:clamp(36px,5.2vw,59px);line-height:1.08;letter-spacing:-.045em;margin:0 auto 12px;max-width:830px}.zid-hero p{font-size:18px;max-width:670px;margin:0 auto;color:var(--muted)}
      .zid-shell{border:1px solid var(--line);border-radius:22px;overflow:hidden;box-shadow:0 16px 45px #1013330c;margin-bottom:28px}
      .zid-top{display:flex;justify-content:space-between;align-items:center;gap:12px;background:#fff;padding:15px 22px;border-bottom:1px solid var(--line)}.zid-brand{font-weight:800;display:flex;align-items:center;gap:8px}.zid-bolt{background:var(--blue);color:white;width:30px;height:30px;border-radius:8px;display:grid;place-items:center}
      .zid-tag{color:#3935ac;background:#eef1ff;padding:5px 10px;border-radius:7px;font-size:12px;font-weight:750}
      .zid-content{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.02fr);align-items:start;background:var(--soft)}
      .zid-left,.zid-right{min-width:0;padding:24px}.zid-right{border-left:1px solid var(--line)}
      .zid-panel{padding:22px;background:white;border:1px solid var(--line);border-radius:16px;min-width:0}.zid h2{font-size:22px;letter-spacing:-.025em;line-height:1.3;margin:0 0 5px}.zid h3{font-size:16px;margin:0 0 7px}
      .zid-sub{color:var(--muted);font-size:14px;margin:0 0 18px}.zid-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}.zid-field{display:flex;flex-direction:column;gap:6px;min-width:0}.zid-field-wide{grid-column:1/-1}
      .zid-field label{font-weight:700;font-size:14px}.zid input,.zid select{width:100%;min-width:0;border:1px solid #cdd2e2;padding:12px;border-radius:9px;color:var(--ink);background:white;min-height:44px}.zid-hint{font-size:12px;color:var(--muted);margin:0}.zid-error{color:#a12727;background:#fff2f2;padding:12px;border-radius:8px;font-size:14px}
      .zid-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:18px 0}.zid-metric{border:1px solid #e0e5ee;background:#f7f8ff;border-radius:10px;padding:12px;min-width:0}.zid-metric span{display:block;font-size:12px;color:var(--muted);line-height:1.3}.zid-metric strong{display:block;font-size:clamp(17px,2vw,24px);letter-spacing:-.035em;overflow-wrap:anywhere;margin-top:5px}.zid-metric.primary strong{color:#176b50}
      .zid-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}.zid-btn{min-height:44px;display:inline-flex;align-items:center;justify-content:center;text-align:center;border:1px solid #d7dce8;background:#fff;color:var(--blue);padding:11px 16px;border-radius:999px;font-size:14px!important;font-weight:750;cursor:pointer;text-decoration:none!important}.zid-btn.primary{background:var(--blue);border-color:var(--blue);color:white}.zid-btn:disabled{opacity:.5;cursor:not-allowed}.zid-btn:hover:not(:disabled){filter:brightness(.96)}.zid-btn.fill{flex:1}
      .zid-document-list{display:grid;gap:8px;margin:16px 0}.zid-doc-option{display:flex;text-align:left;align-items:center;gap:11px;width:100%;border:1px solid var(--line);background:white;color:var(--ink);padding:12px;border-radius:10px;cursor:pointer;min-height:55px}.zid-doc-option[aria-pressed=true]{border-color:var(--blue);background:#f3f2ff}.zid-doc-option:disabled{cursor:default;opacity:.8}.zid-doc-icon{color:var(--blue);display:grid;place-items:center;background:#eceaff;width:34px;height:34px;flex:none;border-radius:7px}.zid-doc-option strong{display:block;font-size:14px}.zid-doc-option small{display:block;color:var(--muted);font-size:12px}.zid-doc-arrow{margin-left:auto;color:var(--muted)}
      .zid-preview-empty{display:grid;place-items:center;text-align:center;min-height:208px;border:1px dashed #c7cce1;border-radius:12px;padding:25px;color:var(--muted);background:#fafaff;gap:10px}.zid-preview-empty svg{color:var(--blue)}
      .zid-disclaimer{font-size:12px;color:var(--muted);margin:13px 0 0}.zid-cta{display:flex;align-items:center;justify-content:space-between;gap:20px;background:#eef1ff;border:1px solid #dce2ff;border-radius:16px;padding:24px;margin:0 0 44px}.zid-cta p{color:var(--muted);margin:3px 0 0}.zid-cta .zid-actions{margin:0;flex-shrink:0}
      @media(max-width:900px){.zid-content{grid-template-columns:1fr}.zid-right{border-left:0;border-top:1px solid var(--line)}.zid-cta{align-items:flex-start;flex-direction:column}.zid-left,.zid-right{padding:18px}}
      @media(max-width:520px){.zid-wrap{padding:0 14px}.zid-hero{padding:35px 0 24px}.zid-hero p{font-size:16px}.zid-top{padding:12px 14px}.zid-left,.zid-right{padding:10px}.zid-panel{padding:15px}.zid-fields,.zid-metrics{grid-template-columns:1fr}.zid-paper-container{padding:10px}.zid-cta{padding:17px;margin-bottom:25px}.zid-cta .zid-actions,.zid-actions .fill{width:100%}.zid-brand{font-size:14px}.zid-tag{font-size:11px}}

      .zid-content{grid-template-columns:minmax(0,.83fr) minmax(0,1.17fr)}
      .zid-paper-container{padding:14px;display:block;background:#e7e9f2;border-radius:12px;min-width:0}
      .zid-template-canvas{display:block;width:100%;height:auto;aspect-ratio:8.5/11;background:#fff;box-shadow:0 5px 18px #11133319;border:1px solid #d9deea}
      .zid-template-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 10px;padding:0 2px;font-size:12px;color:var(--muted)}
      .zid-template-toolbar strong{color:var(--ink);font-size:13px;display:block}
      .zid-template-toolbar .zid-btn{padding:8px 12px;min-height:36px;font-size:12px!important;flex:none}
      .zid-template-caption{font:12px/1.5 Inter,system-ui,sans-serif;color:var(--muted);margin:12px 2px 0}
      .zid-template-dialog{width:min(880px,calc(100vw - 28px));max-width:none;max-height:92vh;margin:auto;padding:0;border:1px solid #d9deea;border-radius:14px;background:#eef0f6;overflow:auto;color:var(--ink);box-shadow:0 24px 70px #11133340}
      .zid-template-dialog::backdrop{background:#111333a6}
      .zid-template-dialog-bar{position:sticky;top:0;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:12px;background:#fff;padding:13px 18px;border-bottom:1px solid var(--line)}
      .zid-template-dialog-body{padding:18px;max-width:790px;margin:0 auto}
      @media(max-width:900px){.zid-content{grid-template-columns:1fr}}
      @media(max-width:520px){.zid-paper-container{padding:8px}.zid-template-dialog-body{padding:8px}.zid-template-toolbar{flex-wrap:wrap}}
    `}</style>
    <section className="zid-hero"><div className="zid-wrap">
      <p className="zid-kicker">Interactive product demo</p>
      <h1>Try ZapDocs with a sample loan.</h1>
      <p>Choose a state, customize fictional loan terms and see how your information flows into a state-specific document package. No account required.</p>
    </div></section>
    <div className="zid-wrap">
      <section className="zid-shell" aria-label="Interactive loan demonstration">
        <div className="zid-top"><span className="zid-brand"><span className="zid-bolt" aria-hidden="true">⚡</span> ZapDocs workspace</span><span className="zid-tag">Fictional demo</span></div>
        <div className="zid-content">
          <div className="zid-left">
            <form className="zid-panel" onSubmit={showPreview}>
              <h2>Loan information</h2>
              <p className="zid-sub">Explore a fixed-rate, interest-only loan. No real borrower details are needed.</p>
              <div className="zid-fields">
                <div className="zid-field zid-field-wide"><label htmlFor="zid-state">Property state</label><select id="zid-state" value={fields.state} onChange={e => update("state", e.target.value)}>{Object.entries(STATES).map(([code, item]) => <option key={code} value={code}>{item.name}</option>)}</select></div>
                <div className="zid-field"><label htmlFor="zid-amount">Loan amount ($)</label><input id="zid-amount" type="number" inputMode="decimal" min="1000" max="100000000" step="0.01" required value={fields.amount} onChange={e => update("amount", e.target.value)}/></div>
                <div className="zid-field"><label htmlFor="zid-rate">Annual interest (%)</label><input id="zid-rate" type="number" inputMode="decimal" min="0" max="100" step="0.01" required value={fields.rate} onChange={e => update("rate", e.target.value)}/></div>
                <div className="zid-field"><label htmlFor="zid-term">Term (months)</label><input id="zid-term" type="number" inputMode="numeric" min="1" max="120" step="1" required value={fields.term} onChange={e => update("term", e.target.value)}/></div>
                <div className="zid-field"><label htmlFor="zid-payment">Payment structure</label><input id="zid-payment" value="Interest only" readOnly/></div>
              </div>
              {loan ? <div className="zid-metrics" aria-live="polite">
                <div className="zid-metric primary"><span>Monthly interest</span><strong>{money(loan.monthlyInterest)}</strong></div>
                <div className="zid-metric"><span>Principal due at maturity</span><strong>{money(loan.principalAtMaturity)}</strong></div>
                <div className="zid-metric"><span>Final payment incl. interest</span><strong>{money(loan.finalPayment)}</strong></div>
                <div className="zid-metric"><span>Total scheduled interest</span><strong>{money(loan.totalInterest)}</strong></div>
              </div> : <p className="zid-error" role="status">Enter an amount from $1,000 to $100 million, an annual rate from 0% to 100%, and a whole-number term from 1 to 120 months.</p>}
              <p className="zid-hint">Assumes equal monthly interest payments, no principal reduction, no prepaid interest, no charges and no partial periods. Figures are illustrative, not a quote or statement of payoff.</p>
              <div className="zid-actions"><button type="submit" className="zid-btn primary fill" disabled={!loan}>Preview example package →</button><button type="button" className="zid-btn" onClick={reset}>Reset</button></div>
            </form>
          </div>
          <div className="zid-right">
            <section className="zid-panel" aria-labelledby="zid-package-title">
              <h2 id="zid-package-title">{state.name} document workflow</h2>
              <p className="zid-sub">Preview the first page of an actual template using fictional loan information. California and Florida reference templates are available for comparison.</p>
              <div className="zid-document-list">{documents.map(doc => <button key={doc.id} className="zid-doc-option" type="button" disabled={!preview || !loan} aria-pressed={preview && activeDoc === doc.id} onClick={() => {track("sample_viewed");setActiveDoc(doc.id)}}>
                <span className="zid-doc-icon" aria-hidden="true"><svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 12h6M9 16h6"/></svg></span><span><strong>{doc.name}</strong><small>{doc.desc}</small></span><span className="zid-doc-arrow" aria-hidden="true">›</span>
              </button>)}</div>
              {preview && loan ? <>
                <div className="zid-paper-container" aria-live="polite">
                  <div className="zid-template-toolbar">
                    <div><strong>{current.name}</strong><span>First page · Sample only</span></div>
                    <button className="zid-btn" type="button" onClick={() => dialogRef.current?.showModal()}>Enlarge preview ↗</button>
                  </div>
                  <DocumentFront page={current.id} stateCode={fields.state} loan={loan} title={current.name} />
                  <p className="zid-template-caption">First-page visual preview using fictional information. The mortgage and loan and security agreement are Florida reference examples; the deed of trust is a California reference example. Estimated payments use the simplified calculation shown above, not any template-specific day-count convention. Not for signature.</p>
                </div>
                <dialog ref={dialogRef} className="zid-template-dialog" aria-label={current.name + " enlarged preview"}>
                  <div className="zid-template-dialog-bar"><strong>{current.name} · Sample only</strong><button type="button" className="zid-btn" onClick={() => dialogRef.current?.close()}>Close ✕</button></div>
                  <div className="zid-template-dialog-body"><DocumentFront page={current.id} stateCode={fields.state} loan={loan} title={current.name} /></div>
                </dialog>
              </> : <div className="zid-preview-empty"><svg width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 12h6M9 16h6"/></svg><strong>{loan ? "Your sample preview is ready to explore" : "Complete valid loan terms to continue"}</strong><span>Use the preview button to see the first pages of the example loan documents.</span></div>}
              <p className="zid-disclaimer">This public demo does not create loans, upload documents or generate legal agreements. Available production packages vary by state, transaction and access.</p>
            </section>
          </div>
        </div>
      </section>
      <section className="zid-cta">
        <div><h2>Ready to explore the real workspace?</h2><p>Compare plans or register for private lending document preparation.</p></div>
        <div className="zid-actions"><a className="zid-btn primary" href="/signup">Create account</a><a className="zid-btn" href="/pricing">View pricing</a><a className="zid-btn" href="/demo">Request beta access</a></div>
      </section>
      <p className="zid-disclaimer" style={{paddingBottom:24}}>ZapDocs provides document preparation software, not legal advice. <a href="/sample-documents">Browse sample document illustrations</a> or <a href="/supported-states">review supported states</a>.</p>
    </div>
  </main>;
}
