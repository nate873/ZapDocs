import {ReviewExample} from "./ReviewExample"
import {PrelimDiagram,PrelimWalkthrough} from "./SmartPrelim"
import { Checklist, Package, Preview, Steps, TileIcon } from "./Marketing"
import { STATES } from "./coverage"
import { FileText, Layers, ClipboardCheck } from "lucide-react"
import React from "react";
import "./LoanSeoPages.css";
import { SITE_ORIGIN, canonicalUrl, brandTitle, pageDescription, useSiteSeo } from "./SiteSeo.js";

const SITE = SITE_ORIGIN;

const HOME = {
  title: "Private & Hard Money Loan Document Software",
  description: "ZapDocs helps private and hard money lenders generate state-specific loan document drafts from saved loan data, review AI-extracted title details and explore pricing."
};

const PAGES = {
  "/loan-document-software": {
    title: "Automated Loan Document Generation Software",
    description: "Generate private and hard money loan document drafts from one loan record. Explore state-specific packages, AI prelim import and ZapDocs pricing.",
    intro: "ZapDocs is loan document generation software for private real estate lenders, hard money lenders and mortgage brokers. Enter loan information once, prepare available state-specific drafts, and review a consistent closing package before use.",
    sectionTitle: "Automated loan documents, built for the way private lenders work",
    sections: [
      ["One loan record, multiple documents", "Enter the approved loan amount, borrower and lender details, payment terms, collateral and maturity date. Generate available documents from the same saved information instead of copying it from file to file."],
      ["State-specific closing packages", "Prepare available promissory notes, mortgages, deeds of trust, security deeds and lender paperwork for California, Florida, Tennessee, Texas and Georgia. Contents vary by state and loan structure."],
      ["AI preliminary title report extraction", "Upload a preliminary title report PDF, review extracted property address, parcel number, county and title order number, and import selected information into a new loan draft where supported."],
      ["Professional document preparation", "Get structured, editable loan document drafts for review by your closing team or legal counsel. Confirm the financing terms, appropriate disclosures and template suitability before use."],
      ["Compare document preparation costs", "Review current package limits and pricing, whether you need a single loan package or a monthly workflow. Compare equivalent document scope, eligible standalone downloads, legal review and any additional services instead of comparing a headline price alone."]
    ],
    faq: [
      ["What is automated loan document generation?", "It is software that uses structured deal information and document templates to prepare loan paperwork without manually entering the same loan terms in each file."],
      ["Who is ZapDocs designed for?", "ZapDocs focuses on private real estate lenders, hard money lenders, mortgage brokers and loan originators."],
      ["What should lenders look for in attorney-grade loan documents?", "Evaluate the provenance of the templates, applicable jurisdiction, transaction-specific provisions and qualified legal review. ZapDocs prepares document drafts from saved loan data; it is not a law firm or a substitute for that review."],
      ["Does ZapDocs include AI?", "Smart Prelim Import can suggest selected property data from a supported preliminary title report PDF where enabled. Check current draft options in State Coverage. The lender verifies and chooses the fields before importing them."],
      ["How much does ZapDocs cost?", "See the live pricing page for available plans, limits and current pricing. Compare total costs and document scope for the same type of loan."]
    ]
  },

  "/hard-money-loan-document-software": {
    title: "Hard Money Loan Document Software",
    description: "Loan document preparation software designed for hard money lenders and short-term real estate financing transactions.",
    intro: "Prepare hard money loan document drafts from structured borrower, lender, collateral and interest-only loan data. ZapDocs is designed for private real estate financing teams that want a repeatable document workflow, not a hard money loan marketplace.",
    sections: [
      ["Interest-only loan terms", "Capture principal, annual interest, payment dates and the balloon amount agreed upon by the parties."],
      ["Real estate collateral", "Organize property details, legal descriptions, borrower vesting and proposed lien position."],
      ["Closing coordination", "Review loan terms against the draft note and security instrument before sending the package to the closing team."]
    ],
    faq: [
      ["What documents are used for hard money loans?", "Depending on the transaction, a package may contain a promissory note, mortgage or deed of trust, guaranty and other agreements or disclosures."],
      ["Can ZapDocs prepare interest-only loan documents?", "ZapDocs includes interest-only payment workflows for supported templates. Confirm the available payment structures for your state."]
    ]
  },

  "/private-lending-software": {
    title: "Private Money Loan Document Software",
    description: "Private lending document software for independent lenders and small mortgage brokerage teams. Reuse loan records, saved profiles and state-specific drafts.",
    intro: "ZapDocs helps independent private lenders, small lending offices and mortgage brokerage teams organize loan terms and prepare closing document drafts from saved records. It focuses on document preparation rather than full loan origination or servicing.",
    sections: [
      ["Reusable lender information", "Reduce repetitive entry of lender, brokerage and other participant details through saved profiles."],
      ["Organized loan records", "Maintain multiple loan records rather than relying on disconnected folders and spreadsheets."],
      ["Focused document workflow", "ZapDocs focuses on preparing documents. Servicing, underwriting and investor accounting are separate operational needs."],
      ["Small lending operations", "A small team can start with a fictional loan, compare the generated drafts with its current process, and evaluate package limits before deciding whether a subscription or one-off package fits its volume."]
    ],
    faq: [
      ["What software do private lenders use?", "Private lenders may use document generation platforms, loan origination systems, servicing software and investor accounting tools."],
      ["Is ZapDocs a loan servicing platform?", "ZapDocs primarily focuses on loan document preparation and related loan-record workflows."],
      ["Can a small private lender evaluate ZapDocs without replacing its servicing software?", "Yes. Start with a fictional loan and evaluate its available documents separately from the servicing tools you already use. Review the live pricing page for current access options."]
    ]
  },

  "/commercial-loan-document-software": {
    title: "Commercial Real Estate Loan Document Software",
    description: "Explore document preparation workflows for commercial real estate and business-purpose private lending transactions.",
    intro: "Organize complex commercial real estate loan terms before preparing and reviewing the appropriate closing documents.",
    sections: [
      ["Business entities", "Capture the borrower entity's legal name, authorized signer and lender information consistently."],
      ["Commercial collateral", "Collect property information, collateral descriptions, existing encumbrances and proposed security arrangements."],
      ["Transaction-specific review", "Commercial financing can involve additional covenants, guarantees, assignments and negotiated provisions. Confirm template suitability with your legal team."]
    ],
    faq: [
      ["What is commercial loan document software?", "It helps lending professionals prepare loan agreements and related closing documents from structured transaction information."],
      ["Does every commercial loan use the same document package?", "No. The documents depend on the jurisdiction, collateral, borrower, financing structure and negotiated terms."]
    ]
  },

  "/business-purpose-loan-documents": {
    title: "Business-Purpose Loan Document Software",
    description: "Explore business-purpose real estate loan documentation workflows for private lenders using ZapDocs.",
    intro: "Prepare organized loan document drafts for eligible business-purpose real estate financing transactions.",
    sections: [
      ["Loan purpose", "Record the intended use of funds and have the appropriate professionals determine whether the transaction qualifies as business-purpose credit."],
      ["Borrower and guarantor details", "Distinguish the borrowing entity, individuals signing for the entity and any separate guarantors."],
      ["Document selection", "Select the available state-specific package and review whether the transaction needs additional agreements or disclosures."]
    ],
    faq: [
      ["What is a business-purpose loan?", "It is credit primarily intended for business or commercial rather than personal, family or household purposes."],
      ["Does business-purpose lending eliminate all disclosure requirements?", "No. Applicable requirements depend on the transaction and jurisdiction. Obtain qualified legal review."]
    ],
    source: [
      "CFPB Regulation Z — Exempt transactions",
      "https://www.consumerfinance.gov/rules-policy/regulations/1026/3/"
    ]
  },

  "/bridge-loan-document-software": {
    title: "Bridge Loan Document Software",
    description: "Loan document preparation tools for private lenders evaluating short-term real estate bridge financing workflows.",
    intro: "Organize short-term financing terms, maturity dates and collateral information before preparing bridge loan documents.",
    sections: [
      ["Loan maturity", "Document the agreed maturity date and verify that it matches the payment schedule and note."],
      ["Repayment structure", "Capture the regular payment amount and expected balloon payment. Review any prepaid or deferred interest separately."],
      ["Extensions and exit strategy", "Review the terms of any negotiated extension rights or repayment conditions. Do not assume that a standard loan package covers an extension."]
    ],
    faq: [
      ["What is a bridge loan document package?", "It is a set of documents for short-term financing that may include a note, security instrument and transaction-specific agreements."],
      ["Does ZapDocs offer every bridge loan structure?", "No universal bridge package is promised. Confirm jurisdiction, repayment terms, extension provisions and the documents needed for the specific transaction during a demo."]
    ]
  },

  "/fix-and-flip-loan-documents": {
    title: "Fix-and-Flip Loan Documents for Private Lenders",
    description: "Explore closing document preparation for private lenders financing investment property renovation and resale.",
    intro: "Create a repeatable document preparation process for investment property acquisition and renovation financing.",
    sections: [
      ["Acquisition financing", "Collect the purchase information, borrower entity, collateral and approved financing amount."],
      ["Renovation funding", "Identify any holdbacks, construction draws and conditions for releasing additional funds. Determine whether separate documents are necessary."],
      ["Loan repayment", "Review maturity, interest calculation and any agreed early repayment terms across the closing documents."]
    ],
    faq: [
      ["What documents are needed for fix-and-flip lending?", "Common documents may include a note, mortgage or deed of trust, guaranty and renovation-related agreements, depending on the transaction."],
      ["Does ZapDocs automatically manage construction draws?", "ZapDocs focuses on document preparation rather than administering or approving construction draws. Confirm that the available templates fit the proposed renovation financing structure before use."]
    ]
  },

  "/dscr-loan-documents": {
    title: "DSCR Loan Documents for Real Estate Lenders",
    description: "Explore document preparation considerations for debt service coverage ratio loans and rental property financing.",
    intro: "Evaluate how structured loan data and document generation can fit into your rental property lending workflow.",
    sections: [
      ["Rental property information", "Organize the borrowing entity, property information and approved financing terms."],
      ["Repayment schedule", "Confirm the agreed amortization, interest rate, maturity and any prepayment provisions."],
      ["Rental-specific provisions", "Identify whether the transaction requires assignments of rents, additional covenants or other lender-specific agreements."]
    ],
    faq: [
      ["What are DSCR loans?", "DSCR loans are commonly underwritten using the relationship between a property's income and its debt-service obligations."],
      ["Does ZapDocs provide dedicated DSCR templates?", "Contact ZapDocs to confirm current template availability and whether your particular DSCR loan structure is supported."]
    ]
  },

  "/automate-loan-docs-alternative": {
    title: "Automate Loan Docs Alternative for Private Lenders",
    description: "Compare ZapDocs and Automate Loan Docs when selecting private lending document generation software.",
    intro: "Evaluating alternatives to Automate Loan Docs? Compare the workflow, document coverage and review process that best fits your lending business.",
    sections: [
      ["Automate Loan Docs", "Automate Loan Docs markets an attorney-developed, AI-assisted document automation platform focused on private lending."],
      ["ZapDocs", "ZapDocs concentrates on structured loan entry, document generation, saved profiles and state-specific closing packages."],
      ["What to compare", "Evaluate state coverage, template customization, the handling of unusual loan structures, support, legal review and total cost using the same sample transaction."]
    ],
    faq: [
      ["Is ZapDocs an alternative to Automate Loan Docs?", "ZapDocs is another document preparation platform to evaluate if you originate private real estate loans."],
      ["Which platform covers my state?", "Confirm current jurisdiction and template availability directly with both providers before making a selection."]
    ],
    source: [
      "Automate Loan Docs — Official website",
      "https://automateloandocs.com/"
    ]
  },

  "/docmagic-alternative": {
    title: "DocMagic Alternative for Private Money Lenders",
    description: "Compare ZapDocs and DocMagic for loan document preparation and real estate lending workflows.",
    intro: "If you are evaluating DocMagic alternatives, start by identifying whether your business needs a broad digital mortgage platform or a focused private loan document workflow.",
    sections: [
      ["DocMagic", "DocMagic offers mortgage document generation, automated compliance capabilities and digital mortgage solutions."],
      ["ZapDocs", "ZapDocs is focused on document preparation for private real estate lending and structured loan-entry workflows."],
      ["Choose by use case", "Compare your actual loan types, integration needs, document review process, jurisdictional coverage and requirements for electronic closing."]
    ],
    faq: [
      ["What is a DocMagic alternative for private lenders?", "ZapDocs is an option to evaluate for private-lending document preparation. It is not presented as a replacement for every DocMagic capability."],
      ["Is ZapDocs designed for consumer mortgage compliance?", "ZapDocs focuses on private real estate lending. Confirm suitability and legal requirements for each transaction."]
    ],
    source: [
      "DocMagic — Document generation",
      "https://www.docmagic.com/document-generation"
    ]
  },

  "/ai-preliminary-title-report-extraction": {
    "title": "AI Preliminary Title Report Extraction for Lenders",
    "description": "Upload a preliminary title report PDF and use ZapDocs AI to extract property address, APN, county, and title order information for a loan draft.",
    "intro": "Smart Prelim Import is ZapDocs’ AI-assisted preliminary title report data-entry feature. It suggests property fields from a supported PDF for lender review before creating an eligible loan draft; it does not provide a title opinion or validate the report.",
    "sectionTitle": "From preliminary title report to loan draft",
    "sections": [
      [
        "Upload the preliminary title report",
        "Upload a supported PDF through the ZapDocs workspace. AI suggests property information found in the report, rather than requiring you to enter every field from scratch."
      ],
      [
        "Review extracted property details",
        "Review the property street address, city, state, ZIP code, county, APN and title number where the report provides them. Confirm only the fields you have verified against the source report."
      ],
      [
        "Import selected fields",
        "Confirm the document state and create a new loan draft where enabled. Manually complete verified borrower, lender, loan terms and property details that were not imported."
      ],
      [
        "Keep the lender in control",
        "AI extraction assists data entry. It does not verify title, certify ownership, determine lien position, establish borrower vesting, or replace a title company's or attorney's review."
      ]
    ],
    "faq": [
      [
        "Can ZapDocs extract APNs from a preliminary title report?",
        "Yes, where a supported report contains the parcel number, AI can suggest it for review before import."
      ],
      [
        "Does every report or every state support AI import?",
        "Product coverage includes CA, FL, GA, TN and TX. The current draft selector offers California, Florida and Tennessee. Check workspace availability before relying on an import. Extraction accuracy depends on the source PDF."
      ],
      [
        "Will AI automatically approve loan terms or title?",
        "No. Review the original report and enter verified information before generating documents. It is a data-entry aid, not title or loan approval."
      ]
    ]
  },

  "/california-mlds-generator": {
    "title": "California MLDS RE 882 and RE 885 Generator",
    "description": "Generate editable California DRE mortgage loan disclosure statement PDFs, RE 882 and RE 885, using saved loan information in ZapDocs.",
    "intro": "Prepare California Mortgage Loan Disclosure Statement drafts from the same loan information you already entered in ZapDocs. Download the RE 882 or RE 885 separately as an editable PDF.",
    "sectionTitle": "Editable California loan disclosure forms",
    "sections": [
      [
        "Separate RE 882 and RE 885 downloads",
        "Open a California loan record and choose the applicable form from its dedicated generation button. The original DRE form layout is preserved."
      ],
      [
        "Populate available loan details",
        "Reuse saved borrower, broker, lender, property, rate and loan terms where the underlying form fields correspond to the saved information."
      ],
      [
        "Complete the original disclosure",
        "Review all fields in a PDF form editor, fill applicable fees, payoff details and comparison information, and leave signatures for the responsible parties."
      ],
      [
        "Check the applicable form",
        "Use the current DRE form instructions to determine the correct disclosure for the transaction. A generated PDF is a draft, not a completed or certified disclosure."
      ]
    ],
    "faq": [
      [
        "Can I generate MLDS 882 and 885 independently?",
        "Yes. For eligible standalone-document access, each form has its own button in the California loan editor."
      ],
      [
        "Are the PDFs fillable?",
        "Yes. The forms include editable fields. Any missing or transaction-specific information must be completed and checked before delivery."
      ],
      [
        "Does ZapDocs determine which form I must use?",
        "No. The responsible broker or qualified professional must determine applicability using the DRE instructions and facts of the loan."
      ]
    ],
    "source": [
      "California DRE — RE 882 traditional disclosure",
      "https://www.dre.ca.gov/files/pdf/forms/re882.pdf"
    ]
  },

  "/california-loan-documents": {
    "title": "California Hard Money Loan Documents",
    "description": "Generate California private lending promissory notes, deeds of trust, closing packages, servicing agreements and lender disclosures from saved loan data.",
    "intro": "ZapDocs helps California private money lenders and mortgage brokers prepare available note and deed-of-trust drafts from a centralized loan record, with separate lender paperwork and California MLDS workflows available for eligible access.",
    "sectionTitle": "Prepare California loan documents in one workspace",
    "sections": [
      [
        "Secured loan paperwork",
        "Use the saved note terms, execution city, borrower vesting, lender and property fields to prepare available notes and deeds of trust."
      ],
      [
        "Investor and broker documents",
        "Generate available standalone servicing agreements and lender disclosure materials for eligible plans."
      ],
      [
        "California MLDS forms",
        "Use the dedicated RE 882 or RE 885 generator to prepare an editable disclosure from available saved loan details, then complete the relevant disclosure fields."
      ],
      [
        "Prelim and collateral review",
        "Use Smart Prelim Import to suggest selected property fields from a PDF, then verify the actual vesting, lien information, APN and property description independently."
      ]
    ],
    "faq": [
      [
        "Does ZapDocs generate a California deed of trust?",
        "Yes, California's available document workflow includes a deed of trust and note."
      ],
      [
        "Can I generate California lender disclosures separately?",
        "Standalone document generation is available for eligible workspace access; check plan details."
      ]
    ],
    "related": [
      "/california-mlds-generator",
      "/ai-preliminary-title-report-extraction",
      "/hard-money-loan-document-software"
    ]
  },

  "/florida-loan-documents": {
    "title": "Florida Private Money Loan Documents",
    "description": "Generate Florida private money loan documents, including available promissory notes, mortgages and lender paperwork in ZapDocs.",
    "intro": "ZapDocs helps Florida private real estate lenders prepare available mortgage and promissory note drafts from verified borrower, lender, property and payment information. Compare the applicable package and plan before using it for a loan.",
    "sectionTitle": "Florida mortgage document workflow",
    "sections": [
      [
        "Mortgage and promissory note",
        "Prepare the available Florida mortgage and note from the loan parties, secured property and agreed financing terms."
      ],
      [
        "Prepaid payments and maturity",
        "Record agreed payment timing, prepaid interest and the balloon amount. Review the resulting note and payment provisions against the agreed terms."
      ],
      [
        "Additional loan documents",
        "The Florida workflow includes available lender-facing documents and brokerage-related instruments depending on the package and plan."
      ],
      [
        "Start with your prelim",
        "When enabled, Smart Prelim Import can suggest selected address, parcel and title order information for a Florida loan draft."
      ]
    ],
    "faq": [
      [
        "Does ZapDocs prepare Florida mortgages?",
        "Yes. Florida is supported and uses a mortgage document workflow."
      ],
      [
        "Can I use my existing Florida loan data to generate another draft?",
        "You can revisit a saved record and review or update its fields. Document download availability is governed by the selected plan."
      ]
    ],
    "related": [
      "/ai-preliminary-title-report-extraction",
      "/bridge-loan-document-software",
      "/business-purpose-loan-documents"
    ]
  },

  "/tennessee-loan-documents": {
    "title": "Tennessee Private Lending Loan Document Software",
    "description": "Prepare Tennessee private lending notes and deeds of trust with a combined document package and structured loan terms in ZapDocs.",
    "intro": "Use ZapDocs to prepare a Tennessee loan package with consistent note, trustee and real estate collateral information.",
    "sectionTitle": "Tennessee deed-of-trust document preparation",
    "sections": [
      [
        "Tennessee closing package",
        "Generate the available promissory note and deed of trust in the combined Tennessee package."
      ],
      [
        "Trustee information",
        "Enter the verified trustee name and address together with the property, borrower and lender information."
      ],
      [
        "Payment and payoff review",
        "Enter the negotiated loan amounts, rate, payment schedule and maturity information. Check interest calculations and payoff assumptions against the actual note terms."
      ],
      [
        "Review before generating",
        "Use the available preview and review the package with the closing team; verify property and transaction-specific provisions."
      ]
    ],
    "faq": [
      [
        "Does ZapDocs support Tennessee?",
        "Yes. The Tennessee document package is available."
      ],
      [
        "Can I use a preliminary title report in Tennessee?",
        "Smart Prelim Import can suggest selected property fields for Tennessee drafts where enabled."
      ]
    ],
    "related": [
      "/ai-preliminary-title-report-extraction",
      "/business-purpose-loan-documents",
      "/bridge-loan-document-software"
    ]
  },

  "/texas-loan-documents": {
    "title": "Texas Private Lending Loan Document Software",
    "description": "Prepare Texas business-purpose private lending document drafts, including an available secured note, deed of trust, loan and security agreement, and guaranty.",
    "intro": "Generate the Texas document package from a saved private lending loan record, with a structured deed-of-trust and business-purpose financing workflow.",
    "sectionTitle": "Texas private lending closing package",
    "sections": [
      [
        "Available document package",
        "The Texas combined package includes a secured promissory note, deed of trust, loan and security agreement and guaranty."
      ],
      [
        "Collateral and trustee data",
        "Enter the verified property and legal description, trustee details, property occupancy and applicable homestead information."
      ],
      [
        "Payment and balloon terms",
        "Record the approved interest rate, payment amounts and maturity terms. Compare the generated draft with the agreed payment provisions."
      ],
      [
        "Appropriate transaction scope",
        "Confirm nonhomestead and business-purpose transaction eligibility with qualified professionals. The availability of a template is not a legal determination that it fits a particular loan."
      ]
    ],
    "faq": [
      [
        "Is the Texas package available?",
        "Yes. ZapDocs includes a Texas combined loan document package."
      ],
      [
        "Does the software confirm homestead status?",
        "No. The lender must independently verify relevant property facts and the applicability of the documents."
      ]
    ],
    "related": [
      "/business-purpose-loan-documents",
      "/bridge-loan-document-software",
      "/georgia-loan-documents"
    ]
  },

  "/georgia-loan-documents": {
    "title": "Georgia Private Lending Loan Document Software",
    "description": "Prepare Georgia business-purpose loan document drafts including a secured note, security deed, loan and security agreement and guaranty.",
    "intro": "Prepare the Georgia document package from one loan record, with a security-deed workflow tailored to the available Georgia templates.",
    "sectionTitle": "Georgia security deed and note preparation",
    "sections": [
      [
        "Security deed workflow",
        "Generate the available Georgia security deed and secured promissory note in the combined closing package."
      ],
      [
        "Loan and security agreement",
        "Use the verified parties, financing terms and property information to prepare the related loan and security agreement and guaranty included in the package."
      ],
      [
        "Property description and signatures",
        "Enter the verified legal description for Exhibit A and check the precise names, capacities and signature information before closing."
      ],
      [
        "Review the generated draft",
        "Review payment amounts, maturity, collateral scope and the appropriateness of the package with the closing team."
      ]
    ],
    "faq": [
      [
        "Does ZapDocs support Georgia loan documents?",
        "Yes. Georgia is an available document state."
      ],
      [
        "Does the Georgia package use a security deed?",
        "Yes. The supported Georgia workflow uses a security deed rather than the Texas or Tennessee deed-of-trust templates."
      ]
    ],
    "related": [
      "/business-purpose-loan-documents",
      "/commercial-loan-document-software",
      "/texas-loan-documents"
    ]
  }
};

