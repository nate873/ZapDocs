# ZapDocs marketing and loan controls

Run these commands from webapp/frontend. The browser tests use Playwright Core and installed Edge by default. Set BROWSER_CHANNEL to chrome to use installed Chrome. Both test suites intercept requests locally.

```powershell
npm.cmd run dev
# In another terminal, or after stopping Vite
npm.cmd test
npm.cmd run lint
npm.cmd run test:marketing
npm.cmd run test:workspace
python tests/test_delivery.py
```

The build writes ../static, including the prerendered public HTML and sitemap. The Flask test needs Flask and the built files. Review the homepage, /platform, /features, /ai-preliminary-title-report-extraction, /supported-states, /pricing and /resources. Check the source of each page for its metadata. The dev server uses client rendering.

## Editing

- src/brand.css defines the public tokens under .zd-public. App.jsx applies the scope only on public screens. src/Marketing.jsx contains the product frame, sample documents and shared marketing components. src/SmartPrelim.jsx shows the source and review example.
- src/coverage.js supplies product coverage. StateArt.jsx and statePaths.js share the existing map outlines with the homepage. Confirm product coverage and workspace actions separately. The current Smart Prelim draft selector lists CA, FL and TN. Standalone servicing and lender disclosure downloads are enabled for CA and FL. Changing the marketing table cannot grant access.
- src/Library.jsx owns the existing URLs. Keep article bodies in src/guides.js and assign each slug to one topic in src/Insights.jsx. The initial collection retains its existing December 30, 2026 date and ZapDocs byline. Check editorial dates before releasing new content. Provide reviewed dates for future articles individually and synchronize the visible byline and Article metadata. No duplicate blog routes are needed.
- src/LoanStateSelect.jsx and src/loanState.css handle the two workspace controls. Keep the editor bound to fields.STATE and handleChange. Portfolio state and maturity share portfolioTab. The controls do not own a second filter or loan state.
- Pricing.jsx displays per-package division only when the live monthly rate and included package limit are both known. Verify account and transaction eligibility separately.

## Private references and demos

Keep original reports, screenshots and archives outside Git and the public folder. Vite copies public files even when Git ignores them. The filename guard in vite.config.js provides a secondary check. Review content manually before adding any image.

Set $env:CAPTURE='1' before browser tests to write local previews into ignored .qa. The workspace fixture uses fictional data for testing. It does not produce the public images.

The six screenshot and report WebPs in public/images/marketing are lossless, full-frame exports of the supplied PNGs. The three overlapping document images use the supplied first pages rendered at 216 dpi. The file named note example.pdf contains the Florida mortgage. The other two documents are a deed of trust and a loan and security agreement.

Use approved examples and preserve their original formatting. Review the output for names, identifiers, signatures, addresses, parcel descriptions and terms. Only after review, update the matching SHA-256 digest in marketing-assets.json. Vite checks the allowlist before copying public assets. Run npm test and npm run test:marketing to check rendering, links and decoded image sizes.
