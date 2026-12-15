import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { normalizeCartSettings } from "@/lib/cart/normalize";

export async function POST(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const existing = auth.shopRecord!.cartSettings?.settings;
  const settings = normalizeCartSettings(existing);
  const published = {
    ...settings,
    publishedAt: new Date().toISOString(),
  };

  const cartSettings = await prisma.cartSettings.upsert({
    where: { shopId: auth.shopRecord!.id },
    update: { settings: published },
    create: {
      shopId: auth.shopRecord!.id,
      settings: published,
    },
  });

  await prisma.shop.update({
    where: { id: auth.shopRecord!.id },
    data: { appEnabled: true },
  });

  return Response.json({
    settings: cartSettings.settings,
    appEnabled: true,
    publishedAt: published.publishedAt,
  });
}
