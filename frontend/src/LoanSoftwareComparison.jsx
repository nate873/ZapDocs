
import React from "react";
import ComparisonPage from "./ComparisonPage";

const PAGE = {
  path: "/loan-document-software-comparison",

  breadcrumb: "Loan Document Software Comparison",

  title:
    "Loan Document Software Comparison for Private Lenders | ZapDocs",

  description:
    "Compare ZapDocs, Lightning Docs, GoDocs and The Mortgage Office. Explore loan document automation, commercial lending documentation and private lending software solutions.",

  heading: "Compare Loan Document Software for Private Lenders",

  intro:
    "Explore the differences between ZapDocs, Lightning Docs, GoDocs and The Mortgage Office. Compare document preparation, commercial lending capabilities and loan servicing functionality to determine which software fits your business.",

  fit: [
    {
      name: "ZapDocs",
      text: "Focused private real estate loan document preparation.",
    },
    {
      name: "Lightning Docs",
      text: "Business-purpose loan document automation.",
    },
    {
      name: "GoDocs",
      text: "Commercial and SBA loan documentation.",
    },
    {
      name: "The Mortgage Office",
      text: "Loan origination, servicing and portfolio management.",
    },
  ],

  summaryTitle: "What Is the Right Loan Document Software for Private Lenders?",

  summary:
    "Private lenders should evaluate loan document software based on available state-specific documents, supported loan structures, ease of use, pricing, integrations and professional review requirements. ZapDocs, Lightning Docs, GoDocs and The Mortgage Office address different lending workflows, so choosing the right platform depends on the needs of your business.",

  tableTitle: "Private Lending Software Comparison",

  columns: [
    "ZapDocs",
    "Lightning Docs",
    "GoDocs",
    "The Mortgage Office",
  ],

  rows: [
    [
      "Primary Focus",
      "Private loan documents",
      "Business-purpose loan documents",
      "Commercial and SBA documents",
      "Loan lifecycle management",
    ],
    [
      "Private Lender Audience",
      "Yes",
      "Yes",
      "Yes",
      "Yes",
    ],
    [
      "Commercial Lending",
      "Confirm available packages",
      "Supports commercial documentation",
      "Commercial lending focus",
      "Supports broader lending workflows",
    ],
    [
      "State Coverage",
      "Initial CA and FL focus; verify current coverage",
      "Advertises 50-state coverage",
      "Advertises nationwide coverage",
      "Confirm by product and jurisdiction",
    ],
    [
      "Loan Servicing",
      "No",
      "Not its core product",
      "Not its core product",
      "Yes",
    ],
    [
      "Investor Accounting",
      "No",
      "Not its core product",
      "Not its core product",
      "Yes",
    ],
    [
      "Pricing",
      "Current plans and beta terms",
      "Request current pricing",
      "Request current pricing",
      "Request module pricing",
    ],
  ],

  cardsTitle: "How to Choose Loan Document Automation Software",

  cards: [
    {
      title: "Evaluate Document Availability",
      text: "Confirm that the platform offers the documents, state coverage and transaction types required by your lending business.",
    },
    {
      title: "Compare the Total Cost",
      text: "Review subscriptions, per-loan charges, onboarding, integrations and additional professional review fees.",
    },
    {
      title: "Evaluate Your Workflow",
      text: "Determine whether you need standalone loan document preparation, a comprehensive loan origination system or ongoing loan servicing.",
    },
  ],

  faqs: [
    [
      "What is loan document automation software?",
      "Loan document automation software uses structured borrower, lender, property and transaction information to prepare loan documents for review.",
    ],
    [
      "What software do private lenders use?",
      "Private lenders may use dedicated document generators, loan origination platforms, CRM systems and loan servicing software depending on their operational needs.",
    ],
    [
      "What are alternatives to Lightning Docs?",
      "Private lenders can evaluate ZapDocs and GoDocs for relevant document preparation workflows, while confirming product coverage and requirements.",
    ],
    [
      "What is the difference between loan document software and loan servicing software?",
      "Loan document software prepares closing documentation. Loan servicing software manages payments, balances, reporting and other ongoing loan administration functions.",
    ],
    [
      "How should private lenders compare loan document software pricing?",
      "Compare written quotes using equivalent monthly loan volume, supported packages, required integrations and professional review costs.",
    ],
  ],

  sources: [
    {
      label: "Lightning Docs — Solutions",
      url: "https://lightningdocs.ai/solutions/",
    },
    {
      label: "GoDocs — Company Overview",
      url: "https://godocs.com/about-us/",
    },
    {
      label: "The Mortgage Office — Loan Servicing",
      url: "https://www.themortgageoffice.com/products/loan-servicing-software/",
    },
    {
      label: "About ZapDocs",
      url: "https://zapdocs.app/about",
    },
  ],
};

export default function LoanSoftwareComparison(props) {
  return <ComparisonPage page={PAGE} {...props} />;
}
