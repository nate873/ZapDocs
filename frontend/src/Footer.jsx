import { ZapDocsLogo } from "./Header.jsx";
import "./Footer.css";

export default function Footer({ stateGuides, onLaunch, onLegal }) {
  return (
    <footer className="zl-footer">
      <div className="zl-footer-main">
        <div className="zl-footer-cta">
          <a href="/" aria-label="ZapDocs home"><ZapDocsLogo width={165} height={46} /></a>
          <p className="zl-footer-cta-note">Loan document automation for private lenders.</p>
          <button className="zl-footer-trial" onClick={() => window.location.assign("/signup")}>Create account</button>
          <button className="zl-footer-link zl-footer-open" onClick={onLaunch}>Open ZapDocs <span aria-hidden="true">→</span></button>
        </div>

        <nav className="zl-footer-col" aria-label="Platform">
          <h4>Platform</h4>
          <div className="zl-footer-links">
            <a className="zl-footer-link" href="/tools">Free tools</a>
            <a className="zl-footer-link" href="/resources">ZapDocs Insights</a>
            <a className="zl-footer-link" href="/dossdocs-alternative">DossDocs alternative</a>
            <a className="zl-footer-link" href="/platform">Product overview</a>
            <a className="zl-footer-link" href="/features">Features</a>
            <a className="zl-footer-link" href="/loan-workflow">Loan workflow</a>
            <a className="zl-footer-link" href="/document-generation">Document generation</a>
            <a className="zl-footer-link" href="/team-workspace">Team workspace</a>
            <a className="zl-footer-link" href="/ai-preliminary-title-report-extraction">AI prelim extraction</a>
          </div>
        </nav>

        <nav className="zl-footer-col" aria-label="Solutions">
          <h4>Solutions</h4>
          <div className="zl-footer-links">
            <a className="zl-footer-link" href="/private-lenders">Private lenders</a>
            <a className="zl-footer-link" href="/loan-originators">Loan originators</a>
            <a className="zl-footer-link" href="/servicing-teams">Servicing teams</a>
            <a className="zl-footer-link" href="/broker-workflows">Broker workflows</a>
          </div>
        </nav>

        <nav className="zl-footer-col" aria-label="Resources">
          <h4>Resources</h4>
          <div className="zl-footer-links">
            <a className="zl-footer-link" href="/how-it-works">How it works</a>
            <a className="zl-footer-link" href="/document-outputs">Document outputs</a>
            <a className="zl-footer-link" href="/sample-documents">Sample document library</a>
            <a className="zl-footer-link" href="/product-guide">Product guide</a>
            <a className="zl-footer-link" href="/getting-started">Getting started</a>
          </div>
        </nav>

        <nav className="zl-footer-col" aria-label="Company and support">
          <h4>Company &amp; support</h4>
          <div className="zl-footer-links">
            <a className="zl-footer-link" href="/about">About ZapDocs</a>
            <a className="zl-footer-link" href="/contact">Contact</a>
            <a className="zl-footer-link" href="/security">Security</a>
            <a className="zl-footer-link" href="/updates">Updates</a>
            <a className="zl-footer-link" href="/help-center">Help center</a>
            <a className="zl-footer-link" href="/contact-support">Contact support</a>
            <a className="zl-footer-link" href="mailto:info@zapdocs.app">info@zapdocs.app</a>
            <a className="zl-footer-link" href="tel:+18188056233">(818-805-6233)</a>
          </div>
        </nav>
      </div>

      <div className="zl-footer-directory">
        <nav className="zl-footer-directory-row" aria-label="Loan software guides">
          <h4>Loan software</h4>
          <div className="zl-footer-inline-links">
            <a className="zl-footer-link" href="/loan-document-software">Automated loan documents</a>
            <a className="zl-footer-link" href="/hard-money-loan-document-software">Hard money loan software</a>
            <a className="zl-footer-link" href="/private-lending-software">Private lending software</a>
            <a className="zl-footer-link" href="/commercial-loan-document-software">Commercial loan document software</a>
          </div>
        </nav>
        <nav className="zl-footer-directory-row" aria-label="State loan document guides">
          <h4>State guides</h4>
          <div className="zl-footer-inline-links">
            <a className="zl-footer-link" href="/supported-states">All supported states</a>
            {stateGuides.map(([href,label]) => <a key={href} className="zl-footer-link" href={href}>{label}</a>)}
          </div>
        </nav>
        <nav className="zl-footer-directory-row" aria-label="Software comparisons">
          <h4>Comparisons</h4>
          <div className="zl-footer-inline-links">
            <a className="zl-footer-link" href="/loan-document-software-comparison">Compare loan software</a>
            <a className="zl-footer-link" href="/lightning-docs-alternative">Lightning Docs alternative</a>
            <a className="zl-footer-link" href="/godocs-alternative">GoDocs alternative</a>
            <a className="zl-footer-link" href="/the-mortgage-office-alternative">The Mortgage Office alternative</a>
            <a className="zl-footer-link" href="/automate-loan-docs-alternative">Automate Loan Docs alternative</a>
            <a className="zl-footer-link" href="/docmagic-alternative">DocMagic alternative</a>
          </div>
        </nav>
      </div>

      <div className="zl-footer-bottom">
        <div className="zl-footer-bottom-inner">
          <div className="zl-footer-legal">
            <span>© 2026 ZapDocs. All rights reserved.</span>
            <span>·</span>
            <button type="button" onClick={() => onLegal("/terms")}>Terms</button>
            <span>·</span>
            <button type="button" onClick={() => onLegal("/privacy")}>Privacy Policy</button>
            <span>·</span>
            <button type="button" onClick={() => onLegal("/accessibility")}>Accessibility</button>
          </div>

          <div className="zl-footer-socials" aria-label="Social links">
            <button className="zl-social" type="button" aria-label="LinkedIn">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M6.5 8.2H3.3V21h3.2V8.2ZM4.9 3A1.9 1.9 0 1 0 5 6.8 1.9 1.9 0 0 0 4.9 3ZM21 13.7c0-3.9-2.1-5.8-4.9-5.8-2.3 0-3.3 1.2-3.9 2.1V8.2H9V21h3.2v-6.3c0-1.7.3-3.3 2.4-3.3 2 0 2.1 1.9 2.1 3.4V21H20l1-7.3Z"/>
              </svg>
            </button>
            <button className="zl-social" type="button" aria-label="X">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 4l16 16M20 4L4 20"/>
              </svg>
            </button>
            <button className="zl-social" type="button" aria-label="Instagram">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="3.5" y="3.5" width="17" height="17" rx="5"/>
                <circle cx="12" cy="12" r="4"/>
                <circle cx="17.5" cy="6.7" r="1" fill="currentColor" stroke="none"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