// Each route remains stable. The grouped hub gives users and search engines a
// crawlable path to all existing pages; other pages link only to useful peers.
export const SEO_PAGE_PATHS = Object.freeze(Object.keys(PAGES));

const HUB_GROUPS = [
  ["Loan document software", [
    "/hard-money-loan-document-software",
    "/private-lending-software",
    "/commercial-loan-document-software",
    "/business-purpose-loan-documents",
    "/bridge-loan-document-software",
    "/fix-and-flip-loan-documents",
    "/dscr-loan-documents",
  ]],
  ["State-specific document workflows", [
    "/california-loan-documents",
    "/florida-loan-documents",
    "/tennessee-loan-documents",
    "/texas-loan-documents",
    "/georgia-loan-documents",
  ]],
  ["Document preparation features", [
    "/ai-preliminary-title-report-extraction",
    "/california-mlds-generator",
  ]],
  ["Compare document software", [
    "/automate-loan-docs-alternative",
    "/docmagic-alternative",
    "/lightning-docs-alternative",
    "/godocs-alternative",
    "/the-mortgage-office-alternative",
    "/loan-document-software-comparison",
  ]],
];

const EXTRA_LINKS = {
  "/lightning-docs-alternative": "Lightning Docs alternative",
  "/godocs-alternative": "GoDocs alternative",
  "/the-mortgage-office-alternative": "The Mortgage Office alternative",
  "/loan-document-software-comparison": "Compare loan document software",
  "/pricing": "ZapDocs pricing and plans",
  "/document-generation": "Loan document generation workflow",
  "/private-lenders": "Software for private lenders",
  "/product-guide": "ZapDocs product guide",
};

