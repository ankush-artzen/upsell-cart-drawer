export const PLANS = {
  free: {
    name: "Free",
    price: 0,
    features: [
      "Cart drawer design and header",
      "Announcements",
      "Tiered rewards",
      "Discounts",
      "Recommendations",
      "Cart items",
      "Subscription upgrades",
      "Unlimited upsells",
      "Additional notes",
      "Product add-ons and free gifts",
      "Discount codes",
      "Cart summary",
      "Express payments",
      "Trust badges",
      "Sticky cart and cart analytics",
    ],
  },
  starter: {
    name: "Starter",
    price: 9.99,
    trialDays: 14,
    features: ["Everything in Free"],
  },
  pro: {
    name: "Pro",
    price: 29.99,
    trialDays: 14,
    features: ["Everything in Free", "Priority support"],
  },
} as const;

export type PlanKey = keyof typeof PLANS;
