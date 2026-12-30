import { TileIcon } from "./Marketing"
import { Layers, ListChecks, Scale } from "lucide-react"

import React, { useEffect } from "react";
import "./ComparisonPage.css";

const SITE_URL = "https://zapdocs.app";

const NAV_ITEMS = [
  ["/lightning-docs-alternative", "Lightning Docs Alternative"],
  ["/godocs-alternative", "GoDocs Alternative"],
  ["/the-mortgage-office-alternative", "The Mortgage Office Alternative"],
  ["/loan-document-software-comparison", "Compare All Platforms"],
];

function useComparisonSEO(page) {
  useEffect(() => {
    const previousTitle = document.title;
    const undo = [];
    const url = SITE_URL + page.path;

    document.title = page.title;

    function setHeadTag(selector, tagName, attributes) {
      let element = document.head.querySelector(selector);

      if (!element) {
        element = document.createElement(tagName);
        document.head.appendChild(element);
        undo.push(() => element.remove());
      } else {
        const previous = Object.keys(attributes).map((key) => [
          key,
          element.getAttribute(key),
        ]);

        undo.push(() => {
          previous.forEach(([key, value]) => {
            if (value === null) element.removeAttribute(key);
            else element.setAttribute(key, value);
          });
        });
      }

      Object.entries(attributes).forEach(([key, value]) => {
        element.setAttribute(key, value);
      });
    }

    setHeadTag('meta[name="description"]', "meta", {
      name: "description",
      content: page.description,
    });

    setHeadTag('link[rel="canonical"]', "link", {
      rel: "canonical",
      href: url,
    });

    setHeadTag('meta[property="og:title"]', "meta", {
      property: "og:title",
      content: page.title,
    });

    setHeadTag('meta[property="og:description"]', "meta", {
      property: "og:description",
      content: page.description,
    });

    setHeadTag('meta[property="og:url"]', "meta", {
      property: "og:url",
      content: url,
    });

    setHeadTag('meta[name="twitter:title"]', "meta", {
      name: "twitter:title",
      content: page.title,
    });

    setHeadTag('meta[name="twitter:description"]', "meta", {
      name: "twitter:description",
      content: page.description,
    });

    const script = document.createElement("script");

    script.type = "application/ld+json";

    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          "@id": url + "#webpage",
          name: page.title,
          description: page.description,
          url: url,
          inLanguage: "en-US",
          isPartOf: {
            "@type": "WebSite",
            name: "ZapDocs",
            url: SITE_URL + "/",
          },
          publisher: {
            "@type": "Organization",
            name: "ZapDocs",
            url: SITE_URL + "/",
          },
          citation: page.sources.map((source) => source.url),
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: SITE_URL + "/",
            },
            {
              "@type": "ListItem",
              position: 2,
              name: page.breadcrumb,
              item: url,
            },
          ],
        },
      ],
    });

    document.head.appendChild(script);

    return () => {
      script.remove();
      undo.reverse().forEach((restore) => restore());
      document.title = previousTitle;
    };
  }, [page]);
}

