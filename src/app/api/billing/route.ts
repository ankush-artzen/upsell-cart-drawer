import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import { PLANS } from "@/lib/shopify/billing";

export async function GET(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const billing = auth.shopRecord!.billing;
  return Response.json({
    subscription: billing
      ? {
          plan: billing.plan,
          status: billing.status,
          shopifySubscriptionId: billing.shopifySubscriptionId,
          trialEndsAt: billing.trialEndsAt?.toISOString() || null,
          currentPeriodEnd: billing.currentPeriodEnd?.toISOString() || null,
        }
      : {
          plan: "free",
          status: "active",
          shopifySubscriptionId: null,
          trialEndsAt: null,
          currentPeriodEnd: null,
        },
    plans: PLANS,
    shop: {
      domain: auth.shopRecord!.shopDomain,
      name: auth.shopRecord!.name,
      currencyCode: auth.shopRecord!.currencyCode,
    },
  });
}
