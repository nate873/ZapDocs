// Local-only React fixture. The build stays in memory and the browser has no network access.
import {build} from "vite"
import {chromium} from "playwright-core"
import assert from "node:assert/strict"
import {mkdirSync,writeFileSync} from "node:fs"
import sharp from "sharp"
import {resolve} from "node:path"

const {output}=await build({configFile:false,envFile:false,publicDir:false,logLevel:"error",
  plugins:[{name:"isolated-workspace",enforce:"pre",
    transform(source,id){
      if(id.endsWith("/src/main.jsx"))return `import {createRoot} from "react-dom/client"
        import "./index.css"
        import {LoanWorkspace} from "./App"
        createRoot(document.getElementById("root")).render(<LoanWorkspace user={{id:"demo",email:"demo@example.com",user_metadata:{}}} workspaceAccess={{access_type:"beta",allowed:true}} />)`
      if(id.endsWith("/src/App.jsx"))return source.replace("function LoanWorkspace(","export function LoanWorkspace(")
        .replace(/async function authFetch[\s\S]+?async function apiJson/,"const authFetch=window.fetch.bind(window); async function apiJson")
    }}],build:{write:false,assetsInlineLimit:10000000,rollupOptions:{input:resolve("src/main.jsx")}}})
const bundle=output.find(f=>f.type==="chunk").code
const css=output.filter(f=>f.fileName.endsWith(".css")).map(f=>f.source).join("")
const types=["CA","FL","GA","TN","TX"]
const records=types.map((code,i)=>({
 id:"demo-"+code,label:["Juniper House","Harbor Grove","Meadow Park","Cedar Court","Oak Terrace"][i],
 fields:{STATE:code,PROPERTY_STATE:code,LOAN_NUMBER:"DEMO-10"+i,BORROWER_1:"Demo Properties LLC",PROPERTY_ADDRESS:(100+i)+" Example Way",
 PROPERTY_CITY:["Sacramento","Tampa","Atlanta","Nashville","Austin"][i],LOAN_AMOUNT:String(240000+15000*i),INTEREST_RATE:"9.5", FIRST_PAYMENT:"2026-01-01", PAYMENT_ROWS:[{COUNT:"12"}],
 MATURITY_DATE:i===0?"":new Date(Date.now()+(i===1?-30:i*18)*86400000).toISOString().slice(0,10),LEGAL_DESCRIPTION:i===2?"Demo lot 7":""}
}))
const suggestions={PROPERTY_ADDRESS:["100 Example Way",2],PROPERTY_CITY:["Sacramento",2],PROPERTY_STATE:["CA",2],PROPERTY_ZIP:["95814",2],COUNTY:["Sacramento",4],APN:["000-0000-000",4],TITLE_NUMBER:["SAMPLE-1042",2]}
let writes=0
const generations=[]
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||"msedge"})
try{
 const page=await browser.newPage({viewport:{width:1480,height:1100}})
 page.setDefaultTimeout(4500)
 page.on("pageerror",e=>console.error(e.message))
 await page.route("**/*",route=>{
   const req=route.request(), url=new URL(req.url()),path=url.pathname
   if(url.origin!=="https://fixture.invalid")return route.abort()
   if(path==="/")return route.fulfill({contentType:"text/html",body:'<style>'+css+'</style><div id="root"></div><script type="module" src="/fixture.js"></script>'})
   if(path==="/fixture.js")return route.fulfill({contentType:"application/javascript",body:bundle})
   if(path==="/api/prelim/extract")return route.fulfill({json:{fields:Object.fromEntries(Object.entries(suggestions).map(([k,[value,page]])=>[k,{value,page,evidence:value,can_apply:true}]))}})
   if(path==="/api/loans" && req.method()==="POST"){
     const json={id:"demo-new",label:"New Loan",fields:{STATE:"FL"}}; records.push(json);return route.fulfill({json})
   }
   if(path==="/api/loans")return route.fulfill({json:records})
   if(path.endsWith("/generate")){
     const loan=records.find(r=>path==="/api/loans/"+r.id+"/generate")
     generations.push([loan.id,loan.fields.STATE,loan.fields.LOAN_AMOUNT])
     return route.fulfill({status:422,json:{error:"Fixture stops before rendering"}})
   }
   const json=records.find(r=>path==="/api/loans/"+r.id)
   if(!json)return route.fulfill({json:{}})
   if(req.method()==="PUT"){writes++;Object.assign(json,req.postDataJSON())}
   return route.fulfill({json})
 })
 await page.goto("https://fixture.invalid/")
 const el=s=>page.locator(s)
 const snap=async(name,selector)=>{
   if(!process.env.CAPTURE)return
   await page.waitForTimeout(350)
   const image=await el(selector).screenshot({animations:"disabled"})
   mkdirSync(".qa",{recursive:true})
   writeFileSync(".qa/"+name+".png",image)
   const {width,height}=await sharp(image).metadata()
   console.log(name,width,height)
 }
 await el(".zdp-upload").waitFor()
 await snap("upload",".zdp-upload")
 await snap("dashboard",".zd-dashboard-kpis")
 await el('.zdp-upload input[type=file]').setInputFiles({name:"SAMPLE-DEMONSTRATION-ONLY.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4 DEMO")})
 await el(".zdp-consent input").check()
 await el(".zdp-upload button.zdp-primary").click()
 await el(".zdp-review").waitFor()
 for(const n of [0,4,5])await el(".zdp-field-select input").nth(n).check()
 await el(".zdp-evidence summary").first().click()
 await snap("review",".zdp-review")
 const loans=async()=>{await el(".zd-nav button").filter({hasText:"Loans"}).click();await el("#zd-filter-state").waitFor()}
 const open=async()=>{await el(".zd-portfolio-open").first().click();await el("#zd-loan-state").waitFor()}
 const state=el("#zd-loan-state"), filter=el("#zd-filter-state")
 await loans()
 await snap("portfolio",".zd-portfolio")
 for(const code of types){
   await filter.selectOption(code.toLowerCase())
   assert.equal(await el(".zd-portfolio-open").count(),1)
   assert.match(await filter.locator("option:checked").innerText(),/\(1\)/)
   await open()
   assert.equal(await state.inputValue(),code)
   assert.equal(await el(".zd-sections button").filter({hasText:"Trustee"}).count(),["CA","TN","TX"].includes(code)?1:0)
   if(code==="CA")await snap("editor",".zd-content")
   if(code==="GA"){
     page.once("dialog",dialog=>dialog.dismiss())
     await state.selectOption("FL")
     assert.equal(await state.inputValue(),"GA")
   }
   assert.equal(writes,generations.length)
   await Promise.all([page.waitForResponse(response=>response.url().endsWith("/generate")),el(".zd-actions button").filter({hasText:"Generate Documents"}).click()])
   assert.deepEqual(generations.at(-1),["demo-"+code,code,String(240000+15000*types.indexOf(code))])
   await loans()
 }
 assert.equal(writes,5)
 await page.getByRole("button",{name:/Past maturity/}).click()
 assert.equal(await filter.inputValue(),"all")
 assert.equal(await el(".zd-portfolio-open").count(),1)
 await page.getByRole("button",{name:/Maturing in 90/}).click()
 assert.equal(await el(".zd-portfolio-open").count(),3)
 await page.getByRole("button",{name:/No maturity date/}).click()
 assert.equal(await el(".zd-portfolio-open").count(),1)
 await el(".zd-portfolio-tools input").fill("zzz")
 assert.equal(await el(".zd-portfolio-open").count(),0)
 await page.getByRole("button",{name:"Clear filters"}).click()
 assert.equal(await el(".zd-portfolio-open").count(),5)
 await el(".zd-portfolio-table th button").nth(1).click()
 assert.match(await el(".zd-portfolio-table tbody tr").first().innerText(),/Cedar Court/)
 await filter.focus();await page.keyboard.press("ArrowDown");await page.keyboard.press("Enter")
 assert.equal(await filter.inputValue(),"ca")
 await page.setViewportSize({width:375,height:820})
 assert(await el(".zd-loan-filters").evaluate(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().right<=innerWidth))
 await snap("filters-mobile",".zd-loan-filters")
 await el(".zd-portfolio .zd-toolbar button").click()
 await state.waitFor()
 assert.equal(await state.inputValue(),"FL")
 assert(await state.evaluate(n=>n.getBoundingClientRect().right<=innerWidth))
 await state.focus();await page.keyboard.press("Home");await page.keyboard.press("Enter")
 assert.equal(await state.inputValue(),"CA")
 await el("#zd-loan-label").fill("Fixture saved")
 await page.setViewportSize({width:1480,height:1100})
 await el(".zd-actions button").first().click()
 await page.waitForSelector(".zd-actions button:has-text('Saved')")
 assert.equal(writes,6)
 assert.equal(records.at(-1).fields.STATE,"CA")
 await loans()
 await el(".zd-portfolio-tools input").fill("Fixture saved")
 await open()
 assert.equal(await state.inputValue(),"CA")
 assert.equal(await el("#zd-loan-label").inputValue(),"Fixture saved")
 console.log("Workspace fixture passed")
}finally{await browser.close()}

