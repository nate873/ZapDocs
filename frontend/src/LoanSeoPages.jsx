
import React, { useEffect } from "react";
import "./LoanSeoPages.css";

const SITE = "https://zapdocs.app";

const HOME = {
  title: "Automated Loan Document Software for Private Lenders",
  description: "Automate private lending loan documents with ZapDocs. Generate state-specific packages, import prelim data with AI, and compare transparent document pricing."
};

const PAGES = {
  "/loan-document-software": {
    title: "Automated Loan Document Generation for Private Lenders",
    description: "Prepare private lending loan packages from one loan record. Explore state-specific document automation, AI prelim import, and transparent package pricing.",
    intro: "ZapDocs automates repetitive private lending document preparation. Enter the loan information once, generate professional document drafts, and review a consistent package before closing.",
    sectionTitle: "Automated loan documents, built for the way private lenders work",
    sections: [
      ["One loan record, multiple documents", "Enter the approved loan amount, borrower and lender details, payment terms, collateral and maturity date. Generate available documents from the same saved information instead of copying it from file to file."],
      ["State-specific closing packages", "Prepare available promissory notes, mortgages, deeds of trust, security deeds and lender paperwork for California, Florida, Tennessee, Texas and Georgia. Contents vary by state and loan structure."],
      ["AI preliminary title report extraction", "Upload a preliminary title report PDF, review extracted property address, parcel number, county and title order number, and import selected information into a new loan draft where supported."],
      ["Professional document preparation", "Get structured, editable loan document drafts for review by your closing team or legal counsel. Confirm the financing terms, appropriate disclosures and template suitability before use."],
      ["Compare document preparation costs", "Compare the available plans on our pricing page. Doss Docs lists its business-purpose loan document package at $399 as of December 22, 2026. At the illustrative $99 ZapDocs per-package rate, the price difference would be $300 per package (about 75% lower), before any fees or other services. The $99 example is not a live offer; check current pricing and compare equivalent requirements, coverage and redraw terms."]
    ],
    faq: [
      ["What is automated loan document generation?", "It is software that uses structured deal information and document templates to prepare loan paperwork without manually entering the same loan terms in each file."],
      ["Who is ZapDocs designed for?", "ZapDocs focuses on private real estate lenders, hard money lenders, mortgage brokers and loan originators."],
      ["What should lenders look for in attorney-grade loan documents?", "Evaluate the provenance of the templates, applicable jurisdiction, transaction-specific provisions and qualified legal review. ZapDocs prepares document drafts from saved loan data; it is not a law firm or a substitute for that review."],
      ["Does ZapDocs include AI?", "Yes. Smart Prelim Import uses AI to suggest selected property data from a preliminary title report PDF. The lender reviews and confirms the extracted information before importing it into a supported loan draft."],
      ["How much does ZapDocs cost?", "See the live pricing page for available plans, limits and current pricing. Compare total costs and document scope for the same type of loan."]
    ],
    source: ["Doss Docs — published package pricing FAQ", "https://dossdocs.com/faqs-mortgage-loan-documents/"]
  },

  "/hard-money-loan-document-software": {
    title: "Hard Money Loan Document Software",
    description: "Loan document preparation software designed for hard money lenders and short-term real estate financing transactions.",
    intro: "Build more repeatable closing-document workflows for short-term, asset-based real estate loans.",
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
    title: "Private Lending Software for Loan Document Preparation",
    description: "Explore ZapDocs, a document preparation platform built around the workflows of private mortgage lenders and lending teams.",
    intro: "Manage borrower details, loan terms and closing-document preparation in a workspace designed around private lending.",
    sections: [
      ["Reusable lender information", "Reduce repetitive entry of lender, brokerage and other participant details through saved profiles."],
      ["Organized loan records", "Maintain multiple loan records rather than relying on disconnected folders and spreadsheets."],
      ["Focused document workflow", "ZapDocs focuses on preparing documents. Servicing, underwriting and investor accounting are separate operational needs."]
    ],
    faq: [
      ["What software do private lenders use?", "Private lenders may use document generation platforms, loan origination systems, servicing software and investor accounting tools."],
      ["Is ZapDocs a loan servicing platform?", "ZapDocs primarily focuses on loan document preparation and related loan-record workflows."]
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
    title: "Business-Purpose Loan Document Preparation",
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
      ["Does ZapDocs offer every bridge loan structure?", "Confirm support for the specific jurisdiction, repayment terms and additional documents during a demo."]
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
      ["Does ZapDocs automatically manage construction draws?", "Confirm the document templates and operational features available for your renovation financing workflow during a demo."]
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
    "intro": "Stop manually retyping basic property information from a prelim. Smart Prelim Import helps private lenders start a structured loan record from a preliminary title report PDF.",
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
        "Create a new loan draft in California, Florida or Tennessee where Smart Prelim Import is available. Manually complete verified borrower, lender, loan terms and property details that were not imported."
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
        "Smart Prelim Import is currently designed for California, Florida and Tennessee loan drafts, when enabled and available under your workspace access. Extraction accuracy depends on the source PDF."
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
    "title": "California Private Lending Loan Document Software",
    "description": "Generate California private lending promissory notes, deeds of trust, closing packages, servicing agreements and lender disclosures from saved loan data.",
    "intro": "Prepare California real estate loan document drafts from a centralized loan record, including deed-of-trust workflows and separate California disclosures.",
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
    "title": "Florida Private Lending Loan Document Software",
    "description": "Generate Florida private money loan documents, including available promissory notes, mortgages and lender paperwork in ZapDocs.",
    "intro": "Prepare Florida private lending closing-document drafts for eligible real estate transactions from structured borrower, lender, collateral and payment information.",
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
        "The Texas combined package includes a secured promissory note, deed of trust, loan and security agreement, guaranty and Exhibit A template."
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

export function seoRoute() {
  const path = window.location.pathname.replace(/\/$/, "");
  return Object.hasOwn(PAGES, path) ? path : null;
}

export function useHomeSeo() {
  usePublicPageSeo(HOME, "/");
}

function usePublicPageSeo(page, path) {
  useEffect(() => {
    if (!page) return;

    const canonical = SITE + path;
    const oldTitle = document.title;
    const cleanup = [];

    document.title = `${page.title} | ZapDocs`;

    function updateTag(selector, type, attributes) {
      let el = document.head.querySelector(selector);

      if (!el) {
        el = document.createElement(type);
        document.head.appendChild(el);
        cleanup.push(() => el.remove());
      } else {
        const old = Object.keys(attributes).map(
          key => [key, el.getAttribute(key)]
        );

        cleanup.push(() => {
          old.forEach(([key, value]) => {
            if (value === null) el.removeAttribute(key);
            else el.setAttribute(key, value);
          });
        });
      }

      Object.entries(attributes).forEach(([key, value]) => {
        el.setAttribute(key, value);
      });
    }

    updateTag('meta[name="description"]', "meta", {
      name: "description",
      content: page.description
    });

    updateTag('link[rel="canonical"]', "link", {
      rel: "canonical",
      href: canonical
    });

    [
      ["og:title", page.title + " | ZapDocs"],
      ["og:description", page.description],
      ["og:url", canonical],
      ["og:type", "website"]
    ].forEach(([property, content]) => {
      updateTag(`meta[property="${property}"]`, "meta", {
        property,
        content
      });
    });

    [
      ["twitter:title", page.title + " | ZapDocs"],
      ["twitter:description", page.description]
    ].forEach(([name, content]) => {
      updateTag(`meta[name="${name}"]`, "meta", {
        name,
        content
      });
    });

    const schema = document.createElement("script");
    schema.type = "application/ld+json";
    schema.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          "@id": canonical + "#webpage",
          name: page.title,
          description: page.description,
          url: canonical,
          inLanguage: "en-US",
          publisher: {
            "@type": "Organization",
            name: "ZapDocs",
            url: SITE
          },
          ...(page.source ? { citation: page.source[1] } : {})
        },
        ...(path === "/" ? [] : [{
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: SITE + "/"
            },
            {
              "@type": "ListItem",
              position: 2,
              name: page.title,
              item: canonical
            }
          ]
        }])
      ]
    });

    document.head.appendChild(schema);

    return () => {
      schema.remove();
      cleanup.reverse().forEach(fn => fn());
      document.title = oldTitle;
    };
  }, [page, path]);
}

