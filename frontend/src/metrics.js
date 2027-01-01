// Host can listen after consent. Never emit URLs, IDs, form values or loan inputs.
export function track(event, source="direct"){
  if(navigator.globalPrivacyControl || navigator.doNotTrack==="1") return
  window.dispatchEvent(new CustomEvent("zapdocs:metric",{detail:{event,source}}))
}
export function visit(screen){
  if(["admin","app","not-found"].includes(screen)) return
  const event={"/interactive-demo":"demo_opened","/demo":"booking_started","/signup":"signup_started"}[screen]
  if(typeof event==="string") track(event)
  if(screen?.startsWith("/resources/")) track("article_viewed")
  if(document.referrer && new URL(document.referrer).origin===location.origin && screen!=="/pricing") return
  const host=document.referrer ? new URL(document.referrer).hostname : ""
  const source=/(^|\.)(chatgpt\.com|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/.test(host) ? "ai" :
    /(^|\.)(google|bing|duckduckgo)\.[a-z.]+$/.test(host) ? "organic" : host?"referral":"direct"
  track(screen==="/pricing"?"pricing_visit":"public_visit",source)
}
