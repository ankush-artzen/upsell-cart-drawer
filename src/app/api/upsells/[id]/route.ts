import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { upsellCampaignSchema } from "@/lib/validations/cart-settings";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Params) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const { id } = await params;

  const existing = await prisma.upsellCampaign.findFirst({
    where: { id, shopId: auth.shopRecord!.id },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = upsellCampaignSchema.partial().safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid campaign", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const campaign = await prisma.upsellCampaign.update({
    where: { id },
    data: {
      ...parsed.data,
      startsAt: parsed.data.startsAt
        ? new Date(parsed.data.startsAt)
        : undefined,
      endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : undefined,
    },
  });

  return Response.json({ campaign });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;
  const { id } = await params;

  const existing = await prisma.upsellCampaign.findFirst({
    where: { id, shopId: auth.shopRecord!.id },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.upsellCampaign.delete({ where: { id } });
  return new Response(null, { status: 204 });
}
