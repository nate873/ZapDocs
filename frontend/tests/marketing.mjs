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
 let count=0
 await page.setViewportSize({width,height:920})
 for(const path of paths){
   if(!/<main (class="(zd-library mk|zseo-page|zdc-page)|id="zpr-main")/.test(readFileSync(output+(path==="/"?"/index":path)+".html","utf8")))continue
   count++
   await page.goto("https://zapdocs.app"+path)
   await page.waitForFunction(()=>document.querySelector('link[rel=canonical]:not([data-snapshot])') && document.querySelector("h1"),null,{timeout:5000})
   const issues=await page.evaluate(()=>{
     const problems=[]
     if(document.documentElement.scrollWidth>innerWidth+1)problems.push("overflow "+document.documentElement.scrollWidth)
     for(const sel of ["h1",".zap-beta-banner",".zl-footer"])if(!document.querySelector(sel)?.getBoundingClientRect().height)problems.push(sel)
     if(document.querySelector("h1").getBoundingClientRect().top>460)problems.push("large gap")
     return problems
   })
   if(issues.length)errors.push([path,width,...issues])
   if(process.env.CAPTURE && ["/resources","/tools/hard-money-calculator","/california-loan-documents","/small-lenders","/dossdocs-alternative"].includes(path))await page.screenshot({path:".qa/"+path.split("/").pop()+width+".png"})
   if(path==="/resources"){
     await page.getByRole("button",{name:"Closing",exact:true}).click()
     assert.equal(await page.locator(".mk-cards article").count(),2)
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
 assert(count>=58); console.log(width,count,"checked",errors)
}
assert.deepEqual(errors,[])
}finally{await browser.close()}


