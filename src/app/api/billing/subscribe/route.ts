import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import { createSubscription, type PlanKey } from "@/lib/shopify/billing";
import prisma from "@/lib/db/prisma";

export async function GET(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const plan = (req.nextUrl.searchParams.get("plan") || "starter") as Exclude<
    PlanKey,
    "free"
  >;

  if (!["starter", "pro"].includes(plan)) {
    return Response.json({ error: "Invalid plan" }, { status: 400 });
  }

  const host = process.env.HOST || process.env.SHOPIFY_APP_URL || "";
  const returnUrl = `${host}/api/billing/callback?shop=${encodeURIComponent(auth.shop)}&plan=${plan}`;

  const result = await createSubscription(auth.session!, plan, returnUrl);

  if (result.userErrors?.length) {
    return Response.json({ error: result.userErrors }, { status: 400 });
  }

  if (result.appSubscription?.id) {
    await prisma.billingSubscription.upsert({
      where: { shopId: auth.shopRecord!.id },
      update: {
        plan,
        status: "pending",
        shopifySubscriptionId: result.appSubscription.id,
      },
      create: {
        shopId: auth.shopRecord!.id,
        plan,
        status: "pending",
        shopifySubscriptionId: result.appSubscription.id,
      },
    });
  }

  return Response.json({
    confirmationUrl: result.confirmationUrl,
  });
}
