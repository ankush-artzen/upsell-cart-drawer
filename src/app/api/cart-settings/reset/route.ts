import { NextRequest } from "next/server";
import { requireShopSession } from "@/lib/api/auth-helpers";
import prisma from "@/lib/db/prisma";
import { DEFAULT_CART_SETTINGS } from "@/lib/cart/defaults";

export async function POST(req: NextRequest) {
  const auth = await requireShopSession(req);
  if ("error" in auth && auth.error) return auth.error;

  const cartSettings = await prisma.cartSettings.upsert({
    where: { shopId: auth.shopRecord!.id },
    update: { settings: DEFAULT_CART_SETTINGS },
    create: {
      shopId: auth.shopRecord!.id,
      settings: DEFAULT_CART_SETTINGS,
    },
  });

  return Response.json({
    settings: cartSettings.settings,
    appEnabled: auth.shopRecord!.appEnabled,
  });
}
