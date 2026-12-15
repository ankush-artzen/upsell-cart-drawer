import { NextRequest } from "next/server";
import { z } from "zod";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import {
  deleteRewardDiscount,
  syncRuleDiscount,
} from "@/lib/shopify/discounts";
import type {
  DiscountReward,
  DiscountTrigger,
} from "@/lib/validations/discounts";

type Params = { params: Promise<{ id: string }> };

const statusSchema = z.object({
  status: z.enum(["draft", "active"]),
});

export async function PATCH(req: NextRequest, { params }: Params) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const { id } = await params;

  const existing = await prisma.discountRule.findFirst({
    where: { id, shopId: auth.shopRecord!.id },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid status" }, { status: 400 });
  }

  const next = parsed.data.status;
  let shopifyDiscountId = existing.shopifyDiscountId;

  if (next === "draft" && existing.shopifyDiscountId) {
    try {
      await deleteRewardDiscount(auth.session!, existing.shopifyDiscountId);
      shopifyDiscountId = null;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not unpublish the discount";
      return Response.json({ error: message }, { status: 502 });
    }
  }

  if (next === "active") {
    const settings = await prisma.discountSettings.findUnique({
      where: { shopId: auth.shopRecord!.id },
    });
    try {
      shopifyDiscountId = await syncRuleDiscount(auth.session!, {
        title: existing.title,
        code: existing.code,
        description: existing.description,
        triggers: existing.triggers as DiscountTrigger[],
        reward: existing.reward as DiscountReward,
        existingDiscountId: existing.shopifyDiscountId,
        combinesWith: {
          productDiscounts: settings?.productDiscounts ?? false,
          orderDiscounts: settings?.orderDiscounts ?? false,
          shippingDiscounts: settings?.shippingDiscounts ?? false,
        },
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not publish the discount";
      return Response.json({ error: message }, { status: 502 });
    }
  }

  const rule = await prisma.discountRule.update({
    where: { id },
    data: { status: next, shopifyDiscountId },
  });

  return Response.json({ rule });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const { id } = await params;

  const existing = await prisma.discountRule.findFirst({
    where: { id, shopId: auth.shopRecord!.id },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  if (existing.status !== "draft") {
    return Response.json(
      { error: "Unpublish this discount before deleting it" },
      { status: 400 },
    );
  }

  if (existing.shopifyDiscountId) {
    try {
      await deleteRewardDiscount(auth.session!, existing.shopifyDiscountId);
    } catch (err) {
      console.error("Discount delete sync failed", err);
    }
  }

  await prisma.discountRule.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