const GUIDES = {
  "/loan-document-software": {
    heading: "From approved loan terms to document review",
    steps: [
      ["Save the deal data", "Start with a fictional business-purpose real estate loan: choose the state, enter the borrower and lender, principal, annual rate, collateral and payment schedule."],
      ["Select available documents", "Use the appropriate state workflow. Confirm whether the package or eligible standalone documents fit the transaction and whether extra agreements are needed."],
      ["Review the output", "Check repeated names, dates, loan terms and property descriptions across files. Obtain qualified professional review before delivering a closing package."],
    ],
  },
  "/hard-money-loan-document-software": {
    heading: "Hard money document preparation checklist",
    steps: [
      ["Verify terms", "Record principal, agreed interest calculation, payment timing, maturity and any prepayment provisions."],
      ["Verify collateral", "Confirm borrower vesting, property identification and the intended security instrument; do not infer lien status from the loan record alone."],
      ["Compare the draft", "Review the scheduled payments and balloon against the note and security instrument. Flag any special terms for separate review."],
    ],
    related: ["/business-purpose-loan-documents", "/bridge-loan-document-software", "/fix-and-flip-loan-documents", "/pricing"],
  },
  "/private-lending-software": {
    heading: "How a small lending team can evaluate ZapDocs",
    steps: [
      ["Choose a representative deal", "Use a fictional example that reflects the kind of real estate loan your office normally prepares, including the state and agreed repayment terms."],
      ["Try a repeatable workflow", "Enter the loan data and reuse saved participant information where appropriate. Compare the result with your usual document preparation process."],
      ["Assess coverage and cost", "Review actual available documents, plan limits, professional review needs and whether ZapDocs complements your existing servicing process."],
    ],
    related: ["/private-lenders", "/loan-document-software-comparison", "/ai-preliminary-title-report-extraction", "/pricing"],
  },
  "/commercial-loan-document-software": {
    heading: "Information to review for a commercial transaction",
    steps: [
      ["Identify parties", "Verify the entity names, authorized representatives, guarantors and property information."],
      ["Identify additional requirements", "Review negotiated terms and whether separate covenants, assignments or other security agreements are needed."],
      ["Confirm coverage", "Compare those requirements with available drafts. Arrange transaction-specific documentation or counsel review where the standard workflow is not suitable."],
    ],
    related: ["/business-purpose-loan-documents", "/bridge-loan-document-software", "/private-lending-software", "/pricing"],
  },
  "/business-purpose-loan-documents": {
    heading: "Business-purpose transaction review",
    steps: [
      ["Record the intended use", "Collect the stated business purpose and supporting facts; let the responsible qualified professionals determine applicable requirements."],
      ["Identify the parties", "Check borrower entity names, signatory authority and separate guarantor information."],
      ["Check the document set", "Compare the available note, security instrument and other drafts with the transaction and any disclosures determined to be required."],
    ],
    related: ["/hard-money-loan-document-software", "/commercial-loan-document-software", "/california-loan-documents", "/florida-loan-documents"],
  },
  "/bridge-loan-document-software": {
    heading: "Review a short-term financing workflow",
    steps: [
      ["Record the financing period", "Capture agreed interest commencement, payment dates and maturity."],
      ["Check repayment", "Distinguish periodic payments, prepayments and final balloon terms; verify any payoff assumptions against the agreement."],
      ["Flag special terms", "Identify negotiated extension rights or other nonstandard provisions and confirm how they will be documented."],
    ],
    related: ["/hard-money-loan-document-software", "/commercial-loan-document-software", "/business-purpose-loan-documents", "/pricing"],
  },
  "/fix-and-flip-loan-documents": {
    heading: "Review renovation financing document requirements",
    steps: [
      ["Identify the acquisition terms", "Record the property, loan amount, borrowing entity and expected maturity."],
      ["Separate renovation conditions", "Identify any holdbacks, draw conditions and additional agreements. Do not assume a standard package administers draws."],
      ["Check final documents", "Verify note terms, security instrument and any extra renovation paperwork with the closing team."],
    ],
    related: ["/hard-money-loan-document-software", "/bridge-loan-document-software", "/business-purpose-loan-documents", "/pricing"],
  },
  "/dscr-loan-documents": {
    heading: "Evaluate rental property document coverage",
    steps: [
      ["Collect approved terms", "Use the agreed loan amount, rate, amortization, maturity and any prepayment terms; underwriting is not performed by this document workflow."],
      ["Identify rental provisions", "Determine whether assignments of rents, covenants or other agreements are needed for the proposed loan."],
      ["Verify template support", "Confirm current support for the particular DSCR structure before attempting to generate closing documents."],
    ],
    related: ["/commercial-loan-document-software", "/business-purpose-loan-documents", "/loan-document-software-comparison", "/pricing"],
  },
  "/automate-loan-docs-alternative": {
    heading: "Compare two document platforms using the same deal",
    steps: [
      ["Match document scope", "Use one fictional private lending transaction to ask each provider what documents, states and special provisions it supports."],
      ["Match workflow", "Compare data entry, previews, editable output, review steps, available integrations and support."],
      ["Match total costs", "Use current provider quotes and plan limits; compare the same services, legal review and redraw terms."],
    ],
    related: ["/loan-document-software-comparison", "/lightning-docs-alternative", "/godocs-alternative", "/pricing"],
  },
  "/docmagic-alternative": {
    heading: "Choose by lending workflow, not by brand alone",
    steps: [
      ["Define your scope", "Decide whether you need focused private loan documents or broader mortgage compliance, eClosing and origination workflows."],
      ["Test document coverage", "Use an anonymized sample transaction to check the documents, review controls and integrations that matter to your team."],
      ["Compare fit", "Confirm current pricing and limitations with each provider. Do not assume ZapDocs replaces every feature of a broader mortgage platform."],
    ],
    related: ["/loan-document-software-comparison", "/lightning-docs-alternative", "/private-lending-software", "/pricing"],
  },
  "/ai-preliminary-title-report-extraction": {
    heading: "Review-first AI import workflow",
    steps: [
      ["Upload a supported PDF", "Work in an eligible loan draft flow. Use a report you are authorized to process."],
      ["Verify the suggested fields", "Check property address, APN, county and title order details against the source, especially when multiple properties or references appear."],
      ["Import and complete", "Import only selected verified fields and complete the rest of the loan record manually. Do not treat extracted data as a title opinion."],
    ],
    related: ["/california-loan-documents", "/florida-loan-documents", "/tennessee-loan-documents", "/product-guide"],
  },
  "/california-mlds-generator": {
    heading: "Review an editable MLDS draft",
    steps: [
      ["Identify the form", "Use the current official instructions and transaction facts to determine whether RE 882 or RE 885 is appropriate."],
      ["Prepare the available draft", "Use the separate generation button in an eligible California workspace to populate available fields."],
      ["Complete and check", "Compare the PDF with source information, fill applicable missing fields and arrange proper broker or professional review before disclosure."],
    ],
    related: ["/california-loan-documents", "/ai-preliminary-title-report-extraction", "/product-guide", "/pricing"],
  },
  "/california-loan-documents": {
    heading: "California private lending document review",
    steps: [
      ["Verify property and parties", "Compare borrower vesting and lender information with source documents. Independently verify collateral facts and intended lien arrangements."],
      ["Prepare available drafts", "Use the California note and deed-of-trust workflow; identify any eligible standalone servicing or lender disclosures needed."],
      ["Review separate disclosures", "Check whether an MLDS form applies under current instructions and review all package terms before closing."],
    ],
  },
  "/florida-loan-documents": {
    heading: "Florida mortgage package review",
    steps: [
      ["Record the transaction", "Enter verified borrower, lender, property and proposed loan terms in the Florida record."],
      ["Check note and mortgage data", "Review principal, interest timing, maturity, names and property descriptions throughout the draft package."],
      ["Check related paperwork", "Confirm requirements for any extra brokerage or lender paperwork and obtain qualified review."],
    ],
  },
  "/tennessee-loan-documents": {
    heading: "Tennessee trustee and loan data review",
    steps: [
      ["Verify parties", "Confirm borrower, lender and trustee details against the transaction information."],
      ["Review collateral and terms", "Check the real estate description, scheduled payments and maturity across the note and deed of trust."],
      ["Prepare for closing review", "Use the available combined package and confirm any additional provisions or documents required."],
    ],
  },
  "/texas-loan-documents": {
    heading: "Texas business-purpose package review",
    steps: [
      ["Verify transaction eligibility", "Have qualified professionals review the loan purpose, occupancy and relevant homestead facts."],
      ["Complete parties and collateral", "Confirm borrower, lender, trustee, guarantor and legal description details needed for the available drafts."],
      ["Review all components", "Compare the note, deed of trust, loan and security agreement and guaranty with the specific transaction."],
    ],
  },
  "/georgia-loan-documents": {
    heading: "Georgia security deed package review",
    steps: [
      ["Verify the parties and land", "Check entity names, signers, guarantors and the property legal description."],
      ["Check agreed loan terms", "Verify interest, payment dates and maturity in the available note and related agreements."],
      ["Review security deed wording", "Confirm collateral and execution details in the Georgia package and obtain appropriate professional review."],
    ],
  },
};

