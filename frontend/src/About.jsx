import SitePageLayout from "./SitePageLayout";

const page = {
  title: "About ZapDocs",
  path: "/about",
  group: "Company",
  headline: "Automated loan documents for private lenders.",
  lead: "ZapDocs helps private lenders, hard money lenders and mortgage brokers prepare professional loan document drafts from a single loan record, with state-specific templates, AI-assisted preliminary title report extraction and transparent pricing.",
  sections: [
    [
      "Built for private lending",
      "ZapDocs is designed around the needs of private real estate lending professionals. Organize borrower, lender, collateral and financing information in one workspace instead of manually repeating the same details across multiple loan documents."
    ],
    [
      "Automated loan document generation",
      "Prepare available promissory notes, mortgages, deeds of trust, security deeds, closing packages, guaranties and lender disclosures. Reuse saved loan records, review document previews and generate available files for your closing team."
    ],
    [
      "State-specific document packages",
      "ZapDocs supports loan document workflows in California, Florida, Tennessee, Texas and Georgia. California also includes separate editable Mortgage Loan Disclosure Statement RE 882 and RE 885 generators for eligible access. Document availability varies by state, transaction and plan."
    ],
    [
      "AI-powered preliminary title report extraction",
      "Smart Prelim Import helps lenders extract selected property information from a preliminary title report PDF, including the property address, assessor parcel number, county and title order number. Review extracted information before importing selected fields into a supported California, Florida or Tennessee loan draft. Availability depends on workspace access and feature configuration."
    ],
    [
      "Transparent, affordable document pricing",
      "ZapDocs aims to reduce repetitive preparation work and give lending professionals an affordable document automation option. Explore our current plans and compare the cost, scope and availability of document packages before choosing software for your business."
    ],
    [
      "Professional document preparation and review",
      "ZapDocs prepares document drafts from structured loan data. It is software, not a law firm, title service, lending decision engine or loan servicer. Verify the underlying transaction information and obtain appropriate independent professional review before using generated documents."
    ]
  ],
  contact: false,
  steps: [
    "Explore the platform",
    "Try a sample loan",
    "Compare pricing"
  ]
};

export default function About() {
  return <SitePageLayout page={page} />;
}