export default function ComparisonPage({
  page,
  contactHref = "/contact",
  pricingHref = "/pricing",
}) {
  useComparisonSEO(page);

  const relatedPages = NAV_ITEMS.filter(
    ([path]) => path !== page.path
  );

  return (
    <main className="zdc-page">
      <nav className="zdc-shell zdc-breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{page.breadcrumb}</span>
      </nav>

      <section className="zdc-hero">
        <div className="zdc-shell zdc-hero-grid">
          <div>
            <h1>{page.heading}</h1>

            <p className="zdc-lead">{page.intro}</p>

            <div className="zdc-actions">
              <a
                href={contactHref}
                className="zdc-btn zdc-btn-primary"
              >
                Request a Demo →
              </a>

              <a
                href="#compare"
                className="zdc-btn zdc-btn-light"
              >
                Compare Platforms
              </a>
            </div>

            <p className="zdc-hero-note">
              Business-purpose lending · Document preparation · Professional review
            </p>
          </div>

          <aside className="zdc-fit-panel">
            <p className="zdc-panel-heading">
              Which platform fits your workflow?
            </p>

            {page.fit.map((item) => (
              <div className="zdc-fit-row" key={item.name}>
                <span
                  aria-hidden="true"
                  className={
                    item.name === "ZapDocs"
                      ? "zdc-dot zdc-dot-primary"
                      : "zdc-dot"
                  }
                />

                <div>
                  <strong>{item.name}</strong>
                  <p>{item.text}</p>
                </div>
              </div>
            ))}
          </aside>
        </div>
      </section>

      <section className="zdc-shell zdc-section">
        <div className="zdc-summary">
          <h2>{page.summaryTitle}</h2>
          <p>{page.summary}</p>
        </div>
      </section>

      <section
        className="zdc-shell zdc-section"
        id="compare"
      >
        <h2>{page.tableTitle}</h2>

        <p className="zdc-subtitle">
          Compare the features, purpose and scope of each platform
          before choosing software for your lending business.
        </p>

        <div
          className="zdc-table-scroll"
          role="region"
          aria-label="Platform comparison table"
          tabIndex={0}
        >
          <table className="zdc-table">
            <thead>
              <tr>
                <th scope="col">Category</th>

                {page.columns.map((column) => (
                  <th
                    scope="col"
                    key={column}
                    className={
                      column === "ZapDocs" ? "zdc-highlight" : ""
                    }
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {page.rows.map(([label, ...values],i) => (
                <tr key={label}>
                  <th scope="row"><TileIcon icon={[Scale,Layers,ListChecks][i%3]}/>{label}</th>

                  {values.map((value, index) => (
                    <td
                      key={page.columns[index]}
                      className={
                        page.columns[index] === "ZapDocs"
                          ? "zdc-highlight"
                          : ""
                      }
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="zdc-footnote">
          Features and commercial terms may change. Confirm current
          functionality, pricing and coverage with each provider.
        </p>
      </section>

      <section className="zdc-band">
        <div className="zdc-shell zdc-section">
          <h2>{page.cardsTitle}</h2>

          <div className="zdc-card-grid">
            {page.cards.map((card) => (
              <article className="zdc-card" key={card.title}>
                <h3>{card.title}</h3>
                <p>{card.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="zdc-shell zdc-section">
        <h2>How ZapDocs Works</h2>

        <div className="zdc-workflow">
          <article>
            <span className="zdc-step">1</span>
            <h3>Enter Loan Information</h3>
            <p>
              Capture borrower, lender, property and proposed loan
              information in one centralized loan record.
            </p>
          </article>

          <article>
            <span className="zdc-step">2</span>
            <h3>Generate Documents</h3>
            <p>
              Select an available document package based on the
              transaction and applicable jurisdiction.
            </p>
          </article>

          <article>
            <span className="zdc-step">3</span>
            <h3>Review and Prepare for Closing</h3>
            <p>
              Preview the documents, resolve exceptions and obtain
              the professional review required by the transaction.
            </p>
          </article>
        </div>
      </section>

      <section className="zdc-shell zdc-section zdc-faq">
        <h2>Frequently Asked Questions</h2>

        {page.faqs.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>

      <section className="zdc-shell zdc-section">
        <h2>Explore More Comparisons</h2>

        <div className="zdc-related">
          {relatedPages.map(([path, label]) => (
            <a href={path} key={path}>
              <span>{label}</span>
              <span aria-hidden="true">→</span>
            </a>
          ))}
        </div>
      </section>

      <section
        className="zdc-shell zdc-section zdc-sources"
        id="sources"
      >
        <h2>Sources and Comparison Methodology</h2>

        <p>
          This comparison is published by ZapDocs and is based on
          publicly available product information. It is not an
          independent product review.
        </p>

        <ul>
          {page.sources.map((source) => (
            <li key={source.url}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {source.label}
              </a>
            </li>
          ))}
        </ul>

        <p>
          ZapDocs provides document preparation software, not legal
          advice or loan servicing. Professional review is essential.
          Other product names belong to their respective owners.
          No affiliation is implied.
        </p>
      </section>

      <section className="zdc-shell zdc-last">
        <div className="zdc-cta">
          <div>
            <h2>See How ZapDocs Fits Your Lending Business</h2>

            <p>
              Explore a more streamlined approach to preparing
              private lending documents.
            </p>
          </div>

          <div className="zdc-actions">
            <a
              href={contactHref}
              className="zdc-btn zdc-btn-primary"
            >
              Request a Demo →
            </a>

            <a
              href={pricingHref}
              className="zdc-btn zdc-btn-light"
            >
              View Pricing
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
