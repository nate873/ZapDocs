# ZapDocs editorial desk

Use the existing /resources URLs. The publication directory reads guides.js and FieldNotes.js. Add a dated issue or a single record to fieldNotes. Its body is an array containing the icon group, title, answer, intake guidance, checks, fictional example, a source pair and a related internal path. Use a unique slug, real release date, category, image and alt text. The image is a numeric Pexels asset ID or an approved marketing basename. Only published records are registered. Keep unpublished sensitive material outside the client bundle. Review the order of the featured story in Library.jsx when changing the lead.

Example for a future issue

```js
{
  slug: "replace-with-reviewed-slug",
  category: "Market reports",
  status: "draft",
  publishedAt: null,
  image: null,
  alt: "",
  body: ["Operations", "Headline", "Finding with scope", "Inputs and method",
    "Limitations", "Worked illustration", ["Source name", "Source URL"], "/tools"]
}
```

## Monthly or quarterly market report

- Record the period, publication date, data vintage, geographic scope and responsible editor.
- Name the original data owner, URL, series identifier, access date, units, frequency and revision policy. Keep the raw release and calculation workbook in the editorial archive.
- Define population and exclusions, sample size, seasonal treatment, period comparison and rounding. Distinguish percentage points from relative changes. Check the denominator independently.
- Lead with one sourced finding. Explain where it applies and what the series cannot establish. Identify estimates, revisions, coverage bias and missing observations.
- Separate policy rates from private loan rates. Identify the issuing central bank, meeting date, release and exact observation window. Do not infer private originations from public mortgage data.
- For a state edition, identify the property geography and show the national benchmark on the same basis. Suppress small cells that could reveal individual transactions.

## Product, company or case study

Document the release date, available plans, limitations, tested steps and a sanitized screenshot. For a case study keep written publication consent, approved wording, measured baseline, period, calculation and customer signoff. For news record the original announcement, date, scope, affected users and verified contact. Do not publish customer data or speculative partnerships.

## Review and image provenance

Legal and financial guidance needs qualified review before release. Recheck the linked forms, titles, state workflows, sample contents, vendor pages, current pricing and approval of ZapDocs as the organizational byline. Record any corrections and actual publication date before deploying a new issue.

The JPEGs and their 480px WebP derivatives in public/images/insights come from [Pexels](https://www.pexels.com/license/), retrieved January 1, 2027. Stock models illustrate topics and do not represent customers. Each file uses the source photo number. The matching direct sources follow.

- [Pexels photo 106399](https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg)
- [Pexels photo 1396132](https://images.pexels.com/photos/1396132/pexels-photo-1396132.jpeg)
- [Pexels photo 1642125](https://images.pexels.com/photos/1642125/pexels-photo-1642125.jpeg)
- [Pexels photo 1643389](https://images.pexels.com/photos/1643389/pexels-photo-1643389.jpeg)
- [Pexels photo 209251](https://images.pexels.com/photos/209251/pexels-photo-209251.jpeg)
- [Pexels photo 259588](https://images.pexels.com/photos/259588/pexels-photo-259588.jpeg)
- [Pexels photo 271667](https://images.pexels.com/photos/271667/pexels-photo-271667.jpeg)
- [Pexels photo 280229](https://images.pexels.com/photos/280229/pexels-photo-280229.jpeg)
- [Pexels photo 3184291](https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg)
- [Pexels photo 3184339](https://images.pexels.com/photos/3184339/pexels-photo-3184339.jpeg)
- [Pexels photo 3184418](https://images.pexels.com/photos/3184418/pexels-photo-3184418.jpeg)
- [Pexels photo 3184465](https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg)
- [Pexels photo 323705](https://images.pexels.com/photos/323705/pexels-photo-323705.jpeg)
- [Pexels photo 323780](https://images.pexels.com/photos/323780/pexels-photo-323780.jpeg)
- [Pexels photo 3760067](https://images.pexels.com/photos/3760067/pexels-photo-3760067.jpeg)
- [Pexels photo 439391](https://images.pexels.com/photos/439391/pexels-photo-439391.jpeg)
- [Pexels photo 5849563](https://images.pexels.com/photos/5849563/pexels-photo-5849563.jpeg)
- [Pexels photo 669615](https://images.pexels.com/photos/669615/pexels-photo-669615.jpeg)
- [Pexels photo 7578895](https://images.pexels.com/photos/7578895/pexels-photo-7578895.jpeg)
- [Pexels photo 7688336](https://images.pexels.com/photos/7688336/pexels-photo-7688336.jpeg)

Product imagery uses the existing reviewed ZapDocs assets in public/images/marketing. The samples in public/images/samples are watermarked Word page renders from local California templates and the four state combined files. Fictional data includes Example Borrower LLC and Example Capital LLC. Page breaks were inserted for isolated previews. Some optional entries remain blank or say Example. The California servicing and disclosure pages illustrate the shared standalone workflows. Never publish the editable source or the local review copies. Verify every replacement visually before updating sample-assets.json.
