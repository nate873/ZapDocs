// Public product, company and support page registry.
// Keep the existing labels/groups/paths for the Header and shared layout.
// SEO fields are consumed by SitePageLayout; navigation never writes head tags.

export const siteGroups = ["Platform", "Solutions", "Resources", "Company", "Support"];

export const siteLinks = [
  {
    label: "Product overview", path: "/platform", group: "Platform",
    seoTitle: "Loan Document Automation Platform",
    description: "Explore ZapDocs, a private lending document automation platform with saved loan records, state-specific closing drafts and review-first AI prelim import.",
    related: ["/loan-document-software", "/document-generation", "/ai-preliminary-title-report-extraction"],
  },
  {
    label: "Loan workflow", path: "/loan-workflow", group: "Platform",
    seoTitle: "Private Lending Loan Document Workflow",
    description: "See how ZapDocs organizes borrower, lender, collateral and loan terms, then uses saved transaction information to prepare document drafts for review.",
    related: ["/how-it-works", "/document-generation", "/hard-money-loan-document-software"],
  },
  {
    label: "Document generation", path: "/document-generation", group: "Platform",
    seoTitle: "Loan Document Generation Workflow",
    description: "Learn how ZapDocs generates available private lending loan document drafts from saved transaction data and how to review documents before closing.",
    related: ["/loan-document-software", "/document-outputs", "/pricing"],
  },
  {
    label: "Team workspace", path: "/team-workspace", group: "Platform",
    seoTitle: "Loan Document Workspace for Lending Teams",
    description: "Explore how lending teams can organize loan records, reuse transaction information and prepare private lending document drafts in the ZapDocs workspace.",
    related: ["/private-lenders", "/loan-workflow", "/security"],
  },
  {
    label: "Private lenders", path: "/private-lenders", group: "Solutions",
    seoTitle: "Document Automation for Private and Hard Money Lenders",
    description: "Learn how independent private lenders and hard money lending teams can organize loan terms and prepare state-specific closing document drafts with ZapDocs.",
    related: ["/private-lending-software", "/hard-money-loan-document-software", "/pricing"],
  },
  {
    label: "Loan originators", path: "/loan-originators", group: "Solutions",
    seoTitle: "Loan Document Preparation for Loan Originators",
    description: "Explore how private real estate loan originators can organize verified borrower, lender and financing information before preparing documents in ZapDocs.",
    related: ["/loan-workflow", "/business-purpose-loan-documents", "/ai-preliminary-title-report-extraction"],
  },
  {
    label: "Servicing teams", path: "/servicing-teams", group: "Solutions",
    seoTitle: "Loan Document Workflows for Servicing Teams",
    description: "See how organized loan information and document outputs can support handoffs to servicing teams. ZapDocs focuses on document preparation, not servicing.",
    related: ["/document-outputs", "/team-workspace", "/the-mortgage-office-alternative"],
  },
  {
    label: "Broker workflows", path: "/broker-workflows", group: "Solutions",
    seoTitle: "Loan Document Workflows for Private Mortgage Brokers",
    description: "Explore document preparation workflows for private mortgage brokers, including structured loan data and available lender-facing paperwork and disclosures.",
    related: ["/california-mlds-generator", "/business-purpose-loan-documents", "/private-lending-software"],
  },
  {
    label: "How it works", path: "/how-it-works", group: "Resources",
    seoTitle: "How ZapDocs Loan Document Automation Works",
    description: "Follow the ZapDocs document preparation process: enter transaction details, select available state-specific documents and review the generated drafts.",
    related: ["/loan-workflow", "/document-generation", "/getting-started"],
  },
  {
    label: "Document outputs", path: "/document-outputs", group: "Resources",
    seoTitle: "Available Private Lending Loan Document Outputs",
    description: "Explore the types of loan document drafts available in ZapDocs, including promissory notes, security instruments and related lender-facing paperwork.",
    related: ["/loan-document-software", "/california-loan-documents", "/florida-loan-documents"],
  },
  {
    label: "Product guide", path: "/product-guide", group: "Resources",
    seoTitle: "ZapDocs Product Guide",
    description: "Explore the ZapDocs product guide for creating a loan record, preparing available loan documents and reviewing the information used in the output.",
    related: ["/getting-started", "/ai-preliminary-title-report-extraction", "/help-center"],
  },
  {
    label: "Getting started", path: "/getting-started", group: "Resources",
    seoTitle: "Getting Started with ZapDocs",
    description: "Learn how to explore ZapDocs, create a fictional loan record, select an available document package and review your first generated drafts.",
    related: ["/product-guide", "/how-it-works", "/pricing"],
  },
  {
    label: "About ZapDocs", path: "/about", group: "Company",
    seoTitle: "About ZapDocs",
    description: "Meet ZapDocs, a software platform focused on reducing repetitive loan document preparation for private real estate lenders and mortgage brokers.",
    related: ["/platform", "/private-lenders", "/contact"],
  },
  {
    label: "Contact", path: "/contact", group: "Company",
    seoTitle: "Contact ZapDocs",
    description: "Contact ZapDocs about private lending loan document software, product availability, document preparation workflows, pricing or demonstrations.",
    related: ["/pricing", "/demo", "/contact-support"],
  },
  {
    label: "Security", path: "/security", group: "Company",
    seoTitle: "ZapDocs Security and Data Handling",
    description: "Learn about ZapDocs' approach to workspace access, loan document data handling and security. Review available product and privacy information.",
    related: ["/privacy", "/team-workspace", "/contact-support"],
  },
  {
    label: "Updates", path: "/updates", group: "Company",
    seoTitle: "ZapDocs Product Updates",
    description: "Explore ZapDocs product announcements, loan document workflow updates and feature releases. Check current coverage and available features.",
    related: ["/product-guide", "/document-outputs", "/platform"],
  },
  {
    label: "Help center", path: "/help-center", group: "Support",
    seoTitle: "ZapDocs Help Center",
    description: "Find guidance for using the ZapDocs loan document workspace, including getting started, reviewing loan records and finding product support.",
    related: ["/getting-started", "/product-guide", "/contact-support"],
  },
  {
    label: "Contact support", path: "/contact-support", group: "Support",
    seoTitle: "Contact ZapDocs Support",
    description: "Get help with your ZapDocs account, loan document preparation workflow, available document outputs and product questions.",
    related: ["/help-center", "/product-guide", "/contact"],
  },
];

