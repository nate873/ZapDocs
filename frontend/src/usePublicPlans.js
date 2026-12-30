import {useEffect,useState} from "react"
import {resolvePricingPlans} from "./plans.js"

export function usePublicPlans(){
  const [billing, setBilling] = useState(null);
  const [status, setStatus] = useState("loading");
  useEffect(() => {

    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 10000);
    fetch("/api/billing/plans", { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Pricing unavailable");
        const data = await response.json();
        if (!Array.isArray(data.plans)) throw new Error("Invalid billing response");
        if (active) { setBilling(data); setStatus("ready"); }
      })
      .catch(() => { if (active) setStatus("error"); })
      .finally(() => clearTimeout(timeout));
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, []);

  const plans = resolvePricingPlans(billing);
  return {plans,status}
}