const PILLAR = "/loan-document-software";

function linkTitle(path) {
  return PAGES[path]?.title || EXTRA_LINKS[path];
}

function relatedPaths(path, page) {
  return [...new Set([PILLAR, ...(GUIDES[path]?.related || page.related || [])])]
    .filter(url => url !== path && Boolean(linkTitle(url)));
}

export function seoRoute(pathname = typeof window !== "undefined" ? window.location.pathname : "/") {
  const path = pathname.replace(/\/+$/, "") || "/";
  return Object.prototype.hasOwnProperty.call(PAGES, path) ? path : null;
}

export function useHomeSeo() {
  usePublicPageSeo(HOME, "/");
}

function usePublicPageSeo(page, path) {
  const title = brandTitle(page?.title || "ZapDocs");
  const description = pageDescription(page?.description || "");
  const canonical = page ? canonicalUrl(path) : null;
  const isHome = path === "/";
  const isProduct = isHome || path === PILLAR;

  // These IDs match the Organization and WebSite entities in index.html.
  // Describe the software without inventing reviews, ratings or prices.
  const app = {
    "@type": ["SoftwareApplication","WebApplication"],
    "@id": SITE + "/#software",
    name: "ZapDocs",
    url: SITE + "/",
    applicationCategory: "BusinessApplication",
    browserRequirements: "Requires a web browser.",
    description: HOME.description,
    publisher: { "@id": SITE + "/#organization" },
    featureList: [
      "Private lending loan document draft generation",
      "State-specific loan document workflows for California, Florida, Tennessee, Texas and Georgia",
      "Reusable loan records",
      "Review-first AI preliminary title report data extraction for supported loan drafts where enabled",
    ],
  };

  const citations = page?.source ? [page.source[1]] : [];
  if (path === "/california-mlds-generator") {
    citations.push("https://www.dre.ca.gov/files/pdf/forms/re885.pdf");
  }

  const schemaJson = page ? JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": canonical + "#webpage",
        name: title,
        description,
        url: canonical,
        inLanguage: "en-US",
        isPartOf: { "@id": SITE + "/#website" },
        publisher: { "@id": SITE + "/#organization" },
        ...(isProduct ? { mainEntity: { "@id": app["@id"] } } : {}),
        ...(!isHome ? { breadcrumb: { "@id": canonical + "#breadcrumb" } } : {}),
        ...(citations.length ? { citation: citations } : {}),
      },
      ...(isProduct ? [app] : []),
      ...(!isHome ? [{
        "@type": "BreadcrumbList",
        "@id": canonical + "#breadcrumb",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE + "/" },
          { "@type": "ListItem", position: 2, name: page.title, item: canonical },
        ],
      }] : []),
    ],
  }) : "";

  useSiteSeo({
    enabled: Boolean(page),
    title,
    description,
    canonical,
    robots: "index, follow",
    schemaJson,
  });
}

