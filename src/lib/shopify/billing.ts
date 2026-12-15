import { Session } from "@shopify/shopify-api";
import { adminGraphql } from "@/lib/shopify/admin";
import { PLANS, type PlanKey } from "@/lib/shopify/plans";

export { PLANS, type PlanKey };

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
