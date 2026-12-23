import { useEffect } from "react";
import ProductOverview from "./ProductOverview";
import LoanWorkflow from "./LoanWorkflow";
import DocumentGeneration from "./DocumentGeneration";
import TeamWorkspace from "./TeamWorkspace";
import PrivateLenders from "./PrivateLenders";
import LoanOriginators from "./LoanOriginators";
import ServicingTeams from "./ServicingTeams";
import BrokerWorkflows from "./BrokerWorkflows";
import HowItWorks from "./HowItWorks";
import DocumentOutputs from "./DocumentOutputs";
import ProductGuide from "./ProductGuide";
import GettingStarted from "./GettingStarted";
import About from "./About";
import Contact from "./Contact";
import Security from "./Security";
import Updates from "./Updates";
import HelpCenter from "./HelpCenter";
import ContactSupport from "./ContactSupport";

const SITE = "https://zapdocs.app";

const pages = {
  "/platform": [ProductOverview, "Loan Document Automation Platform", "Explore the ZapDocs platform for preparing organized private lending loan documents from a centralized loan record."],
  "/loan-workflow": [LoanWorkflow, "Private Lending Loan Workflow", "See how ZapDocs helps organize loan parties, property information, financing terms and document preparation."],
  "/document-generation": [DocumentGeneration, "How Loan Document Generation Works", "Explore the process of preparing loan documents from saved transaction data and reviewing available document packages."],
  "/team-workspace": [TeamWorkspace, "Loan Document Workspace for Lending Teams", "Explore organized loan records, reusable information and document preparation workflows for lending teams."],
  "/private-lenders": [PrivateLenders, "Document Automation for Private Lenders", "Learn how private real estate lenders can use ZapDocs to prepare and review loan document packages."],
  "/loan-originators": [LoanOriginators, "Document Preparation for Loan Originators", "Explore loan-document preparation workflows for originators working on private real estate financing."],
  "/servicing-teams": [ServicingTeams, "Loan Document Workflows for Servicing Teams", "Explore how organized loan information and document outputs can support coordination with loan servicing teams."],
  "/broker-workflows": [BrokerWorkflows, "Loan Document Workflows for Mortgage Brokers", "Learn about structured loan information and available document preparation workflows for private mortgage brokers."],
  "/how-it-works": [HowItWorks, "How ZapDocs Works", "See how ZapDocs organizes transaction information, prepares documents and supports document review before closing."],
  "/document-outputs": [DocumentOutputs, "Available Loan Document Outputs", "Explore available ZapDocs loan document outputs, including notes, security instruments and related lender paperwork."],
  "/product-guide": [ProductGuide, "ZapDocs Product Guide", "Learn how to use the ZapDocs workspace and explore its loan document preparation workflow."],
  "/getting-started": [GettingStarted, "Getting Started with ZapDocs", "Learn how to get started preparing your first loan record and generating available documents with ZapDocs."],
  "/about": [About, "About ZapDocs", "Learn about ZapDocs and its focus on reducing repetitive loan document preparation for private lenders and mortgage brokers."],
  "/contact": [Contact, "Contact ZapDocs", "Contact ZapDocs to learn about loan document automation, product availability, pricing and demonstrations."],
  "/security": [Security, "ZapDocs Security and Data Handling", "Learn about ZapDocs' approach to workspace access, document data handling and security."],
  "/updates": [Updates, "ZapDocs Product Updates", "Explore ZapDocs product announcements, document workflow updates and feature releases."],
  "/help-center": [HelpCenter, "ZapDocs Help Center", "Find guidance on using the ZapDocs loan document preparation workspace."],
  "/contact-support": [ContactSupport, "Contact ZapDocs Support", "Get help with your ZapDocs account, document preparation workflow or product questions."],
};

function normalizePath(path) {
  return String(path || "/").replace(/\/+$/, "") || "/";
}

export function siteRoute() {
  if (typeof window === "undefined") return null;
  const path = normalizePath(window.location.pathname);
  return Object.prototype.hasOwnProperty.call(pages, path) ? path : null;
}

export default function SitePages({ path }) {
  const normalizedPath = normalizePath(path);
  const entry = pages[normalizedPath];
  const Page = entry?.[0];

  useEffect(() => {
    if (!entry) return;
    const [, name, description] = entry;
    const title = name + " | ZapDocs";
    const canonical = SITE + normalizedPath;
    const originalTitle = document.title;
    const cleanups = [];

    function upsert(selector, tag, attributes) {
      let node = document.head.querySelector(selector);

      if (!node) {
        node = document.createElement(tag);
        document.head.appendChild(node);
        cleanups.push(() => node.remove());
      } else {
        const previous = Object.keys(attributes).map(
          key => [key, node.getAttribute(key)]
        );
        cleanups.push(() => previous.forEach(([key, value]) => {
          if (value === null) node.removeAttribute(key);
          else node.setAttribute(key, value);
        }));
      }

      Object.entries(attributes).forEach(([key, value]) => {
        node.setAttribute(key, value);
      });
    }

    document.title = title;

    upsert('meta[name="description"]', "meta", {
      name: "description", content: description
    });
    upsert('link[rel="canonical"]', "link", {
      rel: "canonical", href: canonical
    });

    [
      ["og:title", title],
      ["og:description", description],
      ["og:url", canonical],
      ["og:type", "website"],
      ["og:site_name", "ZapDocs"],
    ].forEach(([property, content]) => {
      upsert('meta[property="' + property + '"]', "meta", {
        property, content
      });
    });

    [
      ["twitter:title", title],
      ["twitter:description", description],
    ].forEach(([name, content]) => {
      upsert('meta[name="' + name + '"]', "meta", { name, content });
    });

    const schema = document.createElement("script");
    schema.type = "application/ld+json";
    schema.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": canonical + "#webpage",
      name: title,
      description,
      url: canonical,
      inLanguage: "en-US",
      isPartOf: { "@id": SITE + "/#website" },
      publisher: { "@id": SITE + "/#organization" },
    });
    document.head.appendChild(schema);

    return () => {
      schema.remove();
      cleanups.reverse().forEach(cleanup => cleanup());
      document.title = originalTitle;
    };
  }, [entry, normalizedPath]);

  return Page ? <Page key={normalizedPath} /> : null;
}
