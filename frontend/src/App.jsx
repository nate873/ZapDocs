import Settings from "./settings/Settings.jsx";
import Onboarding, { onboardingComplete, companyOnboardingComplete } from "./Onboarding.jsx";
import BillingSettings from "./settings/BillingSettings.jsx";
import Header, { ZapDocsLogo } from "./Header.jsx";
import DashboardLoader, { useDashboardEntrance } from "./DashboardLoader.jsx";
import Demo from "./Demo";
import Pricing from "./Pricing";
import FreeTrial from "./FreeTrial";
import SitePages, { siteRoute } from "./SitePages";
import ZapDocsLegal, { legalRoute } from "./ZapDocsLegal";
import LightningDocsAlternative from "./LightningDocsAlternative";
import GoDocsAlternative from "./GoDocsAlternative";
import TheMortgageOfficeAlternative from "./TheMortageOfficeAlternative";
import LoanSoftwareComparison from "./LoanSoftwareComparison";
import LoanSeoPage, { seoRoute, useHomeSeo } from "./LoanSeoPages";
import PrelimImport from "./PrelimImport.jsx";
import PublicResources, { resourceRoute } from "./PublicResources.jsx";
import { useSiteSeo } from "./SiteSeo.js";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { createClient } from "@supabase/supabase-js";

// Validate configuration before constructing the client. An invalid .env value
// must not crash the entire app (including the public landing page).
const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL ?? "").trim();
const supabasePublishableKey = String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "").trim();
let supabaseConfigError = "";
try {
  const parsed = new URL(supabaseUrl);
  if (!["https:", "http:"].includes(parsed.protocol) || !parsed.hostname) {
    throw new Error("URL must use HTTPS or HTTP.");
  }
  if (!supabasePublishableKey) {
    throw new Error("VITE_SUPABASE_PUBLISHABLE_KEY is missing.");
  }
} catch (error) {
  supabaseConfigError = `Invalid frontend Supabase configuration: ${error.message} Set VITE_SUPABASE_URL to your project's base URL (https://YOUR_PROJECT.supabase.co) in webapp/frontend/.env and restart Vite.`;
}
let supabase = null;
if (!supabaseConfigError) {
  try {
    supabase = createClient(supabaseUrl, supabasePublishableKey);
  } catch (error) {
    supabaseConfigError = `Unable to initialize Supabase: ${error.message}`;
  }
}

async function authFetch(path, options = {}) {
  if (!supabase) throw new Error("Supabase is not configured in the React .env file.");
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session?.access_token) throw new Error("Please sign in to ZapDocs again.");
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body && !(options.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
      Authorization: `Bearer ${session.access_token}`,
    },
  });
  return response;
}

async function apiJson(path, options = {}) {
  const response = await authFetch(path, options);
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const message = data?.error || data?.details || `Request failed (${response.status})`;
    if (typeof message === "string" && message.includes("Texas and Georgia are internal attorney-review drafts only")) {
      throw new Error("The server is running an older ZapDocs backend. Replace app.py and restart or redeploy the API server.");
    }
    throw new Error(message);
  }
  return data;
}

import loanScreen from "./assets/loanscreen.png";
import loanScreen2 from "./assets/loanscreen2.png";
import happyPeople from "./assets/happypeople.webp";
import notePreview from "./assets/3333.png";
import mortgagePreview from "./assets/screenshot2.png";
import deedPreview from "./assets/screenshot3.png";

// All five states follow the standard ZapDocs document workflow.
const TX_GA_STATE_NAMES = { TX: "Texas", GA: "Georgia" };
const DOCUMENT_STATE_NAMES = { FL: "Florida", CA: "California", TN: "Tennessee", ...TX_GA_STATE_NAMES };
const isTxGa = state => Object.hasOwn(TX_GA_STATE_NAMES, state);
const usesThirty365 = state => state === "TN" || isTxGa(state);
// Show transaction scope as ordinary loan/property fields, not an approval or review workflow.
// Retain existing backing keys/values to avoid rewriting saved loan records.
const TX_GA_SCOPE_FIELDS = [
  ["REVIEW_BUSINESS_PURPOSE", "Loan Purpose"],
  ["REVIEW_NON_OWNER_OCCUPIED", "Occupancy"],
  ["REVIEW_TX_NON_HOMESTEAD", "Homestead Status"],
];
const TX_GA_FIELD_OPTIONS = {
  REVIEW_BUSINESS_PURPOSE: [["yes","Business purpose"],["no","Consumer / personal purpose"]],
  REVIEW_NON_OWNER_OCCUPIED: [["yes","Non-owner-occupied"],["no","Owner-occupied"]],
  REVIEW_TX_NON_HOMESTEAD: [["yes","Verified nonhomestead"],["no","Homestead"],["unknown","Not verified"]],
};
const isLegacySample = fields => fields?.REVIEW_SAMPLE_CONFIRMED === "yes";
const PORTFOLIO_FIELD_KEYS = [
  "LOAN_NUMBER","BORROWER_1","BORROWER_2","VESTING","PROPERTY_ADDRESS","PROPERTY_CITY",
  "PROPERTY_STATE","STATE","MATURITY_DATE","LOAN_AMOUNT","INTEREST_RATE","LOAN_POSITION",
  "PROPERTY_TYPE","LENDER_NAME","LENDER","REVIEW_SAMPLE_CONFIRMED"
];
const pickPortfolioFields = f => Object.fromEntries(PORTFOLIO_FIELD_KEYS.map(key=>[key,f?.[key]??""]));
const hasPortfolioSummary = loan => Boolean(loan?.fields && PORTFOLIO_FIELD_KEYS.every(key=>Object.hasOwn(loan.fields,key)));
function mergePortfolioRecord(records, saved) {
  if (!saved?.id) return records;
  const row = {id:saved.id,label:saved.label||"",fields:pickPortfolioFields(saved.fields)};
  return records.some(item=>item.id===row.id)
    ? records.map(item=>item.id===row.id?{...item,...row}:item)
    : [...records,row];
}
const FIELD_GROUPS = [
  {
    name: "Loan Info",
    fields: [
      ["LOAN_NUMBER", "Loan Number"],
      ["LOAN_AMOUNT", "Loan Amount ($)"],
      ["INTEREST_RATE", "Interest Rate (%)"],
      ["MONTHLY_PAYMENT", "Regular Monthly Interest Payment ($)"],
      ["NUMBER_OF_PAYMENTS", "Number of Payments (Note table)"],
      ["LOAN_TERM", "Loan Term (e.g. 36 months)"],
      ["BALLOON_PAYMENT", "Balloon Payment ($)"],
      ["COMMISSION", "Commission ($)"],
      ["DEFAULT_RATE", "Default Rate (%)"],
      ["LOAN_POSITION", "Loan Position (e.g. 1st)"],
    ],
  },
  {
    name: "Dates",
    fields: [
      ["NOTE_DATE", "Note Date (e.g. August 11, 2026)"],
      ["CLOSING_DATE", "Closing Date"],
      ["FIRST_PAYMENT", "First Payment Date"],
      ["MATURITY_DATE", "Maturity Date"],
      ["SERVICING_DATE", "Servicing Agreement Date (e.g. August 11, 2026)"],
    ],
  },
  {
    name: "Prepayment (FL Note, Sec. 5)",
    fields: [
      ["PREPAID_NUMBER_MONTHS", "Number of Prepaid Months"],
      ["PREPAID_PAYMENTS", "Prepaid Payments Total ($)"],
      ["FIRST_PREPAID_MONTH", "First Prepaid Month (e.g. September 2026)"],
      ["LAST_PREPAID_MONTH", "Last Prepaid Month (e.g. February 2027)"],
      ["FIRST_PAYMENT_DUE", "First Payment Due to Servicer (date)"],
    ],
  },
  {
    name: "California Note",
    states: ["CA"],
    fields: [
      ["PREPAYMENT_PENALTY", "Prepayment Penalty (full clause / formula)"],
      ["PREPAID_NUMBER_MONTHS", "Number of Prepaid Months"],
      ["PREPAID_PAYMENTS", "Total Prepaid Payments ($)"],
      ["FIRST_PREPAID", "First Prepaid Period (e.g. November 2026)"],
      ["LAST_PREPAID", "Last Prepaid Period (e.g. April 2027)"],
      ["FIRST_PAYMENT_DATE", "First Payment Date to Servicer"],
    ],
  },
  {
    name: "Property",
    fields: [
      ["PROPERTY_ADDRESS", "Property Address"],
      ["PROPERTY_CITY", "Property City"],
      ["PROPERTY_STATE", "Property State"],
      ["PROPERTY_ZIP", "Property Zip"],
      ["COUNTY", "County"],
      ["VENUE_COUNTY", "Dispute Venue County"],
      ["LEGAL_DESCRIPTION", "Legal Description — Exhibit A"],
      ["APN", "APN (Parcel Number)"],
      ["TITLE_NUMBER", "Title Number"],
      ["TRUSTEE", "Trustee (CA / TN / TX)"],
      ["TRUSTEE_ADDRESS", "Trustee Address (Deed of Trust)"],
      ["CITY", "Execution City (CA Note header)"],
      ["INTEREST_COMMENCE", "Interest Commencement Date"],
      ["PROPERTY_TYPE", "Property Type"],
    ],
  },
  {
    name: "Brokerage",
    fields: [
      ["BROKERAGE", "Brokerage / Broker Legal Name"],
      ["BROKERAGE_REP", "Broker Name (footer)"],
      ["NMLS", "NMLS License Number"],
      ["DRE", "California DRE License Number"],
      ["BROKERAGE_NAME", "Brokerage Name (Recording information)"],
      ["BROKERAGE_ADDRESS", "Brokerage Street Address"],
      ["BROKERAGE_CITYSTATEZIP", "Brokerage City, State ZIP"],
      ["BROKERAGE_PHONE", "Brokerage Phone"],
      ["BROKERAGE_FAX", "Brokerage Fax"],
      ["BROKER_REPRESENTATIVE", "Broker Representative (legacy / optional)"],
    ],
  },
  {
    name: "Borrower",
    fields: [
      ["VESTING", "Vesting / Borrower Entity Name"],
      ["MAILING_ADDRESS", "Borrower Mailing Address (in full)"],
      ["BORROWER_1", "Borrower 1 Name"],
      ["BORROWER_2", "Borrower 2 Name (optional)"],
      ["TAX_ID", "Borrower Tax ID / SSN"],
      ["TAX_ID_2", "Borrower 2 Tax ID (CA boiler, if applicable)"],
      ["SIGNATURE_FOOTER", "Signer 1 Name"],
      ["SIGNATURE_TITLE", "Signer 1 Title"],
      ["SIGNATURE_FOOTER_2", "Signer 2 Name (optional)"],
      ["SIGNATURE_TITLE_2", "Signer 2 Title (optional)"],
    ],
  },
  {
    name: "Lender",
    fields: [
      ["LENDER", "Lender Vesting"],
      ["LENDER_NAME", "Lender Name or Individual"],
      ["LENDER_ADDRESS", "Lender Mailing Address (in full)"],
      ["LENDER_OWNERSHIP", "Lender Ownership % (e.g. 57.16%)"],
      ["LENDER_ENTITY_DESCRIPTION", "Lender Entity Description (if applicable)"],
    ],
  },
  {
    name: "Servicer",
    fields: [
      ["SERVICER", "Servicer Name"],
      ["SERVICER_ADDRESS", "Servicer Address"],
    ],
  },
  {
    name: "Disclosure",
    fields: [
      ["LTV", "Loan-to-Value % (e.g. 65%)"],
      ["MARKET_VALUE", "Estimated Market Value ($)"],
      ["CURRENT_ENCUMBRANCE", "Current Encumbrance ($)"],
      ["FUTURE_ENCUMBRANCE", "Encumbrance After This Loan ($)"],
      ["FUTURE_EQUITY", "Borrower's Equity After This Loan ($)"],
      ["GROSS_INCOME", "Borrower Gross Income ($)"],
      ["GROSS_SALARY", "Borrower Gross Salary ($)"],
      ["MONTHLY_EXPENSES", "Borrower Monthly Expenses ($)"],
      ["ESCROW_NAME", "Escrow Holder Name"],
      ["ESCROW_ADDRESS", "Escrow Holder Address"],
      ["LENDER_SHARE_AMOUNT", "Lender Share Amount"],
      ["LENDER_INTEREST_RATE", "Lender Interest Rate"],
      ["LENDER_PAYMENT_AMOUNT", "Lender Payment Amount"],
      ["LENDER_BALLOON_PAYMENT", "Lender Balloon Payment"],
      ["SERVICING_FEE", "Servicing Fee"],
      ["SERVICER_PHONE", "Servicer Phone"],
      ["APPRAISER_NAME", "Appraiser Name"],
      ["APPRAISAL_DATE", "Appraisal Date"],
      ["APPRAISER_ADDRESS", "Appraiser Address"],
      ["ANNUAL_PROPERTY_TAXES", "Annual Property Taxes"],
      ["PROPERTY_SQFT", "Property Sqft"],
      ["PROPERTY_AGE", "Property Age"],
      ["FRAME_TYPE", "Frame Type"],
      ["BORROWER_OCCUPATION", "Borrower Occupation"],
      ["BORROWER_OCCUPATION_2", "Borrower Occupation 2"],
      ["BORROWER_EMPLOYER", "Borrower Employer"],
      ["BORROWER_EMPLOYER_2", "Borrower Employer 2"],
      ["BORROWER_AGE", "Borrower Age"],
      ["BORROWER_AGE_2", "Borrower Age 2"],
      ["MAILING_ADDRESS_2", "Mailing Address 2"],
      ["GROSS_SALARY_2", "Gross Salary 2"],
      ["CURRENT_LOAN_POSITION", "Current Loan Position"],
      ["CURRENT_INTEREST_RATE", "Current Interest Rate"],
      ["CURRENT_LOAN_AMOUNT", "Current Loan Amount"],
      ["CURRENT_LOAN_BALANCE", "Current Loan Balance"],
      ["CURRENT_MONTHLY_PAYMENT", "Current Monthly Payment"],
      ["CURRENT_MATURITY_DATE", "Current Maturity Date"],
      ["CURRENT_BALLOON_PAYMENT", "Current Balloon Payment"],
      ["LENDER_COSTS_TOTAL", "Lender Costs Total"],
      ["BORROWER_COSTS_TOTAL", "Borrower Costs Total"],
      ["SENIOR_REMAINING_TOTAL", "Senior Remaining Total"],
      ["SENIOR_EXPECTED_TOTAL", "Senior Expected Total"],
      ["LTV_TOTAL_SENIOR", "Ltv Total Senior"],
      ["LTV_TOTAL_DEBT", "Ltv Total Debt"],
      ["BROKER_CAPACITY", "Broker Capacity"],
      ["SERVICING_ARRANGEMENT", "Servicing Arrangement"],
      ["BORROWER_BANKRUPTCY", "Borrower Bankruptcy"],
      ["APPRAISER_RELATIONSHIP", "Appraiser Relationship"],
      ["PROPERTY_OWNER_OCCUPIED", "Property Owner Occupied"],
      ["PROPERTY_TAXES_DELINQUENT", "Property Taxes Delinquent"],
      ["PROPERTY_TAXES_DELINQUENT_AMOUNT", "Property Taxes Delinquent Amount"],
      ["PROPERTY_TAXES_SOURCE", "Property Taxes Source"],
      ["ESTIMATED_GROSS_ANNUAL_PROPERTY_INCOME", "Estimated Gross Annual Property Income"],
      ["ESTIMATED_NET_ANNUAL_PROPERTY_INCOME", "Estimated Net Annual Property Income"],
      ["BORROWER_EMPLOYMENT_YEARS", "Borrower Employment Years"],
      ["BORROWER_EMPLOYMENT_YEARS_2", "Borrower Employment Years 2"],
      ["BROKER_SIGNATURE_DATE", "Broker Signature Date"],
      ["LENDER_SIGNATURE_DATE", "Lender Signature Date"],

    ],
  },
];

const ALL_FIELDS = [...FIELD_GROUPS.flatMap((g) => g.fields.map((f) => f[0])), ...TX_GA_SCOPE_FIELDS.map(([key]) => key), "REVIEW_SAMPLE_CONFIRMED"];

// One entry per row of the PAYMENTS table in the Note (Section 3).
const PAYMENT_ROW_FIELDS = ["COUNT", "START", "DESCRIPTION", "RATE", "AMOUNT"];
// RE 851A: separate seven-column lender payment addendum.
const LENDER_DISCLOSURE_ROW_FIELDS = [
  "COUNT", "START", "BORROWER_RATE", "BORROWER_PAYMENT",
  "LENDER_RATE", "LENDER_PAYMENT", "LENDER_SHARE"
];
function emptyLenderDisclosureRow() {
  return Object.fromEntries(LENDER_DISCLOSURE_ROW_FIELDS.map(key => [key, ""]));
}


function emptyPaymentRow() {
  const row = {};
  PAYMENT_ROW_FIELDS.forEach((name) => (row[name] = ""));
  return row;
}

function emptyFields() {
  const obj = {};
  ALL_FIELDS.forEach((name) => (obj[name] = ""));
  obj.STATE = "FL";
  obj.PAYMENT_STRUCTURE = "interest_only";
  obj.DEFERRED_INTEREST = ""; // No hidden manual override: calculate from payment tiers.
  obj.PAYMENT_ROWS = [emptyPaymentRow()];
  obj.LENDER_DISCLOSURE_ROWS = [emptyLenderDisclosureRow()];
  return obj;
}

// Payment schedule helpers. Monetary calculations use cents for display; validate final
// legal/payment figures independently before executing a loan.
function numberValue(value) {
  const raw = String(value ?? "").replace(/[$,%\s]/g, "");
  if (!raw) return NaN;
  const n = Number(raw);
  return Number.isFinite(n) ? n : NaN;
}
function dateValue(value) {
  const str = String(value ?? "").trim();
  if (!str) return null;
  const iso = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const d = new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3]));
    return d.getUTCFullYear() === +iso[1] && d.getUTCMonth() === +iso[2] - 1 && d.getUTCDate() === +iso[3] ? d : null;
  }
  const m = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const d = new Date(Date.UTC(+m[3], +m[1] - 1, +m[2]));
    return d.getUTCFullYear() === +m[3] && d.getUTCMonth() === +m[1] - 1 && d.getUTCDate() === +m[2] ? d : null;
  }
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? null : new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}
function nextMonth(date, increment) {
  if (!date) return null;
  const y = date.getUTCFullYear(), m = date.getUTCMonth(), day = date.getUTCDate();
  const monthStart = new Date(Date.UTC(y, m + increment, 1));
  const maxDay = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth(), Math.min(day, maxDay)));
}
function formatDate(date) {
  return date ? `${String(date.getUTCMonth() + 1).padStart(2, "0")}/${String(date.getUTCDate()).padStart(2, "0")}/${date.getUTCFullYear()}` : "";
}
function formatMoney(value) {
  return Number.isFinite(value) ? value.toLocaleString("en-US", { style: "currency", currency: "USD" }) : "—";
}
function dateForNative(value) {
  const d = dateValue(value);
  return d ? `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}-${String(d.getUTCDate()).padStart(2,"0")}` : "";
}
function monthlyInterestEstimate(fields) {
  const principal = numberValue(fields.LOAN_AMOUNT);
  const rate = numberValue(fields.INTEREST_RATE);
  return principal > 0 && rate >= 0 && rate <= 100 ? Math.round((principal * rate / (usesThirty365(fields.STATE) ? 36500/30 : 1200) + Number.EPSILON) * 100) / 100 : null;
}

function simulateSchedule(fields) {
  const principal = numberValue(fields.LOAN_AMOUNT);
  const contractualRate = numberValue(fields.INTEREST_RATE);
  const first = dateValue(fields.FIRST_PAYMENT) || dateValue(fields.FIRST_PAYMENT_DATE) || dateValue(fields.FIRST_PAYMENT_DUE);
  const rows = Array.isArray(fields.PAYMENT_ROWS) ? fields.PAYMENT_ROWS : [];
  const structure = fields.PAYMENT_STRUCTURE || "interest_only";
  if (!(principal > 0) || !(contractualRate >= 0) || contractualRate > 100 || !first) {
    return { valid: false, message: "Enter a valid Loan Amount, contractual Interest Rate and First Payment Date.", rows: [], installments: [] };
  }
  const cents = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
  const monthlyInterest = cents(principal * contractualRate / (usesThirty365(fields.STATE) ? 36500/30 : 1200));
  const installments = [], derivedRows = [], warnings = [];
  let monthOffset = 0, deferredInterest = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!Object.values(row || {}).some((v) => String(v ?? "").trim())) continue;
    const count = numberValue(row.COUNT);
    const paymentRate = String(row.RATE ?? "").trim() === "" ? contractualRate : numberValue(row.RATE);
    if (!Number.isInteger(count) || count < 1 || count > 600 || !(paymentRate >= 0) || paymentRate > 100) {
      return { valid: false, message: `Row ${i + 1}: enter valid payment count and rate.`, rows: [], installments: [] };
    }
    const start = dateValue(row.START) || nextMonth(first, monthOffset);
    if (!start) return { valid: false, message: `Row ${i + 1}: invalid starting date.`, rows: [], installments: [] };
    const description = String(row.DESCRIPTION || "").trim() || `Monthly Beginning ${formatDate(start)}`;
    const manual = String(row.AMOUNT ?? "").trim() !== "";
    const override = manual ? numberValue(row.AMOUNT) : NaN;
    if (manual && (!Number.isFinite(override) || override < 0)) {
      return { valid: false, message: `Row ${i + 1}: payment must be nonnegative.`, rows: [], installments: [] };
    }
    const tierPayment = manual ? cents(override) : cents(principal * paymentRate / (usesThirty365(fields.STATE) ? 36500/30 : 1200));
    // A legacy last row may contain the balloon as its AMOUNT. Show it separately,
    // rather than treating its payoff amount as a monthly installment.
    const isBalloon = /balloon|payoff|maturity/i.test(description) ||
      (count === 1 && manual && tierPayment >= principal * 0.5);
    if (isBalloon) {
      if (count !== 1) warnings.push(`Row ${i + 1}: a balloon row should have a count of 1.`);
      derivedRows.push({ ...row, COUNT: String(count), START: formatDate(start), DESCRIPTION: description,
        RATE: String(paymentRate), AMOUNT: tierPayment.toFixed(2) });
      continue;
    }
    for (let k = 0; k < count; k++) {
      const paymentDate = nextMonth(start, k);
      const shortfall = cents(Math.max(0, monthlyInterest - tierPayment));
      if (structure === "neg_am") deferredInterest = cents(deferredInterest + shortfall);
      else if (shortfall > 0.005) warnings.push(`Payment ${installments.length + 1} is ${formatMoney(shortfall)} below contractual interest; choose Deferred Interest or correct the schedule.`);
      if (tierPayment > monthlyInterest + 0.005) warnings.push(`Payment ${installments.length + 1} exceeds interest; no principal reduction is assumed. Confirm how the excess is applied.`);
      installments.push({ number: installments.length + 1, date: formatDate(paymentDate),
        rate: paymentRate, interest: monthlyInterest, payment: tierPayment, balance: principal,
        deferred: structure === "neg_am" ? shortfall : 0, negativeAm: structure === "neg_am" && shortfall > 0.005 });
    }
    derivedRows.push({ ...row, COUNT: String(count), START: formatDate(start), DESCRIPTION: description,
      RATE: String(paymentRate), AMOUNT: tierPayment.toFixed(2) });
    monthOffset += count;
    if (monthOffset > 600) return { valid: false, message: "Schedule exceeds 600 installments.", rows: [], installments: [] };
  }
  const maturity = dateValue(fields.MATURITY_DATE);
  const lastDate = installments.length ? dateValue(installments[installments.length - 1].date) : null;
  if (maturity && lastDate && lastDate > maturity) warnings.push("Scheduled installments extend beyond the maturity date.");
  const balloonRaw = String(fields.BALLOON_PAYMENT ?? "").trim();
  const balloon = balloonRaw ? numberValue(balloonRaw) : NaN;
  if (balloonRaw && (!Number.isFinite(balloon) || balloon < 0)) warnings.push("Invalid balloon payment amount.");
  const additionalBalloon = Number.isFinite(balloon) ? cents(balloon - principal) : NaN;
  if (Number.isFinite(additionalBalloon) && additionalBalloon < -0.01) warnings.push("Balloon is below original principal, but the schedule contains no principal reductions.");
  if (structure === "neg_am" && Number.isFinite(additionalBalloon) && Math.abs(additionalBalloon - deferredInterest) > 0.01 && Math.abs(additionalBalloon - deferredInterest - monthlyInterest) > 0.01) {
    warnings.push(`Deferred interest is ${formatMoney(deferredInterest)}; stated balloon exceeds principal by ${formatMoney(additionalBalloon)}. Reconcile the difference in the Note (fees, waiver, separate payoff or other charges).`);
  }
  if (structure !== "neg_am" && Number.isFinite(additionalBalloon) && additionalBalloon > 0.01 && Math.abs(additionalBalloon - monthlyInterest) > 0.01) {
    warnings.push(`Balloon includes ${formatMoney(additionalBalloon)} above principal. Confirm what this amount represents.`);
  }
  return { valid: true, rows: derivedRows, installments, endingBalance: principal, deferredInterest,
    balloon, warnings: [...new Set(warnings)] };
}
const PROFILE_CATEGORIES = [
  { key: "trustee", label: "Trustee", fields: ["TRUSTEE", "TRUSTEE_ADDRESS"] },
  { key: "lender", label: "Lender", fields: ["LENDER", "LENDER_NAME", "LENDER_ADDRESS", "LENDER_OWNERSHIP"] },
  { key: "servicer", label: "Servicer", fields: ["SERVICER", "SERVICER_ADDRESS"] },
  { key: "escrow", label: "Escrow holder", fields: ["ESCROW_NAME", "ESCROW_ADDRESS"] },
  { key: "brokerage", label: "Brokerage", fields: ["BROKERAGE", "BROKERAGE_NAME", "BROKERAGE_ADDRESS", "BROKERAGE_CITYSTATEZIP", "BROKERAGE_PHONE", "BROKERAGE_FAX", "NMLS", "BROKERAGE_REP", "BROKER_REPRESENTATIVE", "DRE"] },
];

