import {createHash} from "node:crypto"
import {join} from "node:path"
import approved from "./marketing-assets.json" with { type: "json" }
import {readFileSync, readdirSync} from "node:fs"
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    name: "guard-public-assets",
    configResolved({publicDir}) {
      // A screenshot renamed to match an approved file is still private.
      for (const [file,digest] of Object.entries(approved)) {
        const bytes = readFileSync(join(publicDir,"images","marketing",file))
        if (createHash("sha256").update(bytes).digest("hex") !== digest)
          throw new Error("Unreviewed marketing asset: "+file)
      }
      for (const path of readdirSync(publicDir,{recursive:true})) {
        const name=path.split(/[\\/]/).pop()
        if (path.replaceAll("\\","/")==="images/marketing/"+name && Object.hasOwn(approved,name)) continue
        if (path.replaceAll("\\","/").startsWith("images/marketing/") ||
            /^(dashboard-prelim-upload|loan-information|loans-list|prelim-extraction|prelim-page-.*|prelim-all-.*)\./i.test(name) ||
            (/prelim/i.test(name) && /\.(zip|pdf)$/i.test(name))) {
          throw new Error("Keep private references outside public/. Review " + name)
        }
      }
    }
  }],
  build: {
    // Build straight into the folder Flask serves as static files,
    // so `npm run build` + `python app.py` is all that's needed.
    outDir: '../static',
    emptyOutDir: true,
  },
  server: {
    // During development (npm run dev), forward API calls to Flask
    // running on port 5000, so you don't hit CORS issues.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})
