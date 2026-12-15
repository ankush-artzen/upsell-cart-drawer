import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { discountSettingsSchema } from "@/lib/validations/discounts";
import { syncRuleDiscount } from "@/lib/shopify/discounts";
import type {
  DiscountReward,
  DiscountTrigger,
} from "@/lib/validations/discounts";

export async function PUT(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const body = await req.json();
  const parsed = discountSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid discount settings" }, { status: 400 });
  }

  const shopId = auth.shopRecord!.id;
  const settings = await prisma.discountSettings.upsert({
    where: { shopId },
    update: parsed.data,
    create: { shopId, ...parsed.data },
  });

  const live = await prisma.discountRule.findMany({
    where: { shopId, status: "active", shopifyDiscountId: { not: null } },
  });

  for (const rule of live) {
    if (!rule.shopifyDiscountId) continue;
    try {
      const shopifyDiscountId = await syncRuleDiscount(auth.session!, {
        title: rule.title,
        code: rule.code,
        description: rule.description,
        triggers: rule.triggers as DiscountTrigger[],
        reward: rule.reward as DiscountReward,
        existingDiscountId: rule.shopifyDiscountId,
        combinesWith: parsed.data,
      });
      await prisma.discountRule.update({
        where: { id: rule.id },
        data: { shopifyDiscountId },
      });
    } catch (err) {
      console.error("Discount combination sync failed", err);
    }
  }

  return Response.json({
    settings: {
      productDiscounts: settings.productDiscounts,
      orderDiscounts: settings.orderDiscounts,
      shippingDiscounts: settings.shippingDiscounts,
    },
  });
}
