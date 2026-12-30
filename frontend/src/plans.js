// Proposed commercial pricing from the ZapDocs Pricing & FAQ guide.
// A plan is purchasable only when the existing billing API confirms live checkout.
const PLANS = [
  { id: "pay_as_you_go", name: "Pay As You Go", rate: 99, limit: null, unit: "package",
    audience: "For occasional transactions.", features: ["One new loan document package per purchase", "No monthly subscription under the proposed plan"] },
  { id: "professional", name: "Professional", rate: 399, limit: 10, unit: "month",
    audience: "For active, independent lenders.", features: ["Saved loan records", "Loan document preparation workspace"] },
  { id: "business", name: "Business", rate: 799, limit: 25, unit: "month",
    audience: "For higher-volume lending teams.", features: ["Saved loan records", "Loan document preparation workspace"] },
];

function configuredPlan(data, proposed) {
  if (data?.mode !== "live" || data?.checkout_enabled !== true || !Array.isArray(data.plans)) return null;
  const plan = data.plans.find(item => item && item.id === proposed.id);
  if (!plan || !Number.isSafeInteger(plan.amount) || plan.amount <= 0) return null;
  if (proposed.id === "pay_as_you_go" && plan.billing_type !== "payment") return null;
  if (proposed.id !== "pay_as_you_go" && plan.billing_type && plan.billing_type !== "subscription") return null;
  if (plan.currency && String(plan.currency).toLowerCase() !== "usd") return null;
  if (plan.enabled === false || plan.available === false) return null;
  return plan;
}

export function resolvePricingPlans(data) {
  return PLANS.map(proposed => {
    const live = configuredPlan(data, proposed);
    const limit = live
      ? (Number.isSafeInteger(live.monthly_limit) && live.monthly_limit > 0 ? live.monthly_limit : null)
      : proposed.limit;
    return { ...proposed, rate: live ? live.amount / 100 : proposed.rate,
      limit: proposed.id === "pay_as_you_go" ? null : limit, live: Boolean(live),
      proposedLimit: proposed.limit };
  });
}

export function estimatePlanCost(plan, volume) {
  if (!plan || !Number.isSafeInteger(volume) || volume < 1) return null;
  if (plan.id === "pay_as_you_go") return plan.rate * volume;
  if (!Number.isSafeInteger(plan.limit) || volume > plan.limit) return null;
  return plan.rate;
}

