import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { rewardCampaignSchema } from "@/lib/validations/cart-settings";
import { syncRewardDiscount } from "@/lib/shopify/discounts";

export async function GET(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const campaigns = await prisma.rewardCampaign.findMany({
    where: { shopId: auth.shopRecord!.id },
    orderBy: { updatedAt: "desc" },
  });

  // Sort by config.sortOrder when present
  campaigns.sort((a, b) => {
    const aOrder =
      ((a.config as { sortOrder?: number } | null)?.sortOrder ?? 0) || 0;
    const bOrder =
      ((b.config as { sortOrder?: number } | null)?.sortOrder ?? 0) || 0;
    if (aOrder !== bOrder) return aOrder - bOrder;
    return (a.thresholdCents || 0) - (b.thresholdCents || 0);
  });

  return Response.json({ campaigns });
}

export async function POST(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const body = await req.json();
  const parsed = rewardCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid campaign", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  let shopifyDiscountId: string | null = null;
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
      });
    }
  } catch (err) {
    console.error("Discount sync failed", err);
  }

  const campaign = await prisma.rewardCampaign.create({
    data: {
      shopId: auth.shopRecord!.id,
      name: parsed.data.name,
      type: parsed.data.type,
      status: parsed.data.status,
      thresholdCents: parsed.data.thresholdCents,
      discountValue: parsed.data.discountValue,
      config: parsed.data.config,
      shopifyDiscountId,
    },
  });

  return Response.json({ campaign }, { status: 201 });
}
