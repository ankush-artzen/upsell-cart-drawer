import { Session } from "@shopify/shopify-api";
import { adminGraphql } from "@/lib/shopify/admin";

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

const CREATE_SUBSCRIPTION = `#graphql
  mutation AppSubscriptionCreate(
    $name: String!
    $returnUrl: URL!
    $trialDays: Int
    $lineItems: [AppSubscriptionLineItemInput!]!
  ) {
    appSubscriptionCreate(
      name: $name
      returnUrl: $returnUrl
      trialDays: $trialDays
      test: true
      lineItems: $lineItems
    ) {
      confirmationUrl
      appSubscription {
        id
        status
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export async function createSubscription(
  session: Session,
  plan: Exclude<PlanKey, "free">,
  returnUrl: string,
) {
  const planConfig = PLANS[plan];
  const data = await adminGraphql<{
    appSubscriptionCreate: {
      confirmationUrl: string | null;
      appSubscription: { id: string; status: string } | null;
      userErrors: Array<{ field: string[] | null; message: string }>;
    };
  }>(session, CREATE_SUBSCRIPTION, {
    name: `UpCart ${planConfig.name}`,
    returnUrl,
    trialDays: planConfig.trialDays,
    lineItems: [
      {
        plan: {
          appRecurringPricingDetails: {
            price: { amount: planConfig.price, currencyCode: "USD" },
            interval: "EVERY_30_DAYS",
          },
        },
      },
    ],
  });

  return data.appSubscriptionCreate;
}
