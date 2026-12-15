import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { rewardCampaignSchema } from "@/lib/validations/cart-settings";
import {
  deleteRewardDiscount,
  syncRewardDiscount,
} from "@/lib/shopify/discounts";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Params) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const { id } = await params;

  const existing = await prisma.rewardCampaign.findFirst({
    where: { id, shopId: auth.shopRecord!.id },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = rewardCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid campaign", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  let shopifyDiscountId = existing.shopifyDiscountId;
  try {
    if (parsed.data.status === "active") {
      shopifyDiscountId = await syncRewardDiscount(auth.session!, {
        title: `UpCart: ${parsed.data.name}`,
        type: parsed.data.type,
        thresholdCents: parsed.data.thresholdCents || 0,
        value: parsed.data.discountValue || 0,
        message:
          parsed.data.config?.unlockedMessage ||
          parsed.data.config?.message ||
          parsed.data.name,
        existingDiscountId: existing.shopifyDiscountId,
      });
    }
  } catch (err) {
    console.error("Discount sync failed", err);
  }

  const campaign = await prisma.rewardCampaign.update({
    where: { id },
    data: {
      name: parsed.data.name,
      type: parsed.data.type,
      status: parsed.data.status,
      thresholdCents: parsed.data.thresholdCents,
      discountValue: parsed.data.discountValue,
      config: parsed.data.config,
      shopifyDiscountId,
    },
  });

  return Response.json({ campaign });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const { id } = await params;

  const existing = await prisma.rewardCampaign.findFirst({
    where: { id, shopId: auth.shopRecord!.id },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  if (existing.shopifyDiscountId) {
    try {
      await deleteRewardDiscount(auth.session!, existing.shopifyDiscountId);
    } catch (err) {
      console.error("Discount delete failed", err);
    }
  }

  await prisma.rewardCampaign.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
