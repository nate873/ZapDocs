
import React from "react";
import ComparisonPage from "./ComparisonPage";

const PAGE = {
  path: "/the-mortgage-office-alternative",

  breadcrumb: "The Mortgage Office Alternative",

  title:
    "The Mortgage Office Alternative for Loan Documents | ZapDocs",

  description:
    "Explore ZapDocs as an alternative for private lending document preparation. Compare The Mortgage Office loan servicing and origination software with ZapDocs loan document automation.",

  heading: "The Mortgage Office Alternative for Loan Document Preparation",

  intro:
    "Looking for a more focused approach to generating private lending documents? Compare ZapDocs with The Mortgage Office and understand the differences between loan document generation, origination and servicing.",

  fit: [
    {
      name: "ZapDocs",
      text: "Prepare and review private lending documents before closing.",
    },
    {
      name: "The Mortgage Office",
      text: "Loan origination, servicing, investor management and related loan lifecycle functions.",
    },
  ],

  summaryTitle: "Can ZapDocs Replace The Mortgage Office?",

  summary:
    "ZapDocs focuses on preparing loan documents before funding, while The Mortgage Office offers broader loan origination, servicing and fund management software. ZapDocs may be an alternative for the document preparation portion of a private lender's workflow, but it is not a full replacement for loan servicing or investor accounting software.",

  tableTitle: "ZapDocs vs. The Mortgage Office",

  columns: ["ZapDocs", "The Mortgage Office"],

  rows: [
    [
      "Primary Purpose",
      "Loan document preparation",
      "Loan lifecycle management",
    ],
    [
      "Loan Document Generation",
      "Available state-specific document packages",
      "Document generation within broader loan workflows",
    ],
    [
      "Loan Servicing",
      "Not a servicing platform",
      "Dedicated loan servicing software",
    ],
    [
      "Payment Processing",
      "Not supported as a servicing function",
      "Loan payment processing",
    ],
    [
      "Investor Accounting",
      "Not an investor accounting platform",
      "Investor and fund management capabilities",
    ],
    [
      "Target Audience",
      "Private lenders and mortgage brokers",
      "Private lenders, servicing teams and other lending organizations",
    ],
    [
      "Pricing",
      "Review current document preparation plans",
      "Request pricing for relevant products and modules",
    ],
  ],

  cardsTitle: "Understanding the Private Lending Software Workflow",

  cards: [
    {
      title: "Before the Loan Closes",
      text: "Prepare promissory notes, available security instruments, guaranties and other closing documents using approved loan terms.",
    },
    {
      title: "After the Loan Closes",
      text: "Use an appropriate loan servicing platform for payment collection, balances, borrower communications and investor reporting.",
    },
    {
      title: "Evaluate Your Software Needs",
      text: "Separate the costs and requirements of document preparation, origination, servicing and investor accounting before choosing software.",
    },
  ],

  faqs: [
    [
      "What is an alternative to The Mortgage Office?",
      "The appropriate alternative depends on which functions you need. ZapDocs can be evaluated for loan document preparation, while ongoing servicing requires a suitable servicing platform.",
    ],
    [
      "Can ZapDocs service private money loans?",
      "No. ZapDocs currently focuses on loan document preparation rather than servicing borrower payments or managing outstanding balances.",
    ],
    [
      "Can I use ZapDocs with my existing servicing software?",
      "ZapDocs can be considered for the document preparation stage while you retain an appropriate servicing platform. Confirm any data transfer or integration requirements.",
    ],
    [
      "What is the difference between loan servicing and document automation?",
      "Document automation prepares closing paperwork, while servicing software handles ongoing loan administration after funding.",
    ],
  ],

  sources: [
    {
      label: "The Mortgage Office — Loan Servicing Software",
      url: "https://www.themortgageoffice.com/products/loan-servicing-software/",
    },
    {
      label: "The Mortgage Office — Loan Origination Software",
      url: "https://www.themortgageoffice.com/products/loan-origination-software/",
    },
    {
      label: "About ZapDocs",
      url: "https://zapdocs.app/about",
    },
  ],
};

export default function TheMortgageOfficeAlternative(props) {
  return <ComparisonPage page={PAGE} {...props} />;
}
