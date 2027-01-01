import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Remove build-time page metadata before React takes over navigation.
document.querySelectorAll("[data-snapshot]").forEach(node => node.remove())
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

import { sitePaths } from "./SitePages"
import { SEO_PAGE_PATHS } from "./LoanSeoPages"
import { RESOURCE_PAGE_PATHS } from "./PublicResources"
import { COMPARISON_ROUTES } from "./App"
import { library } from "./Library"
window.dispatchEvent(new CustomEvent("zapdocs:routes", {detail:[
  "/", "/pricing", "/interactive-demo", "/demo", "/privacy", "/terms", "/accessibility",
  ...sitePaths, ...SEO_PAGE_PATHS, ...RESOURCE_PAGE_PATHS,
  ...Object.keys(COMPARISON_ROUTES), ...Object.keys(library)
]}))

import './marketing.css'
import './brand.css'
