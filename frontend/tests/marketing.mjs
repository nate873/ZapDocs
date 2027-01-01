import {chromium} from "playwright-core"
import {readFileSync,existsSync} from "node:fs"
import {resolve} from "node:path"
import assert from "node:assert/strict"
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||"msedge",headless:true})
const output=resolve("../static")
const paths=[...readFileSync(output+"/sitemap.xml","utf8").matchAll(/zapdocs\.app(.*?)<\/loc>/g)].map(m=>m[1])
const errors=[]
try{
const page=await browser.newPage()
page.on("pageerror",e=>errors.push([page.url(),e.message]))
await page.route("**/*",route=>{
 const u=new URL(route.request().url())
 if(u.origin!=="https://zapdocs.app")return route.abort()
 const file=output+(u.pathname==="/"?"/index.html":paths.includes(u.pathname)?u.pathname+".html":u.pathname)
 return existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404,body:"{}"})
})
for(const width of [1440,375]){
 const loaded=new Set()
 let count=0
 await page.setViewportSize({width,height:920})
 for(const path of paths){

   count++
   await page.goto("https://zapdocs.app"+path)
   await page.waitForFunction(()=>document.querySelector('link[rel=canonical]:not([data-snapshot])') && document.querySelector("h1"),null,{timeout:5000})
   const images=await page.evaluate(()=>Promise.all([...document.images].filter(img=>img.src.includes("/images/marketing/")).map(async img=>{
     img.loading="eager"
     await img.decode()
     if(!img.naturalWidth || img.naturalWidth!==Number(img.getAttribute("width")) || img.naturalHeight!==Number(img.getAttribute("height"))) throw Error(img.src)
     return new URL(img.src).pathname.split("/").pop()
   })))
   images.forEach(file=>loaded.add(file))
   if(path==="/")assert.equal(await page.locator(".zl-hero-doc-gallery img").count(),3)
   const issues=await page.evaluate(()=>{
     const problems=[]
     if(document.documentElement.scrollWidth>innerWidth+1)problems.push("overflow "+document.documentElement.scrollWidth)
     for(const sel of ["h1",".zap-beta-banner",".zl-footer"])if(!document.querySelector(sel)?.getBoundingClientRect().height)problems.push(sel)
     if(document.querySelector("h1").getBoundingClientRect().top>600)problems.push("large gap")
     return problems
   })
   if(issues.length)errors.push([path,width,...issues])
   if(process.env.CAPTURE && ["/","/pricing","/features","/platform","/supported-states","/loan-workflow","/ai-preliminary-title-report-extraction","/resources","/tools/hard-money-calculator","/california-loan-documents","/small-lenders","/dossdocs-alternative"].includes(path))await page.screenshot({path:".qa/"+(path.split("/").pop()||"home")+width+".png"})
   await page.evaluate(()=>Promise.all([...document.querySelectorAll(".journal-img")].map(img=>{
     img.loading="eager"
     return img.decode()
   })))
   if(path==="/pay-per-loan-document-software"){
     const input=page.locator("#package-cost input")
     await input.fill("0")
     assert(await page.getByText(/Enter a whole number/).isVisible())
     await input.fill("2")
     assert.equal(await page.locator("#package-cost tbody tr").count(),3)
   }
   if(path==="/interactive-demo"){
     await page.locator(".zid-panel button[type=submit]").click()
     await page.locator(".zid-doc-option").last().click()
     await page.getByRole("button",{name:/Enlarge preview/}).click()
     assert(await page.locator("dialog").isVisible())
     await page.keyboard.press("Escape")
   }
   if(path==="/sample-documents"){
     for(const tab of await page.locator(".sample-pages button").all()){
       await tab.click()
       for(const detail of await page.locator(".sample-pages details").all()){
         await detail.locator("summary").click()
         await detail.locator("img").evaluate(img=>{img.loading="eager";return img.decode()})
       }
     }
   }
   if(path==="/resources"){
     await page.getByRole("button",{name:/Load more guides/}).click()
     assert.equal(await page.locator(".journal-grid article").count(),18)
     await page.locator(".journal-sort select").selectOption("oldest")
     assert.equal(await page.locator(".journal-grid time").first().textContent(),"2026-12-30")
     await page.getByRole("button",{name:"Title & escrow",exact:true}).click()
     assert.equal(await page.locator(".mk-cards article").count(),2)
     await page.getByRole("searchbox").fill("RE 882")
     assert.equal(await page.locator(".mk-cards article").count(),0)
     await page.getByRole("button",{name:"All topics"}).click()
     await page.getByRole("searchbox").fill("RE 882")
     assert.equal(await page.locator(".mk-cards article").count(),1)
   }
   if(path.startsWith("/tools/")){
     const result=page.locator(".zd-result strong")
     const initial=await result.innerText()
     await page.locator(".mk-fields input").first().fill("3")
     assert.notEqual(await result.innerText(),initial)
     await page.getByRole("button",{name:"Reset"}).click()
     assert.equal(await result.innerText(),initial)
   }
 }
 assert.deepEqual([...loaded].sort(),Object.keys(JSON.parse(readFileSync("marketing-assets.json","utf8"))).sort())
 assert.equal(count,paths.length); console.log(width,count,"checked",loaded.size,"images decoded",errors)
}
assert.deepEqual(errors,[])
}finally{await browser.close()}
