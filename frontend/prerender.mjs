import { JSDOM } from "jsdom"
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { pathToFileURL } from "node:url"
import { dirname } from "node:path"
import assert from "node:assert/strict"
import { setTimeout as wait } from "node:timers/promises"

const base = "https://zapdocs.app"
const output = "../static"
const html = readFileSync(output+"/index.html","utf8")
const { window } = new JSDOM(html, {url:base, pretendToBeVisual:true})
const { document } = window
for (const key of ["window","document","location","history","localStorage","sessionStorage","HTMLElement","Node","CustomEvent","Event","MutationObserver","requestAnimationFrame","cancelAnimationFrame","getComputedStyle","navigator"]) {
  Object.defineProperty(globalThis,key,{value:window[key], configurable:true})
}
// Render only signed-out, offline content. No Supabase, billing or browser storage from real sessions.
window.scrollTo = () => {}
window.matchMedia = () => ({ matches:false, addEventListener(){},removeEventListener(){} })
globalThis.fetch = window.fetch = async () => { throw Error("Offline build") }
globalThis.IntersectionObserver = window.IntersectionObserver = class { observe(){} disconnect(){} unobserve(){} }
let paths
window.addEventListener("zapdocs:routes",e=>{paths=e.detail})
const script = document.querySelector("script[type=module]").getAttribute("src")
await import(pathToFileURL(output+script))
assert.equal(new Set(paths).size,paths.length)
const privatePaths = ["/signup","/beta","/free-trial","/app","/admin"]
const links = new Set()
const graph = new Map()
const intents = []
const titles = new Set(), descriptions = new Set()
const write = (file,body) => {
  mkdirSync(dirname(output+file),{recursive:true})
  writeFileSync(output+file,body)
}
write("/workspace.html",html.replace("index, follow","noindex, follow"))
for(const path of paths){
  window.history.replaceState({}, "", path)
  window.dispatchEvent(new window.PopStateEvent("popstate"))
  const canonical = base+path
  for(let i=0;i<50 && document.querySelector('link[rel=canonical]')?.href!==canonical;i++) await wait(10)
  await wait(15)
  const one = selector=>{
    const matches=document.querySelectorAll(selector)
    assert.equal(matches.length,1,path+" "+selector)
    return matches[0]
  }
  assert.equal(one("link[rel=canonical]").href,canonical,path)
  assert.equal(one("meta[property='og:url']").content,canonical)
  assert.equal(one("meta[name=robots]").content,"index, follow")
  const title=one("head title").textContent.trim(), desc=one("meta[name=description]").content
  assert.equal(one("meta[property='og:title']").content,title,path)
  assert.equal(one("meta[property='og:description']").content,desc,path)
  assert.equal(one("meta[name='twitter:title']").content,title,path)
  assert.equal(one("meta[name='twitter:description']").content,desc,path)
  if(path==="/"){
    assert.equal(title,"Private & Hard Money Loan Document Software | ZapDocs")
    assert.equal(one("h1").textContent,"Loan Document Software for Private & Hard Money Lenders")
  }
  if(path.startsWith("/tools/")){
    assert(one(".zd-result").textContent.includes(path.endsWith("value-calculator")?"%":"$"),path)
    assert(document.querySelectorAll(".zd-library input").length>=2)
  }
  if(path.startsWith("/resources/")) assert.equal(one("meta[property='og:type']").content,"article")
  intents.push([path,title.replace(/ \| ZapDocs$/,"")])
  assert(title && !titles.has(title),path+" "+title)
  assert(desc && !descriptions.has(desc),path+" "+desc)
  titles.add(title); descriptions.add(desc)
  assert(one("h1").textContent.trim(),path)
  graph.set(path,[])
  for(const a of document.querySelectorAll("a[href]")){
    const url=new URL(a.href,canonical)
    if(url.origin===base && url.pathname.startsWith("/images/marketing/")){
      assert(readFileSync(output+url.pathname).length>0,path+" image link")
    } else if(url.origin===base){
      const target=url.pathname.replace(/\/$/,"")||"/"
      links.add(target)
      graph.get(path).push(target)
    }
  }
  for(const img of document.querySelectorAll('img[src^="/images/"]')){
    assert(img.alt && Number(img.getAttribute("width"))>0 && Number(img.getAttribute("height"))>0,path+" "+img.outerHTML)
    assert(readFileSync(output+new URL(img.src).pathname).length>0)
  }
  const copy=document.documentElement.cloneNode(true)
  for(const node of copy.querySelectorAll("head script[type='application/ld+json']")){
    const data=JSON.parse(node.textContent)
    if(data["@graph"]?.[0]?.["@type"]!=="Organization") node.setAttribute("data-snapshot","")
  }
  for(const node of copy.querySelectorAll("head link[rel=canonical],head meta[property='og:url']")) node.setAttribute("data-snapshot","")
  write(path==="/"?"/index.html":path+".html","<!doctype html>\n"+copy.outerHTML)
  // Exercise the React handlers after the snapshot so test inputs never ship.
  if(path.startsWith("/tools/") || path==="/resources"){
    const search=path==="/resources"
    const input=document.querySelector(".zd-library input")
    const output=search?null:one(".zd-result")
    const before=output?.textContent
    const setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,"value").set
    setter.call(input,search?"RE 882":"3")
    input.dispatchEvent(new window.Event("input",{bubbles:true}))
    await wait(20)
    if(search) assert(one(".zd-grid article").textContent.includes("RE 882"))
    else assert.notEqual(output.textContent,before,path)
  }
}
const reachable=new Set(["/"])
for(const path of reachable) for(const target of graph.get(path)||[]) reachable.add(target)
assert.deepEqual(paths.filter(p=>!reachable.has(p)),[],"Orphaned routes")
if(process.argv.includes("--intents")) writeFileSync("page-intents.md",
  "# Public page targets\n\n| URL | Search intent |\n|---|---|\n"+
  intents.map(([path,label])=>"| ["+path+"]("+base+path+") | "+label.replaceAll("|","–")+" |").join("\n")+"\n")
const missing=[...links].filter(p=>!paths.includes(p)&&!privatePaths.includes(p))
assert.deepEqual(missing,[])
const map='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+paths.map(p=>"  <url><loc>"+base+p+"</loc></url>").join("\n")+"\n</urlset>\n"
write("/sitemap.xml",map)
assert.deepEqual([...readFileSync(output+"/sitemap.xml","utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]),paths.map(p=>base+p))
console.log("Verified",paths.length,"rendered routes, metadata, sitemap and",links.size,"internal destinations")
window.close()
process.exit(0)

