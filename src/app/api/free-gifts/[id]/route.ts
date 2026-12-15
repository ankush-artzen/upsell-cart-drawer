import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { freeGiftCampaignSchema } from "@/lib/validations/cart-settings";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Params) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const { id } = await params;

  const existing = await prisma.freeGiftCampaign.findFirst({
    where: { id, shopId: auth.shopRecord!.id },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = freeGiftCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid campaign", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const campaign = await prisma.freeGiftCampaign.update({
    where: { id },
    data: {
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

  return Response.json({ campaign });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const { id } = await params;

  const existing = await prisma.freeGiftCampaign.findFirst({
    where: { id, shopId: auth.shopRecord!.id },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.freeGiftCampaign.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