export default function LoanSeoPage({ path }) {
  const page = Object.prototype.hasOwnProperty.call(PAGES, path) ? PAGES[path] : null;
  usePublicPageSeo(page, path);

  if (!page) return null;

  const guide = GUIDES[path];
  const prelim=path==="/ai-preliminary-title-report-extraction";
  const state=STATES.find(item=>item.path===path);
  const relatedGroups = path === PILLAR
    ? HUB_GROUPS
    : [["Explore related loan document resources", relatedPaths(path, page)]];

  return (
    <main className="zseo-page">

      <nav className="zseo-container zseo-breadcrumb"
           aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{page.title}</span>
      </nav>

      <section className="zseo-hero">
        <div className="zseo-container mk-split"><div>
          {prelim&&<div className="mk-label">Smart Prelim Import</div>}<h1>{page.title}</h1>
          <p>{page.intro}</p>
          <div className="zseo-actions">
            <a className="zseo-button zseo-primary"
               href="/interactive-demo">
              Try Interactive Demo
            </a>
            <a className="zseo-button zseo-secondary"
               href="/pricing">
              View Pricing
            </a>
          </div>
          </div>
          {prelim?<PrelimDiagram/>:state?<Package state={state}/>:path.endsWith("-alternative")?<Checklist compare/>:<Preview detail={path.includes("loan-document")}/>}
        </div>
      </section>
      <section className="zseo-container zseo-section">
        <h2>{page.sectionTitle || "Build a better document preparation workflow"}</h2>
        <div className="zseo-grid">
          {page.sections.map(([heading, text],i) => (
            <article className="zseo-card" key={heading}>
              <TileIcon icon={[FileText,Layers,ClipboardCheck][i%3]}/><h3>{heading}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      {prelim&&<PrelimWalkthrough/>}
      <ReviewExample path={path}/>
      {guide && (
        <section className="zseo-background">
          <div className="zseo-container zseo-section">
            <h2>{guide.heading}</h2>
            <Steps items={guide.steps}/>
          </div>
        </section>
      )}

      <section className="zseo-container zseo-section">
        <h2>Frequently asked questions</h2>
        {page.faq.map(([question, answer]) => (
          <details className="zseo-faq" key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}

        {path === "/california-mlds-generator" && (
          <p className="zseo-source">
            Reference:{" "}<a href="https://www.dre.ca.gov/files/pdf/forms/re885.pdf" target="_blank" rel="noopener noreferrer">California DRE — RE 885 nontraditional disclosure</a>
          </p>
        )}
        {page.source && (
          <p className="zseo-source">
            Reference:{" "}
            <a href={page.source[1]}
               target="_blank"
               rel="noopener noreferrer">
              {page.source[0]}
            </a>
          </p>
        )}
      </section>

      <section className="zseo-container zseo-section">
        {path === PILLAR ? (
          <>
            <h2>Explore loan document software by workflow</h2>
            {relatedGroups.map(([heading, paths]) => (
              <div key={heading}>
                <h3>{heading}</h3>
                <div className="zseo-links">
                  {paths.map(url => (
                    <a href={url} key={url}>{linkTitle(url)} →</a>
                  ))}
                </div>
              </div>
            ))}
          </>
        ) : (
          <>
            <h2>{relatedGroups[0][0]}</h2>
            <div className="zseo-links">
              {relatedGroups[0][1].map(url => (
                <a href={url} key={url}>{linkTitle(url)} →</a>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="zseo-container zseo-section">
        <div className="zseo-cta">
          <h2>Spend less time preparing loan documents.</h2>
          <p>
            See how ZapDocs can fit into your lending business.
          </p>
          <a className="zseo-button zseo-primary" href="/demo">
            Schedule a Demo
          </a>
        </div>

        <p className="zseo-disclaimer">
          ZapDocs provides document preparation software, not
          legal advice. Document availability varies by
          jurisdiction and transaction. Obtain qualified
          professional review before using generated documents.
        </p>
      </section>

    </main>
  );
}
