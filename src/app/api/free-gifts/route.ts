import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { freeGiftCampaignSchema } from "@/lib/validations/cart-settings";

export async function GET(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const campaigns = await prisma.freeGiftCampaign.findMany({
    where: { shopId: auth.shopRecord!.id },
    orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
  });

  return Response.json({ campaigns });
}

export async function POST(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const body = await req.json();
  const parsed = freeGiftCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid campaign", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const campaign = await prisma.freeGiftCampaign.create({
    data: {
      shopId: auth.shopRecord!.id,
      name: data.name,
      status: data.status,
      priority: data.priority,
      giftProductId: data.giftProductId,
      giftVariantId: data.giftVariantId,
      minCartAmountCents: data.minCartAmountCents,
      requiredProductIds: data.requiredProductIds,
      requiredCollectionIds: data.requiredCollectionIds,
      maxGiftQuantity: data.maxGiftQuantity,
      autoAdd: data.autoAdd,
      autoRemove: data.autoRemove,
      startsAt: data.startsAt ? new Date(data.startsAt) : null,
      endsAt: data.endsAt ? new Date(data.endsAt) : null,
    },
  });

  return Response.json({ campaign }, { status: 201 });
}