export default function LoanSeoPage({ path }) {
  const page = PAGES[path];
  usePublicPageSeo(page, path);

  if (!page) return null;

  return (
    <main className="zseo-page">

      <nav className="zseo-container zseo-breadcrumb"
           aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{page.title}</span>
      </nav>

      <section className="zseo-hero">
        <div className="zseo-container">
          <h1>{page.title}</h1>
          <p>{page.intro}</p>
          <div className="zseo-actions">
            <a className="zseo-button zseo-primary"
               href="/demo">
              Request a Demo
            </a>
            <a className="zseo-button zseo-secondary"
               href="/pricing">
              View Pricing
            </a>
          </div>
        </div>
      </section>

      <section className="zseo-container zseo-section">
        <h2>{page.sectionTitle || "Build a better document preparation workflow"}</h2>
        <div className="zseo-grid">
          {page.sections.map(([heading, text]) => (
            <article className="zseo-card" key={heading}>
              <h3>{heading}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="zseo-background">
        <div className="zseo-container zseo-section">
          <h2>How ZapDocs works</h2>
          <div className="zseo-grid">
            <article className="zseo-card">
              <h3>1. Enter loan information</h3>
              <p>
                Add your borrower, lender, property and
                financing details.
              </p>
            </article>
            <article className="zseo-card">
              <h3>2. Prepare your documents</h3>
              <p>
                Select the appropriate available
                state-specific document package.
              </p>
            </article>
            <article className="zseo-card">
              <h3>3. Review your package</h3>
              <p>
                Preview the documents and obtain any
                necessary professional review before closing.
              </p>
            </article>
          </div>
        </div>
      </section>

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
        <h2>Explore more loan document solutions</h2>
        <div className="zseo-links">
          {Object.entries(PAGES)
            .filter(([url]) => url !== path && (!page.related || page.related.includes(url) || url === "/loan-document-software"))
            .map(([url, item]) => (
              <a href={url} key={url}>
                {item.title} →
              </a>
            ))}
        </div>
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
