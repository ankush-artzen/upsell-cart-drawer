import { NextRequest } from "next/server";
import prisma from "@/lib/db/prisma";
import { collapseShopDomain, normalizeShopDomain } from "@/lib/shopify/shop-record";

/**
 * Return URL after Shopify subscription confirmation.
 * Activates pending subscription when charge_id / shop params are present.
 */
export async function GET(req: NextRequest) {
  const shop = req.nextUrl.searchParams.get("shop");
  const chargeId = req.nextUrl.searchParams.get("charge_id");
  const plan = req.nextUrl.searchParams.get("plan");

  if (!shop) {
    return Response.redirect(new URL("/", req.url));
  }

  const shopRecord = await collapseShopDomain(normalizeShopDomain(shop));

  if (shopRecord?.billing && chargeId) {
    await prisma.billingSubscription.update({
      where: { shopId: shopRecord.id },
      data: {
        status: "active",
        plan: plan === "pro" || plan === "starter" ? plan : shopRecord.billing.plan,
        shopifySubscriptionId: chargeId.startsWith("gid://")
          ? chargeId
          : `gid://shopify/AppSubscription/${chargeId}`,
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
  }

  const appUrl = process.env.SHOPIFY_APP_URL || process.env.HOST || "";
  const redirectTo = appUrl
    ? `${appUrl}/billing?shop=${encodeURIComponent(shop)}`
    : `/billing?shop=${encodeURIComponent(shop)}`;

  return Response.redirect(redirectTo);
}
