
import React, { useEffect } from "react";
import "./LoanSeoPages.css";

const SITE = "https://zapdocs.app";

const PAGES = {
  "/loan-document-software": {
    title: "Loan Document Software for Private Lenders",
    description: "Discover ZapDocs loan document generation software for private money lenders, hard money lenders and real estate lending professionals.",
    intro: "Prepare loan documents from a centralized loan record instead of manually rebuilding closing packages for every transaction.",
    sections: [
      ["Centralized loan information", "Enter borrower information, lender details, collateral, interest rates and maturity dates in one workspace."],
      ["Document generation", "Prepare available promissory notes, mortgages, deeds of trust and related documents using state-specific templates."],
      ["Consistent closing packages", "Review the documents together to identify discrepancies between loan terms before delivering the package for closing."]
    ],
    faq: [
      ["What is loan document software?", "Loan document software helps lenders turn transaction information into documents used to originate and close loans."],
      ["Who is ZapDocs designed for?", "ZapDocs focuses on private real estate lenders, hard money lenders and loan originators."]
    ]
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
  }
};

export function seoRoute() {
  const path = window.location.pathname.replace(/\/$/, "");
  return Object.hasOwn(PAGES, path) ? path : null;
}

export default function LoanSeoPage({ path }) {
  const page = PAGES[path];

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
        {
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
        }
      ]
    });

    document.head.appendChild(schema);

    return () => {
      schema.remove();
      cleanup.reverse().forEach(fn => fn());
      document.title = oldTitle;
    };
  }, [page, path]);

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
        <h2>Build a better document preparation workflow</h2>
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
            .filter(([url]) => url !== path)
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