// Cross-links point only to routes already present in App.jsx / LoanSeoPages.jsx.
const extraLinkLabels = {
  "/loan-document-software": "Automated loan document generation software",
  "/private-lending-software": "Private lending software for independent lenders",
  "/hard-money-loan-document-software": "Hard money loan document software",
  "/business-purpose-loan-documents": "Business-purpose loan documents",
  "/ai-preliminary-title-report-extraction": "AI preliminary title report extraction",
  "/california-mlds-generator": "California MLDS RE 882 and RE 885 generator",
  "/california-loan-documents": "California private lending loan documents",
  "/florida-loan-documents": "Florida private lending loan documents",
  "/the-mortgage-office-alternative": "The Mortgage Office alternative",
  "/pricing": "ZapDocs pricing and plans",
  "/demo": "ZapDocs product demonstration",
  "/privacy": "Privacy policy",
};

export function normalizeSitePath(value) {
  return String(value || "/").replace(/\/+$/, "") || "/";
}

const byPath = new Map(siteLinks.map(item => [item.path, item]));

export const SITE_PAGE_PATHS = Object.freeze(siteLinks.map(item => item.path));

export function getSiteLink(path) {
  return byPath.get(normalizeSitePath(path));
}

export function getRelatedSiteLinks(path) {
  const current = getSiteLink(path);
  if (!current) return [];

  const normalizedPath = normalizeSitePath(path);
  return [...new Set(current.related || [])]
    .filter(url => url !== normalizedPath)
    .map(url => [
      url,
      getSiteLink(url)?.label ||
        (Object.prototype.hasOwnProperty.call(extraLinkLabels, url)
          ? extraLinkLabels[url] : null),
    ])
    .filter(([, label]) => Boolean(label));
}