function WorkspaceIcon({name}) {
  const paths={settings:<><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></>,brand:<><path d="m12 2 9 5v10l-9 5-9-5V7z"/><path d="m7 8 10 4-5 3v4M7 8v4l5 3"/></>,grid:<><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,folder:<path d="M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>,file:<><path d="M6 3h8l4 4v14H6zM14 3v5h4M9 13h6M9 17h6"/></>,plus:<path d="M12 5v14M5 12h14"/>,arrow:<path d="M5 12h14m-6-6 6 6-6 6"/>,check:<path d="m5 12 4 4L19 6"/>,shield:<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM9 12l2 2 4-4"/>,home:<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>,logout:<path d="M10 4H4v16h6m4-4 4-4-4-4m-6 4h12"/>,users:<><circle cx="9" cy="8" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5"/></>};
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function LoanWorkspace({ onHome, onSignOut, user, workspaceAccess, onAccessChange }) {
  const accountEmail = String(user?.email || "");
  const accountName = String(user?.user_metadata?.full_name || user?.user_metadata?.name || accountEmail.split("@")[0] || "Your account").trim() || "Your account";
  const accountInitials = accountName.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join("") || "U";
  const [loans, setLoans] = useState([]); // Always keep this as an array.
  const [view, setView] = useState(() => new URLSearchParams(window.location.search).get("settings") === "billing" ? "settings" : "dashboard");
  const [settingsTab, setSettingsTab] = useState(() =>
    new URLSearchParams(window.location.search).get("settings") === "billing" ? "billing" : "profile");
  // Navigation is user-owned. Background requests never choose a workspace view.
  const navigationVersion = useRef(0);
  function navigateView(next) {
    navigationVersion.current += 1;
    setView(next);
  }
  function openBilling() {
    setSettingsTab("billing");
    navigateView("settings");
  }
  // A newly selected screen should start at its top, not at the previous
  // page's document scroll offset. Data refreshes do not trigger this effect.
  useEffect(() => { window.scrollTo(0, 0); }, [view]);
  const billingCache = useRef({ data: null, pending: null });
  const loanRequest = useRef(0);
  const selectedLoanTarget = useRef(null);
  const listRequest = useRef(0);
  const createLock = useRef(false);
  const [creatingLoan, setCreatingLoan] = useState(false);
  const [loanLoading, setLoanLoading] = useState(false);
  const [loanSearch, setLoanSearch] = useState("");
  const [portfolioTab, setPortfolioTab] = useState("all");
  const [portfolioSort, setPortfolioSort] = useState({ key: "", direction: 1 });
  const [portfolioDetails, setPortfolioDetails] = useState({});
  const [portfolioLoading, setPortfolioLoading] = useState(false);
  const [portfolioMissing, setPortfolioMissing] = useState(0);
  useEffect(() => {
    // Current API includes all portfolio summary fields in the list response.
    // An old API may return labels only; hydrate those records sequentially,
    // never six simultaneous authenticated requests.
    let cancelled = false;
    const controller = new AbortController();
    const missingRows = loans.filter(loan=>!hasPortfolioSummary(loan));
    setPortfolioDetails({});
    setPortfolioMissing(0);
    setPortfolioLoading(missingRows.length>0);
    if (!missingRows.length) return;
    (async () => {
      let missing = 0;
      for (const loan of missingRows) {
        if (cancelled) break;
        try {
          const data = await apiJson(`/api/loans/${loan.id}`, {signal:controller.signal});
          if (!cancelled) setPortfolioDetails(prev=>({...prev,[loan.id]:pickPortfolioFields(data.fields)}));
        } catch {
          if (!cancelled) missing++;
        }
      }
      if (!cancelled) {setPortfolioMissing(missing);setPortfolioLoading(false);}
    })();
    return () => {cancelled=true;controller.abort();};
  }, [loans]);

  const [openGroup, setOpenGroup] = useState("Loan Details");
  const [activeId, setActiveId] = useState(null);
  const [fields, setFields] = useState(emptyFields());
  const [labelInput, setLabelInput] = useState("");
  const [saveStatus, setSaveStatus] = useState("idle");
  const [showDocumentPreview, setShowDocumentPreview] = useState(false); // Existing loan-terms preview
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const [pdfPreviewStatus, setPdfPreviewStatus] = useState("idle");
  const [pdfPreviewError, setPdfPreviewError] = useState("");
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState("");
  const [pdfPreviewDocument, setPdfPreviewDocument] = useState("Note");
  const [genStatus, setGenStatus] = useState("idle"); // idle | generating | error
  const [lenderInstStatus, setLenderInstStatus] = useState("idle"); // idle | generating | error
  const [disclosureStatus, setDisclosureStatus] = useState("idle"); // idle | generating | error
  const [mldsGenerating, setMldsGenerating] = useState("");
  const [mldsError, setMldsError] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [lenderInstErrorMsg, setLenderInstErrorMsg] = useState("");
  const [disclosureErrorMsg, setDisclosureErrorMsg] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const dashboardEntrance = useDashboardEntrance(!loadingList, view === "dashboard");
  const [workspaceError, setWorkspaceError] = useState("");
  const [prelimDraftId, setPrelimDraftId] = useState(null);
  const txGaState = isTxGa(fields.STATE);

  // Blob URLs contain private PDFs in browser memory; release them when changed/unmounted.
  useEffect(() => {
    return () => { if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl); };
  }, [pdfPreviewUrl]);

  const paymentRows = Array.isArray(fields.PAYMENT_ROWS) ? fields.PAYMENT_ROWS : [];
  const disclosureRows = Array.isArray(fields.LENDER_DISCLOSURE_ROWS) ? fields.LENDER_DISCLOSURE_ROWS : [];
  function editDisclosureRow(index, key, value) {
    setFields(prev => {
      const rows = [...(prev.LENDER_DISCLOSURE_ROWS || [])];
      rows[index] = { ...rows[index], [key]: value };
      return { ...prev, LENDER_DISCLOSURE_ROWS: rows };
    });
  }
  function addDisclosureRow() {
    setFields(prev => ({ ...prev,
      LENDER_DISCLOSURE_ROWS: [...(prev.LENDER_DISCLOSURE_ROWS || []), emptyLenderDisclosureRow()]
    }));
  }
  function removeDisclosureRow(index) {
    setFields(prev => ({ ...prev,
      LENDER_DISCLOSURE_ROWS: (prev.LENDER_DISCLOSURE_ROWS || []).filter((_, i) => i !== index)
    }));
  }
  function copyNoteRowsToDisclosure() {
    if (!schedule.valid) {
      setWorkspaceError("Complete the Note payment schedule before copying it.");
      return;
    }
    const rows = schedule.rows.map(r => ({
      COUNT: r.COUNT || "", START: r.START || "",
      BORROWER_RATE: r.RATE || "", BORROWER_PAYMENT: r.AMOUNT || "",
      LENDER_RATE: "", LENDER_PAYMENT: "", LENDER_SHARE: ""
    }));
    if (disclosureRows.some(r => Object.values(r).some(v => String(v || "").trim())) &&
        !window.confirm("Replace the current lender disclosure rows with the Note rows? Lender-specific amounts will need to be entered again.")) return;
    setFields(prev => ({...prev, LENDER_DISCLOSURE_ROWS: rows}));
    setWorkspaceError("");
  }

  const schedule = useMemo(() => simulateSchedule(fields), [fields]);
  const [profiles, setProfiles] = useState([]);
  const [profileType, setProfileType] = useState("lender");
  const [selectedProfile, setSelectedProfile] = useState("");
  const [profileName, setProfileName] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [profilesBusy, setProfilesBusy] = useState(false);
  const activeCategory = PROFILE_CATEGORIES.find((c) => c.key === profileType);
  const categoryProfiles = profiles.filter((p) => p.category === profileType);

  const loadProfiles = useCallback(async () => {
    const { data, error } = await supabase.from("saved_profiles").select("id,category,name,fields").eq("user_id",user.id).order("name");
    if (error) throw error;
    setProfiles(data || []);
  }, [user.id]);
  useEffect(() => { loadProfiles().catch((err) => setProfileMessage(`Saved profiles unavailable: ${err.message}. Apply the included SQL migration.`)); }, [loadProfiles]);

  async function saveProfile() {
    const name = profileName.trim();
    if (!name) return setProfileMessage("Enter a profile name to save.");
    setProfilesBusy(true); setProfileMessage("");
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error("Please sign in again.");
      const stored = Object.fromEntries(activeCategory.fields.map((key) => [key, fields[key] || ""]));
      const { error } = await supabase.from("saved_profiles").insert({ user_id: user.id, category: profileType, name, fields: stored });
      if (error) throw error;
      await loadProfiles(); setProfileName(""); setProfileMessage("Profile saved for future loans.");
    } catch (err) { setProfileMessage(err.message); }
    finally { setProfilesBusy(false); }
  }
  function applyProfile() {
    const selected = categoryProfiles.find((p) => p.id === selectedProfile);
    if (!selected) return;
    setFields((prev) => ({ ...prev, ...Object.fromEntries(activeCategory.fields.map((key) => [key, selected.fields?.[key] || ""])) }));
    setProfileMessage(`${selected.name} loaded into this loan. Save the loan to persist it.`);
  }
  async function deleteProfile() {
    if (!selectedProfile || !window.confirm("Delete this reusable profile? Existing loans will not change.")) return;
    setProfilesBusy(true);
    try {
      const { error } = await supabase.from("saved_profiles").delete().eq("id", selectedProfile).eq("user_id",user.id);
      if (error) throw error;
      setSelectedProfile(""); await loadProfiles(); setProfileMessage("Profile deleted.");
    } catch (err) { setProfileMessage(err.message); }
    finally { setProfilesBusy(false); }
  }
  function calculateRegularPayment() {
    const estimate = monthlyInterestEstimate(fields);
    if (estimate === null) {
      setWorkspaceError("Enter a valid principal and annual interest rate first.");
      return;
    }
    const current = String(fields.MONTHLY_PAYMENT || "").trim();
    if (current && Math.abs(numberValue(current) - estimate) > 0.005 &&
        !window.confirm(`Replace the entered monthly payment (${current}) with ${formatMoney(estimate)}? This uses ${usesThirty365(fields.STATE)?"30/365 simple interest":"principal × annual rate ÷ 12"} and does not change payment tiers or the balloon.`)) return;
    setFields(prev => ({...prev, MONTHLY_PAYMENT: estimate.toFixed(2)}));
    setWorkspaceError("");
  }

  function autoFillSchedule() {
    const principal = numberValue(fields.LOAN_AMOUNT), rate = numberValue(fields.INTEREST_RATE);
    const first = dateValue(fields.FIRST_PAYMENT) || dateValue(fields.FIRST_PAYMENT_DATE) || dateValue(fields.FIRST_PAYMENT_DUE);
    if (!(principal > 0) || !(rate >= 0) || !first) {
      setWorkspaceError("Enter Loan Amount, contractual Interest Rate and First Payment Date before auto-filling."); return;
    }
    const maturity = dateValue(fields.MATURITY_DATE);
    const statedTerm = String(fields.LOAN_TERM || "").match(/^(\d+)\s*(?:months?|mos?)?$/i);
    if (!maturity || maturity < first || rate > 100) { setWorkspaceError("Enter valid maturity and rate. Maturity must not precede first payment."); return; }
    let monthCount = 0;
    while (monthCount <= 600 && nextMonth(first, monthCount) < maturity) monthCount++;
    if (nextMonth(first, monthCount).getTime() !== maturity.getTime()) { setWorkspaceError("Automatic calculation requires maturity on a scheduled monthly payment date. Enter irregular-period terms manually."); return; }
    if (statedTerm && +statedTerm[1] !== monthCount + 1) { setWorkspaceError("Loan term differs from the monthly payment dates (including maturity). Reconcile dates before calculating."); return; }
    if (!Number.isInteger(monthCount) || monthCount < 1 || monthCount > 600) {
      setWorkspaceError("Enter a valid loan term in months or Maturity Date."); return;
    }
    if (paymentRows.some((row) => Object.values(row).some((v) => String(v || "").trim())) &&
        !window.confirm("Replace the existing schedule, monthly payment and balloon with calculated draft terms?")) return;
    const structure = fields.PAYMENT_STRUCTURE || "interest_only";
    const newRows = [];
    if (structure === "neg_am") {
      // Reduced-payment terms come from the first Payment Schedule tier,
      // not from a second set of redundant loan-info fields.
      const firstTier = paymentRows.find((row) =>
        Object.values(row || {}).some((value) => String(value ?? "").trim())
      );
      const reducedMonths = numberValue(firstTier?.COUNT);
      const reducedRate = numberValue(firstTier?.RATE);
      if (!Number.isInteger(reducedMonths) || reducedMonths < 1 || reducedMonths >= monthCount ||
          !(reducedRate >= 0) || reducedRate >= rate) {
        setWorkspaceError("For deferred interest, enter the first reduced-payment tier's number of payments and rate in Payment Schedule (for example, 6 payments at 6%), then select Auto-fill.");
        return;
      }
      const reducedAmount = String(firstTier?.AMOUNT ?? "").trim();
      const parsedAmount = reducedAmount ? numberValue(reducedAmount) : NaN;
      if (reducedAmount && (!Number.isFinite(parsedAmount) || parsedAmount < 0)) {
        setWorkspaceError("Enter a valid reduced payment amount, or leave it blank to calculate from the reduced rate.");
        return;
      }
      newRows.push({ COUNT: String(reducedMonths), START: formatDate(first), DESCRIPTION: "",
        RATE: String(reducedRate), AMOUNT: reducedAmount ? parsedAmount.toFixed(2) : (Math.round(principal * reducedRate / 12) / 100).toFixed(2) });
      newRows.push({ COUNT: String(monthCount - reducedMonths), START: formatDate(nextMonth(first, reducedMonths)), DESCRIPTION: "",
        RATE: String(rate), AMOUNT: (Math.round(principal * rate / (usesThirty365(fields.STATE) ? 365/30 : 12)) / 100).toFixed(2) });
    } else {
      newRows.push({ COUNT: String(monthCount), START: formatDate(first), DESCRIPTION: "", RATE: String(rate),
        AMOUNT: (Math.round(principal * rate / (usesThirty365(fields.STATE) ? 365/30 : 12)) / 100).toFixed(2) });
    }
    const regular = monthlyInterestEstimate(fields);
    const cents = v => Math.round((v + Number.EPSILON) * 100) / 100;
    const draft = simulateSchedule({...fields, PAYMENT_ROWS:newRows, BALLOON_PAYMENT:""});
    if (!draft.valid) {setWorkspaceError(draft.message); return;}
    const prepaidMonths = structure === "prepaid" ? numberValue(fields.PREPAID_NUMBER_MONTHS) : 0;
    if (!Number.isInteger(prepaidMonths) || prepaidMonths < 0 || prepaidMonths > monthCount || (structure === "prepaid" && prepaidMonths === 0)) {setWorkspaceError("Enter prepaid months between 1 and the number of regular installments."); return;}
    const includeFinal = !usesThirty365(fields.STATE) && window.confirm("Include one full month's final interest in the balloon? OK = principal + final interest + deferred interest; Cancel = principal + deferred interest only. Confirm the Note's maturity terms.");
    const balloon = cents(principal + draft.deferredInterest + (includeFinal ? regular : 0));
    const monthLabel = d => d.toLocaleDateString("en-US", {month:"long",year:"numeric",timeZone:"UTC"});
    const pre = structure === "prepaid" ? {PREPAID_PAYMENTS:cents(regular*prepaidMonths).toFixed(2), FIRST_PREPAID_MONTH:monthLabel(first), LAST_PREPAID_MONTH:monthLabel(nextMonth(first,prepaidMonths-1)), FIRST_PREPAID:monthLabel(first), LAST_PREPAID:monthLabel(nextMonth(first,prepaidMonths-1)), FIRST_PAYMENT_DUE:formatDate(nextMonth(first,prepaidMonths)), FIRST_PAYMENT_DATE:formatDate(nextMonth(first,prepaidMonths))} : {};
    setFields(prev => ({...prev, ...pre, MONTHLY_PAYMENT:regular.toFixed(2), BALLOON_PAYMENT:balloon.toFixed(2), NUMBER_OF_PAYMENTS:String(monthCount), PAYMENT_ROWS:newRows}));
    setWorkspaceError("");
  }


  const refreshList = useCallback(async (signal) => {
    const request = ++listRequest.current;
    const data = await apiJson("/api/loans", { signal });
    if (!Array.isArray(data)) throw new Error("The server did not return a loan list. Check your Vite API proxy.");
    if (!signal?.aborted && request === listRequest.current) setLoans(data);
    return data;
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const initialSelection = loanRequest.current;
    (async () => {
      try {
        const data = await refreshList(controller.signal);
        if (!controller.signal.aborted) setLoadingList(false);
        // Preselect the latest loan silently; never redirect to its editor or
        // back to Dashboard while the user is already on another screen.
        if (!controller.signal.aborted && data.length > 0 &&
            initialSelection === loanRequest.current && !createLock.current) {
          await openLoan(data[0].id, { navigate: false, signal: controller.signal });
        }
      } catch (err) {
        if (!controller.signal.aborted) setWorkspaceError(err.message || "Unable to load loans.");
      } finally {
        if (!controller.signal.aborted) setLoadingList(false);
      }
    })();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshList]);

  async function openLoan(id, { navigate = true, signal } = {}) {
    if (createLock.current || signal?.aborted) return;
    const request = ++loanRequest.current;
    selectedLoanTarget.current = id;
    const isCurrent = () => request === loanRequest.current && !signal?.aborted;
    if (navigate) {
      navigateView("information");
      setActiveId(null);
      setPrelimDraftId(null);
      setWorkspaceError("");
    }
    setLoanLoading(true);
    let data;
    try {
      data = await apiJson(`/api/loans/${id}`, { signal });
      if (!isCurrent()) return;
      setWorkspaceError("");
    } catch (err) {
      if (isCurrent()) {
        selectedLoanTarget.current = null;
        setWorkspaceError(err.message || "Unable to open loan.");
      }
      return;
    } finally {
      if (isCurrent()) setLoanLoading(false);
    }
    const incoming = { ...emptyFields(), ...data.fields };
    incoming.DEFERRED_INTEREST = ""; // Retired override; prevent old saved values from controlling payoff preview.
    if (!data.fields?.PAYMENT_STRUCTURE) {
      incoming.PAYMENT_STRUCTURE = (data.fields?.PREPAID_NUMBER_MONTHS || data.fields?.PREPAID_PAYMENTS) ? "prepaid" : "interest_only";
    }
    // A loan saved before the payments table existed comes back with an empty
    // list — show one blank row so there's something to type into.
    if (!Array.isArray(incoming.PAYMENT_ROWS) || incoming.PAYMENT_ROWS.length === 0) {
      incoming.PAYMENT_ROWS = [emptyPaymentRow()];
    }
    if (!Array.isArray(incoming.LENDER_DISCLOSURE_ROWS) || incoming.LENDER_DISCLOSURE_ROWS.length === 0) {
      incoming.LENDER_DISCLOSURE_ROWS = [emptyLenderDisclosureRow()];
    }
    // Apply the matching record ID and form values together. Stale responses
    // cannot write another borrower's data into the current loan.
    setActiveId(id);
    setPrelimDraftId(null);
    setFields(incoming);
    setLabelInput(data.label || "");
    setSaveStatus("idle");
  }

  const packageOnly = workspaceAccess?.access_type === "package";
  const paidPlan = workspaceAccess?.access_type === "paid";
  const newLoanAvailable = packageOnly ? workspaceAccess.packages_available>0 :
    paidPlan ? workspaceAccess.monthly_remaining>0 : true;
  async function refreshAccessSnapshot() {
    try {
      const next = await apiJson("/api/billing/access");
      onAccessChange?.(next);
    } catch { /* The API enforces limits even if the dashboard summary is stale. */ }
  }
  async function handleAddLoan() {
    if (!newLoanAvailable) {
      setWorkspaceError(packageOnly?"Purchase another package in Settings → Billing.":"Monthly allowance used. Review Settings → Billing.");
      return;
    }
    if (createLock.current) return;
    createLock.current = true;
    setCreatingLoan(true);
    const navigation = navigationVersion.current;
    ++loanRequest.current;
    setLoanLoading(false);
    try {
      const data = await apiJson("/api/loans", { method: "POST" });
      if (!data?.id) throw new Error("Loan creation did not return an ID.");
      selectedLoanTarget.current = data.id;
      setActiveId(data.id);
      setPrelimDraftId(null);
      if (navigation === navigationVersion.current) navigateView("information");
      setOpenGroup("Loan Details");
      setFields(emptyFields());
      setLabelInput(data.label || "New Loan");
      setSaveStatus("idle");
      setWorkspaceError("");
      // The creation succeeded independently of these follow-up reads.
      await Promise.all([
        refreshList().catch(() => setWorkspaceError("Loan created, but the list could not be refreshed. Please refresh the page.")),
        refreshAccessSnapshot()
      ]);
    } catch (err) {
      setWorkspaceError(err.message || "Unable to create loan.");
    } finally {
      createLock.current = false;
      setCreatingLoan(false);
    }
  }

  async function handleCreateFromPrelim(patch, state) {
    if (!newLoanAvailable) throw new Error("No new loan package available. Check Settings → Billing.");
    if (!["FL", "CA", "TN"].includes(state)) {
      throw new Error("Confirm a supported loan document state.");
    }

    // Defense in depth: never copy current record ownership, borrower vesting,
    // legal descriptions, lien balances or loan terms from an AI extraction.
    const allowed = ["PROPERTY_ADDRESS", "PROPERTY_CITY", "PROPERTY_STATE",
      "PROPERTY_ZIP", "COUNTY", "APN", "TITLE_NUMBER"];
    const cleaned = Object.fromEntries(allowed.filter(key =>
      typeof patch?.[key] === "string" && patch[key].trim()
    ).map(key => [key, patch[key].trim()]));
    if (!Object.keys(cleaned).length) throw new Error("Select at least one property field.");
    if (cleaned.PROPERTY_STATE && cleaned.PROPERTY_STATE !== state) {
      throw new Error("Property state does not match the confirmed loan document state.");
    }

    if (createLock.current) throw new Error("A loan is already being created. Please wait.");
    createLock.current = true;
    setCreatingLoan(true);
    const navigation = navigationVersion.current;
    ++loanRequest.current;
    setLoanLoading(false);
    try {
      const data = await apiJson("/api/loans", { method: "POST" });
      if (!data?.id) throw new Error("Loan creation did not return an ID.");
      setFields({ ...emptyFields(), ...cleaned, STATE: state });
      setLabelInput(cleaned.PROPERTY_ADDRESS || data.label || "New Loan");
      selectedLoanTarget.current = data.id;
      setActiveId(data.id);
      setPrelimDraftId(data.id);
      setOpenGroup("Property");
      setSaveStatus("idle");
      setWorkspaceError("");
      if (navigation === navigationVersion.current) navigateView("information");
      // The POST creates a blank record; extracted values remain an editable draft.
      await Promise.all([
        refreshList().catch(() => setWorkspaceError(
          "The draft was created, but the loan list could not be refreshed. Save your draft and refresh the list."
        )),
        refreshAccessSnapshot()
      ]);
    } finally {
      createLock.current = false;
      setCreatingLoan(false);
    }
  }

  async function handleDeleteLoan(id, e) {
    e.stopPropagation();
    if (createLock.current || !window.confirm("Delete this loan? This can't be undone. Any package allocation remains used.")) return;
    try {
      await apiJson(`/api/loans/${id}`, { method: "DELETE" });
      if (selectedLoanTarget.current === id) {
        selectedLoanTarget.current = null;
        ++loanRequest.current;
        setActiveId(null);
        setPrelimDraftId(null);
        setLoanLoading(false);
        setFields(emptyFields());
        setLabelInput("");
      }
      await refreshList();
      setWorkspaceError("");
    } catch (err) {
      setWorkspaceError(err.message || "Unable to delete loan.");
    }
  }

  function handleChange(name, value) {
    if (name === "STATE") {
      if (value === fields.STATE) return;
      if (!Object.hasOwn(DOCUMENT_STATE_NAMES, value)) return;
      const nextTxGaState = isTxGa(value);
      const clearsSpecificFields = (nextTxGaState || txGaState) &&
        [fields.LEGAL_DESCRIPTION, fields.VENUE_COUNTY, fields.PREPAYMENT_PENALTY, fields.PREPAYMENT_PREMIUM].some(v => String(v || "").trim());
      if (clearsSpecificFields && !window.confirm("Change document state? Review the property information and recalculate state-specific payment terms. Legal description, venue and unsupported prepayment terms will need to be re-entered where applicable.")) return;
      setFields(prev => ({
        ...prev, STATE: value, PROPERTY_STATE: value,
        PAYMENT_STRUCTURE: usesThirty365(value) && prev.PAYMENT_STRUCTURE === "neg_am" ? "interest_only" : prev.PAYMENT_STRUCTURE,
        ...(nextTxGaState || txGaState ? {
          LEGAL_DESCRIPTION: "", VENUE_COUNTY: "",
          ...Object.fromEntries(TX_GA_SCOPE_FIELDS.map(([key]) => [key, ""])),
        } : {}),
        ...(nextTxGaState ? { PREPAYMENT_PENALTY: "", PREPAYMENT_PREMIUM: "" } : {}),
        ...(value === "GA" ? { TRUSTEE: "", TRUSTEE_ADDRESS: "" } : {}),
      }));
      setOpenGroup("Loan Details");
      setWorkspaceError("");
      return;
    }
    setFields((prev) => ({ ...prev, [name]: value }));
  }

  // ---- Payment schedule rows ----

  function handleRowChange(index, key, value) {
    setFields((prev) => {
      const rows = [...(Array.isArray(prev.PAYMENT_ROWS) ? prev.PAYMENT_ROWS : [])];
      rows[index] = { ...rows[index], [key]: value };
      return { ...prev, PAYMENT_ROWS: rows };
    });
  }

  function handleAddRow() {
    setFields((prev) => ({
      ...prev,
      PAYMENT_ROWS: [...(Array.isArray(prev.PAYMENT_ROWS) ? prev.PAYMENT_ROWS : []), { ...emptyPaymentRow(), COUNT: "1", RATE: prev.INTEREST_RATE || "" }],
    }));
  }

  function handleRemoveRow(index) {
    setFields((prev) => {
      const rows = (Array.isArray(prev.PAYMENT_ROWS) ? prev.PAYMENT_ROWS : []).filter((_, i) => i !== index);
      return { ...prev, PAYMENT_ROWS: rows.length ? rows : [emptyPaymentRow()] };
    });
  }

  function handleMoveRow(index, direction) {
    setFields((prev) => {
      const rows = [...(Array.isArray(prev.PAYMENT_ROWS) ? prev.PAYMENT_ROWS : [])];
      const target = index + direction;
      if (target < 0 || target >= rows.length) return prev;
      [rows[index], rows[target]] = [rows[target], rows[index]];
      return { ...prev, PAYMENT_ROWS: rows };
    });
  }

  // ---- Save / generate ----

  function applySavedPortfolioRecord(data) {
    // The server returned the committed record. Update the dashboard directly
    // instead of reloading the entire portfolio while generating documents.
    ++listRequest.current;
    setLoans(prev=>mergePortfolioRecord(prev,data));
  }

  async function handleSave() {
    if (!activeId) return;
    setSaveStatus("saving");
    try {
      const data = await apiJson(`/api/loans/${activeId}`, {
        method: "PUT",
        body: JSON.stringify({ fields: { ...fields, DEFERRED_INTEREST: "", PAYMENT_ROWS: isTxGa(fields.STATE) ? paymentRows : (schedule.valid ? schedule.rows : paymentRows) }, label: labelInput }),
      });
      if (selectedLoanTarget.current === data.id) {
        setLabelInput(data.label);
        setPrelimDraftId(null);
        setWorkspaceError("");
      }
      applySavedPortfolioRecord(data);
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 1500);
    } catch (err) {
      setSaveStatus("error");
      setWorkspaceError(err.message || "Save failed.");
    }
  }

  async function saveActiveLoan({ requireSchedule = true } = {}) {
    // Texas and Georgia render the manually entered Note amounts. Their
    // preview schedule is informational and is not a generation prerequisite.
    if (requireSchedule && !schedule.valid && !isTxGa(fields.STATE)) throw new Error(schedule.message);
    // Shared helper: persist current fields before either generate action,
    // so the downloaded doc(s) always match what's on screen.
    const data = await apiJson(`/api/loans/${activeId}`, {
      method: "PUT",
      body: JSON.stringify({ fields: { ...fields, DEFERRED_INTEREST: "", PAYMENT_ROWS: isTxGa(fields.STATE) ? paymentRows : (schedule.valid ? schedule.rows : paymentRows) }, label: labelInput }),
    });
    if (selectedLoanTarget.current === data.id) {
      setLabelInput(data.label);
      setPrelimDraftId(null);
      setWorkspaceError("");
    }
    applySavedPortfolioRecord(data);
  }

  function closePdfPreview() {
    setPdfPreviewOpen(false);
    setPdfPreviewUrl("");
    setPdfPreviewError("");
    setPdfPreviewStatus("idle");
  }

  async function loadPdfPreview(documentKey) {
    if (!activeId) return;
    setPdfPreviewStatus("loading");
    setPdfPreviewError("");
    setPdfPreviewUrl("");
    try {
      await saveActiveLoan();
      const res = await authFetch(`/api/loans/${activeId}/preview`, {
        method: "POST",
        body: JSON.stringify({ document: documentKey }),
      });
      if (!res.ok) {
        const info = await res.json().catch(() => ({}));
        throw new Error(info.error || `Document preview failed (${res.status}).`);
      }
      const pdfBlob = await res.blob();
      if (!pdfBlob.size || !res.headers.get("Content-Type")?.includes("application/pdf")) {
        throw new Error("Server did not return a valid PDF preview.");
      }
      setPdfPreviewUrl(URL.createObjectURL(pdfBlob));
      setPdfPreviewStatus("ready");
    } catch (err) {
      setPdfPreviewError(err.message || "Unable to preview the document.");
      setPdfPreviewStatus("error");
    }
  }

  function openPdfPreview() {
    const key = fields.STATE === "CA" ? "Note" : "Full Set";
    setPdfPreviewDocument(key);
    setPdfPreviewOpen(true);
    loadPdfPreview(key);
  }

  async function handleGenerate() {
    if (!activeId) return;
    if (packageOnly && !window.confirm("Download the standard package now? This consumes your one-time download for this loan. Save and review the loan terms before continuing.")) return;
    setGenStatus("generating");
    setErrorMsg("");
    try {
      await saveActiveLoan();

      const res = await authFetch(`/api/loans/${activeId}/generate`, {
        method: "POST",
      });
      if (!res.ok) {
        const info = await res.json().catch(()=>null);
        const message = info?.error || info?.details || `Server responded ${res.status}`;
        if (typeof message === "string" && message.includes("Texas and Georgia are internal attorney-review drafts only")) {
          throw new Error("The server is running an older ZapDocs backend. Replace app.py and restart or redeploy the API server.");
        }
        throw new Error(message);
      }

      const blob = await res.blob();
      const loanNumber = fields.LOAN_NUMBER || "loan";
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      // Use the actual response format; Florida returns a standalone Word file.
      const contentType = (res.headers.get("Content-Type") || "").toLowerCase();
      const isDocx = contentType.includes("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      const isZip = contentType.includes("application/zip");
      const isFlorida = String(fields.STATE || "FL").trim().toUpperCase() !== "CA";
      a.download = (isDocx || (!isZip && isFlorida))
        ? `Full_Set_Loan_${loanNumber}.docx`
        : `Loan_${loanNumber}_Documents.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      await refreshAccessSnapshot();

      setGenStatus("idle");
    } catch (err) {
      setGenStatus("error");
      setErrorMsg(err.message || "Something went wrong generating the documents.");
    }
  }

  async function handleGenerateLenderInstructions() {
    if (!activeId) return;
    setLenderInstStatus("generating");
    setLenderInstErrorMsg("");
    try {
      await saveActiveLoan();

      const res = await authFetch(
        `/api/loans/${activeId}/generate-lender-instructions`,
        { method: "POST" }
      );
      if (!res.ok) {
        let message = `Server responded ${res.status}`;
        try {
          const data = await res.json();
          message = data.error || message;
        } catch {
          const text = await res.text();
          if (text) message = text;
        }
        throw new Error(message);
      }

      const blob = await res.blob();
      const loanNumber = fields.LOAN_NUMBER || "loan";
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Servicing_Agreement_Loan_${loanNumber}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setLenderInstStatus("idle");
    } catch (err) {
      setLenderInstStatus("error");
      setLenderInstErrorMsg(
        err.message || "Something went wrong generating lender instructions."
      );
    }
  }

  async function handleGenerateDisclosure() {
    if (!activeId) return;
    setDisclosureStatus("generating");
    setDisclosureErrorMsg("");
    try {
      await saveActiveLoan();

      const res = await authFetch(
        `/api/loans/${activeId}/generate-disclosure`,
        { method: "POST" }
      );
      if (!res.ok) {
        let message = `Server responded ${res.status}`;
        try {
          const data = await res.json();
          message = data.error || message;
        } catch {
          const text = await res.text();
          if (text) message = text;
        }
        throw new Error(message);
      }

      const blob = await res.blob();
      const loanNumber = fields.LOAN_NUMBER || "loan";
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Lender_Disclosure_Loan_${loanNumber}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setDisclosureStatus("idle");
    } catch (err) {
      setDisclosureStatus("error");
      setDisclosureErrorMsg(
        err.message || "Something went wrong generating the disclosure document."
      );
    }
  }

  async function handleGenerateMlds(form) {
    if (!activeId || fields.STATE !== "CA" || mldsGenerating || packageOnly) return;
    setMldsGenerating(form);
    setMldsError("");
    try {
      // Disclosures are independent of full-package payment schedule validation.
      await saveActiveLoan({ requireSchedule: false });
      const res = await authFetch("/api/loans/" + activeId + "/generate-mlds/" + form, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || ("MLDS RE " + form + " generation failed (" + res.status + ")."));
      }
      if (!res.headers.get("Content-Type")?.includes("application/pdf")) {
        throw new Error("The server did not return a PDF. Update and restart the ZapDocs backend.");
      }
      const blob = await res.blob();
      if (!blob.size) throw new Error("The generated PDF is empty.");
      const loanNumber = String(fields.LOAN_NUMBER || "loan").replace(/[^A-Za-z0-9_-]+/g,"_").replace(/^_+|_+$/g,"").slice(0,80) || "loan";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "RE_" + form + "_Loan_" + loanNumber + "_Draft.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setMldsError(err.message || "Unable to generate the MLDS PDF.");
    } finally {
      setMldsGenerating("");
    }
  }

  const editorGroups = [
    {name:"Loan Details", fields: [...FIELD_GROUPS[0].fields, ...FIELD_GROUPS[1].fields, ...(txGaState?[TX_GA_SCOPE_FIELDS[0]]:[])]},
    {name:"Payment Terms", fields: [...FIELD_GROUPS[2].fields, ...FIELD_GROUPS[3].fields], special:"payments"},
    {name:"Property", fields: [...FIELD_GROUPS[4].fields.filter(([k])=>!["TRUSTEE","TRUSTEE_ADDRESS"].includes(k) && (txGaState || !["LEGAL_DESCRIPTION","VENUE_COUNTY"].includes(k))), ...(txGaState?[TX_GA_SCOPE_FIELDS[1]]:[]), ...(fields.STATE==="TX"?[TX_GA_SCOPE_FIELDS[2]]:[])]},
    {name:"Borrower", fields: FIELD_GROUPS[6].fields.filter(([k])=>!txGaState || !["TAX_ID","TAX_ID_2"].includes(k))},
    {name:"Lender", fields: FIELD_GROUPS[7].fields, profile:"lender"},
    {name:"Trustee", states:["CA","TN","TX"], fields: FIELD_GROUPS[4].fields.filter(([k])=>["TRUSTEE","TRUSTEE_ADDRESS"].includes(k)), profile:"trustee"},
    {name:"Servicer", states:["FL","CA"], fields: FIELD_GROUPS[8].fields, profile:"servicer"},
    {name:"Brokerage", states:["FL","CA","TN","TX","GA"], fields: FIELD_GROUPS[5].fields.filter(([key]) => fields.STATE === "CA" || key !== "DRE"), profile:"brokerage"},
    {name:"Escrow", states:["FL","CA","TN"], fields: FIELD_GROUPS[9].fields.filter(([k])=>["ESCROW_NAME","ESCROW_ADDRESS"].includes(k)), profile:"escrow"},
    {name:"Disclosures", states:["FL","CA"], fields: FIELD_GROUPS[9].fields.filter(([k])=>!["ESCROW_NAME","ESCROW_ADDRESS"].includes(k))}
  ];
  const visibleGroups = editorGroups.filter(g=>!g.states || g.states.includes(fields.STATE));
  const selectedGroup = visibleGroups.find(g=>g.name===openGroup) || visibleGroups[0];
  const portfolioRows = loans.map(l => {
    const f = hasPortfolioSummary(l) ? l.fields : (portfolioDetails[l.id] || l.fields || {});
    const state = String(isTxGa(String(f.STATE||"").toUpperCase()) ? f.STATE : (f.PROPERTY_STATE || f.STATE || "")).trim().toUpperCase();
    const maturity = dateValue(f.MATURITY_DATE);
    const now = new Date();
    const today = new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()));
    const days = maturity ? Math.round((maturity-today)/86400000) : null;
    return {...l, review:isLegacySample(f), number:f.LOAN_NUMBER, borrower:f.VESTING || [f.BORROWER_1,f.BORROWER_2].filter(Boolean).join(" / "), address:f.PROPERTY_ADDRESS, city:f.PROPERTY_CITY, state:state==="CA"||state==="CALIFORNIA"?"California":state==="FL"||state==="FLORIDA"?"Florida":state==="TN"||state==="TENNESSEE"?"Tennessee":state==="TX"||state==="TEXAS"?"Texas":state==="GA"||state==="GEORGIA"?"Georgia":state, maturity, days, amount:numberValue(f.LOAN_AMOUNT), rate:numberValue(f.INTEREST_RATE), position:f.LOAN_POSITION, propertyType:f.PROPERTY_TYPE, lender:f.LENDER_NAME||f.LENDER};
  });
  const portfolioTabs = [
    ["all","All loans",()=>true], ["ca","California",r=>r.state==="California"], ["fl","Florida",r=>r.state==="Florida"], ["tn","Tennessee",r=>r.state==="Tennessee"],
    ["tx","Texas",r=>r.state==="Texas"], ["ga","Georgia",r=>r.state==="Georgia"],
    ["upcoming","Maturing in 90 days",r=>r.days!==null&&r.days>=0&&r.days<=90], ["past","Past maturity",r=>r.days!==null&&r.days<0], ["missing","No maturity date",r=>!r.maturity]
  ];
  const portfolioColumns = [["number","Loan number"],["label","Loan name"],["borrower","Borrower / vesting"],["address","Property address"],["city","City"],["state","State"],["maturity","Maturity date"],["amount","Loan amount"],["rate","Interest rate"],["position","Lien position"],["propertyType","Property type"],["lender","Lender"]];
  const filteredLoans = portfolioRows.filter(r => (portfolioTabs.find(t=>t[0]===portfolioTab)?.[2] || (()=>true))(r) && [r.id,...portfolioColumns.map(([k])=>k==="maturity"?formatDate(r.maturity):r[k])].some(v=>String(v??"").toLowerCase().includes(loanSearch.trim().toLowerCase()))).sort((a,b)=>{
    const k=portfolioSort.key; if(!k)return 0;
    const x=a[k], y=b[k]; const missing=v=>v==null||v===""||(typeof v==="number"&&!Number.isFinite(v));
    if(missing(x)||missing(y))return missing(x)===missing(y)?0:missing(x)?1:-1;
    return portfolioSort.direction*((typeof x==="number"||x instanceof Date)?x-y:String(x).localeCompare(String(y),undefined,{numeric:true,sensitivity:"base"}));
  });
  function portfolioCell(r,k) {
    if(k==="state" && r.review)return `${r.state} (sample)`;
    if(k==="maturity")return formatDate(r.maturity)||"—";
    if(k==="amount")return formatMoney(r.amount);
    if(k==="rate")return Number.isFinite(r.rate)?`${r.rate}%`:"—";
    return r[k]||"—";
  }

  // Dashboard analytics use saved loan terms, never unsaved editor values.
  const dashboardBusy = loadingList || portfolioLoading;
  const dashboardRows = portfolioRows.filter(row=>!row.review);
  const amountRows = dashboardRows.filter(r => Number.isFinite(r.amount) && r.amount > 0);
  const rateRows = dashboardRows.filter(r => Number.isFinite(r.rate) && r.rate >= 0 && r.rate <= 100);
  const totalAmount = amountRows.reduce((sum,r)=>sum+r.amount,0);
  const averageRate = rateRows.length ? rateRows.reduce((sum,r)=>sum+r.rate,0)/rateRows.length : null;
  const dashboardMoney = value => value.toLocaleString("en-US", {style:"currency",currency:"USD",maximumFractionDigits:0});
  const stateMix = [
    {label:"Florida", count:dashboardRows.filter(r=>r.state==="Florida").length,color:"#315cff"},
    {label:"California", count:dashboardRows.filter(r=>r.state==="California").length,color:"#a33ef0"},
    {label:"Tennessee",count:dashboardRows.filter(r=>r.state==="Tennessee").length,color:"#0d9488"},
    {label:"Texas",count:dashboardRows.filter(r=>r.state==="Texas").length,color:"#e89d24"},
    {label:"Georgia",count:dashboardRows.filter(r=>r.state==="Georgia").length,color:"#e65f88"},
    {label:"Other / unspecified",count:dashboardRows.filter(r=>!['Florida','California','Tennessee','Texas','Georgia'].includes(r.state)).length,color:"#b8c4d8"}
  ];
  const maturityMix = [
    {label:"Next 30 days",count:dashboardRows.filter(r=>r.days!==null&&r.days>=0&&r.days<=30).length,color:"#f59e0b"},
    {label:"31–90 days",count:dashboardRows.filter(r=>r.days!==null&&r.days>30&&r.days<=90).length,color:"#8b5cf6"},
    {label:"Beyond 90 days",count:dashboardRows.filter(r=>r.days!==null&&r.days>90).length,color:"#10b981"},
    {label:"Past maturity date",count:dashboardRows.filter(r=>r.days!==null&&r.days<0).length,color:"#f47285"},
    {label:"No date recorded",count:dashboardRows.filter(r=>r.days===null).length,color:"#cbd5e1"}
  ];
  const positionMix = [
    {label:"First lien", count:dashboardRows.filter(r=>/^(1(st)?|first)(\b|$)/i.test(String(r.position||'').trim())).length,color:"#10b981"},
    {label:"Second lien", count:dashboardRows.filter(r=>/^(2(nd)?|second)(\b|$)/i.test(String(r.position||'').trim())).length,color:"#315cff"}
  ];
  positionMix.push({label:"Other / unspecified",count:dashboardRows.length-positionMix.reduce((sum,r)=>sum+r.count,0),color:"#cbd5e1"});
  const upcomingLoans = dashboardRows.filter(r=>r.days!==null&&r.days>=0&&r.days<=90).sort((a,b)=>a.days-b.days);
  function dashboardChart(title, eyebrow, segments, subtitle) {
    let offset=0;
    const stops=segments.filter(x=>x.count>0).map(x=>{const start=offset;offset+=x.count/Math.max(1,segments.reduce((sum,item)=>sum+item.count,0))*100;return `${x.color} ${start}% ${offset}%`;});
    return <section className="zd-card zd-chart-card"><div className="zd-eyebrow">{eyebrow}</div><h2>{title}</h2><p className="zd-hint">{subtitle}</p>
      <div className="zd-donut" role="img" aria-label={dashboardBusy?"Loading chart":segments.map(x=>`${x.label}: ${x.count}`).join(", ")} style={{background:!dashboardBusy&&stops.length?`conic-gradient(${stops.join(",")})`:"#e9eef6"}}><div><strong>{dashboardBusy?"—":loans.length}</strong><small>Saved loans</small></div></div>
      <div className="zd-chart-legend">{segments.map(x=><div key={x.label}><i style={{background:x.color}}/><span>{x.label}</span><strong>{dashboardBusy?"—":x.count}</strong></div>)}</div>
    </section>;
  }

  function profileControls(categoryKey) {
    const category = PROFILE_CATEGORIES.find(c=>c.key===categoryKey);
    const matching = profiles.filter(p=>p.category===categoryKey);
    const chosen = profileType===categoryKey ? selectedProfile : "";
    return <div className="zd-profile">
      <div className="zd-profile-head"><strong>Saved {category.label} Profiles</strong><span>Reuse this information on future loans</span></div>
      <div className="zd-profile-row">
        <select aria-label={`Saved ${category.label} profile`} value={chosen} onChange={e=>{setProfileType(categoryKey);setSelectedProfile(e.target.value);setProfileMessage("");}}>
          <option value="">Select saved {category.label.toLowerCase()}</option>
          {matching.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button type="button" disabled={!chosen || profilesBusy} onClick={()=>{
          const p=matching.find(p=>p.id===chosen); if(!p)return;
          setFields(prev=>({...prev,...Object.fromEntries(category.fields.map(k=>[k,p.fields?.[k]||""]))}));
          setProfileMessage(`${p.name} loaded. Save loan to keep these changes.`);
        }}>Use profile</button>
        <button type="button" disabled={!chosen || profilesBusy} onClick={deleteProfile}>Delete</button>
      </div>
      <div className="zd-profile-row">
        <input aria-label={`Name new ${category.label} profile`} placeholder={`Name this ${category.label.toLowerCase()} profile`} value={profileType===categoryKey?profileName:""} onChange={e=>{setProfileType(categoryKey);setProfileName(e.target.value)}} />
        <button type="button" disabled={profilesBusy} onClick={()=>{setProfileType(categoryKey); const name=profileName.trim();
          if(!name){setProfileMessage("Enter a profile name first.");return;}
          setProfilesBusy(true);setProfileMessage("");
          (async()=>{try{const {data:{user},error:ue}=await supabase.auth.getUser();if(ue||!user)throw new Error("Sign in again.");
            const stored=Object.fromEntries(category.fields.map(k=>[k,fields[k]||""]));
            const {error}=await supabase.from("saved_profiles").insert({user_id:user.id,category:categoryKey,name,fields:stored});
            if(error)throw error;await loadProfiles();setProfileName("");setProfileMessage("Profile saved for future loans.");
          }catch(err){setProfileMessage(err.message)}finally{setProfilesBusy(false)}})();
        }}>Save these fields</button>
      </div>
      {profileType===categoryKey && profileMessage && <p role="status" className="zd-hint">{profileMessage}</p>}
    </div>;
  }

  return (
    <>
    {dashboardEntrance !== "done" && <DashboardLoader leaving={dashboardEntrance === "leaving"} />}
    <div className="zd-app" style={dashboardEntrance === "loading" ? { visibility: "hidden" } : undefined}>
      <style>{`
        .zd-app{--ink:#111b37;--muted:#68758f;--line:#e2e8f2;--blue:#3458e8;background:#f5f7fb;display:flex;min-height:100vh;color:var(--ink);font-family:Inter,system-ui,Arial,sans-serif;box-sizing:border-box}
        .zd-app *{box-sizing:border-box}.zd-app button,.zd-app input,.zd-app select{font:inherit}.zd-app button{cursor:pointer}
        .zd-side{width:218px;flex:0 0 218px;background:#fff;border-right:1px solid var(--line);padding:25px 14px;position:sticky;top:0;height:100vh}
        .zd-brand{font-weight:850;color:#0a1744;font-size:23px;letter-spacing:-.7px;padding:6px 14px 25px}
        .zd-nav{display:flex;flex-direction:column;gap:7px}.zd-nav button{width:100%;border:0;background:none;padding:13px 15px;text-align:left;color:#4f5a74;border-radius:10px;font-size:14px;font-weight:650}.zd-nav button:hover{background:#f1f4ff}.zd-nav button.active{background:#ebefff;color:#284dd9}
        .zd-main{flex:1;min-width:0}.zd-top{display:flex;align-items:center;justify-content:space-between;gap:15px;background:#fff;border-bottom:1px solid var(--line);padding:19px 27px;min-height:81px;flex-wrap:wrap}
        .zd-top h1{font-size:22px;letter-spacing:-.5px;margin:0}.zd-top small{color:var(--muted);font-size:12px}.zd-top-actions{display:flex;align-items:center;flex-wrap:wrap;gap:9px}
        .zd-button{border:1px solid #cad4e5;background:white;border-radius:9px;padding:10px 15px;color:#31415d;font-weight:700;font-size:13px}.zd-button:hover{background:#f2f5ff}.zd-button.primary{background:#3159eb;border-color:#3159eb;color:#fff}.zd-button.primary:hover{background:#2447c9}.zd-button:disabled{opacity:.5;cursor:not-allowed}
        .zd-content{padding:27px;max-width:1440px;margin:auto}.zd-kpi{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px;margin:20px 0}.zd-card{background:white;border:1px solid var(--line);border-radius:13px;padding:21px;box-shadow:0 2px 6px rgba(25,42,88,.02)}.zd-card h2{margin:0 0 9px;font-size:18px}.zd-stat-label{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.06em}.zd-stat{font-size:30px;font-weight:800;margin-top:10px;color:#15264c}
        .zd-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.zd-search{padding:11px 13px;border:1px solid #cdd6e6;border-radius:9px;min-width:245px;background:#fff;max-width:100%}
        .zd-table-wrap{overflow:auto;margin-top:15px}.zd-table{border-collapse:collapse;width:100%;font-size:14px}.zd-table th,.zd-table td{text-align:left;padding:15px;border-bottom:1px solid var(--line)}.zd-table th{color:var(--muted);font-size:12px}.zd-table tr:last-child td{border-bottom:0}.zd-table .zd-button{padding:7px 10px}
        .zd-edit-layout{display:grid;grid-template-columns:210px minmax(0,1fr);gap:18px;align-items:start}.zd-sections{position:sticky;top:20px;background:white;border:1px solid var(--line);border-radius:12px;padding:9px}.zd-sections button{display:block;width:100%;text-align:left;padding:12px 11px;border:none;background:transparent;color:#5a6680;font-weight:650;border-radius:8px;font-size:13px}.zd-sections button.active{background:#edf1ff;color:#2749cf}.zd-sections button:hover{background:#f3f6fd}
        .zd-form-header{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:13px;margin-bottom:15px}.zd-field-label{font-weight:650;color:#3c4a66;font-size:12px;display:block;margin-bottom:7px}.zd-input{width:100%;padding:11px 12px;border:1px solid #cfd8e7;border-radius:9px;background:white;color:#19263e}.zd-input:focus,.zd-search:focus{outline:2px solid #b5c3ff;border-color:#3159eb}.zd-state button{border:1px solid #d4dcec;background:white;padding:10px 15px;color:#4f5e79}.zd-state button:first-child{border-radius:9px 0 0 9px}.zd-state button:last-child{border-radius:0 9px 9px 0}.zd-state button.active{background:#3159eb;color:white;border-color:#3159eb}
        .zd-field-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:17px}.zd-field{min-width:0}.zd-field.wide{grid-column:1/-1}.zd-field input{width:100%;border:1px solid #cfd8e7;border-radius:9px;padding:11px 12px;color:#172542}.zd-field input:focus{outline:2px solid #b6c6ff}.zd-hint{font-size:12px;color:var(--muted);line-height:1.5}.zd-profile{margin-top:22px;padding:16px;background:#f7f9ff;border:1px solid #e1e7f7;border-radius:11px}.zd-profile-head{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;font-size:13px}.zd-profile-head span{color:#67738c}.zd-profile-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px}.zd-profile-row input,.zd-profile-row select{flex:1;min-width:170px;padding:10px;border:1px solid #cfd8e7;border-radius:8px;background:white}.zd-profile-row button{border:1px solid #c9d3e3;background:white;color:#3154d7;border-radius:8px;padding:9px 12px;font-size:12px;font-weight:700}.zd-profile-row button:disabled{opacity:.5}
        .zd-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:19px;padding:17px;background:white;border:1px solid var(--line);border-radius:12px}.zd-alert{padding:13px 15px;margin-bottom:15px;background:#fff1f0;border:1px solid #f5c0bb;border-radius:9px;color:#aa332a;font-size:13px}.zd-section-title{margin:0 0 7px;font-size:19px}.zd-lead{color:var(--muted);font-size:13px;margin:0 0 21px}
        .zd-pay fieldset{border:1px solid #e1e7f2;border-radius:10px;margin:17px 0;padding:18px;min-width:0}.zd-pay legend{font-weight:750;color:#2445b6;font-size:14px;padding:0 6px}.zd-pay .pay-note{color:#63718a;font-size:12px;line-height:1.5}.zd-pay .add-row-btn{padding:9px 14px;border:1px dashed #bac5d7;background:#fff;color:#3159eb;border-radius:9px;margin:9px 0;font-weight:650}.zd-pay .pay-grid{display:flex;flex-direction:column;gap:8px}.zd-pay .pay-row{display:grid;grid-template-columns:.7fr .9fr 1.5fr .7fr .9fr 78px;gap:7px;align-items:center}.zd-pay .pay-row input{min-width:0;width:100%;padding:9px;border:1px solid #d1dbea;border-radius:7px}.zd-pay .pay-head{font-size:11px;text-transform:uppercase;color:#66748d}.zd-pay .pay-row-tools{display:flex;gap:3px}.zd-pay .pay-icon-btn{border:1px solid #d1dbea;background:white;border-radius:6px;padding:5px 7px}.zd-pay .pay-icon-btn:disabled{opacity:.4}
        .zd-app .error-msg{color:#ac332b;font-size:13px}.zd-app .lender-inst-btn{border:1px solid #cfd8e9;background:white;border-radius:9px;padding:10px 13px;font-weight:700;color:#3159e4}
        @media(max-width:1000px){.zd-edit-layout{grid-template-columns:1fr}.zd-sections{position:static;display:flex;flex-wrap:wrap}.zd-sections button{width:auto}.zd-field-grid{grid-template-columns:1fr}}
        @media(max-width:780px){.zd-app{display:block}.zd-side{width:100%;height:auto;position:static;display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line)}.zd-brand{padding:4px;font-size:19px}.zd-nav{flex-direction:row;gap:3px}.zd-nav button{padding:9px;font-size:12px}.zd-content{padding:15px}.zd-kpi{grid-template-columns:1fr}.zd-pay .pay-row{grid-template-columns:repeat(2,minmax(0,1fr));padding:10px;border:1px solid #e2e7f2;border-radius:8px}.zd-pay .pay-head{display:none}.zd-pay .pay-row-tools{grid-column:1/-1}}

        /* Workspace refresh — matches landing page navy and electric blue. */
        .zd-app{--ink:#101d32;--muted:#64748b;--line:#e0e6ef;--blue:#3f64ef;background:#f5f7fb}
        .zd-app button:focus-visible{outline:3px solid #7fa5ff;outline-offset:3px}
        .zd-side{width:238px;flex-basis:238px;background:#0b123e;color:white;border:0;display:flex;flex-direction:column;padding:26px 16px;gap:12px}
        .zd-brand{color:#fff;display:flex;align-items:center;gap:10px;padding:4px 10px 22px;font-size:25px;letter-spacing:-1px}.zd-brand-mark{width:36px;height:36px;border-radius:10px;background:#315aff;display:grid;place-items:center;color:white}.zd-brand-mark svg{width:25px;height:25px}
        .zd-side-caption{font-size:10px;letter-spacing:.13em;font-weight:800;color:#9ba8ce;padding:0 12px}.zd-nav button{display:flex;align-items:center;gap:12px;color:#c4cce4;padding:13px 12px;transition:background .2s,color .2s}.zd-nav button:hover{background:#ffffff12;color:white}.zd-nav button.active{background:#3458e8;color:white;box-shadow:0 5px 16px #0002}.zd-nav svg{flex:none}
        .zd-side-bottom{margin-top:auto;display:grid;gap:7px}.zd-side-bottom button{display:flex;align-items:center;gap:12px;text-align:left;background:transparent;border:0;color:#c4cce4;padding:11px 12px;border-radius:9px;font-size:13px}.zd-side-bottom button:hover{background:#ffffff12;color:white}.zd-side-note{display:flex;gap:10px;align-items:center;background:#ffffff0d;border:1px solid #ffffff15;padding:12px;border-radius:12px;margin-bottom:8px;color:#b5c5ff}.zd-side-note strong,.zd-side-note small{display:block}.zd-side-note strong{font-size:12px;color:white}.zd-side-note small{font-size:11px;margin-top:4px}
        .zd-top{padding:20px 32px;min-height:82px}.zd-top h1{font-weight:800;letter-spacing:-.035em}.zd-top small{display:block;margin-top:4px}.zd-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:10px;transition:background .2s,box-shadow .2s,transform .2s}.zd-button svg{width:16px;height:16px;flex:none}.zd-button.primary{background:#3f64ef;border-color:#3f64ef;box-shadow:0 4px 10px #315aff20}.zd-content{padding:30px 32px;max-width:1500px}.zd-card{border-radius:17px;padding:23px;box-shadow:0 5px 20px #0b123e05}.zd-dashboard{display:grid;gap:24px}
        .zd-welcome{position:relative;overflow:hidden;display:flex;justify-content:space-between;align-items:center;gap:20px;padding:34px 36px;background:radial-gradient(ellipse at 95% 10%,#365bec 0,transparent 58%),linear-gradient(120deg,#0b123e,#192d80);border-radius:22px;color:white;min-height:220px;box-shadow:0 12px 30px #0b123e16}.zd-welcome>div:first-child{position:relative;z-index:1;max-width:650px}.zd-eyebrow{font-size:10px;font-weight:800;letter-spacing:.13em;color:#3e5ed0}.zd-welcome .zd-eyebrow{color:#a9bdff}.zd-welcome h2{font-size:clamp(26px,3vw,38px);line-height:1.12;letter-spacing:-.045em;margin:12px 0}.zd-welcome p{color:#d2ddfa;line-height:1.6;font-size:14px;margin:0;max-width:540px}.zd-welcome-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:23px}.zd-white{background:white;color:#15317e;border-color:white}.zd-ghost{background:#ffffff12;border-color:#ffffff40;color:white}.zd-ghost:hover{background:#ffffff25}.zd-hero-art{width:180px;height:160px;position:relative;flex:none;margin-right:18px}.zd-art-sheet{position:absolute;inset:12px 28px 0 30px;border-radius:14px}.zd-art-sheet.back{background:#7896ff66;transform:rotate(15deg) translate(15px,-10px);border:1px solid #ffffff60}.zd-art-sheet.front{background:#fff;color:#3f64ef;transform:rotate(-8deg);padding:18px;box-shadow:0 12px 30px #0003}.zd-art-sheet.front>svg{width:30px;height:30px}.zd-art-sheet i{height:5px;background:#e0e8ff;display:block;margin-top:10px;border-radius:4px}.zd-art-sheet i:nth-of-type(2){width:75%}.zd-art-sheet i:nth-of-type(3){width:55%}.zd-art-sheet span{position:absolute;right:-13px;bottom:13px;background:#15976a;border:3px solid white;border-radius:50%;display:grid;place-items:center;width:38px;height:38px;color:white}
        .zd-overview-head{display:flex;align-items:end;justify-content:space-between;gap:12px}.zd-overview-head h2{margin:6px 0 0;font-size:24px;letter-spacing:-.035em}.zd-dashboard .zd-kpi{margin:-8px 0 0;gap:16px}.zd-metric{min-width:0;transition:transform .22s,box-shadow .22s}.zd-metric-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.zd-metric-icon{display:grid;place-items:center;width:40px;height:40px;flex:0 0 40px;background:#edf2ff;color:#315aff;border-radius:12px}.zd-metric-icon.purple{background:#f0eaff;color:#8753c8}.zd-metric-icon.green{background:#e4f6ed;color:#16865d}.zd-stat-label{font-weight:750;letter-spacing:.045em;font-size:11px}.zd-stat{font-size:34px;letter-spacing:-.045em;margin:10px 0 5px}.zd-stat-name{font-size:21px;overflow-wrap:anywhere;line-height:1.25}.zd-metric .zd-hint{margin:0}.zd-dashboard-grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(240px,1fr);gap:18px;align-items:start}.zd-recent,.zd-quick{min-width:0}.zd-dashboard .zd-card h2{font-size:19px;letter-spacing:-.025em;margin:0 0 5px}.zd-dashboard .zd-card p.zd-hint{margin:0}.zd-recent-table{min-width:400px}.zd-recent-table thead{background:#f5f7fc}.zd-recent-table th{font-size:11px;text-transform:uppercase;letter-spacing:.04em}.zd-recent-table td,.zd-recent-table th{padding:13px 10px}.zd-loan-name{display:flex;align-items:center;gap:9px;overflow-wrap:anywhere}.zd-loan-name strong{font-size:13px}.zd-file-icon{width:32px;height:35px;flex:0 0 32px;display:grid;place-items:center;background:#edf2ff;color:#315aff;border-radius:8px}.zd-file-icon svg{width:17px;height:17px}.zd-record-pill{font-size:11px;font-weight:650;color:#56657d;background:#edf1f6;border-radius:20px;padding:5px 9px;white-space:nowrap}.zd-open{white-space:nowrap;color:#315aff;border-color:#dce4ff}.zd-table tbody tr:hover{background:#f8faff}.zd-quick-link{width:100%;display:flex;align-items:center;text-align:left;gap:12px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:13px 10px;margin-top:12px;color:var(--ink);transition:background .2s,border-color .2s}.zd-quick-link:hover{background:#f5f8ff;border-color:#b9c9ff}.zd-quick-link>span:nth-child(2){flex:1;min-width:0}.zd-quick-link strong,.zd-quick-link small{display:block}.zd-quick-link strong{font-size:13px}.zd-quick-link small{font-size:11px;color:var(--muted);margin-top:4px}.zd-quick-link>svg{width:16px;flex:none;color:#315aff}.zd-quick-note{display:flex;gap:9px;align-items:start;margin-top:18px;padding:13px;background:#f4f7fc;border-radius:11px;font-size:12px;line-height:1.6;color:var(--muted)}.zd-quick-note svg{flex:none;color:#315aff}.zd-empty{padding:30px 10px;text-align:center;color:var(--muted)}
        @media(hover:hover){.zd-metric:hover{transform:translateY(-3px);box-shadow:0 12px 28px #0b123e0e}}
        @media(max-width:1180px){.zd-dashboard-grid{grid-template-columns:1fr}.zd-hero-art{margin-right:0}.zd-content{padding:24px}.zd-top{padding:18px 24px}}
        @media(max-width:780px){.zd-side{width:100%;height:auto;display:block;padding:14px;position:static}.zd-brand{padding:0 4px 12px;font-size:21px}.zd-side-caption,.zd-side-bottom{display:none}.zd-nav{display:flex;flex-direction:row;gap:4px;flex-wrap:wrap}.zd-nav button{width:auto;flex:1;justify-content:center;padding:10px 7px;font-size:12px;gap:5px}.zd-nav svg{width:16px;height:16px}.zd-content{padding:16px}.zd-top{padding:15px}.zd-welcome{padding:25px;min-height:0}.zd-hero-art{display:none}.zd-dashboard .zd-kpi{grid-template-columns:1fr}.zd-overview-head{align-items:start}.zd-overview-head .zd-button{font-size:11px}.zd-card{padding:17px}}
        .zd-account{display:flex;align-items:center;gap:8px;min-width:0;padding:12px 5px 2px;margin-top:7px;border-top:1px solid #ffffff20}.zd-account-avatar{display:grid;place-items:center;flex:0 0 30px;width:30px;height:30px;border-radius:50%;background:#3458e8;color:white;font-size:11px;font-weight:800}.zd-account-copy{min-width:0;flex:1}.zd-account-copy strong,.zd-account-copy small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.zd-account-copy strong{font-size:11px;font-weight:700;color:white}.zd-account-copy small{font-size:10px;color:#b8c5e5;margin-top:3px}
        @media(max-width:780px){.zd-side .zd-side-bottom{display:flex;align-items:center;flex-wrap:wrap;margin-top:8px;gap:4px}.zd-side .zd-side-bottom button{font-size:11px;padding:7px}.zd-account{margin:0 0 0 auto;padding:4px 0 4px 9px;border-top:0;border-left:1px solid #ffffff20;max-width:55%}}
        /* Compact workspace navigation */
        @media(min-width:781px){
          .zd-side{width:184px;flex:0 0 184px;padding:18px 9px;gap:8px;overflow-y:auto}
          .zd-brand{font-size:20px;gap:7px;padding:3px 7px 17px;letter-spacing:-.65px}
          .zd-brand-mark{width:28px;height:28px;flex:0 0 28px;border-radius:7px}.zd-brand-mark svg{width:20px;height:20px}
          .zd-side-caption{font-size:9px;padding:0 9px;letter-spacing:.1em}
          .zd-nav{gap:3px}.zd-nav button{min-height:36px;padding:9px 8px;font-size:12px;gap:8px;border-radius:6px;font-weight:600}
          .zd-nav svg,.zd-side-bottom button svg{width:16px;height:16px;flex:none}
          .zd-nav button.active{box-shadow:none}
          .zd-side-bottom{gap:3px}.zd-side-bottom button{padding:9px 8px;font-size:12px;gap:8px;border-radius:6px}
          .zd-side-note{padding:9px 7px;gap:6px;border-radius:8px;margin-bottom:5px}.zd-side-note>svg{width:16px;height:16px;flex:none}.zd-side-note strong{font-size:11px}.zd-side-note small{font-size:10px}
        }

        /* Brand-matched workspace navigation: the original black wordmark and blue
           document icon sit directly on a white surface, like the public header. */
        .zd-app { --blue:#302dfb; }
        .zd-side { background:#fff; color:#101031; border-right:1px solid #e5e8f2; }
        .zd-brand { color:#101031; padding:4px 5px 17px; justify-content:flex-start; border-bottom:1px solid #eef0f6; margin-bottom:12px; }
        .zd-workspace-logo { background:transparent; border:0; border-radius:0; }
        .zd-side-caption { color:#747d94; font-weight:750; }
        .zd-nav button { color:#34415c; font-weight:600; }
        .zd-nav button svg { color:#68758f; }
        .zd-nav button:hover { background:#f3f4ff; color:#302dfb; }
        .zd-nav button:hover svg { color:#302dfb; }
        .zd-nav button.active { background:#302dfb; color:#fff; box-shadow:none; }
        .zd-nav button.active svg { color:#fff; }
        .zd-side-bottom button { color:#34415c; }
        .zd-side-bottom button svg { color:#68758f; }
        .zd-side-bottom button:hover { background:#f3f4ff; color:#302dfb; }
        .zd-side-bottom button:hover svg { color:#302dfb; }
        .zd-account { border-top-color:#e5e8f2; }
        .zd-account-avatar { background:#e9e9ff; color:#302dfb; }
        .zd-account-copy strong { color:#101031; }
        .zd-account-copy small { color:#64748b; }
        .zd-side-note { background:#f5f6ff; border-color:#e5e8f2; color:#302dfb; }
        .zd-side-note strong { color:#101031; }
        .zd-side-note small { color:#64748b; }
        .zd-app .zd-button.primary, .zd-app .zd-state button.active, .zd-app .zd-portfolio-open { background:#302dfb; border-color:#302dfb; color:#fff; }
        .zd-app .zd-button.primary:hover, .zd-app .zd-portfolio-open:hover { background:#2623d6; border-color:#2623d6; }
        @media(min-width:781px){
          .zd-side { padding:18px 10px; }
          .zd-brand { min-height:62px; }
          .zd-nav button { min-height:38px; border-radius:7px; }
        }
        @media(max-width:780px){
          .zd-side { border-right:0; border-bottom:1px solid #e5e8f2; }
          .zd-brand { padding:0 4px 10px; margin-bottom:8px; }
          .zd-account { border-left-color:#e5e8f2; }
        }

        /* Dashboard-only analytics */
        .zd-dashboard-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-top:-8px}
        .zd-dashboard .zd-summary-tile{position:relative;overflow:hidden;padding:19px;min-width:0;border:0;background:var(--tile-bg);color:var(--tile-ink)}
        .zd-summary-tile.blue{--tile-bg:#e9efff;--tile-ink:#2549d7;--tile-icon:#d5dfff}.zd-summary-tile.green{--tile-bg:#dcf8e9;--tile-ink:#08764e;--tile-icon:#baf0d4}.zd-summary-tile.purple{--tile-bg:#f1e7ff;--tile-ink:#7936c7;--tile-icon:#e5d1ff}.zd-summary-tile.orange{--tile-bg:#fff0da;--tile-ink:#a65a09;--tile-icon:#ffe0ad}
        .zd-summary-tile .zd-metric-top>span:first-child{font-size:12px;font-weight:700}.zd-summary-icon{display:grid;place-items:center;width:34px;height:34px;flex:0 0 34px;background:var(--tile-icon);border-radius:10px}.zd-summary-icon svg{width:18px;height:18px}.zd-summary-tile>strong{display:block;font-size:clamp(22px,2.2vw,32px);letter-spacing:-.045em;margin:15px 0 7px;overflow-wrap:anywhere;color:#101d32}.zd-summary-tile>small{display:block;font-size:11px;line-height:1.5;color:var(--tile-ink)}
        .zd-charts-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.zd-dashboard .zd-chart-card{min-width:0;padding:21px}.zd-chart-card .zd-eyebrow{margin-bottom:8px;color:#64748b}.zd-donut{width:144px;height:144px;border-radius:50%;display:grid;place-items:center;margin:24px auto}.zd-donut>div{width:94px;height:94px;border-radius:50%;background:white;display:flex;flex-direction:column;align-items:center;justify-content:center}.zd-donut strong{font-size:27px;letter-spacing:-.04em;color:#111b37}.zd-donut small{font-size:10px;color:#64748b}.zd-chart-legend{display:grid;gap:10px}.zd-chart-legend>div{display:flex;align-items:center;gap:8px;font-size:12px;color:#526078}.zd-chart-legend i{width:9px;height:9px;border-radius:50%;flex:none}.zd-chart-legend strong{margin-left:auto;color:#111b37;font-size:12px}
        .zd-dashboard .zd-maturity-row{display:flex;width:100%;align-items:center;justify-content:space-between;text-align:left;gap:12px;border:0;border-top:1px solid #edf0f6;background:white;padding:14px 0;color:#111b37}.zd-maturity-row strong,.zd-maturity-row small,.zd-account-summary strong,.zd-account-summary small{display:block}.zd-maturity-row small,.zd-account-summary small{font-size:12px;color:#64748b;margin-top:5px;overflow-wrap:anywhere}.zd-days{background:#fff0da;color:#a65a09;padding:6px 10px;border-radius:7px;font-size:12px;font-weight:700;white-space:nowrap}.zd-account-summary{display:flex;align-items:center;gap:18px;flex-wrap:wrap}.zd-account-summary>div{flex:1;min-width:130px}.zd-account-summary strong{font-size:14px;overflow-wrap:anywhere}
        @media(max-width:1150px){.zd-dashboard-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.zd-charts-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:650px){.zd-charts-grid{grid-template-columns:1fr}.zd-dashboard .zd-summary-tile{padding:13px}.zd-summary-icon{display:none}.zd-summary-tile>strong{font-size:23px}}
        @media(prefers-reduced-motion:reduce){.zd-app .zd-button,.zd-app .zd-metric,.zd-app .zd-nav button,.zd-quick-link{transition:none}.zd-metric:hover{transform:none}}

        .zd-top-actions .zd-button,.zd-portfolio .zd-toolbar .zd-button,.zd-portfolio-tools .zd-button{font-size:12px;font-weight:650;padding:7px 12px;min-height:32px;line-height:1.4;border-radius:7px;gap:5px}.zd-top{min-height:68px;padding:12px 32px}.zd-top-actions{gap:7px}.zd-portfolio-tools .zd-search{font-size:13px;padding:8px 11px;min-height:34px}.zd-portfolio-tools{gap:9px}.zd-portfolio .zd-toolbar .zd-button.primary,.zd-top-actions .zd-button.primary{box-shadow:0 2px 6px #315aff18}
        .zd-portfolio{padding:20px;min-width:0}.zd-portfolio h2{font-size:24px;letter-spacing:-.04em;margin:5px 0}.zd-portfolio .zd-toolbar .zd-hint{margin:0}.zd-portfolio-tabs{display:flex;gap:5px;overflow-x:auto;border-bottom:1px solid var(--line);margin-top:22px}.zd-portfolio-tabs button{display:flex;align-items:center;gap:7px;white-space:nowrap;padding:12px 11px;background:transparent;border:0;border-bottom:2px solid transparent;color:var(--muted);font-size:12px;font-weight:700}.zd-portfolio-tabs button.active{border-bottom-color:var(--blue);color:var(--blue)}.zd-portfolio-tabs button span{background:#edf1f7;border-radius:10px;padding:2px 7px;font-size:11px}.zd-portfolio-tools{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:15px 0}.zd-portfolio-tools input{flex:1;min-width:180px}.zd-portfolio-scroll{overflow:auto;max-height:65vh;border:1px solid #dce3ed;border-radius:9px}.zd-portfolio-table{border-collapse:separate;border-spacing:0;width:100%;min-width:1750px;font-size:12px;text-align:left}.zd-portfolio-table th,.zd-portfolio-table td{padding:10px 12px;border-bottom:1px solid #e1e6ee;border-right:1px solid #e1e6ee;vertical-align:middle}.zd-portfolio-table th{position:sticky;top:0;z-index:2;background:#edf1f7;color:#34435d;white-space:nowrap;font-weight:750}.zd-portfolio-table th button{display:flex;justify-content:space-between;gap:12px;width:100%;border:0;background:none;color:inherit;padding:0;text-align:left;font-weight:inherit}.zd-portfolio-table th button span{color:#8391a6}.zd-portfolio-table td{background:white;max-width:240px;overflow-wrap:anywhere}.zd-portfolio-table tr:nth-child(even) td{background:#f3f5f8}.zd-portfolio-table tr:hover td{background:#eaf0ff}.zd-portfolio-table th:first-child,.zd-portfolio-table td:first-child{position:sticky;left:0;white-space:nowrap;z-index:1;box-shadow:2px 0 4px #10204009}.zd-portfolio-table th:first-child{z-index:3}.zd-portfolio-table .numeric{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.zd-portfolio-open{border:0;background:#3159eb;color:white;font-size:11px!important;font-weight:700;padding:6px 10px;border-radius:5px}.zd-portfolio-open:hover{background:#2447c9}.zd-portfolio-state{background:#e8eef8;color:#344c75;padding:4px 7px;border-radius:5px;white-space:nowrap}.zd-portfolio-delete{border:0;background:transparent;color:#a33a36;font-size:11px!important}.zd-portfolio-empty{text-align:center;padding:30px!important}.zd-portfolio-table th:last-child,.zd-portfolio-table td:last-child{border-right:0}.zd-portfolio-table tr:last-child td{border-bottom:0}
      `}</style>
      <aside className="zd-side">
        <div className="zd-brand"><ZapDocsLogo className="zd-workspace-logo" width={156} height={44} /></div>
        <div className="zd-side-caption">WORKSPACE</div>
        <nav className="zd-nav" aria-label="Workspace navigation">
          {[["dashboard","Dashboard","grid"],["loans","Loans","folder"],["information","Loan Information","file"]].map(([key,label,icon])=><button key={key} type="button" className={view===key?"active":""} aria-current={view===key?"page":undefined} onClick={()=>navigateView(key)}><WorkspaceIcon name={icon}/><span>{label}</span></button>)}
        </nav>
        <div className="zd-side-bottom"><button type="button" className={view==="settings"?"active":""} aria-current={view==="settings"?"page":undefined} onClick={()=>navigateView("settings")} style={view==="settings"?{color:"#302dfb",background:"#ededff"}:undefined}><WorkspaceIcon name="settings"/> Settings</button><button type="button" onClick={onHome}><WorkspaceIcon name="home"/> Website</button><button type="button" onClick={onSignOut}><WorkspaceIcon name="logout"/> Sign out</button>
          <div className="zd-account" aria-label="Signed-in account" title={accountEmail ? `${accountName} · ${accountEmail}` : accountName}>
            <span className="zd-account-avatar" aria-hidden="true">{accountInitials}</span>
            <div className="zd-account-copy"><strong>{accountName}</strong><small>{accountEmail || "Signed in"}</small></div>
          </div>
        </div>
      </aside>
      <main className="zd-main">
        <header className="zd-top">
          <div><h1>{view==="dashboard"?"Dashboard":view==="loans"?"Loans":view==="settings"?"Settings":"Loan Information"}</h1><small>{view==="settings" ? "Manage your account and preferences" : activeId ? `Current loan: ${labelInput||"New Loan"}` : "Manage and generate your loan documents"}</small>{workspaceAccess && <small style={{marginTop:5,fontSize:11,color:"#4859ba",fontWeight:700}}>{workspaceAccess.mode === "test" ? "Test environment · " : ""}{workspaceAccess.access_type === "paid" ? `${workspaceAccess.plan} · ${workspaceAccess.monthly_used}/${workspaceAccess.monthly_limit} new packages used` : workspaceAccess.access_type === "package" ? `Pay As You Go · ${workspaceAccess.packages_available} new packages · ${workspaceAccess.packages_ready} ready downloads` : workspaceAccess.access_type === "beta" ? "Beta plan · $0/month" : "Open beta setup"}</small>}</div>
          <div className="zd-top-actions"><button className="zd-button" onClick={onHome}>Home</button><button className="zd-button" onClick={onSignOut}>Sign out</button><button className="zd-button primary" onClick={handleAddLoan} disabled={creatingLoan}>＋ New Loan</button></div>
        </header>
        <div className="zd-content">
          {workspaceError && <div role="alert" className="zd-alert">{workspaceError}</div>}
          {view==="settings" && <Settings supabase={supabase} user={user} apiJson={apiJson} profiles={profiles} loadProfiles={loadProfiles} profileCategories={PROFILE_CATEGORIES} upcomingLoans={upcomingLoans} onAccessChange={onAccessChange} activeTab={settingsTab} onTabChange={setSettingsTab} billingCache={billingCache.current} />}
          {view==="dashboard" && <div className="zd-dashboard">
            {newLoanAvailable?<PrelimImport authFetch={authFetch} onCreate={handleCreateFromPrelim}/>:<div className="zd-alert">No new package allowance available. <button type="button" className="zd-button" onClick={openBilling}>Open billing</button></div>}
            <div className="zd-overview-head"><div><div className="zd-eyebrow">AT A GLANCE</div><h2>Loan overview</h2></div><button className="zd-button" onClick={()=>navigateView("loans")}>View all loans <WorkspaceIcon name="arrow"/></button></div>
            <div className="zd-dashboard-kpis">
              {[["Saved loans",dashboardBusy?"—":dashboardRows.length,"Excludes older fictional samples","folder","blue"],["Recorded loan volume",dashboardBusy?"—":amountRows.length?dashboardMoney(totalAmount):dashboardRows.length?"—":"$0",`${amountRows.length} of ${loans.length} records with principal`,"file","green"],["Average interest rate",dashboardBusy||averageRate===null?"—":`${averageRate.toFixed(2)}%`,`${rateRows.length} records with valid rates · unweighted`,"check","purple"],["Maturing in 90 days",dashboardBusy?"—":upcomingLoans.length,"Based on recorded maturity dates","shield","orange"]].map(([label,value,desc,icon,tone])=><div className={`zd-card zd-summary-tile ${tone}`} key={label}><div className="zd-metric-top"><span>{label}</span><span className="zd-summary-icon"><WorkspaceIcon name={icon}/></span></div><strong>{value}</strong><small>{desc}</small></div>)}
            </div>
            {portfolioMissing>0&&<div className="zd-card" role="status">Some loan details could not be loaded. Summaries may be incomplete. <button className="zd-button" onClick={()=>refreshList().catch(err=>setWorkspaceError(err.message||"Unable to reload loan summaries."))}>Retry</button></div>}
            <div className="zd-charts-grid">
              {dashboardChart("Loans by state","GEOGRAPHIC MIX",stateMix,"Distribution of saved loan records")}
              {dashboardChart("Maturity breakdown","LOAN TIMELINE",maturityMix,"Based on recorded maturity dates")}
              {dashboardChart("Lien positions","LOAN STRUCTURE",positionMix,"First, second and other positions")}
            </div>
            {user.user_metadata?.maturity_alerts !== false && <section className="zd-card zd-maturity-card"><div className="zd-toolbar"><div><div className="zd-eyebrow">NEXT 90 DAYS</div><h2>Upcoming maturities</h2><p className="zd-hint">Recorded dates only — not a servicing or payment status.</p></div><button className="zd-button" onClick={()=>{setPortfolioTab("upcoming");setLoanSearch("");navigateView("loans");}}>View loans <WorkspaceIcon name="arrow"/></button></div>
              {dashboardBusy?<p className="zd-hint">Loading loan details…</p>:!upcomingLoans.length?<p className="zd-hint">No recorded maturities in the next 90 days.</p>:upcomingLoans.slice(0,5).map(r=><button type="button" className="zd-maturity-row" key={r.id} onClick={()=>openLoan(r.id)}><span><strong>{r.label||"Untitled loan"}</strong><small>{formatDate(r.maturity)} · {r.state||"State unspecified"}</small></span><span className="zd-days">{r.days===0?"Today":`${r.days} days`}</span></button>)}
            </section>}
            <div className="zd-card zd-account-summary"><span className="zd-metric-icon green"><WorkspaceIcon name="users"/></span><div><strong>{accountName}</strong><small>{accountEmail}</small></div><div><strong>{profiles.length}</strong><small>Reusable profiles</small></div><div><strong>{activeId?labelInput||"New Loan":"None selected"}</strong><small>Current loan</small></div></div>
            <div className="zd-dashboard-grid"><section className="zd-card zd-recent"><div className="zd-toolbar"><div><h2>Recent loans</h2><p className="zd-hint">Continue working on your saved records.</p></div><button className="zd-button" onClick={()=>navigateView("loans")}>See all <WorkspaceIcon name="arrow"/></button></div>
              {loadingList?<p className="zd-empty">Loading your loans…</p>:loans.length===0?<div className="zd-empty"><WorkspaceIcon name="folder"/><p>No saved loans yet.</p><button className="zd-button primary" onClick={handleAddLoan} disabled={creatingLoan}>Create your first loan</button></div>:<div className="zd-table-wrap"><table className="zd-table zd-recent-table"><thead><tr><th>Loan name</th><th>Record</th><th>Action</th></tr></thead><tbody>{loans.slice(0,6).map(l=><tr key={l.id}><td><div className="zd-loan-name"><span className="zd-file-icon"><WorkspaceIcon name="file"/></span><strong>{l.label||"Untitled loan"}</strong></div></td><td><span className="zd-record-pill">{l.id===activeId?"Current":"Saved"}</span></td><td><button className="zd-button zd-open" onClick={()=>openLoan(l.id)}>Open <WorkspaceIcon name="arrow"/></button></td></tr>)}</tbody></table></div>}
            </section><aside className="zd-card zd-quick"><h2>Quick actions</h2><p className="zd-hint">Pick up where you left off.</p>{[["plus","Create a loan","Start a new loan record",handleAddLoan],["folder","Browse loans","Find an existing transaction",()=>navigateView("loans")],["file","Loan information","Continue editing your current loan",()=>navigateView("information")]].map(([icon,title,desc,action])=><button type="button" className="zd-quick-link" key={title} onClick={action} disabled={action===handleAddLoan && creatingLoan}><span className="zd-metric-icon"><WorkspaceIcon name={icon}/></span><span><strong>{title}</strong><small>{desc}</small></span><WorkspaceIcon name="arrow"/></button>)}<div className="zd-quick-note"><WorkspaceIcon name="shield"/><span>Review generated documents before use. During beta, use sample or redacted information.</span></div></aside></div>
          </div>}
          {view==="loans" && <section className="zd-card zd-portfolio">
            <div className="zd-toolbar"><div><div className="zd-eyebrow">LOAN WORKSPACE</div><h2>Loan portfolio</h2><p className="zd-hint">Search, filter and open saved loan records.</p></div><button className="zd-button primary" onClick={handleAddLoan} disabled={creatingLoan}>＋ New loan</button></div>
            <nav className="zd-portfolio-tabs" aria-label="Filter loans">{portfolioTabs.map(([key,title,test])=><button type="button" key={key} aria-pressed={portfolioTab===key} className={portfolioTab===key?"active":""} onClick={()=>setPortfolioTab(key)}>{title}<span>{loadingList||portfolioLoading?"…":portfolioRows.filter(test).length}</span></button>)}</nav>
            <div className="zd-portfolio-tools"><input className="zd-search" aria-label="Search loan portfolio" placeholder="Search name, loan number, address…" value={loanSearch} onChange={e=>setLoanSearch(e.target.value)}/><span className="zd-hint" role="status">{loadingList?"Loading loans…":`${filteredLoans.length} of ${loans.length} loans${portfolioLoading?" · Loading details…":""}`}</span><button className="zd-button" type="button" disabled={portfolioLoading} onClick={()=>{setLoanSearch("");setPortfolioTab("all");setPortfolioSort({key:"",direction:1});}}>Clear filters</button></div>
            {portfolioMissing>0&&<p className="zd-hint" role="status">Details could not be loaded for {portfolioMissing} records. <button className="zd-button" onClick={()=>refreshList().catch(err=>setWorkspaceError(err.message||"Unable to reload loan summaries."))}>Retry</button></p>}
            <div className="zd-portfolio-scroll" tabIndex={0} aria-label="Scrollable loan table"><table className="zd-portfolio-table"><thead><tr><th scope="col">Loan details</th>{portfolioColumns.map(([key,title])=><th key={key} scope="col" aria-sort={portfolioSort.key===key?(portfolioSort.direction===1?"ascending":"descending"):"none"}><button type="button" onClick={()=>setPortfolioSort(prev=>({key,direction:prev.key===key?-prev.direction:1}))}>{title}<span aria-hidden="true">{portfolioSort.key===key?(portfolioSort.direction===1?"↑":"↓"):"↕"}</span></button></th>)}<th scope="col">Actions</th></tr></thead><tbody>{filteredLoans.map(r=><tr key={r.id}><td><button className="zd-portfolio-open" onClick={()=>openLoan(r.id)}>Open <span aria-hidden="true">↗</span></button></td>{portfolioColumns.map(([key])=><td key={key} className={key==="amount"||key==="rate"?"numeric":undefined}>{key==="state"&&r.state?<span className="zd-portfolio-state">{r.state}</span>:portfolioCell(r,key)}</td>)}<td><button className="zd-portfolio-delete" onClick={e=>handleDeleteLoan(r.id,e)}>Delete</button></td></tr>)}{!filteredLoans.length&&<tr><td colSpan={portfolioColumns.length+2} className="zd-portfolio-empty">{loadingList||portfolioLoading?"Loading loan records…":"No matching loans."}</td></tr>}</tbody></table></div>
            <p className="zd-hint">Scroll horizontally for more columns. Maturity filters use recorded dates only, not payment or servicing status.</p>
          </section>}
          {view==="information" && (loanLoading || creatingLoan || (loadingList && !activeId)) && <div className="zd-card" role="status" aria-live="polite" style={{minHeight:112}}>Loading loan information…</div>}
          {view==="information" && !loanLoading && !creatingLoan && !loadingList && !activeId && <div className="zd-card"><h2>No loan selected</h2><p className="zd-hint">Choose an existing loan or create a new one to enter information.</p><button className="zd-button primary" onClick={()=>navigateView("loans")}>Browse loans</button></div>}
          {view==="information" && !loanLoading && !creatingLoan && activeId && <>
            {prelimDraftId === activeId && <div role="status" style={{background:"#edf8f4",border:"1px solid #b6e3d2",borderRadius:10,padding:"12px 15px",marginBottom:15,fontSize:13,color:"#176850",lineHeight:1.55}}>
              <strong>Prelim imported into your new loan draft.</strong> Review the selected property details against the original report, enter verified borrower and loan terms, then click Save Loan. Your imported values are not saved yet.
            </div>}
            <div className="zd-form-header"><div style={{flex:"1 1 260px"}}><label className="zd-field-label" htmlFor="zd-loan-label">Loan name</label><input className="zd-input" id="zd-loan-label" placeholder="Example: Smith - 1037 Garfield" value={labelInput} onChange={e=>setLabelInput(e.target.value)} /></div><div><label className="zd-field-label">Loan state</label><div className="zd-state" style={{flexWrap:"wrap"}}>
              {Object.entries(DOCUMENT_STATE_NAMES).map(([state,name])=><button key={state} type="button" className={fields.STATE===state?"active":""} onClick={()=>handleChange("STATE",state)}>{name}</button>)}
            </div></div></div>
            <div className="zd-edit-layout"><nav className="zd-sections" aria-label="Loan information sections">{visibleGroups.map(g=><button key={g.name} className={selectedGroup.name===g.name?"active":""} onClick={()=>setOpenGroup(g.name)}>{g.name}</button>)}</nav>
              <div><section className="zd-card"><h2 className="zd-section-title">{selectedGroup.name}</h2><p className="zd-lead">Enter information once. Saved company profiles are available inside the relevant section.</p>
                <div className="zd-field-grid">{selectedGroup.fields.filter(([key])=>{
                  if(["SIGNATURE_FOOTER_2","SIGNATURE_TITLE_2"].includes(key)&&!String(fields.BORROWER_2||"").trim())return false;
                  if(selectedGroup.name==="Payment Terms" && key==="PREPAID_PAYMENTS")return true;
                  return true;
                }).filter(([key],index,all)=>all.findIndex(([k])=>k===key)===index).map(([key,label])=>{
                  // Keep distinct fields in their original backing state; format examples are placeholders, not forced values.
                  const isCA=fields.STATE==="CA";
                  if(selectedGroup.name==="Payment Terms" && isCA && ["FIRST_PREPAID_MONTH","LAST_PREPAID_MONTH","FIRST_PAYMENT_DUE"].includes(key))return null;
                  if(selectedGroup.name==="Payment Terms" && !isCA && ["FIRST_PREPAID","LAST_PREPAID","FIRST_PAYMENT_DATE","PREPAYMENT_PENALTY"].includes(key))return null;
                  
                  return <div className="zd-field" key={key} style={key==="LEGAL_DESCRIPTION"?{gridColumn:"1 / -1"}:undefined}><label className="zd-field-label" htmlFor={`zd-${key}`}>{label.replace(/ \(e\.g\..*\)/, "")}</label>
                    {TX_GA_FIELD_OPTIONS[key] ? <select className="zd-input" id={`zd-${key}`} value={fields[key]||""} onChange={e=>handleChange(key,e.target.value)}><option value="">Select {label.toLowerCase()}</option>{TX_GA_FIELD_OPTIONS[key].map(([value,text])=><option key={value} value={value}>{text}</option>)}</select>
                    : key === "LEGAL_DESCRIPTION" ? <textarea className="zd-input" id={`zd-${key}`} rows={7} maxLength={30000} style={{width:"100%",minHeight:140,resize:"vertical"}} value={fields[key]||""} onChange={e=>handleChange(key,e.target.value)} placeholder="Enter the verified legal description for Exhibit A (not the APN or street address)." />
                    : key === "NOTE_DATE" ? <input id={`zd-${key}`} type="date" value={dateForNative(fields[key])} onChange={e=>handleChange(key,e.target.value ? formatDate(dateValue(e.target.value)) : "")} />
                    : <input id={`zd-${key}`} autoComplete="off" value={fields[key]||""} onChange={e=>handleChange(key,e.target.value)} placeholder={label.match(/e\.g\.[^)]*/)?.[0]?.replace("e.g.","Example:")||""} />}
                    {key === "MONTHLY_PAYMENT" && <div style={{marginTop:8,display:"flex",gap:9,alignItems:"center",flexWrap:"wrap"}}><button type="button" className="zd-button" onClick={calculateRegularPayment}>Calculate monthly interest</button><button type="button" className="zd-button" onClick={autoFillSchedule}>Calculate all payments</button><span className="zd-hint">Estimate: {monthlyInterestEstimate(fields) === null ? "Enter amount and rate" : formatMoney(monthlyInterestEstimate(fields))} {usesThirty365(fields.STATE) ? "(30/365 interest basis)" : "(principal × annual rate ÷ 12)"}</span></div>}
                    </div>;
                })}</div>
                {selectedGroup.name === "Disclosures" && (
                  <fieldset style={{marginTop:24, overflowX:"auto"}}>
                    <legend>Lender/Purchaser Payment Schedule</legend>
                    <p className="zd-hint">This schedule is separate from the Note. Enter the lender yield, total lender payment, and this investor’s actual share for every tier and balloon row. Amounts are not estimated automatically.</p>
                    <button type="button" className="zd-button" onClick={copyNoteRowsToDisclosure}>Copy borrower rows from Note</button>
                    <table className="zd-table" style={{marginTop:14, minWidth:850}}>
                      <thead><tr>{["# Payments", "Starting Date", "Borrower Rate %", "Borrower Payment $", "Lender Rate %", "Lender Payment $", "Investor Share $", ""].map(x=><th key={x}>{x}</th>)}</tr></thead>
                      <tbody>{disclosureRows.map((row, index) => (
                        <tr key={index}>{LENDER_DISCLOSURE_ROW_FIELDS.map(key=>(
                          <td key={key}><input className="zd-input" style={{minWidth:95, width:"100%"}}
                            aria-label={`Disclosure row ${index+1} ${key}`}
                            value={row[key] || ""} onChange={e=>editDisclosureRow(index,key,e.target.value)} /></td>
                        ))}<td><button type="button" className="zd-button" onClick={()=>removeDisclosureRow(index)}>Remove</button></td></tr>
                      ))}</tbody>
                    </table>
                    <button type="button" className="zd-button" onClick={addDisclosureRow} style={{marginTop:12}}>+ Add disclosure row</button>
                  </fieldset>
                )}
                {selectedGroup.profile && profileControls(selectedGroup.profile)}
                {selectedGroup.special==="payments" && <div className="zd-pay">
              <fieldset>
                <legend>Loan Payment Structure</legend>{fields.STATE==="TN" && <p className="pay-note">Tennessee uses fixed interest-only payments on a 30/365 basis. Enter principal only in Balloon Payment; accrued interest is separate. Custom payment tiers and deferred interest are not supported by this workflow.</p>}{txGaState && <p className="pay-note">The Word templates use the entered Monthly Payment and Balloon Payment amounts. The 30/365 schedule is an estimate for reference; individual payment tiers are not printed in the current templates.</p>}
                <p className="pay-note">Choose the Note clause and the way payments are shown. Principal stays unchanged for these interest-only structures; deferred interest is tracked separately.</p>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  {[ ["interest_only", "Standard interest-only"], ["prepaid", "Prepaid interest"], ["neg_am", "Deferred interest / negative amortization"] ].filter(([value]) => !usesThirty365(fields.STATE) || value !== "neg_am").map(([value, label]) => (
                    <label key={value} style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                      <input type="radio" name="PAYMENT_STRUCTURE" checked={(fields.PAYMENT_STRUCTURE || "interest_only") === value} onChange={() => handleChange("PAYMENT_STRUCTURE", value)} /> {label}
                    </label>
                  ))}
                </div>
                {fields.PAYMENT_STRUCTURE === "neg_am" && (
                  <p className="pay-note" style={{ marginTop: 12 }}>For deferred interest, enter the reduced-payment tier directly in the Payment Schedule below (e.g., 6 payments at 6%), then use Auto-fill to create the remaining payments at the contractual rate. Unpaid interest is tracked separately, not added to principal.</p>
                )}
                {fields.PAYMENT_STRUCTURE === "prepaid" && (
                  <p className="pay-note" style={{ marginTop: 12 }}>Complete the prepaid-month and amount fields under the Payment Terms section. The generated Note uses the prepaid clause.</p>
                )}
              </fieldset>
              <fieldset>
                <legend>Payment Schedule (Note, Sec. 3)</legend>
                <p className="pay-note">RATE is the annual payment-rate equivalent for that tier; contractual interest is calculated separately using the loan's Interest Rate. Leave PAYMENT blank to calculate from tier RATE, or enter an exact payment. No principal is repaid by these installments. A balloon row is displayed separately from monthly payments.</p>
                <button type="button" className="add-row-btn" onClick={autoFillSchedule} style={{ marginTop: 0, marginBottom: 14 }}>Calculate payments, balloon & schedule</button>
                <p className="pay-note">Example: loan contract rate 12%, payment rate 6% for the first six months = $1,700/month on $340,000. Thereafter payment rate 12% = $3,400/month. The $1,700 shortfall accrues as deferred interest only when deferred-interest mode is selected.</p>

                <div className="pay-grid">
                  <div className="pay-row pay-head">
                    <span># of Payments</span>
                    <span>Starting</span>
                    <span>Description (optional)</span>
                    <span>Rate</span>
                    <span>Payment</span>
                    <span />
                  </div>

                  {paymentRows.map((row, index) => (
                    <div className="pay-row" key={index}>
                      <input
                        type="text"
                        autoComplete="off"
                        aria-label={`Row ${index + 1} number of payments`}
                        placeholder="6"
                        value={row.COUNT || ""}
                        onChange={(e) =>
                          handleRowChange(index, "COUNT", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        autoComplete="off"
                        aria-label={`Row ${index + 1} start date`}
                        placeholder={schedule.valid ? (schedule.rows[index]?.START || "Auto") : "Auto from first payment"}
                        value={row.START || ""}
                        onChange={(e) =>
                          handleRowChange(index, "START", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        autoComplete="off"
                        aria-label={`Row ${index + 1} description`}
                        placeholder="Monthly Beginning 09/01/2026"
                        value={row.DESCRIPTION || ""}
                        onChange={(e) =>
                          handleRowChange(index, "DESCRIPTION", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        autoComplete="off"
                        aria-label={`Row ${index + 1} interest rate`}
                        placeholder="6"
                        value={row.RATE || ""}
                        onChange={(e) =>
                          handleRowChange(index, "RATE", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        autoComplete="off"
                        aria-label={`Row ${index + 1} payment amount`}
                        placeholder={schedule.valid ? (schedule.rows[index]?.AMOUNT || "Auto") : "Auto (interest only)"}
                        value={row.AMOUNT || ""}
                        onChange={(e) =>
                          handleRowChange(index, "AMOUNT", e.target.value)
                        }
                      />
                      <div className="pay-row-tools">
                        <button
                          type="button"
                          className="pay-icon-btn"
                          title="Move row up"
                          disabled={index === 0}
                          onClick={() => handleMoveRow(index, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="pay-icon-btn"
                          title="Move row down"
                          disabled={index === paymentRows.length - 1}
                          onClick={() => handleMoveRow(index, 1)}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="pay-icon-btn danger"
                          title="Remove row"
                          onClick={() => handleRemoveRow(index)}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button type="button" className="add-row-btn" onClick={handleAddRow}>+ Add payment tier</button>
                <div style={{ marginTop: 20, background: "#f8faff", border: "1px solid #d9e2f3", padding: 14, borderRadius: 10 }}>
                  <strong>Live payment preview</strong>
                  {!schedule.valid ? <p className="pay-note">{schedule.message}</p> : <>
                    <p className="pay-note" style={{ marginTop: 8 }}>{schedule.installments.length} interest-only installments · Principal at maturity: <strong>{formatMoney(schedule.endingBalance)}</strong> · Deferred interest: <strong>{formatMoney(schedule.deferredInterest)}</strong> · Entered balloon: <strong>{formatMoney(schedule.balloon)}</strong></p>
                    <div style={{ maxHeight: 290, overflow: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                        <thead><tr>{["#", "Date", "Rate", "Interest", "Payment", "Balance", "Type"].map((title) => <th key={title} style={{ textAlign: "left", padding: 6, borderBottom: "1px solid #d6dbe4" }}>{title}</th>)}</tr></thead>
                        <tbody>{schedule.installments.map((item) => <tr key={item.number}>
                          <td style={{ padding: 5 }}>{item.number}</td><td>{item.date}</td><td>{item.rate}%</td><td>{formatMoney(item.interest)}</td><td>{formatMoney(item.payment)}</td><td>{formatMoney(item.balance)}</td>
                          <td style={{ color: item.negativeAm ? "#a33919" : "#2b6650" }}>{item.negativeAm ? `Deferred ${formatMoney(item.deferred)}` : "Interest only"}</td>
                        </tr>)}</tbody>
                      </table>
                    </div>
                    {txGaState ? (schedule.warnings?.length>0 && <p className="pay-note">The preview and entered payment terms differ. Generation uses the entered amounts, not the estimate.</p>) : schedule.warnings?.map((w, i) => <p key={i} style={{ color: "#a33919", fontSize: 12 }}>{w}</p>)}
                    <p className="pay-note">Preview uses {usesThirty365(fields.STATE)?"30/365 simple interest (principal × annual rate × 30 ÷ 365)":"simple monthly contractual interest (principal × annual Note rate ÷ 12)"}. It never applies regular payments toward principal or capitalizes unpaid interest. It does not model daily accrual, irregular periods, fees or compounding; confirm final payoff and Note language before signing.</p>
                  </>}
                </div>
              </fieldset>

                </div>}
              </section></div>
            </div>
            {showDocumentPreview && <div role="dialog" aria-modal="true" aria-label="Loan terms preview" style={{position:"fixed",inset:0,zIndex:1000,background:"rgba(12,22,48,.55)",display:"flex",alignItems:"center",justifyContent:"center",padding:18}} onClick={()=>setShowDocumentPreview(false)}>
              <div className="zd-card" onClick={e=>e.stopPropagation()} style={{width:"min(760px,100%)",maxHeight:"90vh",overflowY:"auto",boxShadow:"0 20px 70px rgba(0,0,0,.2)"}}>
                <div className="zd-toolbar"><div><h2>Document terms preview</h2><p className="zd-hint">Review values before generating. This is a loan-terms preview, not a rendered Word/PDF document.</p></div><button className="zd-button" onClick={()=>setShowDocumentPreview(false)}>Close</button></div>
                <div className="zd-field-grid" style={{marginTop:16}}>
                  {[["State",fields.STATE === "FL" ? "Florida — Full Set + standalone disclosures" : fields.STATE === "TN" ? "Tennessee — Full Set" : txGaState ? `${TX_GA_STATE_NAMES[fields.STATE]} — Full Set` : "California — existing package"],["Loan number",fields.LOAN_NUMBER],["Borrower",fields.VESTING || fields.BORROWER_1],["Lender",fields.LENDER_NAME || fields.LENDER],["Property",[fields.PROPERTY_ADDRESS,fields.PROPERTY_CITY,fields.PROPERTY_STATE,fields.PROPERTY_ZIP].filter(Boolean).join(", ")],["Principal",formatMoney(numberValue(fields.LOAN_AMOUNT))],["Annual rate",fields.INTEREST_RATE ? `${fields.INTEREST_RATE}%` : ""],["Monthly payment (entered)",formatMoney(numberValue(fields.MONTHLY_PAYMENT))],["Monthly interest estimate",monthlyInterestEstimate(fields)===null ? "—" : formatMoney(monthlyInterestEstimate(fields))],["Note date",fields.NOTE_DATE],["First payment",fields.FIRST_PAYMENT],["Maturity",fields.MATURITY_DATE],["Prepaid months",fields.PREPAID_NUMBER_MONTHS],["Prepaid payments",fields.PREPAID_PAYMENTS ? formatMoney(numberValue(fields.PREPAID_PAYMENTS)) : ""],["Balloon (entered)",formatMoney(numberValue(fields.BALLOON_PAYMENT))],["Payment structure",fields.PAYMENT_STRUCTURE]].map(([name,value])=><div key={name} style={{borderBottom:"1px solid #e2e8f2",paddingBottom:9}}><span className="zd-field-label">{name}</span><strong style={{overflowWrap:"anywhere"}}>{value || "Not entered"}</strong></div>)}
                </div>
                <div style={{marginTop:18}}><strong>Payment schedule</strong>{schedule.valid ? <><p className="zd-hint">{schedule.installments.length} installments; deferred interest estimate {formatMoney(schedule.deferredInterest)}.</p>{txGaState ? (schedule.warnings?.length>0 && <p className="zd-hint">The preview and entered payment terms differ. Generation uses the entered amounts, not the estimate.</p>) : schedule.warnings?.map((w,i)=><p key={i} style={{color:"#a33919",fontSize:12}}>⚠ {w}</p>)}</> : <p style={{color:"#a33919",fontSize:12}}>{schedule.message}</p>}</div>
                <p className="zd-hint">The calculation assumes {usesThirty365(fields.STATE)?"a 30/365 simple interest basis":"monthly interest using principal × annual rate ÷ 12"}. It does not verify daily accrual, payoff fees, prepayment premiums, or legal compliance. Changes must be saved before generation.</p>
                <div style={{display:"flex",justifyContent:"flex-end"}}><button className="zd-button primary" onClick={()=>setShowDocumentPreview(false)}>Back to loan</button></div>
              </div>
            </div>}
            {pdfPreviewOpen && <div role="dialog" aria-modal="true" aria-label="Rendered document preview"
              style={{position:"fixed",inset:0,zIndex:1100,background:"rgba(12,22,48,.72)",display:"flex",alignItems:"center",justifyContent:"center",padding:12}}
              onClick={closePdfPreview}>
              <div className="zd-card" onClick={e=>e.stopPropagation()}
                style={{width:"min(1100px,100%)",height:"min(94vh,1000px)",display:"flex",flexDirection:"column",gap:12,overflow:"hidden"}}>
                <div className="zd-toolbar" style={{flexShrink:0,flexWrap:"wrap",gap:10}}>
                  <div><h2 style={{margin:0}}>Document preview</h2><p className="zd-hint">Rendered PDF from your saved loan data and Word template. No download required.</p></div>
                  {fields.STATE === "CA" && <label style={{display:"flex",gap:8,alignItems:"center"}}>Document
                    <select value={pdfPreviewDocument} disabled={pdfPreviewStatus === "loading"}
                      onChange={e=>{setPdfPreviewDocument(e.target.value);loadPdfPreview(e.target.value);}}>
                      {["Note","Deed of Trust","Boiler","Oral Disclosure"].map(k=><option key={k} value={k}>{k}</option>)}
                    </select></label>}
                  <button className="zd-button" onClick={closePdfPreview}>Close</button>
                </div>
                {pdfPreviewStatus === "loading" && <p role="status">Generating PDF preview…</p>}
                {pdfPreviewStatus === "error" && <div role="alert"><p className="error-msg">{pdfPreviewError}</p><button className="zd-button" onClick={()=>loadPdfPreview(pdfPreviewDocument)}>Retry</button></div>}
                {pdfPreviewStatus === "ready" && pdfPreviewUrl && <iframe
                  title={`${pdfPreviewDocument} PDF preview`} src={`${pdfPreviewUrl}#toolbar=1`}
                  style={{width:"100%",flex:1,minHeight:0,border:"1px solid #e2e8f0",borderRadius:8}} />}
                <p className="zd-hint" style={{flexShrink:0,margin:0}}>Preview only. Final signed documents must be independently reviewed before closing.</p>
              </div>
            </div>}
            <div className="zd-actions"><button className="zd-button primary" disabled={saveStatus==="saving"} onClick={handleSave}>{saveStatus==="saving"?"Saving...":saveStatus==="saved"?"Saved ✓":"Save Loan"}</button><button className="zd-button" disabled={packageOnly || !activeId || pdfPreviewStatus === "loading"} onClick={openPdfPreview}>Preview Documents</button><button className="zd-button" onClick={()=>setShowDocumentPreview(true)}>Preview Terms</button><button className="zd-button" disabled={genStatus==="generating" || (packageOnly && !workspaceAccess.packages_ready)} onClick={handleGenerate}>{genStatus==="generating"?"Generating...":packageOnly?"Download one package":"Generate Documents"}</button>{!packageOnly && ["FL","CA"].includes(fields.STATE) && <button className="zd-button" disabled={lenderInstStatus==="generating"} onClick={handleGenerateLenderInstructions}>{lenderInstStatus==="generating"?"Generating...":"Servicing Agreement"}</button>}{!packageOnly && ["FL","CA"].includes(fields.STATE) && <button className="zd-button" disabled={disclosureStatus==="generating"} onClick={handleGenerateDisclosure}>{disclosureStatus==="generating"?"Generating...":"Lender Disclosures"}</button>}{!packageOnly && fields.STATE==="CA" && <><button className="zd-button" disabled={!activeId || Boolean(mldsGenerating)} onClick={()=>handleGenerateMlds("882")}>{mldsGenerating==="882"?"Generating RE 882...":"Generate MLDS 882"}</button><button className="zd-button" disabled={!activeId || Boolean(mldsGenerating)} onClick={()=>handleGenerateMlds("885")}>{mldsGenerating==="885"?"Generating RE 885...":"Generate MLDS 885"}</button></>}</div>
            {!packageOnly && fields.STATE==="CA" && <p className="zd-hint" style={{marginTop:8}}>MLDS downloads are editable DRE PDFs. Choose the applicable form and complete remaining disclosure fields before delivery.</p>}
            {fields.STATE==="CA" && mldsError && <p className="error-msg" role="alert">{mldsError}</p>}
            {genStatus==="error"&&<p className="error-msg" role="alert">{errorMsg}</p>}{lenderInstStatus==="error"&&<p className="error-msg" role="alert">{lenderInstErrorMsg}</p>}{disclosureStatus==="error"&&<p className="error-msg" role="alert">{disclosureErrorMsg}</p>}
          </>}
        </div>
      </main>
    </div>
    </>
  );
}

function ZapImpactStats() {
  const [started, setStarted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [node, setNode] = useState(null);
  useEffect(() => {
    if (!node || started) return;
    if (!('IntersectionObserver' in window)) { setStarted(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setStarted(true); observer.disconnect(); }
    }, { threshold: 0.15 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, started]);
  useEffect(() => {
    if (!started) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setProgress(1); return; }
    let frame;
    const start = performance.now();
    const tick = now => {
      const t = Math.min(1, (now-start)/1600);
      setProgress(1-Math.pow(1-t,3));
      if(t<1) frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [started]);
  const stats = [[12000,'$','','Estimated annual labor savings','#2867ff'],[240,'','','Estimated annual hours saved','#08b8c5'],[50,'','+','Document templates available*','#bd47f2'],[60,'','+','Loan data fields supported','#ff735f']];
  return <section ref={setNode} className="zi-stats" aria-label="ZapDocs platform statistics">
    <style>{`
      .zi-stats{max-width:1220px;margin:auto;padding:44px 28px 52px;font-family:inherit;box-sizing:border-box}
      .zi-stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0}
      .zi-stat{padding:5px 25px;border-left:1px solid #e0e5ef;min-width:0}
      .zi-stat:first-child{border-left:0;padding-left:0}
      .zi-stat strong{display:block;font-size:clamp(34px,4.6vw,64px);line-height:1.05;letter-spacing:-.055em;font-weight:800;font-variant-numeric:tabular-nums}
      .zi-stat span{display:block;font-size:17px;line-height:1.4;font-weight:700;color:#10143b;margin-top:8px}
      .zi-stats p{font-size:12px;line-height:1.6;color:#64748b;margin:18px 0 0}
      @media(max-width:760px){.zi-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr));row-gap:24px}.zi-stat:nth-child(odd){border-left:0;padding-left:0}.zi-stat{padding-right:8px}.zi-stat span{font-size:14px}}
    `}</style>
    <div className="zi-stat-grid">{stats.map(([n,prefix,suffix,label,color])=><div className="zi-stat" key={label}><strong style={{color}} aria-label={`${prefix}${n.toLocaleString('en-US')}${suffix}`}><span aria-hidden="true" style={{display:'inline',font:'inherit',color:'inherit',margin:0}}>{prefix}{Math.round(n*progress).toLocaleString('en-US')}{suffix}</span></strong><span>{label}</span></div>)}</div>
    <p>Illustrative estimate: 10 loans/month × 2 hours saved per loan × $50/hour. Gross labor savings before software costs; actual results vary. *Template count subject to confirmation.</p>
  </section>;
}

function ZapAnimatedOverview() {
  const cards = [['Saved loans','12','#e9eeff','#315cff'],['Recorded loan volume','$2.6M','#d9f7e9','#078359'],['Average interest rate','11.86%','#f0e6ff','#8439d7'],['Maturing in 90 days','4','#fff0d9','#ad610c']];
  return <div className="zi-visual" aria-label="Illustrative ZapDocs loan dashboard">
    <style>{`
      .zi-visual{position:relative;padding:26px 18px;background:linear-gradient(145deg,#e8efff,#e0f8ed 75%);border-radius:28px;min-width:0;box-sizing:border-box;overflow:hidden}
      .zi-panel{background:white;border:1px solid #e3e9f2;border-radius:18px;padding:18px;box-shadow:0 18px 38px #14264c20;animation:zi-float 6s ease-in-out infinite;min-width:0}
      .zi-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:15px;color:#10143b}.zi-head strong{font-size:20px;letter-spacing:-.04em}.zi-head small{font-size:10px;color:#64748b;background:#f1f5f9;padding:5px 8px;border-radius:20px}
      .zi-mini-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.zi-mini{padding:13px;border-radius:12px;min-width:0}.zi-mini span{display:block;font-size:10px;font-weight:700;line-height:1.4}.zi-mini strong{display:block;font-size:clamp(19px,2vw,28px);letter-spacing:-.04em;color:#15243c;margin-top:12px}
      .zi-charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}.zi-chart{border:1px solid #e4e9f2;border-radius:12px;padding:12px;min-width:0;color:#10143b}.zi-chart b{display:block;font-size:12px;margin-bottom:12px}.zi-chart small{font-size:10px;color:#64748b;display:block;text-align:center;margin-top:9px}
      .zi-ring{width:100px;height:100px;max-width:100%;margin:0 auto;position:relative;display:grid;place-items:center}.zi-ring svg{width:100%;height:100%;transform:rotate(-90deg)}.zi-ring circle.zi-arc{animation:zi-ring-reveal 5s ease-in-out infinite}.zi-ring strong{position:absolute;font-size:22px;color:#10143b}
      .zi-bars{height:100px;display:flex;align-items:flex-end;gap:7px;border-bottom:1px solid #dce3ee;padding:0 2px}.zi-bars i{flex:1;border-radius:5px 5px 0 0;transform-origin:bottom;animation:zi-bar-rise 3s ease-in-out infinite}
      @keyframes zi-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
      @keyframes zi-bar-rise{0%,100%{transform:scaleY(.88)}50%{transform:scaleY(1)}}
      @keyframes zi-ring-reveal{0%,100%{opacity:.8}50%{opacity:1}}
      @media(prefers-reduced-motion:reduce){.zi-panel,.zi-bars i,.zi-ring circle.zi-arc{animation:none}}
      @media(max-width:420px){.zi-visual{padding:15px 9px}.zi-panel{padding:10px}.zi-chart{padding:8px}.zi-mini{padding:9px}}
    `}</style>
    <div className="zi-panel"><div className="zi-head"><strong>Loan overview</strong><small>Sample data</small></div>
      <div className="zi-mini-grid">{cards.map(([label,value,bg,color])=><div className="zi-mini" style={{background:bg,color}} key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      <div className="zi-charts"><div className="zi-chart"><b>Loans by state</b><div className="zi-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="39" fill="none" stroke="#e1e8f0" strokeWidth="17"/><circle className="zi-arc" cx="50" cy="50" r="39" fill="none" stroke="#315cff" strokeWidth="17" strokeDasharray="143 245"/><circle className="zi-arc" cx="50" cy="50" r="39" fill="none" stroke="#a33ef0" strokeWidth="17" strokeDasharray="102 245" strokeDashoffset="-143"/></svg><strong>12</strong></div><small>7 Florida · 5 California</small></div>
      <div className="zi-chart"><b>Document activity</b><div className="zi-bars" aria-hidden="true">{[38,60,49,78,94].map((height,i)=><i key={i} style={{height:`${height}%`,background:['#315cff','#ff735f','#bd47f2','#08b8c5','#315cff'][i],animationDelay:`${i*.18}s`}}/>)}</div><small>Illustrative weekly activity</small></div></div>
    </div>
  </div>;
}

function ZapPricingComparison({ onPricing, onDemo }) {
  const rows = [
    ["One-time setup fee", "See plan terms", "$495"],
    ["Annual maintenance fee", "See plan terms", "$495/year*"],
    ["1–10 loan packages/month", "$99/package", "$500/file"],
    ["11–30 loan packages/month", "$99/package or subscription", "$350/file"],
    ["31–100 loan packages/month", "$99/package or subscription", "$250/file"],
    ["100+ loan packages/month", "$99/package or subscription", "$200/file"],
    ["Monthly subscription options", "From $399/month", "Volume-based per-file pricing"],
    ["Basic loan extension", "See available document options", "$100/extension"],
    ["Transactions that do not close", "See plan terms", "Not billed"],
  ];
  const examples = [1, 5, 10];
  const money = (amount) => amount.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  return (
    <section className="zl-section zap-compare" id="pricing-comparison" aria-labelledby="zap-compare-title">
      <style>{`
        .zap-compare{background:#f1f5ff}
        .zap-compare .zc-intro{max-width:760px;margin:0 auto 34px;text-align:center}
        .zap-compare .zc-intro h2{margin:12px 0 16px}
        .zap-compare .zc-intro p{color:var(--zl-muted);line-height:1.65;font-size:16px;margin:0}
        .zc-table-wrap{overflow-x:auto;background:#fff;border:1px solid #dbe3f1;border-radius:20px;box-shadow:0 12px 34px #102f4910}
        .zc-table-wrap:focus-visible{outline:2px solid var(--zl-blue);outline-offset:4px}
        .zc-table{width:100%;min-width:650px;border-collapse:collapse;text-align:left;font-size:15px;line-height:1.5}
        .zc-table th,.zc-table td{padding:17px 22px;border-bottom:1px solid #e2e8f0;vertical-align:middle}
        .zc-table thead th{font-size:17px;background:#f8fafc;color:var(--zl-ink);font-weight:800}
        .zc-table thead th:nth-child(2){background:var(--zl-blue);color:white}
        .zc-table tbody th{font-weight:650;color:var(--zl-ink);width:38%}
        .zc-table tbody td:nth-child(2){background:#edf2ff;color:#243fc4;font-weight:750;width:31%}
        .zc-table tbody td:last-child{color:#48566a}
        .zc-table tbody tr:last-child>*{border-bottom:0}
        .zc-examples{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:24px 0}
        .zc-example{background:#fff;border:1px solid #dbe3f1;border-radius:16px;padding:22px;min-width:0}
        .zc-example h3{font-size:15px;margin:0 0 10px;color:var(--zl-ink)}
        .zc-example strong{display:block;font-size:clamp(26px,3vw,40px);letter-spacing:-.045em;color:var(--zl-blue)}
        .zc-example span{display:block;color:var(--zl-muted);font-size:13px;line-height:1.5;margin-top:5px}
        .zc-notes{font-size:12px;color:#536478;line-height:1.7;margin:18px 0}
        .zc-actions{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:26px}
        @media(max-width:650px){.zc-examples{grid-template-columns:1fr}.zc-table th,.zc-table td{padding:12px 14px}}
      `}</style>
      <div className="zl-section-inner">
        <div className="zc-intro">
          <div className="zl-eyebrow">Compare pricing</div>
          <h2 id="zap-compare-title">ZapDocs vs. Lightning Docs</h2>
          <p>Compare loan document pricing and see how a lower per-package rate could reduce your document preparation costs. Doss Docs lists a $399 business-purpose package; the illustrative $99 ZapDocs price would be $300 lower.</p>
        </div>
        <div className="zc-table-wrap" tabIndex={0} role="region" aria-label="Scrollable loan document pricing comparison">
          <table className="zc-table">
            <thead><tr><th scope="col">Pricing category</th><th scope="col">ZapDocs</th><th scope="col">Lightning Docs</th></tr></thead>
            <tbody>{rows.map(([label, zap, lightning]) => (
              <tr key={label}><th scope="row">{label}</th><td>{zap}</td><td>{lightning}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <div className="zc-examples" aria-label="Illustrative monthly document cost savings">
          {examples.map(count => (
            <div className="zc-example" key={count}>
              <h3>{count} {count === 1 ? "loan package" : "loan packages"} / month</h3>
              <strong>{money(count * (500 - 99))}</strong>
              <span>Illustrative monthly savings</span>
              <span>ZapDocs: {money(count * 99)} · Lightning Docs: {money(count * 500)}</span>
            </div>
          ))}
        </div>
        <div className="zc-notes">
          <p>Doss Docs source: <a href="https://dossdocs.com/faqs-mortgage-loan-documents/" target="_blank" rel="noopener noreferrer">published business-purpose package pricing</a>, checked December 22, 2026. The illustrative ZapDocs figure is not a live offer. Compare actual plan availability, package scope, legal services and redraw terms.</p>
          <p>Illustrative comparison uses a hypothetical ZapDocs pay-per-package price (not currently available for purchase) and Lightning Docs standard per-file pricing from its Loan Documents Pricing &amp; Terms sheet reviewed December 14, 2026. Examples assume all transactions close and exclude setup fees, maintenance fees, subscriptions, taxes, integrations and additional services. Pricing and product capabilities may differ and are subject to change.</p>
          <p>*Lightning Docs charges additional annual maintenance fees for each additional group of five users beyond the first five. Its Mortgage Automator integration is priced at $300/file regardless of volume. Volume pricing resets monthly; the supplied schedule lists overlapping tiers at 100 files. Confirm exact tier boundaries with the provider.</p>
          <p>Complimentary beta access is available to approved testers. The example prices above are not live offers. See the pricing page for actual available subscriptions and applicable terms. This comparison is about pricing, not equivalence of document coverage or legal services.</p>
        </div>
        <div className="zc-actions">
          <button type="button" className="zl-btn zl-btn-primary" onClick={onPricing}>View ZapDocs pricing</button>
          <button type="button" className="zl-btn zl-btn-outline" onClick={onDemo}>Book a demo</button>
        </div>
      </div>
    </section>
  );
}

const ZAP_STATE_PATHS = [["AL","M353.5,268.3 L353.1,268.7 L351.9,269.0 L351.6,269.1 L353.5,268.3 Z M354.1,265.5 L354.3,265.3 L354.4,265.6 L354.1,265.5 Z M350.6,267.4 L347.9,210.4 L373.8,208.2 L381.0,233.7 L384.8,240.7 L382.8,245.9 L385.5,256.2 L358.3,259.1 L361.4,265.7 L360.6,267.4 L357.0,268.6 L354.6,268.9 L357.4,267.8 L354.3,263.2 L353.4,267.8 L350.6,267.4 Z"],["AR","M320.0,236.6 L290.2,237.9 L290.0,231.3 L285.5,230.3 L285.7,208.6 L283.7,195.0 L327.4,193.4 L328.4,195.7 L325.5,199.7 L331.9,199.2 L332.8,200.5 L328.0,206.7 L329.3,210.1 L327.1,213.8 L325.3,213.5 L324.7,219.2 L319.8,225.0 L320.0,236.6 Z"],["AZ","M113.0,246.4 L77.3,225.4 L81.6,221.9 L80.0,215.8 L83.5,208.5 L88.3,205.3 L84.8,197.0 L86.6,182.0 L92.3,183.9 L95.5,172.3 L143.5,180.2 L133.9,249.5 L113.0,246.4 Z"],["CA","M18.8,163.1 L21.5,156.8 L17.4,152.2 L17.1,147.0 L19.1,143.8 L20.9,148.2 L19.4,141.9 L21.3,141.0 L19.4,140.0 L18.0,143.4 L14.1,140.0 L15.5,136.8 L10.9,127.1 L13.0,115.9 L10.0,109.5 L16.9,96.3 L17.6,89.3 L54.4,99.8 L45.2,135.6 L85.1,195.4 L88.3,205.3 L84.9,206.9 L82.7,213.2 L80.3,214.6 L80.8,222.8 L54.0,219.9 L52.7,210.0 L47.4,203.0 L44.6,202.5 L44.4,198.8 L38.6,196.4 L35.3,191.6 L25.3,187.1 L27.0,180.2 L18.8,163.1 Z M19.5,143.9 L19.6,143.6 L19.5,144.0 L19.5,143.9 Z M13.3,143.6 L13.1,143.5 L13.2,143.4 L13.3,143.6 Z M19.2,143.3 L19.0,143.0 L19.2,143.1 L19.2,143.3 Z M32.7,205.7 L31.9,205.8 L31.7,205.2 L32.7,205.7 Z M37.6,204.3 L37.5,204.0 L37.8,204.0 L37.6,204.3 Z M35.3,196.7 L35.7,196.9 L36.1,196.9 L35.7,197.0 L35.3,196.7 Z M30.7,194.8 L33.3,196.2 L34.5,196.3 L32.0,196.6 L30.7,194.8 Z M28.2,196.4 L29.4,194.9 L29.9,196.2 L28.2,196.4 Z M25.3,193.8 L26.4,193.6 L26.9,194.4 L25.3,193.8 Z M41.2,213.0 L41.0,210.6 L42.5,213.7 L41.2,213.0 Z M44.0,206.5 L42.9,207.3 L41.9,205.2 L44.0,206.5 Z"],["CO","M211.3,187.1 L143.5,180.2 L150.3,131.2 L214.4,137.6 L211.3,187.1 Z"],["CT","M476.0,114.3 L476.4,113.7 L476.5,113.6 L476.0,114.3 Z M474.1,115.5 L472.5,102.4 L487.5,99.0 L489.4,106.2 L489.1,107.5 L479.8,110.4 L474.1,115.5 Z"],["DC","M447.9,147.3 L450.0,147.4 L449.1,148.8 L447.9,147.3 Z"],["DE","M462.1,149.0 L458.2,135.2 L460.2,133.3 L461.6,133.5 L460.1,136.0 L460.8,137.9 L468.5,149.0 L462.1,149.0 Z M460.7,136.4 L460.5,136.3 L460.5,136.2 L460.7,136.4 Z M460.7,136.1 L460.5,135.9 L460.6,135.8 L460.7,136.1 Z"],["FL","M386.1,272.4 L386.1,273.1 L385.0,272.6 L386.1,272.4 Z M386.4,273.1 L389.7,271.9 L387.9,273.1 L386.9,273.5 L386.4,273.1 Z M413.2,278.5 L397.1,265.9 L383.7,273.0 L382.7,269.7 L373.5,265.7 L359.9,267.7 L361.4,265.6 L358.3,259.1 L385.5,256.2 L387.3,259.6 L415.3,257.7 L416.2,260.2 L417.6,254.1 L423.2,254.8 L427.0,266.2 L436.3,279.0 L437.4,284.9 L445.8,299.5 L446.8,311.9 L444.6,318.9 L437.5,321.4 L433.2,313.5 L428.9,313.1 L426.5,307.7 L422.5,304.6 L423.3,301.2 L421.6,304.3 L414.9,295.1 L418.2,291.0 L417.8,290.3 L417.3,289.9 L416.4,291.1 L414.8,289.6 L414.9,294.2 L413.2,291.4 L413.2,290.5 L413.3,290.8 L413.6,289.0 L413.2,287.6 L414.1,283.6 L413.2,278.5 Z M391.6,270.2 L390.7,270.6 L391.7,269.9 L391.6,270.2 Z M414.6,294.4 L414.6,294.7 L414.6,294.4 L414.6,294.4 Z M417.8,291.0 L417.7,291.2 L417.7,291.0 L417.8,291.0 Z M417.6,290.5 L417.8,290.7 L417.7,290.7 L417.6,290.5 Z M413.3,290.1 L413.2,289.2 L413.0,288.6 L413.3,289.2 L413.3,290.1 Z M412.9,288.4 L412.9,288.1 L413.0,288.4 L412.9,288.4 Z M412.7,287.7 L412.7,286.9 L412.8,287.8 L412.7,287.7 Z M427.0,330.0 L426.6,329.5 L427.1,329.6 L427.0,330.0 Z M421.7,304.4 L424.7,307.1 L422.9,307.1 L421.7,304.4 Z M434.1,326.5 L435.9,327.4 L430.4,329.5 L434.1,326.5 Z M436.2,327.3 L436.5,327.0 L436.1,327.3 L436.2,327.3 Z M435.8,326.7 L435.4,326.1 L435.8,326.6 L435.8,326.7 Z M437.8,326.5 L438.9,325.9 L439.2,325.5 L440.0,325.2 L440.1,325.3 L438.3,326.5 L437.8,326.5 Z M440.3,325.0 L440.2,325.1 L440.1,325.1 L440.3,325.0 Z M441.3,324.6 L441.2,324.2 L441.4,324.2 L441.3,324.6 Z M442.2,323.3 L442.1,323.4 L442.2,323.3 L442.2,323.3 Z M443.7,321.9 L445.5,319.0 L446.8,315.0 L445.3,320.0 L443.5,322.5 L442.7,323.4 L441.5,324.3 L443.7,321.9 Z"],["GA","M387.2,259.4 L382.9,246.9 L384.8,240.7 L381.0,233.7 L373.8,208.2 L398.5,204.9 L396.8,209.1 L401.7,211.0 L405.8,217.1 L418.3,226.9 L423.8,237.1 L426.8,238.1 L423.7,242.1 L423.1,254.8 L416.9,254.7 L417.4,259.9 L415.3,257.7 L387.2,259.4 Z"],["IA","M275.1,144.6 L271.2,142.9 L270.8,133.9 L264.4,118.0 L266.2,113.2 L264.8,108.6 L312.6,107.5 L314.4,116.7 L317.7,117.9 L323.3,125.4 L321.8,130.6 L315.5,133.1 L316.6,138.8 L313.0,145.9 L309.7,143.3 L275.1,144.6 Z"],["ID","M80.9,106.1 L87.7,80.3 L85.3,76.8 L95.2,63.7 L92.2,53.7 L99.5,22.3 L107.3,24.0 L104.7,36.2 L106.0,43.3 L112.1,53.7 L115.7,55.0 L111.1,67.6 L112.8,69.3 L116.3,66.9 L117.6,68.4 L118.9,77.8 L121.5,79.5 L123.0,84.9 L128.3,83.2 L135.3,84.8 L136.5,82.3 L138.8,86.2 L134.0,116.3 L80.9,106.1 Z"],["IL","M324.4,172.6 L326.0,164.3 L321.0,164.1 L312.0,149.2 L312.7,143.9 L316.6,138.8 L315.5,133.1 L320.7,131.5 L323.1,127.8 L323.0,124.0 L318.3,119.7 L344.0,117.8 L347.3,127.0 L349.0,158.9 L350.8,163.7 L346.8,170.6 L346.8,179.7 L342.9,181.3 L343.4,185.1 L338.3,183.6 L336.9,186.7 L334.5,186.2 L332.6,178.3 L324.4,172.6 Z"],["IN","M346.9,172.6 L350.8,163.7 L349.0,158.9 L347.3,127.2 L371.9,124.0 L376.2,160.6 L370.4,161.9 L370.7,164.4 L365.6,172.1 L362.3,169.4 L360.1,174.1 L358.2,172.3 L355.6,175.2 L350.8,173.3 L347.5,176.1 L346.9,172.6 Z"],["KS","M283.6,188.8 L211.3,187.1 L213.6,150.0 L276.6,151.8 L280.6,153.9 L278.4,157.3 L283.4,162.2 L283.6,188.8 Z"],["KY","M333.9,193.0 L333.2,192.0 L333.9,192.1 L333.9,193.0 Z M347.9,191.9 L334.6,192.9 L336.9,190.6 L337.7,183.8 L343.4,185.1 L342.9,181.3 L346.8,179.7 L345.7,177.6 L347.9,174.1 L355.6,175.2 L358.1,172.3 L360.1,174.1 L362.3,169.4 L365.7,172.0 L370.7,164.4 L370.4,161.9 L376.2,160.6 L376.2,156.1 L387.1,161.2 L394.4,158.7 L399.4,168.2 L405.2,172.2 L395.4,183.6 L390.3,186.3 L347.5,189.7 L347.9,191.9 Z"],["LA","M316.8,277.4 L310.6,277.6 L312.9,279.0 L309.6,280.1 L292.2,277.5 L294.6,274.2 L294.0,268.3 L296.2,262.2 L290.4,250.5 L290.2,237.9 L320.4,237.2 L320.5,243.4 L323.0,244.6 L316.9,254.1 L316.0,261.9 L336.0,260.7 L335.0,265.0 L338.8,270.6 L335.6,273.6 L338.1,274.5 L339.4,271.8 L340.7,273.8 L342.2,272.9 L340.6,274.7 L341.9,275.6 L337.8,276.0 L339.7,277.4 L337.9,276.9 L337.5,278.9 L345.3,282.5 L341.1,285.9 L341.9,283.3 L336.1,281.5 L335.9,279.5 L332.7,284.2 L330.9,284.9 L331.6,283.1 L329.0,282.2 L325.6,285.4 L320.5,282.9 L322.3,282.0 L316.8,277.4 Z M314.8,280.6 L312.5,279.5 L316.0,279.5 L314.8,280.6 Z M324.6,285.3 L324.6,285.3 L324.4,285.2 L324.6,285.3 Z M329.6,284.9 L329.6,285.0 L328.7,284.6 L329.6,284.9 Z M335.5,281.7 L335.1,282.0 L335.0,282.0 L335.5,281.7 Z M345.7,276.1 L346.4,273.8 L345.7,271.7 L346.6,273.7 L345.7,276.1 Z M342.7,272.1 L340.9,272.0 L342.4,270.6 L342.7,272.1 Z M339.9,271.2 L339.7,271.0 L340.0,271.0 L339.9,271.2 Z"],["MA","M491.2,98.1 L472.4,102.4 L472.5,93.6 L489.8,89.8 L492.6,86.6 L496.1,88.8 L493.9,90.6 L493.7,94.1 L496.3,94.3 L500.6,99.0 L503.9,97.4 L501.0,94.8 L502.4,94.5 L505.0,98.7 L496.9,104.3 L498.8,99.9 L495.1,103.7 L491.2,98.1 Z M493.9,93.3 L494.0,93.6 L493.8,93.6 L493.9,93.3 Z M494.0,93.4 L494.2,93.3 L494.2,93.4 L494.0,93.4 Z M498.6,105.7 L498.5,105.9 L498.4,105.8 L498.6,105.7 Z M499.7,102.6 L501.5,103.8 L498.1,104.8 L499.7,102.6 Z M503.0,103.6 L502.8,103.6 L503.0,103.6 L503.0,103.6 Z M503.2,104.0 L506.1,103.5 L506.1,103.9 L504.8,104.3 L503.2,104.0 Z M497.5,101.9 L497.3,101.8 L497.3,101.7 L497.5,101.9 Z M494.2,93.8 L494.1,93.8 L494.2,93.6 L494.2,93.8 Z M494.4,93.2 L494.6,93.0 L494.6,93.2 L494.4,93.2 Z"],["MD","M457.6,156.6 L447.6,153.0 L450.0,147.4 L444.4,146.2 L439.7,140.4 L436.4,139.9 L433.2,142.8 L431.0,141.5 L425.4,148.1 L424.3,141.8 L458.2,135.2 L462.4,150.2 L468.5,149.0 L467.8,154.5 L462.1,157.3 L461.1,151.9 L459.9,153.9 L457.5,153.1 L457.7,149.0 L455.9,149.0 L456.8,146.8 L455.0,145.8 L456.7,144.6 L455.2,142.9 L457.2,139.9 L456.8,137.5 L452.7,142.8 L457.6,156.6 Z M454.1,142.2 L454.2,141.9 L454.3,141.9 L454.1,142.2 Z M460.9,157.0 L460.3,156.1 L461.0,156.2 L460.9,157.0 Z M460.1,154.3 L460.4,155.6 L459.6,154.1 L460.1,154.3 Z M455.5,148.1 L455.1,147.9 L455.3,147.7 L455.5,148.1 Z M455.0,141.5 L455.0,141.3 L455.0,141.5 L455.0,141.5 Z"],["ME","M494.7,84.7 L494.9,84.8 L494.8,84.8 L494.7,84.7 Z M490.8,81.3 L483.3,58.3 L485.4,58.7 L485.3,56.2 L486.8,56.3 L487.7,39.4 L491.4,28.6 L495.0,31.2 L499.8,27.5 L504.4,29.8 L509.0,45.9 L512.6,46.2 L513.2,49.9 L519.4,54.0 L517.4,57.4 L516.8,56.2 L512.9,59.3 L512.0,62.5 L510.9,61.0 L509.7,61.3 L510.1,64.4 L508.9,62.2 L507.4,63.0 L508.4,64.9 L506.3,64.3 L505.5,64.7 L505.3,62.7 L503.8,63.7 L504.5,68.2 L501.7,70.1 L499.0,74.3 L497.0,72.9 L495.8,74.4 L493.9,83.9 L490.8,81.3 Z M496.2,77.3 L496.1,77.2 L496.2,77.1 L496.2,77.3 Z M496.3,75.6 L496.1,75.7 L496.2,75.5 L496.3,75.6 Z M496.1,75.5 L496.0,75.4 L496.1,75.4 L496.1,75.5 Z M496.3,75.5 L496.4,75.1 L496.5,75.1 L496.3,75.5 Z M497.0,75.2 L496.9,75.3 L496.9,75.1 L497.0,75.2 Z M496.9,75.1 L496.8,75.0 L496.8,74.9 L496.9,75.1 Z M497.0,74.7 L496.8,74.8 L496.9,74.8 L497.0,74.7 Z M496.4,74.8 L496.6,74.3 L496.5,75.0 L496.4,74.8 Z M496.3,74.3 L496.1,74.6 L496.3,74.2 L496.3,74.3 Z M496.4,74.4 L496.3,74.4 L496.4,74.3 L496.4,74.4 Z M496.5,74.0 L496.5,74.1 L496.4,74.1 L496.5,74.0 Z M496.9,74.1 L497.1,74.2 L497.0,74.4 L496.9,74.1 Z M496.9,73.8 L497.0,73.9 L497.0,73.9 L496.9,73.8 Z M503.2,72.4 L503.4,72.3 L503.2,72.5 L503.2,72.4 Z M502.8,71.0 L503.0,71.2 L502.9,71.3 L502.8,71.0 Z M501.8,70.8 L501.7,70.7 L501.6,70.5 L501.8,70.8 Z M504.6,70.6 L504.5,70.8 L504.5,70.3 L504.6,70.6 Z M502.6,70.2 L502.2,70.5 L502.4,70.0 L502.6,70.2 Z M504.5,68.8 L504.6,69.3 L504.4,69.3 L504.5,68.8 Z M506.0,66.2 L506.1,68.2 L505.2,67.3 L506.0,66.2 Z M506.3,65.9 L505.8,65.5 L506.3,65.6 L506.3,65.9 Z M504.8,66.1 L504.6,64.1 L504.8,63.9 L505.1,64.3 L504.8,66.1 Z M506.3,64.5 L506.7,64.9 L506.2,64.6 L506.3,64.5 Z M506.8,70.4 L506.4,70.4 L506.5,70.0 L506.8,70.4 Z M508.4,66.9 L507.7,67.1 L508.0,66.7 L508.4,66.9 Z M508.9,66.4 L509.0,66.2 L509.0,66.4 L508.9,66.4 Z M510.0,65.9 L510.4,65.9 L510.2,66.0 L510.0,65.9 Z M509.8,65.4 L508.8,65.7 L509.3,65.1 L509.8,65.4 Z M508.2,65.4 L506.7,65.5 L506.9,64.7 L508.2,65.4 Z M508.8,65.1 L508.8,64.8 L509.1,65.1 L508.8,65.1 Z M510.2,64.8 L509.7,65.1 L510.1,64.7 L510.2,64.8 Z M508.5,64.3 L508.7,64.3 L508.8,64.4 L508.5,64.3 Z M510.4,63.9 L510.7,64.1 L510.4,64.2 L510.4,63.9 Z M508.8,63.1 L508.5,63.4 L508.7,62.9 L508.8,63.1 Z M508.0,63.8 L508.0,63.0 L508.4,63.7 L508.0,63.8 Z M511.1,62.2 L510.9,61.6 L510.9,61.3 L511.1,61.8 L511.1,62.2 Z M513.6,59.9 L513.2,59.8 L513.1,59.5 L513.6,59.9 Z M514.9,59.2 L515.6,59.6 L515.4,59.9 L514.9,59.2 Z M515.8,59.1 L515.6,59.5 L515.4,59.1 L515.8,59.1 Z M515.7,58.1 L515.6,58.5 L515.3,58.2 L515.7,58.1 Z"],["MI","M384.2,122.8 L353.6,126.0 L358.0,114.0 L353.9,102.8 L355.1,89.5 L360.5,82.6 L360.1,87.3 L360.7,88.0 L361.4,85.2 L361.3,88.2 L361.9,81.7 L365.7,79.7 L363.8,75.3 L366.8,74.7 L379.0,79.5 L381.0,90.8 L376.5,98.7 L377.1,99.7 L379.3,100.4 L381.7,96.4 L381.1,96.1 L386.7,94.3 L391.3,106.0 L391.1,110.9 L389.7,112.3 L390.0,110.3 L388.4,111.0 L384.2,122.8 Z M355.6,85.1 L356.1,85.5 L355.5,85.7 L355.6,85.1 Z M356.3,84.4 L356.9,83.8 L357.2,84.8 L356.3,84.4 Z M357.8,80.2 L357.8,80.8 L357.3,80.0 L357.8,80.2 Z M342.4,85.6 L342.2,82.4 L340.2,82.8 L340.7,78.7 L337.8,76.0 L320.2,72.2 L317.5,69.5 L337.2,56.9 L339.5,57.7 L335.4,60.5 L333.8,65.7 L336.2,63.3 L339.2,64.0 L343.5,68.4 L349.1,68.6 L353.4,65.3 L363.3,63.0 L363.3,66.6 L370.8,65.2 L370.2,69.5 L373.4,71.8 L367.0,71.4 L366.5,74.2 L359.7,71.7 L353.3,74.3 L350.9,78.8 L351.1,75.2 L347.8,78.2 L347.0,76.2 L342.4,85.6 Z M349.5,80.3 L349.7,80.1 L349.8,80.4 L349.5,80.3 Z M350.1,80.0 L350.1,80.1 L350.0,79.8 L350.1,80.0 Z M350.5,79.8 L350.5,79.6 L350.5,79.8 L350.5,79.8 Z M358.1,79.3 L358.3,79.7 L358.0,79.5 L358.1,79.3 Z M350.8,79.2 L350.5,79.0 L350.5,78.9 L350.8,79.2 Z M350.4,78.7 L350.1,78.8 L350.0,78.7 L350.4,78.7 Z M357.4,76.7 L357.3,77.0 L357.3,76.7 L357.4,76.7 Z M340.4,57.5 L340.0,57.5 L340.5,57.4 L340.4,57.5 Z M326.4,52.7 L330.9,49.4 L332.8,48.6 L329.0,52.5 L326.4,52.7 Z M360.8,86.8 L360.7,86.7 L360.8,86.7 L360.8,86.8 Z M359.6,75.9 L360.5,77.6 L359.4,78.1 L359.6,75.9 Z M358.6,76.1 L358.8,76.7 L358.6,76.8 L358.6,76.1 Z M358.5,75.8 L358.6,75.9 L358.5,75.8 L358.5,75.8 Z M360.1,75.0 L360.2,75.7 L359.9,75.0 L360.1,75.0 Z M359.2,75.3 L359.1,75.3 L359.1,75.2 L359.2,75.3 Z M361.0,75.5 L361.4,75.2 L361.2,75.6 L361.0,75.5 Z M359.3,74.9 L359.4,74.9 L359.3,75.0 L359.3,74.9 Z M365.3,74.0 L365.5,74.0 L365.5,74.1 L365.3,74.0 Z M369.9,74.5 L368.8,75.1 L367.9,74.2 L369.9,74.5 Z M367.8,74.2 L367.6,74.0 L367.9,74.2 L367.8,74.2 Z M367.3,73.7 L367.7,73.8 L367.6,73.9 L367.3,73.7 Z M367.7,72.5 L367.9,72.4 L367.9,72.6 L367.7,72.5 Z M367.2,72.6 L367.4,72.3 L367.5,72.4 L367.2,72.6 Z M373.9,70.4 L373.6,70.3 L373.7,70.2 L373.9,70.4 Z M372.7,70.4 L372.4,70.3 L372.6,70.1 L372.7,70.4 Z M374.0,70.1 L374.3,69.8 L374.5,70.1 L374.0,70.1 Z M377.7,99.6 L377.8,99.6 L377.7,99.7 L377.7,99.6 Z M380.9,96.5 L380.9,96.6 L380.8,96.5 L380.9,96.5 Z M380.5,94.8 L380.7,94.7 L380.6,94.8 L380.5,94.8 Z M380.7,82.2 L380.8,82.0 L381.1,82.2 L380.7,82.2 Z M379.6,80.5 L379.7,80.4 L379.7,80.5 L379.6,80.5 Z M374.6,70.9 L375.5,69.7 L377.1,71.0 L373.7,71.6 L374.6,70.9 Z M374.8,70.5 L374.5,70.5 L374.6,70.3 L374.8,70.5 Z"],["MN","M312.6,107.5 L266.1,108.6 L266.2,86.4 L262.7,82.6 L265.4,76.8 L260.1,41.2 L277.0,41.2 L277.0,36.6 L278.6,36.7 L281.2,44.3 L288.3,46.9 L295.2,45.3 L300.2,50.2 L302.7,48.4 L306.9,52.0 L312.4,49.3 L313.6,51.1 L324.1,51.4 L314.1,56.8 L301.6,69.1 L301.8,76.3 L297.0,80.9 L299.1,84.2 L298.0,92.7 L310.4,101.5 L312.6,107.5 Z"],["MO","M327.4,193.4 L283.7,195.0 L283.4,162.2 L278.5,157.4 L280.1,153.1 L275.7,151.4 L272.2,144.7 L309.7,143.3 L312.7,146.1 L313.5,154.1 L319.8,159.6 L320.8,163.7 L326.0,164.4 L324.1,172.2 L332.6,178.3 L334.4,186.1 L337.3,186.9 L336.5,191.7 L334.1,193.4 L333.1,192.1 L332.1,199.2 L325.5,199.7 L328.4,195.7 L327.4,193.4 Z"],["MS","M317.4,261.8 L315.6,258.8 L317.5,257.2 L316.9,254.1 L323.0,244.6 L320.5,243.4 L320.5,231.5 L318.7,231.7 L318.6,228.7 L320.6,228.7 L319.8,225.0 L324.7,219.2 L325.3,213.5 L348.0,210.5 L348.3,248.8 L350.6,267.7 L340.6,268.1 L338.3,270.7 L335.0,265.0 L336.0,260.7 L317.4,261.8 Z M343.6,269.4 L343.4,270.0 L342.7,269.7 L343.6,269.4 Z M344.9,269.8 L345.2,269.7 L345.7,269.4 L345.4,269.6 L344.9,269.8 Z M350.0,269.5 L350.7,269.4 L349.6,269.4 L350.0,269.5 Z M348.7,269.4 L347.3,269.1 L349.0,269.3 L348.7,269.4 Z"],["MT","M136.3,82.4 L135.3,84.8 L128.3,83.2 L123.0,84.9 L121.5,79.5 L118.9,77.8 L117.6,68.4 L116.3,66.9 L112.8,69.3 L111.1,67.6 L115.7,55.0 L112.1,53.7 L106.0,43.3 L104.7,36.2 L107.3,24.0 L151.7,32.2 L204.4,38.5 L200.3,87.2 L139.8,79.8 L138.8,86.2 L136.3,82.4 Z"],["NC","M398.5,204.9 L386.5,206.6 L386.5,203.7 L401.4,191.2 L402.3,192.5 L407.2,189.7 L409.9,186.6 L409.8,183.5 L465.8,173.7 L471.0,182.2 L465.6,174.5 L467.7,179.3 L463.4,177.4 L464.9,179.0 L461.1,179.2 L462.8,180.1 L460.3,181.7 L458.5,178.6 L459.4,182.7 L465.3,180.8 L466.5,184.9 L467.4,180.6 L469.5,184.6 L466.2,189.1 L462.8,189.2 L462.5,186.9 L461.9,189.2 L457.2,188.5 L463.3,190.5 L460.8,194.8 L457.9,193.2 L461.2,195.2 L463.8,192.7 L466.1,193.2 L464.2,197.6 L463.0,196.6 L464.3,198.1 L465.7,195.0 L468.0,192.1 L464.3,198.8 L459.6,198.7 L454.7,202.9 L452.0,210.6 L446.2,211.6 L432.9,202.0 L421.7,203.7 L418.7,200.1 L405.3,201.3 L398.5,204.9 Z M468.4,191.5 L472.3,188.4 L471.1,182.3 L472.6,189.1 L468.4,191.5 Z M470.1,182.1 L468.7,180.8 L469.6,181.0 L470.1,182.1 Z"],["ND","M265.3,78.6 L201.2,75.6 L204.4,38.5 L260.1,41.2 L265.3,78.6 Z"],["NE","M276.6,151.8 L213.6,150.0 L214.4,137.6 L196.0,136.3 L198.1,111.7 L247.8,114.5 L251.8,117.5 L258.4,116.3 L262.9,118.4 L266.6,121.2 L271.3,135.8 L271.2,142.9 L276.6,151.8 Z"],["NH","M479.5,92.0 L478.2,72.7 L481.7,68.9 L480.5,59.9 L483.3,58.3 L490.2,80.8 L493.7,84.1 L489.8,89.8 L479.5,92.0 Z M494.7,85.0 L494.8,84.9 L494.7,85.0 L494.7,85.0 Z"],["NJ","M468.0,140.1 L460.6,135.8 L466.8,127.8 L461.0,122.3 L463.8,113.2 L471.9,115.9 L470.0,122.8 L472.5,122.5 L473.2,124.5 L472.4,135.7 L468.8,142.7 L468.0,140.1 Z"],["NM","M196.8,247.9 L160.1,244.5 L160.7,247.2 L143.4,245.1 L142.7,250.6 L133.9,249.5 L143.5,180.2 L202.0,186.4 L196.8,247.9 Z"],["NV","M85.1,195.4 L45.2,135.6 L54.4,99.8 L107.2,111.7 L93.6,182.1 L92.2,184.0 L86.5,182.0 L85.1,195.4 Z"],["NY","M417.1,110.6 L423.3,103.6 L420.3,98.1 L440.1,93.7 L444.5,89.8 L443.1,86.2 L444.8,84.2 L443.0,84.9 L442.1,82.1 L449.2,72.4 L452.6,69.5 L465.2,66.6 L472.5,93.6 L472.2,102.0 L475.0,112.4 L473.1,114.3 L473.1,117.7 L485.9,110.4 L488.0,112.0 L489.9,110.5 L480.4,118.1 L472.8,121.5 L471.9,115.9 L460.8,112.3 L456.2,106.8 L416.9,114.5 L417.1,110.6 Z M442.1,85.7 L442.0,85.6 L442.2,85.6 L442.1,85.7 Z M442.9,85.6 L442.5,86.0 L442.9,85.5 L442.9,85.6 Z M441.9,84.1 L442.2,84.1 L441.9,84.2 L441.9,84.1 Z M442.4,84.1 L442.3,84.1 L442.4,83.9 L442.4,84.1 Z M470.2,120.9 L471.6,121.1 L470.1,122.7 L470.2,120.9 Z M471.5,119.8 L471.4,119.9 L471.5,119.8 L471.5,119.8 Z M473.5,117.4 L473.5,117.3 L473.5,117.5 L473.5,117.4 Z M473.4,116.9 L473.4,117.0 L473.3,117.0 L473.4,116.9 Z M487.8,110.6 L487.3,110.9 L487.4,110.6 L487.8,110.6 Z M486.6,109.8 L486.6,110.1 L486.5,110.1 L486.6,109.8 Z M487.9,108.4 L488.1,108.6 L487.8,108.8 L487.9,108.4 Z"],["OH","M381.8,159.7 L379.1,156.1 L375.6,156.7 L372.0,124.8 L384.2,122.8 L393.6,125.9 L400.1,123.6 L410.1,115.9 L412.8,132.3 L411.5,145.2 L404.7,150.7 L404.6,155.0 L401.9,154.2 L400.1,161.7 L397.8,162.4 L394.3,158.6 L390.8,161.1 L381.8,159.7 Z M391.0,123.3 L391.3,123.7 L390.9,123.6 L391.0,123.3 Z M390.2,122.9 L389.9,123.0 L390.3,122.9 L390.2,122.9 Z M390.0,122.6 L390.1,122.8 L389.9,122.7 L390.0,122.6 Z M389.9,122.2 L390.0,122.4 L389.8,122.4 L389.9,122.2 Z"],["OK","M248.8,223.9 L237.9,222.8 L236.3,219.8 L233.2,220.7 L229.9,218.2 L230.9,194.3 L201.6,192.6 L202.0,186.4 L283.6,188.8 L285.5,230.5 L278.0,226.4 L266.6,229.9 L260.2,226.5 L258.7,229.4 L257.8,227.0 L255.6,228.1 L253.2,226.0 L251.1,227.7 L248.8,223.9 Z"],["OR","M80.7,106.0 L17.6,89.3 L16.9,84.9 L17.6,78.5 L25.1,67.0 L34.4,40.0 L41.7,42.8 L42.8,49.8 L46.3,52.3 L50.8,51.5 L62.5,54.7 L75.2,54.2 L92.4,58.3 L94.9,61.9 L85.3,76.8 L87.7,80.3 L80.7,106.0 Z"],["PA","M414.7,143.5 L410.1,115.9 L416.3,111.2 L416.9,114.5 L456.1,106.8 L463.8,113.1 L461.0,122.3 L466.8,127.8 L461.5,133.5 L414.7,143.5 Z"],["RI","M492.0,107.9 L492.4,108.8 L492.0,109.0 L492.0,107.9 Z M489.2,106.7 L487.5,99.2 L491.2,98.1 L493.5,101.9 L491.6,102.2 L492.4,106.1 L489.2,106.7 Z M493.2,104.2 L493.3,104.2 L493.3,104.3 L493.2,104.2 Z M492.8,104.9 L492.7,103.3 L493.1,104.4 L492.8,104.9 Z M493.9,101.7 L495.1,103.7 L493.9,102.4 L494.1,104.2 L493.2,104.8 L493.4,104.4 L493.4,102.5 L493.9,101.7 Z M492.9,102.6 L493.1,102.6 L493.0,103.2 L492.9,102.6 Z M493.3,102.4 L493.2,102.3 L493.2,102.2 L493.3,102.4 Z"],["SC","M418.3,226.9 L401.7,211.0 L396.8,209.1 L398.5,204.9 L405.3,201.3 L418.0,200.1 L421.7,203.7 L432.9,202.0 L446.2,211.6 L442.7,214.9 L439.8,223.3 L429.6,231.5 L430.1,233.5 L427.3,234.1 L426.3,237.8 L423.8,237.1 L418.3,226.9 Z"],["SD","M247.8,114.5 L198.1,111.7 L201.2,75.6 L265.3,78.6 L262.7,82.6 L266.2,86.4 L264.8,109.2 L266.2,113.2 L264.4,118.0 L266.1,121.0 L258.4,116.3 L252.0,117.5 L247.8,114.5 Z"],["TN","M386.5,206.6 L326.9,211.9 L329.3,210.1 L328.0,207.1 L330.5,205.3 L329.9,202.7 L332.8,200.5 L333.4,193.0 L347.9,191.9 L347.5,189.7 L410.0,183.1 L407.2,189.7 L402.3,192.5 L401.4,191.2 L398.4,195.3 L390.1,199.6 L386.5,203.7 L386.5,206.6 Z"],["TX","M219.9,285.0 L211.8,276.2 L202.8,274.4 L198.9,275.9 L193.5,284.7 L190.2,283.8 L179.3,275.5 L176.0,263.4 L159.7,245.7 L196.8,247.9 L201.2,192.5 L230.9,194.3 L229.9,218.2 L233.2,220.7 L236.3,219.8 L237.9,222.8 L245.0,224.9 L248.8,223.9 L250.2,227.2 L257.8,227.0 L258.7,229.4 L260.2,226.5 L266.6,229.9 L278.0,226.4 L286.5,231.5 L290.0,231.3 L290.4,250.5 L296.2,262.2 L293.2,278.7 L283.2,282.9 L286.4,280.6 L283.2,280.8 L283.6,277.7 L281.2,278.8 L282.3,282.8 L279.1,286.0 L282.9,283.0 L283.8,283.3 L276.8,289.0 L266.0,294.9 L270.3,291.7 L264.8,292.7 L263.1,291.0 L265.7,294.2 L261.0,294.4 L261.4,296.9 L256.9,298.5 L259.0,298.3 L257.2,301.7 L256.7,301.7 L256.5,301.1 L256.2,301.0 L254.0,301.3 L256.4,303.2 L254.7,307.6 L251.5,307.2 L254.5,308.5 L252.8,313.6 L257.3,324.4 L254.2,325.8 L235.9,318.6 L232.1,310.8 L231.7,304.2 L223.5,295.2 L219.9,285.0 Z M257.3,323.1 L254.8,313.9 L254.8,309.8 L255.2,307.3 L257.7,301.7 L258.6,301.5 L260.5,298.0 L265.8,294.9 L259.6,300.2 L255.8,306.8 L255.0,312.8 L256.8,320.1 L257.3,323.1 Z M254.1,311.8 L253.9,311.7 L254.1,311.7 L254.1,311.8 Z M254.0,311.2 L254.0,311.6 L253.9,311.2 L254.0,311.2 Z M254.0,311.2 L253.9,311.1 L253.9,310.8 L254.0,311.2 Z M254.1,310.9 L254.1,310.7 L254.1,310.6 L254.1,310.9 Z M256.7,303.5 L256.8,303.4 L256.6,303.9 L256.7,303.5 Z M257.6,301.8 L256.7,301.9 L257.6,301.7 L257.6,301.8 Z M256.4,301.1 L256.4,301.2 L256.3,301.1 L256.4,301.1 Z M257.8,300.8 L257.9,301.0 L257.7,300.8 L257.8,300.8 Z M258.1,301.5 L258.5,300.9 L258.5,300.6 L258.6,300.8 L258.6,301.3 L258.1,301.5 Z"],["UT","M143.5,180.2 L95.5,172.3 L107.2,111.7 L134.0,116.3 L132.1,128.5 L150.3,131.2 L143.5,180.2 Z"],["VA","M395.4,183.6 L405.2,172.3 L408.6,176.0 L421.2,170.1 L425.1,155.9 L428.9,157.4 L430.6,151.7 L432.0,152.5 L435.5,146.8 L435.3,143.0 L440.9,146.2 L442.9,143.6 L448.8,147.9 L447.4,154.3 L450.0,153.6 L458.8,158.2 L458.3,161.9 L453.7,159.5 L459.1,162.3 L459.9,165.3 L458.4,164.5 L458.0,166.7 L460.4,169.1 L456.6,167.1 L454.0,167.7 L456.3,167.5 L459.2,170.9 L463.6,169.5 L465.8,173.7 L390.4,186.1 L395.4,183.6 Z M467.8,154.5 L463.4,167.4 L463.3,157.1 L467.8,154.5 Z M461.5,158.4 L461.2,158.4 L461.2,158.2 L461.5,158.4 Z M460.4,157.1 L460.8,157.2 L460.7,157.5 L460.4,157.1 Z"],["VT","M473.5,93.3 L470.4,84.1 L468.6,83.8 L465.2,66.6 L481.0,62.6 L481.7,68.9 L478.4,72.1 L477.7,81.7 L479.5,92.0 L473.5,93.3 Z"],["WA","M44.5,51.2 L41.7,42.8 L34.1,39.4 L35.5,35.0 L35.4,37.4 L37.6,34.8 L35.7,33.9 L35.9,31.8 L38.3,32.0 L36.5,30.3 L35.6,31.5 L36.5,13.1 L41.6,17.5 L48.7,19.4 L49.8,22.1 L51.7,21.3 L51.6,24.0 L49.2,26.0 L49.8,24.7 L49.7,24.1 L45.4,28.9 L52.2,23.8 L52.2,25.8 L51.5,25.8 L50.0,31.2 L49.3,29.9 L47.9,32.1 L48.2,29.7 L47.4,30.6 L47.1,31.9 L48.4,33.0 L52.0,31.0 L55.1,23.4 L54.4,20.5 L54.1,22.6 L53.2,21.3 L54.8,19.8 L53.9,17.6 L52.7,17.0 L54.6,17.5 L55.4,16.1 L54.1,10.6 L99.5,22.3 L92.4,58.3 L75.2,54.2 L56.0,54.2 L53.2,51.9 L44.5,51.2 Z M48.9,32.5 L48.9,32.5 L49.0,32.4 L48.9,32.5 Z M48.3,32.7 L48.4,32.0 L48.6,32.2 L48.3,32.7 Z M48.7,32.0 L48.7,31.5 L49.0,31.9 L48.7,32.0 Z M49.3,31.2 L49.3,31.9 L49.0,31.0 L49.3,31.2 Z M47.6,30.9 L47.6,30.7 L47.7,30.7 L47.6,30.9 Z M49.9,20.4 L50.0,20.5 L49.6,20.5 L49.9,20.4 Z M50.1,14.3 L50.6,16.6 L49.4,14.2 L50.1,14.3 Z M50.6,14.4 L50.5,14.5 L50.5,14.4 L50.6,14.4 Z M49.7,13.8 L50.0,14.0 L50.2,14.1 L49.7,13.8 Z M51.2,13.7 L50.7,13.4 L51.2,13.3 L51.2,13.7 Z M49.8,13.6 L49.3,13.2 L50.1,13.8 L49.8,13.6 Z M51.4,28.7 L51.8,30.4 L50.4,30.7 L51.4,28.7 Z M51.4,28.5 L51.2,28.2 L51.4,28.3 L51.4,28.5 Z M54.3,23.1 L54.2,23.2 L54.2,23.1 L54.3,23.1 Z M52.6,22.6 L53.9,22.8 L53.5,24.3 L52.3,23.2 L51.4,19.7 L53.3,17.9 L52.6,22.6 Z M54.2,16.7 L54.2,16.6 L54.2,16.6 L54.2,16.7 Z M50.9,16.5 L52.4,16.4 L51.8,17.3 L50.9,16.5 Z M53.4,16.4 L54.0,16.3 L54.0,16.6 L53.4,16.4 Z M52.9,15.6 L53.4,15.9 L52.9,16.1 L52.9,15.6 Z M52.1,15.5 L52.5,15.9 L52.2,16.0 L52.1,15.5 Z M54.0,15.6 L54.1,15.5 L54.1,15.6 L54.0,15.6 Z M53.4,15.3 L53.6,15.2 L53.6,15.4 L53.4,15.3 Z M52.4,15.3 L52.3,15.2 L52.4,15.2 L52.4,15.3 Z M51.1,15.5 L50.7,14.9 L51.6,15.2 L51.1,15.5 Z M54.4,15.2 L54.3,15.1 L54.3,15.0 L54.4,15.2 Z M53.6,13.7 L54.1,15.1 L53.5,14.0 L53.6,13.7 Z M52.0,13.6 L52.0,13.9 L50.7,14.3 L52.0,13.6 Z M53.1,14.0 L53.0,14.2 L53.0,14.1 L53.1,14.0 Z M52.6,13.4 L52.7,13.5 L52.6,13.4 L52.6,13.4 Z M52.4,13.1 L52.0,13.1 L52.1,13.0 L52.4,13.1 Z M51.9,12.8 L51.7,12.6 L52.0,12.7 L51.9,12.8 Z M51.5,10.2 L52.0,10.0 L52.0,10.3 L51.5,10.2 Z"],["WI","M310.5,101.7 L298.0,92.7 L299.1,84.2 L297.0,80.9 L301.8,76.3 L303.0,68.0 L313.5,64.9 L313.0,69.5 L314.7,68.1 L320.2,72.2 L337.8,76.0 L340.7,78.7 L340.2,82.8 L342.2,82.4 L343.1,85.8 L340.0,92.8 L348.2,83.0 L343.1,100.7 L344.0,117.8 L318.4,119.4 L314.4,116.7 L314.2,110.4 L310.5,101.7 Z M314.5,66.4 L314.5,66.1 L314.7,65.9 L314.5,66.4 Z M314.9,65.1 L314.3,65.0 L314.5,64.8 L314.9,65.1 Z M314.1,64.8 L314.0,64.7 L314.1,64.7 L314.1,64.8 Z M312.6,64.9 L312.9,64.5 L312.9,64.9 L312.6,64.9 Z M313.5,64.6 L313.3,64.6 L313.3,64.5 L313.5,64.6 Z M314.5,64.2 L314.1,64.1 L314.3,64.0 L314.5,64.2 Z M314.5,63.4 L314.5,63.6 L314.5,63.4 L314.5,63.4 Z M314.4,67.4 L315.5,65.9 L316.0,66.1 L314.4,67.4 Z M315.1,65.6 L315.1,65.8 L314.9,65.8 L315.1,65.6 Z M316.6,65.9 L317.0,65.5 L317.0,65.5 L316.6,65.9 Z M316.2,65.4 L315.4,65.0 L316.4,64.7 L316.2,65.4 Z M315.2,64.9 L315.2,64.6 L315.4,64.6 L315.2,64.9 Z M314.9,64.6 L314.8,64.3 L315.1,64.4 L314.9,64.6 Z M315.4,64.3 L315.6,64.3 L315.5,64.5 L315.4,64.3 Z M316.1,64.1 L315.9,64.3 L315.9,63.8 L316.1,64.1 Z M315.3,64.0 L315.2,63.9 L315.2,63.8 L315.3,64.0 Z M315.0,64.1 L314.9,63.8 L315.2,63.7 L315.0,64.1 Z M317.3,63.9 L316.9,63.4 L317.3,63.3 L317.3,63.9 Z M315.7,63.5 L315.7,63.5 L315.7,63.6 L315.7,63.5 Z M343.9,86.1 L343.9,86.1 L343.8,86.1 L343.9,86.1 Z M345.2,84.8 L344.8,84.3 L345.1,84.1 L345.2,84.8 Z M348.3,82.7 L348.3,82.6 L348.4,82.7 L348.3,82.7 Z M348.8,82.7 L348.3,81.2 L349.4,81.1 L348.8,82.7 Z"],["WV","M409.7,175.7 L399.4,168.2 L397.7,162.4 L401.3,159.5 L401.9,154.2 L404.6,155.0 L404.7,150.7 L411.5,145.2 L411.9,132.6 L414.7,143.5 L424.3,141.8 L425.3,148.1 L431.0,141.5 L433.2,142.8 L436.4,139.9 L439.8,140.5 L440.9,146.2 L435.3,143.0 L435.5,146.8 L432.0,152.5 L430.6,151.7 L428.9,157.4 L425.1,155.9 L421.1,170.2 L409.7,175.7 Z"],["WY","M196.0,136.3 L132.1,128.5 L139.8,79.8 L200.1,87.2 L196.0,136.3 Z"]];
const ZAP_STATE_DOCUMENTS = {
  FL: { name: "Florida", status: "available", documents: ["Promissory Note", "Mortgage", "Closing Package", "Servicing Agreement", "Lender Disclosures"] },
  CA: { name: "California", status: "available", documents: ["Promissory Note", "Deed of Trust", "Closing Package", "Servicing Agreement", "Lender Disclosures", "Editable MLDS RE 882 / RE 885 (eligible plans)"] },
  TN: { name: "Tennessee", status: "available", documents: ["Promissory Note", "Deed of Trust", "Combined Closing Package"] },
  TX: { name: "Texas", status: "available", documents: ["Secured Promissory Note", "Deed of Trust", "Loan & Security Agreement", "Guaranty", "Exhibit A — Legal Description", "Combined Document Package"] },
  GA: { name: "Georgia", status: "available", documents: ["Secured Promissory Note", "Security Deed", "Loan & Security Agreement", "Guaranty", "Exhibit A — Legal Description", "Combined Document Package"] },
};

function ZapStateDocumentMap() {
  const [selected, setSelected] = useState("FL");
  const active = ZAP_STATE_DOCUMENTS[selected];
  return (
    <div className="zl-library-panel zl-state-library">
      <style>{`
        .zl-state-library .zsm-map { width:100%; height:auto; display:block; overflow:visible; margin:8px 0 12px; }
        .zl-state-library .zsm-state { fill:#232d54; stroke:#536185; stroke-width:1; stroke-linejoin:round; }
        .zl-state-library .zsm-state.available { fill:#536cff; stroke:#a0b5ff; cursor:pointer; animation:zsm-pulse 3s ease-in-out infinite; }
        .zl-state-library .zsm-state.available.selected { fill:#8499ff; stroke:#fff; stroke-width:1.7; filter:drop-shadow(0 0 7px #6884ff); }
        .zl-state-library .zsm-state.available:hover, .zl-state-library .zsm-state.available:focus-visible { fill:#aabaff; stroke:white; outline:none; }
        @keyframes zsm-pulse { 0%,100% { filter:drop-shadow(0 0 2px #526cff); } 50% { filter:drop-shadow(0 0 8px #829aff); } }
        .zl-state-library .zsm-state.selected { animation:none; }
        .zl-state-library .zsm-tabs { display:flex; flex-wrap:wrap; gap:8px; margin:15px 0 20px; }
        .zl-state-library .zsm-tabs button { border:1px solid #52618b; background:#20294d; color:#e7edff; padding:9px 13px; border-radius:999px; cursor:pointer; font-size:13px; font-weight:650; }
        .zl-state-library .zsm-tabs button[aria-pressed="true"] { background:#302dfb; border-color:#899cff; color:white; }
        .zl-state-library .zsm-tabs button:focus-visible { outline:2px solid white; outline-offset:3px; }
        .zl-state-library .zsm-legend { display:flex; flex-wrap:wrap; gap:12px 16px; color:#d5def3; font-size:12px; line-height:1.5; }
        .zl-state-library .zsm-legend span { display:inline-flex; align-items:center; gap:7px; }
        .zl-state-library .zsm-legend i { width:9px;height:9px;border-radius:50%;display:inline-block;flex-shrink:0; }
        .zl-state-library .zsm-docs { border-top:1px solid #394466; padding-top:18px; min-height:140px; }
        .zl-state-library .zsm-docs h3 { color:white; font-size:18px; margin:0 0 8px; }
        .zl-state-library .zsm-status { color:#c5d5ff; margin:0 0 12px; font-size:12px; line-height:1.5; font-weight:700; }
        @media(prefers-reduced-motion:reduce) { .zl-state-library .zsm-state.available { animation:none; } }
      `}</style>
      <div className="zl-library-heading">Explore documents by state</div>
      <p className="zl-library-note" style={{marginTop:0}}>Select a highlighted state to explore its document package and availability.</p>
      <svg className="zsm-map" viewBox="0 0 580 340" aria-label="Interactive map of contiguous U.S. states showing available document workflows">
        {ZAP_STATE_PATHS.map(([code, path]) => {
          const item = ZAP_STATE_DOCUMENTS[code];
          const title = item ? `${item.name} — available workflow` : `${code} — not currently available`;
          return <path key={code} d={path} className={`zsm-state${item ? " "+item.status : ""}${selected === code ? " selected" : ""}`}
            {...(item ? {role:"button", tabIndex:0, "aria-label":title, "aria-pressed":selected===code, onClick:()=>setSelected(code), onKeyDown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setSelected(code);}}} : {})}>
            <title>{title}</title>
          </path>;
        })}
      </svg>
      <div className="zsm-legend" aria-label="State availability legend">
        <span><i aria-hidden="true" style={{background:"#728aff",boxShadow:"0 0 8px #728aff"}}/>Available</span>
        <span><i aria-hidden="true" style={{background:"#536185"}}/>Not yet available</span>
      </div>
      <div className="zsm-tabs" aria-label="Choose a state to explore">
        {Object.entries(ZAP_STATE_DOCUMENTS).map(([code, state])=><button type="button" key={code} aria-pressed={selected===code} onClick={()=>setSelected(code)}>{state.name}</button>)}
      </div>
      <div className="zsm-docs" aria-live="polite">
        <h3>{active.name} documents</h3>
        <p className="zsm-status">Available document workflow</p>
        <ul className="zl-library-pills">{active.documents.map(name=><li key={name}>{name}</li>)}</ul>
      </div>
      <p className="zl-library-note">Document availability varies by loan and package. Some documents are included in the combined file rather than offered separately. All packages, including any draft-marked templates, require independent review before use.</p>
    </div>
  );
}

const STATE_GUIDES = [
  [
    "/california-loan-documents",
    "California loan documents"
  ],
  [
    "/florida-loan-documents",
    "Florida loan documents"
  ],
  [
    "/tennessee-loan-documents",
    "Tennessee loan documents"
  ],
  [
    "/texas-loan-documents",
    "Texas loan documents"
  ],
  [
    "/georgia-loan-documents",
    "Georgia loan documents"
  ],
  [
    "/california-mlds-generator",
    "California MLDS 882 / 885"
  ]
];

function ZapDocsLanding({ onLaunch, onLegal }) {
  useHomeSeo();
  const [processStarted, setProcessStarted] = useState(false);
  useEffect(() => {
    const track = document.getElementById("zap-process-track");
    if (!track) return;
    if (!("IntersectionObserver" in window)) { setProcessStarted(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setProcessStarted(true);
        observer.disconnect();
      }
    }, { threshold: 0.25 });
    observer.observe(track);
    return () => observer.disconnect();
  }, []);
  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="zl-page">
      <style>{`
        :root {
          --zl-navy: #080d36;
          --zl-blue: #302dfb;
          --zl-blue-2: #2623d6;
          --zl-accent: #302dfb;
          --zl-green: var(--zl-accent); /* legacy Header compatibility */
          --zl-green-soft: #e8edff;
          --zl-mint: #e0e7ff;
          --zl-ink: #090f38;
          --zl-muted: #59627a;
          --zl-line: #e7e9ef;
          --zl-soft: #f7f8fb;
          --zl-white: #ffffff;
        }

        .zl-page {
          min-height: 100vh;
          background: var(--zl-white);
          color: var(--zl-ink);
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
          overflow-x: clip;
        }

        .zl-page * { box-sizing: border-box; }
        .zl-page button { font: inherit; }
        .zl-page a.zl-footer-link, .zl-page a.zl-nav-link { text-decoration: none; display: inline-block; }

        .zl-shell {
          width: min(1380px, calc(100% - 28px));
          margin: 0 auto;
        }

        .zl-topbar {
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 22px;
          border-bottom: 0;
          color: #080d36;
          font-size: 14px;
          font-weight: 400;
        }

        .zl-top-link {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          border: 0;
          background: transparent;
          color: inherit;
          cursor: pointer;
          padding: 4px 0;
        }
        .zl-top-link {
          font-weight: 400 !important;
        }
        .zl-top-link svg {
          flex: 0 0 auto;
        }
        .zl-top-link:hover { color: var(--zl-blue); }

        .zl-topbar-wrap {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 1002;
          background: rgba(255,255,255,.98);
          backdrop-filter: blur(14px);
        }

        .zl-nav-wrap {
          position: fixed;
          top: 44px;
          left: 0;
          right: 0;
          z-index: 1001;
          background: rgba(255,255,255,.98);
          backdrop-filter: blur(14px);
          border-bottom: 0;
        }

        .zl-page > main {
          padding-top: 0;
        }

        .zl-page [id] {
          scroll-margin-top: 126px;
        }

        .zl-nav {
          min-height: 104px;
          display: flex;
          align-items: center;
          gap: 30px;
          padding: 0 30px;
        }

        .zl-brand {
          border: 0;
          background: transparent;
          display: inline-flex;
          align-items: center;
          gap: 13px;
          color: var(--zl-navy);
          cursor: pointer;
          padding: 0;
          min-width: 220px;
        }

        .zl-logo-mark {
          position: relative;
          width: 52px;
          height: 52px;
          flex: 0 0 auto;
        }

        .zl-logo-mark::before,
        .zl-logo-mark::after {
          content: "";
          position: absolute;
          inset: 0;
          clip-path: polygon(50% 0, 100% 28%, 100% 72%, 50% 100%, 0 72%, 0 28%);
        }
        .zl-logo-mark::before { background: var(--zl-blue); }
        .zl-logo-mark::after {
          inset: 12px 11px 12px 11px;
          background: white;
          clip-path: polygon(0 10%, 44% 10%, 74% 28%, 43% 45%, 74% 62%, 74% 89%, 48% 89%, 48% 71%, 0 43%);
        }

        .zl-brand-copy {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          line-height: .94;
          letter-spacing: -.045em;
        }
        .zl-brand-copy strong { font-size: 25px; font-weight: 840; }
        .zl-brand-copy span { margin-top: 4px; font-size: 12px; letter-spacing: .06em; color: #5f6780; font-weight: 700; }

        .zl-nav-links {
          margin-left: auto;
          display: flex;
          align-items: center;
          gap: 35px;
        }

        .zl-nav-link {
          border: 0;
          background: transparent;
          color: #080d36;
          cursor: pointer;
          font-size: 16px;
          font-weight: 700 !important;
          letter-spacing: -0.01em;
          padding: 13px 0;
          white-space: nowrap;
          transition: color .18s ease;
        }
        .zl-nav-link:hover { color: var(--zl-blue); }
        .zl-nav-link:focus,
        .zl-nav-link:focus-visible,
        .zl-top-link:focus,
        .zl-top-link:focus-visible {
          outline: none;
          box-shadow: none;
        }
        .zl-chevron { margin-left: 6px; font-size: 11px; opacity: .7; }

        .zl-nav-cta {
          min-height: 56px;
          border-radius: 999px;
          border: 0;
          background: var(--zl-green);
          color: #fff;
          font-size: 16px;
          font-weight: 850;
          padding: 0 30px;
          cursor: pointer;
          white-space: nowrap;
          transition: transform .18s ease, box-shadow .18s ease, background .18s ease;
        }
        .zl-nav-cta:hover {
          transform: translateY(-2px);
          background: #2623d6;
          box-shadow: 0 16px 30px rgba(48,45,251,.22);
        }

        .zl-menu-btn {
          display: none;
          width: 46px;
          height: 46px;
          border-radius: 50%;
          border: 1px solid var(--zl-line);
          background: #fff;
          color: var(--zl-navy);
          cursor: pointer;
          font-size: 20px;
        }

        .zl-mobile-menu {
          display: none;
        }

        .zl-hero {
          padding: 30px 0 0;
        }

        .zl-hero-frame {
          min-height: 610px;
          display: grid;
          grid-template-columns: 46% 54%;
          overflow: hidden;
          border: 0;
          border-radius: 10px;
          background: #fff;
        }

        .zl-hero-copy {
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 74px 44px 72px 74px;
          position: relative;
          z-index: 2;
        }

        .zl-kicker {
          margin: 0 0 26px;
          color: var(--zl-blue);
          font-size: 14px;
          line-height: 1.3;
          font-weight: 850;
          letter-spacing: .15em;
          text-transform: uppercase;
        }

        .zl-hero h1 {
          margin: 0;
          max-width: 560px;
          font-size: clamp(46px, 4.5vw, 66px);
          line-height: 1.06;
          letter-spacing: -.047em;
          font-weight: 820;
          color: #070c33;
        }

        .zl-hero-sub {
          margin: 25px 0 0;
          max-width: 590px;
          color: #232947;
          font-size: 17px;
          line-height: 1.55;
        }

        .zl-hero-actions {
          margin-top: 26px;
          display: flex;
          flex-wrap: wrap;
          gap: 15px;
        }

        .zl-btn {
          min-height: 52px;
          border-radius: 999px;
          padding: 0 32px;
          font-size: 15px;
          font-weight: 820;
          cursor: pointer;
          transition: transform .18s ease, box-shadow .18s ease, background .18s ease;
        }
        .zl-btn:hover { transform: translateY(-2px); }
        .zl-btn-primary {
          border: 2px solid var(--zl-green);
          background: var(--zl-green);
          color: #fff;
        }
        .zl-btn-primary:hover { background: var(--zl-blue-2); border-color: var(--zl-blue-2); box-shadow: 0 14px 30px rgba(48,45,251,.2); }
        .zl-btn-outline {
          border: 2px solid var(--zl-green);
          background: #fff;
          color: var(--zl-blue);
        }
        .zl-btn-outline:hover { background: #f5f7ff; }

        .zl-hero-checks {
          display: flex;
          flex-wrap: wrap;
          gap: 16px 22px;
          margin-top: 26px;
          color: #6a7289;
          font-size: 12px;
          font-weight: 700;
        }
        .zl-hero-checks span::before {
          content: "✓";
          color: #302dfb;
          font-weight: 900;
          margin-right: 7px;
        }

        .zl-hero-visual {
          position: relative;
          min-height: 610px;
          overflow: hidden;
          background: linear-gradient(180deg, #e6edff 0%, #d8e3ff 100%);
          clip-path: polygon(11% 0, 100% 0, 100% 100%, 16% 100%, 0 52%);
        }

        .zl-hero-visual::before {
          content: "";
          position: absolute;
          width: 330px;
          height: 330px;
          right: -75px;
          top: -110px;
          border-radius: 50%;
          background: rgba(255,255,255,.42);
          filter: blur(2px);
        }

        .zl-product-window {
          position: absolute;
          left: 14%;
          top: 96px;
          width: 74%;
          border-radius: 18px;
          overflow: hidden;
          background: #fff;
          border: 1px solid rgba(8,13,54,.08);
          box-shadow: 0 30px 70px rgba(24,36,85,.2);
          transform: translateZ(0);
          animation: zlFloat 6s ease-in-out infinite;
        }

        @keyframes zlFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-7px); }
        }

        .zl-window-bar {
          height: 38px;
          background: #f7f8fb;
          border-bottom: 1px solid #e7e9ee;
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 0 12px;
        }
        .zl-window-dot { width: 7px; height: 7px; border-radius: 50%; background: #c9ced9; }
        .zl-window-url {
          margin-left: 10px;
          flex: 1;
          height: 22px;
          border-radius: 6px;
          background: #fff;
          border: 1px solid #e3e6eb;
          color: #9aa1b0;
          font-size: 9px;
          display: flex;
          align-items: center;
          padding: 0 9px;
        }

        .zl-app-preview {
          display: grid;
          grid-template-columns: 120px 1fr;
          min-height: 388px;
          background: #fafbfc;
        }
        .zl-preview-side {
          background: #0b123e;
          color: #fff;
          padding: 17px 12px;
        }
        .zl-preview-logo { font-size: 12px; font-weight: 850; margin-bottom: 18px; }
        .zl-preview-new {
          padding: 8px 9px;
          border-radius: 8px;
          background: rgba(255,255,255,.1);
          border: 1px solid rgba(255,255,255,.14);
          font-size: 8px;
        }
        .zl-preview-loan {
          margin-top: 8px;
          padding: 8px;
          border-radius: 8px;
          background: rgba(70,109,255,.22);
          color: #e5ebff;
          font-size: 8px;
        }
        .zl-preview-loan.dim { opacity: .42; }

        .zl-preview-main { padding: 17px; }
        .zl-preview-head {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          align-items: flex-start;
          margin-bottom: 13px;
        }
        .zl-preview-title { font-size: 13px; font-weight: 850; letter-spacing: -.02em; }
        .zl-preview-sub { margin-top: 3px; color: #8992a3; font-size: 8px; }
        .zl-preview-state {
          padding: 5px 7px;
          border-radius: 999px;
          background: #e8edff;
          color: #2d56cb;
          font-size: 7px;
          font-weight: 850;
        }
        .zl-preview-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        .zl-preview-card {
          background: #fff;
          border: 1px solid #e6e8ed;
          border-radius: 10px;
          padding: 10px;
        }
        .zl-preview-label {
          color: #697287;
          font-size: 7px;
          font-weight: 850;
          text-transform: uppercase;
          letter-spacing: .06em;
          margin-bottom: 7px;
        }
        .zl-preview-input {
          height: 22px;
          border: 1px solid #e2e5ea;
          border-radius: 6px;
          background: #fbfbfc;
          display: flex;
          align-items: center;
          padding: 0 7px;
          margin-top: 5px;
          color: #303750;
          font-size: 7px;
        }
        .zl-preview-actions {
          display: flex;
          justify-content: flex-end;
          gap: 7px;
          margin-top: 11px;
          padding-top: 11px;
          border-top: 1px solid #eceef2;
        }
        .zl-preview-save,
        .zl-preview-generate {
          height: 25px;
          border-radius: 7px;
          display: flex;
          align-items: center;
          padding: 0 9px;
          font-size: 7px;
          font-weight: 800;
        }
        .zl-preview-save { background: #f0f1f4; color: #6e7688; }
        .zl-preview-generate { background: var(--zl-blue); color: white; }

        .zl-floating-card {
          position: absolute;
          z-index: 3;
          background: white;
          border: 1px solid rgba(8,13,54,.07);
          box-shadow: 0 20px 50px rgba(26,38,85,.17);
          border-radius: 13px;
        }
        .zl-float-output {
          right: 7%;
          bottom: 56px;
          width: 235px;
          padding: 18px;
          animation: zlFloat2 7s ease-in-out infinite;
        }
        @keyframes zlFloat2 {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(6px); }
        }
        .zl-float-kicker { color: #8b92a2; font-size: 8px; font-weight: 850; letter-spacing: .08em; text-transform: uppercase; }
        .zl-float-title { margin-top: 12px; font-size: 12px; font-weight: 850; }
        .zl-donut {
          width: 95px;
          height: 95px;
          margin: 16px auto 4px;
          border-radius: 50%;
          background: conic-gradient(var(--zl-blue) 0 64%, #a848f4 64% 100%);
          position: relative;
        }
        .zl-donut::after {
          content: "";
          position: absolute;
          inset: 24px;
          border-radius: 50%;
          background: white;
        }
        .zl-float-badge {
          position: absolute;
          left: 5.5%;
          top: 48px;
          padding: 11px 14px;
          border-radius: 999px;
          background: rgba(255,255,255,.92);
          border: 1px solid rgba(8,13,54,.07);
          box-shadow: 0 12px 30px rgba(25,38,85,.12);
          color: #3026c8;
          font-size: 11px;
          font-weight: 820;
        }
        .zl-float-badge::before { content: "●"; color: #302dfb; margin-right: 7px; }

        .zl-trust {
          padding: 48px 0 78px;
          background: #fff;
        }
        .zl-trust-inner {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          align-items: stretch;
          background: #fff;
        }
        .zl-trust-cell {
          min-height: 126px;
          padding: 8px 34px 4px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          border-left: 1px solid #e3e6ec;
        }
        .zl-trust-cell:first-child { border-left: 0; }

        .zl-stat-number {
          margin: 0 0 7px;
          font-size: clamp(48px, 4.7vw, 68px);
          line-height: .94;
          font-weight: 760;
          letter-spacing: -.055em;
        }
        .zl-trust-cell:nth-child(1) .zl-stat-number { color: #2867ff; }
        .zl-trust-cell:nth-child(2) .zl-stat-number { color: #10cbd5; }
        .zl-trust-cell:nth-child(3) .zl-stat-number { color: #bd47f2; }
        .zl-trust-cell:nth-child(4) .zl-stat-number { color: #ff735f; }

        .zl-stat-label {
          color: #080d36;
          font-size: 17px;
          line-height: 1.35;
          font-weight: 800;
          letter-spacing: -.015em;
        }

        .zl-connect {
          padding: 96px 0 110px;
          background: #fff;
        }

        .zl-connect-grid {
          width: min(1220px, calc(100% - 40px));
          margin: 0 auto;
          display: grid;
          grid-template-columns: .92fr 1.08fr;
          gap: 86px;
          align-items: center;
        }

        .zl-connect-media {
          position: relative;
          min-height: 560px;
        }

        .zl-connect-photo-wrap {
          position: absolute;
          inset: 0 64px 54px 0;
          overflow: hidden;
          border-radius: 22px;
          background: #eef2f5;
          box-shadow: 0 22px 55px rgba(8,13,54,.11);
        }

        .zl-connect-photo {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          object-position: center;
        }

        .zl-connect-shape {
          position: absolute;
          width: 92px;
          height: 92px;
          right: 20px;
          top: 260px;
          background: #10cbd5;
          clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%);
          transform: rotate(7deg);
        }

        .zl-connect-card {
          position: absolute;
          right: 0;
          bottom: 0;
          width: 310px;
          padding: 20px;
          border-radius: 16px;
          background: #fff;
          box-shadow: 0 18px 45px rgba(8,13,54,.16);
        }

        .zl-connect-card-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 15px;
        }

        .zl-connect-card-head strong {
          color: var(--zl-navy);
          font-size: 13px;
        }

        .zl-connect-ready {
          padding: 5px 8px;
          border-radius: 999px;
          background: #e8edff;
          color: #3026c8;
          font-size: 9px;
          font-weight: 850;
        }

        .zl-connect-card-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 10px 0;
          border-top: 1px solid #eceef3;
          color: #5e677c;
          font-size: 11px;
        }

        .zl-connect-card-row strong {
          color: var(--zl-navy);
          font-size: 11px;
        }

        .zl-connect-copy h2 {
          margin: 0;
          max-width: 650px;
          font-size: clamp(42px, 4.2vw, 62px);
          line-height: 1.06;
          letter-spacing: -.048em;
        }

        .zl-connect-copy > p {
          margin: 22px 0 0;
          max-width: 620px;
          color: #59627a;
          font-size: 17px;
          line-height: 1.65;
        }

        .zl-connect-list {
          display: grid;
          gap: 17px;
          margin: 27px 0 30px;
        }

        .zl-connect-item {
          display: grid;
          grid-template-columns: 22px 1fr;
          gap: 12px;
          align-items: start;
          color: #182044;
          font-size: 16px;
          line-height: 1.5;
        }

        .zl-connect-check {
          width: 20px;
          height: 20px;
          display: grid;
          place-items: center;
          color: var(--zl-navy);
          font-size: 17px;
          font-weight: 900;
        }

        .zl-connect-btn {
          min-height: 52px;
          border: 0;
          border-radius: 999px;
          padding: 0 28px;
          background: var(--zl-green);
          color: #fff;
          font-size: 15px;
          font-weight: 820;
          cursor: pointer;
          transition: transform .18s ease, box-shadow .18s ease, background .18s ease;
        }

        .zl-connect-btn:hover {
          transform: translateY(-2px);
          background: #2623d6;
          box-shadow: 0 14px 30px rgba(48,45,251,.2);
        }

        .zl-section {
          padding: 104px 0;
        }
        .zl-section-soft { background: #f7f8fa; }
        .zl-section-dark { background: #090f38; color: white; }
        .zl-section-inner { width: min(1220px, calc(100% - 40px)); margin: 0 auto; }

        .zl-section-head {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 54px;
          align-items: end;
          margin-bottom: 48px;
        }
        .zl-eyebrow {
          color: var(--zl-blue);
          font-size: 13px;
          font-weight: 850;
          letter-spacing: .13em;
          text-transform: uppercase;
          margin-bottom: 15px;
        }
        .zl-section h2 {
          margin: 0;
          font-size: clamp(40px, 4.3vw, 60px);
          line-height: 1.04;
          letter-spacing: -.045em;
          max-width: 700px;
        }
        .zl-section-lead {
          margin: 0 0 2px auto;
          max-width: 560px;
          color: #626b80;
          font-size: 16px;
          line-height: 1.7;
        }

        .zl-process { padding: 24px 0 8px; }
        .zl-process-intro { max-width: 660px; margin-bottom: 42px; }
        .zl-process-intro h3 { margin: 0 0 12px; font-size: clamp(28px, 3.2vw, 42px); letter-spacing: -.045em; line-height: 1.12; }
        .zl-process-intro p { margin: 0; color: var(--zl-muted); font-size: 16px; line-height: 1.65; }
        .zl-process-track { position: relative; display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 28px; padding: 0; margin: 0; list-style: none; }
        .zl-process-track::before { content: ""; position: absolute; top: 0; left: 0; right: 0; height: 2px; background: #d5dfea; }
        .zl-process-track::after { content: ""; position: absolute; top: 0; left: 0; width: 0; height: 2px; background: var(--zl-blue); box-shadow: 0 0 8px #302dfb, 0 0 15px rgba(48,45,251,.65); pointer-events: none; }
        .zl-process-track.is-playing::after { animation: zlProgressGlow 4s linear 4; }
        @keyframes zlProgressGlow { from { width: 0; } to { width: 100%; } }
        .zl-process-step { position: relative; padding-top: 26px; min-width: 0; }
        .zl-process-step::before { content: ""; position: absolute; top: -4px; left: 0; width: 10px; height: 10px; border-radius: 50%; background: #aebbd1; box-shadow: 0 0 0 4px #e5eaf2; z-index: 1; }
        .zl-process-icon { width: 46px; height: 46px; border: 1px solid #c5d4ff; background: #edf2ff; color: var(--zl-blue); border-radius: 12px; display: grid; place-items: center; margin-bottom: 18px; }
        .zl-process-icon svg { width: 24px; height: 24px; }
        .zl-process-track.is-playing .zl-process-step::before { animation: zlStepDot 4s step-end 4; animation-delay: var(--step-delay, 0s); }
        .zl-process-track.is-playing .zl-process-icon { animation: zlStepIcon 4s step-end 4; animation-delay: var(--step-delay, 0s); }
        .zl-process-step:nth-child(2) { --step-delay: 1s; }
        .zl-process-step:nth-child(3) { --step-delay: 2s; }
        .zl-process-step:nth-child(4) { --step-delay: 3s; }
        @keyframes zlStepDot {
          0% { background: var(--zl-blue); box-shadow: 0 0 0 4px #cbd6ff, 0 0 18px 5px #6366f1; }
          25%, 100% { background: #aebbd1; box-shadow: 0 0 0 4px #e5eaf2; }
        }
        @keyframes zlStepIcon {
          0% { background: var(--zl-blue); color: #fff; border-color: var(--zl-blue); box-shadow: 0 0 20px 4px rgba(48,45,251,.34); }
          25%, 100% { background: #edf2ff; color: var(--zl-blue); border-color: #c5d4ff; box-shadow: none; }
        }
        .zl-process-number { color: var(--zl-blue); font-size: 12px; font-weight: 800; letter-spacing: .08em; }
        .zl-process-step h4 { margin: 9px 0 9px; font-size: 19px; line-height: 1.25; letter-spacing: -.025em; color: var(--zl-ink); }
        .zl-process-step p { margin: 0; color: var(--zl-muted); font-size: 14px; line-height: 1.65; }
        @media (max-width: 800px) { .zl-process-track { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 30px 24px; } .zl-process-track::before, .zl-process-track::after { display: none; } .zl-process-step { border-top: 2px solid #c5d4ff; } }
        @media (max-width: 480px) { .zl-process-track { grid-template-columns: 1fr; gap: 24px; } .zl-process-step { padding-top: 18px; } }
        @media (prefers-reduced-motion: reduce) { .zl-process-track.is-playing::after, .zl-process-track.is-playing .zl-process-step::before, .zl-process-track.is-playing .zl-process-icon { animation: none; } }

        .zl-feature-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 18px;
        }
        .zl-feature-card {
          min-height: 338px;
          padding: 30px;
          border-radius: 18px;
          background: #fff;
          border: 1px solid var(--zl-line);
          box-shadow: 0 10px 30px rgba(8,13,54,.035);
          display: flex;
          flex-direction: column;
          transition: transform .22s ease, box-shadow .22s ease;
        }
        .zl-feature-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 22px 48px rgba(8,13,54,.08);
        }
        .zl-feature-icon {
          width: 46px;
          height: 46px;
          border-radius: 13px;
          display: grid;
          place-items: center;
          background: #edf2ff;
          color: var(--zl-blue);
          font-size: 18px;
          font-weight: 900;
        }
        .zl-feature-card h3 { margin: 27px 0 10px; font-size: 24px; letter-spacing: -.03em; }
        .zl-feature-card p { margin: 0; color: #657086; font-size: 14px; line-height: 1.65; }
        .zl-mini-ui { margin-top: auto; padding-top: 24px; }
        .zl-mini-row {
          display: flex;
          justify-content: space-between;
          gap: 14px;
          align-items: center;
          margin-top: 7px;
          padding: 10px 11px;
          border: 1px solid #e7e9ee;
          border-radius: 9px;
          background: #fbfbfc;
          font-size: 10px;
          color: #4d566d;
        }
        .zl-mini-tag {
          padding: 4px 6px;
          border-radius: 999px;
          background: #e8edff;
          color: #3026c8;
          font-weight: 850;
        }

        .zl-workflow {
          display: grid;
          grid-template-columns: .95fr 1.05fr;
          gap: 72px;
          align-items: center;
        }
        .zl-workflow-list { margin-top: 30px; }
        .zl-workflow-item {
          display: grid;
          grid-template-columns: 42px 1fr;
          gap: 16px;
          padding: 19px 0;
          border-bottom: 1px solid #e4e6eb;
        }
        .zl-step {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: var(--zl-green);
          color: #fff;
          font-size: 12px;
          font-weight: 900;
        }
        .zl-workflow-item strong { display: block; font-size: 16px; margin-bottom: 5px; }
        .zl-workflow-item span { color: #667085; font-size: 13px; line-height: 1.55; }

        .zl-doc-stage {
          min-height: 500px;
          border-radius: 30px;
          background: var(--zl-mint);
          position: relative;
          overflow: hidden;
          display: grid;
          place-items: center;
        }
        .zl-doc-stage::before {
          content: "";
          position: absolute;
          width: 250px;
          height: 250px;
          border-radius: 50%;
          top: -90px;
          right: -30px;
          background: rgba(255,255,255,.5);
        }
        .zl-doc-stage.zap-document-gallery {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          place-items: center;
          min-height: 480px;
          padding: 32px 12px;
          border-radius: 30px;
          background: #dce6ff;
          isolation: isolate;
          overflow: hidden;
        }
        .zap-document-gallery figure {
          grid-area: 1 / 1;
          position: relative;
          width: 49%;
          min-width: 0;
          margin: 0;
          z-index: 2;
          transform: translateX(var(--doc-x)) translateY(var(--doc-y)) rotate(var(--doc-angle));
          transition: transform .25s ease;
        }
        .zap-document-gallery figure:nth-of-type(1) { --doc-x: -46%; --doc-y: 9px; --doc-angle: -7deg; }
        .zap-document-gallery figure:nth-of-type(2) { --doc-x: 0%; --doc-y: -16px; --doc-angle: -1deg; z-index: 4; }
        .zap-document-gallery figure:nth-of-type(3) { --doc-x: 46%; --doc-y: 9px; --doc-angle: 7deg; z-index: 3; }
        .zap-document-gallery figure:hover { transform: translateX(var(--doc-x)) translateY(calc(var(--doc-y) - 10px)) rotate(var(--doc-angle)) scale(1.035); z-index: 5; }
        .zap-document-gallery figure img {
          display: block;
          width: 100%;
          aspect-ratio: 8.5 / 11;
          object-fit: contain;
          background: #fff;
          border: 1px solid #d9e0e4;
          border-radius: 5px;
          box-shadow: 0 16px 32px rgba(26,48,63,.21);
        }
        @media (max-width: 520px) {
          .zl-doc-stage.zap-document-gallery { padding: 24px 8px; min-height: 290px; }
          .zap-document-gallery figure { width: 49%; }
        }
        @media (prefers-reduced-motion: reduce) { .zap-document-gallery figure { transition: none; } }

        .zl-real-note {
          position: relative;
          z-index: 2;
          display: block;
          width: min(405px, 85%);
          max-height: 455px;
          object-fit: contain;
          background: #fff;
          border: 1px solid rgba(8,13,54,.10);
          border-radius: 5px;
          box-shadow: 0 24px 55px rgba(39,54,95,.20);
          transform: rotate(-2deg);
        }

        .zl-dark-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 70px;
          align-items: center;
        }
        .zl-section-dark .zl-eyebrow { color: #6e95ff; }
        .zl-section-dark .zl-section-lead { color: #b7bfd1; margin-left: 0; margin-top: 22px; }
        .zl-dark-list { margin-top: 28px; display: grid; gap: 13px; }
        .zl-dark-item { display: grid; grid-template-columns: 28px 1fr; gap: 12px; color: #d7dceb; font-size: 14px; line-height: 1.55; }
        .zl-dark-check {
          width: 24px;
          height: 24px;
          border-radius: 7px;
          display: grid;
          place-items: center;
          background: rgba(118,139,255,.18);
          color: #aebaff;
          font-size: 12px;
          font-weight: 900;
        }

        .zl-library-panel {
          min-width: 0;
          padding: clamp(20px, 3vw, 32px);
          border: 1px solid rgba(158, 178, 255, .26);
          border-radius: 20px;
          background: rgba(255,255,255,.045);
          box-shadow: 0 22px 55px rgba(0,0,0,.12);
        }
        .zl-library-heading { color: #fff; font-size: 15px; font-weight: 750; margin-bottom: 20px; }
        .zl-library-pills { display: flex; flex-wrap: wrap; gap: 9px; list-style: none; padding: 0; margin: 0; }
        .zl-library-pills li { border: 1px solid rgba(166,185,255,.3); background: rgba(255,255,255,.045); color: #f1f4ff; border-radius: 999px; padding: 9px 13px; font-size: 13px; font-weight: 550; line-height: 1.4; max-width: 100%; transition: background .2s, border-color .2s; }
        .zl-library-pills li:hover { background: rgba(63,109,246,.18); border-color: #7799ff; }
        .zl-library-note { margin: 20px 0 0; color: #b7c5df; font-size: 12px; line-height: 1.6; }

        .zl-output-panel {
          border-radius: 20px;
          background: #fff;
          color: var(--zl-ink);
          overflow: hidden;
          box-shadow: 0 28px 70px rgba(0,0,0,.25);
        }
        .zl-output-head {
          padding: 20px 22px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid #e8eaf0;
          font-size: 13px;
          font-weight: 850;
        }
        .zl-ready {
          padding: 5px 8px;
          border-radius: 999px;
          background: #e8edff;
          color: #3026c8;
          font-size: 9px;
          font-weight: 850;
        }
        .zl-file-row {
          display: grid;
          grid-template-columns: 40px 1fr auto;
          gap: 12px;
          align-items: center;
          padding: 17px 22px;
          border-bottom: 1px solid #eceef2;
        }
        .zl-file-row:last-child { border-bottom: 0; }
        .zl-file-icon {
          width: 38px;
          height: 38px;
          border-radius: 9px;
          display: grid;
          place-items: center;
          background: #edf2ff;
          color: var(--zl-blue);
          font-size: 9px;
          font-weight: 900;
        }
        .zl-file-name { font-size: 11px; font-weight: 800; }
        .zl-file-meta { margin-top: 3px; color: #9198a8; font-size: 9px; }
        .zl-file-action { color: var(--zl-blue); font-size: 9px; font-weight: 850; }

        .zl-final {
          padding: 92px 0;
          background: #fff;
        }

        .zl-final-box {
          width: min(1220px, calc(100% - 40px));
          margin: 0 auto;
          min-height: 390px;
          border-radius: 10px;
          background: #0b0d3b;
          position: relative;
          overflow: hidden;
          display: grid;
          place-items: center;
          text-align: center;
          padding: 62px 210px;
          box-shadow: 0 24px 60px rgba(8,13,54,.14);
        }

        .zl-final-shape {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 240px;
          pointer-events: none;
        }

        .zl-final-shape-left {
          left: 0;
          background: linear-gradient(180deg, #cc72f7 0%, #b958ec 100%);
          clip-path: polygon(0 0, 78% 0, 100% 21%, 77% 82%, 0 91%);
        }

        .zl-final-shape-right {
          right: 0;
          background: linear-gradient(180deg, #2968ff 0%, #2d5df0 100%);
          clip-path: polygon(42% 0, 100% 0, 100% 100%, 20% 100%, 0 58%);
        }

        .zl-final-content {
          position: relative;
          z-index: 2;
          max-width: 760px;
        }

        .zl-final-kicker {
          margin-bottom: 14px;
          color: #89a7ff;
          font-size: 12px;
          font-weight: 850;
          letter-spacing: .12em;
          text-transform: uppercase;
        }

        .zl-final h2 {
          margin: 0;
          color: #fff;
          font-size: clamp(42px, 4.6vw, 64px);
          line-height: 1.02;
          letter-spacing: -.05em;
        }

        .zl-final p {
          margin: 20px auto 0;
          max-width: 660px;
          color: #c7cde0;
          font-size: 17px;
          line-height: 1.6;
        }

        .zl-trial-btn {
          min-height: 54px;
          margin-top: 30px;
          border: 0;
          border-radius: 999px;
          padding: 0 32px;
          background: var(--zl-green);
          color: #fff;
          font-size: 16px;
          font-weight: 850;
          cursor: pointer;
          box-shadow: 0 14px 34px rgba(48,45,251,.22);
          transition: transform .18s ease, box-shadow .18s ease, background .18s ease;
        }

        .zl-trial-btn:hover {
          transform: translateY(-2px);
          background: #2623d6;
          box-shadow: 0 18px 38px rgba(48,45,251,.3);
        }

        .zl-trial-note {
          margin-top: 12px;
          color: #8f98b5;
          font-size: 12px;
          font-weight: 650;
        }

        .zl-footer {
          background: #fff;
          color: var(--zl-navy);
          padding: 0;
        }

        .zl-footer-main {
          width: min(1280px, calc(100% - 56px));
          margin: 0 auto;
          padding: 30px 0 24px;
          border-top: 1px solid #d9dde6;
          display: grid;
          grid-template-columns: minmax(180px, 1.15fr) repeat(4, minmax(0, 1fr));
          gap: 28px;
          align-items: start;
        }

        .zl-footer-cta {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          min-width: 0;
          gap: 11px;
        }

        .zl-footer-trial {
          min-height: 42px;
          border-radius: 999px;
          padding: 0 28px;
          border: 2px solid var(--zl-green);
          background: #fff;
          color: var(--zl-blue);
          font-size: 15px;
          font-weight: 800;
          cursor: pointer;
          transition: background .18s ease, transform .18s ease;
        }

        .zl-footer-trial:hover {
          background: #f5f7ff;
          transform: translateY(-1px);
        }

        .zl-footer-cta-note {
          color: #4d5870;
          font-size: 13px;
          line-height: 1.5;
          max-width: 205px;
          margin: 0;
        }

        .zl-footer-col { min-width: 0; }
        .zl-footer-col h4 {
          margin: 0 0 12px;
          color: var(--zl-navy);
          font-size: 16px;
          line-height: 1.2;
          font-weight: 800;
        }

        .zl-footer-links {
          display: grid;
          justify-items: start;
          gap: 9px;
        }

        .zl-footer-link {
          border: 0;
          background: transparent;
          padding: 0;
          text-align: left;
          color: #17203f;
          font: inherit;
          font-size: 14px;
          line-height: 1.25;
          cursor: pointer;
        }

        .zl-footer-link:hover {
          color: var(--zl-blue);
          text-decoration: underline;
        }
        .zl-footer .zl-footer-link:focus-visible,
        .zl-footer .zl-footer-trial:focus-visible {
          outline: 2px solid var(--zl-blue);
          outline-offset: 4px;
          border-radius: 3px;
        }
        .zl-footer .zl-footer-open {
          color: var(--zl-blue);
          font-weight: 700;
        }
        .zl-footer-directory {
          width: min(1280px, calc(100% - 56px));
          margin: 0 auto;
          padding: 14px 0 20px;
          border-top: 1px solid #e2e5ed;
          display: grid;
          gap: 11px;
        }
        .zl-footer-directory-row {
          display: grid;
          grid-template-columns: 126px minmax(0, 1fr);
          align-items: start;
          gap: 10px 16px;
        }
        .zl-footer-directory-row h4 {
          font-size: 12px;
          line-height: 1.5;
          font-weight: 800;
          color: var(--zl-navy);
          margin: 0;
        }
        .zl-footer-inline-links {
          display: flex;
          flex-wrap: wrap;
          align-items: baseline;
          gap: 7px 18px;
          min-width: 0;
        }
        .zl-footer-inline-links .zl-footer-link {
          color: #4d5870;
          font-size: 12px;
          line-height: 1.5;
        }
        .zl-footer-inline-links .zl-footer-link:hover {
          color: var(--zl-blue);
        }

        .zl-footer-bottom {
          border-top: 1px solid #d9dde6;
        }

        .zl-footer-bottom-inner {
          width: min(1280px, calc(100% - 56px));
          min-height: 68px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          color: #17203f;
          font-size: 13px;
        }

        .zl-footer-legal {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
        }

        .zl-footer-legal button {
          border: 0;
          background: transparent;
          padding: 0;
          color: inherit;
          font: inherit;
          cursor: pointer;
        }

        .zl-footer-legal button:hover {
          color: var(--zl-blue);
        }

        .zl-footer-socials {
          display: flex;
          align-items: center;
          gap: 18px;
        }

        .zl-social {
          width: 30px;
          height: 30px;
          display: grid;
          place-items: center;
          border: 0;
          background: transparent;
          color: var(--zl-navy);
          padding: 0;
          cursor: pointer;
        }

        .zl-social svg {
          width: 21px;
          height: 21px;
        }

        .zl-social:hover {
          color: var(--zl-blue);
        }

        @media (max-width: 1120px) {
          .zl-nav-links { gap: 20px; }
          .zl-brand { min-width: 185px; }
          .zl-brand-copy strong { font-size: 22px; }
          .zl-hero-copy { padding-left: 52px; }
          .zl-product-window { left: 12%; width: 79%; }
        }

        @media (max-width: 1120px) {
          .zl-footer-main { gap: 20px; }
        }
        @media (max-width: 920px) {
          .zl-footer-main {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 24px 20px;
          }
          .zl-footer-cta {
            grid-column: 1 / -1;
            flex-direction: row;
            flex-wrap: wrap;
            align-items: center;
            gap: 12px 20px;
          }
          .zl-footer-cta-note { margin-right: auto; }
        }
        @media (max-width: 680px) {
          .zl-footer-main { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .zl-footer-directory-row { grid-template-columns: minmax(0, 1fr); gap: 7px; }
        }

        @media (max-width: 930px) {
          .zl-topbar-wrap { display: none; }
          .zl-topbar { display: none; }
          .zl-nav-wrap { top: 0; }
          .zl-page > main { padding-top: 0; }
          .zl-page [id] { scroll-margin-top: 78px; }
          .zl-nav { min-height: 82px; padding: 0 18px; }
          .zl-nav-links, .zl-nav-cta { display: none; }
          .zl-menu-btn { display: grid; place-items: center; margin-left: auto; }
          .zl-mobile-menu {
            display: grid;
            position: absolute;
            top: 82px;
            left: 14px;
            right: 14px;
            gap: 4px;
            padding: 12px;
            border: 1px solid var(--zl-line);
            border-radius: 14px;
            background: #fff;
            box-shadow: 0 24px 50px rgba(8,13,54,.13);
          }
          .zl-mobile-menu .zl-nav-link { width: 100%; text-align: left; padding: 12px; }
          .zl-mobile-menu .zl-nav-cta { display: block; width: 100%; margin-top: 6px; }
          .zl-hero { padding-top: 16px; }
          .zl-hero-frame { grid-template-columns: 1fr; }
          .zl-hero-copy { padding: 64px 42px 56px; }
          .zl-hero-visual { min-height: 560px; clip-path: none; }
          .zl-trust-inner { grid-template-columns: 1fr 1fr; }
          .zl-trust-cell { border-top: 1px solid #e3e6ec; }
          .zl-trust-cell:nth-child(odd) { border-left: 0; }
          .zl-trust-cell:nth-child(-n+2) { border-top: 0; }
          .zl-connect-grid { grid-template-columns: 1fr; gap: 52px; }
          .zl-connect-media { min-height: 530px; }
          .zl-connect-photo-wrap { inset: 0 50px 44px 0; }
          .zl-connect-copy { max-width: 760px; }
          .zl-section-head, .zl-workflow, .zl-dark-grid { grid-template-columns: 1fr; }
          .zl-section-lead { margin-left: 0; }
          .zl-feature-grid { grid-template-columns: 1fr; }
          .zl-final-box {
            min-height: 360px;
            padding: 56px 150px;
          }
          .zl-final-shape { width: 190px; }
        }

        @media (max-width: 620px) {
          .zl-shell { width: min(100% - 12px, 1380px); }
          .zl-nav { padding: 0 12px; }
          .zl-brand { min-width: 0; }
          .zl-logo-mark { width: 42px; height: 42px; }
          .zl-brand-copy strong { font-size: 20px; }
          .zl-brand-copy span { display: none; }
          .zl-hero-frame { border-radius: 8px; }
          .zl-hero-copy { padding: 50px 24px 48px; }
          .zl-kicker { font-size: 11px; margin-bottom: 19px; }
          .zl-hero h1 { font-size: clamp(43px, 13vw, 58px); }
          .zl-hero-sub { font-size: 16px; }
          .zl-btn { width: 100%; }
          .zl-hero-visual { min-height: 470px; }
          .zl-product-window { top: 72px; left: 6%; width: 88%; }
          .zl-app-preview { grid-template-columns: 1fr; min-height: 330px; }
          .zl-preview-side { display: none; }
          .zl-preview-grid { grid-template-columns: 1fr; }
          .zl-floating-card.zl-float-output { width: 190px; right: 4%; bottom: 28px; padding: 13px; }
          .zl-float-badge { left: 4%; top: 32px; font-size: 9px; }
          .zl-trust { padding: 34px 0 54px; }
          .zl-trust-inner { grid-template-columns: 1fr; }
          .zl-trust-cell {
            min-height: 108px;
            padding: 20px 24px;
            border-left: 0;
            border-top: 1px solid #e3e6ec !important;
          }
          .zl-trust-cell:first-child { border-top: 0 !important; }
          .zl-stat-number { font-size: 52px; }
          .zl-stat-label { font-size: 16px; }
          .zl-connect { padding: 66px 0 76px; }
          .zl-connect-grid { width: min(100% - 28px, 1220px); gap: 38px; }
          .zl-connect-media { min-height: 430px; }
          .zl-connect-photo-wrap { inset: 0 24px 44px 0; border-radius: 18px; }
          .zl-connect-card { width: min(280px, 86%); padding: 16px; }
          .zl-connect-shape { width: 68px; height: 68px; right: 6px; top: 225px; }
          .zl-connect-copy h2 { font-size: clamp(38px, 11vw, 50px); }
          .zl-connect-copy > p { font-size: 16px; }
          .zl-connect-item { font-size: 15px; }
          .zl-connect-btn { width: 100%; }
          .zl-section { padding: 76px 0; }
          .zl-section-inner { width: min(100% - 28px, 1220px); }
          .zl-section-head { gap: 22px; }
          .zl-doc-stage { min-height: 410px; }
          .zl-paper { width: 240px; min-height: 320px; padding: 22px; }
          .zl-final { padding: 64px 0; }
          .zl-final-box {
            width: min(100% - 28px, 1220px);
            min-height: 390px;
            padding: 48px 30px;
          }
          .zl-final-shape { width: 105px; opacity: .82; }
          .zl-final-content { max-width: 560px; }
          .zl-final h2 { font-size: clamp(38px, 11vw, 52px); }
          .zl-final p { font-size: 15px; }
          .zl-trial-btn { width: 100%; max-width: 290px; }
          .zl-footer-main {
            width: min(100% - 28px, 1280px);
            grid-template-columns: 1fr 1fr;
            gap: 24px 18px;
            padding: 26px 0 24px;
          }
          .zl-footer-cta {
            grid-column: 1 / -1;
            flex-direction: column;
            align-items: flex-start;
          }
          .zl-footer-cta-note { max-width: none; }
          .zl-footer-directory {
            width: min(100% - 28px, 1280px);
            padding: 14px 0 18px;
            gap: 15px;
          }
          .zl-footer-bottom-inner {
            width: min(100% - 28px, 1280px);
            min-height: 0;
            padding: 24px 0;
            flex-direction: column;
            align-items: flex-start;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .zl-product-window, .zl-float-output { animation: none; }
          .zl-btn, .zl-nav-cta, .zl-feature-card { transition: none; }
        }
      
        .zl-nav { position: relative; }
        .zd-mega { gap: clamp(12px, 2vw, 30px); }
        .zd-mega-trigger { position:relative; display:flex; align-items:center; gap:6px; }
        .zd-mega-trigger::after { content:""; position:absolute; bottom:2px; left:0; right:0; height:3px; border-radius:4px; background:#302dfb; transform:scaleX(0); transform-origin:left; transition:transform .22s ease; }
        .zd-mega-trigger[aria-expanded="true"]::after,.zd-mega-trigger:hover::after { transform:scaleX(1); }
        .zd-mega-trigger svg { transition:transform .22s ease; }
        .zd-mega-trigger[aria-expanded="true"] svg { transform:rotate(180deg); }
        .zd-mega-trigger:focus-visible,.zd-mega a:focus-visible,.zd-mega-mobile a:focus-visible { outline:2px solid #315aff; outline-offset:3px; }
        .zd-mega-panel { position:absolute; top:calc(100% - 15px); right:30px; width:min(680px,calc(100% - 60px)); display:grid; grid-template-columns:1.6fr 1fr; background:#fff; border:1px solid #dce1eb; border-radius:22px; box-shadow:0 24px 65px #080d3622; overflow:hidden; animation:zdMegaIn .22s cubic-bezier(.2,.75,.25,1) both; }
        @keyframes zdMegaIn { from {opacity:0;transform:translateY(-9px) scale(.985);} to {opacity:1;transform:translateY(0) scale(1);} }
        .zd-mega-main,.zd-mega-more { padding:26px; }
        .zd-mega-more { background:#f7f9fc; border-left:1px solid #e2e6ef; }
        .zd-mega-label { color:#626d85; font-size:12px; font-weight:800; letter-spacing:.13em; text-transform:uppercase; margin:0 0 15px 8px; }
        .zd-mega-link { display:flex; align-items:center; gap:12px; padding:11px 8px; color:#080d36; text-decoration:none; border-radius:10px; transition:background .18s; }
        .zd-mega-link:hover,.zd-mega-more a:hover { background:#edf2ff; color:#315aff; }
        .zd-mega-icon { width:37px;height:37px;flex:0 0 37px;display:grid;place-items:center;border-radius:10px;background:#edf2ff;color:#315aff;font-size:21px; }
        .zd-mega-link:nth-of-type(2) .zd-mega-icon {background:#f2eaff;color:#9851d5;}
        .zd-mega-link:nth-of-type(3) .zd-mega-icon {background:#fff0eb;color:#df7257;}
        .zd-mega-link:nth-of-type(4) .zd-mega-icon {background:#e8edff;color:#3026c8;}
        .zd-mega-link strong,.zd-mega-link small {display:block;}
        .zd-mega-link strong {font-size:15px; font-weight:650;}
        .zd-mega-link small {font-size:12px;color:#69758b;margin-top:4px;line-height:1.4;}
        .zd-mega-arrow {margin-left:auto;opacity:0;transform:translateX(-4px);transition:opacity .18s,transform .18s;}
        .zd-mega-link:hover .zd-mega-arrow,.zd-mega-link:focus-visible .zd-mega-arrow {opacity:1;transform:translateX(0);}
        .zd-mega-more a {display:flex;justify-content:space-between;gap:8px;padding:11px 8px;border-radius:8px;color:#080d36;text-decoration:none;font-size:14px;}
        .zd-mega-more a span {color:#315aff;}
        .zd-mega-mobile .zd-mega-panel {position:static;width:100%;display:block;box-shadow:none;border-radius:12px;margin-bottom:8px;}
        .zd-mega-mobile .zd-mega-more {border-left:0;border-top:1px solid #e2e6ef;}
        .zd-mega-mobile .zd-mega-main,.zd-mega-mobile .zd-mega-more {padding:12px;}
        .zd-mega-mobile .zd-mega-trigger {justify-content:space-between;}
        .zl-mobile-menu {max-height:calc(100dvh - 100px);overflow-y:auto;}
        @media(max-width:1100px) and (min-width:931px) { .zd-mega {gap:12px;} .zl-nav {gap:14px;padding:0 16px;} .zl-brand {min-width:180px;} .zl-nav-cta {padding:0 18px;} }
        @media(prefers-reduced-motion:reduce) { .zd-mega-panel {animation:none;} .zd-mega-trigger::after,.zd-mega-trigger svg,.zd-mega-arrow {transition:none;} }
        /* Large, diagonally staggered product previews. */
        .zl-hero-visual {
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
        .zl-hero-visual .zl-hero-doc-gallery {
          width: 88%;
          min-height: 0;
          margin: 66px 3% 22px 9%;
          padding: 38px 10px;
          background: transparent;
          border-radius: 0;
          overflow: visible;
        }
        .zl-hero-doc-gallery::before { display: none; }
        .zl-hero-doc-gallery figure { width: 45%; }
        .zl-hero-visual .zl-float-badge { z-index: 6; }
        .zl-doc-stage.zl-workflow-dashboard {
          display: block;
          min-width: 0;
          min-height: 0;
          padding: clamp(18px, 3vw, 36px);
          background: #dce6ff;
        }
        .zl-workflow-dashboard .zl-hero-screen-pair {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          width: 100%;
        }
        .zl-hero-screen-pair .zl-product-window {
          position: relative;
          inset: auto;
          width: 83%;
          min-width: 0;
          border-radius: 15px;
          animation: none;
          box-shadow: 0 18px 45px rgba(24,36,85,.23);
        }
        .zl-hero-screen-pair .zl-product-window:nth-child(2) {
          align-self: flex-end;
          margin-top: -18px;
          z-index: 3;
        }
        .zl-hero-screen-pair .zl-window-bar { height: 30px; padding: 0 10px; gap: 5px; }
        .zl-hero-screen-pair .zl-window-url { margin-left: 5px; min-width: 0; white-space: nowrap; overflow: hidden; }
        .zl-hero-screen-pair img { display: block; width: 100%; height: auto; background: #fff; }
        .zl-hero-visual .zl-float-badge { left: 14%; top: 32px; }
        @media (max-width: 930px) {
          .zl-hero-visual .zl-hero-doc-gallery { width: 90%; margin: 70px 5% 24px; }
          .zl-hero-visual .zl-float-badge { left: 5%; }
          .zl-hero-screen-pair .zl-product-window { max-width: 620px; }
        }
        @media (max-width: 620px) {
          .zl-hero-visual { min-height: 0; }
          .zl-hero-visual .zl-hero-doc-gallery { padding: 24px 6px; margin: 66px 5% 15px; }
          .zl-hero-screen-pair .zl-product-window { width: 94%; }
          .zl-hero-screen-pair .zl-product-window:nth-child(2) { margin-top: 12px; }
        }
        /* Smart Prelim Import — public, illustrative AI extraction showcase. */
        .zd-ai-feature {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          background:
            radial-gradient(ellipse at 88% 16%, rgba(210,225,255,.72), transparent 46%),
            radial-gradient(ellipse at 10% 100%, rgba(233,226,255,.48), transparent 44%),
            #f7f9ff;
          padding-block: clamp(64px, 7vw, 106px);
          scroll-margin-top: 110px;
        }
        .zd-ai-feature .zd-ai-grid {
          display: grid;
          grid-template-columns: minmax(0, .92fr) minmax(0, 1.08fr);
          gap: clamp(32px, 5vw, 78px);
          align-items: center;
        }
        .zd-ai-copy { min-width: 0; }
        .zd-ai-feature .zd-ai-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          color: #3730a3;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: .10em;
          text-transform: uppercase;
          margin-bottom: 22px;
        }
        .zd-ai-icon-box {
          display: inline-grid;
          place-items: center;
          width: 48px;
          height: 48px;
          flex: 0 0 48px;
          background: #fff;
          border: 1px solid #e0e4ff;
          border-radius: 15px;
          box-shadow: 0 8px 24px rgba(68,56,180,.10);
        }
        .zd-ai-sparkle {
          display: inline-block;
          position: relative;
          width: 30px;
          height: 30px;
          flex: 0 0 30px;
        }
        .zd-ai-sparkle::before,
        .zd-ai-sparkle::after {
          position: absolute;
          content: "";
          clip-path: polygon(50% 0%, 65% 35%, 100% 50%, 65% 65%, 50% 100%, 35% 65%, 0% 50%, 35% 35%);
          background: linear-gradient(145deg, #30b5f4 5%, #3959f8 44%, #9248f9 78%, #e879f9);
        }
        .zd-ai-sparkle::before { width: 23px; height: 23px; left: 0; bottom: 0; }
        .zd-ai-sparkle::after { width: 12px; height: 12px; top: 0; right: 0; }
        .zd-ai-feature .zd-ai-heading {
          font-size: clamp(36px, 4vw, 56px);
          line-height: 1.08;
          letter-spacing: -.045em;
          margin: 0 0 22px;
          color: #0c123b;
        }
        .zd-ai-heading span {
          display: block;
          color: #3d37c5;
          margin-top: 7px;
        }
        .zd-ai-feature .zd-ai-lead {
          color: #515e76;
          font-size: 16px;
          line-height: 1.75;
          margin: 0 0 25px;
          max-width: 535px;
        }
        .zd-ai-feature .zd-ai-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 18px;
          min-height: 52px;
          padding: 14px 25px;
          border-radius: 999px;
          background: #302dfb;
          color: #fff;
          font-size: 15px;
          font-weight: 750;
          text-decoration: none;
          box-shadow: 0 10px 24px rgba(48,45,251,.20);
          transition: background .18s ease, transform .18s ease;
        }
        .zd-ai-feature .zd-ai-button:hover { background: #2421d5; transform: translateY(-2px); }
        .zd-ai-feature .zd-ai-button:focus-visible {
          outline: 3px solid #625cfe; outline-offset: 4px;
        }
        .zd-ai-feature .zd-ai-availability {
          margin: 19px 0 0;
          font-size: 13px;
          line-height: 1.6;
          color: #596780;
        }
        .zd-ai-preview {
          min-width: 0;
          position: relative;
          margin: 0;
          padding: clamp(20px, 3vw, 36px);
          border: 1px solid #d9e2fb;
          border-radius: 28px;
          background:
            radial-gradient(circle at 92% 4%, rgba(255,255,255,.85), transparent 44%),
            linear-gradient(140deg, #e3edff, #e7e5ff 63%, #f0eaff);
          box-shadow: 0 24px 56px rgba(50,67,135,.12);
        }
        .zd-ai-preview-header {
          display: flex;
          gap: 10px;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }
        .zd-ai-preview-header strong { color: #141c40; font-size: 15px; font-weight: 750; }
        .zd-ai-preview-header span {
          font-size: 11px;
          font-weight: 650;
          color: #525e79;
        }
        .zd-ai-file, .zd-ai-results {
          background: #fff;
          border: 1px solid #dce3f0;
          border-radius: 16px;
          box-shadow: 0 12px 24px rgba(37,48,103,.08);
        }
        .zd-ai-file {
          padding: 14px 17px;
          display: flex;
          align-items: center;
          gap: 15px;
        }
        .zd-ai-file-icon {
          width: 48px;
          height: 58px;
          flex: 0 0 48px;
          display: grid;
          place-items: end center;
          position: relative;
          border: 1px solid #d8e1ff;
          border-radius: 8px;
          background: linear-gradient(180deg, #f6f8ff, #e8eeff);
          padding: 9px 0;
          color: #4338ca;
          font-size: 11px;
          font-weight: 850;
        }
        .zd-ai-file-icon::before {
          content: "";
          position: absolute;
          top: 12px; left: 12px; right: 12px;
          height: 3px;
          border-radius: 2px;
          background: #9aa9dd;
          box-shadow: 0 7px 0 #c0c9e8, 0 14px 0 #c0c9e8;
        }
        .zd-ai-file-copy { min-width: 0; }
        .zd-ai-file-copy strong, .zd-ai-file-copy small { display: block; overflow-wrap: anywhere; }
        .zd-ai-file-copy strong { color: #17213d; font-size: 14px; line-height: 1.4; }
        .zd-ai-file-copy small { color: #68748a; font-size: 12px; margin-top: 5px; }
        .zd-ai-connector {
          min-height: 66px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }
        .zd-ai-connector::before {
          content: "";
          position: absolute;
          width: 2px;
          height: 100%;
          left: 50%;
          background: #aaa9e9;
        }
        .zd-ai-connector-label {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          z-index: 1;
          padding: 8px 14px;
          border-radius: 999px;
          background: #fff;
          border: 1px solid #d9ddfb;
          font-size: 12px;
          font-weight: 750;
          color: #3933a6;
          box-shadow: 0 4px 12px rgba(58,55,163,.09);
        }
        .zd-ai-connector-label .zd-ai-sparkle { width: 20px; height: 20px; flex-basis: 20px; }
        .zd-ai-connector-label .zd-ai-sparkle::before { width: 16px; height: 16px; }
        .zd-ai-connector-label .zd-ai-sparkle::after { width: 8px; height: 8px; }
        .zd-ai-results { padding: 18px; }
        .zd-ai-results-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 14px;
        }
        .zd-ai-results-heading strong { color: #17213d; font-weight: 750; font-size: 14px; }
        .zd-ai-review-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #f0edff;
          color: #5146a5;
          border-radius: 999px;
          padding: 5px 9px;
          font-size: 10px;
          font-weight: 750;
        }
        .zd-ai-review-status::before {
          content: "";
          width: 6px;
          height: 6px;
          background: #7761d9;
          border-radius: 50%;
        }
        .zd-ai-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          margin: 0;
          gap: 9px;
        }
        .zd-ai-field {
          min-width: 0;
          border: 1px solid #e1e7f2;
          background: #f8faff;
          border-radius: 9px;
          padding: 10px 11px;
        }
        .zd-ai-field dt { font-size: 10px; color: #66738a; font-weight: 650; margin-bottom: 5px; }
        .zd-ai-field dd {
          margin: 0;
          overflow-wrap: anywhere;
          font-size: 12px;
          font-weight: 700;
          color: #17213d;
          line-height: 1.4;
        }
        .zd-ai-feature .zd-ai-review-note {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          color: #47546f;
          font-size: 11px;
          line-height: 1.6;
          margin: 14px 0 0;
        }
        .zd-ai-review-note::before {
          content: "i";
          display: inline-grid;
          place-items: center;
          flex: 0 0 16px;
          height: 16px;
          border: 1px solid #939ed2;
          color: #4f56a5;
          border-radius: 50%;
          font-size: 11px;
          font-weight: 800;
        }
        @media (max-width: 870px) {
          .zd-ai-feature .zd-ai-grid { grid-template-columns: minmax(0, 1fr); gap: 34px; }
          .zd-ai-feature .zd-ai-heading { max-width: 680px; }
          .zd-ai-preview { width: 100%; max-width: 680px; }
        }
        @media (max-width: 460px) {
          .zd-ai-feature .zd-ai-heading { font-size: clamp(30px, 8.4vw, 38px); }
          .zd-ai-feature .zd-ai-button { width: 100%; padding-inline: 16px; gap: 10px; font-size: 14px; }
          .zd-ai-preview { padding: 14px; border-radius: 20px; }
          .zd-ai-results { padding: 12px; }
          .zd-ai-file { padding: 12px; gap: 10px; }
          .zd-ai-field { padding: 8px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .zd-ai-feature .zd-ai-button { transition: none; }
          .zd-ai-feature .zd-ai-button:hover { transform: none; }
        }
`}</style>

      <Header onLaunch={onLaunch} onHome={() => onLegal("/")} onPricing={() => onLegal("/pricing")} onDemo={() => onLegal("/demo")} />

      <main>
        <section className="zl-hero">
          <div className="zl-shell">
            <div className="zl-hero-frame">
              <div className="zl-hero-copy">
                <p className="zl-kicker">Private lending document automation</p>
                <h1>Loan document software for private lenders.</h1>
                <p className="zl-hero-sub">
                  Automate hard money and private lending document preparation from one loan record. Generate state-specific closing package drafts, review AI-extracted preliminary title report details, and explore document pricing.
                </p>
                <div className="zl-hero-actions">
                  <button className="zl-btn zl-btn-primary" onClick={onLaunch}>Start a loan</button>
                  <button className="zl-btn zl-btn-outline" onClick={() => scrollTo("platform")}>Explore the platform</button>
                </div>
                <div className="zl-hero-checks">
                  <span>Florida, California &amp; Tennessee</span>
                  <span>Texas &amp; Georgia</span>
                  <span>Reusable loan records</span>
                  <span>AI prelim extraction</span>
                </div>
              </div>

              <div className="zl-hero-visual" aria-label="Examples of ZapDocs loan documents">
                <div className="zl-float-badge">Document package preview</div>
                <div className="zl-doc-stage zap-document-gallery zl-hero-doc-gallery">
                  {[
                    [notePreview, "Secured Note"],
                    [mortgagePreview, "Florida Mortgage"],
                    [deedPreview, "California Deed of Trust"],
                  ].map(([src, label]) => (
                    <figure key={label}>
                      <img src={src} alt={`Example ${label}`} loading="eager" />
                    </figure>
                  ))}
                </div>


              </div>
            </div>
          </div>
        </section>

        <ZapImpactStats />


        <section className="zl-section zl-section-soft zd-ai-feature" id="ai-prelim" aria-labelledby="zd-ai-title">
          <div className="zl-section-inner zd-ai-grid">
            <div className="zd-ai-copy">
              <div className="zd-ai-eyebrow">
                <span className="zd-ai-icon-box" aria-hidden="true"><span className="zd-ai-sparkle" /></span>
                Smart Prelim Import
              </div>
              <h2 className="zd-ai-heading" id="zd-ai-title">
                Upload a preliminary title report. <span>Start with AI-extracted property details.</span>
              </h2>
              <p className="zd-ai-lead">
                Review suggested address, APN, county and title order details from a supported PDF, then import selected fields into a loan draft. Confirm the information against the source report before generating documents.
              </p>
              <a className="zd-ai-button" href="/ai-preliminary-title-report-extraction">
                Explore AI prelim extraction <span aria-hidden="true">→</span>
              </a>
              <p className="zd-ai-availability">Available for supported California, Florida and Tennessee loan drafts when enabled.</p>
            </div>
            <figure className="zd-ai-preview">
              <figcaption className="zd-ai-preview-header">
                <strong>Smart Prelim Import</strong>
                <span>Illustrative preview</span>
              </figcaption>
              <div className="zd-ai-file">
                <span className="zd-ai-file-icon" aria-hidden="true">PDF</span>
                <div className="zd-ai-file-copy">
                  <strong>Preliminary title report</strong>
                  <small>sample-prelim.pdf</small>
                </div>
              </div>
              <div className="zd-ai-connector">
                <span className="zd-ai-connector-label"><span className="zd-ai-sparkle" aria-hidden="true" />AI extraction</span>
              </div>
              <div className="zd-ai-results">
                <div className="zd-ai-results-heading">
                  <strong>Suggested property details</strong>
                  <span className="zd-ai-review-status">Needs review</span>
                </div>
                <dl className="zd-ai-fields">
                  {[
                    ["Property address", "100 Example Avenue"],
                    ["County", "Orange"],
                    ["APN", "000-000-000"],
                    ["Title order", "SAMPLE-001"],
                  ].map(([label, value]) => (
                    <div className="zd-ai-field" key={label}>
                      <dt>{label}</dt><dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="zd-ai-review-note">Confirm suggested values against the source report before importing.</p>
              </div>
            </figure>
          </div>
        </section>

        <ZapPricingComparison onPricing={() => onLegal("/pricing")} onDemo={() => onLegal("/demo")} />

        <section className="zl-connect" id="teams">
          <div className="zl-connect-grid">
            <ZapAnimatedOverview />

            <div className="zl-connect-copy">
              <div className="zl-eyebrow">Built for private lending teams</div>
              <h2>Keep every deal, party, and document connected.</h2>
              <p>
                ZapDocs keeps the information behind a private loan in one structured workspace,
                so your team can move from deal terms to finished documents without rebuilding
                the same file over and over.
              </p>

              <div className="zl-connect-list">
                <div className="zl-connect-item"><span className="zl-connect-check">✓</span><span>Reuse one saved loan record instead of retyping the same terms into every document.</span></div>
                <div className="zl-connect-item"><span className="zl-connect-check">✓</span><span>Choose from state-specific document workflows in Florida, California, Tennessee, Texas and Georgia.</span></div>
                <div className="zl-connect-item"><span className="zl-connect-check">✓</span><span>Generate a complete package or the lender-facing document you need for the transaction.</span></div>
                <div className="zl-connect-item"><span className="zl-connect-check">✓</span><span>Return to a saved deal, update the data, and regenerate documents when terms change.</span></div>
              </div>

              <button className="zl-connect-btn" onClick={() => scrollTo("platform")}>Explore the platform</button>
            </div>
          </div>
        </section>

        <section className="zl-section zl-section-soft" id="platform">
          <div className="zl-section-inner">
            <div className="zl-section-head">
              <div><div className="zl-eyebrow">The ZapDocs platform</div><h2>Document preparation without the repetitive work.</h2></div>
              <p className="zl-section-lead">Keep the data your documents depend on in one place, then generate the right set of files from that same record whenever the deal changes. <a href="/features" style={{color:"inherit",textDecoration:"underline"}}>Explore ZapDocs features.</a></p>
            </div>

            <div className="zl-process" aria-label="How ZapDocs works">
            <ol id="zap-process-track" className={`zl-process-track${processStarted ? " is-playing" : ""}`}>
              <li className="zl-process-step">
                <div className="zl-process-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20H4V4h12v5M10 14l8-8 3 3-8 8-4 1z"/></svg></div>
                <span className="zl-process-number">01</span>
                <h4>Enter the deal</h4>
                <p>Add borrower and lender details, property information, loan terms and payment schedules.</p>
              </li>
              <li className="zl-process-step">
                <div className="zl-process-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v17M5 21h14M4 7h16M6 7l-4 8h8L6 7zm12 0-4 8h8l-4-8z"/></svg></div>
                <span className="zl-process-number">02</span>
                <h4>Match the state</h4>
                <p>Select Florida, California, Tennessee, Texas or Georgia to prepare a state-specific document package.</p>
              </li>
              <li className="zl-process-step">
                <div className="zl-process-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="7" y="3" width="13" height="16" rx="2"/><path d="M4 7v14h12M10 8h7M10 12h7M10 15h4"/></svg></div>
                <span className="zl-process-number">03</span>
                <h4>Generate documents</h4>
                <p>Build the closing package or available individual lender documents from your saved loan data.</p>
              </li>
              <li className="zl-process-step">
                <div className="zl-process-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg></div>
                <span className="zl-process-number">04</span>
                <h4>Download and review</h4>
                <p>Download your files, review them with your closing team and prepare for closing.</p>
              </li>
            </ol>
            </div>
          </div>
        </section>

        <section className="zl-section" id="workflow">
          <div className="zl-section-inner zl-workflow">
            <div>
              <div className="zl-eyebrow">A cleaner workflow</div>
              <h2>From loan terms to closing docs in three steps.</h2>
              <div className="zl-workflow-list">
                <div className="zl-workflow-item"><div className="zl-step">1</div><div><strong>Create the loan record</strong><span>Name the file, choose the state and keep the transaction organized from the start.</span></div></div>
                <div className="zl-workflow-item"><div className="zl-step">2</div><div><strong>Complete the deal fields</strong><span>Add terms, parties, property details, disclosures and the payment schedule in one structured workspace.</span></div></div>
                <div className="zl-workflow-item"><div className="zl-step">3</div><div><strong>Generate the documents</strong><span>Save the current loan data and produce the output package that matches the file.</span></div></div>
              </div>
            </div>

            <div className="zl-doc-stage zl-workflow-dashboard" aria-label="ZapDocs dashboard and loan information previews">
              <div className="zl-hero-screen-pair">
                {[
                  [loanScreen, "Dashboard", "ZapDocs loan dashboard"],
                  [loanScreen2, "Loan information", "ZapDocs loan information editor"],
                ].map(([src, label, alt]) => (
                  <div className="zl-product-window" key={label}>
                    <div className="zl-window-bar">
                      <span className="zl-window-dot" /><span className="zl-window-dot" /><span className="zl-window-dot" />
                      <div className="zl-window-url">{label}</div>
                    </div>
                    <img src={src} alt={alt} loading="lazy" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="zl-section zl-section-dark" id="outputs">
          <div className="zl-section-inner zl-dark-grid">
            <div>
              <div className="zl-eyebrow">Document library</div>
              <h2>One loan record. State-specific closing documents.</h2>
              <p className="zl-section-lead" style={{ marginLeft: 0, marginTop: 22 }}>Prepare state-specific private lending documents from the same transaction data, without starting from scratch for every agreement.</p>
              <div className="zl-dark-list">
                <div className="zl-dark-item"><span className="zl-dark-check">✓</span><span>Florida, California and Tennessee closing packages.</span></div>
                <div className="zl-dark-item"><span className="zl-dark-check">✓</span><span>Texas deed-of-trust and Georgia security-deed document packages.</span></div>
                <div className="zl-dark-item"><span className="zl-dark-check">✓</span><span>Separate servicing agreements and lender disclosures where applicable.</span></div>
              </div>
            </div>
            <div>
              <ZapStateDocumentMap />
              <nav aria-label="State loan document guides" style={{display:"flex",gap:"10px 16px",flexWrap:"wrap",marginTop:16}}>
                <a href="/supported-states" style={{color:"#d9e5ff",textDecoration:"underline"}}>Compare all supported states</a>
                {STATE_GUIDES.map(([href, label]) => <a key={href} href={href} style={{color:"#d9e5ff",textDecoration:"underline"}}>{label}</a>)}
              </nav>
            </div>
          </div>
        </section>

        <section className="zl-final" id="final">
          <div className="zl-final-box">
            <div className="zl-final-shape zl-final-shape-left" aria-hidden="true" />
            <div className="zl-final-shape zl-final-shape-right" aria-hidden="true" />

            <div className="zl-final-content">
              <div className="zl-final-kicker">Ready to simplify your closing workflow?</div>
              <h2>Generate your next loan package with ZapDocs.</h2>
              <p>
                Start with one loan record, keep the deal organized, and generate the documents
                you need without rebuilding the same file from scratch.
              </p>
              <button className="zl-trial-btn" onClick={() => window.location.assign("/signup")}>Create account</button>
              <div className="zl-trial-note">Open the workspace and create your first loan.</div>
            </div>
          </div>
        </section>
      </main>

      <footer className="zl-footer">
        <div className="zl-footer-main">
          <div className="zl-footer-cta">
            <a href="/" aria-label="ZapDocs home"><ZapDocsLogo width={165} height={46} /></a>
            <p className="zl-footer-cta-note">Loan document automation for private lenders.</p>
            <button className="zl-footer-trial" onClick={() => window.location.assign("/signup")}>Create account</button>
            <button className="zl-footer-link zl-footer-open" onClick={onLaunch}>Open ZapDocs <span aria-hidden="true">→</span></button>
          </div>

          <nav className="zl-footer-col" aria-label="Platform">
            <h4>Platform</h4>
            <div className="zl-footer-links">
              <a className="zl-footer-link" href="/platform">Product overview</a>
              <a className="zl-footer-link" href="/features">Features</a>
              <a className="zl-footer-link" href="/loan-workflow">Loan workflow</a>
              <a className="zl-footer-link" href="/document-generation">Document generation</a>
              <a className="zl-footer-link" href="/team-workspace">Team workspace</a>
              <a className="zl-footer-link" href="/ai-preliminary-title-report-extraction">AI prelim extraction</a>
            </div>
          </nav>

          <nav className="zl-footer-col" aria-label="Solutions">
            <h4>Solutions</h4>
            <div className="zl-footer-links">
              <a className="zl-footer-link" href="/private-lenders">Private lenders</a>
              <a className="zl-footer-link" href="/loan-originators">Loan originators</a>
              <a className="zl-footer-link" href="/servicing-teams">Servicing teams</a>
              <a className="zl-footer-link" href="/broker-workflows">Broker workflows</a>
            </div>
          </nav>

          <nav className="zl-footer-col" aria-label="Resources">
            <h4>Resources</h4>
            <div className="zl-footer-links">
              <a className="zl-footer-link" href="/how-it-works">How it works</a>
              <a className="zl-footer-link" href="/document-outputs">Document outputs</a>
              <a className="zl-footer-link" href="/sample-documents">Sample document library</a>
              <a className="zl-footer-link" href="/product-guide">Product guide</a>
              <a className="zl-footer-link" href="/getting-started">Getting started</a>
            </div>
          </nav>

          <nav className="zl-footer-col" aria-label="Company and support">
            <h4>Company &amp; support</h4>
            <div className="zl-footer-links">
              <a className="zl-footer-link" href="/about">About ZapDocs</a>
              <a className="zl-footer-link" href="/contact">Contact</a>
              <a className="zl-footer-link" href="/security">Security</a>
              <a className="zl-footer-link" href="/updates">Updates</a>
              <a className="zl-footer-link" href="/help-center">Help center</a>
              <a className="zl-footer-link" href="/contact-support">Contact support</a>
            </div>
          </nav>
        </div>

        <div className="zl-footer-directory">
          <nav className="zl-footer-directory-row" aria-label="Loan software guides">
            <h4>Loan software</h4>
            <div className="zl-footer-inline-links">
              <a className="zl-footer-link" href="/loan-document-software">Automated loan documents</a>
              <a className="zl-footer-link" href="/hard-money-loan-document-software">Hard money loan software</a>
              <a className="zl-footer-link" href="/private-lending-software">Private lending software</a>
              <a className="zl-footer-link" href="/commercial-loan-document-software">Commercial loan document software</a>
            </div>
          </nav>
          <nav className="zl-footer-directory-row" aria-label="State loan document guides">
            <h4>State guides</h4>
            <div className="zl-footer-inline-links">
              <a className="zl-footer-link" href="/supported-states">All supported states</a>
              {STATE_GUIDES.map(([href,label]) => <a key={href} className="zl-footer-link" href={href}>{label}</a>)}
            </div>
          </nav>
          <nav className="zl-footer-directory-row" aria-label="Software comparisons">
            <h4>Comparisons</h4>
            <div className="zl-footer-inline-links">
              <a className="zl-footer-link" href="/loan-document-software-comparison">Compare loan software</a>
              <a className="zl-footer-link" href="/lightning-docs-alternative">Lightning Docs alternative</a>
              <a className="zl-footer-link" href="/godocs-alternative">GoDocs alternative</a>
              <a className="zl-footer-link" href="/the-mortgage-office-alternative">The Mortgage Office alternative</a>
              <a className="zl-footer-link" href="/automate-loan-docs-alternative">Automate Loan Docs alternative</a>
              <a className="zl-footer-link" href="/docmagic-alternative">DocMagic alternative</a>
            </div>
          </nav>
        </div>

        <div className="zl-footer-bottom">
          <div className="zl-footer-bottom-inner">
            <div className="zl-footer-legal">
              <span>© 2026 ZapDocs. All rights reserved.</span>
              <span>·</span>
              <button type="button" onClick={() => onLegal("/terms")}>Terms</button>
              <span>·</span>
              <button type="button" onClick={() => onLegal("/privacy")}>Privacy Policy</button>
              <span>·</span>
              <button type="button" onClick={() => onLegal("/accessibility")}>Accessibility</button>
            </div>

            <div className="zl-footer-socials" aria-label="Social links">
              <button className="zl-social" type="button" aria-label="LinkedIn">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M6.5 8.2H3.3V21h3.2V8.2ZM4.9 3A1.9 1.9 0 1 0 5 6.8 1.9 1.9 0 0 0 4.9 3ZM21 13.7c0-3.9-2.1-5.8-4.9-5.8-2.3 0-3.3 1.2-3.9 2.1V8.2H9V21h3.2v-6.3c0-1.7.3-3.3 2.4-3.3 2 0 2.1 1.9 2.1 3.4V21H20l1-7.3Z"/>
                </svg>
              </button>
              <button className="zl-social" type="button" aria-label="X">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M4 4l16 16M20 4L4 20"/>
                </svg>
              </button>
              <button className="zl-social" type="button" aria-label="Instagram">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="3.5" y="3.5" width="17" height="17" rx="5"/>
                  <circle cx="12" cy="12" r="4"/>
                  <circle cx="17.5" cy="6.7" r="1" fill="currentColor" stroke="none"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ZapDocsAuth() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    setErrorMessage("");
    try {
      if (!supabase) throw new Error("Supabase is not configured.");
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + "/app",
        });
        if (error) throw error;
        setMessage("If this email has an account, a password-reset link has been sent.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password, options:{emailRedirectTo: window.location.origin + "/app",data:{zapdocs_onboarding_requested:true}} });
        if (error) throw error;
        if (!data.session) setMessage("Check your email for the confirmation link, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      setErrorMessage(err.message || "Authentication failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f6f8fc", padding: 24, fontFamily: "Inter, system-ui, sans-serif" }}>
      <form onSubmit={submit} style={{ width: "100%", maxWidth: 410, background: "white", borderRadius: 18, padding: 32, boxShadow: "0 20px 65px rgba(8,13,54,.10)" }}>
        <h1 style={{ margin: "0 0 12px" }}><ZapDocsLogo width={190} height={56} /></h1>
        <p style={{ color: "#59627a", margin: "0 0 28px" }}>{mode === "signup" ? "Create your account" : mode === "reset" ? "Reset your password" : "Sign in to your private loan workspace"}</p>
        <label htmlFor="zd-email" style={{ display: "block", marginBottom: 7 }}>Email</label>
        <input id="zd-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} style={{ width: "100%", padding: 12, boxSizing: "border-box", marginBottom: 17, border: "1px solid #cdd4e1", borderRadius: 9 }} />
        {mode !== "reset" && <>
          <label htmlFor="zd-password" style={{ display: "block", marginBottom: 7 }}>Password</label>
          <input id="zd-password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={6} required value={password} onChange={e => setPassword(e.target.value)} style={{ width: "100%", padding: 12, boxSizing: "border-box", marginBottom: 17, border: "1px solid #cdd4e1", borderRadius: 9 }} />
        </>}
        {errorMessage && <p role="alert" style={{ color: "#b42318" }}>{errorMessage}</p>}
        {message && <p role="status" style={{ color: "#176b50" }}>{message}</p>}
        <button type="submit" disabled={pending} style={{ width: "100%", padding: 14, background: "#302dfb", border: 0, borderRadius: 9, color: "#fff", fontWeight: 800, cursor: "pointer" }}>{pending ? "Please wait…" : mode === "signup" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in"}</button>
        <div style={{ display: "flex", gap: 14, marginTop: 20, flexWrap: "wrap" }}>
          <button type="button" onClick={() => { if (mode === "signup") { setMode("login"); setErrorMessage(""); setMessage(""); } else window.location.assign("/signup"); }} style={{ border: 0, background: "none", color: "#2623d6", cursor: "pointer" }}>{mode === "signup" ? "Already have an account? Sign in" : "Create an account"}</button>
          {mode !== "login" ? <button type="button" onClick={() => {setMode("login"); setMessage(""); setErrorMessage("");}} style={{ border: 0, background: "none", color: "#2623d6", cursor: "pointer" }}>Back to sign in</button> : <button type="button" onClick={() => {setMode("reset"); setMessage(""); setErrorMessage("");}} style={{ border: 0, background: "none", color: "#2623d6", cursor: "pointer" }}>Forgot password?</button>}
        </div>
      </form>
    </div>
  );
}

// Public comparison pages use the same pathname-based navigation as the rest of ZapDocs.
const COMPARISON_ROUTES = Object.freeze({
  "/lightning-docs-alternative": LightningDocsAlternative,
  "/godocs-alternative": GoDocsAlternative,
  "/the-mortgage-office-alternative": TheMortgageOfficeAlternative,
  "/loan-document-software-comparison": LoanSoftwareComparison,
});

function screenFromLocation() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (["/free-trial", "/signup", "/beta", "/demo", "/pricing"].includes(path)) return path;
  if (path === "/app") return "app";
  if (Object.prototype.hasOwnProperty.call(COMPARISON_ROUTES, path)) return path;
  return resourceRoute() || seoRoute() || siteRoute() || legalRoute() || (path === "/" ? "landing" : "not-found");
}

function BillingWorkspaceGate({ user, onHome, onSignOut }) {
  const [access, setAccess] = useState(null);
  // This flag tracks UI onboarding only; the backend must always verify billing.
  const [finishedOnboarding, setFinishedOnboarding] = useState(() => onboardingComplete(user));
  const complete = finishedOnboarding;
  const requested = user?.user_metadata?.zapdocs_onboarding_requested === true || companyOnboardingComplete(user);
  const [startedOnboarding, setStartedOnboarding] = useState(() => requested);
  useEffect(() => {
    if (!complete && (requested || (access && !access.allowed))) setStartedOnboarding(true);
  }, [complete, requested, access?.allowed]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const pendingAccess = useRef(null);
  const accessRequest = useRef(0);
  const checkAccess = useCallback(async () => {
    const request = ++accessRequest.current;
    setLoading(true); setError("");
    try {
      if (!pendingAccess.current) {
        const task = apiJson("/api/billing/access");
        pendingAccess.current = task;
        const release = () => { if (pendingAccess.current === task) pendingAccess.current = null; };
        task.then(release, release);
      }
      const data = await pendingAccess.current;
      if (request !== accessRequest.current) return;
      if (!data || typeof data.allowed !== "boolean") throw new Error("Unable to verify billing access. Confirm the updated backend is running.");
      setAccess(data);
    } catch (err) {
      if (request !== accessRequest.current) return;
      setAccess(null);
      setError(err.message || "Unable to verify workspace access.");
    } finally { if (request === accessRequest.current) setLoading(false); }
  }, []);

  useEffect(() => {
    checkAccess();
    return () => { ++accessRequest.current; };
  }, [checkAccess]);

  const updateAccess = useCallback(next => {
    if (!next || typeof next.allowed !== "boolean") return;
    ++accessRequest.current;
    setAccess(next);
    setLoading(false);
  }, []);

  // Active accounts created before onboarding was introduced are grandfathered.
  // New self-service accounts and existing locked accounts finish company setup
  // before choosing their plan. No metadata value grants workspace access.
  const needsOnboarding = !complete && (startedOnboarding || requested || (access && !access.allowed));
  if (loading && !access) return <DashboardLoader message="Verifying workspace access…" />;
  if (!loading && access && needsOnboarding) {
    return <Onboarding user={user} supabase={supabase} apiJson={apiJson}
      access={access} onAccessChange={updateAccess}
      onComplete={()=>setFinishedOnboarding(true)} onHome={onHome} onSignOut={onSignOut} />;
  }
  if (access?.allowed && !needsOnboarding) {
    return <LoanWorkspace user={user} onHome={onHome} onSignOut={onSignOut} workspaceAccess={access} onAccessChange={updateAccess} />;
  }

  return (
    <div style={{minHeight:"100vh",background:"#f5f7fb",fontFamily:"Inter,system-ui,Arial,sans-serif",color:"#15213b"}}>
      <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",padding:"15px 28px",background:"#fff",borderBottom:"1px solid #e0e6ef"}}>
        <ZapDocsLogo width={156} height={44}/>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <button type="button" onClick={onHome} style={{background:"white",border:"1px solid #d1d9e6",borderRadius:8,padding:"9px 13px",cursor:"pointer",color:"#33415e"}}>Home</button>
          <button type="button" onClick={onSignOut} style={{background:"white",border:"1px solid #d1d9e6",borderRadius:8,padding:"9px 13px",cursor:"pointer",color:"#33415e"}}>Sign out</button>
        </div>
      </header>
      <main style={{width:"min(900px,calc(100% - 32px))",margin:"32px auto"}}>
        <section style={{background:"linear-gradient(125deg,#111638,#263584)",color:"#fff",borderRadius:18,padding:"28px 30px",marginBottom:20}}>
          <h1 style={{fontSize:"clamp(25px,4vw,35px)",lineHeight:1.12,letterSpacing:"-.045em",margin:"0 0 11px"}}>Your ZapDocs workspace</h1>
          <p style={{fontSize:14,lineHeight:1.6,color:"#dae2ff",margin:0}}>{loading ? "Checking your access…" : "Choose a one-time package or paid monthly plan, or have ZapDocs approve your account for the free, invite-only Beta plan."}</p>
          <p style={{fontSize:12,color:"#c7d2fb",margin:"14px 0 0",overflowWrap:"anywhere"}}>Signed in as {user.email || "your account"}</p>
        </section>
        <section style={{background:"white",border:"1px solid #e0e6ef",borderRadius:15,padding:"clamp(16px,3vw,28px)"}}>
          {loading ? <p role="status">Checking your subscription…</p> : <>
            {error && <p role="alert" style={{background:"#fff1f2",padding:12,borderRadius:8,color:"#a51d35"}}>{error}</p>}
            <BillingSettings apiJson={apiJson} onAccessChange={updateAccess} />
            <button type="button" onClick={checkAccess} style={{background:"white",border:"1px solid #d1d9e6",borderRadius:8,padding:"10px 14px",marginTop:15,color:"#4236d8",cursor:"pointer"}}>Recheck workspace access</button>
          </>}
        </section>
      </main>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState(screenFromLocation);
  const [session, setSession] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [setupError, setSetupError] = useState("");

  // These routes are intentionally not search landing pages. This is a
  // client-side indexing directive, not a replacement for authentication.
  const noIndexTitle = {
    app: "ZapDocs Workspace",
    "/signup": "Create a ZapDocs Account",
    "/beta": "ZapDocs Beta Access",
    "not-found": "Page Not Found | ZapDocs",
  }[screen];
  useSiteSeo({
    enabled: Boolean(noIndexTitle),
    title: noIndexTitle || "ZapDocs",
    description: screen === "not-found"
      ? "The requested ZapDocs page could not be found."
      : "Access your ZapDocs account or private loan document workspace.",
    robots: "noindex, follow",
    canonical: null,
  });

  useEffect(() => {
    if (!supabase) {
      setSetupError(supabaseConfigError || "Supabase could not be initialized. Check your frontend .env file and restart Vite.");
      setCheckingAuth(false);
      return;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) setSetupError(error.message);
      setSession(data?.session ?? null);
      setCheckingAuth(false);
    }).catch(err => {
      if (mounted) { setSetupError(err.message); setCheckingAuth(false); }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const syncLocation = () => setScreen(screenFromLocation());
    window.addEventListener("hashchange", syncLocation);
    window.addEventListener("popstate", syncLocation);
    return () => {
      window.removeEventListener("hashchange", syncLocation);
      window.removeEventListener("popstate", syncLocation);
    };
  }, []);

  const openApp = () => {
    window.history.pushState({}, "", "/app");
    setScreen("app");
  };
  const goHome = () => {
    window.history.pushState({}, "", "/");
    setScreen("landing");
  };

  const navigateLegal = (path) => {
    window.history.pushState({}, "", path);
    setScreen(screenFromLocation());
    window.scrollTo(0, 0);
  };
  if (["/free-trial", "/signup", "/beta"].includes(screen)) return <FreeTrial supabase={supabase} beta={screen === "/beta"} />;
  if (screen === "/demo") return <><Header onLaunch={openApp} onHome={goHome} onPricing={()=>navigateLegal("/pricing")} onDemo={()=>navigateLegal("/demo")} /><Demo onHome={goHome} onLaunch={openApp} onPricing={()=>navigateLegal("/pricing")}/></>;
  if (screen === "/pricing") return <><Header onLaunch={openApp} onHome={goHome} onPricing={()=>navigateLegal("/pricing")} onDemo={()=>navigateLegal("/demo")} /><Pricing onHome={goHome} onLaunch={openApp}/></>;
  if (["/terms", "/privacy", "/accessibility"].includes(screen)) return <ZapDocsLegal path={screen} onNavigate={navigateLegal} />;
  const Comparison = COMPARISON_ROUTES[screen];
  if (Comparison) {
    return (
      <>
        <Header
          onLaunch={openApp}
          onHome={goHome}
          onPricing={() => navigateLegal("/pricing")}
          onDemo={() => navigateLegal("/demo")}
        />
        <Comparison contactHref="/demo" pricingHref="/pricing" />
      </>
    );
  }
  if (resourceRoute() === screen) {
    return (
      <>
        <Header onLaunch={openApp} onHome={goHome} onPricing={() => navigateLegal("/pricing")} onDemo={() => navigateLegal("/demo")} />
        <PublicResources path={screen} />
      </>
    );
  }
  if (seoRoute() === screen) {
    return (
      <>
        <Header
          onLaunch={openApp}
          onHome={goHome}
          onPricing={() => navigateLegal("/pricing")}
          onDemo={() => navigateLegal("/demo")}
        />
        <LoanSeoPage path={screen} />
      </>
    );
  }
  if (screen !== "app" && screen !== "landing" && siteRoute() === screen) return <SitePages path={screen} />;
  if (screen === "not-found") return (
    <>
      <Header onLaunch={openApp} onHome={goHome} onPricing={() => navigateLegal("/pricing")} onDemo={() => navigateLegal("/demo")} />
      <main style={{ maxWidth: 680, margin: "0 auto", padding: "150px 24px 80px", fontFamily: "Inter, system-ui, sans-serif", color: "#080d36" }}>
        <h1>Page not found</h1>
        <p>We couldn't find that ZapDocs page. You can return home or browse our loan document software.</p>
        <p><a href="/">Return to homepage</a> · <a href="/loan-document-software">Loan document software</a></p>
      </main>
    </>
  );
  if (screen !== "app") return <ZapDocsLanding onLaunch={openApp} onLegal={navigateLegal} />;

  if (setupError) return <div role="alert" style={{ padding: 32, fontFamily: "system-ui", color: "#b42318" }}><h2>ZapDocs configuration error</h2><p>{setupError}</p><button onClick={goHome}>Back home</button></div>;
  if (checkingAuth) return <DashboardLoader message="Checking your ZapDocs session…" />;
  if (!session) return <ZapDocsAuth />;

  return (
    <div>
      <BillingWorkspaceGate key={session.user.id} user={session.user} onHome={goHome} onSignOut={async()=>{await supabase.auth.signOut();}} />
    </div>
  );
}
